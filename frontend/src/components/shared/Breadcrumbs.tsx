import { ChevronRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

const ROUTE_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  organizations: "Organizations",
  teams: "Teams",
  tasks: "Tasks",
  invitations: "Invitations",
  notifications: "Notifications",
  settings: "Settings",
};

export function Breadcrumbs() {
  const { pathname } = useLocation();
  const segments = pathname.split("/").filter(Boolean);

  if (segments.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-sm md:flex">
      {segments.map((segment, index) => {
        const href = `/${segments.slice(0, index + 1).join("/")}`;
        const isLast = index === segments.length - 1;
        const label = ROUTE_LABELS[segment] ?? segment;

        return (
          <div key={href} className="flex items-center gap-1.5">
            {index > 0 && (
              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
            )}
            {isLast ? (
              <span className="max-w-[180px] truncate font-medium text-foreground">
                {label}
              </span>
            ) : (
              <Link
                to={href}
                className="max-w-[140px] truncate text-muted-foreground transition-colors hover:text-foreground"
              >
                {label}
              </Link>
            )}
          </div>
        );
      })}
    </nav>
  );
}
