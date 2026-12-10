# Plan 003: Implement password reset through Better Auth

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in "STOP conditions" occurs, stop and report rather
> than improvising. When done, update the status row in `plans/README.md`.
>
> **Drift check (run first)**:
> `git diff --stat f7e7085..HEAD -- packages/auth/src/index.ts apps/server apps/native/pages/auth apps/native/app`
> If an in-scope file changed, compare the excerpts below with the live code.

## Status

- **Priority**: P1
- **Effort**: M
- **Risk**: MED — reset links and email delivery are account-security boundaries.
- **Depends on**: `plans/001-standardize-test-command.md`
- **Category**: bug
- **Planned at**: commit `f7e7085`, 2026-12-10

## Why this matters

The visible password-reset screens currently simulate progress locally and
show success without contacting the server. Users cannot recover an account,
and the success message is false. Use Better Auth's token-based reset flow
instead of implementing a custom OTP protocol. No outbound email provider is
configured in the repository, so the provider must be selected by the
maintainer before the end-to-end feature can be completed.

## Current state

- `ForgotPassword.jsx:16-30` validates an email, waits 650 ms, then navigates
  to `/verify-otp`; it does not call `authClient`.
- `VerifyOTP.jsx:42-50` checks only that six boxes are nonempty, waits, and
  navigates to `/reset-password`. It does not validate or send a code.
- `ResetPassword.jsx:20-35,44-46` validates local fields, waits 700 ms, then
  displays “Password Reset Successful”; it does not update the account.
- `packages/auth/src/index.ts:30` enables email/password auth but has no
  `sendResetPassword` handler. Note line 7 imports `"./roll-number"` without
  a `.ts` extension, so any `node --test` unit test importing `packages/auth/src/index.ts`
  directly will need explicit `.ts` relative specifiers (assuming Plan 002 has
  enabled `allowImportingTsExtensions` in `packages/config/tsconfig.base.json`).
- `apps/server/.env.schema` currently defines `NODE_ENV`, Better Auth URL and
  secret, CORS origin, and database URL; it has no email-provider settings.
  Do not read or copy values from ignored `.env` files.
- Better Auth's documented flow is `emailAndPassword.sendResetPassword`,
  client `requestPasswordReset({ email, redirectTo })`, then
  `resetPassword({ newPassword, token })`. Reference:
  https://better-auth.com/docs/authentication/email-password#request-password-reset
- The Expo route wrappers are `apps/native/app/forgot-password.jsx`,
  `verify-otp.jsx`, and `reset-password.jsx`. The guest route group is already
  in `apps/native/app/_layout.tsx:42-48`.

## Commands you will need

| Purpose                | Command                                                 | Expected on success                                                                                                                                                         |
| ---------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tests                  | `pnpm run test`                                         | All tests pass                                                                                                                                                              |
| Auth types             | `pnpm exec tsc --noEmit -p packages/auth/tsconfig.json` | Exit 0                                                                                                                                                                      |
| Native types           | `pnpm exec tsc --noEmit -p apps/native/tsconfig.json`   | Exit 0                                                                                                                                                                      |
| Environment generation | `pnpm run env:generate`                                 | Generated Varlock modules reflect schema changes; do not commit generated output                                                                                            |
| Touched-file checks    | `pnpm run check-types && pnpm exec vp lint`             | Exit 0 for types and 0 lint errors; also run `pnpm exec vp fmt --check <modified-files>` (`pnpm run check` currently fails on pre-existing unformatted files outside scope) |

## Scope

**In scope**:

- `packages/auth/src/index.ts` (plus `packages/auth/src/roll-number.ts` specifier to `./roll-number.ts` if tested directly via `node --test`)
- `apps/server/.env.schema`
- `apps/server/src/services.ts` and one focused email-sending module if required
- `apps/native/pages/auth/ForgotPassword.jsx`
- `apps/native/pages/auth/VerifyOTP.jsx` (remove if the token-link flow makes it unused)
- `apps/native/pages/auth/ResetPassword.jsx`
- `apps/native/app/forgot-password.jsx`
- `apps/native/app/verify-otp.jsx` (remove if unused)
- `apps/native/app/reset-password.jsx`
- `apps/native/app/_layout.tsx`
- Focused tests for the changed auth behavior

