# Glovesky

A subscription-free vehicle manager for personal use: services, costs, income, reminders and reports for every vehicle you own. It is a native macOS app that stores everything on your Mac and syncs over your local Wi-Fi with an Android app. No account, no ads, no cloud.

## What it does

- **Vehicles** — cars, motorcycles, trucks, vans; km or miles; starting odometer per vehicle.
- **Services** — oil changes, tires, brakes and other visits, with line items, discount, shop, date, odometer and notes.
- **Fuel** — fill-ups with a **Trip meter / Total odometer** dropdown (trip adds to your last reading and shows the resulting total), price per litre, total cost and litres (type any two and the third calculates itself, e.g. price/L then total fills in the litres), a grouped fuel-type dropdown (RON 80–110 gasoline grades, diesel and other fuels), full-tank switch and notes. The station picker starts with a **country** dropdown (default from your region, remembered; 59 curated country lists plus Worldwide popular brands), then a **station dropdown** of recent and favorite stations and that country's brands — the keyboard only appears when you pick **Other station…** to type a custom name — all bundled offline. Full-to-full tank economy shows km/L and cost per km per tank, a 12-tank trend, best and average — partial fills fold into the next full tank. Fill-ups are Fuel costs, so totals and Reports stay in step; Fuel is a tab in Costs plus a card on the Dashboard.
- **Costs & income** — insurance, registration, tax, tolls, parking, fines, plus rideshare/delivery income to offset the vehicle.
- **Reminders** — by date, by odometer, or both; repeating reminders roll on to the next due date/reading when marked done. On the Mac, date reminders raise notifications (7 days before and on the day); on Android they become on-device notifications at 09:00 on the due date (armed through `AlarmManager`, re-armed after a reboot, notification permission asked the first time a dated reminder is saved — nothing leaves the phone). Android notifications carry **Done** and **Snooze** actions (Snooze re-arms the reminder for 09:00 the next day) and tapping one opens the reminder in the Reminders section.
- **Reports** — cost, income and balance per day and per km/mi for this month, 3 months, this year or all time, with a 12-month chart and category breakdown. Any report exports as a **CSV** or a colour-coded **PDF** with the gauge mark and GLVSKY wordmark (summary cards, category bars and the period's entries), saved through the Mac save panel, the Android document picker or a browser download.
- **Backup** — export/import all records as one JSON file; on Android the export goes through the system document picker so you choose where it lands (Downloads, Drive, etc.).
- **Drivvo import** — bring a Drivvo import sheet (the Google Sheets template with the `##Vehicles`, `##Refuelling`, `##Service`, `##Expense`, `##Income` sections) in as CSV. Fill-ups become Fuel costs, services keep their items, shop, date and odometer, and income keeps its amounts; example rows, `##Route` and `##Drivers` are skipped. Re-importing the same sheet updates instead of duplicating.
- **Fuelio import** — bring a Fuelio CSV export (`## Vehicle`, `## Log`, `## FavStations`) in as CSV: vehicles (make, model, year, plate, tank capacity, km/mi) and fill-ups (date, odometer, litres, full tank, total, price per litre, station, notes) are imported keyed by Fuelio's `guid`, so re-importing updates instead of duplicating; favorites come over as station favorites. CSV files are auto-detected, so picking either import works.
- **Currency** — picker with 26 currencies (Philippine peso is the default, shown as ₱); the choice is per device and stored with your display prefs.
- **Sync** — the Mac is the hub; each device keeps its own copy and merges both ways. Pairing is plug-and-play: on the phone tap Find my Mac (it scans the local Wi-Fi for your Mac's hub), tap the Mac it finds and confirm, then tap Allow in the Mac window; or scan the QR code from the Mac's Garage with the phone camera (the phone asks you to confirm the Mac first and only accepts a private LAN address); or enter the address and 6-digit code by hand. Each phone gets its own device key and signs every sync with it, and you can forget a phone or rotate the pairing code in Garage. On the phone every change saves locally first, then syncs on its own: shortly after an edit, when the app returns to the foreground, and every 15 s while it is open, so it catches the Mac as soon as it is reachable. The Mac window refreshes live when the phone pushes records.

## Architecture

One codebase serves all three shells:

| Piece | Path | Runs on |
|---|---|---|
| Domain logic (`GloveskyCore`) | `web/core.js` | macOS, Android WebView, plain browser (localStorage fallback) and Node tests |
| UI (views, forms, reports) | `web/app.js`, `web/style.css`, `web/material.css`, `web/material.js`, `web/boot.js`, `web/stations.js`, `web/index.html` | served by the Mac app or bundled in the Android app |
| Mac hub (store + HTTP server + window) | `Sources/macos/` (Rust crate) | `tao` + `wry` window hosting `WKWebView`, `tiny_http` sync hub, `serde_json` store, `objc2-user-notifications`; also runs headless with `--server-only` |
| Android shell | `Sources/android/` | Kotlin `Activity` + `WebView` bridge (`loadState`/`saveState`/`sync`/`syncAsync`/`discoverAsync`/`pairAsync`/`redeemAsync`/`scanQr`/`exportBackup`/`exportFile`/`setAppearance`/`materialSeed`/`setSystemBars`/`systemInsets`/`haptic`/`loadUiState`/`saveUiState`/`scheduleReminders`); LAN discovery and pairing over HTTP, live QR scanning (CameraX `PreviewView` + `ImageAnalysis` + ZXing core, runtime camera permission), on-device reminder notifications with Done/Snooze actions and deep-link intents (`AlarmManager` + `NotificationChannel`, `Reminders.kt`); compiled straight to dex with `kotlinc` + `d8`, no Gradle (CameraX 1.3.4 and the small AndroidX runtime pieces it needs are fetched once into `.build/androidx`) |
| Pairing QR | `web/qrcode.js` | qrcode-generator (MIT, license in `web/licenses/`) draws the code shown in the Mac's Garage; the phone opens a live camera preview and scans it with ZXing core (Apache 2.0, license in `web/licenses/`) |
| Station brands | `web/stations.js` | ~3,265 fuel-station brand names aggregated from OpenStreetMap `brand` tags (© OpenStreetMap contributors, ODbL 1.0, license in `web/licenses/`) plus 59 curated country brand lists; bundled offline, no network or location access |

The Mac crate is split for reading: `src/store.rs` (JSON store + last-write-wins merge), `src/server.rs` (HTTP routes, static UI, sync API), `src/net.rs` (LAN IPv4 addresses), `src/notifications.rs` (reminder scheduling via UserNotifications), `src/app.rs` (window, menu bar, native save/open panels over wry IPC), `src/glass.rs` (native Liquid Glass on macOS 26+: an `NSGlassEffectView` window backdrop behind the transparent web view and a floating native section rail built from an `NSGlassEffectView` plus borderless medium-weight SF Symbol `NSButton`s (dim outline glyphs when idle; the active one sits on an ink/porcelain circle with a filled contrasting glyph), interactive on macOS 27+; the HTML glass and rail remain the fallback) and `src/main.rs` (CLI flags and env).

Data lives in `~/Library/Application Support/Glovesky/data.json` on the Mac and in the app's private files directory on Android. If a `~/Library/Application Support/DrivvoPersonal/data.json` from before the rename exists, the Mac app keeps using that folder so no records are lost.

The interface is quiet liquid glass that follows the system appearance — or can be pinned to Light or Dark in Garage → Display — Paper Daylight (neutral off-white frosted glass) by day and Graphite (neutral charcoal frost) by night, branded by the skeuomorphic gauge mark (steel bezel, red pointer, paper tile) and the geometric GLVSKY wordmark with its forked tool-shaped V, and set in the bundled Familjen Grotesk (UI) and JetBrains Mono (readouts) with Phosphor icons; font and icon licenses live in `web/licenses/`. The odometer is drawn as a route (the Service Line): past services are ink stations already passed, the now-stop is vermilion, and odometer reminders are hollow amber next stops. Chrome is monochrome ink (buttons and active states are ink, not a brand colour); data inks carry meaning: jade for income, amber for costs and due-soon items, vermilion for overdue and danger. The dashboard is a Bento Instrument — hero Service Line with the month stats folded in, a compact reminders checklist, the recent ledger and a six-month cost peek — with sections in a vertical glass icon rail on desktop and a floating liquid-glass capsule on phone whose lens springs between labelled tabs, follows a drag across the bar with a light haptic per tab, previews on hover and tucks away while scrolling. On Android the UI wears **Material You** instead (`web/material.css`, `web/material.js`): Material 3 roles derived from the phone's wallpaper accent on Android 12+ (a Glovesky-green seed otherwise), Roboto type, Material Symbols Rounded icons, the same floating glass capsule in Material colours with an extended FAB for each screen's primary action, bottom-sheet dialogs, snackbars and tonal surfaces — the Mac app keeps Paper & Graphite and Phosphor. The Android shell pads for the system bars and keyboard, follows the system font scale, handles Back through the system back dispatcher (close scanner → close sheet → Dashboard → leave) with Android 14+'s predictive-back animation when leaving the app, restricts WebView navigation to the bundled assets, and closes sheets with a slide-down (or drag the sheet header down to dismiss) with a light haptic on saves, deletes and sheet dismiss thresholds; section changes and toasts are announced to screen readers. Both shells remember the last section, each section's scroll position and an open form draft (in `localStorage` on the Mac/web and in `SharedPreferences` on Android) so a killed process comes back to the same screen and half-typed fill-up; the keyboard is not raised again until you tap a field. On a paired phone a small dot in the top bar shows sync state (synced, syncing, saved-on-phone, or needs attention; tap to sync now) and every form control carries an accessible label with 48dp touch targets. macOS and modern Android WebView only (an iOS 6 client is deferred).

## Sync protocol

Plain HTTP on the local network, port `47800` by default (the Mac picks the next free port if taken).

- `GET /api/v1/ping` → `{ok, app, protocol: 2, needsCode, deviceName}`.
- `POST /api/v1/pair/request` with `{"deviceId", "deviceName"}` → `{ok, id, expiresIn}`. The request shows up in the Mac window as an Allow/Deny prompt; it expires after 90 s. Requests are capped at 20 per minute per address (`429 busy`). Approving gives that phone its own device id and random 256-bit token.
- `GET /api/v1/pair/status?id=<request id>` → `{ok, status: "pending"|"approved"|"denied"}`; once approved it carries `deviceId` and `token` for the phone to store.
- `POST /api/v1/pair/redeem` with `{"code", "deviceName"}` (QR or typed code pairing) → `{ok, protocol: 2, deviceId, token}`. A wrong code returns `401 wrong_pair_code`; 10 wrong codes from one address within a minute lock it out with `429 rate_limited`.
- `POST /api/v1/sync` with `{"records": [...]}`, signed with the device token: headers `X-Glovesky-Device`, `X-Glovesky-Ts` (unix ms), `X-Glovesky-Nonce` (random per request) and `X-Glovesky-Sig` = hex HMAC-SHA256(token, `v1\nPOST\n/api/v1/sync\n<ts>\n<nonce>\n<sha256(body)>`). Replies `{ok, protocol: 2, serverTime, deviceId, records: <full merged set>}` with `X-Glovesky-Sig` = hex HMAC-SHA256(token, `res\n<sha256(body)>`). Missing or bad signatures, unknown/forgotten devices (`unknown_device`), timestamps more than 5 minutes off (`stale_request`) and repeated nonces (`replayed`) return `401`.
- Records are opaque JSON objects keyed by `id` with `updatedAt` and `origin`. Merge is last-write-wins on `updatedAt`, ties broken lexicographically by `origin`; deletions are tombstones (`deleted: true`) with a newer timestamp so they propagate.
- The Mac UI talks to its own loopback-only routes: `/api/v1/ui-state`, `/api/v1/ui-sync`, `/api/v1/ui-prefs`, `/api/v1/ui-pair/requests`, `/api/v1/ui-pair/decision`, `/api/v1/ui-pair/rotate` (new pairing code) and `/api/v1/ui-devices/forget` (revoke a paired phone).

Every POST must be `Content-Type: application/json` (otherwise `415`), bodies are capped at 16 MB (`413`), and the hub handles up to 24 requests at once. Loopback routes also require a loopback `Host` (`127.0.0.1:<port>`, `localhost:<port>` or `[::1]:<port>`), reject cross-site `Origin` / `Sec-Fetch-Site`, so a web page open in a browser on the Mac cannot read or change data through CSRF or DNS rebinding. Every response carries `Content-Security-Policy` (`script-src 'self'`, so the UI has no inline scripts: `web/boot.js` runs the first-paint setup), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` and `Referrer-Policy: no-referrer`. Pairing codes and tokens are compared in constant time.

Each paired phone gets its own random token, so pairing codes are only used to pair (QR, typed code or the Allow prompt), never for sync. The Mac keeps the tokens in its `data.json` and lists paired phones in Garage, where each can be forgotten (its token stops working at once); New code rotates the 6-digit pairing code without affecting phones already paired. The phone asks before it pairs: Find my Mac lists hubs with name and address and tapping one shows a Cancel / Pair confirmation, and a scanned QR code must point at a private IPv4 address (10/8, 172.16/12, 192.168/16 or 169.254/16) before it is accepted, so a hostile QR code cannot send records to the internet. Sync is still plain HTTP on the local network (no TLS): HMAC-SHA256 authenticates every request and reply and stops forgery, replay and tampering, but a passive listener can still read the pairing code (during pairing) and the records, so pair and sync on a Wi-Fi you trust.

The pairing code is shown in the Mac app under Garage → Sync with Android, together with the Mac's LAN address and a QR code encoding `glovesky://pair?h=<ip>&p=<port>&c=<code>`. The phone's Find my Mac probes the local /24 on port 47800 with `GET /api/v1/ping` and lists every Glovesky hub that answers, so it works even when the router blocks multicast (no mDNS/Bonjour needed). Both devices must be on the same Wi-Fi; manual address + code entry stays available under "Enter address manually".

The phone is local-first: edits go to its own `data.json` immediately (the bridge's `syncAsync` runs the HTTP exchange off the WebView thread, so the UI never waits on the network). Sync is automatic — debounced after local changes, on returning to the app, and by a 15 s foreground poll — so when the Mac app comes on, the phone pushes its local state and merges the reply without a manual "Sync now". On the Mac side the hub's change hook tells the open window to pull the merged records, so phone changes show up live.

## Build

Requirements: macOS 13+, Xcode Command Line Tools (`codesign`), and a Rust toolchain (`cargo`/`rustc` via [rustup](https://rustup.rs), usually in `~/.cargo/bin`); for Android: JDK 17+ and the Android SDK command-line tools (`platforms;android-35`, `build-tools;35.0.0`) under `~/Library/Android/sdk`. The Android build downloads the Kotlin 1.9.25 compiler once into `.build/kotlin`, ZXing core 3.5.3 once into `.build/zxing`, and CameraX 1.3.4 with its pinned AndroidX runtime artifacts once into `.build/androidx` on first run (or use a `kotlinc` passed via `KOTLINC=`).

```bash
./scripts/build-macos.sh     # -> dist/Glovesky.app
./scripts/build-android.sh   # -> dist/Glovesky.apk
```

Run the Mac app headless (useful for tests or leaving the hub on):

```bash
"dist/Glovesky.app/Contents/MacOS/Glovesky" --server-only --port 47800
```

## Tests

```bash
node --test web/tests/core.test.mjs      # domain logic (32 tests)
node scripts/test-sync.mjs               # sync protocol + security checks against a live headless hub
```

Android UI flows live in `.maestro/` (fill-up calculator, restored draft after the app is killed, Back closing sheets, station "Other" picker). They run against a connected device or emulator with the APK installed:

```bash
JAVA_HOME=/opt/homebrew/opt/openjdk@21 ~/.maestro/bin/maestro --device emulator-5554 test .maestro/fillup.yaml
```

The flows cover `fillup.yaml`, `draft-restore.yaml`, `back-and-sheet.yaml` and `station-other.yaml` (each starts from a clean state and creates its own vehicle).

## Status / roadmap

- macOS app + Android app + LAN sync: working.
- Deleting a vehicle cascades tombstones to its records on both devices.
- **Deferred (still planned):** an iOS 6 (Objective-C) client for legacy iPhones. The sync protocol is HTTP + JSON with HMAC-signed requests and the domain logic is ES5, so a future client can speak to the same hub.
