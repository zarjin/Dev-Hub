import axios from "axios";
import type { NormalizedApiError } from "@/types/api.types";

interface BackendErrorShape {
  errors?: unknown;
  message?: unknown;
  error?: unknown;
}

const codeFromStatus = (status: number): NormalizedApiError["code"] => {
  switch (status) {
    case 400:
    case 422:
      return "VALIDATION_ERROR";
    case 401:
      return "UNAUTHORIZED";
    case 403:
      return "FORBIDDEN";
    case 404:
      return "NOT_FOUND";
    case 409:
      return "CONFLICT";
    case 429:
      return "RATE_LIMITED";
    default:
      return status >= 500 ? "SERVER_ERROR" : "UNKNOWN_ERROR";
  }
};

const defaultMessageForStatus = (status: number): string => {
  switch (status) {
    case 400:
      return "Please check your input and try again.";
    case 401:
      return "Your session is invalid or has expired. Please sign in.";
    case 403:
      return "You do not have permission to perform this action.";
    case 404:
      return "The requested resource could not be found.";
    case 409:
      return "This resource already exists or conflicts with current state.";
    case 429:
      return "Too many requests. Please wait a moment and try again.";
    default:
      return status >= 500
        ? "A server error occurred. Please try again shortly."
        : "Something went wrong. Please try again.";
  }
};

export function normalizeApiError(error: unknown): NormalizedApiError {
  if (axios.isAxiosError(error)) {
    if (error.code === "ECONNABORTED") {
      return {
        status: 0,
        message: "Request timed out. Check your connection and try again.",
        details: [],
        code: "TIMEOUT_ERROR",
      };
    }

    if (!error.response) {
      return {
        status: 0,
        message: "Unable to reach the Dev Hub server. Verify it is running.",
        details: [],
        code: "NETWORK_ERROR",
      };
    }

    const status = error.response.status;
    const data = error.response.data as BackendErrorShape | undefined;

    if (data && Array.isArray(data.errors) && data.errors.length > 0) {
      const details = data.errors.filter(
        (item): item is string => typeof item === "string" && item.length > 0,
      );
      return {
        status,
        message: details[0] ?? defaultMessageForStatus(status),
        details,
        code: codeFromStatus(status),
      };
    }

    const rawMessage =
      typeof data?.error === "string"
        ? data.error
        : typeof data?.message === "string"
          ? data.message
          : null;

    return {
      status,
      message: rawMessage || defaultMessageForStatus(status),
      details: rawMessage ? [rawMessage] : [],
      code: codeFromStatus(status),
    };
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    "message" in error &&
    "code" in error
  ) {
    return error as NormalizedApiError;
  }

  return {
    status: 0,
    message: "An unexpected error occurred.",
    details: [],
    code: "UNKNOWN_ERROR",
  };
}
