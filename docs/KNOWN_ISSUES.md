# RITMA — Known Environment & Tooling Notes

**Last Updated:** 2026-12-11

---

## Environment & Build Notes

1. **Per-Developer `env/dev.json` Remains Git-Ignored**
   - **Behavior:** Runtime credentials (`SUPABASE_URL` + Publishable Key `sb_publishable_...`) live strictly in local git-ignored `env/dev.json` (generated from `env/dev.example.json`) and are never committed to Git.
   - **Setup:** Fresh clones should populate `env/dev.json` before running `--dart-define-from-file=env/dev.json` against a linked Supabase project or local Docker stack (`http://127.0.0.1:54321`), or preview offline with `--dart-define=ENABLE_DEMO_MODE=true`.

2. **iOS Release Packaging Requires macOS / Xcode**
   - **Behavior:** Web (`flutter build web --release`) and Android (`flutter build apk --release`) build on Windows/Linux/macOS, whereas `.ipa` archive compilation and code signing require macOS with Xcode (`PRODUCT_BUNDLE_IDENTIFIER = com.ritma.ritma`, `IPHONEOS_DEPLOYMENT_TARGET = 15.0`).

---

## Resolved Items

- **Automatic Notification Outbox Population (`Migration 20261124000700`):** Added `SECURITY DEFINER` triggers `private.notify_on_subscription_created()` and `private.notify_on_booking_change()` so subscription activation, class booking confirmation, waitlist joins, and waitlist promotions populate `public.user_notifications` automatically.

---

## Local Supabase CLI & Host Tooling Tips

- **Supabase CLI `--remote` Target Flag:** When a local Supabase Docker stack is running, `npx supabase migration list` and `npx supabase db push --dry-run` target the local stack by default; pass `--remote` explicitly when inspecting a linked remote environment.
- **Optional Local Docker Containers (`imgproxy`, `pooler`):** Stopping optional `imgproxy` / `pooler` containers locally does not impact GoTrue Auth, PostgREST, PostgreSQL (`54322`), Mailpit (`54324`), or Studio (`54323`).
