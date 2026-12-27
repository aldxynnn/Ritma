# RITMA — Technical Architecture

## 1. Architectural Style: Modular Monolith

RITMA adopts a **Modular Monolith** architecture on both client (feature-first Flutter app) and backend (Supabase PostgreSQL schema with explicit domain modules, RLS, and transactional RPCs).

**Why Modular Monolith over Microservices:**
- **Transactional Integrity:** Booking a class requires locking session capacity, verifying entitlements, and debiting the credit ledger atomically. In PostgreSQL, this executes inside a single ACID transaction with sub-10ms internal latency—avoiding distributed sagas and eventual consistency bugs.
- **Velocity & Operational Simplicity:** One deployable Flutter codebase (Android, iOS, Web) and one Supabase project per environment (`dev`, `staging`, `prod`) minimizes infrastructure overhead for a lean team.
- **Clean Evolution Path:** Strict domain module boundaries (`identity`, `organization`, `entitlements`, `facility_access`, `booking`, `credit_ledger`, `analytics`) allow extracting heavy workloads (e.g., notification workers or analytics pipelines) into Edge Functions or separate services only when real scale justifies it.

---

## 2. Technology Stack Evaluation & Trade-Offs

### 2.1 Frontend (Flutter & Dart)

| Technology | Role | Decision | Trade-Offs & Justification |
|---|---|---|---|
| **Flutter 3.47+ / Dart 3.13+** | Cross-platform UI (Android, iOS, Web) | **Adopted** | Single codebase delivering native mobile UX for members and front-desk scanners plus responsive web operations dashboards |
| **Riverpod (`flutter_riverpod`)** | Dependency injection & reactive state | **Adopted** | Compile-safe, testable without `BuildContext`, effortless provider overrides for tests and tenant context switching. Deferred `riverpod_generator` initially to keep `build_runner` fast; manual providers remain concise and explicit |
| **GoRouter (`go_router`)** | Declarative & deep-link routing | **Adopted** | Native support for nested `StatefulShellRoute` (separate Member vs Operations navigation shells), auth/role redirect guards, and web URLs |
| **Freezed + JsonSerializable** | Immutable models & sealed failures | **Adopted** | Exhaustive pattern matching on `AppFailure` and state unions, value equality, copyWith, and safe JSON parsing for Supabase DTOs |
| **`package:logging`** | Structured client logging | **Adopted** | Official Dart library, zero external dependency bloat, hierarchical logger names (`ritma.router`, `ritma.booking`), easily wired to remote error reporting later |
| **Drift / SQLite** | Local relational offline cache | **Deferred (Post-MVP)** | Adds native sqlite bundling and sync-conflict complexity. MVP is online-first with clean retry/error states; Drift will be introduced if offline QR check-in queues become a verified customer requirement |

### 2.2 Backend (Supabase Platform)

| Technology | Role | Decision | Trade-Offs & Justification |
|---|---|---|---|
| **Supabase Auth** | Authentication & JWT issuance | **Adopted (Milestone 2)** | Managed email/password, magic link, OAuth, and JWT session refresh integrated natively with PostgreSQL `auth.uid()` |
| **PostgreSQL** | Primary relational database & ACID engine | **Adopted (Milestone 2)** | Strong constraints, partial unique indexes, row-level locking (`FOR UPDATE`), and immutable ledger guarantees |
| **Row Level Security (RLS)** | Multi-tenant & role authorization | **Adopted (Milestone 2)** | Enforces org/branch isolation at the database engine layer regardless of client behavior. Requires disciplined helper functions and indexing on tenant columns |
| **PostgreSQL RPC Functions** | Transactional business engines | **Adopted (Milestone 2)** | Ideal for `validate_and_check_in`, `book_class_session`, `cancel_class_booking`, and `assign_package_to_member` where multi-table atomicity and locking are mandatory |
| **Supabase Realtime** | Live roster, capacity, and front-desk feeds | **Adopted selectively** | Used for live class capacity updates and front-desk check-in streams; respects RLS. Scoped to active screens to control connection usage |
| **Supabase Storage** | Member photos, org logos, class cover media | **Adopted (Milestone 2+)** | Bucket policies enforce tenant-scoped paths (`org_id/...`) and signed URLs for private member photos |
| **Supabase Edge Functions** | External webhooks & secret-bearing integrations | **Adopted only when justified** | Reserved for QR HMAC signing secrets (if kept outside SQL), payment gateway webhooks (Phase 2), and push notification dispatch (Phase 2). Avoid using Edge Functions for simple CRUD already handled by PostgREST + RLS |

