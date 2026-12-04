
import React, { useEffect, useState } from "react";
import adminApi, { userApi } from "../api/axiosConfig";
import "../styles/Bookings.css";

function Bookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resendingBookingId, setResendingBookingId] = useState(null);

  const resendConfirmationEmail = async (booking) => {
    const bookingId = String(booking._id);
    const sourceBookingId = String(
      booking.sourceBookingId || booking._id
    );

    try {
      setResendingBookingId(bookingId);

      const response = await adminApi.post(
        `/bookings/resend-confirmation/${sourceBookingId}`,
        {
          ...booking,
          sourceBookingId,
        }
      );

      if (response.data.emailSent === true) {
        setBookings((currentBookings) =>
          currentBookings.map((booking) =>
            booking._id === bookingId
              ? { ...booking, emailSent: true }
              : booking
          )
        );
        alert(
          response.data.message ||
            "Booking confirmation email sent successfully."
        );
        return;
      }

      throw new Error(
        response.data.emailError ||
          response.data.message ||
          "Booking confirmation email could not be sent."
      );
    } catch (error) {
      console.error(
        "BOOKING EMAIL RESEND ERROR:",
        error.response?.data || error.message
      );
      alert(
        error.response?.data?.emailError ||
          error.response?.data?.message ||
          error.message ||
          "Booking confirmation email could not be sent."
      );
    } finally {
      setResendingBookingId(null);
    }
  };

  // FETCH BOOKINGS FROM ADMIN BACKEND
  const fetchBookings = async () => {
    try {
      setLoading(true);

      console.log("Fetching bookings and delivery status...");

      const [userResult, adminResult] = await Promise.allSettled([
        userApi.get("/booking/getbookings"),
        adminApi.get("/bookings/getbookings"),
      ]);

      if (userResult.status === "rejected") {
        throw userResult.reason;
      }

      let bookingData = [];

      const userResponse = userResult.value;
      const adminBookings =
        adminResult.status === "fulfilled" &&
        Array.isArray(adminResult.value.data.bookings)
          ? adminResult.value.data.bookings
          : [];

      if (adminResult.status === "rejected") {
        console.error(
          "ADMIN BOOKING EMAIL STATUS FETCH ERROR:",
          adminResult.reason.response?.data ||
            adminResult.reason.message
        );
      }

      if (Array.isArray(userResponse.data)) {
        bookingData = userResponse.data;
      } else if (Array.isArray(userResponse.data.bookings)) {
        bookingData = userResponse.data.bookings;
      } else if (Array.isArray(userResponse.data.data)) {
        bookingData = userResponse.data.data;
      }

      const adminBookingBySourceId = new Map(
        adminBookings.map((booking) => [
          String(booking.sourceBookingId),
          booking,
        ])
      );

      bookingData = bookingData.map((booking) => {
        const sourceBookingId = String(
          booking.sourceBookingId || booking._id
        );
        const adminBooking =
          adminBookingBySourceId.get(sourceBookingId);

        return {
          ...booking,
          sourceBookingId,
          emailSent: adminBooking
            ? adminBooking.emailSent === true
            : booking.emailSent === true,
        };
      });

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

              <div className="booking-section booking-email-section">
                <h4>Confirmation Email</h4>
                <p>
                  {booking.emailSent === true
                    ? "Sent"
                    : "Not confirmed as sent"}
                </p>
                {booking.emailSent !== true && (
                  <button
                    className="resend-booking-email"
                    type="button"
                    disabled={resendingBookingId === booking._id}
                    onClick={() =>
                      resendConfirmationEmail(booking)
                    }
                  >
                    {resendingBookingId === booking._id
                      ? "Sending..."
                      : "Resend confirmation email"}
                  </button>
                )}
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
