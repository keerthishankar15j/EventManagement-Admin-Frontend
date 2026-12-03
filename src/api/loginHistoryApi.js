import axios from "axios";
import { ADMIN_API_BASE_URL } from "./apiConfig";

export const getLoginHistory = async () => {
  const response = await axios.get(`${ADMIN_API_BASE_URL}/admin/login-history/history`);
  return response.data;
};

export const getUserLoginHistory = async (userId) => {
  const response = await axios.get(`${ADMIN_API_BASE_URL}/admin/login-history/history/${userId}`);
  return response.data;
};