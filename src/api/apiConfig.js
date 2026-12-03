const normalizeBaseUrl = (url) => url.replace(/\/+$/, "");

// export const ADMIN_API_BASE_URL = normalizeBaseUrl(
//   import.meta.env.VITE_API_URL || "https://api-admin-rouge.vercel.app"
// );

export const ADMIN_API_BASE_URL =  "http://localhost:3000"

export const USER_API_BASE_URL = normalizeBaseUrl(
  import.meta.env.VITE_USER_API_URL || "https://event-userbackend.vercel.app"
);
