import { useCallback } from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  CheckCircle2,
  LayoutList,
  Users,
  LogIn,
  Sparkles,
  Briefcase,
  BarChart3,
  ListTodo,
  UserPlus,
  Database,
  RefreshCw,
  GitBranch,
  Shield,
  ShieldCheck,
  FlaskConical,
  ExternalLink,
} from "lucide-react";
import { LandingNavbar } from "@/features/landing/components/LandingNavbar";
import { useScrollReveal } from "@/features/landing/hooks/useScrollReveal";

/* ────────────────────────────────────────────
   Reusable scroll-reveal wrapper
   ──────────────────────────────────────────── */
function Reveal({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useScrollReveal<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out ${className}`}
    >
      {children}
    </div>
  );
}

/* ────────────────────────────────────────────
   Feature/Architecture card
   ──────────────────────────────────────────── */
function InfoCard({
  icon: Icon,
  title,
  description,
  highlights,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  highlights?: string[];
}) {
  const ref = useScrollReveal<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className="group relative overflow-hidden rounded-2xl border bg-card/50 p-5 shadow-xs backdrop-blur-xs transition-all duration-300 hover:shadow-lg hover:-translate-y-1 sm:p-8"
    >
      <div className="pointer-events-none absolute -inset-1 opacity-0 transition-opacity duration-500 group-hover:opacity-100">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-transparent to-primary/5 blur-2xl" />
      </div>

      <div className="relative">
        <div className="mb-4 flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-sm sm:size-14 sm:mb-5">
          <Icon className="size-5 sm:size-7" />
        </div>
        <h3 className="text-base font-semibold sm:text-xl">{title}</h3>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm sm:mt-2">
          {description}
        </p>
        {highlights && highlights.length > 0 && (
          <ul className="mt-3 flex flex-col gap-1.5 sm:mt-4 sm:gap-2">
            {highlights.map((h) => (
              <li
                key={h}
                className="flex items-start gap-2 text-xs text-muted-foreground sm:text-sm"
              >
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-primary/70 sm:size-4" />
                {h}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────
   Tech stack badge
   ──────────────────────────────────────────── */
function StackBadge({
  name,
  category,
}: {
  name: string;
  category: "frontend" | "backend" | "tooling";
}) {
  const colors = {
    frontend:
      "border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-800/40 dark:bg-violet-950/50 dark:text-violet-300",
    backend:
      "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-800/40 dark:bg-indigo-950/50 dark:text-indigo-300",
    tooling:
      "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/40 dark:bg-amber-950/50 dark:text-amber-300",
  };
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium sm:px-3 sm:py-1.5 ${colors[category]}`}
    >
      {name}
    </span>
  );
}

/* ────────────────────────────────────────────
   Section heading
   ──────────────────────────────────────────── */
function SectionHeading({
  badge,
  title,
  subtitle,
  gradientWord,
}: {
  badge: string;
  title: string;
  subtitle: string;
  gradientWord: string;
}) {
  return (
    <div className="mx-auto mb-12 max-w-2xl text-center sm:mb-16">
      <div className="mb-4 inline-flex items-center gap-2 rounded-full border bg-muted/50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary sm:px-4 sm:py-1.5">
        {badge}
      </div>
      <h2 className="text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl xl:text-5xl">
        {title}{" "}
        <span className="bg-gradient-to-r from-violet-600 to-indigo-600 bg-clip-text text-transparent dark:from-violet-400 dark:to-indigo-400">
          {gradientWord}
        </span>
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:mt-4 sm:text-base lg:text-lg">
        {subtitle}
      </p>
    </div>
  );
}

/* ────────────────────────────────────────────
   Landing Page
   ──────────────────────────────────────────── */