**Out of scope**:

- Sign-up email verification or OTP-based account registration.
- The existing signed-in password-change flow in the profile screen.
- New password policy rules beyond Better Auth's validation unless a concrete
  mismatch is found.
- Logging reset tokens, email contents, or provider credentials.

## Git workflow

- Branch: `advisor/003-password-reset`.
- Match the repository's conventional commit style if asked to commit; do not
  push or open a PR unless instructed.

## Steps

### Step 1: Confirm an approved outbound email provider

Before adding configuration or a dependency, identify the provider and
delivery credentials intended for development and production. Keep delivery
behind a small sender function at the app boundary; follow the existing
`createAuth(env, db)` / `apps/server/src/services.ts` initialization pattern.
Add only the provider settings actually needed to `apps/server/.env.schema`.
Never put credentials in the schema or source.

**Verify**: inspect the schema and Varlock-generated `ENV` types → only
provider configuration names/types are present; no secret values are added.

**STOP** if no provider or delivery endpoint is approved. Report the exact
decision needed rather than choosing a provider, using a fake sender, or
logging reset links.

### Step 2: Configure Better Auth's reset callback

Implement `emailAndPassword.sendResetPassword` using Better Auth's generated
URL/token and the approved sender. Do not create a custom OTP database or
token format. Enable `revokeSessionsOnPasswordReset` so resetting a password
invalidates existing sessions. Follow Better Auth's current guidance for
dispatching email without creating an account-enumeration timing difference.

**Verify**: `pnpm exec tsc --noEmit -p packages/auth/tsconfig.json` → exit 0.

### Step 3: Replace the fake screens with the token-link flow

Have the forgot screen call `authClient.requestPasswordReset` with the entered
email and an Expo-compatible `redirectTo`. Show a generic confirmation that
does not reveal whether the address is registered. Remove the OTP screen and
route if no longer used. Read the token from the reset route's search params,
require a nonempty token, call `authClient.resetPassword`, and show success
only after the server confirms the update. Keep the reset route reachable
without an authenticated session but unusable without a valid Better Auth
token.

**Verify**: `pnpm exec tsc --noEmit -p apps/native/tsconfig.json` → exit 0.

### Step 4: Add reset-flow regression checks and verify with a disposable account

Test invalid/missing tokens and server errors do not display success. Use a
provider test inbox or an injected test sender; do not send test messages to
real users. In a disposable account, request a reset, follow the delivered
link, confirm the new password works and the old one fails.

**Verify**: `pnpm run test` → all tests pass; manual disposable-account check
completes without exposing the token in logs. Then run `pnpm run check-types`,
`pnpm exec vp lint`, and `pnpm exec vp fmt --check` on modified files → pass.

## Test plan

- Add focused tests for valid-token success, missing/invalid-token rejection,
  and failed delivery/reset error handling.
- Verify both existing and unknown email addresses receive the same
  user-facing request confirmation.
- Run the end-to-end flow only with a disposable database account and a
  provider test inbox.

## Done criteria

- [ ] The email request uses Better Auth `requestPasswordReset`.
- [ ] The server sends the generated reset link through the approved provider.
- [ ] The reset page requires the Better Auth token and calls `resetPassword`.
- [ ] No screen reports success after a timer or accepts an arbitrary OTP.
- [ ] Reset revokes other active sessions.
- [ ] Type checks, `pnpm run test`, `vp lint` (0 errors), and `vp fmt --check` on modified files pass.
- [ ] No credentials or reset tokens are logged or committed.
- [ ] No files outside the Scope list are modified.
- [ ] `plans/README.md` status row updated.

## STOP conditions

- No outbound email provider is approved/configured.
- The provider requires a new package or security-sensitive email behavior
  that is not documented by its official API; stop for maintainer review.
- The Expo deep-link callback cannot be constructed from the existing scheme
  configuration without changing unrelated authentication routes.
- The generated token is not validated by Better Auth on reset; do not replace
  it with a locally accepted value.

## Maintenance notes

- Keep reset delivery in the server/auth boundary; do not duplicate password
  mutation logic in React Native.
- Recheck Better Auth's reset API when upgrading `better-auth`.
- Keep provider secrets in ignored environment files or the deployment secret
  store; commit only `.env.schema`.
