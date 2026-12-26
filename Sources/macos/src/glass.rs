// Native Liquid Glass for the Mac window (macOS 26+).
//
// The page runs in a transparent WKWebView; an NSGlassEffectView wraps wry's
// web view container so the system glass material sits behind the translucent
// page ground, and a second floating NSGlassEffectView becomes the native
// section rail (NSButton glass bezels, SF Symbols). macOS 27's
// `effectIsInteractive` is enabled when available. Anything missing (older
// macOS, no window) leaves the plain HTML chrome in place, and the caller
// reloads the plain URL.

use std::cell::{Cell, RefCell};
use objc2::rc::Retained;
use objc2::runtime::{AnyClass, Bool};
use objc2::{define_class, msg_send, sel, AnyThread};
use objc2_app_kit::{
    NSAppearance, NSAppearanceNameAqua, NSAppearanceNameDarkAqua, NSApplication,
    NSAutoresizingMaskOptions, NSButton, NSButtonType, NSCellImagePosition, NSColor,
    NSControlStateValueOff, NSControlStateValueOn, NSFontWeightMedium, NSGlassEffectView,
    NSGlassEffectViewStyle, NSImage, NSImageView, NSImageSymbolConfiguration, NSView, NSWindow,
};
use objc2_foundation::{MainThreadMarker, NSObject, NSPoint, NSRect, NSSize, NSString};
use tao::platform::macos::WindowExtMacOS;
use tao::window::Window;

pub const RAIL_IDS: [&str; 6] = ["dash", "services", "costs", "reminders", "reports", "garage"];
const RAIL_LABELS: [&str; 6] = [
    "Dashboard", "Services", "Costs", "Reminders", "Reports", "Garage",
];
const SYMBOLS_OFF: [&str; 6] = [
    "gauge.medium", "wrench.and.screwdriver", "list.bullet.rectangle", "bell", "chart.bar", "car",
];
const SYMBOLS_ON: [&str; 6] = [
    "gauge.medium", "wrench.and.screwdriver.fill", "list.bullet.rectangle.fill", "bell.fill",
    "chart.bar.fill", "car.fill",
];

thread_local! {
    static NAV_HANDLER: RefCell<Option<Box<dyn Fn(usize)>>> = const { RefCell::new(None) };
    static RAIL_TARGET: RefCell<Option<Retained<RailTarget>>> = const { RefCell::new(None) };
    static RAIL_VIEW: RefCell<Option<Retained<NSGlassEffectView>>> = const { RefCell::new(None) };
    static RAIL_BUTTONS: RefCell<Vec<Retained<NSButton>>> = const { RefCell::new(Vec::new()) };
    static RAIL_HIGHLIGHT: RefCell<Option<Retained<NSImageView>>> = const { RefCell::new(None) };
    static RAIL_ICONS_OFF: RefCell<Vec<Option<Retained<NSImage>>>> = const { RefCell::new(Vec::new()) };
    static RAIL_ICONS_ON: RefCell<Vec<Option<Retained<NSImage>>>> = const { RefCell::new(Vec::new()) };
    static ACTIVE_IDX: Cell<Option<usize>> = const { Cell::new(None) };
}

define_class!(
    #[unsafe(super(NSObject))]
    #[name = "GvRailTarget"]
    struct RailTarget;

    impl RailTarget {
        #[unsafe(method(navClicked:))]
        fn nav_clicked(&self, sender: &NSButton) {
            let idx = sender.tag().max(0) as usize;
            if idx < RAIL_IDS.len() {
                apply_active(Some(idx));
            }
            NAV_HANDLER.with(|h| {
                if let Some(cb) = &*h.borrow() {
                    cb(idx);
                }
            });
        }
    }
);

impl RailTarget {
    fn new() -> Retained<Self> {
        let this = Self::alloc().set_ivars(());
        unsafe { msg_send![super(this), init] }
    }
}

pub fn set_nav_handler<F: Fn(usize) + 'static>(handler: F) {
    NAV_HANDLER.with(|h| *h.borrow_mut() = Some(Box::new(handler)));
}

pub fn available() -> bool {
    AnyClass::get(c"NSGlassEffectView").is_some()
}

