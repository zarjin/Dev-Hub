import { useState } from "react";
import {
  AlertCircle,
  Bell,
  CheckCheck,
  CheckSquare,
  Info,
  Mail,
} from "lucide-react";
import { Link } from "react-router-dom";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { TableSkeleton } from "@/components/feedback/LoadingSkeleton";
import { PageHeader } from "@/components/shared/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useWorkspaceNotifications } from "@/hooks/useWorkspaceNotifications";
import { formatRelativeTime } from "@/lib/utils";
import { normalizeApiError } from "@/utils/error";

export function NotificationsPage() {
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const {
    alerts,
    unreadCount,
    isLoading,
    isError,
    error,
    refetch,
    markAsRead,
    markAllAsRead,
  } = useWorkspaceNotifications();

  const displayedAlerts =
    filter === "unread" ? alerts.filter((a) => !a.isRead) : alerts;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description="Live workspace alerts derived from your pending invitations and assigned tasks."
        actions={
          <Button
            variant="outline"
            size="sm"
            disabled={unreadCount === 0}
            onClick={markAllAsRead}
          >
            <CheckCheck className="h-4 w-4" />
            Mark all as read
          </Button>
        }
      />

      <Card className="border-border bg-muted/40">
        <CardContent className="flex items-start gap-3 p-4 text-xs text-muted-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p>
            The Dev Hub backend does not include a server-side notifications
            table yet. Alerts below are aggregated directly from{" "}
            <code className="rounded bg-muted px-1 py-0.5">
              GET /invitation/api/v1/my
            </code>{" "}
            and{" "}
            <code className="rounded bg-muted px-1 py-0.5">
              GET /task/api/v1/my-tasks
            </code>
            , with read state stored locally in your browser.
          </p>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <Tabs
          value={filter}
          onValueChange={(val) => setFilter(val as "all" | "unread")}
        >
          <TabsList>
            <TabsTrigger value="all">All ({alerts.length})</TabsTrigger>
            <TabsTrigger value="unread">Unread ({unreadCount})</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : isError ? (
        <ErrorState
          message={normalizeApiError(error).message}
          onRetry={refetch}
        />
      ) : displayedAlerts.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={
            filter === "unread"
              ? "You're all caught up"
              : "No workspace alerts"
          }
          description={
            filter === "unread"
              ? "All derived task and invitation notifications have been marked as read."
              : "Pending organization invitations and open tasks assigned to you will appear here."
          }
        />
      ) : (
        <Card>
          <ul className="divide-y divide-border">
            {displayedAlerts.map((alert) => {
              const Icon =
                alert.kind === "invitation"
                  ? Mail
                  : alert.kind === "overdue_task"
                    ? AlertCircle
                    : CheckSquare;

              return (
                <li
                  key={alert.id}
                  className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div
                      className={
                        alert.kind === "overdue_task"
                          ? "mt-0.5 rounded-md bg-destructive/10 p-2 text-destructive"
                          : "mt-0.5 rounded-md bg-accent p-2 text-accent-foreground"
                      }
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-medium text-foreground">
                          {alert.title}
                        </p>
                        {!alert.isRead && (
                          <Badge variant="default">Unread</Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {alert.description} · {formatRelativeTime(alert.timestamp)}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {!alert.isRead && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => markAsRead(alert.id)}
                      >
                        Mark read
                      </Button>
                    )}
                    <Button size="sm" variant="outline" asChild>
                      <Link
                        to={alert.href}
                        onClick={() => markAsRead(alert.id)}
                      >
                        Open
                      </Link>
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}
