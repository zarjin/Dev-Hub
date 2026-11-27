import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Eye,
  EyeOff,
  Info,
  KeyRound,
  LogOut,
  Monitor,
  Moon,
  Save,
  Sun,
  Trash2,
} from "lucide-react";
import { Controller, useForm } from "react-hook-form";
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
import { USER_ROLE_LABEL } from "@/constants/enums";
import { clearSession, mergeSessionUser } from "@/features/auth/authSlice";
import {
  setActiveOrganizationId,
  setTheme,
  type ThemeMode,
} from "@/features/workspace/workspaceSlice";
import { useActiveOrganization } from "@/hooks/useActiveOrganization";
import { formatShortDate } from "@/lib/utils";
import {
  changePasswordSchema,
  deleteAccountSchema,
  updateProfileSchema,
  type ChangePasswordValues,
  type DeleteAccountValues,
  type UpdateProfileValues,
} from "@/schemas/auth.schema";
import {
  devHubApi,
  useChangePasswordMutation,
  useDeleteCurrentUserMutation,
  useGetCurrentUserQuery,
  useLogoutMutation,
  useUpdateCurrentUserMutation,
} from "@/services/endpoints/devHubApi";
import type { UserRole } from "@/types/api.types";
import { normalizeApiError } from "@/utils/error";

const USER_ROLES: UserRole[] = [
  "DEVELOPER",
  "DESIGNER",
  "BACKEND_DEVELOPER",
  "FRONTEND_DEVELOPER",
  "FULLSTACK_DEVELOPER",
];