pub fn install(window: &Window) -> bool {
    if !available() {
        return false;
    }
    let Some(mtm) = MainThreadMarker::new() else { return false; };
    let ns_window = window.ns_window() as *mut NSWindow;
    if ns_window.is_null() {
        return false;
    }
    let ns_window: &NSWindow = unsafe { &*ns_window };
    let Some(content) = ns_window.contentView() else { return false; };
    let bounds = content.bounds();

    let glass = make_glass(mtm, bounds, 0.0);
    glass.setContentView(Some(&content));
    content.setFrame(bounds);
    content.setAutoresizingMask(fill());
    ns_window.setContentView(Some(&*glass));

    // The native rail lives above the page; the page hides its HTML rail via
    // `html.native-glass .rail` and keeps the 84px content offset.
    install_rail(mtm, &content, bounds.size.height)
}

fn make_glass(mtm: MainThreadMarker, frame: NSRect, radius: f64) -> Retained<NSGlassEffectView> {
    let glass = NSGlassEffectView::new(mtm);
    glass.setStyle(NSGlassEffectViewStyle::Regular);
    glass.setCornerRadius(radius);
    glass.setFrame(frame);
    glass.setAutoresizingMask(fill());
    let interactive: Bool = unsafe {
        msg_send![&*glass, respondsToSelector: sel!(setEffectIsInteractive:)]
    };
    if interactive.as_bool() {
        unsafe {
            let _: () = msg_send![&*glass, setEffectIsInteractive: Bool::YES];
        }
    }
    glass
}

fn fill() -> NSAutoresizingMaskOptions {
    NSAutoresizingMaskOptions::ViewWidthSizable | NSAutoresizingMaskOptions::ViewHeightSizable
}

fn install_rail(mtm: MainThreadMarker, host: &NSView, host_height: f64) -> bool {
    const W: f64 = 60.0;
    const H: f64 = 310.0;
    let frame = NSRect::new(NSPoint::new(16.0, host_height - 92.0 - H), NSSize::new(W, H));
    let glass = make_glass(mtm, frame, 30.0);
    glass.setAutoresizingMask(
        NSAutoresizingMaskOptions::ViewMaxXMargin | NSAutoresizingMaskOptions::ViewMinYMargin,
    );
    let container = NSView::new(mtm);
    container.setFrame(NSRect::new(NSPoint::new(0.0, 0.0), NSSize::new(W, H)));

    let highlight = NSImageView::new(mtm);
    if let Some(circle) = symbol("circle.fill", 44.0) {
        highlight.setImage(Some(&circle));
    }
    highlight.setContentTintColor(Some(&NSColor::labelColor()));
    highlight.setHidden(true);
    container.addSubview(&highlight);

    // Build the symbol images once; switching sections only swaps references.
    let icons_off: Vec<Option<Retained<NSImage>>> =
        SYMBOLS_OFF.iter().map(|name| symbol(name, 21.0)).collect();
    let icons_on: Vec<Option<Retained<NSImage>>> = (0..RAIL_IDS.len())
        .map(|i| symbol(SYMBOLS_ON[i], 21.0).or_else(|| symbol(SYMBOLS_OFF[i], 21.0)))
        .collect();

    let target = RailTarget::new();
    let mut buttons = Vec::new();
    for i in 0..RAIL_IDS.len() {
        let btn = NSButton::new(mtm);
        btn.setButtonType(NSButtonType::MomentaryPushIn);
        btn.setBordered(false);
        btn.setImagePosition(NSCellImagePosition::ImageOnly);
        btn.setTitle(&NSString::from_str(""));
        if let Some(img) = icons_off.get(i).and_then(|img| img.clone()) {
            btn.setImage(Some(&img));
        }
        btn.setContentTintColor(Some(&NSColor::secondaryLabelColor()));
        let y = H - 8.0 - (i as f64) * 50.0 - 44.0;
        btn.setFrame(NSRect::new(NSPoint::new(8.0, y), NSSize::new(44.0, 44.0)));
        btn.setTag(i as isize);
        btn.setToolTip(Some(&NSString::from_str(RAIL_LABELS[i])));
        unsafe {
            btn.setTarget(Some(target.as_ref()));
            btn.setAction(Some(sel!(navClicked:)));
        }
        container.addSubview(&btn);
        buttons.push(btn);
    }
    glass.setContentView(Some(&container));
    host.addSubview(&glass);

    RAIL_TARGET.with(|t| *t.borrow_mut() = Some(target));
    RAIL_VIEW.with(|v| *v.borrow_mut() = Some(glass));
    RAIL_BUTTONS.with(|b| *b.borrow_mut() = buttons);
    RAIL_HIGHLIGHT.with(|h| *h.borrow_mut() = Some(highlight));
    RAIL_ICONS_OFF.with(|c| *c.borrow_mut() = icons_off);
    RAIL_ICONS_ON.with(|c| *c.borrow_mut() = icons_on);
    ACTIVE_IDX.with(|a| a.set(None));
    true
}

