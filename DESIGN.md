---
name: Glovesky
description: Private vehicle service book and cost tracker in adaptive liquid glass — Ink & Ember, Bento Instrument, and the Service Line odometer route.
colors:
  porcelain: "#F3F0EA"
  smoked-ink: "#0F0D0B"
  ink: "#1B1714"
  ink-2: "#4D443B"
  ink-3: "#73695E"
  ink-dark: "#F5EFE6"
  ink-2-dark: "#D0C5B7"
  ink-3-dark: "#A59A8B"
  glass-light: "#FFFFFF"
  glass-dark: "#25201B"
  jade: "#0C7657"
  jade-fill: "#0F9D76"
  jade-dark: "#4FD6A8"
  amber-ink: "#8A5300"
  amber-fill: "#D98A12"
  amber-dark: "#FFC067"
  vermilion-ink: "#B3341A"
  vermilion-fill: "#E4491F"
  vermilion-dark: "#FF8A6B"
typography:
  display:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Display, Segoe UI Variable Display, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "42px"
    fontWeight: 780
    lineHeight: 1.04
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Display, Segoe UI Variable Display, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "30px"
    fontWeight: 760
    lineHeight: 1.08
    letterSpacing: "-0.028em"
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Text, Segoe UI Variable Text, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "14.5px"
    fontWeight: 650
    lineHeight: 1.45
    letterSpacing: "-0.005em"
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Text, Segoe UI Variable Text, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Text, Segoe UI Variable Text, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "10.5px"
    fontWeight: 650
    letterSpacing: "0.09em"
  readout:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Display, Segoe UI Variable Display, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "46px"
    fontWeight: 780
    lineHeight: 1
    letterSpacing: "-0.04em"
    fontFeature: "tabular-nums lining-nums"
rounded:
  sm: "14px"
  md: "18px"
  lg: "22px"
  xl: "26px"
  2xl: "30px"
  pill: "999px"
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
    textColor: "{colors.porcelain}"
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
    textColor: "{colors.porcelain}"
    rounded: "{rounded.pill}"
    height: "36px"
    padding: "0 16px"
  nav-item-active:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.porcelain}"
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
    backgroundColor: "{colors.porcelain}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "18px 20px"
  service-line:
    backgroundColor: "{colors.porcelain}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "22px 24px 18px"
---

# Design System: Glovesky

## Overview

**Creative North Star: "The Pocket Service Book"**

Glovesky is the glovebox logbook you can trust: private, plain-spoken about what was done and what it cost, calm under pressure. The material is **adaptive liquid glass** — Porcelain Daylight (warm white frosted glass over a dawn sky) by day, Smoked Ink (warm charcoal glass over ember-lit night) by night — swapped by system appearance from one token set.

The signature move is **the Service Line**: the odometer is a route. Past services are ink stations already passed, the current reading is the vermilion "now" stop, and odometer reminders are hollow amber next stops ahead on a dashed future segment. The dashboard is a **Bento Instrument**: an asymmetric grid with the Service Line hero spanning wide with the month stats folded inside it, a compact reminders checklist beside it, the recent record ledger below-left and a six-month cost peek below-right. No repeated KPI tile row, no per-section card stack.

Navigation follows the same instrument logic: on desktop a floating glass top bar holds the brand, vehicle picker and storage note, and the sections live in a translucent segmented control directly under the page title; on phone a sticky glass top bar carries brand, vehicle and Garage, while the bottom navigation is a clear transparent glass capsule whose active item is a brighter glass pill with ink text and a small ink dot — never a coloured fill.

**Key Characteristics:**
- Ink chrome: primary buttons, active segments and active pills are ink (dark in daylight, porcelain in the dark), not a brand colour.
- Ember data inks: jade for income/positive, amber for costs/due soon, vermilion for overdue and the route's now-stop, ink for services and structure.
- The Service Line odometer route with clickable stations and a breathing now-stop.
- Bento dashboard: hero Service Line + folded stats, reminders checklist, ledger, cost peek — no KPI tile row.
- Adaptive liquid glass: translucent fill, 24px blur, top specular wash, light rim, inset highlight and offset shadow; solid fallback when blur is unsupported.
- One system type voice with tabular lining numerals for every measurement.

