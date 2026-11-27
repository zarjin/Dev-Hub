import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Building2, Check, Mail, Plus } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { useAppDispatch } from "@/app/hooks";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { CardGridSkeleton } from "@/components/feedback/LoadingSkeleton";
import { PageHeader } from "@/components/shared/PageHeader";
import { SearchInput } from "@/components/shared/SearchInput";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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
import { Textarea } from "@/components/ui/textarea";
import { setActiveOrganizationId } from "@/features/workspace/workspaceSlice";
import { useActiveOrganization } from "@/hooks/useActiveOrganization";
import { formatShortDate } from "@/lib/utils";
import {
  organizationSchema,
  type OrganizationFormValues,
} from "@/schemas/organization.schema";
import {
  useCreateOrganizationMutation,
  useGetMyInvitationsQuery,
} from "@/services/endpoints/devHubApi";
import { normalizeApiError } from "@/utils/error";

export function OrganizationsPage() {
  const dispatch = useAppDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(
    searchParams.get("new") === "1",
  );

  const {
    organizations,
    activeOrganization,
    isLoading,
    isError,
    error,
    refetch,
  } = useActiveOrganization();

  const pendingInvitesQuery = useGetMyInvitationsQuery({ status: "PENDING" });
  const [createOrganization, { isLoading: isCreating }] =
    useCreateOrganizationMutation();

  useEffect(() => {
    if (searchParams.get("new") === "1") {
      setDialogOpen(true);
    }
  }, [searchParams]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<OrganizationFormValues>({
    resolver: zodResolver(organizationSchema),
    defaultValues: { name: "", description: "" },
  });

  const handleCloseDialog = (open: boolean) => {
    setDialogOpen(open);
    if (!open && searchParams.get("new") === "1") {
      const next = new URLSearchParams(searchParams);
      next.delete("new");
      setSearchParams(next, { replace: true });
    }
  };

  const onCreate = async (values: OrganizationFormValues) => {
    try {
      const created = await createOrganization({
        name: values.name,
        description: values.description?.trim() || undefined,
      }).unwrap();
      dispatch(setActiveOrganizationId(created.id));
      toast.success(`Organization "${created.name}" created`);
      reset();
      handleCloseDialog(false);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

  const filteredOrgs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return organizations;
    return organizations.filter(
      (org) =>
        org.name.toLowerCase().includes(q) ||
        (org.description ?? "").toLowerCase().includes(q),
    );
  }, [organizations, searchQuery]);

  const pendingInvites = pendingInvitesQuery.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Organizations"
        description="Manage your workspaces, switch active context, or create a new organization."
        actions={
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="h-4 w-4" />
            New Organization
          </Button>
        }
      />

      {pendingInvites.length > 0 && (
        <Card className="border-primary/30 bg-accent/40">
          <CardContent className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 shrink-0 text-primary" />
              <div>
                <p className="text-sm font-medium">
                  You have {pendingInvites.length} pending organization
                  invitation{pendingInvites.length === 1 ? "" : "s"}
                </p>
                <p className="text-xs text-muted-foreground">
                  Review and accept invitations to join existing organizations.
                </p>
              </div>
            </div>
            <Button size="sm" variant="outline" asChild>
              <Link to="/invitations">Review Invitations</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search organizations..."
          ariaLabel="Search organizations"
          className="sm:max-w-xs"
        />
        <p className="text-xs text-muted-foreground">
          {filteredOrgs.length} organization
          {filteredOrgs.length === 1 ? "" : "s"}
        </p>
      </div>

      {isLoading ? (
        <CardGridSkeleton count={3} />
      ) : isError ? (
        <ErrorState
          message={normalizeApiError(error).message}
          onRetry={refetch}
        />
      ) : filteredOrgs.length === 0 ? (
        <EmptyState
          icon={Building2}
          title={
            organizations.length === 0
              ? "No organizations yet"
              : "No matching organizations"
          }
          description={
            organizations.length === 0
              ? "Create your first organization to become its Owner and invite teammates."
              : "Try clearing or adjusting your search query."
          }
          action={
            organizations.length === 0 && (
              <Button onClick={() => setDialogOpen(true)}>
                <Plus className="h-4 w-4" />
                Create Organization
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredOrgs.map((org) => {
            const isActive = activeOrganization?.id === org.id;
            return (
              <Card key={org.id} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="truncate">{org.name}</CardTitle>
                    {isActive && (
                      <Badge variant="default">
                        <Check className="h-3 w-3" />
                        Active
                      </Badge>
                    )}
                  </div>
                  <CardDescription className="line-clamp-2 min-h-[2.5rem]">
                    {org.description || "No description provided."}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">
                    Created {formatShortDate(org.createdAt)}
                  </p>
                </CardContent>
                <CardFooter className="flex items-center justify-between gap-2 border-t border-border pt-4">
                  <Button
                    variant={isActive ? "secondary" : "outline"}
                    size="sm"
                    disabled={isActive}
                    onClick={() => {
                      dispatch(setActiveOrganizationId(org.id));
                      toast.success(`Switched to "${org.name}"`);
                    }}
                  >
                    {isActive ? "Active Workspace" : "Set Active"}
                  </Button>
                  <Button variant="ghost" size="sm" asChild>
                    <Link to={`/organizations/${org.id}`}>
                      Open
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={handleCloseDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Organization</DialogTitle>
            <DialogDescription>
              You will be assigned as the Owner of this organization.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onCreate)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="org-name">Name</Label>
              <Input
                id="org-name"
                placeholder="Acme Engineering"
                aria-invalid={Boolean(errors.name)}
                {...register("name")}
              />
              {errors.name && (
                <p className="text-xs text-destructive">
                  {errors.name.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="org-description">Description (optional)</Label>
              <Textarea
                id="org-description"
                placeholder="Core platform & product teams"
                aria-invalid={Boolean(errors.description)}
                {...register("description")}
              />
              {errors.description && (
                <p className="text-xs text-destructive">
                  {errors.description.message}
                </p>
              )}
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleCloseDialog(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isCreating}>
                {isCreating ? "Creating..." : "Create Organization"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
