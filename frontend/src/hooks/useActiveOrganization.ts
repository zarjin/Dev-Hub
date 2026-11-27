import { useEffect, useMemo } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { mergeSessionUser } from "@/features/auth/authSlice";
import { setActiveOrganizationId } from "@/features/workspace/workspaceSlice";
import {
  useGetOrganizationMembersQuery,
  useGetOrganizationsQuery,
} from "@/services/endpoints/devHubApi";
import type { OrganizationRole } from "@/types/api.types";

export function useActiveOrganization() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const activeOrgId = useAppSelector(
    (state) => state.workspace.activeOrganizationId,
  );

  const orgsQuery = useGetOrganizationsQuery(undefined, {
    skip: !user,
  });

  const organizations = useMemo(
    () => orgsQuery.data ?? [],
    [orgsQuery.data],
  );

  const activeOrganization = useMemo(() => {
    if (organizations.length === 0) return null;
    if (activeOrgId) {
      const matched = organizations.find((org) => org.id === activeOrgId);
      if (matched) return matched;
    }
    return organizations[0];
  }, [activeOrgId, organizations]);

  useEffect(() => {
    if (!orgsQuery.isSuccess) return;
    if (organizations.length === 0) {
      if (activeOrgId !== null) {
        dispatch(setActiveOrganizationId(null));
      }
      return;
    }
    const valid = organizations.some((org) => org.id === activeOrgId);
    if (!valid) {
      dispatch(setActiveOrganizationId(organizations[0].id));
    }
  }, [activeOrgId, dispatch, organizations, orgsQuery.isSuccess]);

  const membersQuery = useGetOrganizationMembersQuery(
    activeOrganization?.id ?? "",
    {
      skip: !activeOrganization?.id,
    },
  );

  const currentMembership = useMemo(() => {
    if (!user || !membersQuery.data) return null;
    return membersQuery.data.find((member) => member.userId === user.id) ?? null;
  }, [membersQuery.data, user]);

  // Enrich cookie-restored session user with username/fullname/createdAt from membership record
  useEffect(() => {
    if (!user || !currentMembership?.user) return;
    if (!user.username || user.fullname === undefined) {
      dispatch(
        mergeSessionUser({
          fullname: currentMembership.user.fullname,
          username: currentMembership.user.username,
          createdAt: currentMembership.user.createdAt,
          updatedAt: currentMembership.user.updatedAt,
        }),
      );
    }
  }, [currentMembership, dispatch, user]);

  const role: OrganizationRole | null = currentMembership?.role ?? null;
  const canManageOrg = role === "OWNER" || role === "ADMIN";
  const isOwner = role === "OWNER";

  return {
    organizations,
    activeOrganization,
    members: membersQuery.data ?? [],
    currentMembership,
    role,
    canManageOrg,
    isOwner,
    isLoading: orgsQuery.isLoading,
    isMembersLoading: membersQuery.isLoading,
    isError: orgsQuery.isError,
    error: orgsQuery.error,
    refetch: orgsQuery.refetch,
  };
}
