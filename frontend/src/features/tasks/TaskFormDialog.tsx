import { useEffect, useMemo } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  TASK_PRIORITIES,
  TASK_PRIORITY_LABEL,
  TASK_STATUSES,
  TASK_STATUS_LABEL,
} from "@/constants/enums";
import {
  taskFormSchema,
  type TaskFormValues,
} from "@/schemas/workspace.schema";
import {
  useCreateTaskMutation,
  useGetOrganizationMembersQuery,
  useUpdateTaskMutation,
} from "@/services/endpoints/devHubApi";
import type { Task, Team } from "@/types/api.types";
import { normalizeApiError } from "@/utils/error";

const UNASSIGNED_VALUE = "__unassigned__";

interface TaskFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teams: Team[];
  defaultTeamId?: string;
  task?: Task;
}

const toDateInputValue = (iso?: string | null): string => {
  if (!iso) return "";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
};

export function TaskFormDialog({
  open,
  onOpenChange,
  teams,
  defaultTeamId,
  task,
}: TaskFormDialogProps) {
  const isEditing = Boolean(task);

  const [createTask, { isLoading: isCreating }] = useCreateTaskMutation();
  const [updateTask, { isLoading: isUpdating }] = useUpdateTaskMutation();

  const initialTeamId = task?.teamId ?? defaultTeamId ?? teams[0]?.id ?? "";

  const form = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      title: task?.title ?? "",
      description: task?.description ?? "",
      status: task?.status ?? "TODO",
      priority: task?.priority ?? "MEDIUM",
      teamId: initialTeamId,
      assigneeId: task?.assigneeId ?? UNASSIGNED_VALUE,
      dueDate: toDateInputValue(task?.dueDate),
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      title: task?.title ?? "",
      description: task?.description ?? "",
      status: task?.status ?? "TODO",
      priority: task?.priority ?? "MEDIUM",
      teamId: task?.teamId ?? defaultTeamId ?? teams[0]?.id ?? "",
      assigneeId: task?.assigneeId ?? UNASSIGNED_VALUE,
      dueDate: toDateInputValue(task?.dueDate),
    });
  }, [defaultTeamId, form, open, task, teams]);

  const watchedTeamId = form.watch("teamId");
  const selectedTeam = useMemo(
    () => teams.find((t) => t.id === watchedTeamId),
    [teams, watchedTeamId],
  );

  const orgMembersQuery = useGetOrganizationMembersQuery(
    selectedTeam?.organizationId ?? "",
    { skip: !selectedTeam?.organizationId || !open },
  );

  const onSubmit = async (values: TaskFormValues) => {
    const normalizedAssigneeId =
      values.assigneeId && values.assigneeId !== UNASSIGNED_VALUE
        ? values.assigneeId
        : null;
    const normalizedDueDate =
      values.dueDate && values.dueDate.trim().length > 0
        ? new Date(`${values.dueDate}T12:00:00.000Z`).toISOString()
        : null;

    try {
      if (isEditing && task) {
        await updateTask({
          id: task.id,
          teamId: task.teamId,
          title: values.title,
          description: values.description?.trim() || null,
          status: values.status,
          priority: values.priority,
          assigneeId: normalizedAssigneeId,
          dueDate: normalizedDueDate,
        }).unwrap();
        toast.success("Task updated");
      } else {
        await createTask({
          title: values.title,
          description: values.description?.trim() || undefined,
          status: values.status,
          priority: values.priority,
          teamId: values.teamId,
          assigneeId: normalizedAssigneeId,
          dueDate: normalizedDueDate,
        }).unwrap();
        toast.success("Task created");
      }
      onOpenChange(false);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

  const isSubmitting = isCreating || isUpdating;
  const members = orgMembersQuery.data ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Task" : "Create Task"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update task details, priority, status, assignee, or due date."
              : "Create a tracked engineering task inside a team."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="task-title">Title</Label>
            <Input
              id="task-title"
              placeholder="Implement OAuth refresh interceptor"
              {...form.register("title")}
            />
            {form.formState.errors.title && (
              <p className="text-xs text-destructive">
                {form.formState.errors.title.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="task-description">Description (optional)</Label>
            <Textarea
              id="task-description"
              placeholder="Acceptance criteria, edge cases, and links..."
              {...form.register("description")}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Team</Label>
              <Controller
                control={form.control}
                name="teamId"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(val) => {
                      field.onChange(val);
                      form.setValue("assigneeId", UNASSIGNED_VALUE);
                    }}
                    disabled={isEditing || teams.length <= 1}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select team" />
                    </SelectTrigger>
                    <SelectContent>
                      {teams.map((team) => (
                        <SelectItem key={team.id} value={team.id}>
                          {team.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {form.formState.errors.teamId && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.teamId.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Assignee</Label>
              <Controller
                control={form.control}
                name="assigneeId"
                render={({ field }) => (
                  <Select
                    value={field.value || UNASSIGNED_VALUE}
                    onValueChange={field.onChange}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Unassigned" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={UNASSIGNED_VALUE}>
                        Unassigned
                      </SelectItem>
                      {members.map((member) => (
                        <SelectItem key={member.userId} value={member.userId}>
                          {member.user.fullname || member.user.username} (@
                          {member.user.username})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Controller
                control={form.control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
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
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Controller
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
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
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="task-due-date">Due Date</Label>
              <Input
                id="task-due-date"
                type="date"
                {...form.register("dueDate")}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? isEditing
                  ? "Saving..."
                  : "Creating..."
                : isEditing
                  ? "Save Task"
                  : "Create Task"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
