# CampusOS

**A connected campus experience for students and faculty.**

CampusOS brings academic resources and campus workflows into one TypeScript workspace: a web app, an Expo mobile app, and a shared API. The project includes university syllabus and previous-question-paper resources alongside student and faculty portal experiences.

> CampusOS is under active development. Some portal screens and workflows currently use sample or local-only data and are not yet backed by a live service.

## Contents

- [What’s inside](#whats-inside)
- [Technology](#technology)
- [Getting started](#getting-started)
- [Environment configuration](#environment-configuration)
- [Run the apps](#run-the-apps)
- [Workspace commands](#workspace-commands)
- [Academic data tools](#academic-data-tools)
- [Project layout](#project-layout)
- [How the workspace fits together](#how-the-workspace-fits-together)

## What’s inside

| Area | What it provides |
| --- | --- |
| **Web** | React app with file-based, type-safe routing and shared UI components |
| **Mobile** | Expo app with student and faculty portal screens |
| **Academic resources** | Bundled BEU syllabus and previous-question-paper data, plus tools to refresh and prepare that data |
| **API** | Express server exposing authentication and a shared, end-to-end typed tRPC API |
| **Shared packages** | API contracts, authentication, database setup, and reusable UI |

The native app includes academic resource browsing and student/faculty workflows such as schedules, attendance, notices, notes, and assignments. Availability and persistence vary by screen while the product is being developed.

## Technology

- **Workspace:** pnpm 12 and Vite+
- **Web:** React 19, Vite, TanStack Router, TanStack Query, Tailwind CSS 4
- **Mobile:** React Native, Expo, Expo Router, Uniwind
- **API:** Node.js, Express 5, tRPC
- **Authentication:** Better Auth
- **Database:** MongoDB with Mongoose
- **Validation:** TypeScript and Zod

## Getting started

### Prerequisites

- Node.js
- pnpm 12 (the repository pins pnpm `12.26.0`)
- MongoDB for the API and authentication-backed flows
- Android Studio or Xcode only if building/running the native app on an emulator or device

### Install

```bash
pnpm install
```

Installation runs Varlock code generation for the workspace environment modules. Configure the required local environment values before starting the API or apps.

### Start the workspace

```bash
pnpm run dev
```

The development web app is available at [http://localhost:3001](http://localhost:3001), and the API listens at [http://localhost:3000](http://localhost:3000). MongoDB must be available for server features that use the database.

To run only one app, see [Run the apps](#run-the-apps).

## Environment configuration

Each app or package defines its environment contract in its own `.env.schema`:

- `apps/web/.env.schema`
- `apps/server/.env.schema`
- `apps/native/.env.schema`
- `packages/db/.env.schema`

Set local values using the environment files expected by the owning app, or configure them in your deployment environment. Keep credentials and private `.env` files out of version control. Application code should access validated values through its generated Varlock `ENV` module rather than reading environment variables directly.

After changing an environment schema, regenerate the modules:

```bash
pnpm run env:generate
```

### Connecting a native device to the API

The native app uses `EXPO_PUBLIC_SERVER_URL` from `apps/native/.env` to locate the API.

- **iOS simulator:** `http://localhost:3000` is generally reachable from the simulator.
- **Android emulator:** forward the API port with `adb reverse tcp:3000 tcp:3000`, then use `http://localhost:3000`.
- **Physical device:** use your development computer’s LAN IPv4 address, such as `http://192.168.1.25:3000`. Keep the device and computer on the same network, and set the server’s `BETTER_AUTH_URL` to the same reachable base URL.

Make sure MongoDB and the API are running, allow port `3000` through your firewall if prompted, and restart Expo after changing environment values.

## Run the apps

Run these commands from the repository root:

```bash
# All workspace apps
pnpm run dev

# Individual apps
pnpm run dev:web
pnpm run dev:server
pnpm run dev:native
```

For native platform builds, use the scripts defined by the native workspace:

```bash
pnpm --filter native android
pnpm --filter native ios
```

The iOS command requires macOS and Xcode. The Android command requires Android Studio and a configured emulator or device.

## Workspace commands

| Command | Purpose |
| --- | --- |
| `pnpm run build` | Build all workspaces that define a build task |
| `pnpm run check` | Run tests, Vite+ checks, and recursive TypeScript checks |
| `pnpm run check-types` | Type-check workspaces |
| `pnpm run lint` | Run Vite+ lint checks |
| `pnpm run format` | Format files with Vite+ |
| `pnpm run staged` | Check staged files |
| `pnpm run test` | Run the Node.js test suite |
| `pnpm --filter native check-types` | Type-check the native app |
| `pnpm --filter web build` | Build the web app |

The current automated test suite is focused on the BEU syllabus scraper; app and authentication flows may not have automated coverage yet.

## Academic data tools

The repository includes scripts to scrape academic resources and prepare data for the native app:

```bash
# BEU syllabus
pnpm run scrape:syllabus
pnpm run build:syllabus-data

# Previous question papers
pnpm run scrape:pyq
pnpm run build:pyq-data
```

Syllabus content is stored under `BEU_Syllabus/`, and previous question papers are stored under `BEU_PYQ/`. Review generated or refreshed data before committing it.

## Project layout

```text
CampusOS/
├── apps/
│   ├── web/                 # React web application
│   ├── native/              # Expo / React Native application
│   └── server/              # Express API server
├── packages/
│   ├── api/                 # Shared tRPC router and procedures
│   ├── auth/                # Better Auth configuration and types
│   ├── db/                  # MongoDB connection and models
│   └── ui/                  # Shared web UI primitives and styles
├── BEU_Syllabus/            # Syllabus source and generated content
├── BEU_PYQ/                 # Previous question paper resources
├── scripts/                 # Scraping and native data generation
└── docs/                    # Project specifications and implementation docs
```

## How the workspace fits together

```text
Web app ─────┐
             ├── shared tRPC contract ── Express API ── MongoDB
Native app ──┘                         └── Better Auth
```

Both clients use the shared `AppRouter` type from `packages/api`, keeping requests and responses typed across the workspace. The server initializes shared services centrally, and Better Auth is mounted at `/api/auth`; tRPC is available at `/trpc`.

Shared web components live in `packages/ui`. To add shadcn primitives to that package, run the CLI from the repository root:

```bash
npx shadcn@latest add accordion dialog popover sheet table -c packages/ui
```

Import shared components from the package entry points:

```tsx
import { Button } from "@CampusOS/ui/components/button";
```
