import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { FullPageLoader } from "@/components/feedback/LoadingSkeleton";
import { GuestRoute, ProtectedRoute } from "@/features/auth/RouteGuards";
import { AppLayout } from "@/layouts/app-layout/AppLayout";
import { AuthLayout } from "@/layouts/auth-layout/AuthLayout";

const LoginPage = lazy(() =>
  import("@/pages/auth/LoginPage").then((m) => ({ default: m.LoginPage })),
);
const RegisterPage = lazy(() =>
  import("@/pages/auth/RegisterPage").then((m) => ({
    default: m.RegisterPage,
  })),
);
const DashboardPage = lazy(() =>
  import("@/pages/dashboard/DashboardPage").then((m) => ({
    default: m.DashboardPage,
  })),
);
const OrganizationsPage = lazy(() =>
  import("@/pages/organizations/OrganizationsPage").then((m) => ({
    default: m.OrganizationsPage,
  })),
);
const OrganizationDetailPage = lazy(() =>
  import("@/pages/organizations/OrganizationDetailPage").then((m) => ({
    default: m.OrganizationDetailPage,
  })),
);
const TeamsPage = lazy(() =>
  import("@/pages/teams/TeamsPage").then((m) => ({ default: m.TeamsPage })),
);
const TeamDetailPage = lazy(() =>
  import("@/pages/teams/TeamDetailPage").then((m) => ({
    default: m.TeamDetailPage,
  })),
);
const TasksPage = lazy(() =>
  import("@/pages/tasks/TasksPage").then((m) => ({ default: m.TasksPage })),
);
const TaskDetailPage = lazy(() =>
  import("@/pages/tasks/TaskDetailPage").then((m) => ({
    default: m.TaskDetailPage,
  })),
);
const InvitationsPage = lazy(() =>
  import("@/pages/invitations/InvitationsPage").then((m) => ({
    default: m.InvitationsPage,
  })),
);
const NotificationsPage = lazy(() =>
  import("@/pages/notifications/NotificationsPage").then((m) => ({
    default: m.NotificationsPage,
  })),
);
const SettingsPage = lazy(() =>
  import("@/pages/settings/SettingsPage").then((m) => ({
    default: m.SettingsPage,
  })),
);
const NotFoundPage = lazy(() =>
  import("@/pages/errors/NotFoundPage").then((m) => ({
    default: m.NotFoundPage,
  })),
);

export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<FullPageLoader />}>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          <Route element={<GuestRoute />}>
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/organizations" element={<OrganizationsPage />} />
              <Route
                path="/organizations/:id"
                element={<OrganizationDetailPage />}
              />
              <Route path="/teams" element={<TeamsPage />} />
              <Route path="/teams/:id" element={<TeamDetailPage />} />
              <Route path="/tasks" element={<TasksPage />} />
              <Route path="/tasks/:id" element={<TaskDetailPage />} />
              <Route path="/invitations" element={<InvitationsPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
