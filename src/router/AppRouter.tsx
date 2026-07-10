import { lazy, Suspense } from "react";
import { createBrowserRouter, RouterProvider } from "react-router";

import { PageLoadingFallback } from "@/components/PageLoadingFallback";
import ProtectedRoute from "@/router/ProtectedRoute";
import GuestRoute from "@/router/GuestRoute";

const LandingPage = lazy(() => import("@/pages/landing/LandingPage"));
const LoginPage = lazy(() => import("@/pages/auth/LoginPage"));
const RegisterPage = lazy(() => import("@/pages/auth/RegisterPage"));
const DashboardPage = lazy(() => import("@/pages/dashboard/DashboardPage"));
const SettingsPage = lazy(() => import("@/pages/settings/SettingsPage"));
const WorkspaceDetailPage = lazy(() => import("@/pages/workspaces/WorkspaceDetailPage"));
const ProjectDetailPage = lazy(() => import("@/pages/projects/ProjectDetailPage"));
const AcceptInvitePage = lazy(() => import("@/pages/invite/AcceptInvitePage"));
const NotFoundPage = lazy(() => import("@/pages/NotFound"));

const router = createBrowserRouter([
  {
    path: "/",
    element: (
      <Suspense fallback={<PageLoadingFallback />}>
        <LandingPage />
      </Suspense>
    ),
  },
  {
    path: "/invites/accept/:token",
    element: (
      <Suspense fallback={<PageLoadingFallback />}>
        <AcceptInvitePage />
      </Suspense>
    ),
  },
  {
    path: "/auth/login",
    element: (
      <Suspense fallback={<PageLoadingFallback />}>
        <GuestRoute>
          <LoginPage />
        </GuestRoute>
      </Suspense>
    ),
  },
  {
    path: "/auth/register",
    element: (
      <Suspense fallback={<PageLoadingFallback />}>
        <GuestRoute>
          <RegisterPage />
        </GuestRoute>
      </Suspense>
    ),
  },
  {
    path: "/dashboard",
    element: (
      <Suspense fallback={<PageLoadingFallback />}>
        <ProtectedRoute>
          <DashboardPage />
        </ProtectedRoute>
      </Suspense>
    ),
  },
  {
    path: "/settings",
    element: (
      <Suspense fallback={<PageLoadingFallback />}>
        <ProtectedRoute>
          <SettingsPage />
        </ProtectedRoute>
      </Suspense>
    ),
  },
  {
    path: "/workspaces/:workspaceId",
    element: (
      <Suspense fallback={<PageLoadingFallback />}>
        <ProtectedRoute>
          <WorkspaceDetailPage />
        </ProtectedRoute>
      </Suspense>
    ),
  },
  {
    path: "/workspaces/:workspaceId/projects/:projectId",
    element: (
      <Suspense fallback={<PageLoadingFallback />}>
        <ProtectedRoute>
          <ProjectDetailPage />
        </ProtectedRoute>
      </Suspense>
    ),
  },
  {
    path: "*",
    element: (
      <Suspense fallback={<PageLoadingFallback />}>
        <NotFoundPage />
      </Suspense>
    ),
  },
]);

export default function AppRouter() {
  return <RouterProvider router={router} />;
}
