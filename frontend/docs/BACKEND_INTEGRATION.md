# Dev Hub — Backend Integration Contract

This document captures the verified backend API contract inspected directly from `backend/prisma/schema.prisma`, `backend/src/app.ts`, `backend/src/routes/*.ts`, `backend/src/controllers/*.ts`, `backend/src/schemas/*.ts`, and `backend/src/middlewares/*.ts`.

---

## 1. Server & Transport Configuration

- **Default Base URL**: `http://localhost:3000` (`PORT=3000` in `backend/.env`, configured via `VITE_API_URL` on the frontend)
- **CORS**:
  - Allowed origins read from `FRONTEND_URL` (comma-separated; e.g., `http://localhost:5173`).
  - `credentials: true`
  - Allowed methods: `GET, POST, PUT, PATCH, DELETE, OPTIONS`
  - Allowed headers: `Content-Type, Authorization`
- **Body Limits**: `1mb` JSON and URL-encoded bodies.
- **Rate Limiting**:
  - Global rate limiter: `100` requests / `15 minutes` per IP.
  - Auth endpoints (`/register`, `/login`, `/refresh-token`): `30` requests / `15 minutes` per IP.
- **Authentication Mechanism**:
  - **Access Token**: HS256 JWT (`15m` expiry) returned in login/refresh JSON response and sent by clients in `Authorization: Bearer <token>`.
  - **Refresh Token**: HS256 JWT (`7d` expiry) set as an **HTTP-only cookie** named `refreshToken` (`httpOnly: true`, `sameSite: "lax"`, `path: "/auth/api/v1"`, `secure: NODE_ENV === "production"`).
  - Frontend stores the access token in memory (Redux store) only, and sends `withCredentials: true` on auth refresh/login/logout calls.

---

## 2. Prisma Database Enums

Discovered verbatim in `backend/prisma/schema.prisma`:

- **`UserRole`**: `DEVELOPER`, `DESIGNER`, `BACKEND_DEVELOPER`, `FRONTEND_DEVELOPER`, `FULLSTACK_DEVELOPER`
- **`OrganizationRole`**: `OWNER`, `ADMIN`, `MEMBER`
- **`TeamRole`**: `LEADER`, `MEMBER`
- **`TaskStatus`**: `TODO`, `IN_PROGRESS`, `IN_REVIEW`, `DONE`, `BLOCKED`
- **`TaskPriority`**: `LOW`, `MEDIUM`, `HIGH`, `URGENT`
- **`InvitationStatus`**: `PENDING`, `ACCEPTED`, `EXPIRED`, `REVOKED`

---

## 3. API Feature Matrix

