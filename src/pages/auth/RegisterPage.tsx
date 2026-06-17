import { RegisterForm } from "@/features/auth/components/RegisterForm";
import { ThemeToggle } from "@/features/theme/ThemeToggle";
import { CheckCircle2, Kanban, Users, Zap } from "lucide-react";

/** Feature list shown on the branding panel. */
const features = [
  { icon: Kanban, text: "Organize projects with boards & lists" },
  { icon: Users, text: "Collaborate with your team in real-time" },
  { icon: Zap, text: "Ship faster with powerful automations" },
];

/**
 * Registration page layout.
 *
 * Two-panel design:
 * - Left panel (hidden on mobile): branding hero with logo, features, and trust signal
 * - Right panel: the actual registration form
 */
function RegisterPage() {
  return (
    <div className="relative flex min-h-svh overflow-hidden">
      {/* Theme toggle button — fixed position top-right */}
      <ThemeToggle className="fixed top-4 right-4 z-50" />

      {/* Left: Branding panel — hidden on screens smaller than lg */}
      <div className="relative hidden w-1/2 flex-col justify-between bg-gradient-to-br from-violet-700 via-violet-600 to-indigo-700 p-12 text-white lg:flex">
        {/* Subtle dot pattern overlay for texture */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`,
            backgroundSize: "32px 32px",
          }}
        />

        {/* Large blurred gradient orbs for visual depth */}
        <div className="pointer-events-none absolute top-1/4 -left-12 h-80 w-80 rounded-full bg-violet-400/20 blur-3xl" />
        <div className="pointer-events-none absolute bottom-1/4 -right-12 h-96 w-96 rounded-full bg-indigo-400/20 blur-3xl" />

        {/* Top: Logo + app name */}
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <img
              src="/favicon.svg"
              alt="TaskFlow"
              className="size-10 drop-shadow-lg"
            />
            <span className="text-2xl font-bold tracking-tight">TaskFlow</span>
          </div>
        </div>

        {/* Center: Hero heading + feature list (animated entrance) */}
        <div className="relative z-10 -mt-20">
          <div className="animate-in fade-in slide-in-from-bottom-8 duration-700 space-y-4">
            <h2 className="text-4xl font-bold leading-tight tracking-tight">
              Streamline your workflow
            </h2>
            <p className="text-lg text-violet-200/80 max-w-md leading-relaxed">
              Everything you need to manage projects, track tasks, and
              collaborate with your team — all in one place.
            </p>
          </div>

          <div className="animate-in fade-in slide-in-from-bottom-8 duration-700 delay-200 mt-10 space-y-5">
            {features.map((feature) => (
              <div key={feature.text} className="flex items-center gap-3">
                <div className="flex size-8 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/20">
                  <feature.icon className="size-4" />
                </div>
                <span className="text-sm text-violet-100/90">
                  {feature.text}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom: Trust signal (free trial mention) */}
        <div className="relative z-10 text-sm text-violet-200/60">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-violet-300" />
            <span>Free 14-day trial — no credit card required</span>
          </div>
        </div>
      </div>

      {/* Right: Form panel — full width on mobile, half on desktop */}
      <div className="relative flex w-full items-center justify-center bg-gradient-to-br from-zinc-50 to-zinc-100/80 p-4 lg:w-1/2 dark:from-zinc-950 dark:to-zinc-900/80">
        <div className="animate-in fade-in slide-in-from-bottom-8 duration-700 w-full max-w-sm">
          <RegisterForm />
        </div>
      </div>
    </div>
  );
}

export default RegisterPage;