## Colors

Ink chrome plus four data inks. Light values live in `:root` of `web/style.css`; `:root[data-appearance="dark"]` swaps them. No blue anywhere.

### Primary
- **Ink chrome** (#1B1714 day / #F5EFE6 night): the primary fill for buttons, active segment/section items, active chip, checkbox accent, selected vehicle tile and focus ring. Text on it is `--on-primary` (#FCFAF6 day / #1B1714 night).
- **Ink soft** (rgba(27,23,20,.08) day / rgba(255,255,255,.10) night): tinted circles and subtle selected rows.

### Secondary
- **Porcelain** (#F3F0EA) and **Smoked Ink** (#0F0D0B): the two grounds; each page background is a soft sky-wash gradient of those grounds with faint ember, amber and jade washes.
- **Glass Light / Glass Dark** (#FFFFFF at 55% / rgb(37,32,27) at 50%): the frosted panel fill behind every glass surface.

### Tertiary
- **Jade** (#0C7657 ink / #0F9D76 fill / #4FD6A8 dark): income, positive balances, Done button, good pills, income chart series.
- **Amber** (#8A5300 ink / #D98A12 fill / #FFC067 dark): costs and "other" series, due-soon countdowns and pills, the stats strip's spent value, due-reminder hollow rings and the cost icon chips.
- **Vermilion** (#B3341A ink / #E4491F fill / #FF8A6B dark): overdue reminders and counts, negative values, cost totals, destructive actions, error text, the route's now-stop and its halo.

### Neutral
- **Ink / Ink 2 / Ink 3** (#1B1714, #4D443B, #73695E day; #F5EFE6, #D0C5B7, #A59A8B night): primary text, secondary copy, tertiary labels. All clear 4.5:1 on the glass fill in both appearances (measured: 16.8 / 9.0 / 5.1 day; 15.1 / 10.2 / 6.3 night).
- **Hairline** (rgba(27,23,20,.12) day / rgba(255,255,255,.12) night): dividers, chart gridlines, stat separators and field edges.

**The Ink Chrome Rule.** Chrome is monochrome: primary buttons, active tabs/segments/chips, focus and selected vehicles are ink-on-glass (flipping to porcelain in the dark). Colour is never used for chrome.

**The Transit Ink Rule.** Each data ink means one thing everywhere: jade = income/positive, amber = cost/due soon/next stop, vermilion = overdue/danger/now stop. Structural data (service series, past rail, past stations) stays ink.

**The Adaptive Ground Rule.** Only two grounds exist — Porcelain Daylight and Smoked Ink — chosen by system appearance via `data-appearance`; no third theme and no raw hex outside the custom properties. When backdrop-filter is missing, panels fall back to the solid glass fill so contrast never depends on blur.

## Typography

**Display Font:** the system display stack (`-apple-system, SF Pro Display, Segoe UI Variable Display, Roboto, Helvetica Neue`) — headlines and the odometer readout.
**Body Font:** the same humanist system sans at text weights (`SF Pro Text`, Segoe UI Variable Text, Roboto).
**Label/Mono Font:** the monospace stack (`ui-monospace, SF Mono, Roboto Mono, Menlo, Consolas`) is used only for machine readouts — chart axis ticks, pairing code and sync addresses.

**Character:** modern platform typography, tightly tracked at display sizes and open at body sizes. Weight and scale, not a second typeface, carry hierarchy.

### Hierarchy
- **Display** (780, 42px desktop / 34–30px phone, 1.04, -0.035em): onboarding headline only.
- **Headline** (760, 30px desktop / 26px phone, 1.08, -0.028em): page titles.
- **Readout** (780, 46px desktop / 40–36px phone, 1, -0.04em, tabular): the odometer in the Service Line; report totals at 26px; folded stats at 20px (18px phone).
- **Title** (650–680, 14.5px): row titles, reminder/checklist titles, card headings, panel titles.
- **Body** (400–550, 15px, 1.5): subtitles 13.5–14px, footnotes/hints 12.5–13px, never below 12px.
- **Label** (650–720, 10–11px, 0.08–0.10em, uppercase): stat labels, KPI-like eyebrows, card-foot keys, the odometer eyebrow; sentence-case form labels at 11–12px.

**The Single Voice Rule.** One humanist system sans carries the whole interface; the mono stack never sets prose.

**The Tabular Measurement Rule.** Money, odometer readings, distances, counts and axis labels always set `font-variant-numeric: tabular-nums lining-nums`; tracking stops at -0.04em.

## Layout

**Desktop (≥900px):** a floating glass top bar (16px inset, 60px tall) holds the brand, the vehicle picker and the storage note. The main column is a 1180px max-width canvas with 24px side padding. A page head (title + subtitle + primary action) is followed by a translucent segmented control listing the six sections (Dashboard, Services, Costs, Reminders, Reports, Garage) with `aria-current` on the active one. Settings-style sections (Services, Costs, Reminders, Reports, Garage) keep their card layouts; the Dashboard is the **Bento Instrument**: `grid-template-columns: 1.95fr 1fr` with the Service Line hero + folded stats in the wide first cell, the Needs attention checklist in the narrow first-row cell, the Recent ledger in the wide second-row cell and the six-month cost peek in the narrow cell. Cards never stack as repeated KPI tiles.

**Responsive changes:** ≤1080px the folded stats wrap to a 2×2 grid. ≤899px the top bar hides; a sticky floating glass top bar (brand, vehicle select, Garage button) sits above the content; the section segmented control is hidden; the Bento collapses to one column in order (hero, checklist, ledger, cost peek); the bottom navigation appears as a clear transparent glass capsule (Home, Services, Costs, Reminders, Reports) with a brighter glass active pill, ink text and a 4px ink dot; modals become bottom sheets (28px top radius); garage becomes one column; form controls become 16px. ≤420px the readout drops to 36px, stats to 17px, the form grid becomes one column and reminder actions wrap.

**Spacing rhythm:** 6 / 10 / 14 / 18 / 22 / 32px. Bento gap 14px; page head 12px above the section control, which sits 18px above content; card padding 18×20px (14×16px phone); rows 10×12px; buttons 40px (34px small); inputs 44px; tab items 54px; toasts 28px from the bottom (92px on phone to clear the capsule).

**The Floating Bar Rule.** Navigation is always a floating glass pane, never an edge-to-edge bar: 16px inset top bar on desktop, 12px inset top bar and bottom capsule on phone. Content scrolls underneath.

**The Bento-First Rule.** The dashboard is one asymmetric bento canvas, never a stack of equal cards: hero wide, companion narrow, ledger wide, peek narrow. On phone it becomes a single ordered column.

## Elevation & Depth

Depth is material. The page ground is a sky-wash gradient; every panel is a frosted translucent fill (`backdrop-filter: blur(24px) saturate(170%)`) with a radial top-left specular wash, a 1px light rim, a 1px inset top highlight and an offset shadow (tight 1–2px contact + long soft ambient). Modal backdrops blur the page 8px and dim it; dialogs and toasts sit above everything. The bottom tab capsule is deliberately lighter than the panels (clear glass) so it floats over content without competing with it. The Service Line is the only recessed gesture: a hairline base rail filled ink to "now", then a dashed future segment; stations are ringed in the surface colour so they read on both grounds. No zero-offset halos, no hard offset shadows.

### Shadow Vocabulary
- **Glass panel day** (`inset 0 1px 0 rgba(255,255,255,.95), 0 1px 2px rgba(27,20,12,.05), 0 16px 38px -16px rgba(40,30,18,.28), 0 6px 14px -8px rgba(40,30,18,.12)`): cards, sidebar top bar, view-seg, panels.
- **Glass panel night** (`inset 0 1px 0 rgba(255,255,255,.20), 0 22px 46px -18px rgba(0,0,0,.70), 0 8px 18px -10px rgba(0,0,0,.45)`): the same on Smoked Ink.
- **Dialog** (`inset 0 1px 0 var(--glass-hi), 0 30px 70px -24px rgba(40,30,18,.42)` day / `rgba(0,0,0,.80)` night).
- **Primary action** (`inset 0 1px 0 rgba(255,255,255,.32), 0 8px 20px -8px rgba(20,15,10,.55), 0 2px 6px rgba(20,15,10,.2)`): ink/porcelain primary buttons, active segments and section items.
- **Station** (`0 0 0 3px var(--surface-solid), 0 2px 5px rgba(27,20,12,.25)`): rings every stop dot off the rail.
- **Tab capsule** (`inset 0 1px 0 var(--glass-hi), var(--shadow)`): floats on a lighter fill (`--tabbar-fill`); active item adds `var(--tab-active)` and a softened shadow.
- **Field** (`inset 0 1px 2px rgba(27,20,12,.05)`); focus adds `0 0 0 3px var(--primary-soft)` and ink border.

**The Blurred-Surface Rule.** Raised surfaces are glass: translucent fill + blur + light rim + inset highlight. Elevation comes from blur, opacity and shadow weight, never a dark 1px border or a hard offset.

**The State-Only Colour Rule.** Saturated inks appear only where they carry meaning or state. Chrome is ink; structure is ink; colour is data.

## Shapes

Controls are capsules (999px) and content containers are rounded panes: 14px for inputs, selects, rows and nav controls; 18px for reminder/checklist rows; 22px for cards and the top bar; 26px for the Service Line panel, modals and the phone tab capsule; 30px for the onboarding panel. Icon chips are circles (30–52px). Stats are bare cells separated by a 1px hairline, not mini cards. Chart bars are 6px-top-radius capsules resting 24px above their labels; tracks are 10px capsules. The only rules are 1px hairlines and dashed gridlines.

**The Nested-Corner Rule.** Inner elements take the next smaller radius (row 14–16 inside a 22–26 panel; capsule 999 inside anything); nothing repeats the parent's radius inside it.

**The Capsule-or-Pane Rule.** Interactive controls are capsules; content containers are panes (22–26px). Only pills, chips, icon chips, stats separators, bars and tracks are fully round.

## Components

### Buttons
- **Shape:** 40px-tall capsules, 18px side padding, 14px/650 label, 17px icon; small 34px/13px.
- **Primary:** ink fill under a white top gloss (`linear-gradient(180deg, rgba(255,255,255,.22), transparent 46%), var(--primary)`), `--on-primary` text, 1px light rim (dark mode flips to porcelain fill with dark ink text); hover brightens 5%, active scales to .98.
- **Ghost / subtle / danger / solid:** neutral translucent glass, transparent outline, soft vermilion-tinted danger, solid vermilion confirm (white text).
- **Icon buttons:** 38px circles, transparent, hover with a subtle ink wash; delete-hover fills vermilion.

### Chips, Segmented & Section Controls
- **Filter chips:** 36px capsules in glass fill; active chip is ink fill with `--on-primary` text.
- **Costs/Income segmented control:** a `--well` capsule track with 34px pill buttons; active thumb ink with `--on-primary` text; counts inside.
- **Section segmented control (desktop, under the page title):** a translucent glass capsule listing Dashboard, Services, Costs, Reminders, Reports, Garage (badge in vermilion); active item is ink fill with `--on-primary` text and `aria-current="page"`. Hidden on phone, where the bottom capsule takes over.

### Cards, Bento Tiles & Folded Stats
- **Cards:** glass panes, radius 22px, with a plain `card-head` (16px 20px padding, 14px/680 title, cobalt-free ink link on the right) — no header bars or underlines.
- **Bento:** Dashboard grid (see Layout); hero = Service Line panel; `bento-due` = card with a compact checklist; `bento-recent` = card with the record ledger; `bento-peek` = card with a six-bar cost peek and a six-month total.
- **Folded stats:** inside the Service Line panel below a hairline — four bare cells in a 4-up row (2×2 ≤1080px), each with a 10px uppercase ink-3 label, a 20px/760 tabular value (amber for Spent, jade for Income, ink otherwise) and an 11.5px ink-2 foot that wraps.
- **Cost peek:** six small stacked bars (ink services, amber other costs) with 10px ink-3 month labels, an accessible aria-label, and a footer total; the card head links to Reports.
- **Empty states:** centred inside a card with a 52px ink-soft circle icon, 16px title, 13.5px 44ch copy and an ink pill CTA.

### Inputs & Fields
- **Style:** 44px translucent wells (`--field-bg`) with a 1px `--field-line` rim, 14px radius, inset 1px shadow, 15px ink text and ink-3 placeholder; labels are 11px/650 ink-2.
- **Focus:** ink-2 border and a 3px `--primary-soft` ring; errors add a vermilion border/soft ring and a red 12.5px message; warnings use amber border and message.
- **Selects:** appearance removed, custom `--chevron` SVG at right 13px; options use `--menu-bg` and ink. Date inputs and pickers follow `color-scheme` from the active ground.
- **Phone:** fonts become 16px so Android WebView does not focus-zoom.

### Service Line (signature)
- **Header:** 10.5px uppercase ink-3 "Current odometer" label; a 46px/780 tabular reading with 16px ink-2 unit; vehicle identity line right-aligned (wraps under the reading on phone).
- **Rail:** 68px-tall track with a hairline base rail (3px, 26px from top), a solid ink-2 "past" segment up to the current station, and a dashed ink-3 future segment. Past service stations are ink-2 dots; due reminders are hollow amber rings (vermilion when overdue); the "now" stop is a 15px vermilion dot with a slowly breathing vermilion-soft halo (paused under reduced motion). The first upcoming stop carries a pill label clamped 12–88% with the reminder name and odometer.
- **Stops are controls:** past service and due reminder stops are 30px buttons opening the matching edit modal; each carries an aria-label and title; the track has a group aria-label summarising the route. The "now" stop is aria-hidden.
- **Foot:** ink-2 12.5px line with bold tabular values for "Tracked …", last-reading source and "Next <title> at <odometer> · <status>".

### Reminders Checklist & Cards
- **Checklist (Dashboard):** compact rows with a status dot (vermilion overdue, amber soon, ink-3 otherwise), a two-line text button (13.5px/640 title, 11.5px meta coloured by state) opening the reminder, and a 32px circular check button (Done) — no card per item, hairline between rows. Up to four overdue/soon items, else the next reminder, else the empty note.
- **Reminder cards (Reminders view / archive):** glass panes with 18px radius, 38px tinted icon chip, 14.5px/640 title, ink-2 due line, status-coloured countdown, a jade-soft "Done" pill (icon-only ≤899px) and a status pill. Saved ones are flat inset rows inside cards (no nested glass).
- **Pills:** 11px/650 sentence-case capsules — overdue vermilion-soft/vermilion-ink, soon amber-soft/amber-ink, ok neutral-soft/ink-2, good jade-soft/jade.

### Navigation
- **Desktop top bar:** floating glass capsule (16px inset) with the 34px ink chrome brand tile (the gauge icon in `--on-primary`), 15px/700 name, 11.5px ink-3 subtitle, a 40px translucent vehicle select with chevron, and a right-aligned 11.5px ink-3 storage note ("On this Mac · …") hidden under 1180px.
- **Section control:** translucent glass capsule under the page title (see Chips/Segmented).
- **Phone top bar:** sticky 22px-radius glass capsule holding the 32px ink brand tile, compact name, 38px glass vehicle select (16px text) and a circular Garage button that fills ink when active.
- **Phone tab capsule:** fixed 12px-inset capsule on `--tabbar-fill` (a clear glass, lighter than panels) with 18px blur, 54px items; 21px icon above a 10px/650 label in ink-2/ink-3. Active item: brighter glass pill (`--tab-active`), ink text and icon, plus a 4px ink dot under the label — no coloured fill. Overdue count is a vermilion capsule ringed in the surface colour.

### Modals, Menus & Toasts
- **Modal:** glass sheet at 26px radius (28px bottom sheet on phone), stronger glass fill, max-height 88vh (90vh phone), 19px/720 title, 38px circular close, body padding 22px with 14px gaps, footer with ghost Cancel and ink primary submit (dark vermilion Delete left). Backdrop dims with 8px blur; panel scales/pops in from 10px and 0.985; sheets slide up 26px. Focus is trapped and returned.
- **Add menu:** narrow modal with 36px tinted icon chips, 14.5px titles and 12.5px descriptions.
- **Toast:** floating glass capsule, 13.5px/600 ink text, enters with an 8px rise; 28px from bottom (92px phone).

### Charts & Breakdowns
- **Month chart (Reports):** 12 columns; dashed hairline gridlines at 10px mono ink-3 ticks; stacked capsule bars (ink services, amber other costs, jade income) with 6px rounded tops resting on the zero line; 24px label strip below with every other month labelled; empty months show a 3px hairline stub.
- **Category breakdown:** 13.5px/620 names, 10px capsule tracks in `--well`, amber fills (top item full, others 50% opacity) and right-aligned tabular amounts.
- **Legend:** 10px round dots in the same inks with 12px ink-2 labels.

### Onboarding
- Centred 700px glass panel (30px radius, 40×44 padding): a 132px route-rule motif (ink-3 → amber → vermilion line with end stations), a 42px/780 display headline, 17px ink-2 lead at 52ch, ink primary + glass ghost actions at 46px, and three feature points with 38px tinted icon chips separated by a hairline.

## Do's and Don'ts

### Do:
- **Do** keep chrome monochrome ink: primary buttons, active section items/tabs/chips/segments are ink fill with `--on-primary` text (flipping to porcelain in the dark).
- **Do** keep the data inks strict: jade = income/positive, amber = cost/due soon/next stop, vermilion = overdue/danger/now stop; structure and services stay ink.
- **Do** build every panel from the glass recipe: translucent fill + backdrop blur (24px/170%) + top specular wash + light rim + inset highlight + offset shadow; solid fill fallback without blur.
- **Do** keep the Bento Instrument: hero Service Line with folded stats, checklist, ledger, cost peek — never a row of repeated KPI tiles.
- **Do** put the sections in the translucent segmented control under the page title on desktop, and keep the phone bottom capsule transparent with a brighter glass active pill + ink dot (no coloured fill).
- **Do** use tabular lining numerals for every measurement; keep tracking at or above -0.04em.
- **Do** make Service Line stops real buttons with aria-labels/titles; clamp the next-stop label 12–88%; honour prefers-reduced-motion on the now-stop pulse.
- **Do** keep body/placeholder contrast ≥4.5:1 in both appearances; mark active nav/tab with `aria-current="page"` and chips/segments with `aria-pressed`; trap and restore dialog focus.

### Don't:
- **Don't** reintroduce cobalt/blue, the old HTC Sense / Symbian Belle material (black gloss pseudo-3D bars, gel gradients, flip-clock digit tiles, green glows) or the legacy Android XML palette (#ECEEE9 / #16414D / #F2C230).
- **Don't** give the bottom tab bar a coloured active fill or an opaque bar; it is clear glass with a brighter glass pill.
- **Don't** add a third theme or hard-code theme colours outside `:root` and `:root[data-appearance="dark"]`.
- **Don't** use gradient text, zero-offset coloured halos, hard offset shadows, dark 1px card borders, or coloured left-border strips on cards/rows.
- **Don't** truncate stat labels or feet on phone (labels wrap/ellipsis is for overlong names only; stats go 2×2 and feet wrap; row meta clamps to two lines on phone).
- **Don't** nest glass cards: reminders inside the Dashboard card are flat inset rows/checklist items.
- **Don't** use native select chevrons, browser default focus rings, or body copy below 12px.
- **Don't** shrink touch targets below 32px (38px icon buttons, 40px buttons, 44px fields, 54px tab items).
