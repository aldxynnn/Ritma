# RITMA — Multi-Tenant Fitness & Gym Operations Platform

RITMA is a cross-platform fitness and gym operations application built with **Flutter**, **Riverpod**, **GoRouter**, and **Supabase (PostgreSQL + Row Level Security)**. It separates member self-service (`/member/*`) and staff operations (`/ops/*`) inside one multi-organization, multi-branch codebase.

[![CI](https://github.com/aldxynnn/Ritma/actions/workflows/ci.yml/badge.svg)](https://github.com/aldxynnn/Ritma/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-000000?logo=vercel&logoColor=white)](https://ritma-pi.vercel.app)
[![Flutter](https://img.shields.io/badge/Flutter-3.x%20%7C%20Riverpod-02569B?logo=flutter&logoColor=white)](https://flutter.dev)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%20%2B%20RLS-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-475569)](LICENSE)

- **Live Web Demo (Multi-Role Sandbox):** [https://ritma-pi.vercel.app](https://ritma-pi.vercel.app) *(see [docs/DEMO_GUIDE.md](docs/DEMO_GUIDE.md) for demo accounts and walkthrough)*

---

## Product Screenshots

| Operations Dashboard (Desktop) | Studio Schedule & Live Roster (Desktop) |
| :---: | :---: |
| ![RITMA Operations Dashboard](docs/screenshots/ritma-ops-dashboard.png) | ![RITMA Studio Schedule](docs/screenshots/ritma-ops-schedule.png) |
| *Org-wide & branch-scoped KPIs, recent check-ins, and class occupancy* | *Class schedule, capacity progress, waitlist status, and attendance roster* |

| Member Entitlements & Credit Ledger (Desktop) | Member Digital Access Pass & QR (Mobile) |
| :---: | :---: |
| ![RITMA Member Entitlements & Credit Ledger](docs/screenshots/ritma-ops-members-ledger.png) | ![RITMA Member Digital Access Pass](docs/screenshots/ritma-member-qr-mobile.png) |
| *Separated facility access, class/PT credit balances, and append-only ledger* | *Rotating 60-second signed QR facility pass and live credit balances* |

---

## Core Architecture

```mermaid
flowchart TB
    subgraph Client["Flutter Cross-Platform App (Android · iOS · Web)"]
        Router["GoRouter (Role-Isolated /member/* & /ops/* Shells)"]
        State["Riverpod State & Feature Controllers"]
        Repos["Abstract Domain Repositories"]
        SupaRepo["Supabase*Repository (Production)"]
        DemoRepo["DemoSandboxEngine (Opt-In Non-Prod Sandbox)"]
    end

    subgraph Backend["Supabase (PostgreSQL 17)"]
        Auth["GoTrue Auth (JWT Claims)"]
        RLS["Row Level Security (Multi-Org & Multi-Branch Isolation)"]
        RPC["SECURITY DEFINER Transactional RPCs (FOR UPDATE Booking, QR Verify, Ledger)"]
        PG[("PostgreSQL Tables + Append-Only Credit Ledger")]
    end

    Router --> State --> Repos
    Repos --> SupaRepo -->|"HTTPS + Publishable Key"| Auth
    Repos -.-> DemoRepo
    Auth --> RLS --> PG
    SupaRepo --> RPC --> PG
```

### Four Separated Domain Engines
1. **Membership & Entitlements:** Distinguishes commercial package catalog, active subscriptions, and explicit branch access rights.
2. **Facility Access (`QR Pass`):** Generates short-lived rotating 60-second signed QR tokens validated server-side with branch eligibility checks and double-scan cooldowns.
3. **Class Booking & Waitlists:** Uses PostgreSQL `SELECT ... FOR UPDATE` inside transactional RPCs to prevent class overbooking under concurrent requests and manage FIFO waitlist promotions.
4. **Append-Only Credit Ledger:** Tracks class credits and personal training (PT) credits separately via immutable ledger entries (`grant`, `consume`, `refund`, `expire`, `adjustment`) rather than mutable counter overwrites.

---

## Architecture Decisions & Trade-offs

1. **PostgreSQL Row Level Security (RLS) + `SECURITY DEFINER` RPCs instead of a custom middleware API:**
   - *Why:* Enforcing tenant isolation (`organization_id`, `branch_id`) directly in PostgreSQL guarantees that client queries cannot leak cross-organization rows, while critical multi-table mutations (booking capacity + credit deduction + ledger append) remain atomic in SQL.
   - *Trade-off:* Debugging SQL policies and PL/pgSQL RPCs requires dedicated database tests (`supabase/tests/01`–`04`), and complex cross-service integrations later require Edge Functions or a dedicated backend service.
2. **Separated `Supabase*Repository` vs. `DemoSandboxEngine` behind domain repository interfaces:**
   - *Why:* Lets reviewers explore all roles (Org Owner, Branch Manager, Front Desk, Trainer, Member) on the live Vercel build without provisioning personal Supabase accounts, while keeping production repositories cleanly testable against a real local Supabase stack.
   - *Trade-off:* Business rules must stay synchronized between the PostgreSQL RPCs and the in-memory `DemoSandboxEngine` used in widget tests and the web demo.
3. **Explicit compile-time key guard (`AppEnv.hasSupabaseConfig`):**
   - *Why:* Flutter web and mobile bundles embed `--dart-define` values in client binaries; `AppEnv` explicitly rejects `sb_secret_` service-role keys so only publishable/anon keys can ever be configured client-side.
   - *Trade-off:* All privileged operations must be gated by RLS or `SECURITY DEFINER` RPC checks rather than elevated client credentials.

---

## Known Limitations

- **Online-required transactional operations:** Facility QR verification, class booking, and credit ledger writes require network connectivity to PostgreSQL; offline check-in caching is not implemented.
- **No integrated payment gateway:** Payment records and invoice ledger entries track manual/cashier-recorded transactions rather than live Stripe/Midtrans checkout webhooks.
- **Demo sandbox state is ephemeral:** The live demo at `ritma-pi.vercel.app` runs in `ENABLE_DEMO_MODE=true` using in-memory seeded data that resets on page refresh.
- **iOS release signing:** The Flutter project includes iOS configuration (`ios/Runner.xcodeproj`, deployment target iOS 15.0), but `.ipa` archiving requires a macOS host with Xcode and Apple signing certificates.

---

## Automated Tests & CI

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs formatting, static analysis, and automated tests on every push and pull request to `main`:

- **Flutter Unit & Widget Tests (`flutter test`):** **54 passing tests** across auth flows, multi-role workspace isolation, member pass QR & ops views, PT/payments/equipment workflows, PostgREST ILIKE filter escaping, theme & 1.5x text-scale dark mode overflow checks, plus **1 opt-in live Supabase integration test** (`test/integration/supabase_backend_integration_test.dart`, executed when `--dart-define=SUPABASE_URL` and `SUPABASE_ANON_KEY` are provided).
- **SQL & RLS Verification (`supabase/tests/`):** 4 PostgreSQL test scripts verifying tenant RLS isolation, append-only credit ledger immutability, concurrent booking locks, and rotating QR check-in rules.

```bash
flutter pub get
dart format --output=none --set-exit-if-changed lib test
flutter analyze --no-fatal-infos
flutter test
```

---

## Local Setup

**Prerequisites:** Flutter 3.x (Dart 3.x), optional Supabase CLI + Docker for local PostgreSQL.

1. **Run with Demo Sandbox (no backend credentials required):**
   ```bash
   flutter pub get
   flutter run --dart-define=ENABLE_DEMO_MODE=true
   ```
2. **Run against Local or Cloud Supabase:**
   Copy [`env/dev.example.json`](env/dev.example.json) to `env/dev.json` (git-ignored) and provide your Supabase URL and publishable key:
   ```bash
   flutter pub get
   dart run build_runner build
   flutter run --dart-define-from-file=env/dev.json
   ```

> **Security Note:** Never commit `env/dev.json`, `.env`, or `SUPABASE_SERVICE_ROLE_KEY`.

---

## Documentation

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Modular Flutter layers, state management, and Supabase topology
- [`docs/DATABASE.md`](docs/DATABASE.md) — Schema specifications, constraints, indexes, and transactional RPCs
- [`docs/SECURITY.md`](docs/SECURITY.md) — RLS tenant isolation model, `SECURITY DEFINER` governance, and QR signing protocol
- [`docs/DEMO_GUIDE.md`](docs/DEMO_GUIDE.md) — Demo accounts and walkthrough for the live web preview
