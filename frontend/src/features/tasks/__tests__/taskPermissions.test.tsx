import { configureStore } from "@reduxjs/toolkit";
import { render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import authReducer, { setCredentials } from "@/features/auth/authSlice";
import workspaceReducer from "@/features/workspace/workspaceSlice";
import { TaskDetailPage } from "@/pages/tasks/TaskDetailPage";
import { axiosClient } from "@/services/api/axiosClient";
import { devHubApi } from "@/services/endpoints/devHubApi";

const makeStore = (userId: string) => {
  const store = configureStore({
    reducer: {
      auth: authReducer,
      workspace: workspaceReducer,
      [devHubApi.reducerPath]: devHubApi.reducer,
    },
    middleware: (getDefault) => getDefault().concat(devHubApi.middleware),
  });
  store.dispatch(
    setCredentials({
      accessToken: "jwt-token",
      user: {
        id: userId,
        email: `${userId}@example.com`,
        role: "DEVELOPER",
        username: userId,
      },
    }),
  );
  return store;
};

const mockTaskEndpoints = (
  orgRole: "OWNER" | "ADMIN" | "MEMBER",
  teamRole: "LEADER" | "MEMBER",
  assigneeId: string | null,
) => {
  return vi.spyOn(axiosClient, "request").mockImplementation(async (config) => {
    const url = config.url ?? "";
    if (url === "/task/api/v1/tsk_1") {
      return {
        data: {
          id: "tsk_1",
          title: "Lock down task permissions",
          description: "Test task",
          status: "TODO",
          priority: "MEDIUM",
          teamId: "team_1",
          assigneeId,
          assignee: null,
          dueDate: null,
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      } as never;
    }
    if (url === "/team/api/v1/team_1") {
      return {
        data: {
          id: "team_1",
          name: "Backend",
          description: null,
          organizationId: "org_1",
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      } as never;
    }
    if (url === "/organization/api/v1/org_1") {
      return {
        data: {
          id: "org_1",
          name: "Acme",
          description: null,
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      } as never;
    }
    if (url === "/organization/api/v1/org_1/members") {
      return {
        data: [
          {
            id: "om_1",
            role: orgRole,
            userId: "usr_1",
            organizationId: "org_1",
            joinedAt: "2026-01-01T00:00:00.000Z",
            user: {
              id: "usr_1",
              fullname: "User One",
              email: "usr_1@example.com",
              username: "usr_1",
              role: "DEVELOPER",
              createdAt: "2026-01-01T00:00:00.000Z",
              updatedAt: "2026-01-01T00:00:00.000Z",
            },
          },
        ],
      } as never;
    }
    if (url === "/team/api/v1/team_1/members") {
      return {
        data: [
          {
            id: "tm_1",
            role: teamRole,
            userId: "usr_1",
            teamId: "team_1",
            joinedAt: "2026-01-01T00:00:00.000Z",
            user: {
              id: "usr_1",
              fullname: "User One",
              email: "usr_1@example.com",
              username: "usr_1",
              role: "DEVELOPER",
              createdAt: "2026-01-01T00:00:00.000Z",
              updatedAt: "2026-01-01T00:00:00.000Z",
            },
          },
        ],
      } as never;
    }
    return { data: null } as never;
  });
};

describe("TaskDetailPage role-based UI controls", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("disables both Priority and Status for a non-assigned regular team member", async () => {
    mockTaskEndpoints("MEMBER", "MEMBER", "usr_other");
    const store = makeStore("usr_1");

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/tasks/tsk_1"]}>
          <Routes>
            <Route path="/tasks/:id" element={<TaskDetailPage />} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    await waitFor(() => {
      expect(screen.getByText("Lock down task permissions")).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByLabelText("Task priority")).toBeDisabled();
      expect(screen.getByLabelText("Task status")).toBeDisabled();
    });

    expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
    expect(
      screen.getByText(/Only the assigned member, Team Leaders, or Organization/i),
    ).toBeInTheDocument();
  });

  it("hides Edit/Delete and disables Priority while enabling Status for the assigned team member", async () => {
    mockTaskEndpoints("MEMBER", "MEMBER", "usr_1");
    const store = makeStore("usr_1");

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/tasks/tsk_1"]}>
          <Routes>
            <Route path="/tasks/:id" element={<TaskDetailPage />} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    await waitFor(() => {
      expect(screen.getByText("Lock down task permissions")).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByLabelText("Task priority")).toBeDisabled();
    });

    expect(screen.getByLabelText("Task status")).not.toBeDisabled();
    expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
  });

  it("shows Edit/Delete and enables Priority and Status for a team leader", async () => {
    mockTaskEndpoints("MEMBER", "LEADER", null);
    const store = makeStore("usr_1");

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/tasks/tsk_1"]}>
          <Routes>
            <Route path="/tasks/:id" element={<TaskDetailPage />} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
    });

    expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
    expect(screen.getByLabelText("Task priority")).not.toBeDisabled();
    expect(screen.getByLabelText("Task status")).not.toBeDisabled();
  });
});
