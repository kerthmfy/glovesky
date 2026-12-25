---
name: Glovesky
description: Subscription-free vehicle service book and cost tracker in the HTC Sense / Symbian Belle dark-glass idiom.
colors:
  obsidian-void: "#090b0c"
  obsidian-glass: "#1b2024"
  silver: "#f1f5f7"
  silver-mute: "#b2bec6"
  steel-mute: "#97a4ad"
  hairline: "#2c343a"
  htc-signal-green: "#9bd13f"
  lime-glow: "#d3f58a"
  moss-deep: "#5c9414"
  green-ink: "#0f1c00"
  petrol-ice: "#5ec2ec"
  petrol-highlight: "#a6e3fa"
  petrol-deep: "#1e7fa9"
  copper-ember: "#ffa13c"
  copper-highlight: "#ffc98b"
  amber-signal: "#ffd05a"
  brake-red: "#ff6a5c"
  brake-red-deep: "#c9271a"
typography:
  display:
    fontFamily: "Nokia Sans, NokiaPureText, Roboto, Helvetica Neue, Arial, Droid Sans, sans-serif"
    fontSize: "40px"
    fontWeight: 700
    lineHeight: 1.06
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "Nokia Sans, NokiaPureText, Roboto, Helvetica Neue, Arial, Droid Sans, sans-serif"
    fontSize: "27px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Nokia Sans, NokiaPureText, Roboto, Helvetica Neue, Arial, Droid Sans, sans-serif"
    fontSize: "14.5px"
    fontWeight: 700
    lineHeight: 1.45
    letterSpacing: "-0.005em"
  body:
    fontFamily: "Nokia Sans, NokiaPureText, Roboto, Helvetica Neue, Arial, Droid Sans, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "Nokia Sans, NokiaPureText, Roboto, Helvetica Neue, Arial, Droid Sans, sans-serif"
    fontSize: "10.5px"
    fontWeight: 700
    letterSpacing: "0.07em"
  odometer:
    fontFamily: "Roboto Mono, Droid Sans Mono, SF Mono, Menlo, Consolas, monospace"
    fontSize: "34px"
    fontWeight: 800
    lineHeight: 1
    fontFeature: "tabular-nums lining-nums"
rounded:
  xs: "8px"
  input: "9px"
  s: "10px"
  s-plus: "12px"
  base: "14px"
  modal: "16px"
  odometer: "18px"
  pill: "999px"
spacing:
  xxs: "4px"
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "20px"
  xl: "30px"
components:
  button-primary:
    backgroundColor: "{colors.htc-signal-green}"
    textColor: "{colors.green-ink}"
    rounded: "{rounded.s}"
    height: "38px"
    padding: "0 15px"
  button-ghost:
    backgroundColor: "{colors.obsidian-glass}"
    textColor: "{colors.silver}"
    rounded: "{rounded.s}"
    height: "38px"
    padding: "0 15px"
  button-danger-solid:
    backgroundColor: "{colors.brake-red-deep}"
    textColor: "#ffffff"
    rounded: "{rounded.s}"
    height: "38px"
    padding: "0 15px"
  chip-active:
    backgroundColor: "{colors.htc-signal-green}"
    textColor: "{colors.green-ink}"
    rounded: "{rounded.pill}"
    height: "34px"
    padding: "0 15px"
  nav-item-active:
    backgroundColor: "{colors.htc-signal-green}"
    textColor: "{colors.green-ink}"
    rounded: "{rounded.s}"
    height: "40px"
    padding: "0 12px"
  input-field:
    backgroundColor: "{colors.obsidian-void}"
    textColor: "{colors.silver}"
    rounded: "{rounded.input}"
    height: "40px"
    padding: "0 11px"
  glass-card:
    backgroundColor: "{colors.obsidian-glass}"
    textColor: "{colors.silver}"
    rounded: "{rounded.base}"
    padding: "18px 20px"
  kpi-tile:
    backgroundColor: "{colors.obsidian-glass}"
    textColor: "{colors.silver}"
    rounded: "{rounded.base}"
    padding: "14px 15px 13px"
  odometer-panel:
    backgroundColor: "{colors.obsidian-void}"
    textColor: "{colors.silver}"
    rounded: "{rounded.odometer}"
    padding: "22px 24px 18px"
  reminder-card:
    backgroundColor: "{colors.obsidian-glass}"
    textColor: "{colors.silver}"
    rounded: "{rounded.s-plus}"
    padding: "12px 14px 12px 12px"
