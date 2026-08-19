import axios, { type AxiosError, type AxiosRequestConfig } from "axios";

// Get API base URL with SSR support
const getApiBaseUrl = () => {
  const url = import.meta.env.VITE_BACKEND_URL;
  return url ? `${url}/api` : "http://localhost:3001/api";
};

/** Base URL of the backend itself (no /api suffix) — used for the Socket.IO connection. */
export const getBackendUrl = () =>
  import.meta.env.VITE_BACKEND_URL ?? "http://localhost:3001";

// API client configuration using axios
const API_BASE_URL = getApiBaseUrl();

type ApiResponse<T = unknown> = {
  data?: T;
  message?: string;
  error?: string;
  statusCode?: number;
};

class ApiError extends Error {
  status: number;
  response?: unknown;

  constructor(message: string, status: number, response?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.response = response;
  }
}

// Create axios instance with default configuration
const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // Include cookies for authentication
  headers: {
    // "Content-Type": "application/json", // Let axios set this automatically
  },
  timeout: 30_000, // 30 seconds timeout
});

// Request interceptor for additional configuration
axiosInstance.interceptors.request.use(
  (config) => {
    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor for error handling
axiosInstance.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiResponse>) => {
    // eslint-disable-next-line no-useless-assignment
    let errorMessage = "Network error";
    let status = 0;

    if (error.response) {
      // Server responded with error status
      status = error.response.status;

      const errorData = error.response.data;
      errorMessage =
        errorData?.message ||
        errorData?.error ||
        `HTTP ${status}: ${error.response.statusText}`;
    } else if (error.request) {
      // Network error
      errorMessage = "Network error - please check your connection";
    } else {
      // Other error
      errorMessage = error.message || "An unexpected error occurred";
    }

    throw new ApiError(errorMessage, status, error.response?.data);
  },
);

export async function apiRequest<T = unknown>(
  endpoint: string,
  options: AxiosRequestConfig = {},
): Promise<T> {
  const response = await axiosInstance({
    url: endpoint,
    ...options,
    headers: {
      ...options.headers,
      // "ngrok-skip-browser-warning": "true",
      ...(options.data instanceof FormData
        ? { "Content-Type": undefined }
        : {}),
    },
  });

  // Handle different response structures
  const responseData = response.data as ApiResponse<T>;

  return responseData as T;
}

export const api = {
  get: <T = unknown>(endpoint: string, params?: Record<string, unknown>) =>
    apiRequest<T>(endpoint, {
      method: "GET",
      params, // axios handles query parameters automatically
    }),

  post: <T = unknown>(endpoint: string, data?: unknown) =>
    apiRequest<T>(endpoint, {
      method: "POST",
      data, // axios handles JSON serialization and FormData automatically
    }),

  patch: <T = unknown>(endpoint: string, data?: unknown) =>
    apiRequest<T>(endpoint, {
      method: "PATCH",
      data,
    }),

  put: <T = unknown>(endpoint: string, data?: unknown) =>
    apiRequest<T>(endpoint, {
      method: "PUT",
      data,
    }),

  delete: <T = unknown>(endpoint: string) =>
    apiRequest<T>(endpoint, {
      method: "DELETE",
    }),
};
