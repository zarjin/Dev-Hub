import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Info, Mail, MailPlus, XCircle } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAppDispatch } from "@/app/hooks";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { TableSkeleton } from "@/components/feedback/LoadingSkeleton";
import { PageHeader } from "@/components/shared/PageHeader";
import {
  InvitationStatusBadge,
  OrgRoleBadge,
} from "@/components/shared/StatusBadge";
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
import {
  INVITATION_STATUSES,
  INVITATION_STATUS_LABEL,
} from "@/constants/enums";
import { setActiveOrganizationId } from "@/features/workspace/workspaceSlice";
import { useActiveOrganization } from "@/hooks/useActiveOrganization";
import { formatShortDate } from "@/lib/utils";
import {
  createInvitationSchema,
  type CreateInvitationValues,
} from "@/schemas/workspace.schema";
import {
  useAcceptInvitationMutation,
  useCreateInvitationMutation,
  useGetMyInvitationsQuery,
  useGetOrganizationInvitationsQuery,
  useRevokeInvitationMutation,
} from "@/services/endpoints/devHubApi";
import type { InvitationStatus } from "@/types/api.types";
import { normalizeApiError } from "@/utils/error";

export function InvitationsPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const [myStatusFilter, setMyStatusFilter] = useState<string>("ALL");
  const [orgStatusFilter, setOrgStatusFilter] = useState<string>("ALL");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteToRevoke, setInviteToRevoke] = useState<string | null>(null);

  const { activeOrganization, canManageOrg, isOwner } = useActiveOrganization();

  const myInvitationsQuery = useGetMyInvitationsQuery(
    myStatusFilter !== "ALL"
      ? { status: myStatusFilter as InvitationStatus }
      : undefined,
  );

  const orgInvitationsQuery = useGetOrganizationInvitationsQuery(
    {
      organizationId: activeOrganization?.id ?? "",
      status:
        orgStatusFilter !== "ALL"
          ? (orgStatusFilter as InvitationStatus)
          : undefined,
    },
    { skip: !activeOrganization?.id || !canManageOrg },
  );

  const [acceptInvitation, { isLoading: isAccepting }] =
    useAcceptInvitationMutation();
  const [createInvitation, { isLoading: isSending }] =
    useCreateInvitationMutation();
  const [revokeInvitation, { isLoading: isRevoking }] =
    useRevokeInvitationMutation();

  const form = useForm<CreateInvitationValues>({
    resolver: zodResolver(createInvitationSchema),
    defaultValues: {
      email: "",
      organizationId: activeOrganization?.id ?? "",
      role: "MEMBER",
      expiresInDays: 7,
    },
  });

  useEffect(() => {
    if (activeOrganization?.id) {
      form.setValue("organizationId", activeOrganization.id);
    }
  }, [activeOrganization?.id, form]);

  const handleAccept = async (invitationId: string) => {
    try {
      const result = await acceptInvitation(invitationId).unwrap();
      dispatch(setActiveOrganizationId(result.membership.organizationId));
      toast.success(`Joined ${result.invitation.organization.name}`);
      navigate(`/organizations/${result.membership.organizationId}`);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

  const handleSend = async (values: CreateInvitationValues) => {
    try {
      await createInvitation(values).unwrap();
      toast.success(`Invitation sent to ${values.email}`);
      form.reset({
        email: "",
        organizationId: activeOrganization?.id ?? "",
        role: "MEMBER",
        expiresInDays: 7,
      });
      setInviteOpen(false);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

  const handleRevoke = async () => {
    if (!inviteToRevoke || !activeOrganization) return;
    try {
      await revokeInvitation({
        id: inviteToRevoke,
        organizationId: activeOrganization.id,
      }).unwrap();
      toast.success("Invitation revoked");
      setInviteToRevoke(null);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Invitations"
        description="Accept invitations addressed to your account or manage outbound organization invitations."
        actions={
          canManageOrg &&
          activeOrganization && (
            <Button onClick={() => setInviteOpen(true)}>
              <MailPlus className="h-4 w-4" />
              Send Invitation
            </Button>
          )
        }
      />

      <Tabs defaultValue="received">
        <TabsList>
          <TabsTrigger value="received">Received Invitations</TabsTrigger>
          {canManageOrg && activeOrganization && (
            <TabsTrigger value="sent">
              Sent ({activeOrganization.name})
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="received" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Info className="h-4 w-4 shrink-0" />
              <span>
                The backend supports accepting pending invitations. Invitations
                can only be revoked by organization admins or expire
                automatically.
              </span>
            </div>

            <Select value={myStatusFilter} onValueChange={setMyStatusFilter}>
              <SelectTrigger
                aria-label="Filter received invitations"
                className="w-44"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                {INVITATION_STATUSES.map((st) => (
                  <SelectItem key={st} value={st}>
                    {INVITATION_STATUS_LABEL[st]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {myInvitationsQuery.isLoading ? (
            <TableSkeleton rows={4} />
          ) : myInvitationsQuery.isError ? (
            <ErrorState
              message={normalizeApiError(myInvitationsQuery.error).message}
              onRetry={myInvitationsQuery.refetch}
            />
          ) : (myInvitationsQuery.data ?? []).length === 0 ? (
            <EmptyState
              icon={Mail}
              title="No invitations found"
              description="Invitations sent to your account email address will appear here."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {(myInvitationsQuery.data ?? []).map((inv) => (
                <Card key={inv.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <CardTitle>{inv.organization.name}</CardTitle>
                        <CardDescription>
                          Invited by {inv.sender.fullname || inv.sender.username}{" "}
                          ({inv.sender.email})
                        </CardDescription>
                      </div>
                      <InvitationStatusBadge status={inv.status} />
                    </div>
                  </CardHeader>
                  <CardContent className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <OrgRoleBadge role={inv.role} />
                      <span>Expires {formatShortDate(inv.expiresAt)}</span>
                    </div>
                    {inv.status === "PENDING" && (
                      <Button
                        size="sm"
                        disabled={isAccepting}
                        onClick={() => void handleAccept(inv.id)}
                      >
                        <Check className="h-4 w-4" />
                        Accept Invitation
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {canManageOrg && activeOrganization && (
          <TabsContent value="sent" className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Outbound invitations for {activeOrganization.name}.
              </p>
              <Select
                value={orgStatusFilter}
                onValueChange={setOrgStatusFilter}
              >
                <SelectTrigger
                  aria-label="Filter organization invitations"
                  className="w-44"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Statuses</SelectItem>
                  {INVITATION_STATUSES.map((st) => (
                    <SelectItem key={st} value={st}>
                      {INVITATION_STATUS_LABEL[st]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {orgInvitationsQuery.isLoading ? (
              <TableSkeleton rows={4} />
            ) : orgInvitationsQuery.isError ? (
              <ErrorState
                message={normalizeApiError(orgInvitationsQuery.error).message}
                onRetry={orgInvitationsQuery.refetch}
              />
            ) : (orgInvitationsQuery.data ?? []).length === 0 ? (
              <EmptyState
                icon={MailPlus}
                title="No outbound invitations"
                description="Send an invitation to bring teammates into this organization."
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
                        <th className="px-4 py-3 font-medium">Recipient</th>
                        <th className="px-4 py-3 font-medium">Role</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                        <th className="px-4 py-3 font-medium">Sender</th>
                        <th className="px-4 py-3 font-medium">Expires</th>
                        <th className="px-4 py-3 text-right font-medium">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {(orgInvitationsQuery.data ?? []).map((inv) => (
                        <tr key={inv.id}>
                          <td className="px-4 py-3 font-medium">{inv.email}</td>
                          <td className="px-4 py-3">
                            <OrgRoleBadge role={inv.role} />
                          </td>
                          <td className="px-4 py-3">
                            <InvitationStatusBadge status={inv.status} />
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">
                            @{inv.sender.username}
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
                                <XCircle className="h-3.5 w-3.5" />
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
        )}
      </Tabs>

      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send Organization Invitation</DialogTitle>
            <DialogDescription>
              Invite a developer by email to{" "}
              {activeOrganization?.name ?? "your organization"}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(handleSend)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="inv-email">Email</Label>
              <Input
                id="inv-email"
                type="email"
                placeholder="engineer@company.com"
                {...form.register("email")}
              />
              {form.formState.errors.email && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.email.message}
                </p>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Role</Label>
                <Controller
                  control={form.control}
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
                <Label htmlFor="inv-days">Expires in (days)</Label>
                <Input
                  id="inv-days"
                  type="number"
                  min={1}
                  max={30}
                  {...form.register("expiresInDays", { valueAsNumber: true })}
                />
                {form.formState.errors.expiresInDays && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.expiresInDays.message}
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
              <Button type="submit" disabled={isSending}>
                {isSending ? "Sending..." : "Send Invitation"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(inviteToRevoke)}
        onOpenChange={(open) => !open && setInviteToRevoke(null)}
        title="Revoke Invitation"
        description="Revoke this pending invitation? The recipient will no longer be able to accept it."
        confirmLabel="Revoke Invitation"
        isLoading={isRevoking}
        onConfirm={handleRevoke}
      />
    </div>
  );
}
