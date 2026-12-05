import adminApi from "./axiosConfig";

export const getLoginHistory = async (params = {}, signal) => {
  const response = await adminApi.get("/login-activity/events", {
    params,
    signal,
  });
  return response.data;
};

export const getSecurityLoginEvents = getLoginHistory;

export const extractLoginEvents = (result) => {
  if (Array.isArray(result)) {
    return { events: result, total: result.length, page: 1, limit: result.length };
  }

  if (Array.isArray(result?.data?.events)) {
    return {
      events: result.data.events,
      total: Number.isFinite(result.data.total) ? result.data.total : result.data.events.length,
      page: Number.isFinite(result.data.page) ? result.data.page : 1,
      limit: Number.isFinite(result.data.limit) ? result.data.limit : result.data.events.length,
    };
  }

  if (Array.isArray(result?.events)) {
    return {
      events: result.events,
      total: Number.isFinite(result.total) ? result.total : result.events.length,
      page: Number.isFinite(result.page) ? result.page : 1,
      limit: Number.isFinite(result.limit) ? result.limit : result.events.length,
    };
  }

  return { events: [], total: 0, page: 1, limit: 100 };
};