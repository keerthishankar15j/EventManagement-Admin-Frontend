
import React, { useEffect, useState } from "react";
import adminApi from "../api/axiosConfig";
import "../styles/Bookings.css";

const ADMIN_API = "https://api-admin-rouge.vercel.app";

function Bookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  // FETCH BOOKINGS FROM ADMIN BACKEND
  const fetchBookings = async () => {
    try {
      setLoading(true);

      console.log("Fetching bookings from Admin Backend...");

      const response = await adminApi.get(
        `${ADMIN_API}/bookings/getbookings`
      );

      console.log("ADMIN BOOKING RESPONSE:", response.data);

      let bookingData = [];

      if (Array.isArray(response.data)) {
        bookingData = response.data;
      } else if (Array.isArray(response.data.bookings)) {
        bookingData = response.data.bookings;
      } else if (Array.isArray(response.data.data)) {
        bookingData = response.data.data;
      }

      console.log("ADMIN BOOKINGS:", bookingData);

      setBookings(bookingData);
    } catch (error) {
      console.error(
        "BOOKING FETCH ERROR:",
        error.response?.data || error.message
      );

      setBookings([]);
    } finally {
      setLoading(false);
    }
  };

  // LOAD BOOKINGS
  useEffect(() => {
    fetchBookings();
  }, []);

  // LOADING
  if (loading) {
    return (
      <div className="bookings-page">
        <div className="bookings-loading">
          Loading bookings...
        </div>
      </div>
    );
  }

  // PAGE
  return (
    <div className="bookings-page">
      <div className="bookings-header">
        <div>
          <h1>Bookings</h1>
          <p>View all event bookings</p>
        </div>

        <div className="booking-count">
          {bookings.length} Bookings
        </div>
      </div>

      {bookings.length === 0 ? (
        <div className="no-bookings">
          <h3>No bookings found</h3>
          <p>There are no bookings available.</p>
        </div>
      ) : (
        <div className="bookings-grid">
          {bookings.map((booking) => (
            <div
              className="booking-card"
              key={booking._id || booking.sourceBookingId}
            >
              <div className="booking-card-header">
                <h3>{booking.eventName}</h3>

                <span
                  className={
                    booking.status === "Cancelled"
                      ? "booking-status cancelled"
                      : "booking-status confirmed"
                  }
                >
                  {booking.status}
                </span>
              </div>

              <div className="booking-section">
                <h4>User Details</h4>
                <p>
                  <strong>Name:</strong> {booking.userName}
                </p>
                <p>
                  <strong>Email:</strong> {booking.userEmail}
                </p>
              </div>

              <div className="booking-section">
                <h4>Event Details</h4>
                <p>
                  <strong>Event:</strong> {booking.eventName}
                </p>
                <p>
                  <strong>Date:</strong>{" "}
                  {booking.eventDate
                    ? new Date(booking.eventDate).toLocaleDateString("en-IN")
                    : "N/A"}
                </p>
                <p>
                  <strong>Time:</strong> {booking.eventTime || "N/A"}
                </p>
                <p>
                  <strong>Location:</strong> {booking.eventLocation || "N/A"}
                </p>
              </div>

              <div className="booking-section">
                <h4>Ticket Details</h4>
                <p>
                  <strong>Number of Tickets:</strong>{" "}
                  {booking.numberOfTickets}
                </p>
                <p>
                  <strong>Ticket Price:</strong> ₹{booking.ticketPrice}
                </p>
                <p>
                  <strong>Total Amount:</strong> ₹{booking.totalAmount}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Bookings;
