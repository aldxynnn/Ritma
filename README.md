<p align="center">
  <img src="docs/assets/branding/hero-banner.webp" alt="RITMA — Multi-Tenant Fitness & Gym Management Platform" width="100%" />
</p>

<h1 align="center">RITMA</h1>

<p align="center">
  <strong>Multi-tenant fitness and gym management platform with an interactive 3D club walkthrough, rotating QR access passes, class bookings, and role-isolated operations.</strong>
</p>

<p align="center">
  <a href="https://ritma-pi.vercel.app/demo"><strong>Try Instant Demo (No Login)</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="https://ritma-pi.vercel.app">Live Web App &amp; 3D Tour</a>
  &nbsp;&middot;&nbsp;
  <a href="https://ritma-pi.vercel.app/auth/sign-in">Cloud Sign-In</a>
  &nbsp;&middot;&nbsp;
  <a href="https://github.com/aldxynnn/Ritma/releases/latest">Android APK (v1.1.0)</a>
  &nbsp;&middot;&nbsp;
  <a href="docs/ARCHITECTURE.md">Documentation</a>
</p>

<p align="center">
  <a href="https://github.com/aldxynnn/Ritma/actions/workflows/ci.yml"><img src="https://github.com/aldxynnn/Ritma/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://github.com/aldxynnn/Ritma/actions/workflows/availability.yml"><img src="https://github.com/aldxynnn/Ritma/actions/workflows/availability.yml/badge.svg" alt="Supabase Availability" /></a>
  <a href="https://github.com/aldxynnn/Ritma/releases/latest"><img src="https://img.shields.io/github/v/release/aldxynnn/Ritma?color=1C1E1D&label=release" alt="Latest Release" /></a>
  <a href="https://ritma-pi.vercel.app"><img src="https://img.shields.io/badge/web-Vercel-101211?logo=vercel&logoColor=white" alt="Vercel Deployment" /></a>
  <img src="https://img.shields.io/badge/Flutter-3.47%2B-02569B?logo=flutter&logoColor=white" alt="Flutter 3.47+" />
  <img src="https://img.shields.io/badge/Supabase-PostgreSQL_17-3FCF8E?logo=supabase&logoColor=white" alt="Supabase PostgreSQL 17" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-475569" alt="MIT License" /></a>
</p>

---

RITMA unifies gym memberships, studio class bookings, personal training, front-desk check-in, and multi-branch club operations in a single Flutter codebase backed by PostgreSQL 17 Row Level Security (RLS) and transactional PL/pgSQL RPCs. On the web, the platform opens with a scroll-driven Three.js WebGL2 architectural walkthrough lit with offline Blender Cycles bakes.

## Experience RITMA

