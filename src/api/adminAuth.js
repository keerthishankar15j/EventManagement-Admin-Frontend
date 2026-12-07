const ADMIN_TOKEN_KEY = "adminToken";
const ADMIN_DETAILS_KEY = "adminDetails";

export const getAdminToken = () =>
  sessionStorage.getItem(ADMIN_TOKEN_KEY);

export const getUserBackendAdminToken = () => getAdminToken();

export const getAdminDetails = () => {
  const storedDetails = sessionStorage.getItem(ADMIN_DETAILS_KEY);

  if (!storedDetails) {
    return null;
  }

  try {
    const adminDetails = JSON.parse(storedDetails);

    return adminDetails &&
      typeof adminDetails === "object" &&
      !Array.isArray(adminDetails)
      ? adminDetails
      : null;
  } catch {
    clearAdminSession();
    return null;
  }
};

export const hasAdminSession = () => {
  const token = getAdminToken();
  const admin = getAdminDetails();
  const adminId = admin?.id ?? admin?._id;

  const hasValidSession =
    Boolean(token?.trim()) &&
    typeof adminId === "string" &&
    adminId.length > 0 &&
    typeof admin?.email === "string" &&
    admin.role === "admin";

  if (!hasValidSession && (token || admin)) {
    clearAdminSession();
  }

  return hasValidSession;
};

export const saveAdminSession = (token, admin) => {
  const adminId = admin?.id ?? admin?._id;

  if (typeof token !== "string" || !token.trim()) {
    throw new Error("The login response did not contain a valid token.");
  }

  if (
    !admin ||
    typeof admin !== "object" ||
    Array.isArray(admin) ||
    typeof adminId !== "string" ||
    !adminId.trim() ||
    typeof admin.email !== "string" ||
    !admin.email.trim() ||
    admin.role !== "admin"
  ) {
    throw new Error("The login response did not contain valid admin details.");
  }

  const safeAdminDetails = {
    id: adminId.trim(),
    email: admin.email.trim(),
    role: admin.role,
  };

  if (typeof admin.name === "string") {
    safeAdminDetails.name = admin.name;
  }

  sessionStorage.setItem(ADMIN_TOKEN_KEY, token.trim());
  sessionStorage.setItem(ADMIN_DETAILS_KEY, JSON.stringify(safeAdminDetails));
};

export const clearAdminSession = () => {
  sessionStorage.removeItem(ADMIN_TOKEN_KEY);
  sessionStorage.removeItem(ADMIN_DETAILS_KEY);
};
