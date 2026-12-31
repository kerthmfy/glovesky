<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="Sources/icon/logo-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="Sources/icon/logo-light.svg">
    <img src="Sources/icon/logo-light.svg" alt="Glovesky — the greatest logbook to your whip, for real." width="560">
  </picture>
</p>

# Glovesky

<p align="center">
  <img alt="macOS 13+" src="https://img.shields.io/badge/macOS-13%2B-111113?logo=apple&logoColor=white">
  <img alt="Android 7+" src="https://img.shields.io/badge/Android-7%2B-3DDC84">
  <img alt="Rust hub" src="https://img.shields.io/badge/Rust-hub-000000">
  <img alt="Kotlin Android shell" src="https://img.shields.io/badge/Kotlin-Android-7F52FF">
  <img alt="Vanilla JS UI" src="https://img.shields.io/badge/UI-vanilla%20JS-323330">
  <img alt="No account, offline first" src="https://img.shields.io/badge/no%20account-offline%20first-0E9F76">
  <img alt="Tests: 36 unit, 24 sync" src="https://img.shields.io/badge/tests-36%20unit%20%C2%B7%2024%20sync-0E9F76">
</p>

<p align="center">
  <img src="Sources/icon/readme-showcase.png" alt="Glovesky on macOS and Android — dashboard with the Service Line, fuel log, reminders, reports and glass navigation" width="880">
</p>

<p align="center">
  <img src="Sources/icon/screenshots/android-dashboard.png" alt="Glovesky on Android — dashboard" width="240">
  &nbsp;
  <img src="Sources/icon/screenshots/android-fuel.png" alt="Glovesky on Android — fuel economy" width="240">
  &nbsp;
  <img src="Sources/icon/screenshots/android-reminders.png" alt="Glovesky on Android — reminders" width="240">
</p>

A private, offline-first vehicle logbook for **macOS** and **Android**. Track services, fuel, costs, income and reminders for every ride you own — stored on your Mac, synced to your phone over local Wi-Fi. No account, no ads, no cloud.

## What it does

### Vehicles & services
- Scooters, motorcycles, cars, vans, trucks and buses; km or miles; starting odometer per ride.
- Services with line items, discount, shop, date, odometer and notes.
- Detailed service history, kept as the record of every visit.

### Fuel & economy
- Fill-ups with **Trip meter / Total odometer** entry: trip adds to your last reading and previews the resulting total.
- Type any two of price per litre, total cost and litres — the third fills in automatically.
- Grouped fuel types (RON 80–110 gasoline grades, diesel and other fuels), full-tank switch and notes.
- Station picker by country (59 curated lists plus worldwide popular brands, bundled offline): recent stations, favorites, brands, or **Other station…** to type a name.
- Full-to-full tank economy: km/L and cost per km per tank, 12-tank trend, best and average; partial fills fold into the next full tank.
- Fill-ups count as Fuel costs, so totals and reports stay in step.

### Money
- **Fuel**, **Other costs** (insurance, registration, tax, tolls, parking, fines) and **Earnings** (rideshare, delivery, reimbursements).
- Swipeable four-step first-run setup (intro, ride type, units & currency, name & optional odometer).
- Small **Get started** checklist on the Dashboard until the first fill-up, service or reminder is logged.
- 26 currencies with a per-device picker (Philippine peso default).

### Reminders
- By date, by the latest logged odometer reading, or both — odometer reminders move only when you log a fill-up or service; no live tracking.
- Plain repeat choices (every month, every 6 months, every 5,000 km) plus custom repeat; repeating reminders roll forward when marked done.
- **macOS:** notifications 7 days before and on the day.
- **Android:** on-device notifications at 09:00 on the due date (`AlarmManager`, re-armed after reboot, notification permission asked on first dated reminder). **Done** and **Snooze** actions included; Snooze re-arms for 09:00 next day and tapping opens the reminder.

