const normalizeBaseUrl = (url) => url.replace(/\/+$/, "");

export const ADMIN_API_BASE_URL = normalizeBaseUrl(
  import.meta.env.VITE_API_URL || "https://api-admin-rouge.vercel.app"
);

const DEFAULT_USER_API_BASE_URL = import.meta.env.DEV
  ? "http://localhost:2005"
  : "https://event-userbackend.vercel.app";

export const USER_API_BASE_URL = normalizeBaseUrl(
  import.meta.env.VITE_API_URL_USER || DEFAULT_USER_API_BASE_URL
);