---

# Design System: Glovesky

## Overview

**Creative North Star: "The Pocket Service Book"**

Glovesky is the glovebox logbook you can actually trust: private, always at hand, plain-spoken about what was done and what it cost. It is calm and honest — no account, no ads, no subscription — and the interface should read as a dependable record, not a toy. The user picked this quieter, paper-plain anchor over an era-literal retro trip, and it shows in the restraint: one clear page title, one primary action, numbers that tabulate cleanly, copy that says exactly what will happen.

The material that carries the book is the pinned HTC Sense / Symbian Belle glass of 2010–2012 handsets. Every widget is a rounded black-glass tile with a steel-grey body gradient, a white top specular cap, a 1px black rim and a cast shadow; primary controls are HTC-green gel buttons that press down a pixel when held; the odometer is a flip-clock readout of silver digits on split black-glazed tiles. The logbook supplies the order and the honesty; the glass supplies the era and the touchability. Brand lives in exact details — green only where something is on, LED glow only where something is alerting, mono digits only where a machine speaks.

The app is always dark. Desktop is a two-panel instrument panel (232px sidebar + 1000px content column) for sitting down with the records and reports; phone (≤899px) is one column with a sticky top bar and a bottom tab bar for one-thumb logging at the fuel pump. Copy is plain first-person English ("Your data stays here", "Nothing due in the next 30 days"), never marketing.

**Key Characteristics:**
- Dark glass panels with a specular cap, 1px black rim, inset bevel and cast shadow on every raised surface.
- One luminous accent — HTC Signal Green — for primary actions, active states and positive values.
- Semantic status families — Petrol Ice for services/distance/sync, Copper Ember for costs, Amber Signal for due soon, Brake Red for overdue/danger — always with matching glow.
- Signature hardware moments: the flip-clock odometer, the green LCD pairing code, mono sync addresses.
- Desktop sidebar shell with a fixed bottom tab bar, sticky top bar and bottom-sheet modals on phone.
- One handset sans stack for all human text; mono with tabular numerals for machine readouts and money.

## Colors

The palette is obsidian glass and silver text, lit by one HTC-green signal plus four semantic LED families; every value is declared once as a CSS custom property in `web/style.css` `:root`.

