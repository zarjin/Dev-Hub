import { configureStore } from "@reduxjs/toolkit";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import authReducer, {
  clearSession,
  setCredentials,
  setInitializing,
} from "@/features/auth/authSlice";
import { GuestRoute, ProtectedRoute } from "@/features/auth/RouteGuards";
import workspaceReducer from "@/features/workspace/workspaceSlice";
import { LoginPage } from "@/pages/auth/LoginPage";
import { RegisterPage } from "@/pages/auth/RegisterPage";
import { axiosClient } from "@/services/api/axiosClient";
import { devHubApi } from "@/services/endpoints/devHubApi";

const createTestStore = () =>
  configureStore({
    reducer: {
      auth: authReducer,
      workspace: workspaceReducer,
      [devHubApi.reducerPath]: devHubApi.reducer,
    },
    middleware: (getDefault) => getDefault().concat(devHubApi.middleware),
  });

describe("Auth state, route guards, and auth forms", () => {
  it("redirects unauthenticated users from ProtectedRoute to /login", () => {
    const store = createTestStore();
    store.dispatch(clearSession());

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/dashboard"]}>
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<div>Private Dashboard</div>} />
            </Route>
            <Route path="/login" element={<div>Login Screen</div>} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    expect(screen.getByText("Login Screen")).toBeInTheDocument();
  });

  it("shows loading state while auth session is initializing", () => {
    const store = createTestStore();
    store.dispatch(setInitializing());

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/dashboard"]}>
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<div>Private Dashboard</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    expect(screen.getByText("Verifying your session...")).toBeInTheDocument();
  });

  it("redirects authenticated users away from GuestRoute to /dashboard", () => {
    const store = createTestStore();
    store.dispatch(
      setCredentials({
        accessToken: "token-123",
        user: {
          id: "usr_1",
          email: "alice@example.com",
          role: "DEVELOPER",
          username: "alice",
        },
      }),
    );

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/login"]}>
          <Routes>
            <Route element={<GuestRoute />}>
              <Route path="/login" element={<div>Login Screen</div>} />
            </Route>
            <Route path="/dashboard" element={<div>Private Dashboard</div>} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    expect(screen.getByText("Private Dashboard")).toBeInTheDocument();
  });

  it("validates login form, toggles password visibility, and stores credentials in memory", async () => {
    const store = createTestStore();
    store.dispatch(clearSession());
    const user = userEvent.setup();

    const requestSpy = vi.spyOn(axiosClient, "request").mockResolvedValueOnce({
      data: {
        accessToken: "mem-jwt-token",
        user: {
          id: "usr_1",
          fullname: "Alice",
          username: "alice",
          email: "alice@example.com",
          role: "DEVELOPER",
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      },
    } as never);

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/login"]}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/dashboard" element={<div>Dashboard Home</div>} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    const passwordInput = screen.getByLabelText("Password");
    expect(passwordInput).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(passwordInput).toHaveAttribute("type", "text");

    await user.type(screen.getByLabelText("Email"), "alice@example.com");
    await user.type(passwordInput, "Password123!");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => {
      expect(screen.getByText("Dashboard Home")).toBeInTheDocument();
    });

    expect(store.getState().auth.accessToken).toBe("mem-jwt-token");
    expect(store.getState().auth.user?.username).toBe("alice");
    expect(window.localStorage.getItem("accessToken")).toBeNull();
    requestSpy.mockRestore();
  });

  it("registers account without auto-login and redirects to /login", async () => {
    const store = createTestStore();
    store.dispatch(clearSession());
    const user = userEvent.setup();

    const requestSpy = vi.spyOn(axiosClient, "request").mockResolvedValueOnce({
      data: {
        id: "usr_2",
        fullname: "Bob Builder",
        username: "bob",
        email: "bob@example.com",
        role: "DEVELOPER",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    } as never);

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/register"]}>
          <Routes>
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/login" element={<div>Login Target</div>} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    await user.type(screen.getByLabelText("Username"), "bob");
    await user.type(screen.getByLabelText("Email"), "bob@example.com");
    await user.type(screen.getByLabelText("Password"), "Password123!");
    await user.type(screen.getByLabelText("Confirm password"), "Password123!");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    await waitFor(() => {
      expect(screen.getByText("Login Target")).toBeInTheDocument();
    });

    expect(store.getState().auth.status).toBe("unauthenticated");
    requestSpy.mockRestore();
  });
});
