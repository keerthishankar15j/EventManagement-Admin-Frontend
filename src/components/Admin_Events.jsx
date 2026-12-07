
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import adminApi, { ADMIN_API_URL as API_URL } from "../api/axiosConfig";
import { getTicketStatistics } from "../api/ticketStatisticsApi";

import "../styles/Admin_Events.css";

const EVENT_STATUS_FILTERS = [
  { value: "ALL", label: "All Events" },
  { value: "Upcoming", label: "Upcoming Events" },
  { value: "Completed", label: "Completed Events" },
];
const EVENT_STATUS_VALUES = ["Upcoming", "Completed"];

const getCalculatedStatus = (event) =>
  typeof event?.calculatedStatus === "string"
    ? event.calculatedStatus
    : "";

const AdminEvents = () => {
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [ticketStatistics, setTicketStatistics] = useState({});
  const [loading, setLoading] = useState(true);
  const [activeStatusFilter, setActiveStatusFilter] = useState("ALL");

  const eventStatusCounts = events.reduce(
    (counts, event) => {
      const status = getCalculatedStatus(event);

      if (Object.prototype.hasOwnProperty.call(counts, status)) {
        counts[status] += 1;
      }

      return counts;
    },
    { Upcoming: 0, Completed: 0 }
  );
  const filteredEvents =
    activeStatusFilter === "ALL"
      ? events
      : events.filter(
          (event) => getCalculatedStatus(event) === activeStatusFilter
        );
  const activeFilterLabel =
    EVENT_STATUS_FILTERS.find(
      (filter) => filter.value === activeStatusFilter
    )?.label || "All Events";

  // =====================================================
  // GET ALL EVENTS
  // =====================================================

  const getEvents = async () => {
    try {
      const [eventsResult, statisticsResult] = await Promise.allSettled([
        adminApi.get(`${API_URL}/events/getevents`),
        getTicketStatistics(),
      ]);

      if (eventsResult.status === "rejected") {
        throw eventsResult.reason;
      }

      console.log("=================================");
      console.log("ALL EVENTS:", eventsResult.value.data);
      console.log("=================================");

      const eventData = eventsResult.value.data?.data;

      if (Array.isArray(eventData)) {
        const unsupportedStatusCount = eventData.filter(
          (event) => !EVENT_STATUS_VALUES.includes(getCalculatedStatus(event))
        ).length;

        if (unsupportedStatusCount > 0) {
          console.error(
            `GET EVENTS API STATUS CONTRACT ERROR: calculatedStatus is missing or unsupported for ${unsupportedStatusCount} event(s).`
          );
        }

        console.log("EVENT ARRAY:", eventData);
        console.log("EVENT COUNT:", eventData.length);

        setEvents(eventData);
      } else {
        console.log("EVENT DATA IS NOT ARRAY:", eventData);
        setEvents([]);
      }

      if (statisticsResult.status === "fulfilled") {
        setTicketStatistics(
          Object.fromEntries(
            statisticsResult.value.events.map((event) => [
              event.eventId,
              event,
            ])
          )
        );
      } else {
        console.error(
          "GET EVENT TICKET STATISTICS ERROR:",
          statisticsResult.reason.response?.data ||
            statisticsResult.reason.message
        );
        setTicketStatistics({});
      }
    } catch (error) {
      console.error(
        "GET EVENTS ERROR:",
        error.response?.data || error.message
      );

      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // CHECK EVENTS STATE
  // =====================================================

  useEffect(() => {
    console.log("EVENTS STATE:", events);
    console.log("EVENTS STATE COUNT:", events.length);
  }, [events]);

  // =====================================================
  // LOAD EVENTS
  // =====================================================

  useEffect(() => {
    getEvents();
  }, []);

  // =====================================================
  // VIEW DETAILS
  // =====================================================

  const handleViewDetails = (event) => {
    const id = event?._id;

    if (!id) {
      alert("Event ID not found");
      return;
    }

    navigate(`/events/details/${id}`, {
      state: {
        event: event,
      },
    });
  };

  // =====================================================
  // EDIT EVENT
  // =====================================================

  const handleEdit = (id) => {
    if (!id) {
      alert("Event ID not found");
      return;
    }

    navigate(`/events/edit/${id}`);
  };

  // =====================================================
  // DELETE EVENT
  // =====================================================

  const handleDelete = async (id) => {
    if (!id) {
      alert("Event ID not found");
      return;
    }

    const confirmDelete = window.confirm(
      "Are you sure you want to delete this event?"
    );

    if (!confirmDelete) {
      return;
    }

    try {
      await adminApi.delete(
        `${API_URL}/events/delete/${id}`
      );

      setEvents((previousEvents) =>
        previousEvents.filter(
          (item) => item._id !== id
        )
      );

      alert("Event deleted successfully");
    } catch (error) {
      console.error(
        "DELETE EVENT ERROR:",
        error.response?.data || error.message
      );

      alert(
        error.response?.data?.message ||
        "Failed to delete event"
      );
    }
  };

  // =====================================================
  // IMAGE URL
  // =====================================================

  const getImageUrl = (item) => {
    if (!item) {
      return "";
    }

    // ===================================================
    // NEW API IMAGE URL
    // Backend sends imageUrl
    // ===================================================

    if (item.imageUrl) {
      return item.imageUrl.replace(
        "http://",
        "https://"
      );
    }

    // ===================================================
    // OLD IMAGE SUPPORT
    // ===================================================

    if (item.image) {

      // Base64 image
      if (
        item.image.startsWith("data:image/")
      ) {
        return item.image;
      }

      // Full URL
      if (
        item.image.startsWith("http://") ||
        item.image.startsWith("https://")
      ) {
        return item.image.replace(
          "http://",
          "https://"
        );
      }

      // Relative URL
      if (item.image.startsWith("/")) {
        return `${API_URL}${item.image}`;
      }

      return `${API_URL}/${item.image}`;
    }

    return "";
  };

  // =====================================================
  // ADD EVENT
  // =====================================================

  const handleAddEvent = () => {
    console.log("ADD EVENT CLICKED");
    navigate("/events/add");
  };

  // =====================================================
  // LOADING
  // =====================================================

  if (loading) {
    return (
      <main className="main-content">

        <div className="page-header">

          <div>

            <h1 className="page-title">
              Events
            </h1>

            <p className="page-description">
              Manage and organize all your events
            </p>

          </div>

          <button
            type="button"
            className="add-event-btn"
            onClick={handleAddEvent}
          >
            <span>+</span>
            Add Event
          </button>

        </div>

        <section className="events-card">

          <div className="events-loading">
            Loading events...
          </div>

        </section>

      </main>
    );
  }

  // =====================================================
  // PAGE
  // =====================================================

  return (
    <main className="main-content">

      {/* =================================================
          PAGE HEADER
      ================================================= */}

      <div className="page-header">

        <div className="page-title-area">

          <h1 className="page-title">
            Events
          </h1>

          <p className="page-description">
            Manage and organize all your events
          </p>

        </div>

        <button
          type="button"
          className="add-event-btn"
          onClick={handleAddEvent}
        >

          <span className="add-icon">
            +
          </span>

          Add Event

          <span className="arrow-icon">
            →
          </span>

        </button>

      </div>


      {/* =================================================
          EVENTS CONTAINER
      ================================================= */}

      <section className="events-card">

        {/* =================================================
            TOOLBAR
        ================================================= */}

        <div className="event-toolbar">

          <div className="event-count">

            <h2 className="event-count-title">
              {activeFilterLabel}
            </h2>

            <span className="event-count-number">
              {filteredEvents.length}{" "}
              {filteredEvents.length === 1 ? "Event" : "Events"}
            </span>

          </div>

        </div>

        <div className="event-status-summary" aria-label="Event status totals">
          {EVENT_STATUS_FILTERS.slice(1).map((filter) => (
            <div
              className={`event-status-summary-card ${filter.value.toLowerCase()}`}
              key={filter.value}
            >
              <span>{filter.label.replace(" Events", "")}</span>
              <strong>{eventStatusCounts[filter.value]}</strong>
            </div>
          ))}
        </div>

        <div className="event-status-filters" aria-label="Filter events by status">
          {EVENT_STATUS_FILTERS.map((filter) => {
            const count =
              filter.value === "ALL"
                ? events.length
                : eventStatusCounts[filter.value];

            return (
              <button
                type="button"
                className={`event-status-filter ${
                  activeStatusFilter === filter.value ? "active" : ""
                }`}
                key={filter.value}
                onClick={() => setActiveStatusFilter(filter.value)}
                aria-pressed={activeStatusFilter === filter.value}
              >
                {filter.label}
                <span>{count}</span>
              </button>
            );
          })}
        </div>


        {/* =================================================
            EVENT GRID
        ================================================= */}

        <div className="events-card-grid">

          {filteredEvents.length === 0 ? (

            <div className="no-events">

              <div className="no-events-icon">
                📅
              </div>

              <h3>
                {events.length === 0
                  ? "No Events Found"
                  : `No ${activeFilterLabel.toLowerCase()} found`}
              </h3>

              <p>
                {events.length === 0
                  ? "Add your first event to get started."
                  : "Events with this status will appear here."}
              </p>

            </div>

          ) : (

            filteredEvents.map((item) => {
              const calculatedStatus = getCalculatedStatus(item);
              const knownStatus = EVENT_STATUS_VALUES.includes(calculatedStatus)
                ? calculatedStatus
                : "";
              const cardStatusClass = knownStatus
                ? knownStatus.toLowerCase()
                : "unavailable";

              return (

              <div
                className={`event-card ${
                  calculatedStatus === "Completed"
                    ? "event-card-completed"
                    : ""
                }`}
                key={item._id}
              >

                {/* =================================================
                    IMAGE
                ================================================= */}

                <div className="event-card-image">

                  {item.imageUrl || item.image ? (

                    <img
                      src={getImageUrl(item)}
                      alt={item.name || "Event"}
                      onError={(e) => {

                        console.log(
                          "IMAGE LOAD ERROR:",
                          getImageUrl(item)
                        );

                        e.currentTarget.style.display =
                          "none";
                      }}
                    />

                  ) : (

                    <div className="no-image">

                      <span>
                        📷
                      </span>

                      <p>
                        No Image
                      </p>

                    </div>

                  )}

                  <span className={`event-status-badge ${cardStatusClass}`}>
                    {knownStatus || "Status unavailable"}
                  </span>

                  <span className="event-category-badge">
                    {item.category || "Other"}
                  </span>

                </div>


                {/* =================================================
                    CARD CONTENT
                ================================================= */}

                <div className="event-card-content">

                  {/* EVENT NAME */}

                  <h2 className="event-card-title">
                    {item.name || "Untitled Event"}
                  </h2>


                  {/* ORGANIZER */}

                  <p className="event-organizer">

                    Organized by{" "}

                    <strong>
                      {item.organizer || "Not specified"}
                    </strong>

                  </p>


                  {/* DESCRIPTION */}

                  <p className="event-description">

                    {item.description
                      ? item.description.length > 100
                        ? item.description.substring(
                            0,
                            100
                          ) + "..."
                        : item.description
                      : "No description available."}

                  </p>


                  {/* =================================================
                      EVENT DETAILS
                  ================================================= */}

                  <div className="event-details">

                    {/* DATE */}

                    <div className="event-detail">

                      <span className="detail-icon">
                        📅
                      </span>

                      <div>

                        <small>
                          Date
                        </small>

                        <strong>
                          {item.date ||
                            "Not specified"}
                        </strong>

                      </div>

                    </div>


                    {/* TIME */}

                    <div className="event-detail">

                      <span className="detail-icon">
                        ⏰
                      </span>

                      <div>

                        <small>
                          Time
                        </small>

                        <strong>
                          {item.time ||
                            "Not specified"}
                        </strong>

                      </div>

                    </div>


                    {/* LOCATION */}

                    <div className="event-detail">

                      <span className="detail-icon">
                        📍
                      </span>

                      <div>

                        <small>
                          Location
                        </small>

                        <strong>
                          {item.location ||
                            "Not specified"}
                        </strong>

                      </div>

                    </div>


                    {/* TICKETS */}

                    <div className="event-detail">

                      <span className="detail-icon">
                        🎟
                      </span>

                      <div>

                        <small>
                          Total / booked / available
                        </small>

                        <strong>
                          {item.tickets ?? 0} /{" "}
                          {ticketStatistics[String(item._id)]
                            ?.bookedTickets ?? "—"}{" "}
                          /{" "}
                          {ticketStatistics[String(item._id)]
                            ?.remainingTickets ?? "—"}
                        </strong>
                        <small>
                          {ticketStatistics[String(item._id)]
                            ?.availabilityStatus || "Statistics unavailable"}
                        </small>

                      </div>

                    </div>


                    {/* PRICE */}

                    <div className="event-detail">

                      <span className="detail-icon">
                        💰
                      </span>

                      <div>

                        <small>
                          Price
                        </small>

                        <strong>
                          ₹{item.ticketPrice ?? 0}
                        </strong>

                      </div>

                    </div>

                  </div>


                  {/* =================================================
                      ACTION BUTTONS
                  ================================================= */}

                  <div className="event-card-actions">

                    {/* VIEW */}

                    <button
                      type="button"
                      className="view-details-btn"
                      onClick={() =>
                        handleViewDetails(item)
                      }
                    >
                      👁 View Details
                    </button>


                    {/* EDIT */}

                    <button
                      type="button"
                      className="edit-event-btn"
                      onClick={() =>
                        handleEdit(item._id)
                      }
                    >
                      ✏ Edit
                    </button>


                    {/* DELETE */}

                    <button
                      type="button"
                      className="delete-event-btn"
                      onClick={() =>
                        handleDelete(item._id)
                      }
                    >
                      🗑 Delete
                    </button>

                  </div>

                </div>

              </div>

              );
            })

          )}

        </div>

      </section>

    </main>
  );
};

export default AdminEvents;
