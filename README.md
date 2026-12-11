# RITMA

Gym and studio management — memberships, QR check-in, class booking, and credits.

[![CI](https://github.com/aldxynnn/Ritma/actions/workflows/ci.yml/badge.svg)](https://github.com/aldxynnn/Ritma/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![Flutter](https://img.shields.io/badge/Flutter-3.47%2B-02569B?logo=flutter)
![Supabase](https://img.shields.io/badge/Supabase-Postgres_%2B_RLS-3FCF8E?logo=supabase)

**Links:** [Live Web Demo](https://ritma-pi.vercel.app) · [Demo Accounts & Walkthrough](docs/DEMO_GUIDE.md)

---

**What:** A gym and studio management app: memberships, QR check-in, class booking, and class/PT credits.

**Why:** Small gyms and studios often track memberships, class schedules, and remaining session credits in spreadsheets or paper books, which leads to overbooking and hard-to-trace credit balances.

**Key decisions**
- **Row Level Security per gym** — each gym's data is isolated in PostgreSQL via RLS policies, even when a single user holds roles in multiple branches or organizations.
- **Capacity locking when booking** — class booking RPCs lock capacity (`SELECT ... FOR UPDATE`) so a class can't be overbooked when multiple members book at once.
- **Append-only credit ledger** — class and personal-training credits are never edited in place, only recorded as `grant`, `consume`, `refund`, `expire`, or `adjustment` entries so every balance has a full history.
- **Flutter** — one codebase targeting Android, iOS, and Web.

**What I learned**
- Designing an append-only ledger instead of storing a single mutable "balance" number.
- Multi-tenant data isolation with PostgreSQL Row Level Security.

**How I built this:** AI-assisted development. I owned the data model, security rules, and testing.

---

## Screenshots

| Operations Dashboard (Desktop) | Studio Schedule & Live Roster |
| :---: | :---: |
| ![RITMA Operations Dashboard](docs/screenshots/ritma-ops-dashboard.png) | ![RITMA Studio Schedule](docs/screenshots/ritma-ops-schedule.png) |

| Member Entitlements & Credit Ledger | Member QR Check-In Pass (Mobile) |
| :---: | :---: |
| ![RITMA Member Credit Ledger](docs/screenshots/ritma-ops-members-ledger.png) | ![RITMA Member QR Pass](docs/screenshots/ritma-member-qr-mobile.png) |

---

## Core Features

- **Memberships & packages:** Manage plans, subscription lifecycles, and active facility access rights.
- **Rotating QR check-in:** Short-lived signed 60-second QR passes with branch eligibility checks, double-scan cooldowns, and visit logs.
- **Class booking with waitlist:** Class templates, scheduled sessions, atomic capacity locking, FIFO waitlists, and attendance rosters.
- **Append-only credit ledger:** Tracks class and personal-training credits (`grant`, `consume`, `refund`, `expire`, `adjustment`).
- **Per-gym data isolation:** Multi-organization, multi-branch RBAC enforced server-side with PostgreSQL RLS and transactional RPCs.
- **Staff vs. member views:** Separate `/ops/*` operations shell and `/member/*` member shell sharing one Material 3 UI.

---

## Architecture

RITMA separates domain logic into four engines — **Membership & Entitlement**, **Facility Access**, **Booking**, and **Credit Ledger** — backed by Supabase PostgreSQL migrations (`000100`–`000500`), RLS policies, and SQL RPCs, consumed by a Flutter client using Riverpod and GoRouter.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/ERD.md](docs/ERD.md), and [docs/ADR/0001-initial-architecture.md](docs/ADR/0001-initial-architecture.md) for diagrams and design trade-offs.

---

## Tech Stack

- **Client:** Flutter 3.47+, Dart 3.13+, Riverpod, GoRouter, Freezed, Material 3
- **Backend & Data:** Supabase (PostgreSQL, Auth, Row Level Security, SQL RPCs)
- **Testing & CI:** Flutter unit/widget/integration tests, PostgreSQL RLS/concurrency SQL tests, GitHub Actions, Vercel

---

## Getting Started

Prerequisites: Flutter 3.47+ (Dart 3.13+), Android SDK / Xcode (for mobile) or Chrome (for Web).

```bash
git clone https://github.com/aldxynnn/Ritma.git
cd Ritma
cp env/dev.example.json env/dev.json   # add your local or remote Supabase URL & publishable key
flutter pub get
dart run build_runner build
flutter run --dart-define-from-file=env/dev.json
```

To preview the UI locally without Supabase credentials (demo sandbox mode):

```bash
flutter run --dart-define=ENABLE_DEMO_MODE=true
```

---

## Testing

```bash
dart format --output=none --set-exit-if-changed .
flutter analyze
flutter test
```

SQL security tests (`supabase/tests/01`–`04`) and toolchain verification notes are documented in [docs/VERIFICATION.md](docs/VERIFICATION.md).

---

## Related Documentation

- [docs/DEMO_GUIDE.md](docs/DEMO_GUIDE.md) — Live demo accounts & walkthrough.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · [docs/DATABASE.md](docs/DATABASE.md) · [docs/SECURITY.md](docs/SECURITY.md) · [docs/PERMISSIONS.md](docs/PERMISSIONS.md)
- [docs/ADR/0001-initial-architecture.md](docs/ADR/0001-initial-architecture.md) · [docs/VERIFICATION.md](docs/VERIFICATION.md)

## License

MIT — see [LICENSE](LICENSE).