| Feature | Endpoint | Method | Authentication | Permissions | Status |
|---|---|---|---|---|---|
| Health Check | `/` | GET | Public | Public | Available |
| Register | `/auth/api/v1/register` | POST | Public | Public (Auth rate-limited) | Available |
| Login | `/auth/api/v1/login` | POST | Public | Public (Auth rate-limited) | Available |
| Logout | `/auth/api/v1/logout` | POST | Bearer JWT | Authenticated user | Available |
| Refresh Access Token | `/auth/api/v1/refresh-token` | GET | HTTP-only `refreshToken` cookie | Valid refresh cookie & existing DB user | Available |
| Check Auth Status | `/auth/api/v1/check-auth` | GET | Bearer JWT | Authenticated user | Available |
| Create Organization | `/organization/api/v1` | POST | Bearer JWT | Authenticated user (auto-assigned `OWNER`) | Available |
| List Organizations | `/organization/api/v1` | GET | Bearer JWT | Scoped to organizations user belongs to | Available |
| Get Organization | `/organization/api/v1/:id` | GET | Bearer JWT | Organization member | Available |
| Update Organization | `/organization/api/v1/:id` | PUT | Bearer JWT | Organization `OWNER` or `ADMIN` | Available |
| Delete Organization | `/organization/api/v1/:id` | DELETE | Bearer JWT | Organization `OWNER` only | Available |
| Add Organization Member | `/organization/api/v1/:id/members` | POST | Bearer JWT | `OWNER` or `ADMIN` (`OWNER` role requires `OWNER`) | Available |
| List Organization Members | `/organization/api/v1/:id/members` | GET | Bearer JWT | Organization member | Available |
| Remove Organization Member | `/organization/api/v1/:id/members` | DELETE | Bearer JWT | Self-leave, or `OWNER`/`ADMIN` (`OWNER` cannot be removed by `ADMIN`; sole `OWNER` blocked) | Available |
| Remove Organization Member (by ID) | `/organization/api/v1/:id/members/:userId` | DELETE | Bearer JWT | Same as above | Available |
| Create Team | `/team/api/v1/organization/:id` | POST | Bearer JWT | Organization `OWNER` or `ADMIN` | Available |
| List Organization Teams | `/team/api/v1/organization/:organizationId` | GET | Bearer JWT | Organization member | Available |
| List All Accessible Teams | `/team/api/v1` | GET | Bearer JWT | Organization member (scoped) | Available |
| Get Team | `/team/api/v1/:id` | GET | Bearer JWT | Organization member | Available |
| Update Team | `/team/api/v1/:id` | PUT | Bearer JWT | Org `OWNER`/`ADMIN` or Team `LEADER` | Available |
| Delete Team | `/team/api/v1/:id` | DELETE | Bearer JWT | Org `OWNER`/`ADMIN` or Team `LEADER` | Available |
| List Team Members | `/team/api/v1/:id/members` | GET | Bearer JWT | Organization member | Available |
| Add Team Member | `/team/api/v1/members` | POST | Bearer JWT | Org `OWNER`/`ADMIN` or Team `LEADER`; target must be org member | Available |
| Remove Team Member | `/team/api/v1/members` | DELETE | Bearer JWT | Self-leave, or Org `OWNER`/`ADMIN` / Team `LEADER` | Available |
| Create Task | `/task/api/v1` | POST | Bearer JWT | Team `LEADER` or Org `OWNER`/`ADMIN` | Available |
| List Tasks (Scoped) | `/task/api/v1` | GET | Bearer JWT | Team member or Org `OWNER`/`ADMIN` | Available |
| List My Assigned Tasks | `/task/api/v1/my-tasks` | GET | Bearer JWT | Assignee (`req.user.id`) & org member | Available |
| List Team Tasks | `/task/api/v1/team/:teamId` | GET | Bearer JWT | Team member or Org `OWNER`/`ADMIN` | Available |
| Get Task | `/task/api/v1/:id` | GET | Bearer JWT | Team member or Org `OWNER`/`ADMIN` | Available |
| Update Task | `/task/api/v1/:id` | PUT / PATCH | Bearer JWT | Full edit: Team `LEADER` or Org `OWNER`/`ADMIN`; Team `MEMBER`: status-only if assigned | Available |
| Update Task Status | `/task/api/v1/:id/status` | PATCH | Bearer JWT | Assignee (`assigneeId === req.user.id`), Team `LEADER`, or Org `OWNER`/`ADMIN` | Available |
| Delete Task | `/task/api/v1/:id` | DELETE | Bearer JWT | Team `LEADER` or Org `OWNER`/`ADMIN` | Available |
| Create Invitation | `/invitation/api/v1` | POST | Bearer JWT | Org `OWNER` or `ADMIN` (`OWNER` invite requires `OWNER`) | Available |
| List My Invitations | `/invitation/api/v1/my` | GET | Bearer JWT | Recipient matching authenticated user email | Available |
| List Organization Invitations | `/invitation/api/v1/organization/:organizationId` | GET | Bearer JWT | Org `OWNER` or `ADMIN` | Available |
| Get Invitation | `/invitation/api/v1/:id` | GET | Bearer JWT | Recipient email or Org `OWNER`/`ADMIN` | Available |
| Accept Invitation | `/invitation/api/v1/:id/accept` | POST | Bearer JWT | Recipient matching invitation email | Available |
| Revoke Invitation | `/invitation/api/v1/:id/revoke` | PATCH / DELETE (`/:id`) | Bearer JWT | Org `OWNER` or `ADMIN` | Available |
| Get Current User Profile | `/user/api/v1/me` | GET | Bearer JWT | Authenticated user | Available |
| Update Profile | `/user/api/v1/me` | PATCH / PUT | Bearer JWT | Authenticated user | Available |
| Change Password | `/user/api/v1/me/password` | PATCH | Bearer JWT | Authenticated user (requires `currentPassword`) | Available |
| Delete Account | `/user/api/v1/me` | DELETE | Bearer JWT | Authenticated user (password required; sole org `OWNER` blocked) | Available |
| Search Users | `/user/api/v1/search?q=` | GET | Bearer JWT | Authenticated user (`q` min 2 chars, max 10 results) | Available |
| Get User by ID | `/user/api/v1/:id` | GET | Bearer JWT | Self or shared organization member | Available |
| Profile Avatar Upload | N/A | N/A | N/A | N/A | **Unsupported** |
| Server-Side Notifications | N/A | N/A | N/A | N/A | **Unsupported** |
| Activity / Audit Log | N/A | N/A | N/A | N/A | **Unsupported** |
| Recipient Invitation Decline | N/A | N/A | N/A | N/A | **Unsupported** |

