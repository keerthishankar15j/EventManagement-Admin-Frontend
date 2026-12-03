
import React, { useEffect, useState } from "react";
import adminApi from "../api/axiosConfig";

import {
  FiCalendar,
  FiDollarSign,
  FiTrendingUp,
  FiArrowRight,
  FiClock,
  FiBarChart2,
  FiZap,
} from "react-icons/fi";

import "../styles/Admin_Dashboard.css";

// =====================================================
// ADMIN API
// =====================================================

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "https://api-admin-rouge.vercel.app"
).replace(/\/+$/, "");

// =====================================================
// USER BOOKING API
// =====================================================

const USER_API = (
  import.meta.env.VITE_API_URL_USER ||
  "https://event-userbackend.vercel.app"
).replace(/\/+$/, "");

// =====================================================
// DASHBOARD
// =====================================================

const Dashboard = () => {
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);

  const [loading, setLoading] = useState(true);
  const [bookingLoading, setBookingLoading] =
    useState(true);

  // =====================================================
  // GET ALL EVENTS
  // =====================================================

  const getEvents = async () => {
    try {
      setLoading(true);

      const response = await adminApi.get(
        `${API_URL}/events/getevents`
      );

      console.log(
        "DASHBOARD EVENTS:",
        response.data
      );

      const eventData =
        response.data?.data;

      if (Array.isArray(eventData)) {
        setEvents(eventData);
      } else {
        setEvents([]);
      }
    } catch (error) {
      console.error(
        "DASHBOARD EVENTS ERROR:",
        error.response?.data ||
          error.message
      );

      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // GET ALL BOOKINGS
  // =====================================================

  const getBookings = async () => {
    try {
      setBookingLoading(true);

      console.log(
        "FETCHING BOOKINGS FOR REVENUE..."
      );

      const response = await adminApi.get(
        `${USER_API}/booking/getbookings`
      );

      console.log(
        "DASHBOARD BOOKINGS:",
        response.data
      );

      let bookingData = [];

      // -------------------------------------------------
      // RESPONSE IS ARRAY
      // -------------------------------------------------

      if (Array.isArray(response.data)) {
        bookingData = response.data;
      }

      // -------------------------------------------------
      // RESPONSE { bookings: [] }
      // -------------------------------------------------

      else if (
        Array.isArray(
          response.data?.bookings
        )
      ) {
        bookingData =
          response.data.bookings;
      }

      // -------------------------------------------------
      // RESPONSE { data: [] }
      // -------------------------------------------------

      else if (
        Array.isArray(
          response.data?.data
        )
      ) {
        bookingData =
          response.data.data;
      }

      console.log(
        "BOOKINGS USED FOR REVENUE:",
        bookingData
      );

      setBookings(bookingData);
    } catch (error) {
      console.error(
        "DASHBOARD BOOKINGS ERROR:",
        error.response?.data ||
          error.message
      );

      setBookings([]);
    } finally {
      setBookingLoading(false);
    }
  };

  // =====================================================
  // LOAD DASHBOARD DATA
  // =====================================================

  useEffect(() => {
    getEvents();
    getBookings();
  }, []);

  // =====================================================
  // TOTAL EVENTS
  // =====================================================

  const totalEvents = events.length;

  // =====================================================
  // TODAY
  // =====================================================

  const today = new Date();

  today.setHours(
    0,
    0,
    0,
    0
  );

  // =====================================================
  // UPCOMING EVENTS
  // =====================================================

  const upcomingEvents = events
    .filter((event) => {
      if (!event.date) {
        return false;
      }

      const eventDate =
        new Date(event.date);

      return (
        !isNaN(
          eventDate.getTime()
        ) &&
        eventDate >= today
      );
    })
    .sort((a, b) => {
      return (
        new Date(a.date) -
        new Date(b.date)
      );
    })
    .slice(0, 3);

  // =====================================================
  // TOTAL REVENUE
  // =====================================================
  //
  // Only Confirmed bookings are counted.
  //
  // Cancelled booking amount is NOT counted.
  //
  // Example:
  //
  // Confirmed  ₹500
  // Confirmed  ₹1000
  // Cancelled  ₹750
  //
  // Revenue = ₹1500
  //
  // =====================================================

  const totalRevenue = bookings
    .filter(
      (booking) =>
        booking.status !== "Cancelled"
    )
    .reduce(
      (total, booking) => {
        return (
          total +
          Number(
            booking.totalAmount || 0
          )
        );
      },
      0
    );

  // =====================================================
  // FORMAT REVENUE
  // =====================================================

  const formattedRevenue =
    totalRevenue.toLocaleString(
      "en-IN"
    );

  // =====================================================
  // IMAGE URL
  // =====================================================

  const getImageUrl = (image) => {
    if (!image) {
      return "";
    }

    // Base64 image
    if (
      image.startsWith(
        "data:image/"
      )
    ) {
      return image;
    }

    // Full URL
    if (
      image.startsWith(
        "http://"
      ) ||
      image.startsWith(
        "https://"
      )
    ) {
      return image;
    }

    // Relative URL
    if (image.startsWith("/")) {
      return `${API_URL}${image}`;
    }

    return `${API_URL}/${image}`;
  };

  // =====================================================
  // DATE FORMAT
  // =====================================================

  const formatDate = (date) => {
    if (!date) {
      return "Date not available";
    }

    const parsedDate =
      new Date(date);

    if (
      isNaN(
        parsedDate.getTime()
      )
    ) {
      return date;
    }

    return parsedDate.toLocaleDateString(
      "en-US",
      {
        month: "short",
        day: "numeric",
        year: "numeric",
      }
    );
  };

  // =====================================================
  // LOADING
  // =====================================================

  if (
    loading &&
    bookingLoading
  ) {
    return (
      <main className="dashboard-page">

        <div className="dashboard-loading">

          <div className="loading-spinner"></div>

          <p>
            Loading dashboard...
          </p>

        </div>

      </main>
    );
  }

  // =====================================================
  // DASHBOARD PAGE
  // =====================================================

  return (
    <main className="dashboard-page">

      {/* =====================================
          HEADER
      ====================================== */}

      <div className="dashboard-header">

        <div>

          <span className="dashboard-label">
            ADMIN PANEL
          </span>

          <h1>
            Dashboard
          </h1>

          <p>
            Welcome to your event management dashboard
          </p>

        </div>


        <div className="event-management-badge">

          <div className="badge-icon">
            <FiCalendar />
          </div>

          <div>

            <strong>
              Event Management
            </strong>

            <span>
              Organize • Manage • Grow
            </span>

          </div>

        </div>

      </div>


      {/* =====================================
          STAT CARDS
      ====================================== */}

      <div className="stats-grid">

        {/* =================================
            TOTAL EVENTS
        ================================== */}

        <div className="stat-card purple-card">

          <div className="stat-icon purple-icon">
            <FiCalendar />
          </div>

          <div className="stat-content">

            <span>
              Total Events
            </span>

            <h2>
              {totalEvents}
            </h2>

            <div className="stat-growth">

              <FiTrendingUp />

              <b>
                +0%
              </b>

              <small>
                vs. last month
              </small>

            </div>

          </div>

        </div>


        {/* =================================
            TOTAL REVENUE
        ================================== */}

        <div className="stat-card green-card">

          <div className="stat-icon green-icon">
            <FiDollarSign />
          </div>

          <div className="stat-content">

            <span>
              Total Revenue
            </span>

            <h2>

              {bookingLoading
                ? "Loading..."
                : `₹${formattedRevenue}`}

            </h2>

            <div className="stat-growth">

              <FiTrendingUp />

              <b>
                +0%
              </b>

              <small>
                from bookings
              </small>

            </div>

          </div>

        </div>

      </div>


      {/* =====================================
          DASHBOARD OVERVIEW
      ====================================== */}

      <section className="overview-section">

        {/* =================================
            OVERVIEW HEADER
        ================================== */}

        <div className="overview-header">

          <div className="overview-title">

            <div className="overview-icon">
              <FiBarChart2 />
            </div>

            <div>

              <h2>
                Dashboard Overview
              </h2>

              <p>
                Quick insights about your events and revenue
              </p>

            </div>

          </div>


          <button className="date-filter">

            <FiCalendar />

            Last 7 Days

            <span>
              ⌄
            </span>

          </button>

        </div>


        {/* =================================
            OVERVIEW GRID
        ================================== */}

        <div className="overview-grid">

          {/* =================================
              UPCOMING EVENTS
          ================================== */}

          <div className="overview-card upcoming-card">

            <div className="card-heading">

              <div className="heading-left">

                <div className="small-icon purple-small">
                  <FiCalendar />
                </div>

                <div>

                  <h3>
                    Upcoming Events
                  </h3>

                  <p>
                    Your next scheduled events
                  </p>

                </div>

              </div>


              <button className="view-all-btn">

                View All

                <FiArrowRight />

              </button>

            </div>


            {/* =================================
                EVENT LIST
            ================================== */}

            <div className="event-list">

              {upcomingEvents.length === 0 ? (

                /* NO EVENTS */

                <div className="empty-events">

                  <div className="empty-event-icon">
                    <FiCalendar />
                  </div>

                  <h4>
                    No Upcoming Events
                  </h4>

                  <p>
                    Your upcoming events will appear here
                  </p>

                </div>

              ) : (

                /* EVENTS */

                upcomingEvents.map(
                  (event, index) => (

                    <div
                      className="event-item"
                      key={
                        event._id ||
                        index
                      }
                    >

                      {/* EVENT IMAGE */}

                      <div className="event-image">

                        {event.image ? (

                          <img
                            src={getImageUrl(
                              event.image
                            )}
                            alt={
                              event.name ||
                              "Event"
                            }
                            onError={(e) => {
                              e.currentTarget.style.display =
                                "none";
                            }}
                          />

                        ) : (

                          <FiCalendar />

                        )}

                      </div>


                      {/* EVENT INFO */}

                      <div className="event-info">

                        <h4>
                          {event.name ||
                            "Untitled Event"}
                        </h4>


                        <div className="event-meta">

                          <FiCalendar />

                          <span>
                            {formatDate(
                              event.date
                            )}
                          </span>


                          {event.time && (
                            <>
                              <span className="separator">
                                |
                              </span>

                              <FiClock />

                              <span>
                                {event.time}
                              </span>
                            </>
                          )}

                        </div>


                        <span className="upcoming-badge">
                          Upcoming
                        </span>

                      </div>


                      <FiArrowRight className="event-arrow" />

                    </div>

                  )
                )

              )}

            </div>

          </div>


          {/* =================================
              REVENUE TREND
          ================================== */}

          <div className="overview-card revenue-card">

            <div className="card-heading">

              <div className="heading-left">

                <div className="small-icon green-small">
                  <FiTrendingUp />
                </div>

                <div>

                  <h3>
                    Revenue Trend
                  </h3>

                  <p>
                    Total revenue from bookings
                  </p>

                </div>

              </div>

            </div>


            {/* REVENUE TOTAL */}

            <div className="revenue-top">

              <h2>

                {bookingLoading
                  ? "Loading..."
                  : `₹${formattedRevenue}`}

              </h2>


              <div className="revenue-growth">

                <span>

                  <FiTrendingUp />

                  +0%

                </span>

                <small>
                  Total booking revenue
                </small>

              </div>

            </div>


            {/* CHART */}

            <div className="chart">

              <div className="chart-y-axis">

                <span>
                  ₹8K
                </span>

                <span>
                  ₹6K
                </span>

                <span>
                  ₹4K
                </span>

                <span>
                  ₹2K
                </span>

                <span>
                  ₹0
                </span>

              </div>


              <div className="chart-area">

                <div className="chart-lines">

                  <span></span>
                  <span></span>
                  <span></span>
                  <span></span>
                  <span></span>
                  <span></span>

                </div>


                <div className="chart-line">

                  <i></i>
                  <i></i>
                  <i></i>
                  <i></i>
                  <i></i>
                  <i></i>
                  <i></i>

                </div>


                <div className="chart-dates">

                  <span>
                    Mon
                  </span>

                  <span>
                    Tue
                  </span>

                  <span>
                    Wed
                  </span>

                  <span>
                    Thu
                  </span>

                  <span>
                    Fri
                  </span>

                  <span>
                    Sat
                  </span>

                  <span>
                    Sun
                  </span>

                </div>

              </div>

            </div>

          </div>


          {/* =================================
              QUICK INSIGHTS
          ================================== */}

          <div className="overview-card insights-card">

            <div className="card-heading">

              <div className="heading-left">

                <div className="small-icon purple-small">
                  <FiZap />
                </div>

                <div>

                  <h3>
                    Quick Insights
                  </h3>

                  <p>
                    At a glance
                  </p>

                </div>

              </div>

            </div>


            {/* =================================
                TOTAL EVENTS
            ================================== */}

            <div className="insight-item">

              <div className="insight-icon purple-insight">
                <FiCalendar />
              </div>


              <div className="insight-content">

                <strong>
                  Total Events
                </strong>

                <span>
                  Created & managed
                </span>

              </div>


              <div className="insight-value">

                <b>
                  {totalEvents}
                </b>

                <small>
                  ↗ +0%
                </small>

              </div>

            </div>


            {/* =================================
                TOTAL REVENUE
            ================================== */}

            <div className="insight-item">

              <div className="insight-icon green-insight">
                <FiDollarSign />
              </div>


              <div className="insight-content">

                <strong>
                  Total Revenue
                </strong>

                <span>
                  From bookings
                </span>

              </div>


              <div className="insight-value">

                <b>

                  {bookingLoading
                    ? "Loading..."
                    : `₹${formattedRevenue}`}

                </b>

                <small>
                  ↗ +0%
                </small>

              </div>

            </div>


            {/* =================================
                REGISTRATION
            ================================== */}

            <div className="insight-item">

              <div className="insight-icon pink-insight">
                <FiTrendingUp />
              </div>


              <div className="insight-content">

                <strong>
                  Avg. Registration Rate
                </strong>

                <span>
                  Per event
                </span>

              </div>


              <div className="insight-value">

                <b>
                  0%
                </b>

                <small>
                  ↗ +0%
                </small>

              </div>

            </div>

          </div>

        </div>

      </section>

    </main>
  );
};

export default Dashboard;

