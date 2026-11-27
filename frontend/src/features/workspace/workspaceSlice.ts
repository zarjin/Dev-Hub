import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type ThemeMode = "light" | "dark" | "system";

const THEME_STORAGE_KEY = "devhub_theme";
const SIDEBAR_STORAGE_KEY = "devhub_sidebar_collapsed";
const ACTIVE_ORG_STORAGE_KEY = "devhub_active_org";
const READ_ALERTS_STORAGE_KEY = "devhub_read_alerts";

const safeGetStorage = (key: string): string | null => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

const safeSetStorage = (key: string, value: string) => {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage errors in restricted environments
  }
};

const loadInitialTheme = (): ThemeMode => {
  const stored = safeGetStorage(THEME_STORAGE_KEY);
  if (stored === "light" || stored === "dark" || stored === "system") {
    return stored;
  }
  return "system";
};

const loadReadAlerts = (): Record<string, string[]> => {
  const raw = safeGetStorage(READ_ALERTS_STORAGE_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed === "object" && parsed !== null) {
      return parsed as Record<string, string[]>;
    }
  } catch {
    // Ignore invalid JSON
  }
  return {};
};

export interface WorkspaceState {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  activeOrganizationId: string | null;
  readAlertIdsByUser: Record<string, string[]>;
}

const initialState: WorkspaceState = {
  theme: loadInitialTheme(),
  sidebarCollapsed: safeGetStorage(SIDEBAR_STORAGE_KEY) === "true",
  activeOrganizationId: safeGetStorage(ACTIVE_ORG_STORAGE_KEY),
  readAlertIdsByUser: loadReadAlerts(),
};

const workspaceSlice = createSlice({
  name: "workspace",
  initialState,
  reducers: {
    setTheme(state, action: PayloadAction<ThemeMode>) {
      state.theme = action.payload;
      safeSetStorage(THEME_STORAGE_KEY, action.payload);
    },
    toggleSidebar(state) {
      state.sidebarCollapsed = !state.sidebarCollapsed;
      safeSetStorage(SIDEBAR_STORAGE_KEY, String(state.sidebarCollapsed));
    },
    setSidebarCollapsed(state, action: PayloadAction<boolean>) {
      state.sidebarCollapsed = action.payload;
      safeSetStorage(SIDEBAR_STORAGE_KEY, String(action.payload));
    },
    setActiveOrganizationId(state, action: PayloadAction<string | null>) {
      state.activeOrganizationId = action.payload;
      if (action.payload) {
        safeSetStorage(ACTIVE_ORG_STORAGE_KEY, action.payload);
      } else {
        try {
          window.localStorage.removeItem(ACTIVE_ORG_STORAGE_KEY);
        } catch {
          // Ignore
        }
      }
    },
    markAlertRead(
      state,
      action: PayloadAction<{ userId: string; alertId: string }>,
    ) {
      const { userId, alertId } = action.payload;
      const existing = state.readAlertIdsByUser[userId] ?? [];
      if (!existing.includes(alertId)) {
        state.readAlertIdsByUser[userId] = [...existing, alertId];
        safeSetStorage(
          READ_ALERTS_STORAGE_KEY,
          JSON.stringify(state.readAlertIdsByUser),
        );
      }
    },
    markAllAlertsRead(
      state,
      action: PayloadAction<{ userId: string; alertIds: string[] }>,
    ) {
      const { userId, alertIds } = action.payload;
      const merged = Array.from(
        new Set([...(state.readAlertIdsByUser[userId] ?? []), ...alertIds]),
      );
      state.readAlertIdsByUser[userId] = merged;
      safeSetStorage(
        READ_ALERTS_STORAGE_KEY,
        JSON.stringify(state.readAlertIdsByUser),
      );
    },
  },
});

export const {
  setTheme,
  toggleSidebar,
  setSidebarCollapsed,
  setActiveOrganizationId,
  markAlertRead,
  markAllAlertsRead,
} = workspaceSlice.actions;

export default workspaceSlice.reducer;
