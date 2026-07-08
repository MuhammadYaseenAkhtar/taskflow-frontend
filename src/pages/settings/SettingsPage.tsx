import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ArrowLeft, Camera, Eye, EyeOff, Key, Loader2, Shield, User } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DashboardNavbar } from "@/pages/dashboard/DashboardNavbar";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { ApiError } from "@/lib/api-error";
import { updateProfile, updatePassword } from "@/features/settings/api/settings.api";
import { logoutAll } from "@/features/auth/api/auth.api";
import { updateProfileSchema, updatePasswordSchema, type UpdateProfileFormData, type UpdatePasswordFormData } from "@/features/settings/schemas/settings.schemas";
import { getInitials } from "@/lib/utils";

/** Settings sidebar sections. */
type Section = "profile" | "password" | "avatar" | "sessions";

/** Sidebar navigation items config. */
const NAV_ITEMS: { id: Section; label: string; icon: typeof User }[] = [
  { id: "profile", label: "Profile", icon: User },
  { id: "password", label: "Password", icon: Key },
  { id: "sessions", label: "Sessions", icon: Shield },
  { id: "avatar", label: "Avatar", icon: Camera },
];

/**
 * Settings page with sidebar navigation.
 *
 * Left sidebar lists sections (Profile, Password, Avatar).
 * Right panel shows the selected section's form.
 */
