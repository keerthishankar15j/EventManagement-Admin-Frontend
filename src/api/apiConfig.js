const normalizeBaseUrl = (url) => url.replace(/\/+$/, "");

export const ADMIN_API_BASE_URL = normalizeBaseUrl(
  import.meta.env.VITE_API_URL || "https://api-admin-rouge.vercel.app"
);

export const USER_API_BASE_URL = normalizeBaseUrl(
  import.meta.env.VITE_API_URL_USER || "https://event-userbackend.vercel.app"
);
