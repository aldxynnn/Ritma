# RITMA — Deployment & Release Operations

This guide covers building, deploying, and monitoring RITMA across Vercel (Web), Supabase (PostgreSQL 17 + Auth), GitHub Actions, and Android release builds.

---

## 1. Web Hosting on Vercel

RITMA Web is deployed automatically from `main` to `https://ritma-pi.vercel.app` using [`vercel.json`](../vercel.json) and [`scripts/vercel_build.sh`](../scripts/vercel_build.sh).

### Required Vercel Environment Variables

| Variable | Required | Notes |
| :--- | :---: | :--- |
| `SUPABASE_URL` | Yes | Public Supabase project URL (`https://<ref>.supabase.co`) |
| `SUPABASE_ANON_KEY` (or `SUPABASE_PUBLISHABLE_KEY`) | Yes | Public client anon/publishable key only — build aborts on `sb_secret_` or `service_role` |
| `APP_ENV` | Optional | Defaults to `dev` (shows showcase demo presets and enables `/demo`); set to `prod` for customer production deployments |
| `APP_NAME` | Optional | Defaults to `RITMA` |
| `ENABLE_DEBUG_LOGGING` | Optional | Defaults to `false` |
| `ENABLE_DEMO_MODE` | Optional | Defaults to `false` |
| `FLUTTER_VERSION` | Optional | Defaults to `3.47.4` |

### Build & Caching Pipeline

1. `scripts/vercel_build.sh` installs Flutter `3.47.4` into `$HOME/flutter-sdk` (cached across builds), validates public key hygiene, and runs `flutter build web --release --base-href "/"`.
2. It verifies `build/web/index.html`, `main.dart.js`, and Material font bundles exist.
3. It hashes `build/web/assets`, copies them to `build/web/assets-v/<hash>/assets`, and rewrites `ritmaAssetBase` inside `build/web/flutter_bootstrap.js`.
4. `vercel.json` serves `/assets-v/*` and `/canvaskit/*` with `Cache-Control: public, max-age=31536000, immutable`, while keeping `index.html`, `flutter_bootstrap.js`, `main.dart.js`, and `/walk/*` revalidated (`max-age=0, must-revalidate`) and routing SPA paths (`/demo`, `/auth/*`, `/workspaces`, `/ops/*`, `/member/*`) cleanly to `/index.html`.

---

## 2. Supabase Migrations & Availability Monitoring

### Applying Migrations

```bash
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

All schema changes live in [`supabase/migrations/`](../supabase/migrations/) (`20261124000100` through `20261227073723`).

### Scheduled Availability Probe

[`.github/workflows/availability.yml`](../.github/workflows/availability.yml) runs on cron (`23 1,7,13,19 * * *`) and `workflow_dispatch`:

- Uses repository secrets `RITMA_API_URL` and `RITMA_PUBLIC_API_KEY` (public anon/publishable key only).
- Probes `GET /auth/v1/health` (verifying non-empty Auth version) and `GET /rest/v1/rpc/ritma_health` (verifying `true`).
- Never authenticates as a user, never reads tenant tables, and uses `permissions: {}`.

---

## 3. Continuous Integration

[`.github/workflows/ci.yml`](../.github/workflows/ci.yml) runs two jobs on every push and pull request targeting `main`:

1. **`analyze-and-test`:** `flutter pub get`, `dart format --output=none --set-exit-if-changed lib test`, `flutter analyze --no-fatal-infos`, and `flutter test`.
2. **`tour-tests`:** `npm ci` and `npm run tour:test` on Node.js 22.

---

## 4. Android Release APK Build & Signing

### Version Synchronization

`android/app/build.gradle.kts` reads `versionName` and `versionCode` directly from `pubspec.yaml` (`version: <major>.<minor>.<patch>+<buildNumber>`).

### Building an APK

```bash
flutter build apk --release --dart-define-from-file=env/dev.json
```

Output path: `build/app/outputs/flutter-apk/app-release.apk`.

### Signing Configuration Notes

- The repository's current [`android/app/build.gradle.kts`](../android/app/build.gradle.kts) builds release-mode APKs with `signingConfigs.getByName("debug")`.
- Showcase release APKs published under GitHub Releases (`v1.0.0`, `v1.1.0`) are **release-mode preview APKs signed with the repository maintainer's Android debug certificate** so subsequent showcase versions support in-place installation upgrades on test devices. They are **not** Play Store production-signed builds.
- Before publishing to Google Play or distributing commercially, configure an external upload keystore referenced through git-ignored `android/key.properties` and pass `--dart-define=APP_ENV=prod`.
- Generate a SHA-256 checksum alongside every published APK:

```bash
sha256sum Ritma-v1.1.0.apk > Ritma-v1.1.0.apk.sha256
```
