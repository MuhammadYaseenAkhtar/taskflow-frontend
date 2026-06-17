import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useNavigate, Link } from "react-router";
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
import { cn } from "@/lib/utils";
import { Eye, EyeOff, Loader2, Mail, User, Lock } from "lucide-react";
import { register } from "@/features/auth/api/auth.api";
import { ApiError } from "@/lib/api-error";
import {
  registerSchema,
  type RegisterFormData,
} from "@/features/auth/schemas/auth.schemas";

/**
 * Registration form component.
 *
 * Handles the full registration flow:
 * - Form validation via React Hook Form + Zod
 * - API submission via TanStack Query (useMutation)
 * - Loading state (spinner on submit button)
 * - Error handling (rate-limit, duplicate email, field errors, generic)
 * - Redirect to login on success
 */
function RegisterForm({ className }: { className?: string }) {
  const navigate = useNavigate();

  // --- Local state ---
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // --- React Hook Form setup ---
  // registerField: binds input elements to the form
  // handleSubmit: validates and calls onSubmit
  // setError: manually set field-level errors from the server
  const {
    register: registerField,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  // --- TanStack Query mutation ---
  // Sends the registration request to the backend
  const { mutate, isPending } = useMutation({
    mutationFn: register,

    // On success: redirect to login with a success banner message
    onSuccess: () => {
      navigate("/auth/login", {
        state: { message: "Account created. Please log in." },
      });
    },

    // On error: handle different HTTP status codes appropriately
    onError: (err) => {
      if (err instanceof ApiError) {
        if (err.status === 409) {
          // 409 Conflict — email already taken
          setApiError("An account with this email already exists");
        } else if (err.status === 429) {
          // 429 Too Many Requests — rate limited
          setApiError(
            "Too many attempts. Please wait before trying again.",
          );
        } else if (err.status === 422 && err.data?.errors) {
          // 422 Unprocessable Entity — validation errors from backend
          // Map field-level errors back to their respective form fields
          const fieldErrors = err.data.errors as Array<{
            path: string;
            message: string;
          }>;
          for (const fe of fieldErrors) {
            if (
              fe.path === "name" ||
              fe.path === "email" ||
              fe.path === "password"
            ) {
              setError(fe.path, { message: fe.message });
            }
          }
        } else {
          // Other error — show generic server message at the top
          setApiError(err.message);
        }
      } else {
        // Non-ApiError — unexpected client-side error
        setApiError("Something went wrong. Please try again.");
      }
    },
  });

  // Combined loading state from both form submission and mutation
  const isPendingSubmit = isSubmitting || isPending;

  /**
   * Called when the form passes validation.
   * Clears any previous API error and fires the mutation.
   */
  const onSubmit = (data: RegisterFormData) => {
    setApiError(null);
    mutate({
      name: data.name,
      email: data.email,
      password: data.password,
    });
  };

  return (
    <div className={cn("flex w-full flex-col gap-6", className)}>
      {/* Header */}
      <div className="flex flex-col items-center gap-3 lg:hidden">
        <img
          src="/favicon.svg"
          alt="TaskFlow"
          className="size-10 drop-shadow-sm"
        />
        <div className="text-center">
          <h1 className="text-xl font-semibold tracking-tight">
            Create an account
          </h1>
          <p className="text-muted-foreground mt-1.5 text-sm leading-relaxed">
            Start managing your projects and tasks
          </p>
        </div>
      </div>

      {/* Desktop header */}
      <div className="hidden flex-col items-center gap-3 lg:flex">
        <div className="text-center">
          <h1 className="text-2xl font-semibold tracking-tight">
            Create an account
          </h1>
          <p className="text-muted-foreground mt-1.5 text-sm leading-relaxed">
            Enter your details to get started
          </p>
        </div>
      </div>

      {/* Form card */}
      <Card className="shadow-sm transition-shadow duration-200 hover:shadow-md">
        <CardHeader className="pb-4">
          <CardTitle className="text-base">Sign up</CardTitle>
          <CardDescription>
            All fields are required unless marked optional
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <form className="grid gap-4" onSubmit={handleSubmit(onSubmit)}>
            {/* Name field */}
            <div className="grid gap-2">
              <Label htmlFor="name">Full name</Label>
              <div className="relative">
                <User className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
                <Input
                  id="name"
                  type="text"
                  placeholder="John Doe"
                  autoComplete="name"
                  className="pl-8"
                  aria-invalid={!!errors.name}
                  {...registerField("name")}
                />
              </div>
              {errors.name && (
                <p className="text-[0.8rem] font-medium text-destructive">
                  {errors.name.message}
                </p>
              )}
            </div>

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
                  placeholder="Create a strong password"
                  autoComplete="new-password"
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

            {/* Confirm password field */}
            <div className="grid gap-2">
              <Label htmlFor="confirmPassword">Confirm password</Label>
              <div className="relative">
                <Lock className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Repeat your password"
                  autoComplete="new-password"
                  className="pl-8 pr-10"
                  aria-invalid={!!errors.confirmPassword}
                  {...registerField("confirmPassword")}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2.5 -translate-y-1/2 transition-colors"
                  aria-label={
                    showConfirmPassword ? "Hide password" : "Show password"
                  }
                  tabIndex={-1}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
              {errors.confirmPassword && (
                <p className="text-[0.8rem] font-medium text-destructive">
                  {errors.confirmPassword.message}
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
                  Creating account…
                </>
              ) : (
                "Create account"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Footer links */}
      <div className="space-y-4 text-center text-sm">
        <p className="text-muted-foreground">
          Already have an account?{" "}
          <Link
            to="/auth/login"
            className="text-primary underline-offset-4 hover:underline font-medium transition-all hover:opacity-80"
          >
            Log in
          </Link>
        </p>
        <p className="text-muted-foreground/60 text-xs leading-relaxed">
          By creating an account, you agree to our{" "}
          <a href="#" className="underline underline-offset-2 hover:text-foreground transition-colors">
            Terms of Service
          </a>{" "}
          and{" "}
          <a href="#" className="underline underline-offset-2 hover:text-foreground transition-colors">
            Privacy Policy
          </a>
        </p>
      </div>
    </div>
  );
}

export { RegisterForm };
