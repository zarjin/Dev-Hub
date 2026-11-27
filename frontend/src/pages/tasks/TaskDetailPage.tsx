import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Pencil,
  Trash2,
  Users,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { useAppSelector } from "@/app/hooks";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { ErrorState } from "@/components/feedback/ErrorState";
import { TableSkeleton } from "@/components/feedback/LoadingSkeleton";
import { PageHeader } from "@/components/shared/PageHeader";
import {
  TaskPriorityBadge,
  TaskStatusBadge,
} from "@/components/shared/StatusBadge";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  TASK_PRIORITIES,
  TASK_PRIORITY_LABEL,
  TASK_STATUSES,
  TASK_STATUS_LABEL,
} from "@/constants/enums";
import { TaskFormDialog } from "@/features/tasks/TaskFormDialog";
import { formatRelativeTime, formatShortDate, isTaskOverdue } from "@/lib/utils";
import {
  useDeleteTaskMutation,
  useGetOrganizationByIdQuery,
  useGetOrganizationMembersQuery,
  useGetTaskByIdQuery,
  useGetTeamByIdQuery,
  useGetTeamMembersQuery,
  useUpdateTaskMutation,
  useUpdateTaskStatusMutation,
} from "@/services/endpoints/devHubApi";
import type { TaskPriority, TaskStatus } from "@/types/api.types";
import { normalizeApiError } from "@/utils/error";

