import axios from "axios";
import { useAuthStore } from "../stores/authStore";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8080";

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Request interceptor: attach bearer access token
apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
},
  (error) => Promise.reject(error)
);

// Response interceptor: handle unified envelope and 401 token refresh queue
apiClient.interceptors.response.use((response) => {
    // Backend standard: { success, message, data }
    return response.data;
  },
  async (error) => {
    const originalRequest = error.config;

    // Do not attempt refresh on auth login, register, or refresh requests
    const isAuthRoute = originalRequest?.url?.includes("/api/auth/login")
      || originalRequest?.url?.includes("/api/auth/refresh")
      || originalRequest?.url?.includes("/api/auth/mfa/")
      || originalRequest?.url?.includes("/api/admin/login")
      || originalRequest?.url?.includes("/api/admin/mfa/")
      || originalRequest?.url?.includes("/api/tenant/register");

    if (error.response?.status === 401 && !originalRequest?._retry && !isAuthRoute) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return apiClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = useAuthStore.getState().refreshToken;

      if (!refreshToken) {
        isRefreshing = false;
        useAuthStore.getState().logout();
        return Promise.reject(error);
      }

      try {
        const refreshResponse = await axios.post(`${API_BASE_URL}/api/auth/refresh`, { refreshToken });
        const newAccessToken = refreshResponse.data?.data?.accessToken || refreshResponse.data?.accessToken;

        if (newAccessToken) {
          useAuthStore.getState().setAccessToken(newAccessToken);
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          processQueue(null, newAccessToken);
          return apiClient(originalRequest);
        } else {
          throw new Error("Missing access token in refresh response");
        }
      } catch (refreshError) {
        processQueue(refreshError, null);
        useAuthStore.getState().logout();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    // Standardize humanized error message presentation
    let friendlyMessage = error.response?.data?.message;

    if (!friendlyMessage) {
      if (error.message === "Network Error" || error.code === "ERR_NETWORK" || !error.response) {
        friendlyMessage = "Unable to reach workspace services. Please check your internet connection or try again in a moment.";
      } else if (error.response?.status >= 500) {
        friendlyMessage = "The server encountered a temporary delay. Please refresh or try again shortly.";
      } else {
        friendlyMessage = error.message || "An unexpected error occurred. Please try again.";
      }
    }

    const normalizedError = {
      status: error.response?.status || 500,
      code: error.response?.data?.code || (error.response ? "SERVER_ERROR" : "CONNECTION_ERROR"),
      message: friendlyMessage,
      errors: error.response?.data?.errors || [],
      raw: error,
    };

    return Promise.reject(normalizedError);
  }
);

export default apiClient;
