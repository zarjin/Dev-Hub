import { AxiosError, AxiosHeaders } from "axios";
import { describe, expect, it } from "vitest";
import { normalizeApiError } from "@/utils/error";

const makeAxiosError = (status: number, data: unknown, code?: string) => {
  const error = new AxiosError("Request failed", code);
  if (status > 0) {
    error.response = {
      status,
      statusText: "Error",
      headers: new AxiosHeaders(),
      config: { headers: new AxiosHeaders() },
      data,
    };
  }
  return error;
};

describe("normalizeApiError", () => {
  it("normalizes Zod validation errors array", () => {
    const err = makeAxiosError(400, {
      success: false,
      errors: ["Title is required", "Team ID is required"],
    });
    const normalized = normalizeApiError(err);
    expect(normalized.status).toBe(400);
    expect(normalized.code).toBe("VALIDATION_ERROR");
    expect(normalized.message).toBe("Title is required");
    expect(normalized.details).toEqual([
      "Title is required",
      "Team ID is required",
    ]);
  });

  it("normalizes controller { error } and auth { message } responses", () => {
    expect(
      normalizeApiError(makeAxiosError(403, { error: "Forbidden" })),
    ).toMatchObject({
      status: 403,
      code: "FORBIDDEN",
      message: "Forbidden",
    });

    expect(
      normalizeApiError(
        makeAxiosError(409, { message: "User already exists" }),
      ),
    ).toMatchObject({
      status: 409,
      code: "CONFLICT",
      message: "User already exists",
    });

    expect(
      normalizeApiError(makeAxiosError(429, { message: "Too many requests" })),
    ).toMatchObject({
      status: 429,
      code: "RATE_LIMITED",
      message: "Too many requests",
    });
  });

  it("normalizes network and timeout errors safely", () => {
    const timeoutErr = makeAxiosError(0, undefined, "ECONNABORTED");
    expect(normalizeApiError(timeoutErr)).toMatchObject({
      status: 0,
      code: "TIMEOUT_ERROR",
    });

    const networkErr = makeAxiosError(0, undefined);
    expect(normalizeApiError(networkErr)).toMatchObject({
      status: 0,
      code: "NETWORK_ERROR",
    });
  });
});
