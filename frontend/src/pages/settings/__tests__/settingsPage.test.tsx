import { configureStore } from "@reduxjs/toolkit";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import authReducer, { setCredentials } from "@/features/auth/authSlice";
import workspaceReducer from "@/features/workspace/workspaceSlice";
import { SettingsPage } from "@/pages/settings/SettingsPage";
import { axiosClient } from "@/services/api/axiosClient";
import { devHubApi } from "@/services/endpoints/devHubApi";

const createStore = () => {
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
        id: "usr_1",
        fullname: "Alice",
        username: "alice",
        email: "alice@example.com",
        role: "DEVELOPER",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    }),
  );
  return store;
};

describe("SettingsPage user profile and security integration", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("loads current user profile, updates profile details, and changes password", async () => {
    const store = createStore();
    const user = userEvent.setup();

    const requestSpy = vi
      .spyOn(axiosClient, "request")
      .mockImplementation(async (config) => {
        if (config.url === "/user/api/v1/me" && config.method === "GET") {
          return {
            data: {
              id: "usr_1",
              fullname: "Alice",
              username: "alice",
              email: "alice@example.com",
              role: "DEVELOPER",
              createdAt: "2026-01-01T00:00:00.000Z",
              updatedAt: "2026-01-01T00:00:00.000Z",
            },
          } as never;
        }
        if (config.url === "/user/api/v1/me" && config.method === "PATCH") {
          return {
            data: {
              id: "usr_1",
              fullname: "Alice Lovelace",
              username: "alice",
              email: "alice@example.com",
              role: "DEVELOPER",
              createdAt: "2026-01-01T00:00:00.000Z",
              updatedAt: "2026-01-02T00:00:00.000Z",
            },
          } as never;
        }
        if (config.url === "/user/api/v1/me/password" && config.method === "PATCH") {
          return { data: { message: "Password updated successfully" } } as never;
        }
        if (config.url === "/organization/api/v1") {
          return { data: [] } as never;
        }
        return { data: null } as never;
      });

    render(
      <Provider store={store}>
        <MemoryRouter>
          <SettingsPage />
        </MemoryRouter>
      </Provider>,
    );

    const fullnameInput = await screen.findByLabelText("Full Name");
    await user.clear(fullnameInput);
    await user.type(fullnameInput, "Alice Lovelace");
    await user.click(screen.getByRole("button", { name: "Save Profile" }));

    await waitFor(() => {
      expect(store.getState().auth.user?.fullname).toBe("Alice Lovelace");
    });

    await user.type(screen.getByLabelText("Current Password"), "Password123!");
    await user.type(screen.getByLabelText("New Password"), "NewPassword123!");
    await user.type(
      screen.getByLabelText("Confirm New Password"),
      "NewPassword123!",
    );
    await user.click(screen.getByRole("button", { name: "Update Password" }));

    await waitFor(() => {
      expect(requestSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          url: "/user/api/v1/me/password",
          method: "PATCH",
          data: {
            currentPassword: "Password123!",
            newPassword: "NewPassword123!",
          },
        }),
      );
    });
  });
});
