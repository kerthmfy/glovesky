---
name: Glovesky
description: Private vehicle service book and cost tracker in quiet liquid glass — Paper & Graphite, Bento Instrument, the Service Line odometer route, and the GLVSKY wordmark whose V is a forked wrench tool.
colors:
  paper: "#F4F4F2"
  graphite: "#0D0D0F"
  ink: "#111113"
  ink-2: "#4B4B52"
  ink-3: "#6B6B73"
  ink-dark: "#F4F4F5"
  ink-2-dark: "#B9B9C0"
  ink-3-dark: "#8C8C94"
  glass-light: "#FFFFFF"
  glass-dark: "#1A1A1D"
  jade: "#0B6E52"
  jade-fill: "#0E9F76"
  jade-dark: "#3DD68C"
  amber-ink: "#8A5A06"
  amber-fill: "#C98A16"
  amber-dark: "#F0B45A"
  vermilion-ink: "#B3261E"
  vermilion-fill: "#D2402F"
  vermilion-dark: "#FF8A7A"
  danger-solid: "#C9372C"
  material-shadow-ambient: "rgba(0, 0, 0, 0.15)"
  material-scrim: "rgba(0, 0, 0, 0.32)"
  material-shadow-snackbar: "rgba(0, 0, 0, 0.24)"
typography:
  display:
    fontFamily: "Familjen Grotesk, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "42px"
    fontWeight: 700
    lineHeight: 1.04
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Familjen Grotesk, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "30px"
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: "-0.028em"
  title:
    fontFamily: "Familjen Grotesk, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "14.5px"
    fontWeight: 650
    lineHeight: 1.45
    letterSpacing: "-0.005em"
  body:
    fontFamily: "Familjen Grotesk, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Familjen Grotesk, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "10.5px"
    fontWeight: 650
    letterSpacing: "0.09em"
  readout:
    fontFamily: "Familjen Grotesk, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "46px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.04em"
    fontFeature: "tabular-nums lining-nums"
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, SF Mono, Roboto Mono, Menlo, Consolas, monospace"
    fontSize: "10px"
    fontWeight: 550
    letterSpacing: "0"
  android-headline:
    fontFamily: "Roboto, Roboto Flex, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "28px"
    fontWeight: 500
    lineHeight: "36px"
  android-display:
    fontFamily: "Roboto, Roboto Flex, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "36px"
    fontWeight: 500
    lineHeight: "40px"
  android-onboard:
    fontFamily: "Roboto, Roboto Flex, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "32px"
    fontWeight: 500
    lineHeight: "40px"
  android-title-large:
    fontFamily: "Roboto, Roboto Flex, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "22px"
    fontWeight: 500
    lineHeight: "28px"
  android-title-medium:
    fontFamily: "Roboto, Roboto Flex, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "20px"
    fontWeight: 500
    lineHeight: "24px"
  android-title:
    fontFamily: "Roboto, Roboto Flex, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "16px"
    fontWeight: 500
    lineHeight: "24px"
  android-body:
    fontFamily: "Roboto, Roboto Flex, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: "22px"
  android-caption:
    fontFamily: "Roboto, Roboto Flex, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "18px"
  android-label:
    fontFamily: "Roboto, Roboto Flex, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: "16px"
  android-icon:
    fontFamily: "Material Symbols Rounded, sans-serif"
    fontSize: "24px"
    fontWeight: 400
    lineHeight: "1"
  android-icon-small:
    fontFamily: "Material Symbols Rounded, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: "1"
  android-icon-filled:
    fontFamily: "Material Symbols Rounded Fill, sans-serif"
    fontSize: "24px"
    fontWeight: 400
    lineHeight: "1"
rounded:
  sm: "14px"
  md: "18px"
  lg: "22px"
  xl: "26px"
  2xl: "30px"
  pill: "999px"
  material-chip: "8px"
  material-field: "12px"
  material-card: "16px"
  material-panel: "20px"
  material-hero: "24px"
  material-sheet: "28px"
spacing:
  xs: "6px"
  sm: "10px"
  md: "14px"
  lg: "18px"
  xl: "22px"
  2xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    height: "40px"
    padding: "0 18px"
  button-ghost:
    backgroundColor: "{colors.glass-light}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "40px"
    padding: "0 18px"
  chip-active:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    height: "36px"
    padding: "0 16px"
  nav-item-active:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    height: "36px"
    padding: "0 15px"
  input-field:
    backgroundColor: "{colors.glass-light}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: "44px"
    padding: "0 13px"
  glass-panel:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "18px 20px"
  service-line:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "22px 24px 18px"
---

# Design System: Glovesky

## Overview

**Creative North Star: "The Pocket Service Book"**

Glovesky is the glovebox logbook you can trust: private, plain-spoken about what was done and what it cost, calm under pressure. The material is **quiet liquid glass** — Paper Daylight (clean white frosted glass on a neutral off-white ground) by day, Graphite (charcoal glass on a neutral near-black ground) by night — swapped by system appearance from one token set, or pinned to Light or Dark in Garage → Display. Depth is calm and flat-leaning: translucent fill, a 1px hairline, one soft inset top highlight, a faint top wash and a soft neutral shadow. No gloss caps, no beveled rims, no glowing indicator lights, no engraved text.

The brand pairs a **dark glovebox badge** with the custom `GLVSKY` wordmark. The badge is a cream open glovebox compartment with a wrench inside, a shaded drop-down door and vermilion latches — the glovebox toolkit that inspired the name; the wordmark's V remains a forked tool. The text-only launch intro is unchanged.

