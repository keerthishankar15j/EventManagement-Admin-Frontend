import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  CalendarDays,
  CircleAlert,
  CircleCheck,
  CircleDollarSign,
  RefreshCw,
  Search,
  Ticket,
  TrendingUp,
} from "lucide-react";
import { getTicketStatistics } from "../api/ticketStatisticsApi";
import "../styles/TicketManagement.css";

const REFRESH_INTERVAL_MS = 30_000;

const SUMMARY_CARDS = [
  {
    key: "totalEvents",
    label: "Total Events",
    icon: CalendarDays,
    format: (value) => value.toLocaleString("en-IN"),
  },
  {
    key: "totalTicketCapacity",
    label: "Total Ticket Capacity",
    icon: Ticket,
    format: (value) => value.toLocaleString("en-IN"),
  },
  {
    key: "totalBookedTickets",
    label: "Total Booked Tickets",
    icon: CircleCheck,
    format: (value) => value.toLocaleString("en-IN"),
  },
  {
    key: "totalRemainingTickets",
    label: "Total Remaining Tickets",
    icon: TrendingUp,
    format: (value) => value.toLocaleString("en-IN"),
  },
  {
    key: "totalTicketValue",
    label: "Total Ticket Value",
    icon: CircleDollarSign,
    format: formatCurrency,
  },
  {
    key: "totalConfirmedBookingRevenue",
    label: "Confirmed Booking Revenue",
    icon: CircleDollarSign,
    format: formatCurrency,
  },
];

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

const getAvailability = (event) => {
  if (event.availabilityStatus === "Over Capacity") {
    return { label: "Over Capacity", key: "over-capacity" };
  }
  if (
    event.availabilityStatus === "Sold Out" ||
    event.remainingTickets <= 0
  ) {
    return { label: "Sold Out", key: "sold-out" };
  }

  const fillingFastThreshold = Math.max(
    1,
    Math.ceil(event.totalTickets * 0.1)
  );
  if (event.remainingTickets <= fillingFastThreshold) {
    return { label: "Filling Fast", key: "filling-fast" };
  }
  return { label: "Available", key: "available" };
};

const getRequestErrorMessage = (error) => {
  const status = error.response?.status;
  if (status === 401 || status === 403) {
    return "Your Admin session is not authorized. Sign in again to view ticket statistics.";
  }
  if (status === 404) {
    return "The ticket statistics endpoint was not found on the Admin Backend.";
  }
  if (status >= 500) {
    return "The Admin Backend could not retrieve ticket statistics. Please try again.";
  }
  return error.message || "Unable to connect to the Admin Backend.";
};

