import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  Clock3,
  Eye,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  getLoginEvent,
  getSuspiciousUsers,
  getUserAssessment,
} from "../api/suspiciousUsersApi";
import "../styles/SuspiciousUsers.css";

const PAGE_LIMIT = 50;

const displayValue = (value, fallback = "Not available") => {
  if (typeof value === "string" && value.trim()) return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return fallback;
};

const formatDate = (value) => {
  if (!value) return "Not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const riskPresentation = (category) => {
  switch (category) {
    case "low":
      return { label: "Low Risk / Genuine", className: "low", icon: ShieldCheck };
    case "suspicious":
      return { label: "Suspicious", className: "suspicious", icon: AlertTriangle };
    case "high":
      return { label: "High Risk", className: "high", icon: ShieldAlert };
    default:
      return { label: "Unknown", className: "unknown", icon: AlertTriangle };
  }
};

const eventTimestamp = (event) => event.timestamp || event.occurredAt;

const SuspiciousUsers = () => {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [sortAscending, setSortAscending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [details, setDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");
  const [activityFailures, setActivityFailures] = useState(0);
  const listRequestRef = useRef(null);
  const detailsRequestRef = useRef(null);
  const detailsRequestIdRef = useRef(0);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    listRequestRef.current?.abort();
    listRequestRef.current = controller;

    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");

      const params = {
        page,
        limit: PAGE_LIMIT,
      };
      if (category) params.category = category;
      if (search.trim()) params.search = search.trim();

      try {
        const result = await getSuspiciousUsers(params, controller.signal);
        if (!active) return;
        setUsers(result.users);
        setTotal(Number.isFinite(result.total) ? result.total : result.users.length);
      } catch (requestError) {
        if (!active || requestError.code === "ERR_CANCELED") return;
        setError(
          requestError.response?.status
            ? `Unable to load suspicious users (${requestError.response.status}).`
            : requestError.message || "Unable to connect to the Admin API."
        );
      } finally {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    }, search.trim() ? 250 : 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [page, category, search, refreshKey]);

  useEffect(
    () => () => {
      listRequestRef.current?.abort();
      detailsRequestRef.current?.abort();
    },
    []
  );

  const orderedUsers = useMemo(
    () =>
      [...users].sort((left, right) => {
        const leftScore = Number.isFinite(left.riskScore) ? left.riskScore : -1;
        const rightScore = Number.isFinite(right.riskScore) ? right.riskScore : -1;
        return sortAscending ? leftScore - rightScore : rightScore - leftScore;
      }),
    [users, sortAscending]
  );

  const closeDetails = () => {
    detailsRequestRef.current?.abort();
    detailsRequestIdRef.current += 1;
    setSelectedUser(null);
    setDetails(null);
    setDetailsError("");
    setActivityFailures(0);
  };

  const openDetails = async (user) => {
    detailsRequestRef.current?.abort();
    const controller = new AbortController();
    detailsRequestRef.current = controller;
    const requestId = ++detailsRequestIdRef.current;

    setSelectedUser(user);
    setDetails(user);
    setDetailsLoading(true);
    setDetailsError("");
    setActivityFailures(0);

    try {
      let assessment = user;
      if (typeof user.userId === "string" && user.userId.trim()) {
        assessment = await getUserAssessment(user.userId, controller.signal);
      }
      if (requestId !== detailsRequestIdRef.current) return;
      setDetails(assessment);

      const eventIds = Array.isArray(assessment.relatedEventIds)
        ? assessment.relatedEventIds.filter(
            (eventId) => typeof eventId === "string" && eventId.trim()
          )
        : [];
      const eventResults = await Promise.allSettled(
        eventIds.map((eventId) => getLoginEvent(eventId, controller.signal))
      );
      if (requestId !== detailsRequestIdRef.current) return;

      const events = eventResults
        .filter((result) => result.status === "fulfilled")
        .map((result) => result.value)
        .sort(
          (left, right) =>
            new Date(eventTimestamp(right) || 0).getTime() -
            new Date(eventTimestamp(left) || 0).getTime()
        );
      setDetails((current) => ({ ...current, relatedEvents: events }));
      setActivityFailures(
        eventResults.filter((result) => result.status === "rejected").length
      );
    } catch (requestError) {
      if (
        requestId !== detailsRequestIdRef.current ||
        requestError.code === "ERR_CANCELED"
      ) {
        return;
      }
      setDetailsError(
        requestError.response?.status
          ? `Unable to load the latest assessment (${requestError.response.status}); showing the available list record.`
          : requestError.message || "Unable to load the latest assessment."
      );
    } finally {
      if (requestId === detailsRequestIdRef.current) {
        setDetailsLoading(false);
      }
    }
  };

  const pageCount = Math.max(1, Math.ceil(total / PAGE_LIMIT));

  return (
    <main className="suspicious-users-page">
      <header className="suspicious-users-header">
        <div>
          <span className="suspicious-users-eyebrow">SECURITY MONITORING</span>
          <h1>Suspicious Users</h1>
          <p>
            Review risk assessments, detection reasons, and related login
            activity.
          </p>
        </div>
        <button
          type="button"
          className="suspicious-refresh"
          disabled={refreshing || loading}
          onClick={() => {
            setRefreshing(true);
            setRefreshKey((key) => key + 1);
          }}
        >
          <RefreshCw size={16} aria-hidden="true" />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </header>

      <section className="suspicious-toolbar" aria-label="Suspicious user filters">
        <label className="suspicious-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            value={search}
            maxLength={254}
            placeholder="Search email or user ID"
            aria-label="Search by email or user ID"
            onChange={(event) => {
              setPage(1);
              setSearch(event.target.value);
            }}
          />
        </label>

        <label className="suspicious-filter">
          <span>Risk category</span>
          <select
            value={category}
            onChange={(event) => {
              setPage(1);
              setCategory(event.target.value);
            }}
          >
            <option value="">Flagged (Suspicious + High)</option>
            <option value="low">Low Risk / Genuine</option>
            <option value="suspicious">Suspicious</option>
            <option value="high">High Risk</option>
          </select>
        </label>

        <button
          type="button"
          className="suspicious-sort"
          onClick={() => setSortAscending((current) => !current)}
          aria-label={`Sort by risk score ${sortAscending ? "descending" : "ascending"}`}
          title="Sort current page by risk score"
        >
          {sortAscending ? (
            <ArrowUpNarrowWide size={17} aria-hidden="true" />
          ) : (
            <ArrowDownWideNarrow size={17} aria-hidden="true" />
          )}
          Risk score {sortAscending ? "ascending" : "descending"}
        </button>

        <span className="suspicious-result-count">
          {loading ? "Loading assessments..." : `${users.length} of ${total} assessments`}
        </span>
      </section>

      {error && (
        <div className="suspicious-error" role="alert">
          <AlertTriangle size={19} aria-hidden="true" />
          <div>
            <strong>Could not load suspicious users</strong>
            <p>{error}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setRefreshing(true);
              setRefreshKey((key) => key + 1);
            }}
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="suspicious-state" role="status">
          <span className="suspicious-spinner" />
          <strong>Loading risk assessments</strong>
          <p>Retrieving assessments from the Admin API.</p>
        </div>
      ) : error ? null : orderedUsers.length === 0 ? (
        <div className="suspicious-state suspicious-empty">
          <ShieldCheck size={30} aria-hidden="true" />
          <strong>No matching assessments</strong>
          <p>
            There are no users in this category for the current search.
          </p>
        </div>
      ) : (
        <div className="suspicious-table-wrap">
          <table className="suspicious-table">
            <thead>
              <tr>
                <th scope="col">User</th>
                <th scope="col">Risk score</th>
                <th scope="col">Risk category</th>
                <th scope="col">Detection reasons</th>
                <th scope="col">Last evaluated</th>
                <th scope="col">Related activity</th>
                <th scope="col"><span className="visually-hidden">Details</span></th>
              </tr>
            </thead>
            <tbody>
              {orderedUsers.map((user, index) => {
                const risk = riskPresentation(user.riskCategory);
                const RiskIcon = risk.icon;
                const reasons = Array.isArray(user.detectionReasons)
                  ? user.detectionReasons
                  : [];

                return (
                  <tr key={user.identityKey || user.userId || user.userEmail || index}>
                    <td>
                      <div className="suspicious-user-cell">
                        <strong>{displayValue(user.userEmail, "Unknown user")}</strong>
                        <span>ID: {displayValue(user.userId)}</span>
                      </div>
                    </td>
                    <td>
                      <span className={`suspicious-score ${risk.className}`}>
                        {Number.isFinite(user.riskScore)
                          ? `${user.riskScore}/100`
                          : "Not available"}
                      </span>
                    </td>
                    <td>
                      <span className={`risk-badge ${risk.className}`}>
                        <RiskIcon size={14} aria-hidden="true" />
                        {risk.label}
                      </span>
                    </td>
                    <td>
                      {reasons.length ? (
                        <ul className="suspicious-reasons">
                          {reasons.map((reason, reasonIndex) => (
                            <li key={`${reason.code || "reason"}-${reasonIndex}`}>
                              {displayValue(reason.description)}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <span className="suspicious-muted">No detection reasons</span>
                      )}
                    </td>
                    <td>{formatDate(user.lastEvaluatedAt)}</td>
                    <td>
                      {Array.isArray(user.relatedEventIds)
                        ? user.relatedEventIds.length
                        : 0}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="suspicious-details-button"
                        onClick={() => openDetails(user)}
                      >
                        <Eye size={16} aria-hidden="true" />
                        Details
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {!loading && !error && total > 0 && (
        <nav className="suspicious-pagination" aria-label="Suspicious users pages">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((current) => current - 1)}
          >
            Previous
          </button>
          <span>Page {page} of {pageCount}</span>
          <button
            type="button"
            disabled={page >= pageCount}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </button>
        </nav>
      )}

      {selectedUser && (
        <div
          className="suspicious-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDetails();
          }}
        >
          <section
            className="suspicious-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="suspicious-details-title"
          >
            <header className="suspicious-modal-header">
              <div>
                <span className="suspicious-users-eyebrow">USER ASSESSMENT</span>
                <h2 id="suspicious-details-title">
                  {displayValue(details?.userEmail || selectedUser.userEmail, "Unknown user")}
                </h2>
                <p>ID: {displayValue(details?.userId || selectedUser.userId)}</p>
              </div>
              <button
                type="button"
                className="suspicious-modal-close"
                aria-label="Close user details"
                onClick={closeDetails}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </header>

            {detailsError && (
              <div className="suspicious-inline-error" role="alert">
                {detailsError}
              </div>
            )}

            {detailsLoading && (
              <p className="suspicious-details-loading" role="status">
                Loading assessment and related login activity...
              </p>
            )}

            {details && (
              <>
                <div className="suspicious-detail-summary">
                  <div>
                    <span>Risk score</span>
                    <strong>
                      {Number.isFinite(details.riskScore)
                        ? `${details.riskScore}/100`
                        : "Not available"}
                    </strong>
                  </div>
                  <div>
                    <span>Risk category</span>
                    <strong className={`risk-text ${riskPresentation(details.riskCategory).className}`}>
                      {riskPresentation(details.riskCategory).label}
                    </strong>
                  </div>
                  <div>
                    <span>Last evaluated</span>
                    <strong>{formatDate(details.lastEvaluatedAt)}</strong>
                  </div>
                </div>

                <section className="suspicious-modal-section">
                  <h3>Detection reasons</h3>
                  {Array.isArray(details.detectionReasons) &&
                  details.detectionReasons.length ? (
                    <ul className="suspicious-reason-list">
                      {details.detectionReasons.map((reason, index) => (
                        <li key={`${reason.code || "reason"}-${index}`}>
                          <strong>{displayValue(reason.description)}</strong>
                          {Number.isFinite(reason.points) && (
                            <span>+{reason.points} points</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="suspicious-muted">No detection reasons recorded.</p>
                  )}
                </section>

                <section className="suspicious-modal-section">
                  <h3>
                    <Clock3 size={17} aria-hidden="true" />
                    Related login activity
                  </h3>
                  {activityFailures > 0 && (
                    <p className="suspicious-inline-error" role="status">
                      {activityFailures} related activity record(s) could not be loaded.
                    </p>
                  )}
                  {Array.isArray(details.relatedEvents) && details.relatedEvents.length ? (
                    <div className="related-events-list">
                      {details.relatedEvents.map((event, index) => (
                        <article
                          className="related-event"
                          key={event.eventId || event._id || index}
                        >
                          <div className="related-event-heading">
                            <span className={`event-login-status ${event.loginStatus === "success" ? "success" : "failure"}`}>
                              {event.loginStatus === "success" ? "Success" : event.loginStatus === "failure" ? "Failure" : "Unknown"}
                            </span>
                            <time>{formatDate(eventTimestamp(event))}</time>
                          </div>
                          <div className="related-event-meta">
                            <span>{displayValue(event.loginMethod, "Unknown method")}</span>
                            <span>IP: {displayValue(event.ipAddress)}</span>
                            <span>{displayValue(event.device)}</span>
                            <span>{displayValue(event.browser)}</span>
                          </div>
                        </article>
                      ))}
                    </div>
                  ) : (
                    !detailsLoading && (
                      <p className="suspicious-muted">
                        No linked login activity is available for this assessment.
                      </p>
                    )
                  )}
                </section>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
};

export default SuspiciousUsers;
