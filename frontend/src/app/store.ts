import { configureStore } from "@reduxjs/toolkit";
import authReducer, {
  clearSession,
  setAccessToken,
} from "@/features/auth/authSlice";
import workspaceReducer from "@/features/workspace/workspaceSlice";
import { devHubApi } from "@/services/endpoints/devHubApi";
import { configureAxiosAuth } from "@/services/api/axiosClient";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    workspace: workspaceReducer,
    [devHubApi.reducerPath]: devHubApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(devHubApi.middleware),
});

configureAxiosAuth({
  getAccessToken: () => store.getState().auth.accessToken,
  onTokenRefreshed: (token) => {
    store.dispatch(setAccessToken(token));
  },
  onAuthFailure: () => {
    store.dispatch(clearSession());
    store.dispatch(devHubApi.util.resetApiState());
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
