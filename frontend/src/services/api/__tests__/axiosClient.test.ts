import axios from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axiosClient, configureAxiosAuth } from "@/services/api/axiosClient";

describe("axiosClient auth and refresh interceptor", () => {
  const originalAdapter = axiosClient.defaults.adapter;

  afterEach(() => {
    axiosClient.defaults.adapter = originalAdapter;
    vi.restoreAllMocks();
  });

  it("attaches Bearer token and retries once after 401 token refresh", async () => {
    let currentToken: string | null = "expired-token";
    const onTokenRefreshed = vi.fn((token: string) => {
      currentToken = token;
    });
    const onAuthFailure = vi.fn();

    configureAxiosAuth({
      getAccessToken: () => currentToken,
      onTokenRefreshed,
      onAuthFailure,
    });

    const adapterSpy = vi
      .fn()
      .mockRejectedValueOnce({
        isAxiosError: true,
        config: { url: "/task/api/v1", headers: {} },
        response: { status: 401, data: { message: "Unauthorized" } },
      })
      .mockResolvedValueOnce({
        status: 200,
        statusText: "OK",
        headers: {},
        config: { headers: {} },
        data: [{ id: "tsk_1" }],
      });

    axiosClient.defaults.adapter = adapterSpy;

    const refreshSpy = vi.spyOn(axios, "get").mockResolvedValueOnce({
      data: { accessToken: "fresh-token" },
    });

    const res = await axiosClient.get("/task/api/v1");

    expect(res.data).toEqual([{ id: "tsk_1" }]);
    expect(refreshSpy).toHaveBeenCalledTimes(1);
    expect(onTokenRefreshed).toHaveBeenCalledWith("fresh-token");
    expect(onAuthFailure).not.toHaveBeenCalled();
    expect(adapterSpy).toHaveBeenCalledTimes(2);
    expect(adapterSpy.mock.calls[1][0].headers.Authorization).toBe(
      "Bearer fresh-token",
    );
  });
});
