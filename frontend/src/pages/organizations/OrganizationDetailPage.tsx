import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  Check,
  LogOut,
  MailPlus,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { TableSkeleton } from "@/components/feedback/LoadingSkeleton";
import { PageHeader } from "@/components/shared/PageHeader";
import {
  InvitationStatusBadge,
  OrgRoleBadge,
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
import { setActiveOrganizationId } from "@/features/workspace/workspaceSlice";
import { formatShortDate } from "@/lib/utils";
import {
  addOrganizationMemberSchema,
  organizationSchema,
  type AddOrganizationMemberValues,
  type OrganizationFormValues,
} from "@/schemas/organization.schema";
import { teamSchema, type TeamFormValues } from "@/schemas/team.schema";
import {
  createInvitationSchema,
  type CreateInvitationValues,
} from "@/schemas/workspace.schema";
import {
  useAddOrganizationMemberMutation,
  useCreateInvitationMutation,
  useCreateTeamMutation,
  useDeleteOrganizationMutation,
  useGetOrganizationByIdQuery,
  useGetOrganizationInvitationsQuery,
  useGetOrganizationMembersQuery,
  useGetTeamsByOrganizationQuery,
  useRemoveOrganizationMemberMutation,
  useRevokeInvitationMutation,
  useSearchUsersQuery,
  useUpdateOrganizationMutation,
} from "@/services/endpoints/devHubApi";
import type { OrganizationMember } from "@/types/api.types";
import { normalizeApiError } from "@/utils/error";

export function OrganizationDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const activeOrgId = useAppSelector(
    (state) => state.workspace.activeOrganizationId,
  );

  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [userSearchText, setUserSearchText] = useState("");
  const [debouncedUserSearch, setDebouncedUserSearch] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [createTeamOpen, setCreateTeamOpen] = useState(false);
  const [deleteOrgOpen, setDeleteOrgOpen] = useState(false);
  const [leaveOrgOpen, setLeaveOrgOpen] = useState(false);
  const [memberToRemove, setMemberToRemove] =
    useState<OrganizationMember | null>(null);
  const [inviteToRevoke, setInviteToRevoke] = useState<string | null>(null);

  const orgQuery = useGetOrganizationByIdQuery(id, { skip: !id });
  const membersQuery = useGetOrganizationMembersQuery(id, { skip: !id });
  const teamsQuery = useGetTeamsByOrganizationQuery(id, { skip: !id });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedUserSearch(userSearchText.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [userSearchText]);

  const userSearchQuery = useSearchUsersQuery(debouncedUserSearch, {
    skip: !addMemberOpen || debouncedUserSearch.length < 2,
  });

  const myMembership = useMemo(
    () => membersQuery.data?.find((m) => m.userId === user?.id) ?? null,
    [membersQuery.data, user?.id],
  );
  const myRole = myMembership?.role ?? null;
  const isOwner = myRole === "OWNER";
  const canManageOrg = myRole === "OWNER" || myRole === "ADMIN";
  const ownerCount = useMemo(
    () =>
      (membersQuery.data ?? []).filter((member) => member.role === "OWNER")
        .length,
    [membersQuery.data],
  );

  const invitationsQuery = useGetOrganizationInvitationsQuery(
    { organizationId: id },
    { skip: !id || !canManageOrg },
  );

  const [updateOrg, { isLoading: isUpdatingOrg }] =
    useUpdateOrganizationMutation();
  const [deleteOrg, { isLoading: isDeletingOrg }] =
    useDeleteOrganizationMutation();
  const [addMember, { isLoading: isAddingMember }] =
    useAddOrganizationMemberMutation();
  const [removeMember, { isLoading: isRemovingMember }] =
    useRemoveOrganizationMemberMutation();
  const [createTeam, { isLoading: isCreatingTeam }] = useCreateTeamMutation();
  const [createInvitation, { isLoading: isInviting }] =
    useCreateInvitationMutation();
  const [revokeInvitation, { isLoading: isRevoking }] =
    useRevokeInvitationMutation();

  const editForm = useForm<OrganizationFormValues>({
    resolver: zodResolver(organizationSchema),
    defaultValues: {
      name: orgQuery.data?.name ?? "",
      description: orgQuery.data?.description ?? "",
    },
  });

  useEffect(() => {
    if (orgQuery.data) {
      editForm.reset({
        name: orgQuery.data.name,
        description: orgQuery.data.description ?? "",
      });
    }
  }, [editForm, orgQuery.data]);

  const addMemberForm = useForm<AddOrganizationMemberValues>({
    resolver: zodResolver(addOrganizationMemberSchema),
    defaultValues: { userId: "", role: "MEMBER" },
  });

  const teamForm = useForm<TeamFormValues>({
    resolver: zodResolver(teamSchema),
    defaultValues: { name: "", description: "" },
  });

  const inviteForm = useForm<CreateInvitationValues>({
    resolver: zodResolver(createInvitationSchema),
    defaultValues: {
      email: "",
      organizationId: id,
      role: "MEMBER",
      expiresInDays: 7,
    },
  });

  useEffect(() => {
    inviteForm.setValue("organizationId", id);
  }, [id, inviteForm]);

  const onUpdateOrg = async (values: OrganizationFormValues) => {
    try {
      await updateOrg({
        id,
        name: values.name,
        description: values.description?.trim() || null,
      }).unwrap();
      toast.success("Organization updated");
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

  const onDeleteOrg = async () => {
    try {
      await deleteOrg(id).unwrap();
      if (activeOrgId === id) {
        dispatch(setActiveOrganizationId(null));
      }
      toast.success("Organization deleted");
      navigate("/organizations", { replace: true });
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

  const onAddMember = async (values: AddOrganizationMemberValues) => {
    try {
      await addMember({
        organizationId: id,
        userId: values.userId,
        role: values.role,
      }).unwrap();
      toast.success("Member added to organization");
      addMemberForm.reset({ userId: "", role: "MEMBER" });
      setUserSearchText("");
      setDebouncedUserSearch("");
      setAddMemberOpen(false);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

  const onRemoveMember = async () => {
    if (!memberToRemove) return;
    try {
      await removeMember({
        organizationId: id,
        userId: memberToRemove.userId,
      }).unwrap();
      toast.success(`Removed ${memberToRemove.user.username}`);
      setMemberToRemove(null);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

  const onLeaveOrg = async () => {
    try {
      await removeMember({ organizationId: id }).unwrap();
      if (activeOrgId === id) {
        dispatch(setActiveOrganizationId(null));
      }
      toast.success("You left the organization");
      navigate("/organizations", { replace: true });
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

  const onCreateTeam = async (values: TeamFormValues) => {
    try {
      await createTeam({
        organizationId: id,
        name: values.name,
        description: values.description?.trim() || undefined,
      }).unwrap();
      toast.success(`Team "${values.name}" created`);
      teamForm.reset();
      setCreateTeamOpen(false);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

  const onSendInvite = async (values: CreateInvitationValues) => {
    try {
      await createInvitation({ ...values, organizationId: id }).unwrap();
      toast.success(`Invitation sent to ${values.email}`);
      inviteForm.reset({
        email: "",
        organizationId: id,
        role: "MEMBER",
        expiresInDays: 7,
      });
      setInviteOpen(false);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

  const onRevokeInvite = async () => {
    if (!inviteToRevoke) return;
    try {
      await revokeInvitation({ id: inviteToRevoke, organizationId: id }).unwrap();
      toast.success("Invitation revoked");
      setInviteToRevoke(null);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

  if (orgQuery.isLoading) {
    return <TableSkeleton rows={6} />;
  }

  if (orgQuery.isError || !orgQuery.data) {
    return (
      <ErrorState
        message={normalizeApiError(orgQuery.error).message}
        onRetry={orgQuery.refetch}
      />
    );
  }

  const org = orgQuery.data;
  const members = membersQuery.data ?? [];
  const teams = teamsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/organizations">
            <ArrowLeft className="h-4 w-4" />
            Back to Organizations
          </Link>
        </Button>
      </div>

      <PageHeader
        title={org.name}
        description={org.description || "Organization workspace"}
        actions={
          <>
            {myRole && <OrgRoleBadge role={myRole} />}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                dispatch(setActiveOrganizationId(org.id));
                toast.success(`Active workspace set to "${org.name}"`);
              }}
              disabled={activeOrgId === org.id}
            >
              {activeOrgId === org.id ? "Active Workspace" : "Set Active"}
            </Button>
            {canManageOrg && (
              <Button size="sm" onClick={() => setInviteOpen(true)}>
                <MailPlus className="h-4 w-4" />
                Invite Member
              </Button>
            )}
          </>
        }
      />

      <Tabs defaultValue="teams">
        <TabsList>
          <TabsTrigger value="teams">Teams ({teams.length})</TabsTrigger>
          <TabsTrigger value="members">Members ({members.length})</TabsTrigger>
          <TabsTrigger value="invitations">Invitations</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="teams" className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Engineering teams inside {org.name}.
            </p>
            {canManageOrg && (
              <Button size="sm" onClick={() => setCreateTeamOpen(true)}>
                <Plus className="h-4 w-4" />
                New Team
              </Button>
            )}
          </div>

          {teamsQuery.isLoading ? (
            <TableSkeleton rows={4} />
          ) : teams.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No teams in this organization"
              description={
                canManageOrg
                  ? "Create a team to start assigning members and tracking tasks."
                  : "An organization Owner or Admin can create teams here."
              }
              action={
                canManageOrg && (
                  <Button onClick={() => setCreateTeamOpen(true)}>
                    <Plus className="h-4 w-4" />
                    Create Team
                  </Button>
                )
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {teams.map((team) => (
                <Card key={team.id}>
                  <CardHeader>
                    <CardTitle className="truncate">{team.name}</CardTitle>
                    <CardDescription className="line-clamp-2">
                      {team.description || "No description"}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex items-center justify-between border-t border-border pt-4">
                    <span className="text-xs text-muted-foreground">
                      Created {formatShortDate(team.createdAt)}
                    </span>
                    <Button size="sm" variant="outline" asChild>
                      <Link to={`/teams/${team.id}`}>Manage</Link>
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="members" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              Organization members and their workspace roles.
            </p>
            <div className="flex items-center gap-2">
              {canManageOrg && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setAddMemberOpen(true)}
                  >
                    <UserPlus className="h-4 w-4" />
                    Add Member
                  </Button>
                  <Button size="sm" onClick={() => setInviteOpen(true)}>
                    <MailPlus className="h-4 w-4" />
                    Invite by Email
                  </Button>
                </>
              )}
              {myMembership && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isOwner && ownerCount <= 1}
                  title={
                    isOwner && ownerCount <= 1
                      ? "Transfer ownership or delete the organization before leaving"
                      : "Leave organization"
                  }
                  onClick={() => setLeaveOrgOpen(true)}
                >
                  <LogOut className="h-4 w-4" />
                  Leave
                </Button>
              )}
            </div>
          </div>

          {membersQuery.isLoading ? (
            <TableSkeleton rows={4} />
          ) : (
            <Card>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border text-xs text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">Member</th>
                      <th className="px-4 py-3 font-medium">Org Role</th>
                      <th className="px-4 py-3 font-medium">Specialty</th>
                      <th className="px-4 py-3 font-medium">Joined</th>
                      <th className="px-4 py-3 text-right font-medium">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {members.map((member) => {
                      const canRemoveTarget =
                        canManageOrg &&
                        member.userId !== user?.id &&
                        (member.role !== "OWNER" || isOwner);
                      return (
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
                            <OrgRoleBadge role={member.role} />
                          </td>
                          <td className="px-4 py-3">
                            <UserRoleBadge role={member.user.role} />
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">
                            {formatShortDate(member.joinedAt)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {canRemoveTarget && (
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
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="invitations" className="space-y-4">
          {!canManageOrg ? (
            <EmptyState
              icon={MailPlus}
              title="Admin permission required"
              description="Only organization Owners and Admins can view and manage outbound organization invitations."
            />
          ) : invitationsQuery.isLoading ? (
            <TableSkeleton rows={4} />
          ) : invitationsQuery.isError ? (
            <ErrorState
              message={normalizeApiError(invitationsQuery.error).message}
              onRetry={invitationsQuery.refetch}
            />
          ) : (invitationsQuery.data ?? []).length === 0 ? (
            <EmptyState
              icon={MailPlus}
              title="No invitations sent"
              description="Send an email invitation to onboard teammates into this organization."
              action={
                <Button onClick={() => setInviteOpen(true)}>
                  <MailPlus className="h-4 w-4" />
                  Send Invitation
                </Button>
              }
            />
          ) : (
            <Card>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border text-xs text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">Email</th>
                      <th className="px-4 py-3 font-medium">Role</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Expires</th>
                      <th className="px-4 py-3 text-right font-medium">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {(invitationsQuery.data ?? []).map((inv) => (
                      <tr key={inv.id}>
                        <td className="px-4 py-3 font-medium">{inv.email}</td>
                        <td className="px-4 py-3">
                          <OrgRoleBadge role={inv.role} />
                        </td>
                        <td className="px-4 py-3">
                          <InvitationStatusBadge status={inv.status} />
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {formatShortDate(inv.expiresAt)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {inv.status === "PENDING" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setInviteToRevoke(inv.id)}
                            >
                              Revoke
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
              <CardTitle>Organization Details</CardTitle>
              <CardDescription>
                {canManageOrg
                  ? "Update your organization name and description."
                  : "Only Owners and Admins can modify organization settings."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={editForm.handleSubmit(onUpdateOrg)}
                className="max-w-lg space-y-4"
              >
                <div className="space-y-1.5">
                  <Label htmlFor="edit-org-name">Name</Label>
                  <Input
                    id="edit-org-name"
                    disabled={!canManageOrg}
                    {...editForm.register("name")}
                  />
                  {editForm.formState.errors.name && (
                    <p className="text-xs text-destructive">
                      {editForm.formState.errors.name.message}
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-org-desc">Description</Label>
                  <Textarea
                    id="edit-org-desc"
                    disabled={!canManageOrg}
                    {...editForm.register("description")}
                  />
                </div>
                {canManageOrg && (
                  <Button type="submit" disabled={isUpdatingOrg}>
                    {isUpdatingOrg ? "Saving..." : "Save Changes"}
                  </Button>
                )}
              </form>
            </CardContent>
          </Card>

          {isOwner && (
            <Card className="border-destructive/30">
              <CardHeader>
                <CardTitle className="text-destructive">Danger Zone</CardTitle>
                <CardDescription>
                  Deleting this organization permanently removes its teams,
                  tasks, and invitations.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  variant="destructive"
                  onClick={() => setDeleteOrgOpen(true)}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete Organization
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Add Member via User Search or ID */}
      <Dialog
        open={addMemberOpen}
        onOpenChange={(open) => {
          setAddMemberOpen(open);
          if (!open) {
            setUserSearchText("");
            setDebouncedUserSearch("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Organization Member</DialogTitle>
            <DialogDescription>
              Search for an existing user by name, username, or email, or paste
              their user ID directly.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={addMemberForm.handleSubmit(onAddMember)}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="search-user-input">Search Users</Label>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="search-user-input"
                  value={userSearchText}
                  onChange={(e) => setUserSearchText(e.target.value)}
                  placeholder="Type at least 2 characters..."
                  className="pl-9"
                />
              </div>
              {debouncedUserSearch.length >= 2 && (
                <div className="max-h-40 overflow-y-auto rounded-md border border-border bg-background p-1">
                  {userSearchQuery.isFetching ? (
                    <p className="px-2 py-2 text-xs text-muted-foreground">
                      Searching users...
                    </p>
                  ) : (userSearchQuery.data ?? []).filter(
                      (u) => !members.some((m) => m.userId === u.id),
                    ).length === 0 ? (
                    <p className="px-2 py-2 text-xs text-muted-foreground">
                      No matching non-member users found.
                    </p>
                  ) : (
                    (userSearchQuery.data ?? [])
                      .filter((u) => !members.some((m) => m.userId === u.id))
                      .map((candidate) => {
                        const isSelected =
                          addMemberForm.watch("userId") === candidate.id;
                        return (
                          <button
                            key={candidate.id}
                            type="button"
                            onClick={() =>
                              addMemberForm.setValue("userId", candidate.id, {
                                shouldValidate: true,
                              })
                            }
                            className="flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-left text-xs transition-colors hover:bg-secondary"
                          >
                            <span className="min-w-0">
                              <span className="block truncate font-medium text-foreground">
                                {candidate.fullname || candidate.username} (@
                                {candidate.username})
                              </span>
                              <span className="block truncate text-muted-foreground">
                                {candidate.email}
                              </span>
                            </span>
                            {isSelected && (
                              <Check className="h-4 w-4 shrink-0 text-primary" />
                            )}
                          </button>
                        );
                      })
                  )}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="member-user-id">Selected User ID</Label>
              <Input
                id="member-user-id"
                placeholder="Select from search above or enter user ID"
                {...addMemberForm.register("userId")}
              />
              {addMemberForm.formState.errors.userId && (
                <p className="text-xs text-destructive">
                  {addMemberForm.formState.errors.userId.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label>Role</Label>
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
                      <SelectItem value="ADMIN">Admin</SelectItem>
                      {isOwner && <SelectItem value="OWNER">Owner</SelectItem>}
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
                {isAddingMember ? "Adding..." : "Add Member"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Invite by Email */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invite Member to {org.name}</DialogTitle>
            <DialogDescription>
              Send a role-scoped invitation that expires automatically.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={inviteForm.handleSubmit(onSendInvite)}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="invite-email">Email Address</Label>
              <Input
                id="invite-email"
                type="email"
                placeholder="teammate@company.com"
                {...inviteForm.register("email")}
              />
              {inviteForm.formState.errors.email && (
                <p className="text-xs text-destructive">
                  {inviteForm.formState.errors.email.message}
                </p>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Role</Label>
                <Controller
                  control={inviteForm.control}
                  name="role"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="MEMBER">Member</SelectItem>
                        <SelectItem value="ADMIN">Admin</SelectItem>
                        {isOwner && (
                          <SelectItem value="OWNER">Owner</SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="invite-days">Expires in (days)</Label>
                <Input
                  id="invite-days"
                  type="number"
                  min={1}
                  max={30}
                  {...inviteForm.register("expiresInDays", {
                    valueAsNumber: true,
                  })}
                />
                {inviteForm.formState.errors.expiresInDays && (
                  <p className="text-xs text-destructive">
                    {inviteForm.formState.errors.expiresInDays.message}
                  </p>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setInviteOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isInviting}>
                {isInviting ? "Sending..." : "Send Invitation"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create Team */}
      <Dialog open={createTeamOpen} onOpenChange={setCreateTeamOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Team</DialogTitle>
            <DialogDescription>
              Create a new team inside {org.name}.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={teamForm.handleSubmit(onCreateTeam)}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="new-team-name">Team Name</Label>
              <Input
                id="new-team-name"
                placeholder="Platform API"
                {...teamForm.register("name")}
              />
              {teamForm.formState.errors.name && (
                <p className="text-xs text-destructive">
                  {teamForm.formState.errors.name.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-team-desc">Description (optional)</Label>
              <Textarea
                id="new-team-desc"
                placeholder="Backend services and data pipelines"
                {...teamForm.register("description")}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateTeamOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isCreatingTeam}>
                {isCreatingTeam ? "Creating..." : "Create Team"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(memberToRemove)}
        onOpenChange={(open) => !open && setMemberToRemove(null)}
        title="Remove Member"
        description={`Remove ${memberToRemove?.user.username ?? "this member"} from ${org.name}?`}
        confirmLabel="Remove Member"
        isLoading={isRemovingMember}
        onConfirm={onRemoveMember}
      />

      <ConfirmDialog
        open={leaveOrgOpen}
        onOpenChange={setLeaveOrgOpen}
        title="Leave Organization"
        description={`Are you sure you want to leave ${org.name}? You will need a new invitation to rejoin.`}
        confirmLabel="Leave Organization"
        isLoading={isRemovingMember}
        onConfirm={onLeaveOrg}
      />

      <ConfirmDialog
        open={Boolean(inviteToRevoke)}
        onOpenChange={(open) => !open && setInviteToRevoke(null)}
        title="Revoke Invitation"
        description="Revoke this pending invitation? The recipient will no longer be able to accept it."
        confirmLabel="Revoke Invitation"
        isLoading={isRevoking}
        onConfirm={onRevokeInvite}
      />

      <ConfirmDialog
        open={deleteOrgOpen}
        onOpenChange={setDeleteOrgOpen}
        title="Delete Organization"
        description={`Permanently delete "${org.name}" and all of its teams, tasks, and invitations? This cannot be undone.`}
        confirmLabel="Delete Organization"
        isLoading={isDeletingOrg}
        onConfirm={onDeleteOrg}
      />
    </div>
  );
}