function SettingsPage() {
  const { user, isLoading } = useAuth();
  const queryClient = useQueryClient();
  const [activeSection, setActiveSection] = useState<Section>("profile");
  const [apiError, setApiError] = useState<string | null>(null);
  const [passwordApiError, setPasswordApiError] = useState<string | null>(null);
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showLogoutAllDialog, setShowLogoutAllDialog] = useState(false);
  const navigate = useNavigate();

  // ── Profile form ──
  const {
    register: registerField,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<UpdateProfileFormData>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      name: user?.name ?? "",
      email: user?.email ?? "",
    },
  });

  const { mutate: saveProfile, isPending } = useMutation({
    mutationFn: updateProfile,
    onSuccess: (responseData) => {
      toast.success("Profile updated");
      queryClient.setQueryData(["auth", "me"], responseData.data);
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        if (err.status === 422 && err.data?.errors) {
          const fieldErrors = err.data.errors as Array<{
            path: string;
            message: string;
          }>;
          for (const fe of fieldErrors) {
            if (fe.path === "name" || fe.path === "email") {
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

  const onSubmit = (data: UpdateProfileFormData) => {
    setApiError(null);
    saveProfile({ name: data.name, email: data.email });
  };

  // ── Password form ──
  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    setError: setPasswordError,
    formState: { errors: passwordErrors, isSubmitting: isPasswordSubmitting },
  } = useForm<UpdatePasswordFormData>({
    resolver: zodResolver(updatePasswordSchema),
    defaultValues: {
      oldPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const { mutate: updateUserPassword, isPending: isPasswordPending } = useMutation({
    mutationFn: updatePassword,
    onSuccess: () => {
      toast.success("Password updated. Please log in again.");
      queryClient.setQueryData(["auth", "me"], null);
      navigate("/auth/login", {
        state: { message: "Password updated. Please log in." },
      });
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          setPasswordApiError("Current password is incorrect");
        } else if (err.status === 422 && err.data?.errors) {
          const fieldErrors = err.data.errors as Array<{
            path: string;
            message: string;
          }>;
          for (const fe of fieldErrors) {
            if (fe.path === "oldPassword" || fe.path === "newPassword") {
              setPasswordError(fe.path, { message: fe.message });
            }
          }
        } else {
          setPasswordApiError(err.message);
        }
      } else {
        setPasswordApiError("Something went wrong. Please try again.");
      }
    },
  });

  const isPasswordPendingSubmit = isPasswordSubmitting || isPasswordPending;

  const onPasswordSubmit = (data: UpdatePasswordFormData) => {
    setPasswordApiError(null);
    updateUserPassword({
      oldPassword: data.oldPassword,
      newPassword: data.newPassword,
    });
  };

  // ── Sessions ──
  const { mutate: logoutAllSessions, isPending: isLoggingOutAll } = useMutation({
    mutationFn: logoutAll,
    onSuccess: () => {
      toast.success("Logged out of all sessions");
      queryClient.setQueryData(["auth", "me"], null);
      navigate("/auth/login", {
        state: { message: "Logged out of all sessions. Please log in." },
      });
    },
    onError: (err) => {
      const message =
        err instanceof ApiError
          ? err.message
          : "Something went wrong. Please try again.";
      toast.error(message);
    },
  });

  if (isLoading) {
    return (
      <div className="flex min-h-svh flex-col">
        <DashboardNavbar />
        <main className="mx-auto flex w-full max-w-4xl flex-1 px-4 py-10">
          <div className="min-w-0 flex-1">
            {/* Back link skeleton */}
            <div className="mb-6 h-4 w-32 animate-pulse rounded bg-muted" />

            {/* Title skeleton */}
            <div className="mb-8 space-y-2">
              <div className="h-8 w-40 animate-pulse rounded bg-muted" />
              <div className="h-4 w-56 animate-pulse rounded bg-muted" />
            </div>

            {/* Card skeleton */}
            <div className="rounded-xl border bg-card p-6">
              <div className="mb-6 flex items-center gap-3">
                <div className="size-10 animate-pulse rounded-full bg-muted" />
                <div className="space-y-2">
                  <div className="h-5 w-36 animate-pulse rounded bg-muted" />
                  <div className="h-3.5 w-48 animate-pulse rounded bg-muted" />
                </div>
              </div>
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="h-3.5 w-16 animate-pulse rounded bg-muted" />
                  <div className="h-9 w-full animate-pulse rounded-md bg-muted" />
                </div>
                <div className="space-y-2">
                  <div className="h-3.5 w-12 animate-pulse rounded bg-muted" />
                  <div className="h-9 w-full animate-pulse rounded-md bg-muted" />
                </div>
                <div className="flex justify-end">
                  <div className="h-9 w-28 animate-pulse rounded-md bg-muted" />
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const initials = user ? getInitials(user.name) : "";

  return (
    <div className="flex min-h-svh flex-col">
      <DashboardNavbar />

      <main className="mx-auto flex w-full max-w-4xl flex-1 px-4 py-10">
        {/* ── Sidebar ── */}
        <aside className="mr-8 hidden w-48 shrink-0 md:block">
          <nav className="sticky top-10 space-y-1" aria-label="Settings sections">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveSection(id)}
                aria-current={activeSection === id ? "page" : undefined}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors cursor-pointer ${
                  activeSection === id
                    ? "bg-primary/10 font-medium text-primary"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                }`}
              >
                <Icon className="size-4" />
                {label}
              </button>
            ))}
          </nav>
        </aside>

        {/* ── Content ── */}
        <div className="min-w-0 flex-1">
          {/* ── Back link ── */}
          <button
            onClick={() => navigate("/dashboard")}
            className="mb-6 flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
          >
            <ArrowLeft className="size-4" />
            Back to Dashboard
          </button>

          <div className="mb-8">
            <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
            <p className="text-muted-foreground mt-1 text-sm">
              Manage your account settings and preferences.
            </p>
          </div>

          {/* ── Mobile section tabs (above content) ── */}
          <div className="mb-6 flex gap-2 overflow-x-auto flex-nowrap -mx-4 px-4 md:hidden scrollbar-none">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveSection(id)}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors cursor-pointer ${
                  activeSection === id
                    ? "bg-primary/10 font-medium text-primary"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                }`}
              >
                <Icon className="size-4" />
                {label}
              </button>
            ))}
          </div>

          {activeSection === "profile" && (
            <div className="animate-in fade-in slide-in-from-bottom-3 duration-400 ease-out">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-full bg-primary/10">
                    <User className="size-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle>Profile</CardTitle>
                    <CardDescription>
                      Your name and email address
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
                  <div className="space-y-2">
                    <Label htmlFor="settings-name">Name</Label>
                    <Input
                      id="settings-name"
                      placeholder="Your name"
                      aria-invalid={!!errors.name}
                      {...registerField("name")}
                    />
                    {errors.name && (
                      <p className="text-[0.8rem] font-medium text-destructive">
                        {errors.name.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="settings-email">Email</Label>
                    <Input
                      id="settings-email"
                      type="email"
                      placeholder="your@email.com"
                      aria-invalid={!!errors.email}
                      {...registerField("email")}
                    />
                    {errors.email && (
                      <p className="text-[0.8rem] font-medium text-destructive">
                        {errors.email.message}
                      </p>
                    )}
                  </div>

                  {apiError && (
                    <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                      {apiError}
                    </div>
                  )}

                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      disabled={isPendingSubmit}
                      className="cursor-pointer transition-all duration-200 active:scale-[0.98]"
                    >
                      {isPendingSubmit ? (
                        <>
                          <Loader2 className="mr-2 size-4 animate-spin" />
                          Saving…
                        </>
                      ) : (
                        "Save changes"
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
          )}

          {activeSection === "password" && (
            <div className="animate-in fade-in slide-in-from-bottom-3 duration-400 ease-out">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-full bg-primary/10">
                    <Key className="size-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle>Password</CardTitle>
                    <CardDescription>
                      Update your password to keep your account secure
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <form className="space-y-4" onSubmit={handlePasswordSubmit(onPasswordSubmit)}>
                  <div className="space-y-2">
                    <Label htmlFor="settings-old-password">Current password</Label>
                    <div className="relative">
                      <Input
                        id="settings-old-password"
                        type={showOldPassword ? "text" : "password"}
                        placeholder="Enter your current password"
                        autoComplete="current-password"
                        className="pr-10"
                        aria-invalid={!!passwordErrors.oldPassword}
                        {...registerPassword("oldPassword")}
                      />
                      <button
                        type="button"
                        onClick={() => setShowOldPassword(!showOldPassword)}
                        className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2.5 -translate-y-1/2 transition-colors"
                        aria-label={showOldPassword ? "Hide password" : "Show password"}
                        tabIndex={-1}
                      >
                        {showOldPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                    {passwordErrors.oldPassword && (
                      <p className="text-[0.8rem] font-medium text-destructive">
                        {passwordErrors.oldPassword.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="settings-new-password">New password</Label>
                    <div className="relative">
                      <Input
                        id="settings-new-password"
                        type={showNewPassword ? "text" : "password"}
                        placeholder="Enter your new password"
                        autoComplete="new-password"
                        className="pr-10"
                        aria-invalid={!!passwordErrors.newPassword}
                        {...registerPassword("newPassword")}
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2.5 -translate-y-1/2 transition-colors"
                        aria-label={showNewPassword ? "Hide password" : "Show password"}
                        tabIndex={-1}
                      >
                        {showNewPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                    {passwordErrors.newPassword && (
                      <p className="text-[0.8rem] font-medium text-destructive">
                        {passwordErrors.newPassword.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="settings-confirm-password">Confirm new password</Label>
                    <div className="relative">
                      <Input
                        id="settings-confirm-password"
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="Confirm your new password"
                        autoComplete="new-password"
                        className="pr-10"
                        aria-invalid={!!passwordErrors.confirmPassword}
                        {...registerPassword("confirmPassword")}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2.5 -translate-y-1/2 transition-colors"
                        aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                        tabIndex={-1}
                      >
                        {showConfirmPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                    {passwordErrors.confirmPassword && (
                      <p className="text-[0.8rem] font-medium text-destructive">
                        {passwordErrors.confirmPassword.message}
                      </p>
                    )}
                  </div>

                  {passwordApiError && (
                    <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                      {passwordApiError}
                    </div>
                  )}

                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      disabled={isPasswordPendingSubmit}
                      className="cursor-pointer transition-all duration-200 active:scale-[0.98]"
                    >
                      {isPasswordPendingSubmit ? (
                        <>
                          <Loader2 className="mr-2 size-4 animate-spin" />
                          Updating…
                        </>
                      ) : (
                        "Update password"
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
          )}

          {activeSection === "sessions" && (
            <div className="animate-in fade-in slide-in-from-bottom-3 duration-400 ease-out">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-full bg-primary/10">
                    <Shield className="size-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle>Sessions</CardTitle>
                    <CardDescription>
                      Manage your active sessions and devices
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-6 text-sm leading-relaxed">
                  If you suspect someone else has accessed your account, you can
                  log out of all active sessions. This will sign out every
                  device, including this one. You will need to log in again.
                </p>

                <div className="flex justify-end">
                  <Button
                    variant="destructive"
                    onClick={() => setShowLogoutAllDialog(true)}
                    disabled={isLoggingOutAll}
                    className="cursor-pointer transition-all duration-200 active:scale-[0.98]"
                  >
                    {isLoggingOutAll ? (
                      <>
                        <Loader2 className="mr-2 size-4 animate-spin" />
                        Logging out…
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="mr-2 size-4" />
                        Log out of all sessions
                      </>
                    )}
                  </Button>
                </div>

                <AlertDialog
                  open={showLogoutAllDialog}
                  onOpenChange={setShowLogoutAllDialog}
                >
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        Log out of all sessions?
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        This will sign you out on every device, including this
                        one. You will need to log in again. Are you sure you
                        want to continue?
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel className="cursor-pointer">
                        Cancel
                      </AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => {
                          setShowLogoutAllDialog(false);
                          logoutAllSessions();
                        }}
                        className="cursor-pointer bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        Log out everywhere
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </CardContent>
            </Card>
          </div>
          )}

          {activeSection === "avatar" && (
            <div className="animate-in fade-in slide-in-from-bottom-3 duration-400 ease-out">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-full bg-primary/10">
                    <Camera className="size-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle>Avatar</CardTitle>
                    <CardDescription>
                      Your profile picture displayed across TaskFlow
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-6">
                  <div className="flex size-20 items-center justify-center rounded-full bg-primary/10 text-2xl font-semibold text-primary select-none">
                    {initials}
                  </div>
                  <div className="space-y-1.5">
                    <Button variant="outline" disabled className="cursor-not-allowed">
                      <Camera className="size-4" />
                      Upload photo
                    </Button>
                    <p className="text-muted-foreground text-xs">
                      Avatar upload coming soon
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          )}


        </div>
      </main>
    </div>
  );
}

export default SettingsPage;
