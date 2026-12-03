import axios from "axios";
import { clearAdminSession, getAdminToken } from "./adminAuth";

const DEFAULT_ADMIN_API_URL = "https://api-admin-rouge.vercel.app";
const DEFAULT_USER_API_URL = "https://event-userbackend.vercel.app";
export const ADMIN_API_URL =
  import.meta.env.VITE_API_URL || DEFAULT_ADMIN_API_URL;
export const USER_API_URL =
  import.meta.env.VITE_API_URL_USER || DEFAULT_USER_API_URL;
const adminApiOrigin = new URL(
  ADMIN_API_URL,
  window.location.origin
).origin;

const adminApi = axios.create({ baseURL: ADMIN_API_URL });
export const userApi = axios.create();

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

const redirectToLogin = () => {
  if (window.location.pathname !== "/admin-login") {
    window.location.replace("/admin-login");
  }
};

adminApi.interceptors.request.use((config) => {
  const requestUrl = getRequestUrl(config);

  if (!requestUrl || requestUrl.origin !== adminApiOrigin) {
    return config;
  }

  if (
    requestUrl.pathname.replace(/\/+$/, "") === "/admin/login" &&
    config.method?.toLowerCase() === "post"
  ) {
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

adminApi.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error.config && getRequestUrl(error.config);
    const isAuthenticationFailure =
      error.response?.status === 401 || error.response?.status === 403;

    if (
      requestUrl &&
      requestUrl.origin === adminApiOrigin &&
      requestUrl.pathname.replace(/\/+$/, "") !== "/admin/login" &&
      isAuthenticationFailure
    ) {
      clearAdminSession();
      redirectToLogin();
    }

    return Promise.reject(error);
  }
);

export default adminApi;