The signature move is **the Service Line**: the odometer is a route drawn as a clean instrument. Past services are ink stations already passed, the current reading is a vermilion "now" dot, and odometer reminders are hollow amber rings ahead on a dashed future segment, all sitting on a recessed groove rail with a faint engraved ruler scale. The dashboard is a **Bento Instrument**: an asymmetric grid with the Service Line hero spanning wide with the month stats folded inside it, a compact reminders checklist beside it, the recent record ledger below-left and a six-month cost peek below-right. No repeated KPI tile row, no per-section card stack.

Navigation follows the same instrument logic: on desktop a floating glass top bar holds the wordmark, the vehicle picker and the storage note, and the sections live in a vertical glass icon rail on the left (outline glyphs for idle sections, the filled glyph on the active ink circle); on phone a sticky glass top bar carries the wordmark and vehicle, while the bottom navigation is a clear transparent glass capsule with six icons. The active glyph fills green inside a circle, with no visible labels or dot. Switching sections swaps only the content column — the chrome stays in place — and plays a short fade with a 6px nudge in the direction of travel (160ms, no scale or bounce); press feedback uses a spring curve.

**Key Characteristics:**
- Ink chrome: primary buttons, active segments and active pills are ink (near-black in daylight, near-white in the dark), not a brand colour.
- Restrained data inks: emerald jade for income/positive, muted amber for costs/due soon/next stop, clean vermilion for overdue and the route's now-stop; services and structure stay ink.
- The Service Line odometer route: faint ruler ticks, groove rail, flat pins, hollow amber due rings, a solid 13px now-dot and clickable stations.
- Bento dashboard: hero Service Line + folded stats, reminders checklist, ledger, cost peek — no KPI tile row.
- Quiet liquid glass: translucent fill, 24px blur, 1px hairline, inset top highlight, faint top wash, soft neutral offset shadow; solid fallback when blur is unsupported.
- Fluid but calm motion: spring tokens for press feedback, a 160ms fade + 6px directional nudge on `.main` for section and vehicle switches, all paused under `prefers-reduced-motion`. No hover spotlight, no drifting background.
- The GLVSKY wordmark with the dark glovebox badge beside it in the top bar on desktop and phone.
- One system type voice with tabular lining numerals for every measurement.

## Colors

Monochrome neutrals plus three data inks. Light values live in `:root` of `web/style.css`; `:root[data-appearance="dark"]` swaps them. No brown/cream cast and no blue anywhere.

