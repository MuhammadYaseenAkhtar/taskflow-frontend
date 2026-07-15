import { useState, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearchParams, Link } from "react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff, Loader2, Mail, Lock, UserCheck } from "lucide-react";
import { login } from "@/features/auth/api/auth.api";
import { ApiError } from "@/lib/api-error";
import {
  loginSchema,
  type LoginFormData,
} from "@/features/auth/schemas/auth.schemas";

/** Demo credentials for quick access — matches the seeded test account. */
const DEMO_EMAIL = "yaseen@taskflow.dev";
const DEMO_PASSWORD = "password123";

/**
 * Login form component.
 *
 * Uses the same validation + mutation pattern as RegisterForm.
 * Handles 401 (wrong credentials) separately — that's login-specific.
 */
function LoginForm() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();

  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const {
    register: registerField,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const { mutate, isPending } = useMutation({
    mutationFn: login,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      toast.success("Welcome back!");
      const redirect = searchParams.get("redirect");
      navigate(redirect || "/dashboard");
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          // Backend returns 401 when email or password is wrong
          setApiError("Invalid email or password");
        } else if (err.status === 429) {
          setApiError("Too many attempts. Please wait before trying again.");
        } else if (err.status === 422 && err.data?.errors) {
          const fieldErrors = err.data.errors as Array<{
            path: string;
            message: string;
          }>;
          for (const fe of fieldErrors) {
            if (fe.path === "email" || fe.path === "password") {
              setError(fe.path, { message: fe.message });
            }
          }
        } else {
          setApiError(err.message);
        }
      } else {
        setApiError("Something went wrong. Please try again.");
      }
    },
  });

  const isPendingSubmit = isSubmitting || isPending;

  const onSubmit = (data: LoginFormData) => {
    setApiError(null);
    mutate({ email: data.email, password: data.password });
  };

  const [isDemoLoggingIn, setIsDemoLoggingIn] = useState(false);

  const handleDemoLogin = useCallback(() => {
    setApiError(null);
    setIsDemoLoggingIn(true);
    mutate(
      { email: DEMO_EMAIL, password: DEMO_PASSWORD },
      {
        onSettled: () => setIsDemoLoggingIn(false),
      },
    );
  }, [mutate]);

  return (
    <div className="flex w-full flex-col gap-6">
      {/* Mobile header */}
      <div className="flex flex-col items-center gap-3 lg:hidden">
        <img
          src="/favicon.svg"
          alt="TaskFlow"
          className="size-10 drop-shadow-sm"
        />
        <div className="text-center">
          <h1 className="text-xl font-semibold tracking-tight">Welcome back</h1>
          <p className="text-muted-foreground mt-1.5 text-sm leading-relaxed">
            Log in to continue managing your projects
          </p>
        </div>
      </div>

      {/* Desktop header */}
      <div className="hidden flex-col items-center gap-3 lg:flex">
        <div className="text-center">
          <h1 className="text-2xl font-semibold tracking-tight">
            Welcome back
          </h1>
          <p className="text-muted-foreground mt-1.5 text-sm leading-relaxed">
            Enter your credentials to continue
          </p>
        </div>
      </div>

      <Card className="shadow-sm transition-shadow duration-200 hover:shadow-md">
        <CardHeader className="pb-4">
          <CardTitle className="text-base">Log in</CardTitle>
          <CardDescription>
            Enter your email and password to access your account
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <form className="grid gap-4" onSubmit={handleSubmit(onSubmit)}>
            {/* Email field */}
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
                <Input
                  id="email"
                  type="email"
                  placeholder="john@example.com"
                  autoComplete="email"
                  className="pl-8"
                  aria-invalid={!!errors.email}
                  {...registerField("email")}
                />
              </div>
              {errors.email && (
                <p className="text-[0.8rem] font-medium text-destructive">
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Password field */}
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="pl-8 pr-10"
                  aria-invalid={!!errors.password}
                  {...registerField("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2.5 -translate-y-1/2 transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-[0.8rem] font-medium text-destructive">
                  {errors.password.message}
                </p>
              )}
            </div>

            {apiError && (
              <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {apiError}
              </div>
            )}

            <Button
              type="submit"
              className="mt-2 w-full cursor-pointer transition-all duration-200 active:scale-[0.98]"
              size="lg"
              disabled={isPendingSubmit}
            >
              {isPendingSubmit ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Logging in…
                </>
              ) : (
                "Log in"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* ── Demo credentials section ── */}
      <div className="rounded-xl border border-dashed bg-muted/20 px-4 py-4 text-center">
        <p className="mb-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">
          Quick demo access
        </p>
        <div className="mb-3 space-y-1 text-sm">
          <p className="text-muted-foreground">
            <span className="font-medium text-foreground">Email:</span>{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
              {DEMO_EMAIL}
            </code>
          </p>
          <p className="text-muted-foreground">
            <span className="font-medium text-foreground">Password:</span>{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
              {DEMO_PASSWORD}
            </code>
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleDemoLogin}
          disabled={isPendingSubmit || isDemoLoggingIn}
          className="cursor-pointer transition-all duration-200 active:scale-[0.98]"
        >
          {isDemoLoggingIn ? (
            <>
              <Loader2 className="mr-1.5 size-3.5 animate-spin" />
              Logging in…
            </>
          ) : (
            <>
              <UserCheck className="mr-1.5 size-3.5" />
              Fill & log in
            </>
          )}
        </Button>
      </div>

      {/* Footer link */}
      <div className="text-center text-sm">
        <p className="text-muted-foreground">
          Don&apos;t have an account?{" "}
          <Link
            to="/auth/register"
            className="text-primary underline-offset-4 hover:underline font-medium transition-all hover:opacity-80"
          >
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
}

export { LoginForm };
