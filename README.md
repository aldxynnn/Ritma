# RITMA

Multi-tenant gym and fitness studio management platform — memberships, QR facility access, class booking, and credit ledgers.

[![CI](https://github.com/aldxynnn/Ritma/actions/workflows/ci.yml/badge.svg)](https://github.com/aldxynnn/Ritma/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![Flutter](https://img.shields.io/badge/Flutter-3.47%2B-02569B?logo=flutter)
![Supabase](https://img.shields.io/badge/Supabase-Postgres_%2B_RLS-3FCF8E?logo=supabase)

**Live Web Demo:** [ritma-pi.vercel.app](https://ritma-pi.vercel.app) · **Demo Accounts & Walkthrough:** [docs/DEMO_GUIDE.md](docs/DEMO_GUIDE.md)

---

## Overview & Key Engineering Decisions

Small gyms and boutique studios (Pilates, Yoga, CrossFit, personal training) frequently track memberships, class capacity, and remaining session credits in spreadsheets or paper logs, making overbooking and credit discrepancies hard to prevent.

RITMA organizes gym operations into four separated domain engines backed by **Flutter (Riverpod + GoRouter)** and **Supabase (PostgreSQL + RLS)**:

- **Per-organization PostgreSQL Row Level Security:** A single user can hold different roles across multiple gyms and branches, with tenant isolation enforced server-side in PostgreSQL RLS policies and transactional RPCs.
- **Atomic capacity locking on class booking:** Class booking RPCs lock session capacity (`SELECT ... FOR UPDATE`) to prevent overbooking under concurrent requests, paired with FIFO waitlists.
- **Append-only credit ledger:** Class and PT credits are never mutated in place — every change is recorded as an immutable `grant`, `consume`, `refund`, `expire`, or `adjustment` entry so balances are always auditable.
- **Short-lived rotating QR passes:** Member facility passes rotate every 60 seconds with cryptographic signatures, branch eligibility checks, and double-scan cooldowns.

---

## Product Screenshots

| Operations Dashboard (Desktop) | Studio Schedule & Live Roster (Desktop) |
| :---: | :---: |
| ![RITMA Operations Dashboard](docs/screenshots/ritma-ops-dashboard.png) | ![RITMA Studio Schedule](docs/screenshots/ritma-ops-schedule.png) |

| Member Entitlements & Credit Ledger (Desktop) | Member Digital QR Pass (Mobile) |
| :---: | :---: |
| ![RITMA Member Credit Ledger](docs/screenshots/ritma-ops-members-ledger.png) | ![RITMA Member QR Pass](docs/screenshots/ritma-member-qr-mobile.png) |

---

## Core Engines

1. **Membership & Entitlement Engine:** Commercial packages, subscription lifecycles, and explicit facility access rights.
2. **Facility Access Engine:** Rotating 60-second signed QR passes, branch eligibility validation, double-scan cooldowns, and visit logs.
3. **Booking Engine:** Class templates, scheduled sessions, `FOR UPDATE` capacity locking, FIFO waitlists, and attendance rosters.
4. **Credit Ledger:** Append-only accounting for class and personal-training session credits.
5. **Dual Role-Isolated Shells:** Separate **Member** (`/member/*`) and **Operations** (`/ops/*`) experiences sharing one Material 3 Flutter codebase for Android, iOS, and Web.

---

## Project Structure

```text
RITMA/
├── docs/                           # Architecture, DB, ERD, Security, Permissions & Demo specs
│   ├── ADR/0001-initial-architecture.md
│   ├── screenshots/                # Desktop & mobile screenshots
│   ├── DEMO_GUIDE.md               # Live demo accounts & walkthrough
│   └── VERIFICATION.md             # Toolchain, SQL security tests & release build verification
├── env/dev.example.json            # Compile-time environment template (--dart-define-from-file)
├── lib/
│   ├── main.dart
│   ├── app/                        # Composition root, bootstrap & role-aware GoRouter
│   ├── core/                       # Config, networking, error models (Freezed), theme & shared widgets
│   └── features/
│       ├── auth/                   # Auth flows, profile & multi-role workspace switcher
│       └── shells/                 # MemberShell (/member/*) and OpsShell (/ops/*)
├── supabase/
│   ├── config.toml                 # Supabase CLI configuration
│   ├── migrations/                 # Sequential PostgreSQL migrations (000100..000500)
│   ├── seed.sql                    # Local development seed
│   └── tests/                      # PostgreSQL RLS isolation, ledger immutability & concurrency tests
└── test/                           # Flutter unit, widget & backend integration tests
```

---

## Local Setup & Commands

Prerequisites: **Flutter 3.47+** (**Dart 3.13+**), Android SDK / Xcode (for mobile), or Chrome (for Web).

```bash
git clone https://github.com/aldxynnn/Ritma.git
cd Ritma
cp env/dev.example.json env/dev.json   # add your Supabase Project URL & publishable key
flutter pub get
dart run build_runner build
flutter run --dart-define-from-file=env/dev.json
```

To preview the UI locally without live Supabase credentials (demo sandbox mode):

```bash
flutter run --dart-define=ENABLE_DEMO_MODE=true
```

### Testing & Static Analysis

```bash
dart format --output=none --set-exit-if-changed .
flutter analyze
flutter test
```

Full PostgreSQL RLS/concurrency SQL test steps and release build verification notes are in [docs/VERIFICATION.md](docs/VERIFICATION.md).

---

## Documentation Index

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · [docs/ADR/0001-initial-architecture.md](docs/ADR/0001-initial-architecture.md) — Architecture and design trade-offs.
- [docs/DATABASE.md](docs/DATABASE.md) · [docs/ERD.md](docs/ERD.md) · [docs/DOMAIN_MODEL.md](docs/DOMAIN_MODEL.md) — Schema, invariants, and state machines.
- [docs/SECURITY.md](docs/SECURITY.md) · [docs/PERMISSIONS.md](docs/PERMISSIONS.md) — RLS blueprint, QR protocol, and multi-branch RBAC.
- [docs/DEMO_GUIDE.md](docs/DEMO_GUIDE.md) · [docs/VERIFICATION.md](docs/VERIFICATION.md) — Demo walkthrough and test verification log.

## License

MIT — see [LICENSE](LICENSE).
