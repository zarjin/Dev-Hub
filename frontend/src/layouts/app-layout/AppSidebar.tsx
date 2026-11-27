import {
  Bell,
  Building2,
  CheckSquare,
  LayoutDashboard,
  Mail,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Users,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toggleSidebar } from "@/features/workspace/workspaceSlice";
import { useWorkspaceNotifications } from "@/hooks/useWorkspaceNotifications";
import { cn } from "@/lib/utils";

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeCount?: number;
}

interface SidebarContentProps {
  collapsed?: boolean;
  onNavigate?: () => void;
}

export function SidebarNavContent({
  collapsed = false,
  onNavigate,
}: SidebarContentProps) {
  const { unreadCount, pendingInvitationCount } = useWorkspaceNotifications();

  const navItems: NavItem[] = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/organizations", label: "Organizations", icon: Building2 },
    { to: "/teams", label: "Teams", icon: Users },
    { to: "/tasks", label: "Tasks", icon: CheckSquare },
    {
      to: "/invitations",
      label: "Invitations",
      icon: Mail,
      badgeCount: pendingInvitationCount,
    },
    {
      to: "/notifications",
      label: "Notifications",
      icon: Bell,
      badgeCount: unreadCount,
    },
    { to: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <TooltipProvider delayDuration={200}>
      <nav aria-label="Main navigation" className="flex-1 space-y-1 px-2 py-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const linkEl = (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  "group relative flex items-center gap-3 rounded-md px-2.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                  collapsed && "justify-center px-2",
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed && (
                <>
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.badgeCount !== undefined && item.badgeCount > 0 && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground">
                      {item.badgeCount > 99 ? "99+" : item.badgeCount}
                    </span>
                  )}
                </>
              )}
              {collapsed &&
                item.badgeCount !== undefined &&
                item.badgeCount > 0 && (
                  <span
                    aria-label={`${item.badgeCount} unread`}
                    className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-primary"
                  />
                )}
            </NavLink>
          );

          if (!collapsed) return linkEl;

          return (
            <Tooltip key={item.to}>
              <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
              <TooltipContent side="right">{item.label}</TooltipContent>
            </Tooltip>
          );
        })}
      </nav>
    </TooltipProvider>
  );
}

export function AppSidebar() {
  const dispatch = useAppDispatch();
  const collapsed = useAppSelector(
    (state) => state.workspace.sidebarCollapsed,
  );

  return (
    <aside
      className={cn(
        "hidden shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 md:flex",
        collapsed ? "w-16" : "w-60",
      )}
    >
      <div
        className={cn(
          "flex h-14 items-center border-b border-sidebar-border px-3",
          collapsed ? "justify-center" : "justify-between",
        )}
      >
        {!collapsed && (
          <NavLink
            to="/dashboard"
            className="flex items-center gap-2 font-semibold tracking-tight text-foreground"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-xs font-bold text-primary-foreground">
              DH
            </span>
            <span>Dev Hub</span>
          </NavLink>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => dispatch(toggleSidebar())}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </Button>
      </div>

      <SidebarNavContent collapsed={collapsed} />
    </aside>
  );
}
