# CampusOS Repository Instructions

## Build and validation

- Package manager: pnpm 12 (`pnpm` is declared in `packageManager`).
- Install: `pnpm install` (postinstall regenerates Varlock environment modules).
- Start all apps: `pnpm run dev`
- Start one app:
  - Web: `pnpm run dev:web`
  - API server: `pnpm run dev:server`
  - Expo native app: `pnpm run dev:native`
- Web: `http://localhost:3001`; API: `http://localhost:3000`; MongoDB is required by the server.
- Build the workspace: `pnpm run build`
- Full workspace check: `pnpm run check` (Vite+ checks plus recursive type checks)
- Lint: `pnpm run lint`
- Format: `pnpm run format`
- Check staged files: `pnpm run staged`
- Type-check all workspaces: `pnpm run check-types`
- Type-check one package/app: `pnpm --filter <name> check-types`
  - Example: `pnpm --filter web check-types`
- Build one package/app: `pnpm --filter <name> build`
  - Example: `pnpm --filter web build`
- Run the Node.js test suite with `pnpm run test`; current tests cover only the syllabus scraper, not app or auth flows.
- Generated Varlock modules come from `.env.schema`. Run `pnpm run env:generate` after changing an environment schema. Commit the schema, not generated modules or secret `.env` files.

## Architecture

- `apps/web`: React 19, TanStack Router, TanStack Query, Tailwind 4, and Vite+. File-based routes live in `apps/web/src/routes`; route tree code is generated/consumed through `routeTree.gen.ts`. Shared UI primitives come from `@CampusOS/ui`.
- `apps/native`: Expo Router React Native app. Routes live in `apps/native/app`, reusable screens in `apps/native/pages`, and dashboard/auth components in `apps/native/components`. It uses Uniwind/Tailwind conventions and Expo SecureStore for native auth state.
- `apps/server`: Express 5 backend on port 3000. It mounts Better Auth at `/api/auth{/*path}` and the tRPC API at `/trpc`. Server-only initialization is centralized in `apps/server/src/services.ts`.
- `packages/api`: Shared tRPC contract and procedures. `appRouter` is exported from `packages/api/src/routers/index.ts`; `AppRouter` is the source of end-to-end client typing. `protectedProcedure` derives auth enforcement from the server context.
- `packages/auth`: Better Auth configuration and session types. Authentication supports email/password plus the Expo plugin and uses MongoDB adapter.
- `packages/db`: Mongoose connection and models. `createDb` connects to MongoDB and returns the native MongoDB `Db`, while Better Auth consumes that database.
- `packages/ui`: Shared shadcn/Radix-style React primitives and theme styles. Change shared styles in `packages/ui/src/styles/globals.css`; import components through `@CampusOS/ui/components/<name>`.

The web and native apps type against the same `AppRouter`; API changes in `packages/api` therefore affect both clients. The server context supplies the Better Auth session and MongoDB database to tRPC procedures.

## Repository conventions

- Use strict TypeScript and workspace package imports such as `@CampusOS/api/*`, `@CampusOS/auth`, `@CampusOS/db`, and `@CampusOS/ui/*`.
- Use `@/*` inside `apps/native` and `apps/web` for app-local imports where the app tsconfig defines it.
- Keep environment access behind Varlock-generated `ENV` modules: use `apps/server/src/env.server.ts`, `apps/web/src/env.ts`, `apps/native/src/env.ts`, or `packages/db/src/env.ts` as appropriate. Run standalone tools from the app/package that owns the schema.
- Create server services through `apps/server/src/services.ts`; do not initialize MongoDB or Better Auth separately in route/handler modules.
- Add tRPC operations under `packages/api/src/routers/`; expose public behavior through `publicProcedure` and session-required behavior through `protectedProcedure`.
- Web tRPC is configured in `apps/web/src/utils/trpc.ts` with cookie credentials. Native tRPC is configured in `apps/native/utils/trpc.ts`; it manually forwards Better Auth cookies on native platforms and uses credentials on web.
- Web routing uses TanStack Router route modules and shared router context containing `trpc` and `QueryClient`.
- Native routing uses Expo Router file conventions. Auth pages are under `apps/native/pages/auth`, while tab routes are under `apps/native/app/(tabs)`.
- Shared web/native application behavior should go in an appropriate workspace package only when both apps need it; avoid duplicating package-level domain logic.
