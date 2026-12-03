import adminApi, { ADMIN_API_URL } from "./axiosConfig";

const API_URL = ADMIN_API_URL.replace(/\/+$/, "");

export const getLoginHistory = async () => {
  const response = await adminApi.get(`${API_URL}/admin/login-history/history`);
  return response.data;
};

export const getUserLoginHistory = async (userId) => {
  const response = await adminApi.get(`${API_URL}/admin/login-history/history/${userId}`);
  return response.data;
};