const TicketManagement = () => {
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [availabilityFilter, setAvailabilityFilter] = useState("all");
  const [sortBy, setSortBy] = useState("default");
  const [sortAscending, setSortAscending] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const requestRef = useRef(null);
  const hasLoadedRef = useRef(false);

  const loadStatistics = useCallback(async () => {
    if (requestRef.current) return;

    const controller = new AbortController();
    requestRef.current = controller;
    if (hasLoadedRef.current) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError("");

    try {
      const result = await getTicketStatistics(controller.signal);
      if (requestRef.current !== controller) return;
      setStatistics(result);
      setLastUpdated(new Date());
      hasLoadedRef.current = true;
    } catch (requestError) {
      if (
        requestError.code !== "ERR_CANCELED" &&
        requestRef.current === controller
      ) {
        setError(getRequestErrorMessage(requestError));
      }
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    const initialRequest = window.setTimeout(() => {
      void loadStatistics();
    }, 0);

    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") {
        void loadStatistics();
      }
    };

    const interval = window.setInterval(
      refreshWhenVisible,
      REFRESH_INTERVAL_MS
    );
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);

    return () => {
      window.clearTimeout(initialRequest);
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      requestRef.current?.abort();
      requestRef.current = null;
    };
  }, [loadStatistics]);

  const displayedEvents = useMemo(() => {
    if (!statistics) return [];

    const searchTerm = search.trim().toLocaleLowerCase();
    const filteredEvents = statistics.events.filter((event) => {
      const matchesSearch =
        !searchTerm ||
        String(event.eventName || "").toLocaleLowerCase().includes(searchTerm);
      const status = getAvailability(event);
      const matchesAvailability =
        availabilityFilter === "all" ||
        (availabilityFilter === "available" &&
          status.key !== "sold-out" &&
          status.key !== "over-capacity") ||
        (availabilityFilter === "sold-out" && status.key === "sold-out");

      return matchesSearch && matchesAvailability;
    });

    if (sortBy === "remainingTickets") {
      filteredEvents.sort((left, right) =>
        sortAscending
          ? left.remainingTickets - right.remainingTickets
          : right.remainingTickets - left.remainingTickets
      );
    } else if (sortBy === "bookedRevenue") {
      filteredEvents.sort((left, right) =>
        sortAscending
          ? left.bookedRevenue - right.bookedRevenue
          : right.bookedRevenue - left.bookedRevenue
      );
    }

    return filteredEvents;
  }, [statistics, search, availabilityFilter, sortBy, sortAscending]);

  return (
    <main className="ticket-management-page">
      <header className="ticket-management-header">
        <div>
          <span className="ticket-management-eyebrow">EVENT OPERATIONS</span>
          <h1>Ticket Management</h1>
          <p>
            Monitor ticket capacity, confirmed bookings, and event revenue.
          </p>
        </div>
        <button
          type="button"
          className="ticket-refresh-button"
          onClick={() => void loadStatistics()}
          disabled={loading || refreshing}
        >
          <RefreshCw size={17} aria-hidden="true" />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </header>

      {lastUpdated && (
        <p className="ticket-last-updated">
          Updated {lastUpdated.toLocaleTimeString("en-IN")}
          <span>· auto-refreshes every 30 seconds while visible</span>
        </p>
      )}

      {error && (
        <div className="ticket-error" role="alert">
          <CircleAlert size={20} aria-hidden="true" />
          <div>
            <strong>Ticket statistics unavailable</strong>
            <p>{error}</p>
          </div>
          <button type="button" onClick={() => void loadStatistics()}>
            Retry
          </button>
        </div>
      )}

      <section
        className="ticket-summary-grid"
        aria-label="Ticket statistics summary"
      >
        {SUMMARY_CARDS.map(({ key, label, icon: Icon, format }) => (
          <article className="ticket-summary-card" key={key}>
            <span className="ticket-summary-icon">
              <Icon size={20} aria-hidden="true" />
            </span>
            <div className="ticket-summary-copy">
              <span>{label}</span>
              <strong>
                {loading && !statistics
                  ? "—"
                  : statistics
                    ? format(statistics.summary[key])
                    : "—"}
              </strong>
            </div>
          </article>
        ))}
      </section>

      <section className="ticket-events-panel">
        <div className="ticket-panel-heading">
          <div>
            <h2>Event-wise Ticket Statistics</h2>
            <p>
              Confirmed booking quantities and revenue are calculated by the
              Admin Backend.
            </p>
          </div>
          {statistics && (
            <span className="ticket-event-count">
              {statistics.events.length}{" "}
              {statistics.events.length === 1 ? "event" : "events"}
            </span>
          )}
        </div>

        <div className="ticket-filters">
          <label className="ticket-search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              value={search}
              placeholder="Search event name"
              aria-label="Search event name"
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>

          <label className="ticket-select-label">
            <span>Availability</span>
            <select
              value={availabilityFilter}
              onChange={(event) =>
                setAvailabilityFilter(event.target.value)
              }
            >
              <option value="all">All events</option>
              <option value="available">Available</option>
              <option value="sold-out">Sold Out</option>
            </select>
          </label>

          <label className="ticket-select-label">
            <span>Sort by</span>
            <select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
            >
              <option value="default">Default order</option>
              <option value="remainingTickets">Remaining tickets</option>
              <option value="bookedRevenue">Booked revenue</option>
            </select>
          </label>

          {sortBy !== "default" && (
            <button
              type="button"
              className="ticket-sort-direction"
              onClick={() => setSortAscending((current) => !current)}
              aria-label={`Sort ${
                sortAscending ? "descending" : "ascending"
              }`}
              title={`Sort ${sortAscending ? "descending" : "ascending"}`}
            >
              {sortAscending ? (
                <ArrowUpNarrowWide size={17} aria-hidden="true" />
              ) : (
                <ArrowDownWideNarrow size={17} aria-hidden="true" />
              )}
              {sortAscending ? "Ascending" : "Descending"}
            </button>
          )}
        </div>

        {loading && !statistics ? (
          <div className="ticket-state" role="status">
            <span className="ticket-spinner" />
            <strong>Loading ticket statistics</strong>
            <p>Retrieving event and confirmed booking totals.</p>
          </div>
        ) : !statistics ? (
          error ? null : (
            <div className="ticket-state">
              <strong>Ticket statistics have not loaded.</strong>
            </div>
          )
        ) : statistics.events.length === 0 ? (
          <div className="ticket-state ticket-empty">
            <Ticket size={30} aria-hidden="true" />
            <strong>No events available</strong>
            <p>Ticket statistics will appear here after events are created.</p>
          </div>
        ) : displayedEvents.length === 0 ? (
          <div className="ticket-state ticket-empty">
            <Search size={28} aria-hidden="true" />
            <strong>No matching events</strong>
            <p>Try changing the search term or availability filter.</p>
          </div>
        ) : (
          <div className="ticket-table-wrap">
            <table className="ticket-table">
              <thead>
                <tr>
                  <th scope="col">Event Name</th>
                  <th scope="col">Total Tickets</th>
                  <th scope="col">Booked Tickets</th>
                  <th scope="col">Remaining Tickets</th>
                  <th scope="col">Ticket Price</th>
                  <th scope="col">Total Ticket Value</th>
                  <th scope="col">Booked Revenue</th>
                  <th scope="col">Availability</th>
                </tr>
              </thead>
              <tbody>
                {displayedEvents.map((event) => {
                  const availability = getAvailability(event);
                  return (
                    <tr key={event.eventId}>
                      <td className="ticket-event-name">
                        {event.eventName || "Untitled event"}
                      </td>
                      <td>{event.totalTickets.toLocaleString("en-IN")}</td>
                      <td>{event.bookedTickets.toLocaleString("en-IN")}</td>
                      <td>{event.remainingTickets.toLocaleString("en-IN")}</td>
                      <td>{formatCurrency(event.ticketPrice)}</td>
                      <td>{formatCurrency(event.totalTicketValue)}</td>
                      <td className="ticket-revenue">
                        {formatCurrency(event.bookedRevenue)}
                      </td>
                      <td>
                        <span
                          className={`ticket-availability ${availability.key}`}
                        >
                          {["sold-out", "over-capacity"].includes(
                            availability.key
                          ) ? (
                            <CircleAlert size={14} aria-hidden="true" />
                          ) : (
                            <CircleCheck size={14} aria-hidden="true" />
                          )}
                          {availability.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {statistics && !loading && (
          <p className="ticket-filter-count">
            Showing {displayedEvents.length} of {statistics.events.length} events
          </p>
        )}
      </section>
    </main>
  );
};

export default TicketManagement;