---

## 4. Detailed Endpoint Reference

### 4.1 Safe User Projection (`safeUserSelect`)
Every endpoint that returns user objects omits `password` and returns:
```json
{
  "id": "string",
  "fullname": "string | null",
  "email": "string",
  "username": "string",
  "role": "DEVELOPER | DESIGNER | BACKEND_DEVELOPER | FRONTEND_DEVELOPER | FULLSTACK_DEVELOPER",
  "createdAt": "ISO8601 DateTime",
  "updatedAt": "ISO8601 DateTime"
}
```

### 4.2 Auth Endpoints (`/auth/api/v1`)

#### `POST /auth/api/v1/register`
- **Auth**: Public (`authLimiter`: 30 req / 15m)
- **Body**:
  - `fullname?`: string (`1..100`, trimmed)
  - `username`: string (`2..50`, trimmed, unique)
  - `email`: valid email (trimmed, lowercased, unique)
  - `password`: string (`8..128`)
- **Responses**:
  - `201`: Safe User object (does not auto-login)
  - `400`: `{ success: false, errors: string[] }` (Zod validation) or `{ message }`
  - `409`: `{ message: "User with this email or username already exists" }`
  - `429`: Rate limit exceeded

#### `POST /auth/api/v1/login`
- **Auth**: Public (`authLimiter`)
- **Body**: `{ email: string (email), password: string (1..128) }`
- **Responses**:
  - `200`: `{ user: SafeUser, accessToken: string }` + sets `refreshToken` HTTP-only cookie (`path: "/auth/api/v1"`)
  - `400`: Validation error
  - `401`: `{ message: "Invalid email or password" }`

#### `POST /auth/api/v1/logout`
- **Auth**: Bearer JWT
- **Responses**:
  - `200`: `{ message: "Logged out successfully" }` + clears `refreshToken` cookie (`path: "/auth/api/v1"`)
  - `401`: Unauthorized

#### `GET /auth/api/v1/refresh-token`
- **Auth**: HTTP-only `refreshToken` cookie (`authLimiter`)
- **Responses**:
  - `200`: `{ accessToken: string }`
  - `401`: Missing, invalid, expired token, or deleted user

#### `GET /auth/api/v1/check-auth`
- **Auth**: Bearer JWT
- **Responses**:
  - `200`: `{ authenticated: true, user: { id: string, email: string, role: UserRole } }`
  - `401`: Unauthorized

---

### 4.2.1 User Endpoints (`/user/api/v1`)

All routes require `Authorization: Bearer <accessToken>`.

- **`GET /user/api/v1/me`**
  - `200`: `SafeUser` for the authenticated user.
- **`PATCH /user/api/v1/me` & `PUT /user/api/v1/me`**
  - Body: `{ fullname?: string | null (max 100), username?: string (2..50), email?: string (email), role?: UserRole }` (at least one field).
  - `200`: Updated `SafeUser`, `409` if email or username is already taken.
- **`PATCH /user/api/v1/me/password`**
  - Body: `{ currentPassword: string, newPassword: string (8..128) }`
  - `200`: `{ message: "Password updated successfully" }`, `400` if current password is wrong or unchanged.
- **`DELETE /user/api/v1/me`**
  - Body: `{ password: string }`
  - Blocks deletion (`400`) if user is the sole `OWNER` of any organization; otherwise deletes account and clears `refreshToken` cookie.
  - `200`: `{ message: "Account deleted successfully" }`
- **`GET /user/api/v1/search?q=<query>`**
  - Query: `q` (`2..100` chars). Searches `username`, `email`, and `fullname` case-insensitively (`take: 10`).
  - `200`: `Array<{ id, fullname, username, email, role }>`
- **`GET /user/api/v1/:id`**
  - Requires self or at least one shared organization (`403` otherwise).
  - `200`: `SafeUser`

---

### 4.3 Organization Endpoints (`/organization/api/v1`)

All routes require `Authorization: Bearer <accessToken>`.

