import type { BaseQueryFn } from "@reduxjs/toolkit/query";
import type { AxiosRequestConfig } from "axios";
import { axiosClient } from "@/services/api/axiosClient";
import type { NormalizedApiError } from "@/types/api.types";
import { normalizeApiError } from "@/utils/error";

export interface AxiosQueryArgs {
  url: string;
  method?: AxiosRequestConfig["method"];
  data?: unknown;
  params?: Record<string, unknown>;
}

export const axiosBaseQuery =
  (): BaseQueryFn<AxiosQueryArgs, unknown, NormalizedApiError> =>
  async ({ url, method = "GET", data, params }) => {
    try {
      const response = await axiosClient.request({
        url,
        method,
        data,
        params,
      });
      return { data: response.data };
    } catch (error) {
      return { error: normalizeApiError(error) };
    }
  };
