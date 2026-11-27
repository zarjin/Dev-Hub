import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckSquare,
  Columns3,
  List,
  Plus,
  Users,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { useAppSelector } from "@/app/hooks";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { TableSkeleton } from "@/components/feedback/LoadingSkeleton";
import { PageHeader } from "@/components/shared/PageHeader";
import { SearchInput } from "@/components/shared/SearchInput";
import {
  TaskPriorityBadge,
  TaskStatusBadge,
} from "@/components/shared/StatusBadge";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  TASK_PRIORITIES,
  TASK_PRIORITY_LABEL,
  TASK_STATUSES,
  TASK_STATUS_LABEL,
} from "@/constants/enums";
import { TaskFormDialog } from "@/features/tasks/TaskFormDialog";
import { useActiveOrganization } from "@/hooks/useActiveOrganization";
import { useManageableTeams } from "@/hooks/useManageableTeams";
import { formatShortDate, isTaskOverdue } from "@/lib/utils";
import {
  useGetAllTeamsQuery,
  useGetMyTasksQuery,
  useGetTasksQuery,
  useUpdateTaskStatusMutation,
} from "@/services/endpoints/devHubApi";
import type { Task, TaskPriority, TaskStatus } from "@/types/api.types";
import { normalizeApiError } from "@/utils/error";