### Primary
- **Ink chrome** (#111113 day / #F2F2F3 night): the primary fill for buttons, active segment/section items, active chip, checkbox accent, selected vehicle mark and focus ring. Text on it is `--on-primary` (#FAFAF9 day / #131316 night).
- **Ink soft** (rgba(17,17,19,.07) day / rgba(255,255,255,.08) night): tinted circles and subtle selected rows.
- **Solid danger** (#C9372C both appearances): destructive confirm buttons and count badges, chosen so white text clears 4.5:1.

### Secondary
- **Paper** (#F4F4F2) and **Graphite** (#0D0D0F): the two grounds; each page background is a soft neutral wash with a faint emerald breath, no warm blotches.
- **Glass Light / Glass Dark** (#FFFFFF at 66% / rgb(26,26,29) at 62%): the frosted fill behind every glass surface.

### Tertiary
- **Jade** (#0B6E52 ink / #0E9F76 fill / #3DD68C dark): income, positive balances, Done action, good pills, income chart series, the onboarding route's end station.
- **Amber** (#8A5A06 ink / #C98A16 fill / #F0B45A dark): costs and "other" series, due-soon countdowns and pills, the spent stat, due-reminder hollow rings and cost icon chips.
- **Vermilion** (#B3261E ink / #D2402F fill / #FF8A7A dark): overdue reminders and counts, negative values, cost totals, destructive actions, error text, the route's now-dot.

### Neutral
- **Ink / Ink 2 / Ink 3** (#111113, #4B4B52, #6B6B73 day; #F4F4F5, #B9B9C0, #8C8C94 night): primary text, secondary copy, tertiary labels. All clear 4.5:1 on the glass fill in both appearances.
- **Hairline** (rgba(17,17,19,.10) day / rgba(255,255,255,.09) night): dividers, chart gridlines, stat separators and field edges.

**The Ink Chrome Rule.** Chrome is monochrome: primary buttons, active tabs/segments/chips, focus and selected vehicles are ink-on-glass (flipping to porcelain in the dark). Colour is never used for chrome.

**The Transit Ink Rule.** Each data ink means one thing everywhere: jade = income/positive, amber = cost/due soon/next stop, vermilion = overdue/danger/now stop. Structural data (service series, past rail, past stations) stays ink.

**The Adaptive Ground Rule.** Only two grounds exist — Paper Daylight and Graphite — chosen by system appearance via `data-appearance` (or pinned in Garage → Display); no third theme and no raw hex outside the custom properties. When backdrop-filter is missing, panels fall back to the solid glass fill so contrast never depends on blur.

**The No-Warm-Cast Rule.** Neutrals are neutral (no beige, cream or brown tint) and shadows are neutral black; warmth in the interface comes only from the amber data ink. This is what keeps the surface crisp rather than muddy.

## Typography

**Display Font:** Familjen Grotesk (variable, 400–700) — bundled locally in `web/fonts/` under the SIL Open Font License; carries headlines and the odometer readout.
**Body Font:** the same Familjen Grotesk at text weights — bundled, not a remote CDN font.
**Mono Font:** JetBrains Mono (variable, 100–800) — bundled in `web/fonts/` under the SIL Open Font License; used only for machine readouts: chart axis ticks, pairing code and sync addresses.

**Character:** a compact, engineered grotesk with slightly narrow proportions and crisp terminals — designed for instrument panels rather than borrowed from the operating system. Tightly tracked at display sizes and open at body sizes; weight and scale, not a second typeface, carry hierarchy. Familjen Grotesk tops out at 700, so every heavy role is set at 700.

### Hierarchy
- **Display** (700, 42px desktop / 34–30px phone, 1.04, -0.035em): onboarding headline only.
- **Headline** (700, 30px desktop / 26px phone, 1.08, -0.028em): page titles.
- **Readout** (700, 46px desktop / 40–36px phone, 1, -0.04em, tabular): the odometer in the Service Line; report totals at 26px; folded stats at 20px (18px phone).
- **Title** (650–680, 14.5px): row titles, reminder/checklist titles, card headings, panel titles.
- **Body** (400–550, 15px, 1.5): subtitles 13.5–14px, footnotes/hints 12.5–13px, never below 12px.
- **Label** (650–720, 10–11px, 0.08–0.10em, uppercase): stat labels, KPI-like eyebrows, card-foot keys, the odometer eyebrow; sentence-case form labels at 11–12px.

**The Single Voice Rule.** One bundled grotesk carries the whole interface; the mono stack never sets prose, and the wordmark is a drawn SVG mark, never re-typeset in a font.

**The Bundled-Font Rule.** Fonts ship inside `web/fonts/` and load with `font-display: swap` and a Latin + Latin-ext unicode-range split; the system stack is only a per-glyph fallback (for example the peso sign), never a CDN request. Licenses live in `web/licenses/`.

**The Tabular Measurement Rule.** Money, odometer readings, distances, counts and axis labels always set `font-variant-numeric: tabular-nums lining-nums`; tracking stops at -0.04em.

## Layout

**Desktop (≥900px):** a floating glass top bar (16px inset, 60px tall) holds the GLVSKY wordmark, the vehicle picker (360px wide, name plus latest odometer) and the storage note. A fixed vertical glass icon rail (16px from the left, below the top bar: 60px wide, six 44px icon buttons for Dashboard, Services, Costs, Reminders, Reports, Garage with `aria-label`/`title` and a count badge on Reminders) lists the sections; idle items use regular Fluent outline glyphs, the active item is a flat ink circle (porcelain in the dark) with the filled glyph and `aria-current="page"`. Content starts 84px from the left edge in the remaining 1180px max-width canvas with 24px side padding, and the rail hides (with the offset reset) when there is no vehicle. A page head (title + subtitle + primary action) opens each view. Settings-style sections (Services, Costs, Reminders, Reports, Garage) keep their card layouts; the Dashboard is the **Bento Instrument**: `grid-template-columns: 1.95fr 1fr` with the Service Line hero + folded stats in the wide first cell, the Needs attention checklist in the narrow first-row cell, the Recent ledger in the wide second-row cell and the six-month cost peek in the narrow cell. Cards never stack as repeated KPI tiles.

**Responsive changes:** ≤1080px the folded stats wrap to a 2×2 grid. ≤899px the desktop top bar hides; a sticky floating glass top bar (16px wordmark and a 15px vehicle select showing the vehicle name only) sits above the content; the icon rail is hidden and the content offset resets; the Bento collapses to one column in order (hero, checklist, ledger, cost peek); the bottom navigation appears as a clear transparent glass capsule with six icon-only destinations and a circular selection; modals become bottom sheets (28px top radius); garage becomes one column; form controls become 16px; secondary tap targets expand to 44px hit areas via transparent ::before boxes (Service Line stops 30px+14, checklist beads 32px+14, Done pill 34px+12, icon buttons 38px+8). ≤420px the readout drops to 36px, stats to 17px, the form grid becomes one column and reminder actions wrap.

**Spacing rhythm:** 6 / 10 / 14 / 18 / 22 / 32px. Bento gap 14px; page head 12px above the section control, which sits 18px above content; card padding 18×20px (14×16px phone); rows 10×12px; buttons 40px (34px small); inputs 44px; tab items 54px; toasts 28px from the bottom (92px on phone to clear the capsule).

**The Floating Bar Rule.** Navigation is always a floating glass pane, never an edge-to-edge bar: 16px inset top bar on desktop, 12px inset top bar and bottom capsule on phone. Content scrolls underneath.

**The Bento-First Rule.** The dashboard is one asymmetric bento canvas, never a stack of equal cards: hero wide, companion narrow, ledger wide, peek narrow. On phone it becomes a single ordered column.

## Elevation & Depth

Depth is quiet. The page ground is a flat neutral wash (no drifting field). Every glass pane is a **simple frosted slab**: translucent fill, 24px blur at 150% saturation, a 1px hairline border, a single inset top highlight, an optional faint top gradient wash, and a soft neutral offset shadow. Inputs, selects, the segmented track, the Service Line rail, chart tracks and the pairing code are **recessed wells**: slightly darker fill with a hairline edge and no heavy inner shadow. Modal backdrops blur the page 8px and dim it; dialogs and toasts sit above everything. The bottom tab capsule is deliberately lighter than the panels (clear glass) so it floats over content without competing with it.

**No skeuomorphic exaggeration:** no resin gloss caps, no machined outer rims, no bottom inner shade stacks, no LED glows, no engraved text shadows, no scanlines, no glossy chart cylinders, no sheet grabber, no pointer-following spotlight.

**Native glass (Mac app, macOS 26+):** the Mac shell wraps the web view container in an `NSGlassEffectView` (style Regular, `effectIsInteractive` on macOS 27+) and loads the page with `?glass=1`, which adds `html.native-glass`: the page and window backgrounds become transparent and the ground layer drops to `opacity: var(--ground-alpha)` (`.70` day / `.62` night) so the system glass draws behind the tinted ground. Without the class (older macOS, browser, Android) the opaque CSS ground is unchanged. No separate glass is drawn per panel — panels keep their CSS fill and blur over the tinted native glass. In the same mode the desktop section rail is a native glass island: a 60×310 `NSGlassEffectView` capsule with six borderless `NSButton`s (44px hit areas, 6px gaps, no bezel squares; medium-weight SF Symbols at 21pt — outline glyph in `secondaryLabelColor` when idle; the active button sits on a 44pt ink/porcelain circle (`labelColor` fill) with the filled glyph tinted `textBackgroundColor`), while the page hides its HTML rail and keeps the 84px content offset; the HTML rail stays as the fallback whenever the native views are unavailable.

**Android — Material You (`web/material.css`, `web/material.js`):** on Android only (the inline head script adds `data-platform="android"` when `window.AndroidBridge` exists) the shared UI wears Material 3 instead of Paper & Graphite; the Mac app and browser are untouched. `material.js` derives the full M3 role set (`--md-primary`, `--md-on-primary`, containers, secondary, tertiary, error, surface and surface-container tones, outline, inverse) from one seed with OKLCH tonal palettes at Material's chroma (pastel containers, not neon): the phone's wallpaper accent on Android 12+ (`AndroidBridge.materialSeed()` reads `system_accent1_500`), otherwise the Glovesky-green fallback `#0E9F76`; it re-applies on light/dark changes and tints the Android status and navigation bars through `AndroidBridge.setSystemBars()`. `material.css` maps the app tokens onto those roles and swaps the chrome: platform Roboto type scale (28px/500 page titles, 36px/500 odometer, 16px/500 titles, 22px/500 sheet titles, sentence-case 12px labels), Material Symbols Rounded (bundled subset, outlined idle, filled on the active destination — `web/fonts/MaterialSymbolsRounded-{outlined,filled}.woff2`, Apache 2.0), tonal surfaces instead of glass (16px cards on `surfaceContainer`, the 24px Service Line hero on `surfaceContainerHigh`, 28px bottom sheets with a drag handle, 12px snackbar on `inverseSurface` above the FAB), a compact tonal vehicle dropdown chip with leading car glyph in the top bar, list rows with plain leading icons and hairline dividers (no tinted dot per row, no chevrons), one merged hairline-grid metrics panel for Reports instead of four KPI cards, a single extended FAB per screen for the page action, and a Material 3 navigation bar (64px items, 56×32 `secondaryContainer` pill, label shown only on the active destination). Onboarding uses one filled, one tonal and one text action with plain primary-coloured feature icons. Touch targets are 48dp via hit-area expansion, and buttons, fields and nav items use min-heights so system font scale never clips text. Empty-state cards drop their inline add button on Android because the FAB already owns that action, and the Reports chart keeps services neutral (`onSurfaceVariant`) with costs on `tertiary` and income on `primary` so the three series stay distinct under any wallpaper hue. The Android shell draws edge-to-edge (API 30+, required on Android 15): `applyEdgeToEdge` keeps the page full-screen and pushes bar and IME insets in CSS pixels to `window.__gloveskyInsets` (also readable at boot through `AndroidBridge.systemInsets()`), which sets `--safe-top`, `--safe-bottom` and `--ime`: the top app bar pads for the status bar, the navigation bar pads for the gesture area, the FAB and snackbar clear both, bottom sheets lift above the keyboard, and focused fields scroll into view. `applyBars` keeps the bar area on the surface colour with matching light/dark icons. System Back closes the open sheet or menu, else returns to the Dashboard, else leaves the app (`window.__gloveskyBack`). The Service Line stays the signature in Material roles: primary route and past stops, `secondaryContainer` cluster badges, `onSurface` now dot, `tertiary` hollow due stops and `error` overdue.

### Shadow Vocabulary
- **Glass panes** (`.sidebar, .mobile-top, .tabbar, .rail, .card, .rc, .rem, .line-panel, .onboard, .modal, .toast`): `inset 0 1px 0 var(--glass-hi), var(--shadow)` — day `--shadow` `0 1px 2px rgba(0,0,0,.04), 0 10px 30px -18px rgba(0,0,0,.18), 0 2px 8px -6px rgba(0,0,0,.08)`; night `0 1px 0 rgba(255,255,255,.03), 0 16px 40px -20px rgba(0,0,0,.70), 0 4px 12px -8px rgba(0,0,0,.40)`.
- **Dialog**: `var(--shadow-strong)` — day `0 2px 8px rgba(0,0,0,.06), 0 28px 70px -28px rgba(0,0,0,.28)`; night `0 2px 8px rgba(0,0,0,.40), 0 32px 80px -28px rgba(0,0,0,.85)`.
- **Primary button**: `0 6px 16px -10px rgba(0,0,0,.45), 0 1px 2px rgba(0,0,0,.12)`; no gloss, no inset bevel.
- **Glass controls** (buttons, chips, check beads, Done pill): `0 1px 2px rgba(0,0,0,.05)` at most; press shrinks with no inset shadow.
- **Active thumbs** (segment, section, chip): flat `var(--primary)` fill with `0 1px 2px rgba(0,0,0,.12)`.
- **Station**: `0 0 0 2px var(--surface-solid)` around flat 9–10px dots; due rings are 12px hollow rings (`background: var(--surface-solid); border: 2px solid var(--stop-color)`) with no glow; the now-dot is a solid 13px vermilion dot with `0 0 0 3px var(--surface-solid)`.
- **Fields**: no inset shadow; focus adds `0 0 0 3px var(--primary-soft)` and ink-2 border.

**The Blurred-Surface Rule.** Raised surfaces are glass: translucent fill + blur + hairline + inset top highlight + soft neutral shadow. Elevation comes from blur, opacity and shadow weight, never from a hard offset, dark rim or glossy bevel.

**The Flat-By-Default Rule.** Controls are flat until state changes them. Hover shifts colour or a 1px shadow; press scales to .98 (buttons), .92 (bead), .97 (chip); active states use ink fill. Anything that reads as 3D plastic is out of system.

**The State-Only Colour Rule.** Saturated inks appear only where they carry meaning or state. Chrome is ink; structure is ink; colour is data.

## Shapes

Controls are capsules (999px) and content containers are rounded panes: 14px for inputs, selects, rows and nav controls; 18px for reminder/checklist rows; 22px for cards and the top bar; 26px for the Service Line panel and modals; 30px for the onboarding panel. Icon chips are flat tinted circles (30–52px). Stats are bare cells separated by a 1px hairline, not mini cards. Chart bars are flat capsules with 6px top radius resting 24px above their labels; tracks are 8–10px rounded wells. The only rules are 1px hairlines, dashed gridlines and the faint Service Line ruler ticks.

**The Nested-Corner Rule.** Inner elements take the next smaller radius (row 14–16 inside a 22–26 panel; capsule 999 inside anything); nothing repeats the parent's radius inside it.

**The Capsule-or-Pane Rule.** Interactive controls are capsules; content containers are panes (22–26px). Only pills, chips, icon chips, stats separators, bars and tracks are fully round.

## Components

### Brand & Wordmark
- **Wordmark:** `GLVSKY` drawn as one inline SVG path (viewBox `0 0 200 62`, stroke 7.2, butt caps, round joins, `currentColor` — ink in both appearances). Custom monoline geometric capitals; the V is drawn as a mechanic's holder wrench / forked pry tool — two arms rising to y=5.5 above the cap line (y=12) with small pin nubs at the tips, a round pivot boss at the joint (y=44.5) and a straight handle tail to y=57 below the baseline (y=46). Always an SVG with `role="img"` and `aria-label="Glovesky"`.
- **Mark:** a 40×40 dark rounded badge holding a cream open glovebox with a grey wrench in the recessed dark compartment, a shaded drop-down door and vermilion latches. Cream, graphite and vermilion are fixed brand inks so the badge stays legible on both appearances; the wordmark stays `currentColor`.
- **Usage:** the mark sits beside the wordmark in desktop and phone top bars (30px and 26px respectively). The text-only launch intro is unchanged. The app title stays "Glovesky" in `<title>`.
- **Don't:** do not place the wordmark inside an icon tile, do not re-typeset it in a system font, do not fill the letters with a data ink or gradient, do not stretch or skew it. The old gauge icon remains available as an `.ic` glyph for app content only.

### Icons
- **Family:** Fluent System Icons (MIT — `web/licenses/Fluent-MIT.txt`), embedded in `web/app.js` as one inline `<svg viewBox="0 0 24 24" fill="currentColor">` per glyph; solid filled silhouettes are the default, with regular outline variants for idle navigation. Base size 20px, inline 14–18px, tab bar 24px, AI-free (no emoji or Unicode substitutes).
- **Android:** Material Symbols Rounded (Apache 2.0 — `web/licenses/MaterialSymbols-Apache-2.0.txt`) from a bundled subset of only the icons Glovesky uses (`web/fonts/MaterialSymbolsRounded-outlined.woff2` and `-filled.woff2`); `icon()` emits ligature spans on Android, outlined everywhere and filled only for the active navigation destination.
- **Contextual ledger glyphs:** service rows choose an icon from what was done (oil drop, tire, brake disc, battery, spark, filter, engine, air, magnifier for inspection, sparkle for wash, steering wheel for alignment, wrench fallback); cost rows map their category (fuel pump, sparkle for car wash, road for toll, signpost for parking, shield for insurance, file for registration/tax, receipt otherwise); income uses coins; reminders use the kind icon or the service glyph from their title.
- **Nav rail states:** the rail pairs the regular Fluent outline glyph for idle sections with the filled glyph for the active one; everywhere else icons stay filled.
- **Chips:** each glyph sits in a flat tinted circle (`petrol` ink, `copper` amber, `good` jade, `brake` vermilion, `slate` neutral) — colour still means state/category, never decoration.

### Buttons
- **Shape:** 40px-tall capsules, 18px side padding, 14px/650 label, 17px icon; small 34px/13px.
- **Primary:** flat ink fill (porcelain in the dark), `--on-primary` text, no border, soft drop shadow; hover brightens 4%, press scales .98 and drops the shadow (0.08s).
- **Ghost / subtle / danger / solid:** neutral glass `--btn-bg` with hairline border; transparent outline for subtle; soft vermilion-tinted danger with no border; solid `--solid-danger` confirm with white text.
- **Icon buttons:** 38px circles, transparent; hover gets a subtle ink wash; delete-hover fills solid danger.
- **Check / Done buttons:** 32px flat glass beads (`--btn-bg`, hairline border) with ink-2 check; hover turns jade-soft; press scales .92. The reminders "Done" pill is a jade-soft capsule with jade text and no border.

### Chips, Segmented & Section Controls
- **Filter chips:** 36px glass capsules; hover darkens text; active chip is flat ink fill with `--on-primary` text and a quick `thumbIn` pop-in; press scales .97.
- **Costs/Income segmented control:** a `--well` capsule track with 34px pill buttons; the active thumb is flat ink with `--on-primary` text; the count inside inherits the thumb text colour at 62% opacity so it stays legible in both appearances.
- **Section icon rail (desktop):** a fixed floating glass capsule (16px from the left, 92px from the top, 60px wide, 30px radius, 8px padding, 6px gaps) with six 44px icon buttons for Dashboard, Services, Costs, Reminders, Reports, Garage. Idle items are regular Fluent outline glyphs (22px) in ink-2 with a hover wash; the active item is a flat ink circle (porcelain in the dark) with the filled glyph, `aria-current="page"` and `thumbIn .16s var(--ease-out)`; Reminders carries a solid-danger count badge ringed in the surface colour. Every button is named with `aria-label` and `title`. Hidden on phone, where the bottom capsule takes over.
- **Status pills:** 11px/650 sentence-case capsules with a flat 5px dot (`::before` at 75% opacity) in the status ink; overdue vermilion-soft/vermilion-ink, soon amber-soft/amber-ink, ok neutral-soft/ink-2, good jade-soft/jade. No glow.

### Cards, Bento Tiles & Folded Stats
- **Cards:** quiet glass panes (see Elevation), radius 22px, with a plain `card-head` (16px 20px padding, 14px/680 title, ink link on the right) — no header bars or underlines, no engraved labels.
- **Bento:** Dashboard grid (see Layout); hero = Service Line panel; `bento-due` = card with a compact checklist; `bento-recent` = card with the record ledger; `bento-peek` = card with a six-bar cost peek and a six-month total.
- **Folded stats:** inside the Service Line panel below a hairline — four bare cells in a 4-up row (2×2 ≤1080px), each with a 10px uppercase ink-3 label, a 20px/700 tabular value (amber for Spent, jade for Income, ink otherwise) and an 11.5px ink-2 foot that wraps.
- **Cost peek:** six flat stacked bars (ink services, amber other costs) with 10px ink-3 month labels, an accessible aria-label, and a footer total; the card head links to Reports.
- **Empty states:** centred inside a card with a 52px flat ink-soft circle icon, 16px title, 13.5px 44ch copy and an ink pill CTA.
- **Record ledger:** rows with flat 36–38px tinted icon chips and a right-aligned tabular amount; the ledger footer total sits in a `--well` block.

### Inputs & Fields
- **Style:** 44px wells (`--field-bg`, `--field-line` hairline) with 14px radius, no inset shadow, 15px ink text and ink-3 placeholder; labels are 11px/650 ink-2.
- **Focus:** ink-2 border and a 3px `--primary-soft` ring; errors add a vermilion border and soft ring with a red 12.5px message; warnings use amber border and message.
- **Selects:** appearance removed, custom `--chevron` SVG at right 12px; options use `--menu-bg` and ink. Date inputs remove WebKit's native appearance so the field fills its grid cell (otherwise WebKit's intrinsic width overlaps the neighbouring column); the date text aligns left and the picker follows `color-scheme` from the active ground. The desktop vehicle select shows "name · latest odometer"; the phone select shows the name only so it fits.
- **Phone:** form controls become 16px so Android WebView does not focus-zoom (the top-bar vehicle select is 14px, name only).
- **Pairing code:** a recessed mono chip in `--well` with a 1px hairline and 12px radius — 22px monospace digits, letter-spacing .16em, ink text, no scanlines or glow.
- **Garage → Display:** an Appearance segmented control (System / Light / Dark, same `.seg` pill as Costs/Income, `aria-pressed` on each option) above the Currency select, with the hint "Light, dark, or follow this device." The choice is stored in prefs (`ui-prefs` on the Mac hub, `settings.appearance` in local/Android documents), cached in `localStorage` so the inline head script sets `data-appearance` and `theme-color` before first paint, and reported to the native shells: the Mac window switches its `NSApp` appearance (so the native glass rail and system glass match) and Android updates its window, WebView and system bar colours.

### Service Line (signature)
- **Header:** 10.5px uppercase ink-3 "Current odometer" label; a 46px/700 tabular reading with 16px ink-2 unit; vehicle identity line right-aligned (wraps under the reading on phone).
- **Rail:** 68px-tall track: a recessed groove rail (4px, 26px from top, `--well` with a faint inset line), a solid ink-2 past segment up to the current station and a dashed ink-3 future segment (55% opacity). Behind it, a 7px ruler scale (`repeating-linear-gradient` 1px ticks every 10px, masked to fade at the ends) at 20% opacity reads as a quiet instrument face.
- **Stops:** past services are 9–10px ink-2 dots; due reminders are 12px hollow rings (2px amber stroke on the surface fill; vermilion when overdue) — no glow. All stops are ringed in `--surface-solid` and lift to 1.35× on hover/focus. The "now" stop is a solid 13px vermilion dot with a 3px surface ring, no pulse, aria-hidden.
- **Labels:** the first upcoming stop carries a glass pill label (4px 10px padding, `--surface-solid` fill, hairline border, soft shadow, 11.5px/650 ink) clamped 12–88% with the reminder name and odometer; it scales in with `thumbIn`.
- **Stops are controls:** past service and due reminder stops are 30px buttons opening the matching edit modal; each carries an aria-label and title; the track has a group aria-label summarising the route.
- **Foot:** ink-2 12.5px line with bold tabular values for "Tracked …", last-reading source and "Next <title> at <odometer> · <status>".

### Reminders Checklist & Cards
- **Checklist (Dashboard):** compact rows with a flat 8px status dot (vermilion overdue, amber soon, ink-3 otherwise), a two-line text button (13.5px/640 title, 11.5px meta coloured by state) opening the reminder, and a 32px flat glass-bead Done button — no card per item, hairline between rows. Up to four overdue/soon items, else the next reminder, else the empty note.
- **Reminder cards (Reminders view / archive):** quiet glass panes with 18px radius, flat 38px tinted icon chip, 14.5px/640 title, ink-2 due line, status-coloured countdown, a jade-soft flat "Done" pill (icon-only ≤899px) and a flat-dot status pill. Saved ones are flat inset rows inside cards (no nested glass).
- **Pills:** 11px/650 sentence-case capsules with a flat dot — overdue vermilion-soft/vermilion-ink, soon amber-soft/amber-ink, ok neutral-soft/ink-2, good jade-soft/jade.

### Navigation
- **Desktop top bar:** floating glass capsule (16px inset) with the GLVSKY wordmark (22px), a 40px neutral vehicle select (360px wide, max 42vw) with chevron, and a right-aligned 11.5px ink-3 storage note ("On this Mac · …") hidden under 1180px.
- **Section rail:** fixed glass icon capsule on the left (see Chips/Segmented).
- **Phone top bar:** sticky 22px-radius glass capsule holding the 16px wordmark and a 38px vehicle select (15px text, vehicle name only, full width); there is no Garage button — Garage is the last icon in the bottom capsule.
- **Phone tab capsule:** fixed 12px-inset capsule on `--tabbar-fill` (clear glass, lighter than panels) with 18px blur, 999px radius, 5px padding and six 46px icon-only buttons in nav order (Home, Services, Costs, Reminders, Reports, Garage) — no visible labels and no indicator dot; each button keeps its name via `aria-label` and `title`. Idle icons are 24px regular Fluent outlines in ink; the active icon is the filled glyph in jade (`--tab-accent`) on a circular `--tab-active` glass disc, popping in with `thumbIn`. Overdue count is a solid-danger capsule ringed in the surface colour at the button's top-right.

### Modals, Menus & Toasts
- **Modal:** quiet glass sheet at 26px radius (28px bottom sheet on phone), stronger glass fill, max-height 88vh (90vh phone), 19px/720 title, 38px close button, body padding 22px with 14px gaps, footer with glass Cancel and ink primary submit (solid-danger Delete left). Backdrop dims with 8px blur; panel springs in with `popIn .34s var(--spring)`; sheets rise with `sheetIn` (no grabber). Focus is trapped and returned.
- **Add menu:** narrow modal with 36px flat tinted icon chips, 14.5px titles and 12.5px descriptions.
- **Toast:** floating glass capsule, 13.5px/600 ink text, springs in with `toastIn .2s ease-out`; 28px from bottom (92px phone). Plain toasts fade after 2.8s. Actionable toasts (`toast-action`, 22px radius, pointer events enabled) stay 6.5s and carry an underlined `.toast-btn` — used by Mark done for an inline Undo that restores the previous reminder record with a fresh `updatedAt` and confirms "Reminder restored".

### Charts & Breakdowns
- **Month chart (Reports):** 12 columns; dashed hairline gridlines at 10px mono ink-3 ticks; flat stacked capsule bars (ink services, amber other costs, jade income) with 6px rounded tops resting on the zero line; 24px label strip below with every other month labelled; empty months show a 3px hairline stub.
- **Category breakdown:** 13.5px/620 names, 8px capsule tracks in `--well`, flat amber fills (top item full, others 50% opacity) and right-aligned tabular amounts.
- **Legend:** 10px round dots in the same inks with 12px ink-2 labels.

### Motion
- **Tokens:** `--spring: cubic-bezier(.34, 1.56, .64, 1)` for press, thumb and sheet feedback; `--ease-out: cubic-bezier(.22, .9, .3, 1)` for entrances and view changes.
- **Press feedback:** buttons scale .98 on press with a short 0.08s release; chips .97; check beads .92; tab items .94. Active thumbs in segments, chips, rail and tabs pop in with `thumbIn .16s var(--ease-out)` (scale .92 → 1, no overshoot).
- **View changes:** switching section swaps only the section body — the top bar, rail and tab bar stay mounted, and nav active states are toggled in place so keyboard focus survives. `.main.view-enter` plays `viewIn .16s var(--ease-out)`: a fade from 0 with a 6px horizontal nudge (`--vt-x`, +6px moving forward through the nav order, -6px moving back), no scale and no bounce. The CSS keyframe is the only view transition — no View Transitions API snapshots of the content column. Scroll resets to the top on a view-key change, and `html, body { overflow-x: clip }` keeps the nudge from widening the page. Clicking the current section is a no-op.
- **Native Mac rail:** a click moves the highlight circle and swaps the cached SF Symbol immediately, before the page renders the new section; the page then reports the view over IPC, and `set_active_view` skips work when the index already matches.
- **Entrances:** desktop modals `popIn .34s var(--spring)`; phone sheets `sheetIn .36s var(--ease-out)`; toasts `toastIn .2s`.
- **Reduced motion:** `prefers-reduced-motion: reduce` disables all animation and transition, and section switches swap content with no `viewIn` animation.
- **Removed on purpose:** no pointer-following sheen listener or `--sx/--sy` custom properties, no `groundDrift` background animation, no pulsing now-stop halo.

### Onboarding
- Centred 700px quiet-glass panel (30px radius, 40×44 padding): a 132px route-rule motif (ink-3 → jade line with end stations), a 42px/700 display headline, 17px ink-2 lead at 52ch, three 46px actions — ink primary "Add your vehicle", glass "Import from Drivvo" (opens the Drivvo CSV picker) and glass "Import a backup" (wrap/stack on phone) — and three feature points with 38px flat tinted icon chips separated by a hairline.

## Do's and Don'ts

### Do:
- **Do** keep chrome monochrome ink: primary buttons, active section items/tabs/chips/segments are ink fill with `--on-primary` text (flipping to porcelain in the dark).
- **Do** keep the data inks strict: jade = income/positive, amber = cost/due soon/next stop, vermilion = overdue/danger/now stop; structure and services stay ink.
- **Do** use the quiet glass recipe: translucent fill + 24px/150% blur + 1px hairline + single inset top highlight + faint top wash + soft neutral shadow; solid fill fallback without blur.
- **Do** keep neutrals truly neutral (Paper #F4F4F2, Graphite #0D0D0F) and shadows neutral black; warmth belongs only to amber data.
- **Do** use the GLVSKY wordmark as drawn (currentColor ink, 22px desktop, 16px phone, alone in the top bar) with `role="img"` and `aria-label="Glovesky"`.
- **Do** keep the Bento Instrument: hero Service Line with folded stats, checklist, ledger, cost peek — never a row of repeated KPI tiles.
- **Do** put the sections in the vertical glass icon rail on desktop (outline glyphs idle, filled glyph on the ink/porcelain active circle), and keep the phone bottom capsule transparent with icon-only buttons and a circular jade-glyph active disc (no visible labels, no dot, no coloured fill).
- **Do** use tabular lining numerals for every measurement; keep tracking at or above -0.04em.
- **Do** make Service Line stops real buttons with aria-labels/titles; clamp the next-stop label 12–88%; keep section switches to the 160ms `.main` fade + 6px nudge; honour prefers-reduced-motion.
- **Do** keep phone hit areas at least 44px: expand transparent `::before` boxes on `.stop` (inset -7px), `.check-btn` (inset -7px), `.btn-done` (inset -6px) and `.icon-btn` (inset -4px) without enlarging the drawn control.
- **Do** make one-tap mutations reversible: Mark done shows an Undo action in its toast that restores the prior record.
- **Do** keep body/placeholder contrast ≥4.5:1 in both appearances (badges use solid danger #C9372C so white text passes); keep active-segment counts inheriting the thumb text colour at reduced opacity.
- **Do** mark active nav/tab with `aria-current="page"` and chips/segments with `aria-pressed`; trap and restore dialog focus.

### Don't:
- **Don't** reintroduce cobalt/blue, the old HTC Sense / Symbian Belle material (black gloss pseudo-3D bars, gel gradients, flip-clock digit tiles, green glows) or the legacy Android XML palette (#ECEEE9 / #16414D / #F2C230).
- **Don't** reintroduce the rejected skeuomorphic layer: resin gloss caps, beveled/machined rims, inset bottom-shadow stacks, engraved text shadows, LED glows, LCD scanlines, glass-cylinder chart bars, sheet grabbers, pulsing now-stop halos, drifting backgrounds or a pointer-following spotlight light.
- **Don't** reintroduce the brown/cream "Ink & Ember" warmth (Porcelain #F3F0EA, Smoked Ink #0F0D0B, peach/amber washes) — it read as muddy; the ground is neutral paper/graphite.
- **Don't** give the bottom tab bar a coloured fill or an opaque bar; it is clear glass with a circular `--tab-active` disc and a jade active glyph, and never shows text labels or a dot.
- **Don't** add a third theme or hard-code theme colours outside `:root` and `:root[data-appearance="dark"]`.
- **Don't** use gradient text, coloured halos/glows, hard offset shadows, or coloured left-border strips on cards/rows.
- **Don't** wrap the wordmark in a tile or square, or re-colour it with amber/jade/vermilion.
- **Don't** truncate stat labels or feet on phone (labels wrap/ellipsis is for overlong names only; stats go 2×2 and feet wrap; row meta clamps to two lines on phone).
- **Don't** nest glass cards: reminders inside the Dashboard card are flat inset rows/checklist items.
- **Don't** use native select chevrons, browser default focus rings, or body copy below 12px.
- **Don't** shrink drawn controls below 32px or leave phone hit areas under 44px (38px icon buttons, 40px buttons, 44px fields, 54px tab items; 44px hit areas on stops, beads, Done pill and icon buttons).
