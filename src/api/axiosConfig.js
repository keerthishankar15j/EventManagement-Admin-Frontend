import axios from "axios";
import { clearAdminSession, getAdminToken } from "./adminAuth";

const DEFAULT_ADMIN_API_URL = "https://api-admin-rouge.vercel.app";
const DEFAULT_USER_API_URL = "https://event-userbackend.vercel.app";
export const ADMIN_API_URL =
  import.meta.env.VITE_API_URL || DEFAULT_ADMIN_API_URL;
export const USER_API_URL = (
  import.meta.env.VITE_API_URL_USER || DEFAULT_USER_API_URL
).replace(/\/+$/, "");

const adminApi = axios.create({ baseURL: ADMIN_API_URL });
export const userApi = axios.create({ baseURL: USER_API_URL });
export const USER_LOGIN_API_URL = `${USER_API_URL}/admin/login`;

const trustedApiOrigins = new Set(
  [
    ADMIN_API_URL,
    USER_API_URL,
    DEFAULT_ADMIN_API_URL,
    DEFAULT_USER_API_URL,
    "http://localhost:3000",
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

const isUserLoginRequest = (url) =>
  url.origin === new URL(USER_LOGIN_API_URL).origin &&
  url.pathname.replace(/\/+$/, "") === new URL(USER_LOGIN_API_URL).pathname;

const redirectToLogin = () => {
  if (window.location.pathname !== "/admin-login") {
    window.location.replace("/admin-login");
  }
};

const configureAuthInterceptors = (client) => {
  client.interceptors.request.use((config) => {
    const requestUrl = getRequestUrl(config);

    if (!requestUrl || !trustedApiOrigins.has(requestUrl.origin)) {
      return config;
    }

    if (isUserLoginRequest(requestUrl)) {
      config.headers.delete("Authorization");
      return config;
    }

    const token = getAdminToken();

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
        !isUserLoginRequest(requestUrl) &&
        isAuthenticationFailure
      ) {
        clearAdminSession();
        redirectToLogin();
      }

      return Promise.reject(error);
    }
  );
};

configureAuthInterceptors(adminApi);
configureAuthInterceptors(userApi);

export default adminApi;