// SF Symbol at a fixed point size and medium weight; falls back to the
// unconfigured symbol when a configuration is unavailable.
fn symbol(name: &str, size: f64) -> Option<Retained<NSImage>> {
    let base = NSImage::imageWithSystemSymbolName_accessibilityDescription(
        &NSString::from_str(name),
        None,
    )?;
    let cfg = NSImageSymbolConfiguration::configurationWithPointSize_weight(size, unsafe {
        NSFontWeightMedium
    });
    if let Some(img) = base.imageWithSymbolConfiguration(&cfg) {
        img.setSize(NSSize::new(size, size));
        Some(img)
    } else {
        base.setSize(NSSize::new(size, size));
        Some(base)
    }
}

// Called from the web view's IPC when the appearance preference changes in
// Garage → Display. "light"/"dark" pin the whole window (and so the native
// glass rail and system glass) to that appearance; "system" follows macOS.
pub fn set_appearance(mode: &str) {
    let Some(mtm) = MainThreadMarker::new() else { return; };
    let app = NSApplication::sharedApplication(mtm);
    let appearance = match mode {
        "light" => NSAppearance::appearanceNamed(unsafe { NSAppearanceNameAqua }),
        "dark" => NSAppearance::appearanceNamed(unsafe { NSAppearanceNameDarkAqua }),
        _ => None,
    };
    app.setAppearance(appearance.as_deref());
}

// Called from the web view's IPC when the page changes section (or "" when
// there is no vehicle and the rail should stay out of the way).
pub fn set_active_view(view: &str) {
    let idx = RAIL_IDS.iter().position(|id| *id == view);
    RAIL_VIEW.with(|v| {
        if let Some(rail) = &*v.borrow() {
            rail.setHidden(view.is_empty());
        }
    });
    if ACTIVE_IDX.with(|a| a.get() == idx) {
        return;
    }
    apply_active(idx);
}

// Moves the highlight and swaps the cached symbol images. Also called straight
// from the button action so the rail responds on the click, before the page
// has rendered the new section.
fn apply_active(idx: Option<usize>) {
    RAIL_BUTTONS.with(|b| {
        let buttons = b.borrow();
        for (i, btn) in buttons.iter().enumerate() {
            let on = Some(i) == idx;
            btn.setState(if on { NSControlStateValueOn } else { NSControlStateValueOff });
            let tint = if on { NSColor::textBackgroundColor() } else { NSColor::secondaryLabelColor() };
            btn.setContentTintColor(Some(&tint));
            if on {
                RAIL_HIGHLIGHT.with(|h| {
                    if let Some(hl) = &*h.borrow() {
                        hl.setFrame(btn.frame());
                        hl.setHidden(false);
                    }
                });
            }
            let img = if on {
                RAIL_ICONS_ON.with(|c| c.borrow().get(i).and_then(|img| img.clone()))
            } else {
                RAIL_ICONS_OFF.with(|c| c.borrow().get(i).and_then(|img| img.clone()))
            };
            if let Some(img) = img {
                btn.setImage(Some(&img));
            }
        }
        if idx.is_none() {
            RAIL_HIGHLIGHT.with(|h| {
                if let Some(hl) = &*h.borrow() {
                    hl.setHidden(true);
                }
            });
        }
    });
    ACTIVE_IDX.with(|a| a.set(idx));
}
