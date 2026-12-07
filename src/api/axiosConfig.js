import axios from "axios";
import {
  clearAdminSession,
  getAdminToken,
  getUserBackendAdminToken,
} from "./adminAuth";
import {
  ADMIN_API_BASE_URL,
  USER_API_BASE_URL,
} from "./apiConfig";

export const ADMIN_API_URL = ADMIN_API_BASE_URL;
export const USER_API_URL = USER_API_BASE_URL;

const adminApi = axios.create({ baseURL: ADMIN_API_URL });
export const userApi = axios.create({ baseURL: USER_API_URL });
export const USER_LOGIN_API_URL = `${USER_API_URL}/admin/login`;
export const USER_SIGNUP_API_URL = `${USER_API_URL}/signup/get`;

const trustedApiOrigins = new Set(
  [
    ADMIN_API_URL,
    USER_API_URL,
    // "http://localhost:3000",
  ].map((apiUrl) => new URL(apiUrl, window.location.origin).origin)
);

const getRequestUrl = (config) => {
  try {
    return new URL(
      config.url,
      config.baseURL || window.location.origin
    );
  } catch {
    return null;
  }
};

const isPublicUserRequest = (url) =>
  [USER_LOGIN_API_URL, USER_SIGNUP_API_URL].some((endpoint) => {
    const endpointUrl = new URL(endpoint);
    return (
      url.origin === endpointUrl.origin &&
      url.pathname.replace(/\/+$/, "") === endpointUrl.pathname
    );
  });

const redirectToLogin = () => {
  if (window.location.pathname !== "/admin-login") {
    window.location.replace("/admin-login");
  }
};

const configureAuthInterceptors = (client, getToken) => {
  client.interceptors.request.use((config) => {
    const requestUrl = getRequestUrl(config);

    if (!requestUrl || !trustedApiOrigins.has(requestUrl.origin)) {
      return config;
    }

    if (isPublicUserRequest(requestUrl)) {
      config.headers.delete("Authorization");
      return config;
    }

    const token = getToken();

    if (!token) {
      clearAdminSession();
      redirectToLogin();
      return Promise.reject(new Error("Admin authentication is required."));
    }

    config.headers.set("Authorization", `Bearer ${token}`);
    return config;
  });

  client.interceptors.response.use(
    (response) => response,
    (error) => {
      const requestUrl = error.config && getRequestUrl(error.config);
      const isAuthenticationFailure =
        error.response?.status === 401 || error.response?.status === 403;

      if (
        requestUrl &&
        trustedApiOrigins.has(requestUrl.origin) &&
        !isPublicUserRequest(requestUrl) &&
        isAuthenticationFailure
      ) {
        clearAdminSession();
        redirectToLogin();
      }

      return Promise.reject(error);
    }
  );
};

configureAuthInterceptors(adminApi, getAdminToken);
configureAuthInterceptors(userApi, getUserBackendAdminToken);

export default adminApi;
