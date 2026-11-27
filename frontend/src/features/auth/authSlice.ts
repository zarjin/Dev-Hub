import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { AuthSessionUser } from "@/types/api.types";

export type AuthStatus =
  | "idle"
  | "initializing"
  | "authenticated"
  | "unauthenticated";

export interface AuthState {
  status: AuthStatus;
  accessToken: string | null;
  user: AuthSessionUser | null;
}

const initialState: AuthState = {
  status: "idle",
  accessToken: null,
  user: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setInitializing(state) {
      state.status = "initializing";
    },
    setCredentials(
      state,
      action: PayloadAction<{
        accessToken: string;
        user: AuthSessionUser;
      }>,
    ) {
      state.status = "authenticated";
      state.accessToken = action.payload.accessToken;
      state.user = action.payload.user;
    },
    setAccessToken(state, action: PayloadAction<string>) {
      state.accessToken = action.payload;
      if (state.user) {
        state.status = "authenticated";
      }
    },
    mergeSessionUser(state, action: PayloadAction<Partial<AuthSessionUser>>) {
      if (state.user) {
        state.user = { ...state.user, ...action.payload };
      }
    },
    clearSession(state) {
      state.status = "unauthenticated";
      state.accessToken = null;
      state.user = null;
    },
  },
});

export const {
  setInitializing,
  setCredentials,
  setAccessToken,
  mergeSessionUser,
  clearSession,
} = authSlice.actions;

export default authSlice.reducer;
