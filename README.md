# TaskFlow Frontend

<p align="center">
  <a href="https://github.com/MuhammadYaseenAkhtar/taskflow-frontend/actions">
    <img src="https://img.shields.io/badge/CI-passing-brightgreen?style=flat-square" alt="CI">
  </a>
  <a href="https://github.com/MuhammadYaseenAkhtar/taskflow-frontend">
    <img src="https://img.shields.io/badge/tests-381%20passing-brightgreen?style=flat-square" alt="Tests">
  </a>
  <a href="https://www.typescriptlang.org/">
    <img src="https://img.shields.io/badge/TypeScript-6-3178C6?style=flat-square&logo=typescript" alt="TypeScript">
  </a>
  <a href="https://react.dev/">
    <img src="https://img.shields.io/badge/React-19-58C4DC?style=flat-square&logo=react" alt="React">
  </a>
  <a href="https://vite.dev/">
    <img src="https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite" alt="Vite">
  </a>
  <a href="https://opensource.org/licenses/ISC">
    <img src="https://img.shields.io/badge/license-ISC-blue?style=flat-square" alt="License">
  </a>
</p>

> **🔗 Live Demo:** [taskflow-yaseen.vercel.app](https://taskflow-yaseen.vercel.app) — log in with `yaseen@taskflow.dev` / `password123`

Frontend half of [TaskFlow](https://github.com/MuhammadYaseenAkhtar/taskflow-backend) — a full-stack project management application built with React 19, TypeScript 6, Node.js, and PostgreSQL. The SPA handles auth, workspaces, projects, tasks, team members, and invites through a shared Express + Prisma API, with 381 frontend tests, 923 backend integration tests, and 13 Playwright E2E tests.

**Full stack:** React 19 SPA + Express 5 API + Prisma ORM + PostgreSQL — all TypeScript 6, all tested end-to-end.

### 🌐 Deployments

| Service | URL |
|---|---|
| Frontend (Vercel) | [taskflow-yaseen.vercel.app](https://taskflow-yaseen.vercel.app) |
| Backend API (Render) | [taskflow-api-3574.onrender.com](https://taskflow-api-3574.onrender.com) |
| Database | Neon PostgreSQL (Singapore) |

---

- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Features](#features)
- [Project Structure](#project-structure)
- [Design Decisions](#design-decisions)
- [Getting Started](#getting-started)
- [Testing](#testing)
- [License](#license)

---

## Tech Stack

| Layer | Choice |
|-------|--------|
| UI Library | React 19 |
| Language | TypeScript 6 (strict mode) |
| Build Tool | Vite 8 |
| Styling | Tailwind CSS 4 + shadcn/ui |
| State (server) | TanStack React Query 5 |
| State (client) | Zustand 5 |
| Routing | React Router 7 |
| Forms | React Hook Form + Zod |
| HTTP Client | Axios |
| Icons | lucide-react |
| Toasts | sonner |
| Testing | Vitest + Testing Library + Playwright |

**Why these choices:** React Query handles server-state caching, deduplication, and background refetching out of the box — which means the local Zustand store only needs to hold UI state like the active workspace ID. Separating the two avoids the common trap of trying to mirror server state in a client store. Tailwind CSS 4 with shadcn/ui gives us a consistent design system without writing custom CSS for every component — the tradeoff is longer JSX class strings and occasionally fighting specificity, but for a CRUD-heavy SPA the velocity gain is worth it. React Router 7's nested layouts and loader patterns keep routing close to the data each route needs.

---

## Architecture

### Full-Stack Deployment

```
 ┌──────────────────────┐      ┌──────────────────────┐      ┌──────────────────────┐
 │                      │      │                      │      │                      │
 │   Browser (SPA)      │─────▶│   Vercel Edge         │─────▶│   Render (API)       │
 │                      │      │   (rewrite proxy)     │      │                      │
 │   taskflow-yaseen    │      │   /api/* → Render     │      │   taskflow-api-3574   │
 │   .vercel.app        │      │                      │      │   .onrender.com      │
 │                      │      │                      │      │                      │
 └──────────────────────┘      └──────────────────────┘      └──────────┬───────────┘
                                                                        │
                                                                        │ Prisma
                                                                        ▼
                                                                ┌──────────────────┐
                                                                │                  │
                                                                │   Neon           │
                                                                │   PostgreSQL 17  │
                                                                │   (Singapore)    │
                                                                │                  │
                                                                └──────────────────┘
```

The SPA sends all API requests to its own domain (`/api/v1/...`). Vercel's edge rewrite proxies these to the Render backend, making requests same-origin so cookies work in all browsing modes.

### Frontend Architecture

```
 ┌──────────────┐     ┌─────────────────────┐     ┌──────────────┐
 │   App.tsx     │────▶│    AppRouter.tsx     │────▶│   Pages      │
 │  (ErrorBound. │     │  (createBrowserRouter)│     │  (routes)    │
 │   Toaster)    │     │                      │     │              │
 └──────────────┘     └─────────────────────┘     └──────┬───────┘
                                                          │
                                     ┌────────────────────┼────────────────────┐
                                     │                    │                    │
                              ┌──────▼──────┐     ┌──────▼──────┐     ┌──────▼──────┐
                              │  Auth Pages  │     │    App Pages │     │   Landing    │
                              │  (GuestRoute)│     │(ProtectedRoute)│   │   Page      │
                              └──────────────┘     └──────┬───────┘     └──────────────┘
                                                          │
                          ┌────────────────────────────────┼──────────────────────────────┐
                          │                │               │              │               │
                   ┌──────▼──────┐  ┌──────▼──────┐  ┌──────▼──────┐  ┌──────▼──────┐  ┌──▼───┐
                   │  Dashboard   │  │  Workspace   │  │   Settings   │  │   Projects  │  │ ...  │
                   │              │  │   Detail     │  │             │  │   Detail    │  │      │
                   └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘  └──────┘
```

Each page composes feature components from `src/features/<name>/`. A feature module contains:

```
src/features/<name>/
├── api/          # Axios API calls + React Query hooks
├── components/   # UI components
├── schemas/      # Zod validation schemas
└── hooks/        # Custom React hooks
```

Components never import from other feature directories directly — shared logic lives in `src/lib/` (Axios client, API error class, utility functions, query client config) or `src/components/ui/` (shadcn/ui primitives).

### Data Flow

```
User Action → Component → React Query Mutation → Axios API Call
                                                     │
                                              ┌──────▼──────┐
                                              │  Backend API  │
                                              │  (Express +   │
                                              │   Prisma)     │
                                              └──────┬───────┘
                                                     │
User sees update ← Component re-renders ← React Query cache invalidation
```

Server state (workspaces, projects, tasks, members, invites) flows through React Query. Client-only state (active workspace ID, theme preference) lives in Zustand. URL params store filter and pagination state — this means a URL like `/workspaces/1/projects/2?status=active&page=3` is shareable and survives page reload without additional state management.

---

## Features

| Feature | Description |
|---------|-------------|
| **Auth** | Register, login, logout with JWT + refresh token rotation. Protected routes redirect to auth. Guest routes redirect to dashboard. |
| **Workspaces** | Create, rename, delete workspaces. Role-based access (owner / admin / member). |
| **Projects** | Create, rename, delete projects within a workspace. Role-based visibility. |
| **Tasks** | Full CRUD with filters by status, priority, assignee, and due date. Server-side pagination with URL-synced state. Optimistic updates via React Query. |
| **Team Members** | Manage workspace and project members with role assignment. Remove members. |
| **Invites** | Send and cancel workspace invites via token-based flow. Accept invites on a public route. |
| **Dashboard** | Aggregated workspace statistics (projects, tasks, members). Skeleton loading states and error boundaries. |
| **Theme** | Dark, light, and system theme with localStorage persistence. No flicker on page load. |
| **Landing Page** | Portfolio-focused landing page with tech stack showcase, backend architecture cards, and scroll-reveal animations. |

---

## Project Structure

```
src/
├── App.tsx                          # Root: ErrorBoundary + Router + Toaster
├── main.tsx                         # Entry: StrictMode + QueryClient + ThemeProvider
├── index.css                        # Tailwind CSS 4 + shadcn/ui theme tokens
├── router/
│   ├── AppRouter.tsx                # createBrowserRouter with all routes
│   ├── ProtectedRoute.tsx           # Redirects to /auth/login if unauthenticated
│   └── GuestRoute.tsx               # Redirects to /dashboard if authenticated
├── pages/
│   ├── landing/LandingPage.tsx      # Public landing page (at /)
│   ├── auth/LoginPage.tsx           # Login form
│   ├── auth/RegisterPage.tsx        # Registration form
│   ├── dashboard/DashboardPage.tsx  # Workspace overview + stats
│   ├── workspaces/                  # Workspace detail with tabs
│   ├── projects/                    # Project detail with tasks
│   ├── settings/SettingsPage.tsx    # Profile + preferences
│   ├── invite/AcceptInvitePage.tsx  # Public invite acceptance
│   └── NotFound.tsx                 # 404
├── features/
│   ├── auth/                        # Login form, register form, auth hooks, API
│   ├── workspaces/                  # Workspace CRUD, switcher, schemas
│   ├── projects/                    # Project CRUD, schemas
│   ├── tasks/                       # Task CRUD, filters, dialogs
│   ├── members/                     # Workspace member management
│   ├── projectMembers/              # Project member management
│   ├── invites/                     # Invite send/cancel/accept
│   ├── dashboard/                   # Stats, workspace cards
│   ├── settings/                    # Settings form, schemas
│   ├── theme/                       # Theme provider, toggle, context
│   └── landing/                     # Navbar, scroll-reveal hook
├── components/ui/                   # shadcn/ui primitives (Button, Card, etc.)
├── lib/
│   ├── axios.ts                     # Axios instance with 401 interceptor
│   ├── api-error.ts                 # Typed API error class
│   ├── env.ts                       # Environment variable validation
│   ├── query-client.ts              # React Query client config
│   └── utils.ts                     # cn() helper for Tailwind class merging
└── store/
    └── workspace.ts                 # Zustand store for active workspace ID
```

---

## Design Decisions

### React Query for server state, Zustand for client state

Server state (workspaces, projects, tasks) has inherent async concerns — loading, error, staleness, retries, cache invalidation after mutations. React Query handles all of this declaratively. The Zustand store is kept intentionally small: it holds the active workspace ID and nothing else. This means there's no risk of Zustand holding stale server data, and URL params handle filter/pagination state that needs to be shareable.

### Feature colocation over flat structure

Every feature has its own directory with API calls, Zod schemas, components, and hooks. This means when you're working on the tasks feature, you stay inside `features/tasks/`. The tradeoff is that shared primitives (modals, form inputs) live in `components/ui/`, and shared logic (API client, error handling) lives in `lib/`. We extract only when a pattern appears in multiple features.

### shadcn/ui as a starting point, not a framework

shadcn/ui provides accessible, unstyled components that we own and modify. Unlike a component library that ships pre-styled components, shadcn/ui copies source code into the project — so we can override any style or behavior without fighting the library. The downside is the occasional upgrade effort, but for a project of this size it's a net win.

### URL-synced filters over component state

Task filters and pagination are stored in URL search params, not React state or Zustand. This means filtering by "status=active" produces a shareable URL, works with browser back/forward, and survives page refreshes. The downside is slightly more URL-parsing boilerplate, but the UX improvement is worth it for a task-heavy view.

---

## Getting Started

### Prerequisites

- Node.js >= 24
- npm
- Backend server running at `http://localhost:3000` (see [taskflow-backend](https://github.com/MuhammadYaseenAkhtar/taskflow-backend))

### Setup

```bash
git clone https://github.com/MuhammadYaseenAkhtar/taskflow-frontend.git
cd taskflow-frontend
npm install
```

Copy the example env file:

```bash
cp .env.example .env
```

| Variable | Required | Default | Notes |
|----------|----------|---------|-------|
| `VITE_API_URL` | ✅ | `http://localhost:3000/api/v1` | Backend server URL |

### Development

```bash
npm run dev
```

App starts at `http://localhost:5173` with hot reload.

### All Scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Development server |
| `npm run build` | TypeScript check + production build |
| `npm test` | Run 381+ tests |
| `npm run test:watch` | Watch mode |
| `npm run test:ui` | Vitest UI dashboard |
| `npm run test:e2e` | Run Playwright E2E suite against live deployment |
| `npm run test:e2e:headed` | Run E2E in headed mode (watch browser) |
| `npm run test:e2e:ui` | Playwright UI dashboard |
| `npm run lint` | ESLint check |
| `npm run preview` | Preview production build |

---

## Testing

381 unit/component tests across 32 test files covering the API layer, React components, custom hooks, and Zod validation schemas (Vitest), plus 13 Playwright E2E tests covering the core user flows — auth, workspace/project/task creation, Kanban drag-and-drop, invites, settings, and theme persistence.

The unit suite runs in CI on every push; the E2E suite runs in a dedicated CI job against the live deployment (Vercel frontend + Render API), so it validates the real production stack end to end.

---

## License

ISC — see [LICENSE](LICENSE) for details.

---

<p align="center">
  Built by <a href="https://github.com/MuhammadYaseenAkhtar"><strong>Muhammad Yaseen Akhtar</strong></a>
  <br />
  <a href="https://github.com/MuhammadYaseenAkhtar">GitHub</a>
</p>