### Primary
- **HTC Signal Green** (#9bd13f): the only "on" colour — primary buttons, active sidebar item, active tab, selected chip, segmented thumb, Done buttons, positive money and focus accents.
- **Lime Glow** (#d3f58a): the highlight green — link buttons, focus-visible outline, select chevron, odometer unit, active tab label and LED.
- **Moss Deep** (#5c9414): deep green gradient stop and secondary green for subtle positive text.
- **Green Ink** (#0f1c00): dark ink that sits on top of green gel fills.

### Secondary
- **Petrol Ice** (#5ec2ec): services, distance, the cost-per-unit KPI chip, service segments in charts and the sync address readout.
- **Petrol Highlight** (#a6e3fa): lightened mono readouts such as sync addresses.
- **Petrol Deep** (#1e7fa9): deep gradient stop for service bars and chart fills.

### Tertiary
- **Copper Ember** (#ffa13c): costs and "other" expenses — cost rows, the spent-this-month KPI chip, non-service chart segments, odometer warnings.
- **Copper Highlight** (#ffc98b): due-soon countdown text and copper gloss highlights.
- **Amber Signal** (#ffd05a): due-soon pills and amber count badges.
- **Brake Red** (#ff6a5c): overdue and danger — negative values, overdue countdowns, balance totals, error text and borders.
- **Brake Red Deep** (#c9271a): deep red gradient stop for solid destructive buttons and overdue alert badges.

### Neutral
- **Obsidian Void** (#090b0c): page canvas base, scrollbar track, field wells and the recessed odometer housing.
- **Obsidian Glass** (#1b2024): the base colour of every widget panel behind its glass gradient.
- **Silver** (#f1f5f7): primary text — headings, row titles, values.
- **Silver Mute** (#b2bec6): secondary copy — page subtitles, descriptions, KPI feet.
- **Steel Mute** (#97a4ad): tertiary copy — hints, uppercase labels, empty-state copy and chart labels.
- **Hairline** (#2c343a): dividers, separators and muted dots between row meta parts.

**The One Green Signal Rule.** HTC Signal Green is reserved for "on": the primary action on a page, the active navigation state, the chosen chip or segment, positive money and the Done action. It never fills a background or decorates a heading; its rarity is what makes active state legible.

**The Semantic Hue Rule.** A hue family means exactly one thing everywhere: Petrol Ice is services/distance/sync, Copper Ember is cost, Amber Signal is due soon, Brake Red is overdue/danger/negative. A colour never migrates to a meaning outside its family.

**The Always-Dark Rule.** There is no light theme. The document sets `color-scheme: dark`, native date pickers and select menus stay dark, and every surface is obsidian glass with silver text.

## Typography

**Display Font:** Nokia Sans (falls back to NokiaPureText, Roboto, Helvetica Neue, Arial, Droid Sans, sans-serif) — the single `--font` stack for all human text.
**Body Font:** the same stack; the interface never mixes in a second sans.
**Label/Mono Font:** Roboto Mono (falls back to Droid Sans Mono, SF Mono, Menlo, Consolas, monospace) — the `--mono` stack for machine readouts only.

**Character:** an early-2010s handset UI sans — compact, upright, faintly technical, legible at small sizes on glossy hardware. It carries no editorial pretension; weight and tracking do the hierarchy work.

### Hierarchy
- **Display** (700, 40px desktop / 32px phone, 1.06 line-height, -0.015em, letter-spacing): the onboarding hero headline only.
- **Headline** (700, 27px desktop / 24px phone, 1.1 line-height, -0.01em): every page title (`h1`), with a soft green text-shadow on desktop.
- **Title** (700, 14.5px, 1.45 line-height, -0.005em): row titles, reminder titles, menu items and vehicle names; card-head headings are uppercase 12px/800 with 0.09em tracking.
- **Body** (400, 15px, 1.45 line-height): page subtitles and descriptions at 13.5–14px, modal copy at 14px, footnotes at 12.5–13px, never below 12px; long copy holds a 42–60ch measure.
- **Label** (700–800, 10.5px, 0.07–0.14em tracking, uppercase): field labels, KPI labels, chart titles and eyebrows; 9.5–11px on phone; card headers 12px.
- **Odometer** (800 mono, 34px desktop / 25px phone / 22px small phone, line-height 1, tabular lining numerals): flip-clock digits only.

**The Uppercase Micro-Label Rule.** Any text below 12.5px is an uppercase, 700–800 weight, 0.05–0.14em tracked label — never a sentence and never a lowercase hint.

**The Machine Digits Rule.** Money, KPI values, chart axis labels, odometer figures, distances and counts use tabular lining numerals. Mono and wide tracking (0.01–0.18em) appear only on the odometer and LCD/address readouts.

**The Two-Stack Rule.** One handset sans stack for everything a person reads; the mono stack is for machines — flip digits, pairing code, sync address, chart axis ticks. No third typeface.

## Layout

**Desktop (≥900px):** a fixed 232px sidebar (full viewport height) holds the brand block, the vehicle switcher, six nav items (Dashboard, Services, Costs, Reminders, Reports, Garage) and a footer note about where the data lives. Main content sits in a 1000px max-width column centred after the sidebar with 30px side/top padding and 60px bottom padding. The page head is one row: title and subtitle on the left, the primary Add button on the right. The KPI band is 4 columns; the garage is a 2-column pair of stacks (vehicles + display left, sync + backup right) with a 14px gap.

**Responsive changes:** At ≤1080px the KPI band drops to 2 columns. At ≤899px the sidebar disappears; a sticky top bar shows the brand mark, vehicle select and Garage icon button over a 2px green bottom edge; a fixed 54px bottom tab bar appears with five items (Home, Services, Costs, Reminders, Reports); main padding becomes 16px sides and 96px bottom; page actions go full width; modals dock as bottom sheets (full width, 18px top radius, max-height 92vh); the garage becomes one column. At ≤420px KPI values drop to 18px, odometer tiles shrink to 30×44px with 22px digits, the form grid becomes one column, and reminder actions wrap to their own row.

**Spacing rhythm:** 4 / 8 / 12 / 16 / 20 / 30px. Sections are 20px apart and the page head sits 20px above content; card padding 18px×20px (14px×16px on phone); rows 12px×16px; repeated cards are 12–14px apart; sidebar nav items 40px tall; buttons 38px (32px small); fields 40px; toasts offset 28px from the bottom (78px on phone to clear the tab bar).

**The 232/1000 Frame Rule.** Desktop keeps the 232px sidebar and the 1000px content column; no page stretches to the full monitor width. The sidebar is navigation, the page column is the book.

**The Thumb-Bottom Rule.** On phone, every section lives in the bottom tab bar (Garage stays in the top bar), the page's single primary action is a full-width gel button under the page title, and every dialog rises from the bottom as a sheet.

## Elevation & Depth

Depth is layered dark glass, not flat tonal layering. The page is Obsidian Void with a faint 135° carbon-weave line pattern and a green radial glow in the upper right; above it every widget (KPI tile, card, reminder, button, badge) is a raised glass slab: a 4-stop steel-grey vertical gradient capped by a white top-half specular highlight, a 1px solid black rim, an inset white top edge and a cast drop shadow. Glow is stateful: green on primary and active controls, copper/amber on due soon, red on overdue, blue on ok rails; neutral resting surfaces stay glow-free. Modals sit at the top layer over a dim obsidian backdrop (rgba(2, 5, 7, .74)) with a deep cast shadow; toasts float above everything. The odometer is the one recessed element: an inner-shadowed bezel with concentric black rings reads as a dashboard gauge set into the panel, with its digits raised as 8px tiles inside it.

### Shadow Vocabulary
- **Widget drop (`--drop`)** (`0 2px 0 rgba(0, 0, 0, .55), 0 14px 26px -16px rgba(0, 0, 0, .95)`): under every glass widget, KPI tile and card.
- **Glass bevel** (`inset 0 1px 0 rgba(255, 255, 255, .22), inset 0 0 0 1px rgba(255, 255, 255, .04)`): the top specular line and inner hairline on cards and KPI tiles.
- **Gel button rest** (`inset 0 1px 0 rgba(255, 255, 255, .28), inset 0 -1px 0 rgba(0, 0, 0, .5), 0 1px 2px rgba(0, 0, 0, .7)`): every glass button at rest; active swaps to an inset 2px/6px shadow and translates 1px down.
- **Primary green halo** (`0 0 14px -4px rgba(155, 209, 63, .65)`): added to primary buttons, active nav/tab/chip/segments and the Done button.
- **Odometer bezel** (`inset 0 1px 0 rgba(255, 255, 255, .18), inset 0 0 0 1px rgba(255, 255, 255, .05), inset 0 -10px 18px rgba(0, 0, 0, .55), 0 0 0 2px #262d33, 0 0 0 3px #000, 0 2px 0 rgba(0, 0, 0, .6), 0 18px 30px -16px rgba(0, 0, 0, .95)`): the flip-clock gauge housing.
- **Digit tile** (`inset 0 1px 0 rgba(255, 255, 255, .5), inset 0 -2px 4px rgba(0, 0, 0, .65), 0 2px 3px rgba(0, 0, 0, .7)`): each odometer digit.
- **Modal lift** (`inset 0 1px 0 rgba(255, 255, 255, .2), 0 0 0 1px rgba(255, 255, 255, .05), 0 30px 60px -18px #000, 0 8px 20px rgba(0, 0, 0, .7)`): modal sheets.
- **Recessed well** (`inset 0 2px 4px rgba(0, 0, 0, .8), 0 1px 0 rgba(255, 255, 255, .1)`): inputs, selects, textareas, total lines and the segmented track.
- **Status rail glow** (`inset 2px 0 10px -5px rgba(255, 106, 92, .85)` overdue, `rgba(255, 182, 61, .75)` soon, `rgba(79, 182, 226, .65)` ok): the 5px left rail on reminder cards.

**The Black Rim Rule.** Every raised or recessed surface is bounded by `border: 1px solid #000` (or rgba(0, 0, 0, .8)) and at least one inset white top highlight. No surface floats on a soft shadow alone, and no border is a light grey line.

**The Glow-Means-State Rule.** Coloured box-shadow glow appears only on state: active and primary green controls, overdue/due-soon/ok reminder rails and pills, the LCD pairing code and the odometer unit. Neutral resting surfaces stay glow-free.

**The 4-Stop Gel Rule.** Every interactive fill is layered: a white specular gradient covering the top half (0% to about 46%, hard-cut at about 52%) over a 4-stop vertical body gradient. Flat solid fills are not used for buttons, chips, tabs, active states or badges.

## Shapes

The form language is rounded black glass: every container is a rectangle with corners from a tight radius scale, wrapped in a 1px black rim and a white top highlight. Radii never exceed 18px except where a shape is genuinely a pill: tiles and small controls 8px (`xs`), inputs and icon chips 9px (`input`), buttons, selects and the brand mark 10px (`s`), reminder cards 12px (`s-plus`), cards and KPI tiles 14px (`base`), modals 16px (`modal`), the odometer housing 18px (`odometer`), and pills, filter chips, count badges and progress tracks full 999px capsules. Inner elements nest one step tighter: digit tiles 8px inside the 18px bezel, empty-state icon chips 13px, row icon chips 10px at 34–36px and 11px at 40px.

Edges are etched, not drawn: dark 1px dividers (`#0a0c0e`, `#0b0e10`) paired with a 1px white inset highlight read as grooves cut into the glass. Reminder cards carry a 5px flat left rail in their status colour over the black rim. Chrome header bars (modal head, mobile top bar) use the same 4-stop steel gradient as buttons, finished with a 2px Moss-green bottom edge and a soft green glow. Charts use capsules and pills: bars are rounded 4px at the top and progress tracks are 999px capsules, always recessed.

**The Rim-and-Inset Rule.** Depth is always carried by the 1px black rim plus the inset top highlight; corners stay within the radius scale and never nest at the same size as their parent.

**The Pill-Is-Status-or-Filter Rule.** Only three things are fully round: status pills, filter chips and numeric count badges/tracks. Cards, buttons and inputs stay rectangular with their scale radius.

## Components

### Buttons
- **Shape:** 38px tall, 10px radius, 0 15px padding, 14px/700 label, 17px icon; small variant 32px tall, 8px radius, 13px label.
- **Primary:** HTC Signal Green 4-stop gel (specular cap over #a8db4d → #86bf34 → #629c17 → #79b328), Green Ink label with a light text-shadow, dark-green border, inset white cap and a green outer halo. Used once per page head, in empty states and as the modal submit.
- **Ghost / subtle:** slate-glass gels (#4c5660/#2f373e body for ghost, darker #3a434a/#262d33 for subtle) with Silver text for neutral actions (Export, Import, Cancel, Use vehicle).
- **Danger:** dark oxblood glass (#563032/#35191c) with Brake Red text for the Delete trigger inside modals; solid danger (#f78c80 → #dc3527 → #bf2316) with white text for destructive confirmations and the error state.
- **Hover / active / focus:** hover brightens with `filter: brightness(1.14)`; active presses down 1px and swaps to an inset shadow; focus-visible shows a 2px Lime Glow outline at 2px offset; transitions 0.1s.

### Chips & Segmented Controls
- **Filter chips:** 34px tall, 999px pills, slate-glass gel, 13.5px/700 label; the active chip is the HTC green gel with Green Ink text and a green halo (report period presets).
- **Segmented control:** a recessed black 11px-radius track holding 32px buttons (13.5px/700); the active thumb is the green gel with halo; counts sit at 11.5px/800 (Costs / Income).
- **State:** chips and segments expose `aria-pressed`; the active class toggles gel + glow.

### Cards & KPI Tiles
- **Card:** Obsidian Glass 4-stop body (#39424a → #252c32 → #1a1f23 → #21272c) with white specular cap, black rim, glass bevel and `--drop`; radius 14px. Card head is a chrome strip (#434d55 → #2c343b → #22292f) with an uppercase 12px/800 0.09em heading and a Moss-green inner underline; content areas use 18px×20px padding.
- **KPI tile:** the same glass slab, 14px×15px padding, containing a 28px gradient icon chip (9px radius, 16px icon), a 10.5px uppercase label, a 23px/800 tabular value (green glow on positive, red on negative) and a 12.5px foot that wraps rather than truncates. The band is 4-up desktop, 2-up ≤1080px.
- **Empty state:** inside a card; 48px gradient icon chip (13px radius), 16px title, 13.5px copy at 42ch and a primary green CTA.

### Inputs & Fields
- **Style:** recessed dark well (#090c0e → #11161a) with inset shadow, 1px black rim, 9px radius, 40px height (textarea 74px minimum), 14.5px Silver text, Lime Glow caret and Steel-Mute placeholder. Labels are 10.5px/700 uppercase with 0.07em tracking in Steel Mute.
- **Focus:** green border plus a 2px rgba(155, 209, 63, .32) ring and a 12px green glow.
- **Select:** native appearance removed; custom Lime Glow SVG chevron at right 11px; dark option list. Date inputs inherit the well.
- **Error / warning / hint:** error is a Brake Red border with a 2px red ring and a red 12.5px message; warning is a Copper border with an amber 12px message (odometer below the last reading); hint is Steel Mute 12px; readonly fields dim to a flat well.
- **Phone:** controls and labels bump (inputs 16px, labels 11px) with `text-size-adjust: 100%` so Android WebView does not focus-zoom.

### Navigation
- **Sidebar (desktop):** Obsidian-glass column 232px with a vertical steel gradient and subtle stripe texture; brand block with a 36px green-gel logo tile (10px radius), 15.5px/700 name and 12px Steel Mute subtitle. Nav items are 40px tall with 9px radius, 11px gap, 14px/600 Silver Mute text and a 20px line icon; hover adds a glass wash, black border and inset highlight; active is the HTC green gel with Green Ink text, green halo and an amber/red count badge pushed to the right. The vehicle switcher is a 42px glass select with car icon and green chevron. The footer is a 12px Steel Mute note under an etched divider.
- **Mobile top bar (≤899px):** chrome 4-stop bar with a 2px Moss bottom edge; 31px green-gel logo, 14px brand name, 36px glass vehicle select (16px text) and a 34px Garage icon button that turns green gel when active.
- **Bottom tab bar (≤899px):** fixed 54px items over a steel glass gradient; 21px icon above a 10px/800 0.05em uppercase label in Steel Mute; active is a Lime Glow icon and label with a soft green wash and a 3px green LED bar on top; the count badge is overdue red.

### Odometer (signature)
- **Structure:** full-width recessed housing (18px radius, 22px×24px padding) with concentric black rings, a radial dark bevel and a top highlight arc; the top row carries the 10.5px uppercase "CURRENT ODOMETER" label and the vehicle identity line at 12.5px/700.
- **Digits:** 46×62px split tiles, 8px radius, silver-grey gradient (#6b757d → #3c444b → #20262b → #161a1e) with a top specular cap, 2px horizontal split line, inset shadows and 34px/800 mono silver digits with a faint white glow; comma separators are 28px mono; the unit label is 14px/800 Lime Glow with green glow. Phone: 34×48px / 25px; ≤420px: 30×44px / 22px.
- **Foot:** 13px Silver Mute line with tabular bold values for "Tracked …" and the reading's source.

### Reminder Cards (signature)
- **Structure:** glass slab with 12px radius and a 5px status rail on the left: Brake Red for overdue (red inset rail glow), Amber for due soon, Petrol Ice for ok, slate for done at 66% opacity. Inside: a 36px gradient icon chip, 14.5px/700 title, 12.5px Steel Mute due line, 12.5px/700 countdown with a 14px clock icon in the status colour; actions on the right hold a small green-gel "Done" button (check icon; icon-only ≤899px) and a status pill.
- **Status pills:** 10px/800 uppercase 0.04em, 999px, white top gloss, black rim and inset highlight: overdue is a Brake Red gel with white text, soon an Amber gel with dark text, ok a slate-silver gel, good a green gel with dark text.

### Modals, Toasts & Confirms
- **Modal:** 16px-radius glass sheet, width min(580px, 100%) — narrow confirm 420px — max-height 88vh (92vh sheet on phone); chrome 4-stop head with a 2px Moss bottom line and soft green glow, 17px title, 34px close icon; body padding 14px×20px with a 13px gap; footer with ghost Cancel, primary submit and an optional dark danger Delete on the left. Backdrop rgba(2, 5, 7, .74) with a 0.14s fade; panel pops in 0.16s (sheet slides 0.2s). Focus is trapped and returned to the opener.
- **Add menu:** narrow modal of five menu rows (Service, Cost, Income, Reminder, Vehicle) with 34px gradient icon chips, 14.5px titles and 12.5px descriptions.
- **Confirm:** narrow alert dialog with body copy, ghost Cancel and solid danger confirm.
- **Toast:** bottom-centre glass pill (12px radius), 13.5px Silver text, 0.18s rise, auto-dismiss 2.8s, 28px from the bottom (78px on phone).

### Charts & Breakdowns
- **Month chart:** 12 columns in a contained card; dashed horizontal gridlines with 10px mono Steel Mute axis labels; cost bars stack service (Petrol Ice) and other-cost (Copper) segments under a glossy 90° highlight, income bars are HTC green; bars have 4px top radius, an inset white top line and a black outline, with a 2px Hairline stub for empty months; month labels render every other column.
- **Category breakdown:** rows of 13.5px/700 name, a recessed 11px capsule track, a glossy Petrol or Copper fill (4px minimum) and a 13.5px/800 amount.
- **Legend:** 10px rounded dots in the same gradients with 12px Silver Mute labels.

### Pills, Badges & Counters
- All share the glossy 999px capsule: amber count badges for neutral counts, Brake Red bold white for overdue alerts, status pills as above, and a "good" green pill for the vehicle in use. Counts and pills never use flat colour.

### Onboarding
- Centered 660px column: a 56×7px green-gel rule, a 40px/700 display headline ("The service book your car deserves."), a 17px Silver Mute lead at 50ch, a primary green CTA plus a ghost Import button (44px tall, 12px radius, 15px labels), and three feature points with 36px gradient icon chips, 14.5px bold titles and 13.5px copy separated by an etched divider.

## Do's and Don'ts

### Do:
- **Do** draw every colour from the `:root` custom properties in `web/style.css` and name colours by the era-named tokens in this document.
- **Do** give every raised surface the full glass recipe: 4-stop vertical body gradient, white top-half specular cap, 1px black rim, inset top highlight and `--drop`.
- **Do** use the 4-stop gel recipe (specular cap over 4-stop body) for every button, chip, active nav/tab/segment and badge, and press interactive elements 1px down with an inset shadow on `:active`.
- **Do** keep HTC Signal Green for primary, active and positive only, and keep coloured glow for state (active, primary, overdue, due soon, ok, LCD, odometer unit).
- **Do** set all money, counts, axis labels and odometer digits in tabular lining numerals; keep the mono stack for machine readouts only.
- **Do** use the radius scale (8/9/10/12/14/16/18/999px) and nest inner corners one step smaller than the parent.
- **Do** keep the shell rules: 232px sidebar and 1000px column on desktop; ≤899px sticky top bar, bottom tab bar and bottom-sheet modals; 16px form controls on phone.
- **Do** expose state with `aria-current="page"` on active nav/tab and `aria-pressed` on chips, segments and period filters, and trap and restore focus in dialogs.

### Don't:
- **Don't** add a light theme, white cards or light-grey borders; the interface is always dark (`color-scheme: dark`).
- **Don't** use flat solid fills for buttons, chips, active states or badges — the specular cap and 4-stop gel are the material.
- **Don't** use HTC green as a decorative wash or highlight non-active, non-positive content with it.
- **Don't** apply coloured glow to resting neutral surfaces; glow is reserved for state.
- **Don't** introduce a third typeface, a serif or condensed display type; one handset sans stack plus one mono stack only.
- **Don't** use colours outside the token set — the legacy Android XML palette (#ECEEE9 paper, #16414D petrol, #F2C230 signal) predates this world and should not seed new UI.
- **Don't** truncate KPI feet (wrap them) or let the odometer number or vehicle selector wrap; only secondary identity lines may ellipsize.
- **Don't** use native select chevrons, browser default focus rings, or text smaller than 12px for body copy.
- **Don't** shrink touch targets below 32px (34px icon buttons, 38px buttons, 40px fields, 54px tab items).
