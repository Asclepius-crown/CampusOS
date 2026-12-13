# CampusOS Native (`apps/native`)

Expo + React Native mobile client for CampusOS inside the pnpm monorepo.

## Prerequisites & Setup

1. Install workspace dependencies from the repository root (`pnpm install`). Root `postinstall` runs `varlock codegen` across apps and packages, generating gitignored environment types in [`src/env.ts`](./src/env.ts) from [`.env.schema`](./.env.schema).
2. Configure `EXPO_PUBLIC_SERVER_URL` in `apps/native/.env` (default `http://localhost:3000`).
   - **iOS simulator:** `http://localhost:3000` reaches the host API server directly.
   - **Android emulator:** run `adb reverse tcp:3000 tcp:3000` before launching so `localhost:3000` forwards to your machine.
   - **Physical device:** set `EXPO_PUBLIC_SERVER_URL` in `apps/native/.env` and `BETTER_AUTH_URL` in `apps/server/.env` to your machine's LAN IPv4 address (for example `http://192.168.1.25:3000`).
3. If `.env.schema` changes, regenerate `src/env.ts` before typechecking:
   ```sh
   pnpm --filter native run env:generate
   ```
4. Download the offline timetable OCR assets (`pnpm --filter native run ensure:ocria` — also chained automatically by `start`, `dev`, `android`, `ios`, `prebuild`, `web`, and `eas-build-post-install` in [`package.json`](./package.json)):
   - Fetches `OCRia-nano-1` weights and metadata from Hugging Face into `assets/ocria/` (~6.95 MB across 7 files, re-naming `.json` and `LICENSE` files to `.asset` so [`metro.config.js`](./metro.config.js) `assetExts` bundles them as raw assets instead of parsed JS).
   - Fetches and SHA-256-verifies `@llamaindex/liteparse-wasm@2.23.3` (`liteparse_wasm.js` + `liteparse_wasm_bg.wasm`, ~23.2 MB) into `assets/ocria/`.
5. **Native build required for timetable OCR:** [`plugins/with-ocria-offline.js`](./plugins/with-ocria-offline.js) bundles `assets/ocria/` into Android (`syncOcriaAssets`) and iOS Xcode `Resources`, adds Android `network_security_config.xml` for `127.0.0.1` / `localhost`, and links [`modules/ocria-local-server`](./modules/ocria-local-server). Standard Expo Go lacks the `OcriaLocalServer` native module; build with `pnpm --filter native run android` or `ios` (or `prebuild` first).

## Build & Runtime Workarounds

- **Varlock (`src/env.ts`):** Metro wraps [`metro.config.js`](./metro.config.js) with `withVarlockMetroConfig` and [`babel.config.js`](./babel.config.js) loads `@varlock/expo-integration/babel-plugin`. Run `pnpm run env:generate` on a fresh checkout before `check-types`.
- **Hermes transform ([`babel-plugins/hermes-async-arrow-rest-params.js`](./babel-plugins/hermes-async-arrow-rest-params.js)):** Rewrites `async (...[args]) => {}` arrow expressions so Hermes `260318099.0.4` (React Native 0.88) compiles dependency bundles cleanly; retained until Hermes fixes the upstream syntax bug (`expo/expo#51842`).

## Architecture & Data Boundaries

- **Routing & Auth ([`app/_layout.tsx`](./app/_layout.tsx), [`lib/auth-client.ts`](./lib/auth-client.ts)):** Uses Expo Router (`typedRoutes: true`, `reactCompiler: true`) with `<Stack.Protected>` guards (`login` and `register` for guests; `(tabs)` and detail screens for signed-in sessions). Authentication uses Better Auth (`@better-auth/expo`, `expo-secure-store`, scheme `CampusOS`), with client-side email/roll-number helpers in [`utils/auth-validation.ts`](./utils/auth-validation.ts). Password reset is not active yet (tracked in `plans/003-password-reset.md` pending an outbound email provider).
- **Backend tRPC API ([`utils/trpc.ts`](./utils/trpc.ts)):** Connects to `AppRouter` from `@CampusOS/api/routers/index` via `httpBatchLink` using cookie forwarding from `authClient.getCookie()`. Currently backs custom classroom subjects and active semester preference (`trpc.classroom.*`).
- **Bundled Static Datasets:** [`lib/beu-syllabus.ts`](./lib/beu-syllabus.ts) (`data/beu-syllabus.json`, ~2.47 MB) and [`lib/beu-pyq.ts`](./lib/beu-pyq.ts) (`data/beu-pyq.json`, ~7.37 MB) provide offline BEU curriculum and 2012–2026 previous-year question papers (`pyq-viewer.tsx` renders static HTML in a JS-disabled, CSP-restricted `WebView`).
- **Client-Side External Integrations:**
  - **Notices ([`app/(tabs)/notices.tsx`](<./app/(tabs)/notices.tsx>), [`utils/notices-scraper.ts`](./utils/notices-scraper.ts)):** Scrapes `https://www.gecbuxar.ac.in/category/notices/` via `fetchWithTimeout` + HTML regex (`parseCollegeNotices`) and `https://beu-bih.ac.in/notification` via a hidden `1x1` `WebView` (`BEU_UNIVERSITY_SCRAPE_JS`). Circular PDFs are cached to `Paths.cache` and rendered via `pdfjs-dist@4.8.69` (`cdn.jsdelivr.net`) in [`utils/notices-pdf-webview.ts`](./utils/notices-pdf-webview.ts).
  - **BEU Results ([`app/result.tsx`](./app/result.tsx), [`lib/beu-result.ts`](./lib/beu-result.ts), [`utils/beu-result-validation.ts`](./utils/beu-result-validation.ts)):** Queries `https://beu-bih.ac.in/backend/v1/result/*` with Zod-validated responses and 15s timeouts, embeds Cloudflare Turnstile inside a host-constrained `WebView`, previews HTML scorecards in a JS-disabled `WebView`, and exports A4 PDFs via [`utils/result-pdf.ts`](./utils/result-pdf.ts).
