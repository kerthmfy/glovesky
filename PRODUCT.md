# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The owner of one or more vehicles using the app privately on a MacBook and an Android phone. They log services, costs, income and reminders as they happen — at the fuel pump, in the garage or at the desk — and review what the vehicle is costing them.

## Product Purpose

Glovesky is a private, offline-first vehicle service book and cost tracker. It records services (with line items), costs, income and reminders per vehicle, calculates totals and per-day / per-distance figures for reports, and keeps the full history in one place. Success: the owner always knows what was done, what it cost and what is due next, with no subscription, ads or cloud account.

## Positioning

A self-hosted replacement for Drivvo's paid tier: the Mac is the hub, the phone mirrors and merges over local Wi-Fi, everything works offline, and the data belongs to the owner (JSON backup, Drivvo CSV import). No account, no cloud.

## Operating Context

- Desktop: a Rust (`tao` + `wry`) macOS window hosting a WKWebView, with the embedded `tiny_http` hub and `serde_json` store; the Android WebView shell is for logging on the go.
- The Mac app runs an HTTP hub on port 47800 (with loopback-only UI routes); the phone syncs over local Wi-Fi.
- Data lives in `~/Library/Application Support/Glovesky/data.json` on the Mac (legacy `DrivvoPersonal` folder reused if present) and in the app's private files directory on Android.
- Used day and night; the interface follows the system appearance in both light and dark.

## Capabilities and Constraints

- Vehicles (cars, motorcycles, trucks, buses, vans; km or mi; starting odometer).
- Services (line items, discount, shop, date, odometer, notes); costs and income with fixed category lists; reminders by date and/or odometer with repeating rollover and macOS notifications; reports for month / 3 months / year / all time with a 12-month chart and category breakdown; JSON backup export/import; Drivvo import-sheet CSV import; per-device currency picker (PHP default, 26 currencies).
- Plain HTML/CSS/JS (ES5 style) in one shared `web/` folder; no framework or UI build step; the Mac hub is a Rust crate in `Sources/macos`; an Objective-C iOS 6 client for legacy devices is deferred (still planned).
- Records are opaque JSON keyed by `id` with `updatedAt` and `origin`; sync is last-write-wins with tombstones.

## Brand Commitments

- Name: Glovesky; glovebox/toolkit mark beside the GLVSKY wordmark (no tagline).
- Voice: plain first-person English ("Your data stays here", "Nothing due in the next 30 days"); concise, never marketing.
- Visual direction: quiet liquid glass, modern, adaptive light/dark following the system; glovebox/toolkit mark beside the custom GLVSKY wordmark (the V remains a forked tool); Bento Instrument layout (hero Service Line odometer route with folded stats, reminders checklist, ledger, cost peek; sections in a vertical glass icon rail on the left); Paper & Graphite palette (neutral paper/graphite grounds, ink chrome, jade income, amber cost/due soon, vermilion overdue + now-stop); phone bottom nav is a clear transparent glass capsule listing all six sections with a brighter glass active pill, no coloured fill.

## Evidence on Hand

- `README.md` documents features, architecture, sync protocol, build and tests.
- Real Drivvo CSV import tested by the owner (confirmed importing everything).
- No testimonials, benchmarks, pricing or external media assets.

## Product Principles

- The record is sacred: every action preserves or accurately reports the owner's data.
- One page, one job: logging and reading stay fast and obvious on both desktop and phone.
- Local and private: nothing leaves the owner's devices except over local Wi-Fi or an explicit export.
- Quiet confidence: the interface reads as a dependable instrument, not a toy.
- Offline first; sync is a background companion, never the gate.

## Accessibility & Inclusion

- Keyboard focus is visible and trapped/restored in dialogs; active nav/tab carry `aria-current`, pressed filters `aria-pressed`.
- Body and placeholder text meet 4.5:1 contrast in both light and dark appearances; touch targets stay at least 32px on phone.
