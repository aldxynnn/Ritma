# Changelog

All notable changes to RITMA are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2026-12-27

### Added
- **Interactive 3D Web Walkthrough (`tour/`, `web/walk/`, `lib/features/auth/presentation/club_tour.dart`, `walk_view_web.dart`):**
  - Full-bleed photographic opening transitioning through a scroll-driven diagonal split reveal into an interactive Three.js WebGL2 architectural club tour (entrance, reception desk, strength bay, and Pilates reformer studio).
  - Offline Blender Cycles global-illumination baking (`scripts/walk_cycles.py`, `scripts/walk_assets.cjs`) generating a 2048×2048 irradiance atlas (`cycles.webp`), panoramic environment probe (`probe.webp`), Meshopt-compressed bevelled equipment (`hardware.glb`), and Poly Haven CC0 tiled surface maps (`albedo.webp`, `surface.webp`) totaling 2.42 MiB.
  - Reversible paused GSAP 3.15 camera dolly (`tour/dolly.mjs`) driven by a single Flutter `AnimationController`, with guided **Play tour** playback, 3-second strength-bay hold, adaptive render-target scaling, `MediaQuery.disableAnimationsOf` reduced-motion mode, and automatic photo-tour fallback when WebGL2 is unavailable or context is lost.
  - Automated Node.js unit tests (`tour/tour.test.mjs`) verifying lightmap atlas gutters, sliding-door exclusion, and reversible doorway camera clearance on desktop and mobile aspect ratios.
- **Cloud-Independent Sample Demo (`/demo`):**
  - Added `/demo` web entrypoint (`AppEnv.forWebEntry`) launching an isolated in-memory `DemoSandboxEngine` session without initializing Supabase, plus a direct "Try local demo without signing in" button on the hosted sign-in screen.
- **Scheduled Availability Monitoring:**
  - Added unprivileged read-only `public.ritma_health()` RPC migration (`supabase/migrations/20261227073723_ritma_availability_probe.sql`) and scheduled GitHub Actions workflow (`.github/workflows/availability.yml`) probing Auth health and database RPC readiness four times daily.
- **Editorial Typography & Visual System:**
  - Bundled `Anton` display and `Manrope` body fonts with SIL OFL 1.1 licenses (`assets/fonts/`), club photography assets (`assets/images/`), the skewed three-bar `RitmaBrand` wordmark, and `ClubPanel` / `SpaceView` components.
  - Synchronized Android mipmap and iOS AppIcon assets to the RITMA Obsidian & Electric Lime brand mark.
- **Documentation & Release Engineering:**
  - Redesigned `README.md`, added `CHANGELOG.md`, `docs/DEPLOYMENT.md`, `docs/SCREENSHOTS.md`, and `docs/walk.md`, refreshed 27 desktop and mobile screenshots, added a custom hero banner, social preview, and animated walkthrough preview, and added Node.js `tour-tests` to `.github/workflows/ci.yml`.

### Changed
- **Unified Authentication & Registration:** Redesigned `SignInScreen`, `SignUpScreen`, `ForgotPasswordScreen`, and `AuthLayout` with responsive split-screen club photography across desktop, tablet, and mobile viewports.
- **Redesigned Member & Operations Workspaces:** Carried RITMA's Obsidian, Graphite, Electric Lime, and Warm Ivory visual system across `WorkspacePickerScreen`, `OpsDashboardView`, `OpsScheduleRosterView`, `MembersDirectoryView`, `MemberPassView`, `MemberScheduleView`, `ProfileScreen`, and `RitmaResponsiveScaffold` in both Dark and Light themes.
- **Test Organization:** Renamed milestone test files to domain-oriented suites (`member_pass_and_ops_views_test.dart`, `pt_payments_and_equipment_test.dart`, `security_and_filter_hardening_test.dart`, `theme_and_demo_mode_test.dart`) and expanded Flutter coverage to 63 passing tests (+1 opt-in live Supabase suite).
- **Application Version:** Bumped `pubspec.yaml` from `1.0.0+1` to `1.1.0+2` (Android `versionName 1.1.0`, `versionCode 2`).

### Fixed
- Aligned `OrgSettings` `business_type` dialog options with PostgreSQL `organizations_business_type_check` constraints.
- Hardened `ErrorMapper` to translate browser `ClientException` / `AuthRetryableFetchException` network errors cleanly instead of leaking raw request URLs.
- Synchronized `DemoSandboxEngine` parity rules with PostgreSQL SQL invariants.
- Replaced hardcoded default cloud URL placeholder in `scripts/setup_dev_env.ps1` and removed unused `TenantContext` models, `cupertino_icons`, legacy screenshots, and unreferenced internal brief files.

---

## [1.0.0] - 2026-12-04

### Added
- Initial multi-tenant RITMA release with dual Member (`/member/*`) and Operations (`/ops/*`) shells backed by Flutter, Riverpod, GoRouter, and Supabase PostgreSQL 17 RLS.
- Four separated domain engines: Membership & Entitlements, Rotating 60s HMAC-SHA256 QR Facility Access, Concurrent `FOR UPDATE` Class & PT Booking with Waitlists, and Append-Only Credit Ledger.
- Nine foundational Supabase SQL migrations (`20261124000100`–`20261125060000`) and five SQL verification suites (`supabase/tests/01`–`05`).
- Vercel web deployment pipeline (`vercel.json`, `scripts/vercel_build.sh`) with versioned immutable asset paths and HTML5 SPA routing.
- GitHub Actions CI workflow (`.github/workflows/ci.yml`), MIT License, and initial Android showcase APK (`Ritma-v1.0.0.apk`).

[1.1.0]: https://github.com/aldxynnn/Ritma/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/aldxynnn/Ritma/releases/tag/v1.0.0