function LandingPage() {
  const handleNavClick = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  return (
    <div className="flex min-h-svh flex-col">
      <LandingNavbar onNavClick={handleNavClick} />

      {/* ══════════════════════════════════════
          HERO
          ══════════════════════════════════════ */}
      <section className="relative flex min-h-svh flex-col justify-center overflow-hidden bg-gradient-to-br from-violet-700 via-violet-600 to-indigo-700 px-4 py-20 sm:px-6 sm:py-24 lg:py-0">
        {/* Dot pattern */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
            backgroundSize: "32px 32px",
          }}
        />

        {/* Animated gradient orbs */}
        <div className="pointer-events-none absolute top-1/4 -left-16 h-[30rem] w-[30rem] animate-pulse rounded-full bg-violet-400/20 blur-3xl" />
        <div
          className="pointer-events-none absolute bottom-1/4 -right-16 h-[35rem] w-[35rem] animate-pulse rounded-full bg-indigo-400/20 blur-3xl"
          style={{ animationDelay: "1.5s" }}
        />
        <div className="pointer-events-none absolute top-1/2 left-1/3 h-48 w-48 rounded-full bg-fuchsia-400/10 blur-3xl sm:h-64 sm:w-64" />

        {/* Grid overlay */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.1) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
          }}
        />

        <div className="relative z-10 mx-auto w-full max-w-6xl">
          <div className="flex flex-col items-center text-center lg:flex-row lg:text-left lg:items-center lg:gap-16">
            {/* Hero text */}
            <div className="flex-1 min-w-0">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-violet-100 shadow-sm backdrop-blur-xs sm:px-4 sm:py-1.5 sm:text-sm">
                <Sparkles className="size-3 text-violet-300 sm:size-3.5" />
                Full-stack project management application
              </div>

              <h1 className="text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl xl:text-6xl 2xl:text-7xl">
                TaskFlow
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-relaxed text-violet-200/80 sm:mt-4 sm:text-base lg:text-xl">
                A multi-tenant, full-stack project management application built
                with a layered{" "}
                <span className="font-semibold text-white">Express 5</span> API,{" "}
                <span className="font-semibold text-white">Prisma ORM</span>,{" "}
                and <span className="font-semibold text-white">PostgreSQL</span>
                — served by a{" "}
                <span className="font-semibold text-white">React 19</span>{" "}
                frontend. Features JWT auth with refresh rotation, role-based
                access control, workspace-scoped multi-tenancy, and complete
                CRUD workflows — with 1,304 tests across both repositories.
              </p>

              <div className="mt-5 flex flex-col items-center gap-2.5 sm:mt-8 sm:flex-row lg:items-start">
                <Link
                  to="/auth/register"
                  className="group inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-violet-700 shadow-lg transition-all duration-200 hover:bg-violet-50 hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] sm:w-auto sm:px-8 sm:py-3.5 sm:text-base"
                >
                  Try the demo
                  <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
                <Link
                  to="/auth/login"
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-white/10 px-5 py-2.5 text-sm font-medium text-white ring-1 ring-white/20 backdrop-blur-xs transition-all duration-200 hover:bg-white/20 hover:ring-white/30 active:scale-[0.98] sm:w-auto sm:px-8 sm:py-3.5 sm:text-base"
                >
                  <LogIn className="size-4" />
                  Sign in
                </Link>
              </div>

              {/* Real facts */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-violet-300/70 sm:mt-6 sm:gap-x-6 sm:text-sm lg:justify-start">
                <span className="flex items-center gap-1.5 sm:gap-2">
                  <CheckCircle2 className="size-3 text-violet-400 sm:size-4" />
                  1,304 passing tests
                </span>
                <span className="flex items-center gap-1.5 sm:gap-2">
                  <CheckCircle2 className="size-3 text-violet-400 sm:size-4" />
                  TypeScript strict mode
                </span>
                <span className="flex items-center gap-1.5 sm:gap-2">
                  <CheckCircle2 className="size-3 text-violet-400 sm:size-4" />
                  Prisma + PostgreSQL
                </span>
              </div>

              {/* Bio */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-violet-300/50 sm:mt-6 lg:justify-start">
                <span>Built by</span>
                <span className="font-medium text-violet-200/90">
                  Muhammad Yaseen Akhtar
                </span>
                <span className="hidden text-violet-300/40 sm:inline">
                  &middot;
                </span>
                <span className="text-violet-300/60">Full-stack developer</span>
                <a
                  href="https://github.com/MuhammadYaseenAkhtar"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-violet-200/80 transition-colors hover:text-white"
                >
                  <ExternalLink className="size-3" />
                  GitHub
                </a>
              </div>
            </div>

            {/* Hero visual — mockup card */}
            <div className="mt-8 w-full max-w-xs flex-1 sm:mt-10 sm:max-w-sm lg:mt-0 lg:max-w-md">
              <div className="relative">
                <div className="pointer-events-none absolute -inset-4 rounded-3xl bg-gradient-to-b from-violet-400/20 via-transparent to-indigo-400/20 blur-2xl" />

                <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-1 shadow-2xl backdrop-blur-xl">
                  <div className="rounded-xl bg-white p-2.5 sm:p-5">
                    {/* Mock dashboard header */}
                    <div className="flex items-center justify-between border-b pb-2 sm:pb-3">
                      <div className="flex items-center gap-1.5 sm:gap-2">
                        <div className="size-2 rounded-full bg-violet-500 sm:size-3" />
                        <span className="text-[10px] font-semibold text-gray-900 sm:text-xs">
                          My Workspace
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <div className="size-4 rounded-full bg-gray-200 sm:size-6" />
                        <div className="hidden size-4 rounded-full bg-gray-300 sm:block sm:size-6" />
                      </div>
                    </div>

                    {/* Stats row */}
                    <div className="mt-2 grid min-w-0 grid-cols-3 gap-1.5 sm:mt-4 sm:gap-3">
                      {[
                        {
                          label: "Projects",
                          value: "12",
                          color: "bg-violet-500",
                        },
                        { label: "Tasks", value: "48", color: "bg-indigo-500" },
                        {
                          label: "Members",
                          value: "8",
                          color: "bg-fuchsia-500",
                        },
                      ].map((stat) => (
                        <div
                          key={stat.label}
                          className="rounded-lg bg-gray-50 px-1.5 py-1.5 text-center sm:p-3"
                        >
                          <div
                            className={`mx-auto mb-0.5 h-1 w-5 rounded-full sm:mb-1 sm:h-2 sm:w-8 ${stat.color}`}
                          />
                          <p className="text-sm font-bold text-gray-900 sm:text-lg">
                            {stat.value}
                          </p>
                          <p className="text-[9px] text-gray-500 sm:text-xs">
                            {stat.label}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Task list */}
                    <div className="mt-2 space-y-1 sm:mt-4 sm:space-y-2">
                      {[
                        { title: "Design system audit", done: true },
                        { title: "API integration", done: true },
                        { title: "User testing", done: false },
                        { title: "Deployment prep", done: false },
                      ].map((task) => (
                        <div
                          key={task.title}
                          className="flex items-center gap-1.5 rounded-lg bg-gray-50 px-2 py-1.5 sm:gap-2 sm:px-3 sm:py-2"
                        >
                          <div
                            className={`size-3 shrink-0 rounded-full border-2 sm:size-4 ${
                              task.done
                                ? "border-violet-500 bg-violet-500"
                                : "border-gray-300"
                            }`}
                          >
                            {task.done && (
                              <CheckCircle2 className="size-2.5 text-white sm:size-3" />
                            )}
                          </div>
                          <span
                            className={`truncate text-[9px] sm:text-xs ${
                              task.done
                                ? "text-gray-400 line-through"
                                : "text-gray-700"
                            }`}
                          >
                            {task.title}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════
          WHAT IS TASKFLOW?
          ══════════════════════════════════════ */}
      <section
        id="overview"
        className="bg-background px-5 py-16 sm:px-6 sm:py-20 lg:py-28"
      >
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <div className="mx-auto mb-12 max-w-2xl text-center sm:mb-16">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border bg-primary/5 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary sm:px-4 sm:py-1.5">
                Overview
              </div>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl xl:text-5xl">
                What is{" "}
                <span className="bg-gradient-to-r from-violet-600 to-indigo-600 bg-clip-text text-transparent dark:from-violet-400 dark:to-indigo-400">
                  TaskFlow
                </span>
                ?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:mt-4 sm:text-base lg:text-lg">
                A project management tool that helps teams organize work, track
                progress, and get things done — without the complexity.
              </p>
            </div>
          </Reveal>

          <div className="grid gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-2">
            <Reveal>
              <InfoCard
                icon={Briefcase}
                title="Organize by workspace"
                description="Create separate spaces for different teams, clients, or projects. Keep everything neatly organized and easy to find."
              />
            </Reveal>
            <Reveal>
              <InfoCard
                icon={ListTodo}
                title="Track every task"
                description="Break work into tasks with priorities, due dates, and assignees. Filter, search, and paginate to find anything fast."
              />
            </Reveal>
            <Reveal>
              <InfoCard
                icon={UserPlus}
                title="Invite your team"
                description="Add members to workspaces, assign them to projects, and collaborate with role-based permissions."
              />
            </Reveal>
            <Reveal>
              <InfoCard
                icon={BarChart3}
                title="See progress at a glance"
                description="Dashboard overviews, status charts, and activity feeds show you exactly where every project stands."
              />
            </Reveal>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════
          TECH STACK SHOWCASE
          ══════════════════════════════════════ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-violet-900 via-violet-800 to-indigo-900 px-5 py-16 sm:px-6 sm:py-20 lg:py-24">
        {/* Dot pattern */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
            backgroundSize: "24px 24px",
          }}
        />

        <div className="relative z-10 mx-auto max-w-5xl">
          <Reveal>
            <p className="mb-6 text-center text-xs font-semibold uppercase tracking-widest text-violet-300/60 sm:mb-10 sm:text-sm">
              Built with modern tooling
            </p>
          </Reveal>

          <Reveal>
            <div className="space-y-6 sm:space-y-8">
              {/* Frontend group */}
              <div>
                <p className="mb-3 text-center text-[10px] font-semibold uppercase tracking-widest text-violet-300/40 sm:text-xs">
                  Frontend
                </p>
                <div className="flex flex-wrap justify-center gap-2 sm:gap-2.5">
                  <StackBadge name="React 19" category="frontend" />
                  <StackBadge name="TypeScript 6" category="frontend" />
                  <StackBadge name="Vite 8" category="frontend" />
                  <StackBadge name="Tailwind CSS 4" category="frontend" />
                  <StackBadge name="React Query 5" category="frontend" />
                  <StackBadge name="Zustand 5" category="frontend" />
                  <StackBadge name="React Router 7" category="frontend" />
                  <StackBadge name="shadcn/ui" category="frontend" />
                </div>
              </div>

              {/* Backend group */}
              <div>
                <p className="mb-3 text-center text-[10px] font-semibold uppercase tracking-widest text-indigo-300/40 sm:text-xs">
                  Backend
                </p>
                <div className="flex flex-wrap justify-center gap-2 sm:gap-2.5">
                  <StackBadge name="Node.js" category="backend" />
                  <StackBadge name="Express" category="backend" />
                  <StackBadge name="Prisma ORM" category="backend" />
                  <StackBadge name="PostgreSQL" category="backend" />
                </div>
              </div>

              {/* Tooling group */}
              <div>
                <p className="mb-3 text-center text-[10px] font-semibold uppercase tracking-widest text-amber-300/40 sm:text-xs">
                  Tooling &amp; Testing
                </p>
                <div className="flex flex-wrap justify-center gap-2 sm:gap-2.5">
                  <StackBadge name="Zod" category="tooling" />
                  <StackBadge name="Vitest" category="tooling" />
                  <StackBadge name="Testing Library" category="tooling" />
                  <StackBadge name="Supertest" category="tooling" />
                  <StackBadge name="Pino" category="tooling" />
                  <StackBadge name="ESLint" category="tooling" />
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ══════════════════════════════════════
          BACKEND ARCHITECTURE
          ══════════════════════════════════════ */}
      <section
        id="architecture"
        className="bg-muted/30 px-5 py-16 sm:px-6 sm:py-20 lg:py-28"
      >
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <SectionHeading
              badge="Backend"
              title="Architecture of the"
              subtitle="Express API with layered architecture, multi-tenant database design, role-based access control, and 923 integration tests against real PostgreSQL."
              gradientWord="backend"
            />
          </Reveal>

          <div className="grid gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <InfoCard
              icon={Database}
              title="Multi-Tenant Database Design"
              description="Workspace-scoped data isolation with 8 models. Soft deletes, composite unique constraints, and partial indexes for query performance."
              highlights={[
                "Workspace-scoped multi-tenancy via foreign keys",
                "Soft delete (deletedAt) on all major entities",
                "Composite indexes for multi-tenant query patterns",
              ]}
            />
            <InfoCard
              icon={RefreshCw}
              title="JWT Refresh Token Rotation"
              description="Short-lived access tokens with single-use refresh tokens rotated atomically in Prisma transactions. No blocklist needed."
              highlights={[
                "15-minute access tokens, stateless",
                "Single-use refresh tokens, atomic rotation",
                "Prisma transactions prevent half-applied state",
              ]}
            />
            <InfoCard
              icon={GitBranch}
              title="Layered Architecture"
              description="Controller → Service → Repository separation with modular service layers. Consistent error envelope and structured JSON logging."
              highlights={[
                "Controller (HTTP) / Service (logic) / Repository (data)",
                "923 integration tests against real PostgreSQL",
                "Pino structured logging + global error handler",
              ]}
            />
            <InfoCard
              icon={ShieldCheck}
              title="Role-Based Access Control"
              description="Two-tier role system (Owner / Member) enforcing authorization at every endpoint — from workspace ownership down to task-level permissions."
              highlights={[
                "Owner / Member roles with hierarchical permissions",
                "Middleware-based authorization on every protected route",
                "Role enforced at workspace and project member level",
              ]}
            />
            <InfoCard
              icon={Shield}
              title="Security Middleware Pipeline"
              description="Helmet security headers, CORS, rate limiting with separate auth limits, Zod validation, and a unified global error handler."
              highlights={[
                "Helmet + CORS + rate limiting middleware stack",
                "Separate rate limits: 50/15min auth, 200/15min API",
                "Consistent JSON error envelope across all endpoints",
              ]}
            />
            <InfoCard
              icon={FlaskConical}
              title="Integration Testing Strategy"
              description="923 tests running against a real PostgreSQL instance. No mocking — every test sends real HTTP requests and asserts on the full response."
              highlights={[
                "Real HTTP requests through Express (no mocking)",
                "Tables truncated between tests — catches schema drift",
                "Test suite is the CI deployment gate",
              ]}
            />
          </div>

          <Reveal>
            <div className="mt-10 text-center sm:mt-14">
              <a
                href="https://github.com/MuhammadYaseenAkhtar/taskflow-backend"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border px-5 py-3 text-sm font-medium text-muted-foreground transition-all duration-200 hover:border-primary/30 hover:text-foreground hover:shadow-sm active:scale-[0.98] sm:px-6 sm:py-3.5"
              >
                <ExternalLink className="size-4" />
                Browse the backend source
                <ArrowRight className="size-4" />
              </a>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ══════════════════════════════════════
          FRONTEND FEATURES
          ══════════════════════════════════════ */}
      <section
        id="features"
        className="bg-background px-5 py-16 sm:px-6 sm:py-20 lg:py-28"
      >
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <SectionHeading
              badge="Frontend"
              title="What's built on the"
              subtitle="Polished React SPA with complete CRUD workflows, URL-synced state, and comprehensive test coverage."
              gradientWord="frontend"
            />
          </Reveal>

          <div className="grid gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <InfoCard
              icon={Briefcase}
              title="Workspace & Project CRUD"
              description="Create, rename, and delete workspaces and projects with role-based visibility. URL-synced state via Zustand."
              highlights={[
                "Full CRUD with API persistence",
                "Role-based access (owner / member)",
                "URL-synced state across page loads",
              ]}
            />
            <InfoCard
              icon={LayoutList}
              title="Full Task Lifecycle"
              description="Create, edit, delete, and filter tasks by status, priority, assignee, and due date. Pagination with URL-synced state."
              highlights={[
                "Cache invalidation with React Query",
                "Filters persisted in URL params",
                "Server-side pagination with page/limit",
              ]}
            />
            <InfoCard
              icon={Users}
              title="Team & Invites Flow"
              description="Invite users to workspaces via token-based invites. Cancel pending invites. Manage roles with real-time permissions."
              highlights={[
                "Token-based invite acceptance flow",
                "Workspace & project member roles",
                "Loading skeletons + error boundaries",
              ]}
            />
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════
          CTA
          ══════════════════════════════════════ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-violet-700 via-violet-600 to-indigo-700 px-5 py-16 sm:px-6 sm:py-20 lg:py-28">
        <div className="pointer-events-none absolute top-1/3 -left-16 h-72 w-72 rounded-full bg-violet-400/20 blur-3xl" />
        <div className="pointer-events-none absolute bottom-1/3 -right-16 h-80 w-80 rounded-full bg-indigo-400/20 blur-3xl" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
            backgroundSize: "32px 32px",
          }}
        />

        <Reveal>
          <div className="relative z-10 mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl xl:text-5xl">
              See it in action
            </h2>
            <p className="mt-3 text-base leading-relaxed text-violet-200/80 sm:mt-4 sm:text-lg">
              Create an account, create a workspace, add some tasks, invite a
              teammate — everything works end-to-end with real API calls and
              database persistence.
            </p>
            <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:mt-8 sm:flex-row sm:gap-4">
              <Link
                to="/auth/register"
                className="group inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-violet-700 shadow-lg transition-all duration-200 hover:bg-violet-50 hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] sm:w-auto sm:px-8 sm:py-3.5 sm:text-base"
              >
                Try the demo
                <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
              <Link
                to="/auth/login"
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-white/10 px-6 py-3 text-sm font-medium text-white ring-1 ring-white/20 backdrop-blur-xs transition-all duration-200 hover:bg-white/20 active:scale-[0.98] sm:w-auto sm:px-8 sm:py-3.5 sm:text-base"
              >
                <LogIn className="size-4" />
                Sign in
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ══════════════════════════════════════
          FOOTER
          ══════════════════════════════════════ */}
      <footer className="border-t bg-background px-5 py-10 sm:px-6 sm:py-12 lg:py-16">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {/* Brand */}
            <div className="flex flex-col gap-3 sm:gap-4">
              <div className="flex items-center gap-2.5">
                <img
                  src="/favicon.svg"
                  alt="TaskFlow"
                  className="size-6 sm:size-7"
                />
                <span className="text-base font-bold tracking-tight sm:text-lg">
                  TaskFlow
                </span>
              </div>
              <p className="max-w-xs text-xs leading-relaxed text-muted-foreground sm:text-sm">
                A full-stack project management portfolio project. Built with
                React 19, TypeScript, Node.js, and PostgreSQL.
              </p>
            </div>

            {/* Frontend */}
            <div className="flex flex-col gap-2 sm:gap-3">
              <h4 className="text-sm font-semibold">Frontend</h4>
              <span className="text-xs text-muted-foreground sm:text-sm">
                React 19 + TypeScript 6
              </span>
              <span className="text-xs text-muted-foreground sm:text-sm">
                Vite 8 + Tailwind CSS 4
              </span>
              <span className="text-xs text-muted-foreground sm:text-sm">
                React Query 5 + Zustand 5
              </span>
              <span className="text-xs text-muted-foreground sm:text-sm">
                shadcn/ui + React Router 7
              </span>
            </div>

            {/* Backend */}
            <div className="flex flex-col gap-2 sm:gap-3">
              <h4 className="text-sm font-semibold">Backend</h4>
              <span className="text-xs text-muted-foreground sm:text-sm">
                Node.js + Express 5
              </span>
              <span className="text-xs text-muted-foreground sm:text-sm">
                Prisma ORM + PostgreSQL
              </span>
              <span className="text-xs text-muted-foreground sm:text-sm">
                JWT auth (refresh rotation)
              </span>
              <span className="text-xs text-muted-foreground sm:text-sm">
                Pino structured logging
              </span>
            </div>

            {/* Project */}
            <div className="flex flex-col gap-2 sm:gap-3">
              <h4 className="text-sm font-semibold">Project</h4>
              <Link
                to="/auth/register"
                className="text-xs text-muted-foreground transition-colors hover:text-foreground sm:text-sm"
              >
                Live demo
              </Link>
              <button
                onClick={() => handleNavClick("features")}
                className="cursor-pointer text-left text-xs text-muted-foreground transition-colors hover:text-foreground sm:text-sm"
              >
                Frontend features
              </button>
              <button
                onClick={() => handleNavClick("architecture")}
                className="cursor-pointer text-left text-xs text-muted-foreground transition-colors hover:text-foreground sm:text-sm"
              >
                Backend architecture
              </button>
              <a
                href="https://github.com/MuhammadYaseenAkhtar/taskflow-frontend"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground sm:text-sm"
              >
                <ExternalLink className="size-3.5" />
                Source code
              </a>
            </div>
          </div>

          <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t pt-6 sm:mt-10 sm:flex-row sm:pt-8">
            <p className="text-xs text-muted-foreground">
              &copy; {new Date().getFullYear()} TaskFlow.
            </p>
            <div className="flex items-center gap-3 text-xs text-muted-foreground sm:gap-4">
              <span>1,304 tests</span>
              <span className="hidden sm:inline">&middot;</span>
              <span>TypeScript strict</span>
              <span className="hidden sm:inline">&middot;</span>
              <span>PostgreSQL</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
