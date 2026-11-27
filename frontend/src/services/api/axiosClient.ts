import axios, {
  type AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from "axios";

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

interface AuthBridge {
  getAccessToken: () => string | null;
  onTokenRefreshed: (accessToken: string) => void;
  onAuthFailure: () => void;
}

const DEFAULT_API_URL = "http://localhost:3000";

export const getApiBaseUrl = (): string => {
  const configured = import.meta.env.VITE_API_URL?.trim();
  return (configured && configured.length > 0 ? configured : DEFAULT_API_URL).replace(
    /\/+$/,
    "",
  );
};

let authBridge: AuthBridge = {
  getAccessToken: () => null,
  onTokenRefreshed: () => undefined,
  onAuthFailure: () => undefined,
};

export const configureAxiosAuth = (bridge: AuthBridge) => {
  authBridge = bridge;
};

export const axiosClient: AxiosInstance = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 15000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

let refreshPromise: Promise<string | null> | null = null;

const refreshAccessToken = async (): Promise<string | null> => {
  if (!refreshPromise) {
    refreshPromise = axios
      .get<{ accessToken: string }>(`${getApiBaseUrl()}/auth/api/v1/refresh-token`, {
        withCredentials: true,
        timeout: 15000,
      })
      .then((response) => {
        const token = response.data?.accessToken ?? null;
        if (token) {
          authBridge.onTokenRefreshed(token);
        }
        return token;
      })
      .catch(() => {
        authBridge.onAuthFailure();
        return null;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
};

const AUTH_SKIP_REFRESH_PATHS = [
  "/auth/api/v1/login",
  "/auth/api/v1/register",
  "/auth/api/v1/refresh-token",
  "/auth/api/v1/logout",
];

axiosClient.interceptors.request.use((config) => {
  const token = authBridge.getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    const status = error.response?.status;
    const requestUrl = originalRequest?.url ?? "";

    const shouldSkipRefresh = AUTH_SKIP_REFRESH_PATHS.some((path) =>
      requestUrl.includes(path),
    );

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !shouldSkipRefresh &&
      authBridge.getAccessToken()
    ) {
      originalRequest._retry = true;
      const newToken = await refreshAccessToken();
      if (newToken) {
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return axiosClient(originalRequest);
      }
    }

    return Promise.reject(error);
  },
);
