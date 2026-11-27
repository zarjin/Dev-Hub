import { useEffect, useMemo } from "react";
import { shallowEqual } from "react-redux";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { devHubApi } from "@/services/endpoints/devHubApi";
import type { Team } from "@/types/api.types";

export function useManageableTeams(teams: Team[], isOrgManager: boolean) {
  const dispatch = useAppDispatch();
  const userId = useAppSelector((state) => state.auth.user?.id);
  const teamIds = useMemo(() => teams.map((team) => team.id), [teams]);

  useEffect(() => {
    if (isOrgManager || !userId || teamIds.length === 0) return;

    const subscriptions = teamIds.map((teamId) =>
      dispatch(devHubApi.endpoints.getTeamMembers.initiate(teamId)),
    );

    return () => {
      for (const sub of subscriptions) {
        sub.unsubscribe();
      }
    };
  }, [dispatch, isOrgManager, teamIds, userId]);

  const leaderTeamIds = useAppSelector((state) => {
    if (isOrgManager || !userId) return [];
    return teamIds.filter((teamId) => {
      const result = devHubApi.endpoints.getTeamMembers.select(teamId)(state);
      return Boolean(
        result.data?.some(
          (member) => member.userId === userId && member.role === "LEADER",
        ),
      );
    });
  }, shallowEqual);

  return useMemo(() => {
    if (isOrgManager) return teams;
    const leaderSet = new Set(leaderTeamIds);
    return teams.filter((team) => leaderSet.has(team.id));
  }, [isOrgManager, leaderTeamIds, teams]);
}
