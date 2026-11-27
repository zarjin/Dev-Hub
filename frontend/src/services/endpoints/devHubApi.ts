import { createApi } from "@reduxjs/toolkit/query/react";
import { axiosBaseQuery } from "@/services/api/axiosBaseQuery";
import type {
  AcceptInvitationResponse,
  CheckAuthResponse,
  Invitation,
  InvitationStatus,
  LoginResponse,
  Organization,
  OrganizationMember,
  OrganizationRole,
  RefreshTokenResponse,
  SafeUser,
  Task,
  TaskPriority,
  TaskStatus,
  Team,
  TeamMember,
  TeamRole,
  UserRole,
  UserSearchResult,
} from "@/types/api.types";

export const devHubApi = createApi({
  reducerPath: "devHubApi",
  baseQuery: axiosBaseQuery(),
  tagTypes: [
    "CurrentUser",
    "Organization",
    "OrgMembers",
    "Team",
    "TeamMembers",
    "Task",
    "MyTasks",
    "OrgInvitations",
    "MyInvitations",
  ],
  endpoints: (builder) => ({
    // Auth
    register: builder.mutation<
      SafeUser,
      { fullname?: string; username: string; email: string; password: string }
    >({
      query: (body) => ({
        url: "/auth/api/v1/register",
        method: "POST",
        data: body,
      }),
    }),
    login: builder.mutation<LoginResponse, { email: string; password: string }>({
      query: (body) => ({
        url: "/auth/api/v1/login",
        method: "POST",
        data: body,
      }),
    }),
    logout: builder.mutation<{ message: string }, void>({
      query: () => ({
        url: "/auth/api/v1/logout",
        method: "POST",
      }),
    }),
    refreshToken: builder.query<RefreshTokenResponse, void>({
      query: () => ({
        url: "/auth/api/v1/refresh-token",
        method: "GET",
      }),
    }),
    checkAuth: builder.query<CheckAuthResponse, void>({
      query: () => ({
        url: "/auth/api/v1/check-auth",
        method: "GET",
      }),
    }),

    // Users
    getCurrentUser: builder.query<SafeUser, void>({
      query: () => ({ url: "/user/api/v1/me" }),
      providesTags: ["CurrentUser"],
    }),
    updateCurrentUser: builder.mutation<
      SafeUser,
      {
        fullname?: string | null;
        username?: string;
        email?: string;
        role?: UserRole;
      }
    >({
      query: (data) => ({
        url: "/user/api/v1/me",
        method: "PATCH",
        data,
      }),
      invalidatesTags: [
        "CurrentUser",
        { type: "Organization", id: "LIST" },
        { type: "Task", id: "LIST" },
        { type: "MyTasks", id: "LIST" },
      ],
    }),
    changePassword: builder.mutation<
      { message: string },
      { currentPassword: string; newPassword: string }
    >({
      query: (data) => ({
        url: "/user/api/v1/me/password",
        method: "PATCH",
        data,
      }),
    }),
    deleteCurrentUser: builder.mutation<{ message: string }, { password: string }>(
      {
        query: (data) => ({
          url: "/user/api/v1/me",
          method: "DELETE",
          data,
        }),
      },
    ),
    searchUsers: builder.query<UserSearchResult[], string>({
      query: (q) => ({
        url: "/user/api/v1/search",
        params: { q },
      }),
    }),
    getUserById: builder.query<SafeUser, string>({
      query: (id) => ({ url: `/user/api/v1/${id}` }),
    }),

    // Organizations
    getOrganizations: builder.query<Organization[], void>({
      query: () => ({ url: "/organization/api/v1" }),
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({
                type: "Organization" as const,
                id,
              })),
              { type: "Organization", id: "LIST" },
            ]
          : [{ type: "Organization", id: "LIST" }],
    }),
    getOrganizationById: builder.query<Organization, string>({
      query: (id) => ({ url: `/organization/api/v1/${id}` }),
      providesTags: (_res, _err, id) => [{ type: "Organization", id }],
    }),
    createOrganization: builder.mutation<
      Organization,
      { name: string; description?: string }
    >({
      query: (data) => ({
        url: "/organization/api/v1",
        method: "POST",
        data,
      }),
      invalidatesTags: [{ type: "Organization", id: "LIST" }],
    }),
    updateOrganization: builder.mutation<
      Organization,
      { id: string; name?: string; description?: string | null }
    >({
      query: ({ id, ...data }) => ({
        url: `/organization/api/v1/${id}`,
        method: "PUT",
        data,
      }),
      invalidatesTags: (_res, _err, { id }) => [
        { type: "Organization", id },
        { type: "Organization", id: "LIST" },
      ],
    }),
    deleteOrganization: builder.mutation<void, string>({
      query: (id) => ({
        url: `/organization/api/v1/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [
        { type: "Organization", id: "LIST" },
        { type: "Team", id: "LIST" },
        { type: "Task", id: "LIST" },
        { type: "MyTasks", id: "LIST" },
      ],
    }),
    getOrganizationMembers: builder.query<OrganizationMember[], string>({
      query: (id) => ({ url: `/organization/api/v1/${id}/members` }),
      providesTags: (_res, _err, id) => [{ type: "OrgMembers", id }],
    }),
    addOrganizationMember: builder.mutation<
      OrganizationMember,
      { organizationId: string; userId: string; role: OrganizationRole }
    >({
      query: ({ organizationId, ...data }) => ({
        url: `/organization/api/v1/${organizationId}/members`,
        method: "POST",
        data,
      }),
      invalidatesTags: (_res, _err, { organizationId }) => [
        { type: "OrgMembers", id: organizationId },
      ],
    }),
    removeOrganizationMember: builder.mutation<
      unknown,
      { organizationId: string; userId?: string }
    >({
      query: ({ organizationId, userId }) => ({
        url: userId
          ? `/organization/api/v1/${organizationId}/members/${userId}`
          : `/organization/api/v1/${organizationId}/members`,
        method: "DELETE",
      }),
      invalidatesTags: (_res, _err, { organizationId }) => [
        { type: "OrgMembers", id: organizationId },
        { type: "Organization", id: "LIST" },
        { type: "Team", id: "LIST" },
        { type: "Task", id: "LIST" },
      ],
    }),

    // Teams
    getAllTeams: builder.query<Team[], void>({
      query: () => ({ url: "/team/api/v1" }),
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: "Team" as const, id })),
              { type: "Team", id: "LIST" },
            ]
          : [{ type: "Team", id: "LIST" }],
    }),
    getTeamsByOrganization: builder.query<Team[], string>({
      query: (organizationId) => ({
        url: `/team/api/v1/organization/${organizationId}`,
      }),
      providesTags: (result, _err, organizationId) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: "Team" as const, id })),
              { type: "Team", id: `ORG_${organizationId}` },
            ]
          : [{ type: "Team", id: `ORG_${organizationId}` }],
    }),
    getTeamById: builder.query<Team, string>({
      query: (id) => ({ url: `/team/api/v1/${id}` }),
      providesTags: (_res, _err, id) => [{ type: "Team", id }],
    }),
    createTeam: builder.mutation<
      Team,
      { organizationId: string; name: string; description?: string }
    >({
      query: ({ organizationId, ...data }) => ({
        url: `/team/api/v1/organization/${organizationId}`,
        method: "POST",
        data,
      }),
      invalidatesTags: (_res, _err, { organizationId }) => [
        { type: "Team", id: "LIST" },
        { type: "Team", id: `ORG_${organizationId}` },
      ],
    }),
    updateTeam: builder.mutation<
      Team,
      {
        id: string;
        organizationId: string;
        name?: string;
        description?: string | null;
      }
    >({
      query: ({ id, name, description }) => ({
        url: `/team/api/v1/${id}`,
        method: "PUT",
        data: { name, description },
      }),
      invalidatesTags: (_res, _err, { id, organizationId }) => [
        { type: "Team", id },
        { type: "Team", id: "LIST" },
        { type: "Team", id: `ORG_${organizationId}` },
      ],
    }),
    deleteTeam: builder.mutation<void, { id: string; organizationId: string }>({
      query: ({ id }) => ({
        url: `/team/api/v1/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_res, _err, { id, organizationId }) => [
        { type: "Team", id },
        { type: "Team", id: "LIST" },
        { type: "Team", id: `ORG_${organizationId}` },
        { type: "Task", id: "LIST" },
        { type: "MyTasks", id: "LIST" },
      ],
    }),
    getTeamMembers: builder.query<TeamMember[], string>({
      query: (teamId) => ({ url: `/team/api/v1/${teamId}/members` }),
      providesTags: (_res, _err, teamId) => [{ type: "TeamMembers", id: teamId }],
    }),
    addTeamMember: builder.mutation<
      TeamMember,
      { teamId: string; userId?: string; role: TeamRole }
    >({
      query: (data) => ({
        url: "/team/api/v1/members",
        method: "POST",
        data,
      }),
      invalidatesTags: (_res, _err, { teamId }) => [
        { type: "TeamMembers", id: teamId },
        { type: "Task", id: "LIST" },
      ],
    }),
    removeTeamMember: builder.mutation<
      unknown,
      { teamId: string; userId?: string }
    >({
      query: (data) => ({
        url: "/team/api/v1/members",
        method: "DELETE",
        data,
      }),
      invalidatesTags: (_res, _err, { teamId }) => [
        { type: "TeamMembers", id: teamId },
      ],
    }),

    // Tasks
    getTasks: builder.query<
      Task[],
      {
        teamId?: string;
        status?: TaskStatus;
        priority?: TaskPriority;
        assigneeId?: string;
      } | void
    >({
      query: (params) => ({
        url: "/task/api/v1",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: "Task" as const, id })),
              { type: "Task", id: "LIST" },
            ]
          : [{ type: "Task", id: "LIST" }],
    }),
    getMyTasks: builder.query<
      Task[],
      { teamId?: string; status?: TaskStatus; priority?: TaskPriority } | void
    >({
      query: (params) => ({
        url: "/task/api/v1/my-tasks",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: "Task" as const, id })),
              { type: "MyTasks", id: "LIST" },
            ]
          : [{ type: "MyTasks", id: "LIST" }],
    }),
    getTasksByTeam: builder.query<
      Task[],
      {
        teamId: string;
        status?: TaskStatus;
        priority?: TaskPriority;
        assigneeId?: string;
      }
    >({
      query: ({ teamId, ...params }) => ({
        url: `/task/api/v1/team/${teamId}`,
        params,
      }),
      providesTags: (result, _err, { teamId }) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: "Task" as const, id })),
              { type: "Task", id: `TEAM_${teamId}` },
            ]
          : [{ type: "Task", id: `TEAM_${teamId}` }],
    }),
    getTaskById: builder.query<Task, string>({
      query: (id) => ({ url: `/task/api/v1/${id}` }),
      providesTags: (_res, _err, id) => [{ type: "Task", id }],
    }),
    createTask: builder.mutation<
      Task,
      {
        title: string;
        description?: string;
        status?: TaskStatus;
        priority?: TaskPriority;
        teamId: string;
        assigneeId?: string | null;
        dueDate?: string | null;
      }
    >({
      query: (data) => ({
        url: "/task/api/v1",
        method: "POST",
        data,
      }),
      invalidatesTags: (_res, _err, { teamId }) => [
        { type: "Task", id: "LIST" },
        { type: "Task", id: `TEAM_${teamId}` },
        { type: "MyTasks", id: "LIST" },
      ],
    }),
    updateTask: builder.mutation<
      Task,
      {
        id: string;
        teamId?: string;
        title?: string;
        description?: string | null;
        status?: TaskStatus;
        priority?: TaskPriority;
        assigneeId?: string | null;
        dueDate?: string | null;
      }
    >({
      query: ({
        id,
        title,
        description,
        status,
        priority,
        assigneeId,
        dueDate,
      }) => ({
        url: `/task/api/v1/${id}`,
        method: "PATCH",
        data: { title, description, status, priority, assigneeId, dueDate },
      }),
      invalidatesTags: (_res, _err, { id, teamId }) => [
        { type: "Task", id },
        { type: "Task", id: "LIST" },
        ...(teamId ? [{ type: "Task" as const, id: `TEAM_${teamId}` }] : []),
        { type: "MyTasks", id: "LIST" },
      ],
    }),
    updateTaskStatus: builder.mutation<
      Task,
      { id: string; teamId?: string; status: TaskStatus }
    >({
      query: ({ id, status }) => ({
        url: `/task/api/v1/${id}/status`,
        method: "PATCH",
        data: { status },
      }),
      invalidatesTags: (_res, _err, { id, teamId }) => [
        { type: "Task", id },
        { type: "Task", id: "LIST" },
        ...(teamId ? [{ type: "Task" as const, id: `TEAM_${teamId}` }] : []),
        { type: "MyTasks", id: "LIST" },
      ],
    }),
    deleteTask: builder.mutation<void, { id: string; teamId?: string }>({
      query: ({ id }) => ({
        url: `/task/api/v1/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_res, _err, { id, teamId }) => [
        { type: "Task", id },
        { type: "Task", id: "LIST" },
        ...(teamId ? [{ type: "Task" as const, id: `TEAM_${teamId}` }] : []),
        { type: "MyTasks", id: "LIST" },
      ],
    }),

    // Invitations
    getMyInvitations: builder.query<
      Invitation[],
      { status?: InvitationStatus } | void
    >({
      query: (params) => ({
        url: "/invitation/api/v1/my",
        params: params ?? undefined,
      }),
      providesTags: [{ type: "MyInvitations", id: "LIST" }],
    }),
    getOrganizationInvitations: builder.query<
      Invitation[],
      { organizationId: string; status?: InvitationStatus }
    >({
      query: ({ organizationId, status }) => ({
        url: `/invitation/api/v1/organization/${organizationId}`,
        params: status ? { status } : undefined,
      }),
      providesTags: (_res, _err, { organizationId }) => [
        { type: "OrgInvitations", id: organizationId },
      ],
    }),
    getInvitationById: builder.query<Invitation, string>({
      query: (id) => ({ url: `/invitation/api/v1/${id}` }),
    }),
    createInvitation: builder.mutation<
      Invitation,
      {
        email: string;
        organizationId: string;
        role: OrganizationRole;
        expiresInDays: number;
      }
    >({
      query: (data) => ({
        url: "/invitation/api/v1",
        method: "POST",
        data,
      }),
      invalidatesTags: (_res, _err, { organizationId }) => [
        { type: "OrgInvitations", id: organizationId },
        { type: "MyInvitations", id: "LIST" },
      ],
    }),
    acceptInvitation: builder.mutation<AcceptInvitationResponse, string>({
      query: (id) => ({
        url: `/invitation/api/v1/${id}/accept`,
        method: "POST",
      }),
      invalidatesTags: [
        { type: "MyInvitations", id: "LIST" },
        { type: "Organization", id: "LIST" },
        { type: "Team", id: "LIST" },
      ],
    }),
    revokeInvitation: builder.mutation<
      Invitation,
      { id: string; organizationId: string }
    >({
      query: ({ id }) => ({
        url: `/invitation/api/v1/${id}/revoke`,
        method: "PATCH",
      }),
      invalidatesTags: (_res, _err, { organizationId }) => [
        { type: "OrgInvitations", id: organizationId },
        { type: "MyInvitations", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useRegisterMutation,
  useLoginMutation,
  useLogoutMutation,
  useLazyRefreshTokenQuery,
  useLazyCheckAuthQuery,
  useGetCurrentUserQuery,
  useLazyGetCurrentUserQuery,
  useUpdateCurrentUserMutation,
  useChangePasswordMutation,
  useDeleteCurrentUserMutation,
  useSearchUsersQuery,
  useGetUserByIdQuery,
  useGetOrganizationsQuery,
  useGetOrganizationByIdQuery,
  useCreateOrganizationMutation,
  useUpdateOrganizationMutation,
  useDeleteOrganizationMutation,
  useGetOrganizationMembersQuery,
  useAddOrganizationMemberMutation,
  useRemoveOrganizationMemberMutation,
  useGetAllTeamsQuery,
  useGetTeamsByOrganizationQuery,
  useGetTeamByIdQuery,
  useCreateTeamMutation,
  useUpdateTeamMutation,
  useDeleteTeamMutation,
  useGetTeamMembersQuery,
  useAddTeamMemberMutation,
  useRemoveTeamMemberMutation,
  useGetTasksQuery,
  useGetMyTasksQuery,
  useGetTasksByTeamQuery,
  useGetTaskByIdQuery,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useUpdateTaskStatusMutation,
  useDeleteTaskMutation,
  useGetMyInvitationsQuery,
  useGetOrganizationInvitationsQuery,
  useGetInvitationByIdQuery,
  useCreateInvitationMutation,
  useAcceptInvitationMutation,
  useRevokeInvitationMutation,
} = devHubApi;
