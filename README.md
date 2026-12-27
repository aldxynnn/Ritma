# RITMA — Multi-Tenant Fitness & Gym Operations Platform

**RITMA lets boutique studios and multi-branch gyms run member passes, class bookings, and staff operations from one platform without leaking data across branches or teams.**

Members carry a rotating 60-second QR pass, book group classes or 1-on-1 personal training sessions, and track separated class and PT credit balances. Front-desk staff, instructors, trainers, and owners work inside a role-isolated console backed by PostgreSQL Row Level Security and transactional RPCs.

[![CI](https://github.com/aldxynnn/Ritma/actions/workflows/ci.yml/badge.svg)](https://github.com/aldxynnn/Ritma/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-000000?logo=vercel&logoColor=white)](https://ritma-pi.vercel.app)
[![Release](https://img.shields.io/badge/Release-v1.0.0-112F25)](https://github.com/aldxynnn/Ritma/releases/latest)
[![Flutter](https://img.shields.io/badge/Flutter-3.47%2B%20%7C%20Riverpod-02569B?logo=flutter&logoColor=white)](https://flutter.dev)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%2017%20%2B%20RLS-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-475569)](LICENSE)

**Stack:** Flutter 3.47+ (Android, iOS, Web) · Riverpod · GoRouter · Freezed · Supabase (PostgreSQL 17, Auth, RLS, PL/pgSQL RPCs)

---

## Try it in 1 minute

| What | Link | Login |
| :--- | :--- | :--- |
| **Web console & member app** | [ritma-pi.vercel.app](https://ritma-pi.vercel.app) | Tap a demo chip (`Owner (Multi-Role)`, `Branch Manager`, `Personal Trainer`, `Fitness Member`), or `demo.owner@ritma.app` / `RitmaDemo2026!` |
| **Android app (APK)** | [Download from Releases](https://github.com/aldxynnn/Ritma/releases/latest) (`Ritma-v1.0.0.apk`) | Same demo accounts (connected to live Cloud Supabase) |
| **Demo walkthrough** | [docs/DEMO_GUIDE.md](docs/DEMO_GUIDE.md) | 5 seeded roles in `RITMA Atelier & Athletic` (`SCBD` & `Senopati`) |

> [!NOTE]
> The hosted web app connects directly to a shared live Supabase Cloud database (`APP_ENV=dev` shows showcase login chips; `APP_ENV=prod` hides them). See `scripts/seed_cloud_demo.mjs` for the seeded demo data.

**Suggested walkthrough:** sign in as **Owner (Multi-Role)** → inspect org-wide KPIs & check-ins → open **Members** and tap **Alya Rahma** to view separated Class/PT credits & append-only ledger → tap **Switch** in the top bar → select **Fitness Member** for the 60s QR pass → visit `/ops/dashboard` manually to see the role guard redirect back to `/workspaces`.

---

## Screenshots

| Operations Dashboard (Desktop) | Studio Schedule & Live Roster (Desktop) |
| :---: | :---: |
| ![RITMA Operations Dashboard](docs/screenshots/ritma-ops-dashboard.png) | ![RITMA Studio Schedule](docs/screenshots/ritma-ops-schedule.png) |
| *Org-wide & branch-scoped KPIs, check-ins, and class occupancy* | *Upcoming classes, capacity progress, waitlist status, and live roster* |

| Member Entitlements & Credit Ledger (Desktop) | Member Digital Access Pass & QR (Mobile) |
| :---: | :---: |
| ![RITMA Member Entitlements & Credit Ledger](docs/screenshots/ritma-ops-members-ledger.png) | ![RITMA Member Digital Access Pass](docs/screenshots/ritma-member-qr-mobile.png) |
| *Separated facility access, class/PT balances, and immutable ledger* | *Rotating 60-second signed QR facility pass and live wallet balances* |

---

## What I built

### Member experience (`/member/*`)
- **Rotating QR facility pass.** Issues 60-second HMAC-SHA256 tokens (`rotate 45s`) validated server-side against per-org signing keys, branch rules, single-use nonces, and scan cooldowns.
- **Class & PT bookings.** Self-service booking with atomic last-seat capacity checks, automatic waitlist placement (`#1` badge), early-cancel credit refunds, and 1-on-1 personal training scheduling.
- **Separated wallet & ledger.** Displays facility access status, class credits, PT credits, visit timestamps, and an append-only transaction history.

### Staff operations (`/ops/*`)
- **Role- & branch-isolated shells.** Owners, branch managers, front desk, instructors, and personal trainers see only their permitted tabs and branch records—enforced both in GoRouter and PostgreSQL RLS.
- **Front-desk check-in console.** Camera QR scanner (`mobile_scanner`), manual token validation, member lookup, floor occupancy counter, and audited force-override (`checkin.force_override`).
- **Catalog, payments & operations.** Package rules (`facility_access`, `unlimited_class`, `class_credit`, `pt_credit`), manual payment/refund ledger, equipment maintenance tickets, and CSV report exports.

### Backend (Supabase PostgreSQL 17 + RLS)
- **Strict tenant & branch isolation.** Composite `(organization_id, id)` foreign keys and `FORCE ROW LEVEL SECURITY` bound to `(SELECT auth.uid())`.
- **Transactional RPC engines.** Multi-table mutations execute inside `SECURITY DEFINER` PL/pgSQL functions with `SET search_path = pg_catalog, public, pg_temp`, `FOR UPDATE` locks, and request `idempotency_key` enforcement.

```mermaid
flowchart LR
    C["Flutter App<br/>(Android · iOS · Web)"] -->|"HTTPS + JWT + Idempotency-Key"| A["Supabase Auth & PostgREST<br/>(RLS Tenant Isolation)"]
    A --> R["SECURITY DEFINER RPCs<br/>(QR Verify · FOR UPDATE Booking · Ledger)"]
    R --> PG[("PostgreSQL 17<br/>Append-Only Ledger & Audit Logs")]
```

Full architecture diagrams, module layout, database schema, security rules, and trade-offs live in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/DATABASE.md](docs/DATABASE.md), and [docs/SECURITY.md](docs/SECURITY.md).

---

## Problems I ran into

- **Instructor roster PII leak.** Early instructor queries read `class_bookings` joined to `members`, exposing phone numbers and emergency contacts across unrelated members. I moved roster loading behind a `SECURITY DEFINER` `get_session_roster` RPC scoped to `instructor_user_id = (SELECT auth.uid())` that returns booking state and display names without PII.
- **Concurrent last-seat overbooking & credit double-spend.** Checking capacity before inserting allowed parallel booking requests to exceed room limits or double-debit credits. `book_class_session` now locks the `class_sessions` row first (`FOR UPDATE`), deducts FIFO `credit_grants`, writes immutable `credit_ledger_entries`, and rejects reused idempotency keys with mismatched payloads (`IDEMPOTENCY_KEY_REUSED`).
- **UI-to-DB drift & network error leaks.** An Org Settings dialog offered `'gym'`/`'studio'` values rejected by PostgreSQL's `business_type` check constraint, while browser fetch failures surfaced raw `ClientException` URLs on the sign-in screen. Aligning form enums with SQL constraints, syncing `DemoSandboxEngine` parity rules, and mapping `AuthRetryableFetchException` / fetch errors in `ErrorMapper` resolved both.

---

## Known limitations

- **Online-required mutations.** QR check-in, class bookings, and credit ledger writes require live PostgreSQL connectivity; offline queuing is not implemented.
- **No live payment gateway.** Payments and partial refunds record cashier-verified methods (`cash`, `bank_transfer`, `card_terminal`) without Stripe/Midtrans webhooks.
- **Shared demo database.** The Vercel preview shares a single live Supabase Cloud demo project (`scripts/seed_cloud_demo.mjs` resets/seeds idempotently).
- **iOS release signing.** `ios/Runner.xcodeproj` (iOS 15.0) is included, but archiving a signed `.ipa` requires macOS with Xcode.

---

## Tests & CI

GitHub Actions runs formatting, strict static analysis, and automated tests on every push and pull request to `main`: [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

| Layer | What is verified | Suite / Count |
| :--- | :--- | :---: |
| **Flutter unit & widget** | Auth & role guards, entitlement/ledger separation, QR scanner debouncing, PostgREST `ILIKE` escaping, `DemoSandboxEngine` SQL parity, `ErrorMapper`, 1.5x text scale dark theme | **55 passing** *(+1 opt-in live Supabase suite)* |
| **PostgreSQL & RLS (SQL)** | Multi-org/branch RLS isolation, append-only ledger immutability, QR nonce replay & cooldowns, concurrent `FOR UPDATE` booking locks, PT/equipment workflows | **5 SQL scripts** (`supabase/tests/01`–`05`) |

---

## Run locally

For a browser preview, run `flutter run -d chrome --dart-define=ENABLE_DEMO_MODE=true`. Start at `/` and scroll or drag to walk through reception, the gym floor and the studio. Reverse direction to walk back. **Explore spaces** and the arrow keys guide you to the next stop. Scrolling takes control of the camera at any point. Select the **+** marker or the view button to switch perspectives and zoom.

The interactive 3D tour runs locally in WebGL 2. Other platforms and browsers without WebGL 2 use a layered photo tour. Reduced motion skips the camera movement. The spaces are illustrative and do not represent a particular branch or reserved spot.

In the local sandbox, choose **Try demo → Club team → Organization Owner** for the dashboard or **Try demo → Member → Schedule** for the class previews. Refreshing the browser resets local data. **Sign In** still opens the regular login form at `/auth/sign-in`.

**Prerequisites:** Flutter 3.47+ (Dart 3.13+), optional Supabase CLI + Docker for local PostgreSQL.

```bash
# 1. Run with in-memory Demo Sandbox (no backend credentials required)
flutter pub get
flutter run --dart-define=ENABLE_DEMO_MODE=true
```

```bash
# 2. Run against local or Cloud Supabase
cp env/dev.example.json env/dev.json   # git-ignored; fill SUPABASE_URL & SUPABASE_ANON_KEY
flutter pub get
dart run build_runner build
flutter run --dart-define-from-file=env/dev.json
```

```bash
# Run formatting, static analysis, and tests locally
dart format --output=none --set-exit-if-changed lib test
flutter analyze --no-fatal-infos
flutter test
```

> [!IMPORTANT]
> Never commit `env/dev.json`, `.env`, or `SUPABASE_SERVICE_ROLE_KEY`. All client-side builds reject `sb_secret_` keys at startup via `AppEnv.hasSupabaseConfig`.

---

Built by [Aldiyanto](https://github.com/aldxynnn) · [MIT License](LICENSE)
