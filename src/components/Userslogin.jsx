import React, { useEffect, useState } from "react";
import { USER_API_BASE_URL } from "../api/apiConfig";
import "../styles/Userlogin.css";

// =====================================================
// ADMIN USERS PAGE
// =====================================================

const Admin_users = () => {

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  // ===================================================
  // GET USER DATA
  // ===================================================

  const fetchUsers = async (initialLoad = false) => {

    try {

      // First page load only
      if (initialLoad) {
        setLoading(true);
      }

      // Manual refresh only
      if (!initialLoad) {
        setRefreshing(true);
      }

      setError("");

      const adminToken = localStorage.getItem("adminToken");

      if (!adminToken) {
        throw new Error("Admin session token is missing. Please log in again.");
      }

      const response = await fetch(
        `${USER_API_BASE_URL}/admin/users`,
        {
          headers: {
            Authorization: `Bearer ${adminToken}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(
          `Server Error: ${response.status}`
        );
      }

      const result = await response.json();

      console.log(
        "Admin Users Response:",
        result
      );

      // =================================================
      // GET USERS ARRAY
      // =================================================

      let userList = [];

      if (
        result.success &&
        Array.isArray(result.users)
      ) {
        userList = result.users;
      }
      else if (
        result.success &&
        Array.isArray(result.data?.users)
      ) {
        userList = result.data.users;
      }
      else if (
        result.success &&
        Array.isArray(result.data)
      ) {
        userList = result.data;
      }

      console.log(
        "Users received:",
        userList
      );

      setUsers(userList);

    } catch (error) {

      console.error("Admin Users Error:", error);

      setError(
        error instanceof TypeError
          ? "Unable to connect to the admin server"
          : error.message || "Unable to load admin users"
      );

    } finally {

      if (initialLoad) {
        setLoading(false);
      }

      setRefreshing(false);

    }

  };

  // ===================================================
  // LOAD USERS ONLY ONCE
  // ===================================================

  useEffect(() => {

    console.log(
      "USERS PAGE: Initial API call"
    );

    fetchUsers(true);

    // IMPORTANT:
    // NO setInterval()
    // NO automatic refresh

  }, []);

  // ===================================================
  // FORMAT DATE
  // ===================================================

  const formatDate = (date) => {

    if (!date) {
      return "Not available";
    }

    const parsedDate = new Date(date);

    if (isNaN(parsedDate.getTime())) {
      return "Invalid date";
    }

    return parsedDate.toLocaleString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }
    );

  };

  // ===================================================
  // SEARCH
  // ===================================================

  const filteredUsers = users.filter(
    (user) => {

      const searchText =
        search.toLowerCase().trim();

      return (

        String(
          user.name || ""
        )
          .toLowerCase()
          .includes(searchText)

        ||

        String(
          user.email || ""
        )
          .toLowerCase()
          .includes(searchText)

        ||

        String(
          user.role || ""
        )
          .toLowerCase()
          .includes(searchText)

      );

    }
  );

  // ===================================================
  // STATISTICS
  // ===================================================

  const adminCount = users.filter(
    (user) => String(user.role || "").toLowerCase() === "admin"
  ).length;

  const regularUserCount = users.filter(
    (user) => String(user.role || "").toLowerCase() === "user"
  ).length;

  // ===================================================
  // INITIAL LOADING
  // ===================================================

  if (loading) {

    return (

      <div className="users-page">

        <div className="users-loading">

          <div className="loading-spinner"></div>

          <h3>
            Loading User Activity...
          </h3>

          <p>
            Fetching user details
          </p>

        </div>

      </div>

    );

  }

  // ===================================================
  // MAIN PAGE
  // ===================================================

  return (

    <div className="users-page">

      {/* =================================================
          HEADER
      ================================================= */}

      <div className="users-header">

        <div>

          <span className="users-label">
            USER MANAGEMENT
          </span>

          <h1>
            Login Activity
          </h1>

          <p>
            Monitor user login and logout
            activity from the event management
            system.
          </p>

        </div>

        {/* =================================================
            MANUAL REFRESH
        ================================================= */}

        <button
          type="button"
          className="refresh-btn"
          onClick={() => fetchUsers(false)}
          disabled={refreshing}
        >

          {refreshing
            ? "↻ Refreshing..."
            : "↻ Refresh"}

        </button>

      </div>

      {/* =================================================
          ERROR
      ================================================= */}

      {error && (

        <div className="users-error">

          <span>
            ⚠
          </span>

          <div>

            <strong>
              Unable to load users
            </strong>

            <p>
              {error}
            </p>

          </div>

        </div>

      )}

      {/* =================================================
          STATISTICS
      ================================================= */}

      <div className="users-stats">

        {/* TOTAL */}

        <div className="stat-card">

          <div className="stat-icon">
            👥
          </div>

          <div>

            <span>
              Total Users
            </span>

            <strong>
              {users.length}
            </strong>

          </div>

        </div>


        {/* ACTIVE */}

        <div className="stat-card">

          <div className="stat-icon">
            ●
          </div>

          <div>

            <span>
              Admins
            </span>

            <strong>
              {adminCount}
            </strong>

          </div>

        </div>


        {/* LOGGED OUT */}

        <div className="stat-card">

          <div className="stat-icon">
            ✓
          </div>

          <div>

            <span>
              Standard Users
            </span>

            <strong>
              {regularUserCount}
            </strong>

          </div>

        </div>

      </div>

      {/* =================================================
          SEARCH
      ================================================= */}

      <div className="users-toolbar">

        <div className="search-box">

          <span>
            🔍
          </span>

          <input
            type="text"
            placeholder="Search name, email or role..."
            value={search}
            onChange={(e) =>
              setSearch(e.target.value)
            }
          />

        </div>

        <div className="record-count">

          Showing{" "}

          <strong>
            {filteredUsers.length}
          </strong>

          {" "}of{" "}

          <strong>
            {users.length}
          </strong>

        </div>

      </div>

      {/* =================================================
          USERS TABLE
      ================================================= */}

      <div className="users-table-container">

        <table className="users-table">

          <thead>

            <tr>

              <th>
                S NO
              </th>

              <th>
                User
              </th>

              <th>
                Phone
              </th>

              <th>
                Role
              </th>

              <th>
                Created At
              </th>

              <th>
                Updated At
              </th>

            </tr>

          </thead>

          <tbody>

            {filteredUsers.length === 0 ? (

              <tr>

                <td
                  colSpan="6"
                  className="empty-table"
                >

                  <div>
                    🔍
                  </div>

                  <strong>
                    No user records found
                  </strong>

                  <p>
                    Try changing your search.
                  </p>

                </td>

              </tr>

            ) : (

              filteredUsers.map(
                (user, index) => (

                  <tr
                    key={
                      user.id ||
                      user._id ||
                      index
                    }
                  >

                    {/* NUMBER */}

                    <td>
                      {index + 1}
                    </td>


                    {/* USER */}

                    <td>

                      <div className="user-info">

                        <div className="user-avatar">

                          {String(
                            user.name ||
                            "U"
                          )
                            .charAt(0)
                            .toUpperCase()}

                        </div>

                        <div>

                          <strong>
                            {user.name ||
                              "Unknown User"}
                          </strong>

                          <span>
                            {user.email ||
                              "No email"}
                          </span>

                        </div>

                      </div>

                    </td>


                    {/* PHONE */}

                    <td>

                      <span className="date-text">

                        {user.phone || "Not available"}

                      </span>

                    </td>


                    


                    {/* ROLE */}

                    <td>

                      {user.role || "Not available"}

                    </td>


                    {/* CREATED */}

                    <td>

                      <span className="date-text">

                        {formatDate(
                          user.createdAt
                        )}

                      </span>

                    </td>


                    {/* UPDATED */}

                    <td>

                      <span className="date-text">

                        {formatDate(
                          user.updatedAt
                        )}

                      </span>

                    </td>

                  </tr>

                )

              )

            )}

          </tbody>

        </table>

      </div>

    </div>

  );

};

export default Admin_users;