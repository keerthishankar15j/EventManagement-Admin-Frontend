import adminApi from "./axiosConfig";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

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