### Android extras
- Home-screen widgets (all follow system light/dark): **Glovesky** dashboard (odometer, last fill-up, next reminder and quick actions), **Glovesky Mini** (compact 2×2 version), **Glovesky Reminders** (next three reminders, overdue/soon tinted), **Glovesky Fuel** (last fill-up and full-to-full tank economy with best/average), and **Glovesky Money** (this month's spending, earnings and balance with Expense/Income actions).
- Launcher shortcuts for **Fill-up**, **Service** and **Expense**.

### Reports & backup
- Plain-language summary of spending, earnings, balance and cost per km for this month, 3 months, this year or all time, with per-day/per-km cards, 12-month chart and category breakdown behind **Show detailed report**.
- Export any report as **CSV** or a branded **PDF** (summary cards, category bars, period entries) through the Mac save panel, Android document picker or browser download.
- Export/import a JSON backup of every record.

### Imports
- **Drivvo** import sheet (`##Vehicles`, `##Refuelling`, `##Service`, `##Expense`, `##Income`): fill-ups become Fuel costs, services keep their items, shop, date and odometer, income keeps amounts. Example rows, `##Route` and `##Drivers` skipped.
- **Fuelio** CSV (`## Vehicle`, `## Log`, `## FavStations`): vehicles and fill-ups keyed by Fuelio `guid`, favorites as station favorites.
- **Merge rides on import:** if the CSV belongs to a ride you already have, Glovesky asks which ride to join, suggesting one by the same plate, name, model or brand. Merge keeps the existing ride, fills blank details (plate, year, tank capacity) and moves all entries onto it — folding away an earlier separate import of the same CSV. Re-importing updates instead of duplicating.
- CSV type is auto-detected, so either import button works for both formats.

### Sync
- The Mac is the hub; each device keeps its own copy and merges both ways.
- Pair from the phone with **Find my Mac** (local Wi-Fi discovery), **QR code** from the Mac's Garage, or address + 6-digit code.
- Each phone gets its own device key and signs every sync. Forget a phone or rotate the pairing code in Garage.
- Local-first on the phone: changes save immediately, then sync after edits, on return to the app, and every 15 s while open. The Mac window refreshes live when the phone pushes records.

## Architecture

One shared codebase serves all three shells.

| Piece | Where | Runs on / notes |
|---|---|---|
| Domain logic (`GloveskyCore`) | `web/core.js` | macOS, Android WebView, plain browser (localStorage fallback) and Node tests |
| UI (views, forms, reports) | `web/app.js`, `web/style.css`, `web/material.css`, `web/material.js`, `web/boot.js`, `web/stations.js`, `web/index.html` | Served by the Mac app or bundled in the Android app |
| Mac hub | `Sources/macos/` (Rust) | `tao` + `wry` window hosting a `WKWebView`, `tiny_http` sync hub, `serde_json` store, `objc2-user-notifications`; headless mode via `--server-only` |
| Android shell | `Sources/android/` (Kotlin) | `Activity` + `WebView` bridge, CameraX + ZXing QR scanner, reminder alarms/notifications; built with `kotlinc` + `d8`, no Gradle |
| Branding | `Sources/icon/`, `web/icon.png` | Graphite tile app icon, glovebox/toolkit mark + GLVSKY wordmark, theme-aware README logos |
| Station brands | `web/stations.js` | ~3,265 names from OpenStreetMap `brand` tags (ODbL 1.0) + 59 curated country lists; bundled offline |

<details>
<summary><b>Architecture details</b></summary>

**Mac crate layout:** `src/store.rs` (JSON store + last-write-wins merge), `src/server.rs` (HTTP routes, static UI, sync API), `src/net.rs` (LAN IPv4 addresses), `src/notifications.rs` (reminder scheduling via UserNotifications), `src/app.rs` (window, menu bar, native save/open panels over wry IPC), `src/glass.rs` (native Liquid Glass on macOS 26+: `NSGlassEffectView` backdrop and native section rail, interactive on macOS 27+; HTML glass remains the fallback) and `src/main.rs` (CLI flags and env).

**Android bridge:** `loadState`, `saveState`, `sync`, `syncAsync`, `discoverAsync`, `pairAsync`, `redeemAsync`, `scanQr`, `exportBackup`, `exportFile`, `setAppearance`, `materialSeed`, `setSystemBars`, `systemInsets`, `haptic`, `loadUiState`, `saveUiState`, `scheduleReminders`. QR scanning uses CameraX `PreviewView` + `ImageAnalysis` with ZXing core; reminders use `AlarmManager` + `NotificationChannel` with Done/Snooze actions and deep-link intents.

**Data:** `~/Library/Application Support/Glovesky/data.json` on the Mac, and the app's private files directory on Android. If `~/Library/Application Support/DrivvoPersonal/data.json` from before the rename exists, the Mac app keeps using that folder so no records are lost.

**Credits:** Familjen Grotesk and JetBrains Mono (OFL), Fluent System Icons (MIT), Material Symbols Rounded (Apache 2.0), ZXing (Apache 2.0), qrcode-generator (MIT), OpenStreetMap data (ODbL 1.0). Licenses live in `web/licenses/`.

</details>

## Sync protocol & security

Plain HTTP on the local network, port `47800` by default (next free port if taken). The Mac keeps tokens in its `data.json`; each paired phone gets its own random token, so pairing codes only pair and never sync.

<details>
<summary><b>Endpoints, signing and hardening</b></summary>

- `GET /api/v1/ping` → `{ok, app, protocol: 2, needsCode, deviceName}`.
- `POST /api/v1/pair/request` with `{"deviceId", "deviceName"}` → `{ok, id, expiresIn}`. Shows an Allow/Deny prompt on the Mac; expires after 90 s; 20 requests/minute/address (`429 busy`). Approval returns a per-phone device id and random 256-bit token.
- `GET /api/v1/pair/status?id=<request id>` → `{ok, status: "pending"|"approved"|"denied"}`; approved replies carry `deviceId` and `token`.
- `POST /api/v1/pair/redeem` with `{"code", "deviceName"}` (QR or typed code) → `{ok, protocol: 2, deviceId, token}`. Wrong code → `401 wrong_pair_code`; 10 wrong codes/minute/address → `429 rate_limited`.
- `POST /api/v1/sync` with `{"records": [...]}` and headers `X-Glovesky-Device`, `X-Glovesky-Ts` (unix ms), `X-Glovesky-Nonce` (random per request) and `X-Glovesky-Sig` = hex HMAC-SHA256(token, `v1\nPOST\n/api/v1/sync\n<ts>\n<nonce>\n<sha256(body)>`). Reply `{ok, protocol: 2, serverTime, deviceId, records: <full merged set>}` with `X-Glovesky-Sig` = hex HMAC-SHA256(token, `res\n<sha256(body)>`). Missing/bad signatures, unknown devices (`unknown_device`), timestamps off by >5 min (`stale_request`) and reused nonces (`replayed`) return `401`.
- Records are opaque JSON objects keyed by `id` with `updatedAt` and `origin`. Merge is last-write-wins on `updatedAt`, ties broken by `origin`; deletions are tombstones (`deleted: true`) with a newer timestamp.
- Loopback-only Mac UI routes: `/api/v1/ui-state`, `/api/v1/ui-sync`, `/api/v1/ui-prefs`, `/api/v1/ui-pair/requests`, `/api/v1/ui-pair/decision`, `/api/v1/ui-pair/rotate` and `/api/v1/ui-devices/forget`.
- Every POST must be `Content-Type: application/json` (`415`), bodies capped at 16 MB (`413`), 24 concurrent requests max. Loopback routes require a loopback `Host` and reject cross-site `Origin` / `Sec-Fetch-Site` (CSRF/DNS-rebinding protection). Every response carries a CSP (`script-src 'self'`, `web/boot.js` handles first paint), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` and `Referrer-Policy: no-referrer`. Pairing codes and tokens are compared in constant time.
- Phones ask before pairing; Find my Mac lists hubs by name and address with a Cancel / Pair confirmation, and scanned QR codes must point at a private IPv4 address (10/8, 172.16/12, 192.168/16 or 169.254/16).
- Sync is plain HTTP on LAN (no TLS): HMAC-SHA256 authenticates requests and replies against forgery, replay and tampering, but a passive listener can read pairing codes (during pairing) and records. Pair and sync on Wi-Fi you trust.
- Pairing code lives under Mac **Garage → Sync with Android** with the LAN address and QR code (`glovesky://pair?h=<ip>&p=<port>&c=<code>`). Find my Mac probes the local /24 on port 47800 via `GET /api/v1/ping` (no mDNS needed); manual address + code entry stays available.
- Phone sync is local-first: edits go to its `data.json` immediately; the bridge's `syncAsync` runs HTTP off the WebView thread. Sync triggers after local changes (debounced), on foreground and on a 15 s foreground poll. The Mac hub's change hook tells the open window to pull merged records live.

</details>

## Build

**Requirements**
- macOS 13+, Xcode Command Line Tools (`codesign`), Rust toolchain (`cargo`/`rustc` via [rustup](https://rustup.rs)).
- Android: JDK 17+ and Android SDK Command Line Tools (`platforms;android-35`, `build-tools;35.0.0`) under `~/Library/Android/sdk`.
- First Android build downloads Kotlin 1.9.25 into `.build/kotlin`, ZXing core 3.5.3 into `.build/zxing`, and CameraX 1.3.4 + pinned AndroidX pieces into `.build/androidx` (or pass `KOTLINC=`).

```bash
./scripts/build-macos.sh     # -> dist/Glovesky.app
./scripts/build-android.sh   # -> dist/Glovesky.apk
```

Run the Mac app headless (leave hub running / run tests):

```bash
"dist/Glovesky.app/Contents/MacOS/Glovesky" --server-only --port 47800
```

## Tests

```bash
node --test web/tests/core.test.mjs      # domain logic (36 tests)
node scripts/test-sync.mjs               # sync protocol + security checks against a live headless hub
```

Android UI flows in `.maestro/` (fill-up calculator, restored draft after kill, Back closing sheets, station "Other" picker, onboarding swipe setup):

```bash
JAVA_HOME=/opt/homebrew/opt/openjdk@21 ~/.maestro/bin/maestro --device emulator-5554 test .maestro/fillup.yaml
```

The flows cover `fillup.yaml`, `draft-restore.yaml`, `back-and-sheet.yaml` and `station-other.yaml` (each starts from clean state and creates its own vehicle).

## Status / roadmap

- macOS app + Android app + LAN sync: working.
- Deleting a vehicle cascades tombstones to its records on both devices.
- **Deferred (still planned):** an iOS 6 (Objective-C) client for legacy iPhones. Sync is HTTP + JSON with HMAC-signed requests and the domain logic is ES5, so a future client can speak to the same hub.
