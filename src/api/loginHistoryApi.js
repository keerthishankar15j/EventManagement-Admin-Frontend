import adminApi from "./axiosConfig";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export const getLoginHistory = async () => {
  const response = await adminApi.get(`${API_URL}/admin/login-history/history`);
  return response.data;
};

export const getUserLoginHistory = async (userId) => {
  const response = await adminApi.get(`${API_URL}/admin/login-history/history/${userId}`);
  return response.data;
};