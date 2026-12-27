# RITMA — Presenter & Tester Demo Guide

**Last Updated:** 2026-12-27  
**Live Hosted Web App & 3D Tour:** https://ritma-pi.vercel.app (Vercel HTTPS, root base path `/`, HTML5 path routing)  
**Direct No-Login Demo:** https://ritma-pi.vercel.app/demo (in-memory local sandbox, no Supabase initialization)  
**Hosted Cloud Sign-In:** https://ritma-pi.vercel.app/auth/sign-in

---

## 1. Two Hosted Demonstration Modes

### A. Instant In-Memory Sample Demo (`/demo`)
For an immediate walkthrough without signing in or depending on cloud availability, open [ritma-pi.vercel.app/demo](https://ritma-pi.vercel.app/demo) or select **Try local demo without signing in** on `/auth/sign-in`.

- Runs `DemoSandboxEngine` inside the browser tab and skips Supabase initialization completely (`AppEnv.forWebEntry`).
- Offers **Club team** (multi-role Owner / Branch Manager / Member for `Ritma Flagship Club`) and **Member** entry points.
- Displays a `LOCAL DEMO / Sample data only` indicator in the header.
- All changes (assigning packages, checking in members, booking classes, rotating QR tokens) stay in memory and reset on browser refresh.
- Disabled automatically when built with `APP_ENV=prod`.

### B. Live Supabase Cloud Showcase (`/auth/sign-in`)
The hosted Supabase Cloud database is seeded additively via [`scripts/seed_cloud_demo.mjs`](../scripts/seed_cloud_demo.mjs) and monitored four times daily by [`.github/workflows/availability.yml`](../.github/workflows/availability.yml) (which probes `/auth/v1/health` and the read-only `public.ritma_health()` RPC using GitHub Actions secrets `RITMA_API_URL` and `RITMA_PUBLIC_API_KEY`, without authenticating or reading tenant records).

Seeded showcase organization (`RITMA Atelier & Athletic`):
- **Organization:** `RITMA Atelier & Athletic` (`USD`, `Asia/Jakarta`, `hybrid`)
- **Branches (`2`):** `SCBD Flagship Gym` (`SCBD`) and `Senopati Boutique Studio` (`SNPT`)
- **Studios & Floor Zones (`4`):** `Athletic Conditioning Floor`, `Cycle & Sweat Box`, `Reformer Pilates Sanctuary`, `Sunlight Yoga Loft`
- **Commercial Packages (`5`, all 4 entitlement kinds):** `Flagship Gym Unlimited`, `Boutique 10-Class Pack`, `RITMA Hybrid All-Access VIP`, `5-Session PT Pack`, `Studio Starter 5-Class Pack`
- **Members (`10`):** Named synthetic member profiles across SCBD and Senopati (`9` active + `1` frozen `Bima Santoso`) with recorded payments (`$2,055.00`)
- **Schedule, Personal Training, Equipment & Notifications:** `8` seeded classes, `2` coaches (`Coach Maya Putri` and `Coach Dimas Pratama`) with 7-day availability windows, scheduled & completed PT sessions, `6` equipment assets, `2` maintenance tickets, and DB-triggered notifications

---

## 2. Live Cloud Demo Accounts

All seven seeded demo accounts share the showcase password **`RitmaDemo2026!`**. Six primary roles appear as quick-fill chips on `SignInScreen` when `APP_ENV=dev` and are hidden automatically when compiled with `APP_ENV=prod`:

| Role / Surface | Email | Password | Profile / Scope | Sign-In Chip |
| :--- | :--- | :--- | :--- | :---: |
| **Multi-Role Owner + Member** | `demo.owner@ritma.app` | `RitmaDemo2026!` | Nadia Kusuma (`RTM-1000`, All Branches + SCBD Member) | `Owner (Multi-Role)` |
| **Branch Manager** | `demo.manager@ritma.app` | `RitmaDemo2026!` | Raka Mahendra (`Senopati Boutique Studio`) | `Branch Manager` |
| **Receptionist** | `demo.receptionist@ritma.app` | `RitmaDemo2026!` | Sinta Dewi (`SCBD Flagship Gym`) | `Receptionist` |
| **Fitness Instructor** | `demo.instructor@ritma.app` | `RitmaDemo2026!` | Sora Lestari (`Senopati Boutique Studio`) | `Instructor` |
| **Personal Trainer 1** | `demo.trainer1@ritma.app` | `RitmaDemo2026!` | Coach Maya Putri (`Senopati Boutique Studio`) | `Personal Trainer` |
| **Personal Trainer 2** | `demo.trainer2@ritma.app` | `RitmaDemo2026!` | Coach Dimas Pratama (`SCBD Flagship Gym`) | Manual login |
| **Fitness Member** | `demo.member@ritma.app` | `RitmaDemo2026!` | Alya Rahma (`RTM-1001`, `SCBD Flagship Gym`) | `Fitness Member` |

---

## 3. Recommended 5-Minute Live Demo Script

1. **Immersive Landing & 3D Walkthrough (`/`):**
   - Start at `https://ritma-pi.vercel.app`. Scroll slowly to reveal the diagonal photographic split opening onto the brass-edged 3D glass entrance doors, or tap **Play tour** to glide through reception, the sunlit strength bay, and the Pilates reformer studio.
   - Reverse scroll at any point to demonstrate deterministic GSAP/Three.js camera reversal. Tap **Sign In** (top right) or **Try local demo without signing in**.
2. **Authentication & Multi-Role Workspace Picker (`/auth/sign-in` &rarr; `/workspaces`):**
   - Select **`Owner (Multi-Role)`** &rarr; **Sign In** (or open `/demo` &rarr; **Club team** for a self-contained in-memory session).
   - On **Select Workspace**, highlight how a single user holds both **Operations Workspaces** (`Organization Owner • All Branches`) and **Member Passes** (`Fitness Member`), alongside **Create Organization** and **Redeem Invite or Claim Token**.
3. **Operations Console (`/ops/dashboard`):**
   - Inspect `7 Days` / `30 Days` KPIs, branch scope selector (`All Branches (Org-Wide)` vs individual branch), recent check-ins, upcoming class occupancy bars, and **Export Report** CSV download.
4. **Front-Desk Check-In (`/ops/checkin`):**
   - Show the active floor occupancy badge, QR validation input / camera scanner trigger, manual member lookup, `Check In`, audited `Override` (mandatory reason), and `Check Out`.
5. **Schedules, Live Roster & Personal Training (`/ops/schedule`):**
   - Review upcoming sessions, live capacity progress, waitlist state, and **New Session** publishing; switch the segmented control to **Personal Training** to inspect coaches and PT-credit-backed 1-on-1 bookings.
6. **Members, Packages & Payments (`/ops/members`):**
   - Open a member detail sheet to show separated **Facility Access**, **Class Credits**, and **PT Credits** alongside the **Credit Ledger (Append-Only)** and **Assign Package** flow.
   - Switch to **Packages** (all four entitlement types) and **Payments** (recorded payments and manual refunds).
7. **Settings, Theme Toggle & Role-Isolated Member Pass (`/ops/settings` &rarr; `/member/home`):**
   - Toggle Dark (`Obsidian`) and Light (`Warm Ivory / Porcelain`) themes from the AppBar, inspect DB-triggered notifications via the bell icon, and review **Branches, Rooms & Staff**, **Equipment & Maintenance**, **Rotate QR Key**, and **Audit Logs**.
   - Tap **Switch** &rarr; select **Fitness Member** to inspect the rotating 60-second QR Digital Access Pass, separated Class/PT wallets, Schedule booking, and Bookings view. Navigating manually to `/ops/dashboard` while in Member mode redirects back to `/member/home`.

---

## 4. Local Run & Build Commands

```bash
# Instant local demo (in-memory, no Supabase credentials required)
flutter run -d chrome --dart-define=ENABLE_DEMO_MODE=true

# Local development connected to Supabase (env/dev.json is git-ignored)
flutter run -d web-server --web-hostname 127.0.0.1 --web-port 8091 --dart-define-from-file=env/dev.json

# Release Flutter Web bundle
flutter build web --release --base-href "/" --dart-define-from-file=env/dev.json

# Release Android APK (see docs/DEPLOYMENT.md for signing details)
flutter build apk --release --dart-define-from-file=env/dev.json

# Re-seed showcase cloud organization (idempotent, additive)
node scripts/seed_cloud_demo.mjs
```

---

## 5. Mandatory Pre-Production Hardening Checklist

Before deploying RITMA for a live commercial gym environment:
1. Build production clients with `--dart-define=APP_ENV=prod` (`AppEnv.isProduction == true` hides showcase demo chips and disables `/demo`).
2. Restore `[auth.email] enable_confirmations = true` in `supabase/config.toml` and push alongside a production SMTP provider.
3. Configure a dedicated Android upload keystore (via git-ignored `android/key.properties`) instead of the debug signing config.
4. Remove or rotate showcase demo accounts (`demo.*@ritma.app`) and keep `env/*.json` git-ignored.
