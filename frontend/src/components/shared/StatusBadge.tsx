import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Circle,
  Clock,
  Eye,
  Flame,
  Shield,
  ShieldCheck,
  User,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  INVITATION_STATUS_LABEL,
  ORG_ROLE_LABEL,
  TASK_PRIORITY_LABEL,
  TASK_STATUS_LABEL,
  TEAM_ROLE_LABEL,
  USER_ROLE_LABEL,
} from "@/constants/enums";
import type {
  InvitationStatus,
  OrganizationRole,
  TaskPriority,
  TaskStatus,
  TeamRole,
  UserRole,
} from "@/types/api.types";

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  switch (status) {
    case "TODO":
      return (
        <Badge variant="secondary">
          <Circle className="h-3 w-3" />
          {TASK_STATUS_LABEL[status]}
        </Badge>
      );
    case "IN_PROGRESS":
      return (
        <Badge variant="info">
          <Clock className="h-3 w-3" />
          {TASK_STATUS_LABEL[status]}
        </Badge>
      );
    case "IN_REVIEW":
      return (
        <Badge variant="warning">
          <Eye className="h-3 w-3" />
          {TASK_STATUS_LABEL[status]}
        </Badge>
      );
    case "DONE":
      return (
        <Badge variant="success">
          <CheckCircle2 className="h-3 w-3" />
          {TASK_STATUS_LABEL[status]}
        </Badge>
      );
    case "BLOCKED":
      return (
        <Badge variant="destructive">
          <AlertCircle className="h-3 w-3" />
          {TASK_STATUS_LABEL[status]}
        </Badge>
      );
  }
}

export function TaskPriorityBadge({ priority }: { priority: TaskPriority }) {
  switch (priority) {
    case "LOW":
      return (
        <Badge variant="outline" className="text-muted-foreground">
          <ArrowDown className="h-3 w-3" />
          {TASK_PRIORITY_LABEL[priority]}
        </Badge>
      );
    case "MEDIUM":
      return (
        <Badge variant="secondary">
          <ArrowRight className="h-3 w-3" />
          {TASK_PRIORITY_LABEL[priority]}
        </Badge>
      );
    case "HIGH":
      return (
        <Badge variant="warning">
          <ArrowUp className="h-3 w-3" />
          {TASK_PRIORITY_LABEL[priority]}
        </Badge>
      );
    case "URGENT":
      return (
        <Badge variant="destructive">
          <Flame className="h-3 w-3" />
          {TASK_PRIORITY_LABEL[priority]}
        </Badge>
      );
  }
}

export function InvitationStatusBadge({ status }: { status: InvitationStatus }) {
  switch (status) {
    case "PENDING":
      return (
        <Badge variant="warning">
          <Clock className="h-3 w-3" />
          {INVITATION_STATUS_LABEL[status]}
        </Badge>
      );
    case "ACCEPTED":
      return (
        <Badge variant="success">
          <CheckCircle2 className="h-3 w-3" />
          {INVITATION_STATUS_LABEL[status]}
        </Badge>
      );
    case "EXPIRED":
      return (
        <Badge variant="secondary">
          <AlertCircle className="h-3 w-3" />
          {INVITATION_STATUS_LABEL[status]}
        </Badge>
      );
    case "REVOKED":
      return (
        <Badge variant="destructive">
          <XCircle className="h-3 w-3" />
          {INVITATION_STATUS_LABEL[status]}
        </Badge>
      );
  }
}

export function OrgRoleBadge({ role }: { role: OrganizationRole }) {
  if (role === "OWNER") {
    return (
      <Badge variant="default">
        <ShieldCheck className="h-3 w-3" />
        {ORG_ROLE_LABEL[role]}
      </Badge>
    );
  }
  if (role === "ADMIN") {
    return (
      <Badge variant="info">
        <Shield className="h-3 w-3" />
        {ORG_ROLE_LABEL[role]}
      </Badge>
    );
  }
  return (
    <Badge variant="secondary">
      <User className="h-3 w-3" />
      {ORG_ROLE_LABEL[role]}
    </Badge>
  );
}

export function TeamRoleBadge({ role }: { role: TeamRole }) {
  return (
    <Badge variant={role === "LEADER" ? "default" : "secondary"}>
      {TEAM_ROLE_LABEL[role]}
    </Badge>
  );
}

export function UserRoleBadge({ role }: { role: UserRole }) {
  return <Badge variant="outline">{USER_ROLE_LABEL[role]}</Badge>;
}
