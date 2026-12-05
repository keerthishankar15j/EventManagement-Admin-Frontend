import { useEffect, useMemo, useState } from "react";
import { getSignupUsers } from "../api/adminUserApi.js.js";
import "../styles/Userlogin.css";

const formatDate = (value) => {
  if (!value) return "Not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const safeText = (value, fallback = "Not available") =>
  typeof value === "string" && value.trim() ? value : fallback;

const Users = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const fetchUsers = async (initialLoad = false) => {
    if (!initialLoad) {
      setRefreshing(true);
      setError("");
    }

    try {
      const result = await getSignupUsers();
      if (!Array.isArray(result?.users)) {
        throw new Error("The signup service returned an invalid users list.");
      }
      setUsers(result.users);
    } catch (requestError) {
      const status = requestError.response?.status;
      setError(
        status
          ? `Unable to load registered users (${status}).`
          : requestError.message || "Unable to connect to the user service."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchUsers(true);
  }, []);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return users;
    return users.filter((user) =>
      [user.name, user.email, user.id, user.role, user.phone]
        .some((value) => String(value || "").toLowerCase().includes(query))
    );
  }, [users, search]);

  return (
    <div className="users-page">
      <div className="users-header">
        <div>
          <span className="users-label">USER MANAGEMENT</span>
          <h1>Users</h1>
          <p>View accounts registered in the event management system.</p>
        </div>
        <button
          type="button"
          className="refresh-btn"
          onClick={() => fetchUsers(false)}
          disabled={refreshing}
        >
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div className="users-error">
          <span>!</span>
          <div>
            <strong>Unable to load users</strong>
            <p>{error}</p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="users-loading">
          <div className="loading-spinner"></div>
          <h3>Loading users...</h3>
        </div>
      ) : (
        <>
          <div className="users-toolbar">
            <div className="search-box">
              <span>Search</span>
              <input
                type="text"
                placeholder="Search name, email, or user ID..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <div className="record-count">
              Showing <strong>{filteredUsers.length}</strong> of{" "}
              <strong>{users.length}</strong> users
            </div>
          </div>

          <div className="users-table-container">
            <table className="users-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Email</th>
                  <th>User ID</th>
                  <th>Role</th>
                  <th>Phone</th>
                  <th>Registered</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="empty-table">
                      {error ? "Users could not be loaded." : "No users found."}
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => (
                    <tr key={user.id || user._id || user.email}>
                      <td>
                        <div className="user-info">
                          <div className="user-avatar">
                            {safeText(user.name, "U").charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <strong>{safeText(user.name, "Unknown User")}</strong>
                          </div>
                        </div>
                      </td>
                      <td>{safeText(user.email)}</td>
                      <td>{safeText(user.id || user._id)}</td>
                      <td>{safeText(user.role)}</td>
                      <td>{safeText(user.phone)}</td>
                      <td>{formatDate(user.createdAt)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};

export default Users;