export function SettingsPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const sessionUser = useAppSelector((state) => state.auth.user);
  const theme = useAppSelector((state) => state.workspace.theme);
  const { organizations, activeOrganization } = useActiveOrganization();

  const currentUserQuery = useGetCurrentUserQuery(undefined, {
    skip: !sessionUser,
  });
  const user = currentUserQuery.data ?? sessionUser;

  const [updateCurrentUser, { isLoading: isSavingProfile }] =
    useUpdateCurrentUserMutation();
  const [changePassword, { isLoading: isChangingPassword }] =
    useChangePasswordMutation();
  const [deleteCurrentUser, { isLoading: isDeletingAccount }] =
    useDeleteCurrentUserMutation();
  const [logoutMutation, { isLoading: isLoggingOut }] = useLogoutMutation();

  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  useEffect(() => {
    if (currentUserQuery.data) {
      dispatch(mergeSessionUser(currentUserQuery.data));
    }
  }, [currentUserQuery.data, dispatch]);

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

  const profileForm = useForm<UpdateProfileValues>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      fullname: user?.fullname ?? "",
      username: user?.username ?? "",
      email: user?.email ?? "",
      role: user?.role ?? "DEVELOPER",
    },
  });

  useEffect(() => {
    if (user) {
      profileForm.reset({
        fullname: user.fullname ?? "",
        username: user.username ?? "",
        email: user.email,
        role: user.role,
      });
    }
  }, [profileForm, user]);

  const passwordForm = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmNewPassword: "",
    },
  });

  const deleteForm = useForm<DeleteAccountValues>({
    resolver: zodResolver(deleteAccountSchema),
    defaultValues: {
      password: "",
    },
  });

  const onSaveProfile = async (values: UpdateProfileValues) => {
    try {
      const updated = await updateCurrentUser({
        fullname: values.fullname?.trim() ? values.fullname.trim() : null,
        username: values.username,
        email: values.email,
        role: values.role,
      }).unwrap();
      dispatch(mergeSessionUser(updated));
      toast.success("Profile updated");
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

  const onChangePassword = async (values: ChangePasswordValues) => {
    try {
      await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }).unwrap();
      passwordForm.reset();
      toast.success("Password updated successfully");
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

  const onDeleteAccount = async (values: DeleteAccountValues) => {
    try {
      await deleteCurrentUser({ password: values.password }).unwrap();
      dispatch(clearSession());
      dispatch(devHubApi.util.resetApiState());
      toast.success("Your account has been deleted");
      navigate("/login", { replace: true });
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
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
        description="Manage your developer profile, password, and workspace preferences."
      />

      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList>
          <TabsTrigger value="profile">Profile &amp; Security</TabsTrigger>
          <TabsTrigger value="preferences">
            Appearance &amp; Workspace
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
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
              </div>
              <div className="text-xs text-muted-foreground sm:text-right">
                <p>
                  ID: <span className="font-mono">{user?.id ?? "—"}</span>
                </p>
                <p>Member since {formatShortDate(user?.createdAt)}</p>
              </div>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Profile Details</CardTitle>
              <CardDescription>
                Update your display name, username, email address, and specialty
                role.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form
                onSubmit={profileForm.handleSubmit(onSaveProfile)}
                className="max-w-2xl space-y-4"
                noValidate
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="profile-fullname">Full Name</Label>
                    <Input
                      id="profile-fullname"
                      placeholder="Ada Lovelace"
                      {...profileForm.register("fullname")}
                    />
                    {profileForm.formState.errors.fullname && (
                      <p className="text-xs text-destructive">
                        {profileForm.formState.errors.fullname.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="profile-username">Username</Label>
                    <Input
                      id="profile-username"
                      placeholder="adalovelace"
                      {...profileForm.register("username")}
                    />
                    {profileForm.formState.errors.username && (
                      <p className="text-xs text-destructive">
                        {profileForm.formState.errors.username.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="profile-email">Email</Label>
                    <Input
                      id="profile-email"
                      type="email"
                      {...profileForm.register("email")}
                    />
                    {profileForm.formState.errors.email && (
                      <p className="text-xs text-destructive">
                        {profileForm.formState.errors.email.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label>Engineering Role</Label>
                    <Controller
                      control={profileForm.control}
                      name="role"
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                        >
                          <SelectTrigger aria-label="Engineering role">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {USER_ROLES.map((r) => (
                              <SelectItem key={r} value={r}>
                                {USER_ROLE_LABEL[r]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <Button type="submit" disabled={isSavingProfile}>
                    <Save className="h-4 w-4" />
                    {isSavingProfile ? "Saving..." : "Save Profile"}
                  </Button>

                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="outline">Avatar Upload Unsupported</Badge>
                    <span>Profile pictures use generated initials.</span>
                  </div>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Change Password</CardTitle>
              <CardDescription>
                Verify your current password to set a new account password.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={passwordForm.handleSubmit(onChangePassword)}
                className="max-w-md space-y-4"
                noValidate
              >
                <div className="space-y-1.5">
                  <Label htmlFor="current-password">Current Password</Label>
                  <div className="relative">
                    <Input
                      id="current-password"
                      type={showCurrentPw ? "text" : "password"}
                      autoComplete="current-password"
                      className="pr-10"
                      {...passwordForm.register("currentPassword")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPw((prev) => !prev)}
                      aria-label={
                        showCurrentPw
                          ? "Hide current password"
                          : "Show current password"
                      }
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                    >
                      {showCurrentPw ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {passwordForm.formState.errors.currentPassword && (
                    <p className="text-xs text-destructive">
                      {passwordForm.formState.errors.currentPassword.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="new-password">New Password</Label>
                  <div className="relative">
                    <Input
                      id="new-password"
                      type={showNewPw ? "text" : "password"}
                      autoComplete="new-password"
                      className="pr-10"
                      {...passwordForm.register("newPassword")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPw((prev) => !prev)}
                      aria-label={
                        showNewPw ? "Hide new password" : "Show new password"
                      }
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                    >
                      {showNewPw ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {passwordForm.formState.errors.newPassword && (
                    <p className="text-xs text-destructive">
                      {passwordForm.formState.errors.newPassword.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="confirm-new-password">
                    Confirm New Password
                  </Label>
                  <div className="relative">
                    <Input
                      id="confirm-new-password"
                      type={showConfirmPw ? "text" : "password"}
                      autoComplete="new-password"
                      className="pr-10"
                      {...passwordForm.register("confirmNewPassword")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPw((prev) => !prev)}
                      aria-label={
                        showConfirmPw
                          ? "Hide confirm password"
                          : "Show confirm password"
                      }
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                    >
                      {showConfirmPw ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {passwordForm.formState.errors.confirmNewPassword && (
                    <p className="text-xs text-destructive">
                      {passwordForm.formState.errors.confirmNewPassword.message}
                    </p>
                  )}
                </div>

                <Button type="submit" disabled={isChangingPassword}>
                  <KeyRound className="h-4 w-4" />
                  {isChangingPassword ? "Updating..." : "Update Password"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="border-destructive/30">
            <CardHeader>
              <CardTitle className="text-destructive">Danger Zone</CardTitle>
              <CardDescription>
                Permanently delete your Dev Hub account. Organizations where you
                are the sole owner must be deleted or transferred first.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-start gap-2 rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>
                  This permanently removes your user account, memberships, and
                  unassigns tasks assigned to you.
                </span>
              </div>
              <Button
                variant="destructive"
                onClick={() => {
                  deleteForm.reset();
                  setDeleteDialogOpen(true);
                }}
              >
                <Trash2 className="h-4 w-4" />
                Delete Account
              </Button>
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

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Account</DialogTitle>
            <DialogDescription>
              Enter your current password to permanently delete your Dev Hub
              account.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={deleteForm.handleSubmit(onDeleteAccount)}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="delete-account-password">Password</Label>
              <Input
                id="delete-account-password"
                type="password"
                autoComplete="current-password"
                {...deleteForm.register("password")}
              />
              {deleteForm.formState.errors.password && (
                <p className="text-xs text-destructive">
                  {deleteForm.formState.errors.password.message}
                </p>
              )}
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDeleteDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={isDeletingAccount}
              >
                {isDeletingAccount ? "Deleting..." : "Confirm Delete"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