- **`POST /organization/api/v1`**
  - Body: `{ name: string (2..100), description?: string (max 1000) }`
  - Creates organization and assigns creator as `OWNER` in a DB transaction.
  - `201`: `Organization` (`{ id, name, description, createdAt, updatedAt }`)
- **`GET /organization/api/v1`**
  - `200`: `Organization[]` for organizations the authenticated user belongs to, ordered `createdAt desc`.
- **`GET /organization/api/v1/:id`**
  - Requires membership (`403` non-member, `404` missing).
  - `200`: `Organization`
- **`PUT /organization/api/v1/:id`**
  - Requires `OWNER` or `ADMIN`.
  - Body: `{ name?: string (2..100), description?: string | null (max 1000) }` (at least one field required).
  - `200`: Updated `Organization`
- **`DELETE /organization/api/v1/:id`**
  - Requires `OWNER`.
  - `204`: Empty body
- **`POST /organization/api/v1/:id/members`**
  - Requires `OWNER` or `ADMIN` (`role: "OWNER"` requires `OWNER`).
  - Body: `{ userId: string, role?: "OWNER" | "ADMIN" | "MEMBER" }` (defaults `"MEMBER"`).
  - `201`: `OrganizationMember & { user: SafeUser }`, `404` user/org missing, `409` duplicate member.
- **`GET /organization/api/v1/:id/members`**
  - Requires organization membership.
  - `200`: `Array<OrganizationMember & { user: SafeUser }>`
- **`DELETE /organization/api/v1/:id/members`** / **`DELETE /organization/api/v1/:id/members/:userId`**
  - Body (optional for `/:id/members`): `{ userId?: string }`; defaults to authenticated user (self-leave).
  - Removing others requires `OWNER`/`ADMIN`; `ADMIN` cannot remove `OWNER`; sole `OWNER` cannot be removed (`400`).
  - `200`: Deleted `OrganizationMember`

---

### 4.4 Team Endpoints (`/team/api/v1`)

All routes require `Authorization: Bearer <accessToken>`.

- **`POST /team/api/v1/organization/:id`**
  - Requires Org `OWNER` or `ADMIN`.
  - Body: `{ name: string (2..100), description?: string (max 1000) }`
  - `201`: `Team` (`{ id, name, description, organizationId, createdAt, updatedAt }`), `409` duplicate team name in org.
- **`GET /team/api/v1/organization/:organizationId`**
  - Requires Org membership.
  - `200`: `Team[]`
- **`GET /team/api/v1`**
  - `200`: `Team[]` across all organizations user belongs to.
- **`GET /team/api/v1/:id`**
  - Requires Org membership.
  - `200`: `Team`
- **`PUT /team/api/v1/:id`**
  - Requires Org `OWNER`/`ADMIN` or Team `LEADER`.
  - Body: `{ name?: string (2..100), description?: string | null (max 1000) }` (at least one field required).
  - `200`: Updated `Team`
- **`DELETE /team/api/v1/:id`**
  - Requires Org `OWNER`/`ADMIN` or Team `LEADER`.
  - `204`: Empty body
- **`GET /team/api/v1/:id/members`**
  - Requires Org membership.
  - `200`: `Array<TeamMember & { user: SafeUser }>`
- **`POST /team/api/v1/members`**
  - Requires Org `OWNER`/`ADMIN` or Team `LEADER`. Target user must already be an `OrganizationMember` (`400` otherwise).
  - Body: `{ teamId: string, userId?: string, role?: "LEADER" | "MEMBER" }` (defaults `userId = req.user.id`, `role = "MEMBER"`).
  - `201`: `TeamMember & { user: SafeUser }`, `409` already in team.
- **`DELETE /team/api/v1/members`**
  - Body: `{ teamId: string, userId?: string }`
  - Self-leave allowed for team members; removing others requires Org `OWNER`/`ADMIN` or Team `LEADER`.
  - `200`: Deleted `TeamMember`

---

### 4.5 Task Endpoints (`/task/api/v1`)

All routes require `Authorization: Bearer <accessToken>`.

- **`POST /task/api/v1`**
  - Requires Team `LEADER` or Org `OWNER`/`ADMIN` (`403` for regular Team `MEMBER`).
  - Body: `{ title: string (1..200), description?: string (max 5000), status?: TaskStatus, priority?: TaskPriority, teamId: string, assigneeId?: string | null, dueDate?: Date/ISOString | null }`
  - Non-null `assigneeId` must belong to the team's organization (`400` otherwise).
  - `201`: `Task & { assignee: SafeUser | null }`
