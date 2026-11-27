import { Outlet } from "react-router-dom";
import { DevHubLogo } from "@/components/shared/DevHubLogo";
import { ThemeToggle } from "@/components/shared/ThemeToggle";

export function AuthLayout() {
  return (
    <div className="relative flex min-h-screen flex-col justify-center bg-background px-4 py-12 text-foreground sm:px-6 lg:px-8">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <DevHubLogo size="lg" showTagline />
        </div>

        <Outlet />
      </div>
    </div>
  );
}
