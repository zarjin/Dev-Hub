import type {
  InvitationStatus,
  OrganizationRole,
  TaskPriority,
  TaskStatus,
  TeamRole,
  UserRole,
} from "@/types/api.types";

export const TASK_STATUSES: TaskStatus[] = [
  "TODO",
  "IN_PROGRESS",
  "IN_REVIEW",
  "DONE",
  "BLOCKED",
];

export const TASK_PRIORITIES: TaskPriority[] = [
  "LOW",
  "MEDIUM",
  "HIGH",
  "URGENT",
];

export const ORGANIZATION_ROLES: OrganizationRole[] = [
  "OWNER",
  "ADMIN",
  "MEMBER",
];

export const TEAM_ROLES: TeamRole[] = ["LEADER", "MEMBER"];

export const INVITATION_STATUSES: InvitationStatus[] = [
  "PENDING",
  "ACCEPTED",
  "EXPIRED",
  "REVOKED",
];

export const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  TODO: "To Do",
  IN_PROGRESS: "In Progress",
  IN_REVIEW: "In Review",
  DONE: "Done",
  BLOCKED: "Blocked",
};

export const TASK_PRIORITY_LABEL: Record<TaskPriority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  URGENT: "Urgent",
};

export const USER_ROLE_LABEL: Record<UserRole, string> = {
  DEVELOPER: "Developer",
  DESIGNER: "Designer",
  BACKEND_DEVELOPER: "Backend Developer",
  FRONTEND_DEVELOPER: "Frontend Developer",
  FULLSTACK_DEVELOPER: "Fullstack Developer",
};

export const ORG_ROLE_LABEL: Record<OrganizationRole, string> = {
  OWNER: "Owner",
  ADMIN: "Admin",
  MEMBER: "Member",
};

export const TEAM_ROLE_LABEL: Record<TeamRole, string> = {
  LEADER: "Leader",
  MEMBER: "Member",
};

export const INVITATION_STATUS_LABEL: Record<InvitationStatus, string> = {
  PENDING: "Pending",
  ACCEPTED: "Accepted",
  EXPIRED: "Expired",
  REVOKED: "Revoked",
};
