import adminApi, { ADMIN_API_URL } from "./axiosConfig";

const API_URL = ADMIN_API_URL.replace(/\/+$/, "");

export const syncUsers = async () => {
  const response = await adminApi.post(`${API_URL}/admin/sync-users`);
  return response.data;
};

export const getAllUsers = async () => {
  const response = await adminApi.get(`${API_URL}/admin/users`);
  return response.data;
};

export const getUserById = async (id) => {
  const response = await adminApi.get(`${API_URL}/admin/users/${id}`);
  return response.data;
};