export function TaskDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const taskQuery = useGetTaskByIdQuery(id, { skip: !id });
  const task = taskQuery.data;

  const teamQuery = useGetTeamByIdQuery(task?.teamId ?? "", {
    skip: !task?.teamId,
  });
  const team = teamQuery.data;

  const orgQuery = useGetOrganizationByIdQuery(team?.organizationId ?? "", {
    skip: !team?.organizationId,
  });
  const orgMembersQuery = useGetOrganizationMembersQuery(
    team?.organizationId ?? "",
    { skip: !team?.organizationId },
  );
  const teamMembersQuery = useGetTeamMembersQuery(task?.teamId ?? "", {
    skip: !task?.teamId,
  });

  const [updateTaskStatus, { isLoading: isUpdatingStatus }] =
    useUpdateTaskStatusMutation();
  const [updateTask, { isLoading: isUpdatingTask }] = useUpdateTaskMutation();
  const [deleteTask, { isLoading: isDeleting }] = useDeleteTaskMutation();

  const canManageTask = useMemo(() => {
    if (!user) return false;
    const orgRole = orgMembersQuery.data?.find(
      (m) => m.userId === user.id,
    )?.role;
    const teamRole = teamMembersQuery.data?.find(
      (m) => m.userId === user.id,
    )?.role;
    return orgRole === "OWNER" || orgRole === "ADMIN" || teamRole === "LEADER";
  }, [orgMembersQuery.data, teamMembersQuery.data, user]);

  const canChangeStatus = useMemo(
    () => canManageTask || Boolean(user && task?.assigneeId === user.id),
    [canManageTask, task?.assigneeId, user],
  );

  const handleStatusChange = async (status: TaskStatus) => {
    if (!task) return;
    try {
      await updateTaskStatus({
        id: task.id,
        teamId: task.teamId,
        status,
      }).unwrap();
      toast.success(`Status updated to ${TASK_STATUS_LABEL[status]}`);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

  const handlePriorityChange = async (priority: TaskPriority) => {
    if (!task) return;
    try {
      await updateTask({
        id: task.id,
        teamId: task.teamId,
        priority,
      }).unwrap();
      toast.success(`Priority updated to ${TASK_PRIORITY_LABEL[priority]}`);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

  const handleDelete = async () => {
    if (!task) return;
    try {
      await deleteTask({ id: task.id, teamId: task.teamId }).unwrap();
      toast.success("Task deleted");
      navigate("/tasks", { replace: true });
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

  if (taskQuery.isLoading) {
    return <TableSkeleton rows={5} />;
  }

  if (taskQuery.isError || !task) {
    return (
      <ErrorState
        message={normalizeApiError(taskQuery.error).message}
        onRetry={taskQuery.refetch}
      />
    );
  }

  const overdue = isTaskOverdue(task.dueDate, task.status);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/tasks">
            <ArrowLeft className="h-4 w-4" />
            Back to Tasks
          </Link>
        </Button>
      </div>

      <PageHeader
        title={task.title}
        description={`Updated ${formatRelativeTime(task.updatedAt)}`}
        actions={
          <>
            <TaskPriorityBadge priority={task.priority} />
            <TaskStatusBadge status={task.status} />
            {canManageTask && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setEditOpen(true)}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setDeleteOpen(true)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </Button>
              </>
            )}
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Description</CardTitle>
            <CardDescription>Task scope and implementation notes</CardDescription>
          </CardHeader>
          <CardContent>
            {task.description ? (
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                {task.description}
              </p>
            ) : (
              <p className="text-sm italic text-muted-foreground">
                No description provided for this task.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select
                value={task.status}
                disabled={!canChangeStatus || isUpdatingStatus}
                onValueChange={(val) => void handleStatusChange(val as TaskStatus)}
              >
                <SelectTrigger aria-label="Task status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TASK_STATUSES.map((status) => (
                    <SelectItem key={status} value={status}>
                      {TASK_STATUS_LABEL[status]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!canChangeStatus && (
                <p className="text-[11px] text-muted-foreground">
                  Only the assigned member, Team Leaders, or Organization
                  Owners/Admins can change task status.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select
                value={task.priority}
                disabled={!canManageTask || isUpdatingTask}
                onValueChange={(val) =>
                  void handlePriorityChange(val as TaskPriority)
                }
              >
                <SelectTrigger aria-label="Task priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TASK_PRIORITIES.map((priority) => (
                    <SelectItem key={priority} value={priority}>
                      {TASK_PRIORITY_LABEL[priority]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!canManageTask && (
                <p className="text-[11px] text-muted-foreground">
                  Only Team Leaders and Organization Owners/Admins can change
                  priority or edit task details.
                </p>
              )}
            </div>

            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">
                Assignee
              </p>
              {task.assignee ? (
                <div className="flex items-center gap-2 pt-0.5">
                  <UserAvatar
                    name={task.assignee.fullname || task.assignee.username}
                    email={task.assignee.email}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {task.assignee.fullname || task.assignee.username}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      @{task.assignee.username}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Unassigned</p>
              )}
            </div>

            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">Team</p>
              {team ? (
                <Link
                  to={`/teams/${team.id}`}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                >
                  <Users className="h-3.5 w-3.5" />
                  {team.name}
                </Link>
              ) : (
                <p className="text-sm text-muted-foreground">{task.teamId}</p>
              )}
            </div>

            {orgQuery.data && (
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Organization
                </p>
                <Link
                  to={`/organizations/${orgQuery.data.id}`}
                  className="text-sm font-medium text-primary hover:underline"
                >
                  {orgQuery.data.name}
                </Link>
              </div>
            )}

            <div className="space-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
              <p className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                <span className={overdue ? "font-medium text-destructive" : ""}>
                  Due: {formatShortDate(task.dueDate)}
                  {overdue && (
                    <AlertCircle className="ml-1 inline h-3.5 w-3.5" />
                  )}
                </span>
              </p>
              <p>Created: {formatShortDate(task.createdAt)}</p>
              <p>Updated: {formatShortDate(task.updatedAt)}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {team && (
        <TaskFormDialog
          open={editOpen}
          onOpenChange={setEditOpen}
          teams={[team]}
          task={task}
        />
      )}

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete Task"
        description={`Permanently delete "${task.title}"? This action cannot be undone.`}
        confirmLabel="Delete Task"
        isLoading={isDeleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