- **`GET /task/api/v1`**
  - Query: `?teamId=&status=&priority=&assigneeId=`
  - `200`: Scoped `Array<Task & { assignee: SafeUser | null }>`
- **`GET /task/api/v1/my-tasks`**
  - Query: `?teamId=&status=&priority=`
  - `200`: Tasks assigned to authenticated user within orgs they belong to.
- **`GET /task/api/v1/team/:teamId`**
  - Query: `?status=&priority=&assigneeId=`
  - Requires Team member or Org `OWNER`/`ADMIN`.
  - `200`: `Array<Task & { assignee: SafeUser | null }>`
- **`GET /task/api/v1/:id`**
  - Requires Team member or Org `OWNER`/`ADMIN`.
  - `200`: `Task & { assignee: SafeUser | null }`
- **`PUT /task/api/v1/:id` & `PATCH /task/api/v1/:id`**
  - Full edit (`title`, `description`, `priority`, `assigneeId`, `dueDate`, `status`): requires Team `LEADER` or Org `OWNER`/`ADMIN`.
  - Regular Team `MEMBER` may only update `status` on tasks assigned to them (`assigneeId === req.user.id`, `403` otherwise or if non-status fields are provided).
  - Body: partial `{ title, description, status, priority, assigneeId, dueDate }` (at least one field).
  - `200`: Updated `Task & { assignee: SafeUser | null }`
- **`PATCH /task/api/v1/:id/status`**
  - Requires Assignee (`assigneeId === req.user.id`), Team `LEADER`, or Org `OWNER`/`ADMIN` (`403` for non-assigned regular Team `MEMBER`).
  - Body: `{ status: TaskStatus }`
  - `200`: Updated `Task & { assignee: SafeUser | null }`
- **`DELETE /task/api/v1/:id`**
  - Requires Team `LEADER` or Org `OWNER`/`ADMIN`.
  - `204`: Empty body

---

### 4.6 Invitation Endpoints (`/invitation/api/v1`)

All routes require `Authorization: Bearer <accessToken>`.

- **`POST /invitation/api/v1`**
  - Requires Org `OWNER` or `ADMIN` (`role: "OWNER"` restricted to `OWNER`).
  - Body: `{ email: string (email), organizationId: string, role?: "OWNER" | "ADMIN" | "MEMBER" (default "MEMBER"), expiresInDays?: int 1..30 (default 7) }`
  - `201`: `Invitation & { organization: { id, name, description }, sender: SafeUser }`
  - `409`: Already a member or active pending invitation exists.
- **`GET /invitation/api/v1/my`**
  - Query: `?status=PENDING|ACCEPTED|EXPIRED|REVOKED`
  - Auto-expires overdue `PENDING` rows before returning.
  - `200`: Invitations matching user's DB email.
- **`GET /invitation/api/v1/organization/:organizationId`**
  - Requires Org `OWNER` or `ADMIN`. Query: `?status=`
  - `200`: Organization's invitations.
- **`GET /invitation/api/v1/:id`**
  - Visible to recipient email or Org `OWNER`/`ADMIN`.
  - `200`: `Invitation` (syncs expired status if past `expiresAt`).
- **`POST /invitation/api/v1/:id/accept`**
  - Recipient email must match authenticated user's DB email (`403` otherwise).
  - Rejects `REVOKED` (`400`), `EXPIRED` (`400`), `ACCEPTED` (`409`).
  - Atomically marks `ACCEPTED` and creates `OrganizationMember` in `prisma.$transaction`.
  - `200`: `{ invitation, membership }`
- **`PATCH /invitation/api/v1/:id/revoke` & `DELETE /invitation/api/v1/:id`**
  - Requires Org `OWNER` or `ADMIN`. Only `PENDING` invitations can be revoked (`400` otherwise).
  - `200`: Updated `Invitation`

---

## 5. Error Formats Returned by Backend

Depending on middleware/controller layer, errors use one of:
- Zod validation (`400`): `{ success: false, errors: string[] }`
- Rate limit / 404 / global JSON error handler: `{ success: false, message: string }`
- Auth / Auth middleware (`400`/`401`/`409`): `{ message: string }`
- Resource controllers (`400`/`401`/`403`/`404`/`409`/`500`): `{ error: string }`

The frontend Axios error normalizer must handle all three keys (`errors`, `message`, `error`) uniformly.
