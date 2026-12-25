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
- **Sync** — the Mac is the hub; each device keeps its own copy and merges both ways.

## Architecture

One codebase serves all three shells:

| Piece | Path | Runs on |
|---|---|---|
| Domain logic (`GloveskyCore`) | `web/core.js` | macOS, Android WebView, plain browser (localStorage fallback) and Node tests |
| UI (views, forms, reports) | `web/app.js`, `web/style.css`, `web/index.html` | served by the Mac app or bundled in the Android app |
| Mac hub (store + HTTP server + window) | `Sources/macos/` (Rust crate) | `tao` + `wry` window hosting `WKWebView`, `tiny_http` sync hub, `serde_json` store, `objc2-user-notifications`; also runs headless with `--server-only` |
| Android shell | `Sources/android/` | `WebView` + Java bridge (`loadState`/`saveState`/`sync`/`saveBackup`) |

The Mac crate is split for reading: `src/store.rs` (JSON store + last-write-wins merge), `src/server.rs` (HTTP routes, static UI, sync API), `src/net.rs` (LAN IPv4 addresses), `src/notifications.rs` (reminder scheduling via UserNotifications), `src/app.rs` (window, menu bar, native save/open panels over wry IPC), `src/glass.rs` (native Liquid Glass on macOS 26+: an `NSGlassEffectView` window backdrop behind the transparent web view and a floating native section rail built from an `NSGlassEffectView` plus borderless medium-weight SF Symbol `NSButton`s (dim outline glyphs when idle; the active one sits on an ink/porcelain circle with a filled contrasting glyph), interactive on macOS 27+; the HTML glass and rail remain the fallback) and `src/main.rs` (CLI flags and env).

Data lives in `~/Library/Application Support/Glovesky/data.json` on the Mac and in the app's private files directory on Android. If a `~/Library/Application Support/DrivvoPersonal/data.json` from before the rename exists, the Mac app keeps using that folder so no records are lost.

The interface is quiet liquid glass that follows the system appearance — Paper Daylight (neutral off-white frosted glass) by day and Graphite (neutral charcoal frost) by night, branded by a text-only GLVSKY wordmark and set in the bundled Familjen Grotesk (UI) and JetBrains Mono (readouts) with Phosphor Fill icons; font and icon licenses live in `web/licenses/`. The odometer is drawn as a route (the Service Line): past services are ink stations already passed, the now-stop is vermilion, and odometer reminders are hollow amber next stops. Chrome is monochrome ink (buttons and active states are ink, not a brand colour); data inks carry meaning: jade for income, amber for costs and due-soon items, vermilion for overdue and danger. The dashboard is a Bento Instrument — hero Service Line with the month stats folded in, a compact reminders checklist, the recent ledger and a six-month cost peek — with sections in a vertical glass icon rail on desktop and a clear transparent glass capsule listing all six sections on phone. macOS and modern Android WebView only (an iOS 6 client is deferred).

## Sync protocol

Plain HTTP on the local network, port `47800` by default (the Mac picks the next free port if taken).

- `GET /api/v1/ping` → `{ok, app, protocol: 1, needsCode, deviceName}`.
- `POST /api/v1/sync` with `{"code": "<6-digit pairing code>", "records": [...]}` → `{ok, protocol, serverTime, deviceId, records: <full merged set>}`. A wrong code returns `401`.
- Records are opaque JSON objects keyed by `id` with `updatedAt` and `origin`. Merge is last-write-wins on `updatedAt`, ties broken lexicographically by `origin`; deletions are tombstones (`deleted: true`) with a newer timestamp so they propagate.
- The Mac UI talks to its own loopback-only routes: `/api/v1/ui-state`, `/api/v1/ui-sync`, `/api/v1/ui-prefs`.

The pairing code is shown in the Mac app under Garage → Sync with Android, together with the Mac's LAN address. Both devices must be on the same Wi-Fi.

## Build

Requirements: macOS 13+, Xcode Command Line Tools (`codesign`), and a Rust toolchain (`cargo`/`rustc` via [rustup](https://rustup.rs), usually in `~/.cargo/bin`); for Android: JDK 17+ and the Android SDK command-line tools (`platforms;android-35`, `build-tools;35.0.0`) under `~/Library/Android/sdk`.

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
node scripts/test-sync.mjs               # sync protocol against a live headless hub
```

## Status / roadmap

- macOS app + Android app + LAN sync: working.
- Deleting a vehicle cascades tombstones to its records on both devices.
- **Deferred (still planned):** an iOS 6 (Objective-C) client for legacy iPhones. The sync protocol is plain HTTP + JSON and the domain logic is ES5, so a future client can speak to the same hub.
