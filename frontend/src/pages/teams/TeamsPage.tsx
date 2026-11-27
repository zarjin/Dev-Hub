import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Building2, Plus, Users } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { toast } from "sonner";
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useActiveOrganization } from "@/hooks/useActiveOrganization";
import { formatShortDate } from "@/lib/utils";
import { teamSchema, type TeamFormValues } from "@/schemas/team.schema";
import {
  useCreateTeamMutation,
  useGetAllTeamsQuery,
  useGetTeamsByOrganizationQuery,
} from "@/services/endpoints/devHubApi";
import { normalizeApiError } from "@/utils/error";

export function TeamsPage() {
  const [scope, setScope] = useState<"org" | "all">("org");
  const [searchQuery, setSearchQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  const {
    organizations,
    activeOrganization,
    canManageOrg,
    isLoading: orgsLoading,
  } = useActiveOrganization();

  const orgTeamsQuery = useGetTeamsByOrganizationQuery(
    activeOrganization?.id ?? "",
    { skip: !activeOrganization?.id || scope !== "org" },
  );
  const allTeamsQuery = useGetAllTeamsQuery(undefined, {
    skip: scope !== "all",
  });
  const [createTeam, { isLoading: isCreating }] = useCreateTeamMutation();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TeamFormValues>({
    resolver: zodResolver(teamSchema),
    defaultValues: { name: "", description: "" },
  });

  const orgNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const org of organizations) {
      map.set(org.id, org.name);
    }
    return map;
  }, [organizations]);

  const activeQuery = scope === "org" ? orgTeamsQuery : allTeamsQuery;
  const teams = useMemo(() => activeQuery.data ?? [], [activeQuery.data]);

  const filteredTeams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return teams;
    return teams.filter(
      (team) =>
        team.name.toLowerCase().includes(q) ||
        (team.description ?? "").toLowerCase().includes(q),
    );
  }, [searchQuery, teams]);

  const onCreate = async (values: TeamFormValues) => {
    if (!activeOrganization) return;
    try {
      await createTeam({
        organizationId: activeOrganization.id,
        name: values.name,
        description: values.description?.trim() || undefined,
      }).unwrap();
      toast.success(`Team "${values.name}" created`);
      reset();
      setCreateOpen(false);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

  if (orgsLoading) {
    return <CardGridSkeleton count={3} />;
  }

  if (organizations.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Teams"
          description="Create or join an organization to manage engineering teams."
        />
        <EmptyState
          icon={Building2}
          title="No organization available"
          description="Teams belong to organizations. Create an organization first to start building teams."
          action={
            <Button asChild>
              <Link to="/organizations?new=1">
                <Plus className="h-4 w-4" />
                Create Organization
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Teams"
        description={
          scope === "org" && activeOrganization
            ? `Teams inside ${activeOrganization.name}`
            : "All teams across your organizations"
        }
        actions={
          canManageOrg &&
          activeOrganization && (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              New Team
            </Button>
          )
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <Tabs
            value={scope}
            onValueChange={(value) => setScope(value as "org" | "all")}
          >
            <TabsList>
              <TabsTrigger value="org">
                {activeOrganization ? activeOrganization.name : "Active Org"}
              </TabsTrigger>
              <TabsTrigger value="all">All Organizations</TabsTrigger>
            </TabsList>
          </Tabs>

          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search teams..."
            ariaLabel="Search teams"
            className="w-full sm:w-64"
          />
        </div>

        <p className="text-xs text-muted-foreground">
          {filteredTeams.length} team{filteredTeams.length === 1 ? "" : "s"}
        </p>
      </div>

      {activeQuery.isLoading ? (
        <CardGridSkeleton count={3} />
      ) : activeQuery.isError ? (
        <ErrorState
          message={normalizeApiError(activeQuery.error).message}
          onRetry={activeQuery.refetch}
        />
      ) : filteredTeams.length === 0 ? (
        <EmptyState
          icon={Users}
          title={teams.length === 0 ? "No teams yet" : "No matching teams"}
          description={
            teams.length === 0
              ? canManageOrg
                ? "Create your first team to group developers and manage tasks."
                : "Ask an organization Owner or Admin to create a team."
              : "Try clearing or adjusting your search query."
          }
          action={
            teams.length === 0 &&
            canManageOrg &&
            activeOrganization && (
              <Button onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" />
                Create Team
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTeams.map((team) => (
            <Card key={team.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="truncate">{team.name}</CardTitle>
                  {scope === "all" && (
                    <Badge variant="outline" className="shrink-0">
                      {orgNameById.get(team.organizationId) ?? "Organization"}
                    </Badge>
                  )}
                </div>
                <CardDescription className="line-clamp-2 min-h-[2.5rem]">
                  {team.description || "No description provided."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  Created {formatShortDate(team.createdAt)}
                </p>
              </CardContent>
              <CardFooter className="border-t border-border pt-4">
                <Button variant="outline" size="sm" className="w-full" asChild>
                  <Link to={`/teams/${team.id}`}>
                    Open Team
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Team</DialogTitle>
            <DialogDescription>
              Add a new engineering team to{" "}
              {activeOrganization?.name ?? "your organization"}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onCreate)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="team-name">Team Name</Label>
              <Input
                id="team-name"
                placeholder="Frontend Architecture"
                {...register("name")}
              />
              {errors.name && (
                <p className="text-xs text-destructive">
                  {errors.name.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="team-desc">Description (optional)</Label>
              <Textarea
                id="team-desc"
                placeholder="Web UI, design system, and performance"
                {...register("description")}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isCreating}>
                {isCreating ? "Creating..." : "Create Team"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
