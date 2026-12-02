import axios from "axios";

const isProduction = import.meta.env.PROD;
const defaultApiUrl = isProduction
  ? "https://matchwise-ai-1-3bpz.onrender.com/api"
  : "/api";

const normalizeApiPath = (pathname) => {
  const normalizedPath = pathname.replace(/\/+$/, "");
  const singleApiSuffix = normalizedPath.replace(/(?:\/api){2,}$/i, "/api");
  return /\/api$/i.test(singleApiSuffix)
    ? singleApiSuffix || "/api"
    : `${singleApiSuffix}/api`;
};

const resolveApiBaseUrl = (configuredUrl) => {
  if (!configuredUrl) return defaultApiUrl;

  const candidate = configuredUrl.trim();
  if (!candidate) return defaultApiUrl;

  // Relative API URLs are useful both for Vite's development proxy and for
  // Docker's same-origin Nginx proxy. Reject protocol-relative URLs.
  if (candidate.startsWith("/") && !candidate.startsWith("//")) {
    const pathOnly = candidate.split(/[?#]/, 1)[0] || "/api";
    return normalizeApiPath(pathOnly);
  }

  try {
    const parsedUrl = new URL(candidate);
    const isLoopback = ["localhost", "127.0.0.1", "[::1]"].includes(
      parsedUrl.hostname,
    );
    if (
      !["http:", "https:"].includes(parsedUrl.protocol) ||
      parsedUrl.username ||
      parsedUrl.password ||
      (isProduction && (parsedUrl.protocol !== "https:" || isLoopback))
    ) {
      return defaultApiUrl;
    }

    parsedUrl.search = "";
    parsedUrl.hash = "";
    parsedUrl.pathname = normalizeApiPath(parsedUrl.pathname);
    return parsedUrl.toString().replace(/\/+$/, "");
  } catch {
    return defaultApiUrl;
  }
};

const apiBaseURL = resolveApiBaseUrl(import.meta.env.VITE_API_URL);

const api = axios.create({
  baseURL: apiBaseURL,
  timeout: 120000,
  withCredentials: true,
});

// Guard against duplicate /api/ if a caller supplies a path starting with /api/
api.interceptors.request.use((config) => {
  if (config.url === "/api") {
    config.url = "/";
  } else if (config.url?.startsWith("/api/")) {
    config.url = config.url.slice("/api".length);
  }
  return config;
});

let isRefreshing = false;
let refreshSubscribers = [];
let refreshSuccessHandler = null;
let refreshFailureHandler = null;

export const setAuthHeader = (token) => {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
};

export const setCsrfHeader = (token) => {
  if (token) {
    api.defaults.headers.common["x-csrf-token"] = token;
  } else {
    delete api.defaults.headers.common["x-csrf-token"];
  }
};

export const registerRefreshHandlers = ({
  onTokenRefreshed,
  onRefreshFailed,
}) => {
  refreshSuccessHandler = onTokenRefreshed || null;
  refreshFailureHandler = onRefreshFailed || null;
};

export const clearRefreshHandlers = () => {
  refreshSuccessHandler = null;
  refreshFailureHandler = null;
  refreshSubscribers = [];
};

const notifyRefreshSuccess = (accessToken, csrfToken) => {
  if (refreshSuccessHandler) {
    refreshSuccessHandler({ accessToken, csrfToken });
  }

  refreshSubscribers.forEach((subscriber) => {
    subscriber.resolve({ accessToken, csrfToken });
  });
  refreshSubscribers = [];
};

const notifyRefreshFailure = (error) => {
  if (refreshFailureHandler) {
    refreshFailureHandler(error);
  }

  refreshSubscribers.forEach((subscriber) => {
    subscriber.reject(error);
  });
  refreshSubscribers = [];
};

const refreshAccessToken = async () => {
  const response = await api.post("/auth/refresh");
  return response.data;
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const url = originalRequest?.url || "";

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !url.includes("/auth/refresh") &&
      !url.includes("/auth/login") &&
      !url.includes("/auth/register")
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          refreshSubscribers.push({ resolve, reject });
        }).then(({ accessToken, csrfToken }) => {
          if (accessToken) {
            originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          }
          if (csrfToken) {
            originalRequest.headers["x-csrf-token"] = csrfToken;
          }
          return api(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const data = await refreshAccessToken();
        const { accessToken, csrfToken } = data;

        if (accessToken) setAuthHeader(accessToken);
        if (csrfToken) setCsrfHeader(csrfToken);
        notifyRefreshSuccess(accessToken, csrfToken);

        if (accessToken) {
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        }
        if (csrfToken) {
          originalRequest.headers["x-csrf-token"] = csrfToken;
        }

        return api(originalRequest);
      } catch (refreshError) {
        notifyRefreshFailure(refreshError);
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);

export default api;
