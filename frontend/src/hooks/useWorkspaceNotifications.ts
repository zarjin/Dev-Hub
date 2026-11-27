import { useMemo } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import {
  markAlertRead,
  markAllAlertsRead,
} from "@/features/workspace/workspaceSlice";
import {
  useGetMyInvitationsQuery,
  useGetMyTasksQuery,
} from "@/services/endpoints/devHubApi";
import { isTaskOverdue } from "@/lib/utils";
import type { Invitation, Task } from "@/types/api.types";

export interface WorkspaceAlert {
  id: string;
  kind: "invitation" | "overdue_task" | "assigned_task";
  title: string;
  description: string;
  timestamp: string;
  href: string;
  isRead: boolean;
  invitation?: Invitation;
  task?: Task;
}

export function useWorkspaceNotifications() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const readByUser = useAppSelector(
    (state) => state.workspace.readAlertIdsByUser,
  );

  const invitationsQuery = useGetMyInvitationsQuery(undefined, { skip: !user });
  const myTasksQuery = useGetMyTasksQuery(undefined, { skip: !user });

  const readIds = useMemo(() => {
    if (!user) return new Set<string>();
    return new Set(readByUser[user.id] ?? []);
  }, [readByUser, user]);

  const alerts = useMemo<WorkspaceAlert[]>(() => {
    const items: WorkspaceAlert[] = [];

    for (const inv of invitationsQuery.data ?? []) {
      if (inv.status === "PENDING") {
        const id = `inv:${inv.id}`;
        items.push({
          id,
          kind: "invitation",
          title: `Invitation to ${inv.organization.name}`,
          description: `${inv.sender.username} invited you as ${inv.role}`,
          timestamp: inv.createdAt,
          href: "/invitations",
          isRead: readIds.has(id),
          invitation: inv,
        });
      }
    }

    for (const task of myTasksQuery.data ?? []) {
      if (task.status === "DONE") continue;
      if (isTaskOverdue(task.dueDate, task.status)) {
        const id = `overdue:${task.id}`;
        items.push({
          id,
          kind: "overdue_task",
          title: `Overdue: ${task.title}`,
          description: `Task is overdue and currently ${task.status.replace("_", " ")}`,
          timestamp: task.dueDate ?? task.updatedAt,
          href: `/tasks/${task.id}`,
          isRead: readIds.has(id),
          task,
        });
      } else {
        const id = `task:${task.id}`;
        items.push({
          id,
          kind: "assigned_task",
          title: `Assigned: ${task.title}`,
          description: `Priority ${task.priority} · Status ${task.status.replace("_", " ")}`,
          timestamp: task.updatedAt,
          href: `/tasks/${task.id}`,
          isRead: readIds.has(id),
          task,
        });
      }
    }

    return items.sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );
  }, [invitationsQuery.data, myTasksQuery.data, readIds]);

  const unreadCount = useMemo(
    () => alerts.filter((item) => !item.isRead).length,
    [alerts],
  );

  const pendingInvitationCount = useMemo(
    () =>
      (invitationsQuery.data ?? []).filter((inv) => inv.status === "PENDING")
        .length,
    [invitationsQuery.data],
  );

  const markAsRead = (alertId: string) => {
    if (!user) return;
    dispatch(markAlertRead({ userId: user.id, alertId }));
  };

  const markAllAsRead = () => {
    if (!user) return;
    dispatch(
      markAllAlertsRead({
        userId: user.id,
        alertIds: alerts.map((a) => a.id),
      }),
    );
  };

  return {
    alerts,
    unreadCount,
    pendingInvitationCount,
    isLoading: invitationsQuery.isLoading || myTasksQuery.isLoading,
    isError: invitationsQuery.isError || myTasksQuery.isError,
    error: invitationsQuery.error ?? myTasksQuery.error,
    refetch: () => {
      void invitationsQuery.refetch();
      void myTasksQuery.refetch();
    },
    markAsRead,
    markAllAsRead,
  };
}
