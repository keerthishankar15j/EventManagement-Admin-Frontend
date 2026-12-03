import adminApi from "./axiosConfig";

export const syncUsers = async () => {
  const response = await adminApi.post("/admin/sync-users");
  return response.data;
};

export const getAllUsers = async () => {
  const response = await adminApi.get("/admin/users");
  return response.data;
};

export const getUserById = async (id) => {
  const response = await adminApi.get(`/admin/users/${id}`);
  return response.data;
};