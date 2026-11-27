import { useState, type FormEvent } from "react";
import { Bell, Menu, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { UserMenu } from "@/components/shared/UserMenu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useWorkspaceNotifications } from "@/hooks/useWorkspaceNotifications";
import { OrganizationSwitcher } from "@/layouts/app-layout/OrganizationSwitcher";

interface AppHeaderProps {
  onOpenMobileMenu: () => void;
}

export function AppHeader({ onOpenMobileMenu }: AppHeaderProps) {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const { unreadCount } = useWorkspaceNotifications();

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = searchTerm.trim();
    if (!trimmed) {
      navigate("/tasks");
      return;
    }
    navigate(`/tasks?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-card/95 px-4 backdrop-blur-xs">
      <div className="flex min-w-0 items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </Button>

        <OrganizationSwitcher />
        <Breadcrumbs />
      </div>

      <div className="flex items-center gap-2">
        <form
          onSubmit={handleSearch}
          className="relative hidden items-center lg:flex"
        >
          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search tasks..."
            aria-label="Search tasks globally"
            className="h-8 w-52 pl-8 text-xs"
          />
        </form>

        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate("/notifications")}
          aria-label={`Notifications (${unreadCount} unread)`}
          className="relative"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-primary" />
          )}
        </Button>

        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  );
}
