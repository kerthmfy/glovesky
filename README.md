# Glovesky

A subscription-free vehicle manager for personal use: services, costs, income, reminders and reports for every vehicle you own. It is a native macOS app that stores everything on your Mac and syncs over your local Wi-Fi with an Android app. No account, no ads, no cloud.

Built as a self-hosted replacement for Drivvo's paid tier.

## What it does

- **Vehicles** — cars, motorcycles, trucks, vans; km or miles; starting odometer per vehicle.
- **Services** — oil changes, tires, brakes and other visits, with line items, discount, shop, date, odometer and notes.
- **Costs & income** — insurance, registration, tax, fuel, tolls, parking, fines, plus rideshare/delivery income to offset the vehicle.
- **Reminders** — by date, by odometer, or both; repeating reminders roll on to the next due date/reading when marked done. Date reminders raise macOS notifications (7 days before and on the day).
- **Reports** — cost, income and balance per day and per km/mi for this month, 3 months, this year or all time, with a 12-month chart and category breakdown.
- **Backup** — export/import all records as one JSON file.
- **Drivvo import** — bring a Drivvo import sheet (the Google Sheets template with the `##Vehicles`, `##Refuelling`, `##Service`, `##Expense`, `##Income` sections) in as CSV. Fill-ups become Fuel costs, services keep their items, shop, date and odometer, and income keeps its amounts; example rows, `##Route` and `##Drivers` are skipped. Re-importing the same sheet updates instead of duplicating.
- **Currency** — picker with 26 currencies (Philippine peso is the default, shown as ₱); the choice is per device and stored with your display prefs.
- **Sync** — the Mac is the hub; each device keeps its own copy and merges both ways. Pairing is plug-and-play: on the phone tap Find my Mac (it scans the local Wi-Fi for your Mac's hub), tap the Mac it finds and confirm, then tap Allow in the Mac window; or scan the QR code from the Mac's Garage with the phone camera (the phone asks you to confirm the Mac first and only accepts a private LAN address); or enter the address and 6-digit code by hand. On the phone every change saves locally first, then syncs on its own: shortly after an edit, when the app returns to the foreground, and every 15 s while it is open, so it catches the Mac as soon as it is reachable. The Mac window refreshes live when the phone pushes records.

## Architecture

One codebase serves all three shells:

| Piece | Path | Runs on |
|---|---|---|
| Domain logic (`GloveskyCore`) | `web/core.js` | macOS, Android WebView, plain browser (localStorage fallback) and Node tests |
| UI (views, forms, reports) | `web/app.js`, `web/style.css`, `web/material.css`, `web/material.js`, `web/boot.js`, `web/index.html` | served by the Mac app or bundled in the Android app |
| Mac hub (store + HTTP server + window) | `Sources/macos/` (Rust crate) | `tao` + `wry` window hosting `WKWebView`, `tiny_http` sync hub, `serde_json` store, `objc2-user-notifications`; also runs headless with `--server-only` |
| Android shell | `Sources/android/` | Kotlin `Activity` + `WebView` bridge (`loadState`/`saveState`/`sync`/`syncAsync`/`discoverAsync`/`pairAsync`/`scanQr`/`saveBackup`/`setAppearance`/`materialSeed`/`setSystemBars`/`systemInsets`); LAN discovery and pairing over HTTP, QR decoding with ZXing core; compiled straight to dex with `kotlinc` + `d8`, no Gradle |
| Pairing QR | `web/qrcode.js` | qrcode-generator (MIT, license in `web/licenses/`) draws the code shown in the Mac's Garage; the phone camera photo is decoded by ZXing core (Apache 2.0, license in `web/licenses/`) |

The Mac crate is split for reading: `src/store.rs` (JSON store + last-write-wins merge), `src/server.rs` (HTTP routes, static UI, sync API), `src/net.rs` (LAN IPv4 addresses), `src/notifications.rs` (reminder scheduling via UserNotifications), `src/app.rs` (window, menu bar, native save/open panels over wry IPC), `src/glass.rs` (native Liquid Glass on macOS 26+: an `NSGlassEffectView` window backdrop behind the transparent web view and a floating native section rail built from an `NSGlassEffectView` plus borderless medium-weight SF Symbol `NSButton`s (dim outline glyphs when idle; the active one sits on an ink/porcelain circle with a filled contrasting glyph), interactive on macOS 27+; the HTML glass and rail remain the fallback) and `src/main.rs` (CLI flags and env).

Data lives in `~/Library/Application Support/Glovesky/data.json` on the Mac and in the app's private files directory on Android. If a `~/Library/Application Support/DrivvoPersonal/data.json` from before the rename exists, the Mac app keeps using that folder so no records are lost.

The interface is quiet liquid glass that follows the system appearance — or can be pinned to Light or Dark in Garage → Display — Paper Daylight (neutral off-white frosted glass) by day and Graphite (neutral charcoal frost) by night, branded by a text-only GLVSKY wordmark and set in the bundled Familjen Grotesk (UI) and JetBrains Mono (readouts) with Phosphor icons; font and icon licenses live in `web/licenses/`. The odometer is drawn as a route (the Service Line): past services are ink stations already passed, the now-stop is vermilion, and odometer reminders are hollow amber next stops. Chrome is monochrome ink (buttons and active states are ink, not a brand colour); data inks carry meaning: jade for income, amber for costs and due-soon items, vermilion for overdue and danger. The dashboard is a Bento Instrument — hero Service Line with the month stats folded in, a compact reminders checklist, the recent ledger and a six-month cost peek — with sections in a vertical glass icon rail on desktop and a clear transparent glass capsule of six icon-only buttons on phone. On Android the UI wears **Material You** instead (`web/material.css`, `web/material.js`): Material 3 roles derived from the phone's wallpaper accent on Android 12+ (a Glovesky-green seed otherwise), Roboto type, Material Symbols Rounded icons, an M3 navigation bar with a pill indicator and the active label, an extended FAB for each screen's primary action, bottom-sheet dialogs, snackbars and tonal surfaces — the Mac app keeps Paper & Graphite and Phosphor. The Android shell pads for the system bars and keyboard, follows the system font scale, and maps Back to close a sheet or return to the Dashboard before leaving the app. macOS and modern Android WebView only (an iOS 6 client is deferred).

## Sync protocol

Plain HTTP on the local network, port `47800` by default (the Mac picks the next free port if taken).

- `GET /api/v1/ping` → `{ok, app, protocol: 1, needsCode, deviceName}`.
- `POST /api/v1/sync` with `{"code": "<6-digit pairing code>", "records": [...]}` → `{ok, protocol, serverTime, deviceId, records: <full merged set>}`. A wrong code returns `401`; 10 wrong codes from one address within a minute lock it out with `429 rate_limited` until the minute passes.
- `POST /api/v1/pair/request` with `{"deviceId", "deviceName"}` → `{ok, id, expiresIn}`. The request shows up in the Mac window as an Allow/Deny prompt; it expires after 90 s. Requests are capped at 20 per minute per address (`429 busy`).
- `GET /api/v1/pair/status?id=<request id>` → `{ok, status: "pending"|"approved"|"denied"}`; once approved it also carries `code`, the pairing code the phone stores.
- Records are opaque JSON objects keyed by `id` with `updatedAt` and `origin`. Merge is last-write-wins on `updatedAt`, ties broken lexicographically by `origin`; deletions are tombstones (`deleted: true`) with a newer timestamp so they propagate.
- The Mac UI talks to its own loopback-only routes: `/api/v1/ui-state`, `/api/v1/ui-sync`, `/api/v1/ui-prefs`, `/api/v1/ui-pair/requests`, `/api/v1/ui-pair/decision`.

Every POST must be `Content-Type: application/json` (otherwise `415`), bodies are capped at 16 MB (`413`), and the hub handles up to 24 requests at once. Loopback routes also require a loopback `Host` (`127.0.0.1:<port>`, `localhost:<port>` or `[::1]:<port>`), reject cross-site `Origin` / `Sec-Fetch-Site`, so a web page open in a browser on the Mac cannot read or change data through CSRF or DNS rebinding. Every response carries `Content-Security-Policy` (`script-src 'self'`, so the UI has no inline scripts: `web/boot.js` runs the first-paint setup), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` and `Referrer-Policy: no-referrer`. The pairing code is compared in constant time.

The phone asks before it pairs: Find my Mac lists hubs with name and address and tapping one shows a Cancel / Pair confirmation, and a scanned QR code must point at a private IPv4 address (10/8, 172.16/12, 192.168/16 or 169.254/16) before it is accepted, so a hostile QR code cannot send records to the internet. Sync itself is still plain HTTP on the local network (no TLS): the pairing code and records can be observed on an untrusted Wi-Fi, so pair and sync on a network you trust.

The pairing code is shown in the Mac app under Garage → Sync with Android, together with the Mac's LAN address and a QR code encoding `glovesky://pair?h=<ip>&p=<port>&c=<code>`. The phone's Find my Mac probes the local /24 on port 47800 with `GET /api/v1/ping` and lists every Glovesky hub that answers, so it works even when the router blocks multicast (no mDNS/Bonjour needed). Both devices must be on the same Wi-Fi; manual address + code entry stays available under "Enter address manually".

The phone is local-first: edits go to its own `data.json` immediately (the bridge's `syncAsync` runs the HTTP exchange off the WebView thread, so the UI never waits on the network). Sync is automatic — debounced after local changes, on returning to the app, and by a 15 s foreground poll — so when the Mac app comes on, the phone pushes its local state and merges the reply without a manual "Sync now". On the Mac side the hub's change hook tells the open window to pull the merged records, so phone changes show up live.

## Build

Requirements: macOS 13+, Xcode Command Line Tools (`codesign`), and a Rust toolchain (`cargo`/`rustc` via [rustup](https://rustup.rs), usually in `~/.cargo/bin`); for Android: JDK 17+ and the Android SDK command-line tools (`platforms;android-35`, `build-tools;35.0.0`) under `~/Library/Android/sdk`. The Android build downloads the Kotlin 1.9.25 compiler once into `.build/kotlin` and ZXing core 3.5.3 once into `.build/zxing` on first run (or use a `kotlinc` passed via `KOTLINC=`).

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
node --test web/tests/core.test.mjs      # domain logic (22 tests)
node scripts/test-sync.mjs               # sync protocol + security checks against a live headless hub
```

## Status / roadmap

- macOS app + Android app + LAN sync: working.
- Deleting a vehicle cascades tombstones to its records on both devices.
- **Deferred (still planned):** an iOS 6 (Objective-C) client for legacy iPhones. The sync protocol is plain HTTP + JSON and the domain logic is ES5, so a future client can speak to the same hub.
