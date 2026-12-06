import adminApi from "./axiosConfig";

const getApiData = (response, description) => {
  if (!response.data?.success || !response.data?.data) {
    throw new Error(
      response.data?.message || `Unable to load ${description}.`
    );
  }

  return response.data.data;
};

export const getSuspiciousUsers = async (params, signal) => {
  const response = await adminApi.get("/login-activity/suspicious-users", {
    params,
    signal,
  });
  const data = getApiData(response, "suspicious users");

  const users = Array.isArray(data.users)
    ? data.users
    : Array.isArray(data)
      ? data
      : null;

  if (!users) {
    throw new Error("The suspicious users response has an unexpected format.");
  }

  return {
    ...data,
    users,
    total: response.data.pagination?.total ?? data.total ?? users.length,
    page: response.data.pagination?.page ?? data.page ?? params.page ?? 1,
    limit: response.data.pagination?.limit ?? data.limit ?? params.limit ?? 50,
  };
};

export const getUserAssessment = async (userId, signal) => {
  const response = await adminApi.get(
    `/login-activity/suspicious-users/${encodeURIComponent(userId)}`,
    { signal }
  );
  return getApiData(response, "user risk assessment");
};

export const getLoginEvent = async (eventId, signal) => {
  const response = await adminApi.get(
    `/login-activity/events/${encodeURIComponent(eventId)}`,
    { signal }
  );
  return getApiData(response, "related login activity");
};
