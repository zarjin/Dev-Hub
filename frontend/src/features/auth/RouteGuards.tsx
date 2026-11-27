import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAppSelector } from "@/app/hooks";
import { FullPageLoader } from "@/components/feedback/LoadingSkeleton";

export function ProtectedRoute() {
  const status = useAppSelector((state) => state.auth.status);
  const location = useLocation();

  if (status === "idle" || status === "initializing") {
    return <FullPageLoader label="Verifying your session..." />;
  }

  if (status !== "authenticated") {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}

export function GuestRoute() {
  const status = useAppSelector((state) => state.auth.status);

  if (status === "idle" || status === "initializing") {
    return <FullPageLoader label="Checking session..." />;
  }

  if (status === "authenticated") {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
