import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  CheckSquare,
  LogOut,
  Plus,
  ShieldAlert,
  Trash2,
  UserPlus,
} from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { useAppSelector } from "@/app/hooks";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { TableSkeleton } from "@/components/feedback/LoadingSkeleton";
import { PageHeader } from "@/components/shared/PageHeader";
import {
  TaskPriorityBadge,
  TaskStatusBadge,
  TeamRoleBadge,
  UserRoleBadge,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { TaskFormDialog } from "@/features/tasks/TaskFormDialog";
import { formatShortDate } from "@/lib/utils";
import {
  addTeamMemberSchema,
  teamSchema,
  type AddTeamMemberValues,
  type TeamFormValues,
} from "@/schemas/team.schema";
import {
  useAddTeamMemberMutation,
  useDeleteTeamMutation,
  useGetOrganizationMembersQuery,
  useGetTasksByTeamQuery,
  useGetTeamByIdQuery,
  useGetTeamMembersQuery,
  useRemoveTeamMemberMutation,
  useUpdateTeamMutation,
} from "@/services/endpoints/devHubApi";
import type { TeamMember } from "@/types/api.types";
import { normalizeApiError } from "@/utils/error";

export function TeamDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);

  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [deleteTeamOpen, setDeleteTeamOpen] = useState(false);
  const [leaveTeamOpen, setLeaveTeamOpen] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<TeamMember | null>(null);

  const teamQuery = useGetTeamByIdQuery(id, { skip: !id });
  const teamMembersQuery = useGetTeamMembersQuery(id, { skip: !id });
  const orgMembersQuery = useGetOrganizationMembersQuery(
    teamQuery.data?.organizationId ?? "",
    { skip: !teamQuery.data?.organizationId },
  );
  const tasksQuery = useGetTasksByTeamQuery({ teamId: id }, { skip: !id });

  const [updateTeam, { isLoading: isUpdating }] = useUpdateTeamMutation();
  const [deleteTeam, { isLoading: isDeleting }] = useDeleteTeamMutation();
  const [addTeamMember, { isLoading: isAddingMember }] =
    useAddTeamMemberMutation();
  const [removeTeamMember, { isLoading: isRemovingMember }] =
    useRemoveTeamMemberMutation();

  const team = teamQuery.data;
  const teamMembers = useMemo(
    () => teamMembersQuery.data ?? [],
    [teamMembersQuery.data],
  );
  const orgMembers = useMemo(
    () => orgMembersQuery.data ?? [],
    [orgMembersQuery.data],
  );

  const myOrgRole = useMemo(
    () => orgMembers.find((m) => m.userId === user?.id)?.role ?? null,
    [orgMembers, user?.id],
  );
  const myTeamMembership = useMemo(
    () => teamMembers.find((m) => m.userId === user?.id) ?? null,
    [teamMembers, user?.id],
  );

  const isOrgManager = myOrgRole === "OWNER" || myOrgRole === "ADMIN";
  const isTeamLeader = myTeamMembership?.role === "LEADER";
  const canManageTeam = isOrgManager || isTeamLeader;

  const availableOrgMembers = useMemo(() => {
    const existingIds = new Set(teamMembers.map((m) => m.userId));
    return orgMembers.filter((m) => !existingIds.has(m.userId));
  }, [orgMembers, teamMembers]);

  const editForm = useForm<TeamFormValues>({
    resolver: zodResolver(teamSchema),
    defaultValues: {
      name: team?.name ?? "",
      description: team?.description ?? "",
    },
  });

  useEffect(() => {
    if (team) {
      editForm.reset({
        name: team.name,
        description: team.description ?? "",
      });
    }
  }, [editForm, team]);

  const addMemberForm = useForm<AddTeamMemberValues>({
    resolver: zodResolver(addTeamMemberSchema),
    defaultValues: { userId: "", role: "MEMBER" },
  });

  const onUpdateTeam = async (values: TeamFormValues) => {
    if (!team) return;
    try {
      await updateTeam({
        id: team.id,
        organizationId: team.organizationId,
        name: values.name,
        description: values.description?.trim() || null,
      }).unwrap();
      toast.success("Team updated");
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

  const onDeleteTeam = async () => {
    if (!team) return;
    try {
      await deleteTeam({
        id: team.id,
        organizationId: team.organizationId,
      }).unwrap();
      toast.success(`Deleted team "${team.name}"`);
      navigate("/teams", { replace: true });
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

  const onAddMember = async (values: AddTeamMemberValues) => {
    if (!team) return;
    try {
      await addTeamMember({
        teamId: team.id,
        userId: values.userId,
        role: values.role,
      }).unwrap();
      toast.success("Member added to team");
      addMemberForm.reset({ userId: "", role: "MEMBER" });
      setAddMemberOpen(false);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

  const onRemoveMember = async () => {
    if (!team || !memberToRemove) return;
    try {
      await removeTeamMember({
        teamId: team.id,
        userId: memberToRemove.userId,
      }).unwrap();
      toast.success(`Removed ${memberToRemove.user.username} from team`);
      setMemberToRemove(null);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

  const onLeaveTeam = async () => {
    if (!team) return;
    try {
      await removeTeamMember({ teamId: team.id }).unwrap();
      toast.success(`You left ${team.name}`);
      setLeaveTeamOpen(false);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

  if (teamQuery.isLoading) {
    return <TableSkeleton rows={5} />;
  }

  if (teamQuery.isError || !team) {
    return (
      <ErrorState
        message={normalizeApiError(teamQuery.error).message}
        onRetry={teamQuery.refetch}
      />
    );
  }

  const tasksError = tasksQuery.isError
    ? normalizeApiError(tasksQuery.error)
    : null;
  const tasks = tasksQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/teams">
            <ArrowLeft className="h-4 w-4" />
            Back to Teams
          </Link>
        </Button>
      </div>

      <PageHeader
        title={team.name}
        description={team.description || "Engineering team workspace"}
        actions={
          <>
            {myTeamMembership && (
              <TeamRoleBadge role={myTeamMembership.role} />
            )}
            {canManageTeam && (
              <Button size="sm" onClick={() => setCreateTaskOpen(true)}>
                <Plus className="h-4 w-4" />
                New Task
              </Button>
            )}
          </>
        }
      />

      <Tabs defaultValue="tasks">
        <TabsList>
          <TabsTrigger value="tasks">Tasks ({tasks.length})</TabsTrigger>
          <TabsTrigger value="members">
            Members ({teamMembers.length})
          </TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="tasks" className="space-y-4">
          {tasksQuery.isLoading ? (
            <TableSkeleton rows={4} />
          ) : tasksError ? (
            tasksError.status === 403 ? (
              <EmptyState
                icon={ShieldAlert}
                title="Team membership required"
                description="Only members of this team or organization Owners/Admins can view and manage this team's tasks."
              />
            ) : (
              <ErrorState
                message={tasksError.message}
                onRetry={tasksQuery.refetch}
              />
            )
          ) : tasks.length === 0 ? (
            <EmptyState
              icon={CheckSquare}
              title="No tasks in this team"
              description={
                canManageTeam
                  ? "Create a task to start tracking work for this team."
                  : "Tasks created by Team Leaders or Organization Owners/Admins will appear here."
              }
              action={
                canManageTeam && (
                  <Button onClick={() => setCreateTaskOpen(true)}>
                    <Plus className="h-4 w-4" />
                    Create Task
                  </Button>
                )
              }
            />
          ) : (
            <Card>
              <div className="divide-y divide-border">
                {tasks.map((task) => (
                  <Link
                    key={task.id}
                    to={`/tasks/${task.id}`}
                    className="flex flex-col justify-between gap-3 p-4 transition-colors hover:bg-secondary/50 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="truncate font-medium text-foreground">
                        {task.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {task.assignee
                          ? `Assigned to ${task.assignee.username}`
                          : "Unassigned"}
                        {task.dueDate
                          ? ` · Due ${formatShortDate(task.dueDate)}`
                          : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <TaskPriorityBadge priority={task.priority} />
                      <TaskStatusBadge status={task.status} />
                    </div>
                  </Link>
                ))}
              </div>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="members" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              Members assigned to {team.name}.
            </p>
            <div className="flex items-center gap-2">
              {canManageTeam && (
                <Button size="sm" onClick={() => setAddMemberOpen(true)}>
                  <UserPlus className="h-4 w-4" />
                  Add Member
                </Button>
              )}
              {myTeamMembership && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setLeaveTeamOpen(true)}
                >
                  <LogOut className="h-4 w-4" />
                  Leave Team
                </Button>
              )}
            </div>
          </div>

          {teamMembersQuery.isLoading ? (
            <TableSkeleton rows={4} />
          ) : teamMembers.length === 0 ? (
            <EmptyState
              icon={UserPlus}
              title="No team members yet"
              description="Add members from your organization to collaborate in this team."
              action={
                canManageTeam && (
                  <Button onClick={() => setAddMemberOpen(true)}>
                    <UserPlus className="h-4 w-4" />
                    Add Member
                  </Button>
                )
              }
            />
          ) : (
            <Card>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border text-xs text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">Member</th>
                      <th className="px-4 py-3 font-medium">Team Role</th>
                      <th className="px-4 py-3 font-medium">Specialty</th>
                      <th className="px-4 py-3 font-medium">Joined</th>
                      <th className="px-4 py-3 text-right font-medium">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {teamMembers.map((member) => (
                      <tr key={member.id}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <UserAvatar
                              name={
                                member.user.fullname || member.user.username
                              }
                              email={member.user.email}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <p className="truncate font-medium">
                                {member.user.fullname || member.user.username}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">
                                @{member.user.username} · {member.user.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <TeamRoleBadge role={member.role} />
                        </td>
                        <td className="px-4 py-3">
                          <UserRoleBadge role={member.user.role} />
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {formatShortDate(member.joinedAt)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {canManageTeam && member.userId !== user?.id && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive hover:text-destructive"
                              onClick={() => setMemberToRemove(member)}
                            >
                              <Trash2 className="h-4 w-4" />
                              Remove
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="settings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Team Settings</CardTitle>
              <CardDescription>
                {canManageTeam
                  ? "Update this team's name and description."
                  : "Only Team Leaders and organization Owners/Admins can update team settings."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={editForm.handleSubmit(onUpdateTeam)}
                className="max-w-lg space-y-4"
              >
                <div className="space-y-1.5">
                  <Label htmlFor="edit-team-name">Name</Label>
                  <Input
                    id="edit-team-name"
                    disabled={!canManageTeam}
                    {...editForm.register("name")}
                  />
                  {editForm.formState.errors.name && (
                    <p className="text-xs text-destructive">
                      {editForm.formState.errors.name.message}
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-team-desc">Description</Label>
                  <Textarea
                    id="edit-team-desc"
                    disabled={!canManageTeam}
                    {...editForm.register("description")}
                  />
                </div>
                {canManageTeam && (
                  <Button type="submit" disabled={isUpdating}>
                    {isUpdating ? "Saving..." : "Save Changes"}
                  </Button>
                )}
              </form>
            </CardContent>
          </Card>

          {canManageTeam && (
            <Card className="border-destructive/30">
              <CardHeader>
                <CardTitle className="text-destructive">Danger Zone</CardTitle>
                <CardDescription>
                  Deleting this team permanently removes all tasks inside it.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  variant="destructive"
                  onClick={() => setDeleteTeamOpen(true)}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete Team
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Add Team Member */}
      <Dialog open={addMemberOpen} onOpenChange={setAddMemberOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Team Member</DialogTitle>
            <DialogDescription>
              Select an organization member to add to {team.name}.
            </DialogDescription>
          </DialogHeader>
          {availableOrgMembers.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">
              Every member of the organization is already in this team. Invite
              new people to the organization first.
            </p>
          ) : (
            <form
              onSubmit={addMemberForm.handleSubmit(onAddMember)}
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <Label>Organization Member</Label>
                <Controller
                  control={addMemberForm.control}
                  name="userId"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose a member" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableOrgMembers.map((member) => (
                          <SelectItem key={member.userId} value={member.userId}>
                            {member.user.fullname || member.user.username} (@
                            {member.user.username})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {addMemberForm.formState.errors.userId && (
                  <p className="text-xs text-destructive">
                    {addMemberForm.formState.errors.userId.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Team Role</Label>
                <Controller
                  control={addMemberForm.control}
                  name="role"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="MEMBER">Member</SelectItem>
                        <SelectItem value="LEADER">Leader</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAddMemberOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isAddingMember}>
                  {isAddingMember ? "Adding..." : "Add to Team"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <TaskFormDialog
        open={createTaskOpen}
        onOpenChange={setCreateTaskOpen}
        teams={[team]}
        defaultTeamId={team.id}
      />

      <ConfirmDialog
        open={Boolean(memberToRemove)}
        onOpenChange={(open) => !open && setMemberToRemove(null)}
        title="Remove Team Member"
        description={`Remove ${memberToRemove?.user.username ?? "this member"} from ${team.name}?`}
        confirmLabel="Remove"
        isLoading={isRemovingMember}
        onConfirm={onRemoveMember}
      />

      <ConfirmDialog
        open={leaveTeamOpen}
        onOpenChange={setLeaveTeamOpen}
        title="Leave Team"
        description={`Leave ${team.name}?`}
        confirmLabel="Leave Team"
        isLoading={isRemovingMember}
        onConfirm={onLeaveTeam}
      />

      <ConfirmDialog
        open={deleteTeamOpen}
        onOpenChange={setDeleteTeamOpen}
        title="Delete Team"
        description={`Permanently delete "${team.name}" and all of its tasks?`}
        confirmLabel="Delete Team"
        isLoading={isDeleting}
        onConfirm={onDeleteTeam}
      />
    </div>
  );
}
