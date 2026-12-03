import axios from "axios";
import { ADMIN_API_BASE_URL } from "./apiConfig";

export const syncUsers = async () => {
  const response = await axios.post(`${ADMIN_API_BASE_URL}/admin/sync-users`);
  return response.data;
};

export const getAllUsers = async () => {
  const response = await axios.get(`${ADMIN_API_BASE_URL}/admin/users`);
  return response.data;
};

export const getUserById = async (id) => {
  const response = await axios.get(`${ADMIN_API_BASE_URL}/admin/users/${id}`);
  return response.data;
};