### 2.3 Interactive 3D Web Layer & Supporting Infrastructure

| Technology | Role | Decision |
|---|---|---|
| **Three.js `0.188` + GSAP `3.15` + WebGL2** | Scroll-driven 3D club walkthrough on Web (`tour/`, `web/walk/`) | **Adopted** (`HtmlElementView` canvas; automatic photo fallback on non-WebGL2, native mobile, and reduced motion) |
| **Blender Cycles (`bpy 5.2.1`) + `gltfpack` + `sharp`** | Offline diffuse GI lightmap baking (`cycles.webp`), reflection probe (`probe.webp`), Meshopt GLB (`hardware.glb`) | **Adopted** (pre-built artifacts committed in `web/walk/`, 2.42 MiB total; zero runtime/CI Blender dependency) |
| **Vercel (`vercel.json`, `scripts/vercel_build.sh`)** | Primary web hosting, versioned immutable asset paths, HTML5 SPA rewrites | **Adopted** (`https://ritma-pi.vercel.app`) |
| **GitHub Actions** | Automated CI (`dart format`, `flutter analyze`, `flutter test`, `npm run tour:test`) & 4×/day Supabase availability monitoring | **Adopted** (`.github/workflows/ci.yml`, `.github/workflows/availability.yml`) |
| **Firebase Cloud Messaging (FCM)** | Push notifications (waitlist promotion, reminders) | **Deferred to Phase 2** |

---

## 3. Flutter Project Architecture (Feature-First Layered)

```text
lib/
├── main.dart                     # Thin entrypoint invoking bootstrap()
├── app/                          # App-wide composition root
│   ├── app.dart                  # MaterialApp.router, ThemeMode
│   ├── bootstrap.dart            # Logging, URL strategy, global error capture, ProviderScope
│   └── router/                   # GoRouter shells (/, /demo, /member/*, /ops/*) & guards
├── core/                         # Domain-agnostic shared primitives
│   ├── config/                   # AppEnv (--dart-define, /demo localPreview, secret guard)
│   ├── demo/                     # DemoSandboxEngine (in-memory SQL-parity sandbox)
│   ├── errors/                   # AppFailure (Freezed sealed union), ErrorMapper
│   ├── export/                   # Cross-platform CSV exporter (io / web)
│   ├── logging/                  # AppLogger (package:logging)
│   ├── network/                  # Supabase provider wiring
│   ├── repository/               # BaseRepository error-mapping guard
│   ├── result/                   # Result<T> (Success / Failure)
│   ├── state/                    # RitmaSync cross-feature invalidation bus
│   ├── theme/                    # Editorial Kinetic tokens (Anton/Manrope), light/dark themes
│   ├── utils/                    # PostgREST filter escaping & IANA timezone helpers
│   └── widgets/                  # Shared primitives (RitmaBrand, ClubPanel, SpaceView, RitmaResponsiveScaffold)
└── features/                     # Isolated vertical feature modules
    ├── auth/                     # 3D ClubTour, WalkView bridge, AuthLayout, sign-in/up, profile, workspace picker
    ├── organizations/            # Org, branch, room, staff invitations, audit logs
    ├── members/                  # Directory, profiles, status transitions, claim flow
    ├── packages/                 # Catalog, entitlement rules, subscriptions, credit ledger
    ├── facility_access/          # Rotating 60s QR pass, staff scanner, facility visits
    ├── booking/                  # Class schedules, live roster, bookings, waitlist, attendance
    ├── personal_training/        # Trainer profiles, availability windows, PT bookings
    ├── payments/                 # Payment ledger, manual recorded refunds
    ├── operations_extras/        # Equipment assets, maintenance tickets, DB-trigger notifications
    └── dashboard/                # Owner/Branch Manager KPIs & CSV report exports
tour/                             # Three.js WebGL2 renderer, GSAP dolly, geometry, GLSL3 shaders, Node tests
web/walk/                         # Pre-built club.js bundle, Meshopt hardware.glb, Cycles lightmap & CC0 textures
```

