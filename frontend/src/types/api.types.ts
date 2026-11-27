export type UserRole =
  | "DEVELOPER"
  | "DESIGNER"
  | "BACKEND_DEVELOPER"
  | "FRONTEND_DEVELOPER"
  | "FULLSTACK_DEVELOPER";

export type OrganizationRole = "OWNER" | "ADMIN" | "MEMBER";

export type TeamRole = "LEADER" | "MEMBER";

export type TaskStatus =
  | "TODO"
  | "IN_PROGRESS"
  | "IN_REVIEW"
  | "DONE"
  | "BLOCKED";

export type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export type InvitationStatus = "PENDING" | "ACCEPTED" | "EXPIRED" | "REVOKED";

export interface SafeUser {
  id: string;
  fullname: string | null;
  email: string;
  username: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface UserSearchResult {
  id: string;
  fullname: string | null;
  username: string;
  email: string;
  role: UserRole;
}

export interface AuthTokenUser {
  id: string;
  email: string;
  role: UserRole;
}

export interface AuthSessionUser {
  id: string;
  email: string;
  role: UserRole;
  fullname?: string | null;
  username?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface LoginResponse {
  user: SafeUser;
  accessToken: string;
}

export interface RefreshTokenResponse {
  accessToken: string;
}

export interface CheckAuthResponse {
  authenticated: boolean;
  user: AuthTokenUser;
}

export interface Organization {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationMember {
  id: string;
  role: OrganizationRole;
  userId: string;
  organizationId: string;
  joinedAt: string;
  user: SafeUser;
}

export interface Team {
  id: string;
  name: string;
  description: string | null;
  organizationId: string;
  createdAt: string;
  updatedAt: string;
}

export interface TeamMember {
  id: string;
  role: TeamRole;
  userId: string;
  teamId: string;
  joinedAt: string;
  user: SafeUser;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  teamId: string;
  assigneeId: string | null;
  assignee: SafeUser | null;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface InvitationOrganizationSummary {
  id: string;
  name: string;
  description: string | null;
}

export interface Invitation {
  id: string;
  email: string;
  status: InvitationStatus;
  role: OrganizationRole;
  organizationId: string;
  senderId: string;
  expiresAt: string;
  createdAt: string;
  organization: InvitationOrganizationSummary;
  sender: SafeUser;
}

export interface AcceptInvitationResponse {
  invitation: Invitation;
  membership: {
    id: string;
    role: OrganizationRole;
    userId: string;
    organizationId: string;
    joinedAt: string;
  };
}

export interface NormalizedApiError {
  status: number;
  message: string;
  details: string[];
  code:
    | "VALIDATION_ERROR"
    | "UNAUTHORIZED"
    | "FORBIDDEN"
    | "NOT_FOUND"
    | "CONFLICT"
    | "RATE_LIMITED"
    | "SERVER_ERROR"
    | "NETWORK_ERROR"
    | "TIMEOUT_ERROR"
    | "UNKNOWN_ERROR";
}
