import { useMemo } from "react";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  CheckSquare,
  Clock,
  Mail,
  Plus,
  Users,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAppSelector } from "@/app/hooks";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import {
  CardGridSkeleton,
  TableSkeleton,
} from "@/components/feedback/LoadingSkeleton";
import { PageHeader } from "@/components/shared/PageHeader";
import {
  TaskPriorityBadge,
  TaskStatusBadge,
} from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { TASK_STATUSES, TASK_STATUS_LABEL } from "@/constants/enums";
import { useActiveOrganization } from "@/hooks/useActiveOrganization";
import { useManageableTeams } from "@/hooks/useManageableTeams";
import { formatRelativeTime, formatShortDate, isTaskOverdue } from "@/lib/utils";
import {
  useGetMyInvitationsQuery,
  useGetMyTasksQuery,
  useGetTasksQuery,
  useGetTeamsByOrganizationQuery,
} from "@/services/endpoints/devHubApi";
import { normalizeApiError } from "@/utils/error";

export function DashboardPage() {
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const {
    organizations,
    activeOrganization,
    canManageOrg,
    isLoading: orgsLoading,
    isError: orgsError,
    error: orgsErrObj,
    refetch: refetchOrgs,
  } = useActiveOrganization();

  const teamsQuery = useGetTeamsByOrganizationQuery(
    activeOrganization?.id ?? "",
    { skip: !activeOrganization?.id },
  );
  const tasksQuery = useGetTasksQuery();
  const myTasksQuery = useGetMyTasksQuery();
  const myInvitationsQuery = useGetMyInvitationsQuery({ status: "PENDING" });

  const orgTeams = useMemo(() => teamsQuery.data ?? [], [teamsQuery.data]);
  const manageableTeams = useManageableTeams(orgTeams, canManageOrg);
  const orgTeamIds = useMemo(
    () => new Set(orgTeams.map((team) => team.id)),
    [orgTeams],
  );

  const scopedTasks = useMemo(() => {
    const allTasks = tasksQuery.data ?? [];
    if (!activeOrganization) return allTasks;
    return allTasks.filter((task) => orgTeamIds.has(task.teamId));
  }, [activeOrganization, orgTeamIds, tasksQuery.data]);

  const myOrgTasks = useMemo(() => {
    const mine = myTasksQuery.data ?? [];
    if (!activeOrganization) return mine;
    return mine.filter((task) => orgTeamIds.has(task.teamId));
  }, [activeOrganization, myTasksQuery.data, orgTeamIds]);

  const stats = useMemo(() => {
    const total = scopedTasks.length;
    const completed = scopedTasks.filter((t) => t.status === "DONE").length;
    const inProgress = scopedTasks.filter(
      (t) => t.status === "IN_PROGRESS",
    ).length;
    const pending = scopedTasks.filter(
      (t) => t.status === "TODO" || t.status === "IN_REVIEW",
    ).length;
    const overdue = scopedTasks.filter((t) =>
      isTaskOverdue(t.dueDate, t.status),
    ).length;

    return {
      total,
      myTasks: myOrgTasks.length,
      completed,
      inProgress,
      pending,
      overdue,
      teamCount: orgTeams.length,
      orgCount: organizations.length,
    };
  }, [myOrgTasks.length, orgTeams.length, organizations.length, scopedTasks]);

  const statusChartData = useMemo(
    () =>
      TASK_STATUSES.map((status) => ({
        name: TASK_STATUS_LABEL[status],
        count: scopedTasks.filter((task) => task.status === status).length,
      })),
    [scopedTasks],
  );

  const teamChartData = useMemo(
    () =>
      orgTeams.map((team) => {
        const teamTasks = scopedTasks.filter((t) => t.teamId === team.id);
        return {
          name: team.name,
          total: teamTasks.length,
          done: teamTasks.filter((t) => t.status === "DONE").length,
        };
      }),
    [orgTeams, scopedTasks],
  );

  const recentTasks = useMemo(
    () =>
      [...scopedTasks]
        .sort(
          (a, b) =>
            new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
        )
        .slice(0, 6),
    [scopedTasks],
  );

  const upcomingDeadlines = useMemo(
    () =>
      scopedTasks
        .filter((task) => Boolean(task.dueDate) && task.status !== "DONE")
        .sort(
          (a, b) =>
            new Date(a.dueDate as string).getTime() -
            new Date(b.dueDate as string).getTime(),
        )
        .slice(0, 6),
    [scopedTasks],
  );

  const displayName = user?.fullname || user?.username || user?.email || "Developer";
  const pendingInvites = myInvitationsQuery.data ?? [];

  if (orgsLoading) {
    return (
      <div className="space-y-6">
        <CardGridSkeleton count={4} />
        <TableSkeleton rows={5} />
      </div>
    );
  }

  if (orgsError) {
    return (
      <ErrorState
        message={normalizeApiError(orgsErrObj).message}
        onRetry={refetchOrgs}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${displayName}`}
        description={
          activeOrganization
            ? `Active workspace: ${activeOrganization.name}`
            : "Create or join an organization to start managing engineering teams and tasks."
        }
        actions={
          <>
            {pendingInvites.length > 0 && (
              <Button
                variant="outline"
                onClick={() => navigate("/invitations")}
              >
                <Mail className="h-4 w-4" />
                {pendingInvites.length} Pending Invite
                {pendingInvites.length === 1 ? "" : "s"}
              </Button>
            )}
            <Button
              variant="outline"
              onClick={() => navigate("/organizations?new=1")}
            >
              <Building2 className="h-4 w-4" />
              New Organization
            </Button>
            {manageableTeams.length > 0 && (
              <Button onClick={() => navigate("/tasks?new=1")}>
                <Plus className="h-4 w-4" />
                New Task
              </Button>
            )}
          </>
        }
      />

      {organizations.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No organizations yet"
          description="Your workspace does not belong to any organization yet. Create an organization to organize teams and track tasks, or check pending invitations."
          action={
            <>
              <Button onClick={() => navigate("/organizations?new=1")}>
                <Plus className="h-4 w-4" />
                Create Organization
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate("/invitations")}
              >
                <Mail className="h-4 w-4" />
                View Invitations
                {pendingInvites.length > 0 ? ` (${pendingInvites.length})` : ""}
              </Button>
            </>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription>Total Tasks</CardDescription>
                <CheckSquare className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.total}</div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {stats.myTasks} assigned to you
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription>In Progress / Pending</CardDescription>
                <Clock className="h-4 w-4 text-sky-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.inProgress}</div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {stats.pending} queued (To Do / Review)
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription>Completed</CardDescription>
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.completed}</div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {stats.overdue} overdue task{stats.overdue === 1 ? "" : "s"}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription>Teams &amp; Orgs</CardDescription>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.teamCount}</div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Across {stats.orgCount} organization
                  {stats.orgCount === 1 ? "" : "s"}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Task Status Distribution</CardTitle>
                <CardDescription>
                  Live breakdown across statuses in {activeOrganization?.name}
                </CardDescription>
              </CardHeader>
              <CardContent className="h-64">
                {scopedTasks.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                    No tasks yet to visualize.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={statusChartData}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="var(--border)"
                      />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "var(--card)",
                          borderColor: "var(--border)",
                          color: "var(--foreground)",
                          borderRadius: "8px",
                        }}
                      />
                      <Bar
                        dataKey="count"
                        name="Tasks"
                        fill="var(--primary)"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Team Progress</CardTitle>
                <CardDescription>
                  Total vs. completed tasks per team
                </CardDescription>
              </CardHeader>
              <CardContent className="h-64">
                {teamChartData.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                    Create a team to track team-level progress.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={teamChartData}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="var(--border)"
                      />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "var(--card)",
                          borderColor: "var(--border)",
                          color: "var(--foreground)",
                          borderRadius: "8px",
                        }}
                      />
                      <Bar
                        dataKey="total"
                        name="Total"
                        fill="var(--primary)"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="done"
                        name="Done"
                        fill="#10b981"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Recent Tasks</CardTitle>
                  <CardDescription>
                    Most recently updated tasks in {activeOrganization?.name}
                  </CardDescription>
                </div>
                <Button variant="ghost" size="sm" asChild>
                  <Link to="/tasks">
                    View all
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent>
                {tasksQuery.isLoading ? (
                  <TableSkeleton rows={4} />
                ) : recentTasks.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    No tasks found in this organization.
                  </p>
                ) : (
                  <ul className="divide-y divide-border">
                    {recentTasks.map((task) => (
                      <li key={task.id} className="py-3 first:pt-0 last:pb-0">
                        <Link
                          to={`/tasks/${task.id}`}
                          className="flex items-start justify-between gap-3 rounded-md p-1 transition-colors hover:bg-secondary/60"
                        >
                          <div className="min-w-0 space-y-1">
                            <p className="truncate text-sm font-medium text-foreground">
                              {task.title}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Updated {formatRelativeTime(task.updatedAt)}
                              {task.assignee
                                ? ` · ${task.assignee.username}`
                                : " · Unassigned"}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <TaskPriorityBadge priority={task.priority} />
                            <TaskStatusBadge status={task.status} />
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Upcoming Deadlines</CardTitle>
                  <CardDescription>
                    Open tasks with scheduled due dates
                  </CardDescription>
                </div>
                <CalendarClock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {tasksQuery.isLoading ? (
                  <TableSkeleton rows={4} />
                ) : upcomingDeadlines.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    No open tasks have a due date scheduled.
                  </p>
                ) : (
                  <ul className="divide-y divide-border">
                    {upcomingDeadlines.map((task) => {
                      const overdue = isTaskOverdue(task.dueDate, task.status);
                      return (
                        <li key={task.id} className="py-3 first:pt-0 last:pb-0">
                          <Link
                            to={`/tasks/${task.id}`}
                            className="flex items-center justify-between gap-3 rounded-md p-1 transition-colors hover:bg-secondary/60"
                          >
                            <div className="min-w-0 space-y-1">
                              <p className="truncate text-sm font-medium text-foreground">
                                {task.title}
                              </p>
                              <p
                                className={
                                  overdue
                                    ? "flex items-center gap-1 text-xs font-medium text-destructive"
                                    : "text-xs text-muted-foreground"
                                }
                              >
                                {overdue && (
                                  <AlertCircle className="h-3.5 w-3.5" />
                                )}
                                Due {formatShortDate(task.dueDate)}
                              </p>
                            </div>
                            <TaskStatusBadge status={task.status} />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