- **Device-Local Persistence:** Timetables (`timetable.json`), self-attendance (`self-attendance.json`), notices cache/bookmarks (`notices-cache.json`, `notices-saved.json`), saved BEU registrations (`beu-last-reg-no.txt`, `beu-saved-registrations.json`), and per-user classroom cache (`classroom-cache-<userId>.json`).

## WebView Bridge Contracts

All native ↔ `WebView` `postMessage` payloads are JSON-parsed and validated with `zod` before use:

1. **Offline Timetable OCR ([`contexts/ocria-context.tsx`](./contexts/ocria-context.tsx) ↔ [`utils/ocria-webview.ts`](./utils/ocria-webview.ts)):** `OcriaLocalServer` serves [`OCRIA_WEBVIEW_HTML`](./utils/ocria-webview.ts), `liteparse_wasm.*`, ONNX models, and registered picked files over `http://127.0.0.1:*`. Native calls `window.parseTimetableUrl(requestId, fileUrl)` and receives `{ type: "status" | "ready" | "result" | "error", ... }`.
2. **University Notices & PDF Viewer ([`app/(tabs)/notices.tsx`](<./app/(tabs)/notices.tsx>) ↔ [`utils/notices-scraper.ts`](./utils/notices-scraper.ts), [`utils/notices-pdf-webview.ts`](./utils/notices-pdf-webview.ts)):**
   - Hidden BEU `WebView` runs `BEU_UNIVERSITY_SCRAPE_JS` and posts `{ type: "notices", rows }` or `{ type: "error", message }`; URLs are validated to `http:`/`https:` (`normalizeSafeHttpUrl`), and empty scrapes preserve existing cached notices.
   - Modal PDF viewer calls `window.renderPdfBase64(base64)` after `{ type: "ready" }` and receives `{ type: "loaded" | "error" }`.
3. **BEU Turnstile (`app/result.tsx` ↔ `buildTurnstileHtml` in [`utils/beu-result-validation.ts`](./utils/beu-result-validation.ts)):** Receives `{ type: "ready" | "token" | "expired" | "error", ... }` and calls `window.resetTurnstile()` on retry.

## Domain Glossary

- **BEU:** Bihar Engineering University, Patna (`beu-bih.ac.in`).
- **PYQ:** Previous Year Questions (`previous-year-questions.tsx`, `pyq-viewer.tsx`).
- **ESE / IA:** End Semester Exam / Internal Assessment marks columns on BEU scorecards.
- **College Roll No. vs. BEU Registration No.:** Auth/profile forms accept college roll numbers matching `/^\d{2}[A-Z]+\d+$/` (for example `23CS10`, encoding admission year + branch code + serial), used to infer branch/default semester in `lib/beu-syllabus.ts`. Live BEU result lookup uses the 11-digit university registration number (`redg_no`).
- **`class` vs. `classroom` ("Subject") vs. `attendance` vs. `self-attendance`:**
  - `/(tabs)/class`: Local OCR-parsed weekly class schedule (`timetable.json`).
  - `/(tabs)/classroom` (tab label `"Subject"`): Merges backend custom `ClassroomSubject` items with the BEU syllabus catalog.
  - `/attendance`: Placeholder read-only screen for future faculty-recorded attendance.
  - `/self-attendance` (`SelfAttendanceView`): Local daily attendance tracker against today's parsed timetable (`self-attendance.json`), also mounted as a Home-tab left-edge swipe drawer in [`app/(tabs)/_layout.tsx`](<./app/(tabs)/_layout.tsx>).

## Verification

```sh
# Pure TypeScript unit tests (timetable, auth validation, URL/HTML sanitization, scraping/BEU schemas)
pnpm run test

# Native TypeScript check (requires src/env.ts from `pnpm run env:generate`)
pnpm --filter native run check-types

# Workspace lint & formatting
pnpm exec vp lint
pnpm exec vp fmt --check apps/native
```