| Entry Point | Link | Notes |
| :--- | :--- | :--- |
| **Instant Demo (No Login)** | [ritma-pi.vercel.app/demo](https://ritma-pi.vercel.app/demo) | Fastest way to explore Club Team & Member workspaces with zero sign-in |
| **Live Web App & 3D Tour** | [ritma-pi.vercel.app](https://ritma-pi.vercel.app) | Opens directly into the photographic reveal and scroll-driven 3D club tour |
| **Cloud Sign-In** | [ritma-pi.vercel.app/auth/sign-in](https://ritma-pi.vercel.app/auth/sign-in) | Live Supabase showcase with 6 one-click role presets (`RitmaDemo2026!`) |
| **Android APK** | [v1.1.0 Release Assets](https://github.com/aldxynnn/Ritma/releases/latest) | Release-mode preview APK (`Ritma-v1.1.0.apk`) with SHA-256 checksum |
| **Full Visual Gallery** | [docs/SCREENSHOTS.md](docs/SCREENSHOTS.md) | 20 desktop (1440&times;900) and 7 mobile (390&times;844) captures |
| **Presenter & Role Guide** | [docs/DEMO_GUIDE.md](docs/DEMO_GUIDE.md) | Seeded organizations, 7 cloud demo accounts, and walkthrough script |

### Environment behavior

- **Temporary In-Memory Demo (`/demo`):** Runs the local `DemoSandboxEngine` inside the browser tab and skips Supabase initialization completely (`AppEnv.forWebEntry`). All actions (package assignment, QR check-in, class bookings, credit ledger entries) execute in memory and reset on page refresh. Changes are never persisted to the cloud.
- **Live Supabase Showcase (`/auth/sign-in`):** Connects to a shared Supabase Cloud PostgreSQL 17 instance populated with `RITMA Atelier & Athletic` (`SCBD Flagship Gym` and `Senopati Boutique Studio`). Six showcase chips (`Owner (Multi-Role)`, `Branch Manager`, `Receptionist`, `Instructor`, `Personal Trainer`, `Fitness Member`) are visible in non-production builds (`APP_ENV=dev`) and automatically hidden when compiled with `APP_ENV=prod`.
- **Local Development Environment:** Clone the repository and run either in-memory (`--dart-define=ENABLE_DEMO_MODE=true`) or against your own local/cloud Supabase instance (`--dart-define-from-file=env/dev.json`).

---

## Product Preview

<p align="center">
  <img src="docs/assets/previews/ritma-walkthrough.webp" alt="RITMA Interactive 3D Walkthrough and Workspace Flow" width="100%" />
</p>

<p align="center">
  <sub>Recorded directly from the live web deployment: photographic opening, diagonal split reveal, 3D reception and strength floor, Pilates studio, authentication, workspace selection, operations console, and member digital pass. A full-resolution 1280&times;800 MP4 is attached to the <a href="https://github.com/aldxynnn/Ritma/releases/latest">v1.1.0 Release</a>.</sub>
</p>

### Curated Interface Highlights

| Immersive Landing Opening | Diagonal Split into 3D Entrance |
| :---: | :---: |
| ![RITMA Landing Opening](docs/assets/screenshots/desktop/01-landing-opening.webp) | ![RITMA 3D Split Reveal](docs/assets/screenshots/desktop/02-split-reveal.webp) |

| 3D Strength Floor | 3D Reformer Studio |
| :---: | :---: |
| ![RITMA 3D Gym Floor](docs/assets/screenshots/desktop/04-gym-floor.webp) | ![RITMA 3D Reformer Studio](docs/assets/screenshots/desktop/05-studio.webp) |

| Authentication | Multi-Role Workspace Picker |
| :---: | :---: |
| ![RITMA Sign In](docs/assets/screenshots/desktop/06-sign-in.webp) | ![RITMA Workspace Picker](docs/assets/screenshots/desktop/08-workspace-picker.webp) |

| Operations Console (Dark) | Class Schedule & Live Roster |
| :---: | :---: |
| ![RITMA Operations Console](docs/assets/screenshots/desktop/09-owner-dashboard.webp) | ![RITMA Class Schedule](docs/assets/screenshots/desktop/11-class-schedule.webp) |

| Member Digital Access Pass | Member Directory & Append-Only Ledger |
| :---: | :---: |
| ![RITMA Member Digital Access Pass](docs/assets/screenshots/desktop/16-member-pass.webp) | ![RITMA Member Entitlements and Credit Ledger](docs/assets/screenshots/desktop/13b-member-ledger.webp) |

### Mobile Responsive Experience (390&times;844)

| Mobile Landing | Mobile Operations | Mobile Digital Pass | Mobile Class Schedule |
| :---: | :---: | :---: | :---: |
| ![Mobile Landing](docs/assets/screenshots/mobile/01-landing-mobile.webp) | ![Mobile Dashboard](docs/assets/screenshots/mobile/03-dashboard-mobile.webp) | ![Mobile Digital Pass](docs/assets/screenshots/mobile/05-member-pass-mobile.webp) | ![Mobile Schedule](docs/assets/screenshots/mobile/06-member-schedule-mobile.webp) |

See [docs/SCREENSHOTS.md](docs/SCREENSHOTS.md) for all 27 desktop and mobile captures, including Light Mode, Registration, Front-Desk Check-In, Personal Training, Commercial Packages, Payment Ledger, and Settings.

---

## Product Capabilities

- **Multi-Tenant Organization & Branch Management:** Organizations own isolated branches, rooms, signing keys, class catalogs, staff invitations, and immutable audit logs.
- **Role-Based Workspaces:** A single authenticated user can hold multiple roles across organizations and branches (for example, `Organization Owner` and `Fitness Member`) and switch surfaces without signing out.
- **Member Lifecycle & Claim Onboarding:** Register members, transition statuses (`active`, `frozen`, `suspended`, `archived`), and issue tokenized member-claim invitations linking existing profiles to user accounts.
- **Digital Rotating QR Pass & Front-Desk Check-In:** Members carry a 60-second HMAC-SHA256 rotating QR pass (`issue_member_qr_token`); reception validates via camera (`mobile_scanner`), manual token, or member lookup with active floor tracking and audited force-overrides.
- **Packages & Separated Entitlements:** Commercial packages (`gym_membership`, `class_pack`, `pt_pack`, `hybrid`) provision independent entitlements (`facility_access`, `unlimited_class`, `class_credit`, `pt_credit`) scoped by branch and class type through normalized join tables.
- **Class Scheduling, Bookings & Waitlists:** Publish branch/room sessions, monitor live capacity, handle atomic last-seat reservations, place overflow members on waitlists with FIFO promotion, and process early-cancel credit refunds.
- **Personal Training:** Manage trainer profiles, weekly availability windows, and 1-on-1 PT sessions backed exclusively by PT credits.
- **Payments, Refunds & Append-Only Credit Ledger:** Record manual front-desk payments (`cash`, `bank_transfer`, `card_terminal`) and partial/full refunds with idempotency keys alongside an immutable credit transaction ledger.
- **Equipment Maintenance & Notifications:** Track gym equipment assets, log maintenance tickets, and surface database-triggered user notifications for membership activation and booking events.
- **Operational Analytics & CSV Export:** Inspect 7-day and 30-day org-wide or branch-scoped KPIs (active members, verified gym visits, class occupancy, net revenue, upcoming renewals) and export operational CSV reports on Web, Android, and iOS.
- **Editorial Dark & Light Themes:** Switch between Obsidian Dark mode and Warm Ivory/Porcelain Light mode across authentication, workspace selection, operations, and member views.

---

## Role-Based Experience

RITMA enforces eight canonical roles defined in [`public.roles`](supabase/migrations/20261124000100_foundation_identity_rbac.sql) with explicit hierarchy ranks, branch scoping, and strict separation between Operations (`/ops/*`) and Member (`/member/*`) shells.

| Role (`code`) | Rank | Scope | Surface | Verified Permissions |
| :--- | :---: | :--- | :--- | :--- |
| **Organization Owner** (`org_owner`) | 100 | Organization | `/ops/*` | All 24 permissions: org & branch governance, staff roles, audit logs, catalog, entitlements, credits, payments/refunds, check-in overrides, scheduling, PT, equipment, org-wide KPIs |
| **Organization Admin** (`org_admin`) | 80 | Organization | `/ops/*` | All permissions except `org.manage` (cannot edit root org settings or revoke the last owner) |
| **Branch Manager** (`branch_manager`) | 60 | Branch | `/ops/*` | Branch-scoped `role.assign`, `audit.read`, members, entitlements, `credit.adjust`, payments (record/read), check-in & force override, scheduling, attendance, PT, equipment, branch KPIs |
| **Receptionist** (`receptionist`) | 40 | Branch | `/ops/*` | Branch-scoped `member.read/write`, `entitlement.read/assign`, `payment.read/record`, `checkin.perform/read`, `booking.read/manage`, `attendance.mark` |
| **Gym Staff** (`gym_staff`) | 30 | Branch | `/ops/*` | Branch-scoped `member.read`, `checkin.perform/read`, `equipment.manage` |
| **Fitness Instructor** (`instructor`) | 30 | Branch | `/ops/*` | `attendance.mark` only; reads assigned session rosters via PII-stripped `get_session_roster` RPC (`instructor_user_id = auth.uid()`) |
| **Personal Trainer** (`personal_trainer`) | 30 | Branch | `/ops/*` | `pt.manage` only; manages own trainer profile, availability windows, and assigned PT sessions |
| **Fitness Member** (`member`) | 10 | Self / Org | `/member/*` | Self-only access via `authz.is_self_member`: digital QR pass, own memberships/entitlements/ledger, class & PT bookings, facility visit history; `/ops/*` routes redirect to `/member/home` |

---

## Engineering Highlights

- **Strict Multi-Tenant Relational Integrity:** Tenant tables expose composite `UNIQUE (organization_id, id)` keys and child tables enforce composite foreign keys `FOREIGN KEY (organization_id, ...)`, preventing cross-organization references at the database constraint layer ([`20261124000100_foundation_identity_rbac.sql`](supabase/migrations/20261124000100_foundation_identity_rbac.sql), [`20261125044138_audit_remediation_security_and_workflows.sql`](supabase/migrations/20261125044138_audit_remediation_security_and_workflows.sql)).
- **PostgreSQL RLS & `authz` Helpers:** Every public business table uses `ENABLE ROW LEVEL SECURITY` and `FORCE ROW LEVEL SECURITY`. Policies delegate to `STABLE SECURITY DEFINER` functions in `authz` (`has_permission`, `has_any_branch_permission`, `is_org_participant`, `is_self_member`) pinned to `SET search_path = pg_catalog, public, pg_temp` and bound exclusively to `(SELECT auth.uid())` ([`docs/SECURITY.md`](docs/SECURITY.md)).
- **Rotating QR Pass with Replay & Cooldown Defense:** `issue_member_qr_token` signs 60-second tokens (`v1.<payload>.<hmac>`) using per-organization 32-byte keys stored in `private.organization_signing_keys` (inaccessible to PostgREST). `validate_and_check_in` validates HMAC signatures, records single-use nonces in `private.qr_token_uses` (`QR_REPLAYED`), clamps duplicate check-in cooldowns server-side, and enforces branch access rules ([`20261124000300_facility_access_and_qr.sql`](supabase/migrations/20261124000300_facility_access_and_qr.sql)).
- **Concurrency-Safe Class Booking & Waitlists:** `book_class_session` acquires `SELECT ... FOR UPDATE` on `class_sessions` and `pg_advisory_xact_lock`, binds `idempotency_key` to a SHA-256 request fingerprint (`IDEMPOTENCY_KEY_REUSED`), debits FIFO `credit_grants`, and handles waitlist placement and promotion atomically ([`20261124000400_studio_booking_waitlist_attendance.sql`](supabase/migrations/20261124000400_studio_booking_waitlist_attendance.sql)).
- **Immutable Accounting & Audit Logs:** Triggers block `UPDATE`, `DELETE`, and `TRUNCATE` on both `credit_ledger_entries` and `audit_logs`, preserving verifiable history for every grant, consumption, refund, adjustment, role change, and check-in override ([`20261124000200_members_packages_entitlements_ledger.sql`](supabase/migrations/20261124000200_members_packages_entitlements_ledger.sql)).
- **Client Surface Isolation & Error Hygiene:** `GoRouter` uses nested `StatefulShellRoute.indexedStack` shells with reactive Riverpod redirect guards ([`lib/app/router/app_router.dart`](lib/app/router/app_router.dart), [`lib/app/router/app_routes.dart`](lib/app/router/app_routes.dart)). Repositories extend `BaseRepository` returning `Result<T>` sealed values mapped through [`ErrorMapper`](lib/core/errors/error_mapper.dart) so raw network/SQL exceptions never surface in UI screens, while [`RitmaSync`](lib/core/state/ritma_sync.dart) coordinates cross-feature provider invalidation.
- **SQL-Parity Local Sandbox:** [`DemoSandboxEngine`](lib/core/demo/demo_sandbox_engine.dart) implements the same domain repository interfaces as Supabase repositories, mirroring idempotency conflict detection, entitlement separation, FIFO credit debits, and rotating QR verification for tests and the cloud-independent `/demo` route.
- **Client Secret Guard & Availability Probe:** [`AppEnv.hasSupabaseConfig`](lib/core/config/app_env.dart) and [`scripts/vercel_build.sh`](scripts/vercel_build.sh) reject `sb_secret_` / `service_role` keys at build and startup time. Scheduled availability monitoring ([`.github/workflows/availability.yml`](.github/workflows/availability.yml)) probes Supabase Auth health and the unprivileged read-only `public.ritma_health()` RPC ([`20261227073723_ritma_availability_probe.sql`](supabase/migrations/20261227073723_ritma_availability_probe.sql)) four times daily without authenticating or reading tenant tables.

---

## Immersive 3D Engineering

RITMA's web landing experience combines a full-bleed photographic opening with a continuous, reversible 3D walkthrough spanning the club entrance, reception desk, strength bay, and Pilates reformer studio.

- **Single Input Owner (Flutter &rarr; GSAP &rarr; Three.js):** [`ClubTour`](lib/features/auth/presentation/club_tour.dart) owns wheel coalescing, touch dragging, keyboard navigation, and guided `Play tour` playback via one `AnimationController` (`0.0` to `2.0`). Progress values drive a single paused GSAP 3.15 timeline in [`tour/dolly.mjs`](tour/dolly.mjs) along a 9-point `CatmullRomCurve3` spline, synchronizing camera heading, focal length, subtle exposure shifts, diagonal cover panels (`0..0.205`), and sliding glass/timber doors so reverse scrolling at any speed stays deterministic.
- **Hybrid Offline Blender Cycles & Runtime WebGL2:** [`tour/geometry.mjs`](tour/geometry.mjs) generates metre-scale club architecture and lightmap UVs shared between the browser and Blender. [`scripts/walk_cycles.py`](scripts/walk_cycles.py) bakes static direct and indirect diffuse lighting offline in Blender Cycles (CPU, AgX view transform, 72 samples, 4 max / 3 diffuse bounces, 2048&times;2048 atlas `cycles.webp`) plus a panoramic environment probe (`probe.webp`), excluding moving doors from the bake. At runtime, [`tour/index.mjs`](tour/index.mjs) and [`tour/shaders.mjs`](tour/shaders.mjs) render the scene in Three.js WebGL2 (`RawShaderMaterial` GLSL3) with Meshopt-compressed bevelled equipment (`hardware.glb`), Poly Haven CC0 material atlases (`albedo.webp`, `surface.webp`), dynamic signage/weight-plate decals (`tour/decals.mjs`), and a secondary floor reflection pass.
- **Pre-Built, Compact Asset Pipeline:** Compiled renderer and compressed assets are checked into [`web/walk/`](web/walk/) totaling **2.42 MiB** (`2,536,799` bytes across `club.js`, `canopy.jpg`, `cycles.webp`, `hardware.glb`, `albedo.webp`, `surface.webp`, `probe.webp`, and license notices), so standard Flutter builds require neither Blender nor Node.js.
- **Adaptive GPU Budget & Accessibility:** Rendering occurs on demand (movement, asset load, resize) with render-target budgets capped at `1,550,000` pixels on desktop and `840,000` pixels on compact screens. Slow frames (`>24 ms`) dynamically reduce 3D scale while keeping Flutter UI at native resolution; compact screens skip the extra floor reflection pass during motion and restore a detailed frame after `175 ms` of inactivity. `MediaQuery.disableAnimationsOf` switches directly to static photographs, and non-WebGL2 browsers, native mobile builds (`walk_view_stub.dart`), or `webglcontextlost` events fall back cleanly to the layered photo tour via [`WalkView`](lib/features/auth/presentation/walk_view_web.dart).

See [docs/walk.md](docs/walk.md) for Blender Cycles bake commands, Poly Haven material sources, and asset repacking steps.

---

## Architecture

### Platform & Runtime Topology

```mermaid
flowchart TB
    subgraph Client["Flutter 3.47+ Application (Web · Android · iOS)"]
        TOUR["3D Club Walkthrough<br/>ClubTour + WalkView (Three.js · GSAP · WebGL2)"]
        ROUTER["GoRouter Role-Isolated Shells<br/>/member/* &amp; /ops/*"]
        RIVERPOD["Riverpod Providers &amp; Feature Controllers"]
        REPOS["Domain Repository Interfaces"]
    end

    subgraph Modes["Execution Backends"]
        DEMO["Local Demo Engine<br/>DemoSandboxEngine (/demo · In-Memory)"]
        SB_AUTH["Supabase Auth<br/>JWT &amp; Session Management"]
        SB_API["PostgREST + PostgreSQL 17 RLS<br/>authz.* Helpers · Composite Tenant FKs"]
        SB_RPC["SECURITY DEFINER RPCs<br/>QR Verify · FOR UPDATE Booking · Append-Only Ledger"]
    end

    subgraph Ops["Delivery &amp; Verification"]
        VERCEL["Vercel Hosting<br/>scripts/vercel_build.sh · Versioned Assets"]
        CI["GitHub Actions<br/>CI (Flutter + Tour Tests) · Availability Probe (4x/day)"]
    end

    TOUR --> ROUTER
    ROUTER --> RIVERPOD --> REPOS
    REPOS -->|"ENABLE_DEMO_MODE / /demo"| DEMO
    REPOS -->|"HTTPS + JWT + Idempotency-Key"| SB_AUTH
    REPOS -->|"HTTPS + JWT"| SB_API --> SB_RPC
    VERCEL -.->|"Builds &amp; serves Web"| Client
    CI -.->|"Verifies repo &amp; probes ritma_health"| SB_API
```

### Feature Layering & Data Flow

```mermaid
flowchart LR
    UI["Presentation Screens<br/>(OpsShell · MemberShell)"] --> CTRL["Riverpod Notifiers<br/>&amp; RitmaSync Bus"]
    CTRL --> REPO["Repository<br/>(BaseRepository.guard)"]
    REPO -->|"Supabase or Sandbox"| ENGINE["PostgreSQL RLS / RPC<br/>or DemoSandboxEngine"]
    ENGINE -->|"Result&lt;T&gt; (Success / AppFailure)"| CTRL
    CTRL -->|"AsyncValue&lt;T&gt;"| VIEW["AsyncStateView<br/>(Loading · Empty · Error · Data)"]
```

Deep-dive documentation: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/DATABASE.md](docs/DATABASE.md), [docs/SECURITY.md](docs/SECURITY.md), and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

---

## Technology Stack

| Category | Technologies & Versions (Verified) |
| :--- | :--- |
| **Application Runtime** | Flutter `3.47.4` (Dart SDK `^3.13.3`) targeting Web, Android (`minSdk 24`, `targetSdk 36`), and iOS |
| **Frontend & State** | `flutter_riverpod ^3.5.0`, `go_router ^18.1.4`, `freezed_annotation ^3.1.0`, `json_annotation ^4.12.0`, `intl ^0.20.3` |
| **QR & Platform Utilities** | `qr_flutter ^4.1.0`, `mobile_scanner ^7.5.0`, `crypto ^3.0.8`, `uuid ^4.6.0`, `path_provider ^2.1.6`, `share_plus ^13.3.1`, `web ^1.1.2` |
| **Backend & Database** | Supabase (`supabase_flutter ^2.18.3`), PostgreSQL `17`, Row Level Security (`FORCE RLS`), PL/pgSQL `SECURITY DEFINER` RPCs |
| **3D Rendering & Animation** | Three.js `0.188.0` (WebGL2 GLSL3), GSAP `3.15.1`, Meshoptimizer `1.3.0` (`gltfpack`), Blender Cycles offline baking (`bpy 5.2.1`) |
| **Asset & Build Tooling** | `esbuild 0.28.2`, `sharp 0.35.6`, `build_runner ^2.17.1`, `freezed ^4.0.3`, `json_serializable ^6.15.2`, `flutter_lints ^6.0.0` |
| **Testing** | `flutter_test` (unit, widget, E2E workflows), Node.js `node --test` (3D dolly & lightmap invariants), PostgreSQL SQL test suites |
| **Hosting & Automation** | Vercel (`vercel.json`, `scripts/vercel_build.sh`), GitHub Actions (`.github/workflows/ci.yml`, `.github/workflows/availability.yml`) |

---

## Getting Started

### Prerequisites

- **Required:** Flutter `3.47+` (Dart `3.13+`)
- **Optional:** Node.js `22+` (only for editing/testing the 3D tour in `tour/`), Supabase CLI + Docker (only for local PostgreSQL), Python `3.13` + `bpy` (only for re-baking Blender Cycles lightmaps)

### 1. Run the Instant Local Demo (No Backend Required)

```bash
flutter pub get
flutter run -d chrome --dart-define=ENABLE_DEMO_MODE=true
```

Open `/` to test the scroll-driven 3D walkthrough (use scroll, drag, **Play tour**, or arrow keys), then select **Try demo** to explore **Club team** or **Member** workspaces in memory.

### 2. Run Against Supabase (Local or Cloud)

```bash
cp env/dev.example.json env/dev.json   # git-ignored; populate SUPABASE_URL and SUPABASE_ANON_KEY
flutter pub get
dart run build_runner build --delete-conflicting-outputs   # optional unless editing Freezed/JSON models
flutter run -d chrome --dart-define-from-file=env/dev.json
```

To run against a local Supabase stack:

```bash
npx supabase start
npx supabase db reset   # applies supabase/migrations/* and supabase/seed.sql
```

### 3. Run on Android

```bash
flutter run --dart-define=ENABLE_DEMO_MODE=true            # local in-memory demo
flutter run --dart-define-from-file=env/dev.json           # connected to Supabase
```

### 4. Edit & Test the 3D Tour (Optional)

```bash
npm ci
npm run tour:test
npm run tour:build      # rebuilds web/walk/club.js from tour/*.mjs
```

### 5. Production Release Builds

```bash
# Flutter Web release (root path /)
flutter build web --release --base-href "/" --dart-define-from-file=env/dev.json

# Android release APK (for production deployments, pass APP_ENV=prod and configure a release keystore)
flutter build apk --release --dart-define-from-file=env/dev.json
```

> [!IMPORTANT]
> Never commit `env/dev.json`, `.env`, signing keystores, or `SUPABASE_SERVICE_ROLE_KEY`. Client builds reject `sb_secret_` and `service_role` keys at compile/startup time.

---

## Testing & Quality

Run the verification suite locally:

```bash
dart format --output=none --set-exit-if-changed lib test
flutter analyze --no-fatal-infos
flutter test
npm ci && npm run tour:test
```

| Verification Layer | Scope | Status / Scope |
| :--- | :--- | :--- |
| **Static Analysis & Formatting** | `dart format` across `lib/` and `test/`, `flutter analyze --no-fatal-infos` | Automated in [`.github/workflows/ci.yml`](.github/workflows/ci.yml) |
| **Flutter Unit, Widget & E2E Tests** | Auth & role guards, entitlement/ledger separation, QR debouncing, PostgREST `ILIKE` escaping, `DemoSandboxEngine` SQL parity, `ErrorMapper`, 3D tour controls & reduced-motion tests, dark theme overflow checks | **63 passing** locally & in CI *(+1 opt-in live Supabase test skipped unless credentials are supplied)* |
| **3D Tour Renderer Tests** | Lightmap UV atlas gutters & sliding-door exclusion, reversible GSAP dolly camera & doorway clearance across desktop (`16:9`) and mobile (`390:844`) aspect ratios | **3 passing** (`npm run tour:test`, automated in CI) |
| **PostgreSQL & RLS Verification** | Multi-org/branch RLS isolation, immutable ledger & audit triggers, QR nonce replay & cooldowns, concurrent `FOR UPDATE` booking locks, PT & equipment workflows | **5 SQL scripts** in [`supabase/tests/`](supabase/tests/) *(requires local Supabase/PostgreSQL)* |
| **Live Availability Monitoring** | Non-authenticated health probes against Supabase Auth (`/auth/v1/health`) and read-only `public.ritma_health()` RPC | Automated 4&times;/day via [`.github/workflows/availability.yml`](.github/workflows/availability.yml) |

---

## Engineering Decisions & Trade-Offs

- **Flutter Single Codebase (Web, Android, iOS):** Keeps member passes, front-desk camera QR scanning, and desktop operations consoles synchronized inside one typed domain model and routing tree. *Trade-off:* Initial Flutter Web bootstrap payload is heavier than a static HTML marketing site, mitigated via Vercel immutable versioned asset caching (`scripts/vercel_build.sh`) and a zero-JS boot splash (`web/index.html`).
- **PostgreSQL RLS + Transactional RPCs over a Custom API Server:** Enforces tenant and branch isolation inside PostgreSQL so misconfigured UI paths cannot leak cross-organization rows, while multi-table mutations (capacity locks, credit deductions, audit logging) stay strictly ACID in one round trip. *Trade-off:* Authorization rules live in SQL migrations and require dedicated database test suites (`supabase/tests/01`–`05`).
- **Three.js WebGL2 Embedded in Flutter Web (`HtmlElementView`):** Gives native-resolution Flutter overlays and accessibility semantics above a custom GLSL3 Three.js canvas while sharing one scroll/input controller. *Trade-off:* 3D rendering is WebGL2-only; native mobile builds and reduced-motion or non-WebGL2 browsers automatically use the layered photographic tour.
- **Offline Blender Cycles Lightmap Baking:** Pre-computes soft global illumination, warm architectural bounces, and contact shadows into a `581 KiB` compressed WebP atlas (`cycles.webp`), avoiding heavy real-time shadow maps and dynamic GI on integrated laptop GPUs and phones. *Trade-off:* Static lighting requires running `npm run tour:bake` whenever room geometry or fixed luminaires change.
- **Cloud-Independent `/demo` Sandbox & Availability Probing:** Free-tier hosted cloud databases can pause during periods of inactivity. Providing `/demo` guarantees recruiters and reviewers can always inspect the working platform without authentication or cloud dependency, while `.github/workflows/availability.yml` continuously checks the live Supabase showcase.
- **Current Scope Limitations:** State-changing cloud operations require online connectivity (offline mutation queuing is not implemented); payment recording supports cashier-verified methods without external Stripe/Midtrans webhooks; Android release APKs attached to showcase releases currently use the repository's debug signing key (matching `v1.0.0` for in-place upgrades) rather than a Play Store upload keystore; archiving signed iOS `.ipa` builds requires macOS and Xcode.

---

## Documentation

| Document | Contents |
| :--- | :--- |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Modular monolith design, Flutter feature layers, 3D pipeline, and architectural trade-offs |
| [docs/DATABASE.md](docs/DATABASE.md) | PostgreSQL 17 schema, composite tenant keys, normalized eligibility tables, and transactional RPCs |
| [docs/SECURITY.md](docs/SECURITY.md) | Row Level Security blueprint, `SECURITY DEFINER` governance, HMAC QR protocol, and secret handling |
| [docs/DEMO_GUIDE.md](docs/DEMO_GUIDE.md) | Live cloud accounts, `/demo` sandbox behavior, 5-minute walkthrough script, and pre-production checklist |
| [docs/walk.md](docs/walk.md) | 3D walkthrough architecture, Blender Cycles bake commands, and Poly Haven material provenance |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Vercel web pipeline, Supabase migrations, availability monitoring, and Android release builds |
| [docs/SCREENSHOTS.md](docs/SCREENSHOTS.md) | Complete desktop (1440&times;900) and mobile (390&times;844) screenshot gallery |
| [CHANGELOG.md](CHANGELOG.md) | Semantic release history (`v1.1.0`, `v1.0.0`) |

---

## License & Attribution

Licensed under the [MIT License](LICENSE).

- **Author:** [aldxynnn](https://github.com/aldxynnn)
- **Bundled Fonts:** `Anton` and `Manrope` under the SIL Open Font License 1.1 ([`assets/fonts/anton-license.txt`](assets/fonts/anton-license.txt), [`assets/fonts/manrope-license.txt`](assets/fonts/manrope-license.txt)).
- **3D Renderer & Materials:** Three.js and Meshoptimizer (MIT — [`web/walk/THIRD_PARTY.txt`](web/walk/THIRD_PARTY.txt)), GSAP (Standard License — [`web/walk/club.js.LEGAL.txt`](web/walk/club.js.LEGAL.txt)), and surface textures sourced from [Poly Haven](https://polyhaven.com/license) (CC0).
