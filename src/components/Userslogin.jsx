import { useEffect, useMemo, useRef, useState } from "react";
import { extractLoginEvents, getLoginHistory } from "../api/loginHistoryApi";
import "../styles/Userlogin.css";

const formatDate = (value) => {
  if (!value) return "Not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const safeText = (value, fallback = "Not available") =>
  typeof value === "string" && value.trim() ? value : fallback;

const AdminUsers = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [loginStatus, setLoginStatus] = useState("");
  const [loginMethod, setLoginMethod] = useState("");
  const [sortNewest, setSortNewest] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [limit, setLimit] = useState(100);
  const requestRef = useRef(null);
  const requestIdRef = useRef(0);

  const fetchEvents = async (initialLoad = false) => {
    const requestId = ++requestIdRef.current;
    requestRef.current?.abort();
    requestRef.current = new AbortController();

    if (initialLoad) setLoading(true);
    else setRefreshing(true);
    setError("");

    const params = { page, limit: 100 };
    if (loginStatus) params.loginStatus = loginStatus;
    if (loginMethod) params.loginMethod = loginMethod;

    try {
      const result = await getLoginHistory(params, requestRef.current.signal);
      if (requestId !== requestIdRef.current) return;
      const extracted = extractLoginEvents(result);
      setEvents(extracted.events);
      setTotal(extracted.total);
      setLimit(extracted.limit);
      setPage(extracted.page);
    } catch (error) {
      if (error.code === "ERR_CANCELED" || requestId !== requestIdRef.current) return;
      const status = error.response?.status;
      setError(
        status
          ? `Login activity request failed (${status}).`
          : "Unable to connect to the admin server."
      );
    } finally {
      if (initialLoad && requestId === requestIdRef.current) setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchEvents(true);
    return () => requestRef.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (loading) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchEvents(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, loginStatus, loginMethod]);

  const filteredEvents = useMemo(() => {
    const query = search.trim().toLowerCase();
    const matches = events.filter((event) => {
      if (!query) return true;
      return (
        safeText(event.userEmail, "").toLowerCase().includes(query) ||
        String(event.userId || "").toLowerCase().includes(query)
      );
    });

    return [...matches].sort((a, b) => {
      const aTime = new Date(a.timestamp || a.occurredAt || 0).getTime();
      const bTime = new Date(b.timestamp || b.occurredAt || 0).getTime();
      return sortNewest ? bTime - aTime : aTime - bTime;
    });
  }, [events, search, sortNewest]);

  const successfulCount = events.filter(
    (event) => event.loginStatus === "success"
  ).length;
  const failedCount = events.filter(
    (event) => event.loginStatus === "failure"
  ).length;

  const changePage = (nextPage) => {
    if (nextPage < 1) return;
    setPage(nextPage);
  };

  if (loading) {
    return (
      <div className="users-page">
        <div className="users-loading">
          <div className="loading-spinner"></div>
          <h3>Loading Login Activity...</h3>
          <p>Fetching login events</p>
        </div>
      </div>
    );
  }

  return (
    <div className="users-page">
      <div className="users-header">
        <div>
          <span className="users-label">SECURITY ACTIVITY</span>
          <h1>Login Activity</h1>
          <p>Monitor login attempts from the event management system.</p>
        </div>
        <button
          type="button"
          className="refresh-btn"
          onClick={() => fetchEvents(false)}
          disabled={refreshing}
        >
          {refreshing ? "↻ Refreshing..." : "↻ Refresh"}
        </button>
      </div>

      {error && (
        <div className="users-error">
          <span>⚠</span>
          <div>
            <strong>Unable to load login activity</strong>
            <p>{error}</p>
          </div>
        </div>
      )}

      <div className="users-stats">
        <div className="stat-card">
          <div className="stat-icon">👥</div>
          <div>
            <span>Total Login Events</span>
            <strong>{search || loginStatus || loginMethod ? successfulCount + failedCount : total}</strong>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">●</div>
          <div>
            <span>Successful Logins</span>
            <strong>{successfulCount}</strong>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">✓</div>
          <div>
            <span>Failed Logins</span>
            <strong>{failedCount}</strong>
          </div>
        </div>
      </div>
      <div className="users-toolbar">
        <div className="search-box">
          <span>🔍</span>
          <input
            type="text"
            placeholder="Search email or user ID..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="login-filters">
          <select
            aria-label="Filter by login status"
            value={loginStatus}
            onChange={(event) => {
              setPage(1);
              setLoginStatus(event.target.value);
            }}
          >
            <option value="">All statuses</option>
            <option value="success">Success</option>
            <option value="failure">Failure</option>
          </select>
          <select
            aria-label="Filter by login method"
            value={loginMethod}
            onChange={(event) => {
              setPage(1);
              setLoginMethod(event.target.value);
            }}
          >
            <option value="">All methods</option>
            <option value="password">Password</option>
            <option value="google">Google</option>
          </select>
          <button
            type="button"
            className="sort-btn"
            onClick={() => setSortNewest((value) => !value)}
          >
            Date: {sortNewest ? "Newest" : "Oldest"}
          </button>
        </div>
        <div className="record-count">
          Showing <strong>{filteredEvents.length}</strong> of <strong>{total}</strong>
        </div>
      </div>

      <div className="users-table-container">
        <table className="users-table">
          <thead>
            <tr>
              <th>User</th>
              <th>User ID</th>
              <th>Login Status</th>
              <th>Login Method</th>
              <th>Date &amp; Time</th>
              <th>IP Address</th>
              <th>Device</th>
              <th>Browser</th>
            </tr>
          </thead>
          <tbody>
            {filteredEvents.length === 0 ? (
              <tr>
                <td colSpan="8" className="empty-table">
                  <div>🔍</div>
                  <strong>No login activity found</strong>
                  <p>Try changing the search or filters.</p>
                </td>
              </tr>
            ) : (
              filteredEvents.map((event, index) => {
                const status = event.loginStatus === "success"
                  ? "success"
                  : event.loginStatus === "failure"
                    ? "failure"
                    : "unknown";
                const method = event.loginMethod === "google"
                  ? "google"
                  : event.loginMethod === "password"
                    ? "password"
                    : "unknown";

                return (
                  <tr key={event.eventId || event._id || `${event.userId || "unknown"}-${index}`}>
                    <td>
                      <div className="user-info">
                        <div className="user-avatar">
                          {safeText(event.userEmail, "U").charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <strong>{safeText(event.userEmail, "Unknown User")}</strong>
                        </div>
                      </div>
                    </td>
                    <td>{safeText(event.userId)}</td>
                    <td>
                      <span className={`status-badge ${status}`}>
                        <span className="status-dot"></span>
                        {status === "unknown" ? "Not available" : status === "success" ? "Success" : "Failure"}
                      </span>
                    </td>
                    <td>
                      <span className={`method-badge ${method}`}>
                        {method === "unknown" ? "Not available" : method === "google" ? "Google" : "Password"}
                      </span>
                    </td>
                    <td><span className="date-text">{formatDate(event.timestamp || event.occurredAt)}</span></td>
                    <td>{safeText(event.ipAddress)}</td>
                    <td>{safeText(event.device)}</td>
                    <td>{safeText(event.browser)}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <div className="pagination">
        <button type="button" disabled={page <= 1 || refreshing} onClick={() => changePage(page - 1)}>Previous</button>
        <span>Page {page}</span>
        <button type="button" disabled={refreshing || page * limit >= total} onClick={() => changePage(page + 1)}>Next</button>
      </div>
    </div>
  );
};
export default AdminUsers;