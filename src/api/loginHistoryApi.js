import adminApi from "./axiosConfig";

export const getLoginHistory = async () => {
  const response = await adminApi.get("/admin/login-history/history");
  return response.data;
};

export const getUserLoginHistory = async (userId) => {
  const response = await adminApi.get(`/admin/login-history/history/${userId}`);
  return response.data;
};