import { Outlet } from "react-router-dom";
import { ThemeToggle } from "@/components/shared/ThemeToggle";

export function AuthLayout() {
  return (
    <div className="relative flex min-h-screen flex-col justify-center bg-background px-4 py-12 text-foreground sm:px-6 lg:px-8">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground shadow-xs">
            DH
          </div>
          <span className="text-lg font-semibold tracking-tight">Dev Hub</span>
          <p className="mt-1 text-xs text-muted-foreground">
            Engineering organizations, teams, and task execution
          </p>
        </div>

        <Outlet />
      </div>
    </div>
  );
}