const PRIORITY_RANK: Record<TaskPriority, number> = {
  URGENT: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

const PAGE_SIZE = 10;

export function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState<"list" | "board">("list");
  const [scope, setScope] = useState<"workspace" | "mine">("workspace");
  const [searchQuery, setSearchQuery] = useState(searchParams.get("q") ?? "");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [priorityFilter, setPriorityFilter] = useState<string>("ALL");
  const [teamFilter, setTeamFilter] = useState<string>("ALL");
  const [assigneeFilter, setAssigneeFilter] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<"updated" | "due" | "priority">(
    "updated",
  );
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  const user = useAppSelector((state) => state.auth.user);
  const {
    activeOrganization,
    members,
    canManageOrg,
    isLoading: orgsLoading,
  } = useActiveOrganization();

  const allTeamsQuery = useGetAllTeamsQuery();
  const orgTeams = useMemo(() => {
    const list = allTeamsQuery.data ?? [];
    if (!activeOrganization) return list;
    return list.filter((team) => team.organizationId === activeOrganization.id);
  }, [activeOrganization, allTeamsQuery.data]);

  const manageableTeams = useManageableTeams(orgTeams, canManageOrg);
  const canCreateTask = manageableTeams.length > 0;
  const manageableTeamIds = useMemo(
    () => new Set(manageableTeams.map((team) => team.id)),
    [manageableTeams],
  );
  const canChangeTaskStatus = (task: Task) =>
    manageableTeamIds.has(task.teamId) ||
    Boolean(user && task.assigneeId === user.id);

  const teamNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const team of allTeamsQuery.data ?? []) {
      map.set(team.id, team.name);
    }
    return map;
  }, [allTeamsQuery.data]);

  // Reset org-scoped filters when switching organizations
  useEffect(() => {
    setTeamFilter("ALL");
    setAssigneeFilter("ALL");
    setPage(1);
  }, [activeOrganization?.id]);

  useEffect(() => {
    const urlQuery = searchParams.get("q");
    if (urlQuery !== null) {
      setSearchQuery(urlQuery);
    }
    if (searchParams.get("new") === "1" && !allTeamsQuery.isLoading) {
      if (canCreateTask) {
        setCreateOpen(true);
      } else {
        const next = new URLSearchParams(searchParams);
        next.delete("new");
        setSearchParams(next, { replace: true });
      }
    }
  }, [allTeamsQuery.isLoading, canCreateTask, searchParams, setSearchParams]);

  const tasksQuery = useGetTasksQuery(undefined, {
    skip: scope !== "workspace",
  });
  const myTasksQuery = useGetMyTasksQuery(undefined, {
    skip: scope !== "mine",
  });
  const [updateTaskStatus] = useUpdateTaskStatusMutation();

  const activeQuery = scope === "workspace" ? tasksQuery : myTasksQuery;

  const orgTeamIdSet = useMemo(
    () => new Set(orgTeams.map((team) => team.id)),
    [orgTeams],
  );

  const filteredTasks = useMemo(() => {
    const rawTasks = activeQuery.data ?? [];
    const q = searchQuery.trim().toLowerCase();

    const list = rawTasks.filter((task) => {
      if (activeOrganization && !orgTeamIdSet.has(task.teamId)) return false;
      if (teamFilter !== "ALL" && task.teamId !== teamFilter) return false;
      if (statusFilter !== "ALL" && task.status !== statusFilter) return false;
      if (priorityFilter !== "ALL" && task.priority !== priorityFilter) {
        return false;
      }
      if (assigneeFilter === "UNASSIGNED" && task.assigneeId !== null) {
        return false;
      }
      if (
        assigneeFilter !== "ALL" &&
        assigneeFilter !== "UNASSIGNED" &&
        task.assigneeId !== assigneeFilter
      ) {
        return false;
      }
      if (
        q &&
        !task.title.toLowerCase().includes(q) &&
        !(task.description ?? "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "priority") {
        return PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
      }
      if (sortBy === "due") {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      }
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [
    activeOrganization,
    activeQuery.data,
    assigneeFilter,
    orgTeamIdSet,
    priorityFilter,
    searchQuery,
    sortBy,
    statusFilter,
    teamFilter,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedTasks = useMemo(
    () =>
      filteredTasks.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredTasks, safePage],
  );

  const handleCloseCreate = (open: boolean) => {
    setCreateOpen(open);
    if (!open && searchParams.get("new") === "1") {
      const next = new URLSearchParams(searchParams);
      next.delete("new");
      setSearchParams(next, { replace: true });
    }
  };

  const handleStatusChange = async (task: Task, newStatus: TaskStatus) => {
    if (task.status === newStatus) return;
    try {
      await updateTaskStatus({
        id: task.id,
        teamId: task.teamId,
        status: newStatus,
      }).unwrap();
      toast.success(`Moved "${task.title}" to ${TASK_STATUS_LABEL[newStatus]}`);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

  if (orgsLoading || allTeamsQuery.isLoading) {
    return <TableSkeleton rows={6} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tasks"
        description={
          activeOrganization
            ? `Tasks across teams in ${activeOrganization.name}`
            : "Engineering tasks across your teams"
        }
        actions={
          <div className="flex items-center gap-2">
            <Tabs
              value={viewMode}
              onValueChange={(value) => setViewMode(value as "list" | "board")}
            >
              <TabsList>
                <TabsTrigger value="list" aria-label="List view">
                  <List className="mr-1.5 h-3.5 w-3.5" />
                  List
                </TabsTrigger>
                <TabsTrigger value="board" aria-label="Kanban board view">
                  <Columns3 className="mr-1.5 h-3.5 w-3.5" />
                  Board
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {canCreateTask && (
              <Button onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" />
                New Task
              </Button>
            )}
          </div>
        }
      />

      {orgTeams.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No teams available for tasks"
          description="Tasks live inside teams. Create or join a team before creating tasks."
          action={
            <Button asChild>
              <Link to="/teams">Go to Teams</Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Tabs
                value={scope}
                onValueChange={(val) => {
                  setScope(val as "workspace" | "mine");
                  setPage(1);
                }}
              >
                <TabsList>
                  <TabsTrigger value="workspace">Workspace Tasks</TabsTrigger>
                  <TabsTrigger value="mine">Assigned to Me</TabsTrigger>
                </TabsList>
              </Tabs>

              <SearchInput
                value={searchQuery}
                onChange={(val) => {
                  setSearchQuery(val);
                  setPage(1);
                }}
                placeholder="Search title or description..."
                ariaLabel="Filter tasks"
                className="w-full sm:w-64"
              />
            </div>

            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <Select
                value={teamFilter}
                onValueChange={(v) => {
                  setTeamFilter(v);
                  setPage(1);
                }}
              >
                <SelectTrigger aria-label="Filter by team">
                  <SelectValue placeholder="All Teams" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Teams</SelectItem>
                  {orgTeams.map((team) => (
                    <SelectItem key={team.id} value={team.id}>
                      {team.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={statusFilter}
                onValueChange={(v) => {
                  setStatusFilter(v);
                  setPage(1);
                }}
              >
                <SelectTrigger aria-label="Filter by status">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Statuses</SelectItem>
                  {TASK_STATUSES.map((status) => (
                    <SelectItem key={status} value={status}>
                      {TASK_STATUS_LABEL[status]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={priorityFilter}
                onValueChange={(v) => {
                  setPriorityFilter(v);
                  setPage(1);
                }}
              >
                <SelectTrigger aria-label="Filter by priority">
                  <SelectValue placeholder="All Priorities" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Priorities</SelectItem>
                  {TASK_PRIORITIES.map((priority) => (
                    <SelectItem key={priority} value={priority}>
                      {TASK_PRIORITY_LABEL[priority]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="flex gap-2">
                <Select
                  value={assigneeFilter}
                  onValueChange={(v) => {
                    setAssigneeFilter(v);
                    setPage(1);
                  }}
                >
                  <SelectTrigger aria-label="Filter by assignee">
                    <SelectValue placeholder="All Assignees" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Assignees</SelectItem>
                    <SelectItem value="UNASSIGNED">Unassigned</SelectItem>
                    {members.map((member) => (
                      <SelectItem key={member.userId} value={member.userId}>
                        {member.user.username}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select
                  value={sortBy}
                  onValueChange={(v) =>
                    setSortBy(v as "updated" | "due" | "priority")
                  }
                >
                  <SelectTrigger aria-label="Sort tasks">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="updated">Sort: Updated</SelectItem>
                    <SelectItem value="due">Sort: Due Date</SelectItem>
                    <SelectItem value="priority">Sort: Priority</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {activeQuery.isLoading ? (
            <TableSkeleton rows={6} />
          ) : activeQuery.isError ? (
            <ErrorState
              message={normalizeApiError(activeQuery.error).message}
              onRetry={activeQuery.refetch}
            />
          ) : filteredTasks.length === 0 ? (
            <EmptyState
              icon={CheckSquare}
              title="No tasks match these filters"
              description={
                canCreateTask
                  ? "Create a new task or adjust your status, priority, team, or search filters."
                  : "Adjust your status, priority, team, or search filters."
              }
              action={
                canCreateTask && (
                  <Button onClick={() => setCreateOpen(true)}>
                    <Plus className="h-4 w-4" />
                    Create Task
                  </Button>
                )
              }
            />
          ) : viewMode === "list" ? (
            <Card>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border text-xs text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">Task</th>
                      <th className="px-4 py-3 font-medium">Team</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Priority</th>
                      <th className="px-4 py-3 font-medium">Assignee</th>
                      <th className="px-4 py-3 font-medium">Due</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {paginatedTasks.map((task) => {
                      const overdue = isTaskOverdue(task.dueDate, task.status);
                      return (
                        <tr
                          key={task.id}
                          className="transition-colors hover:bg-secondary/40"
                        >
                          <td className="px-4 py-3">
                            <Link
                              to={`/tasks/${task.id}`}
                              className="font-medium text-foreground hover:text-primary hover:underline"
                            >
                              {task.title}
                            </Link>
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">
                            {teamNameById.get(task.teamId) ?? "Team"}
                          </td>
                          <td className="px-4 py-3">
                            <TaskStatusBadge status={task.status} />
                          </td>
                          <td className="px-4 py-3">
                            <TaskPriorityBadge priority={task.priority} />
                          </td>
                          <td className="px-4 py-3">
                            {task.assignee ? (
                              <div className="flex items-center gap-2">
                                <UserAvatar
                                  name={
                                    task.assignee.fullname ||
                                    task.assignee.username
                                  }
                                  email={task.assignee.email}
                                  size="sm"
                                />
                                <span className="text-xs">
                                  {task.assignee.username}
                                </span>
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                Unassigned
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <span
                              className={
                                overdue
                                  ? "inline-flex items-center gap-1 font-medium text-destructive"
                                  : "text-muted-foreground"
                              }
                            >
                              {overdue && (
                                <AlertCircle className="h-3.5 w-3.5" />
                              )}
                              {formatShortDate(task.dueDate)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
                  <span>
                    Page {safePage} of {totalPages} ({filteredTasks.length}{" "}
                    tasks)
                  </span>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={safePage >= totalPages}
                      onClick={() =>
                        setPage((p) => Math.min(totalPages, p + 1))
                      }
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          ) : (
            <div className="grid gap-4 overflow-x-auto pb-2 md:grid-cols-3 xl:grid-cols-5">
              {TASK_STATUSES.map((status) => {
                const columnTasks = filteredTasks.filter(
                  (t) => t.status === status,
                );
                return (
                  <div
                    key={status}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (!draggedTaskId) return;
                      const dragged = filteredTasks.find(
                        (t) => t.id === draggedTaskId,
                      );
                      setDraggedTaskId(null);
                      if (dragged && canChangeTaskStatus(dragged)) {
                        void handleStatusChange(dragged, status);
                      }
                    }}
                    className="flex min-h-[340px] flex-col rounded-lg border border-border bg-muted/40 p-3"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <TaskStatusBadge status={status} />
                      <span className="text-xs font-medium text-muted-foreground">
                        {columnTasks.length}
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {columnTasks.map((task) => {
                        const canChangeStatus = canChangeTaskStatus(task);
                        return (
                          <Card
                            key={task.id}
                            draggable={canChangeStatus}
                            onDragStart={() => {
                              if (canChangeStatus) setDraggedTaskId(task.id);
                            }}
                            onDragEnd={() => setDraggedTaskId(null)}
                            className={
                              canChangeStatus
                                ? "cursor-grab active:cursor-grabbing"
                                : undefined
                            }
                          >
                            <CardContent className="space-y-2.5 p-3">
                              <Link
                                to={`/tasks/${task.id}`}
                                className="block text-sm font-medium text-foreground hover:text-primary hover:underline"
                              >
                                {task.title}
                              </Link>

                              <div className="flex flex-wrap items-center justify-between gap-1.5">
                                <TaskPriorityBadge priority={task.priority} />
                                <span className="text-[11px] text-muted-foreground">
                                  {teamNameById.get(task.teamId) ?? "Team"}
                                </span>
                              </div>

                              <div className="flex items-center justify-between gap-2 pt-1">
                                <span className="truncate text-xs text-muted-foreground">
                                  {task.assignee
                                    ? `@${task.assignee.username}`
                                    : "Unassigned"}
                                </span>
                                <Select
                                  value={task.status}
                                  disabled={!canChangeStatus}
                                  onValueChange={(next) =>
                                    void handleStatusChange(
                                      task,
                                      next as TaskStatus,
                                    )
                                  }
                                >
                                  <SelectTrigger
                                    aria-label={`Change status for ${task.title}`}
                                    title={
                                      canChangeStatus
                                        ? "Change task status"
                                        : "Only the assigned member, Team Leaders, or Org Owners/Admins can change status"
                                    }
                                    className="h-7 w-[112px] px-2 text-xs"
                                  >
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {TASK_STATUSES.map((st) => (
                                      <SelectItem key={st} value={st}>
                                        {TASK_STATUS_LABEL[st]}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {canCreateTask && (
        <TaskFormDialog
          open={createOpen}
          onOpenChange={handleCloseCreate}
          teams={manageableTeams}
          defaultTeamId={
            teamFilter !== "ALL" &&
            manageableTeams.some((t) => t.id === teamFilter)
              ? teamFilter
              : manageableTeams[0]?.id
          }
        />
      )}
    </div>
  );
}
