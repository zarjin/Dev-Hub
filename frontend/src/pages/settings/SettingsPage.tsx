import { Info, LogOut, Monitor, Moon, Sun } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { PageHeader } from "@/components/shared/PageHeader";
import { UserRoleBadge } from "@/components/shared/StatusBadge";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { clearSession } from "@/features/auth/authSlice";
import {
  setActiveOrganizationId,
  setTheme,
  type ThemeMode,
} from "@/features/workspace/workspaceSlice";
import { useActiveOrganization } from "@/hooks/useActiveOrganization";
import { formatShortDate } from "@/lib/utils";
import { devHubApi, useLogoutMutation } from "@/services/endpoints/devHubApi";

export function SettingsPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useAppSelector((state) => state.auth.user);
  const theme = useAppSelector((state) => state.workspace.theme);
  const { organizations, activeOrganization } = useActiveOrganization();
  const [logoutMutation, { isLoading: isLoggingOut }] = useLogoutMutation();

  const activeTab =
    searchParams.get("tab") === "preferences" ? "preferences" : "profile";

  const handleTabChange = (value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value === "preferences") {
      next.set("tab", "preferences");
    } else {
      next.delete("tab");
    }
    setSearchParams(next, { replace: true });
  };

  const handleLogout = async () => {
    try {
      await logoutMutation().unwrap();
    } catch {
      // Clear local session regardless
    } finally {
      dispatch(clearSession());
      dispatch(devHubApi.util.resetApiState());
      toast.success("Signed out");
      navigate("/login", { replace: true });
    }
  };

  const displayName = user?.fullname || user?.username || user?.email || "User";

  const themeOptions: {
    value: ThemeMode;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
    { value: "system", label: "System", icon: Monitor },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile & Settings"
        description="Inspect your account identity and manage workspace theme preferences."
      />

      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList>
          <TabsTrigger value="profile">Profile &amp; Account</TabsTrigger>
          <TabsTrigger value="preferences">
            Appearance &amp; Workspace
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <UserAvatar name={displayName} email={user?.email} size="lg" />
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle>{displayName}</CardTitle>
                  {user?.role && <UserRoleBadge role={user.role} />}
                </div>
                <CardDescription>
                  {user?.email}
                  {user?.username ? ` · @${user.username}` : ""}
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    User ID
                  </p>
                  <p className="mt-1 font-mono text-xs">{user?.id ?? "—"}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Member Since
                  </p>
                  <p className="mt-1 text-sm">
                    {formatShortDate(user?.createdAt)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle>Account Editing &amp; Security</CardTitle>
                  <CardDescription>
                    Profile updates, password changes, and avatar uploads
                  </CardDescription>
                </div>
                <Badge variant="outline">Backend API Unsupported</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <p>
                  The Dev Hub backend currently provides authentication and
                  workspace APIs only—there are no endpoints for updating user
                  profiles, changing passwords, or uploading avatars. Fields
                  below are read-only so no false changes are simulated.
                </p>
              </div>

              <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="profile-fullname">Full Name</Label>
                  <Input
                    id="profile-fullname"
                    value={user?.fullname ?? ""}
                    disabled
                    placeholder="Not set"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="profile-username">Username</Label>
                  <Input
                    id="profile-username"
                    value={user?.username ?? ""}
                    disabled
                    placeholder="Unavailable until org member lookup"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="profile-email">Email</Label>
                  <Input
                    id="profile-email"
                    value={user?.email ?? ""}
                    disabled
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="preferences" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Theme</CardTitle>
              <CardDescription>
                Choose how Dev Hub appears across sessions on this device.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              {themeOptions.map((opt) => {
                const Icon = opt.icon;
                const selected = theme === opt.value;
                return (
                  <Button
                    key={opt.value}
                    variant={selected ? "default" : "outline"}
                    onClick={() => dispatch(setTheme(opt.value))}
                  >
                    <Icon className="h-4 w-4" />
                    {opt.label}
                  </Button>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Active Organization Context</CardTitle>
              <CardDescription>
                Select which organization is active by default across Dashboard,
                Teams, and Tasks.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {organizations.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No organizations joined yet.
                </p>
              ) : (
                organizations.map((org) => (
                  <Button
                    key={org.id}
                    size="sm"
                    variant={
                      activeOrganization?.id === org.id ? "default" : "outline"
                    }
                    onClick={() => {
                      dispatch(setActiveOrganizationId(org.id));
                      toast.success(`Switched active workspace to ${org.name}`);
                    }}
                  >
                    {org.name}
                  </Button>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Session</CardTitle>
              <CardDescription>
                Sign out to revoke your active session and clear the HTTP-only
                refresh cookie.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                variant="destructive"
                disabled={isLoggingOut}
                onClick={handleLogout}
              >
                <LogOut className="h-4 w-4" />
                {isLoggingOut ? "Signing out..." : "Sign out"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