### Four Separated Domain Engines
1. **Membership & Entitlements:** Distinguishes commercial package catalogs (`packages`), active subscriptions (`member_subscriptions`), and normalized branch/class eligibility (`member_entitlements`).
2. **Facility Access (`QR Pass`):** Issues rotating 60-second HMAC-SHA256 tokens validated server-side against per-org signing keys, single-use nonces, branch access rules, and duplicate-scan cooldowns.
3. **Class Booking, Waitlists & PT:** Acquires `SELECT ... FOR UPDATE` / `pg_advisory_xact_lock` inside transactional RPCs to prevent overbooking under concurrent requests, manage FIFO waitlist promotions, and enforce trainer availability windows.
4. **Append-Only Credit Ledger:** Tracks class credits and personal training (PT) credits separately via immutable ledger entries (`grant`, `consume`, `refund`, `expire`, `adjustment`) rather than mutable counter overwrites.

### Architectural Decisions & Trade-Offs
1. **PostgreSQL Row Level Security (RLS) + `SECURITY DEFINER` RPCs instead of a custom middleware API:** Enforces tenant isolation (`organization_id`, `branch_id`) directly in PostgreSQL so client queries cannot leak cross-organization rows while multi-table mutations stay ACID. Trade-off: policy and RPC verification requires dedicated database tests (`supabase/tests/01`–`05`).
2. **Separated `Supabase*Repository` vs. `DemoSandboxEngine` behind domain repository interfaces:** Enables offline widget tests, local development without credentials (`ENABLE_DEMO_MODE=true`), and the hosted `/demo` cloud-independent preview (`AppEnv.forWebEntry`) while production repositories execute directly against Supabase. Trade-off: business invariants (idempotency conflicts, class-scoped entitlements, FIFO grant debits, timezone handling) must stay synchronized across SQL and Dart.
3. **Hybrid Offline Cycles Baking + Three.js WebGL2 inside Flutter Web:** Embeds a WebGL2 `<canvas>` via `HtmlElementView` (`walk_view_web.dart`) driven by Flutter's single `AnimationController`, using pre-baked Blender Cycles irradiance (`cycles.webp`) to achieve architectural lighting without heavy runtime shadow maps. Trade-off: 3D rendering is WebGL2-only; native mobile, reduced-motion, and WebGL-fallback environments render the layered photographic tour (`walk_view_stub.dart`).
4. **Explicit compile-time key guard (`AppEnv.hasSupabaseConfig`):** Flutter bundles embed `--dart-define` values in client artifacts; `AppEnv` and `scripts/vercel_build.sh` explicitly reject `sb_secret_` / `service_role` keys client-side so privileged enforcement rests solely on RLS and `SECURITY DEFINER` checks.

### Layer Responsibilities Inside Each Feature
Each feature follows up to four clear layers (omitting empty layers to avoid unnecessary boilerplate):
1. **`presentation/`**: Widgets, screens, and screen-specific UI controllers (`AsyncNotifier`). Never calls Supabase SDK directly; consumes application providers/repositories.
2. **`application/`**: Orchestration providers and multi-step use cases (e.g., coordinating tenant switching or booking confirmation feedback).
3. **`domain/`**: Pure Dart immutable entities, value objects, enums, and repository abstract interfaces. Zero Flutter/Supabase imports.
4. **`infrastructure/`**: Concrete Supabase/PostgREST/RPC repository implementations and JSON DTO mappers extending `BaseRepository`.

---

## 4. Data Flow & Error Handling

```mermaid
flowchart LR
    UI["Presentation Widget"] --> Controller["Riverpod Notifier"]
    Controller --> Repo["Feature Repository (BaseRepository.guard)"]
    Repo --> Backend["Supabase PostgREST / RPC"]
    Backend --> RLS["PostgreSQL RLS & ACID Transaction"]
    RLS --> Repo
    Repo -->|"Result<T> (Success / AppFailure)"| Controller
    Controller -->|"AsyncValue<T>"| AsyncView["AsyncStateView (Loading/Error/Empty/Data)"]
```

- **Environment Configuration:** Supplied at compile time via `--dart-define` / `--dart-define-from-file` into `AppEnv`. Client builds NEVER embed `SUPABASE_SERVICE_ROLE_KEY` or private signing keys.
- **State Discipline:** Every asynchronous screen explicitly renders Loading, Error (with retry and human-readable `AppFailure.message`), Empty, Offline, and Success states.
