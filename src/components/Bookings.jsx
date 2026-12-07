import { Fragment, useEffect, useMemo, useState } from "react";
import adminApi, { userApi } from "../api/axiosConfig";
import "../styles/Bookings.css";

const asText = (value, fallback = "N/A") => {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  if (typeof value === "object") {
    return JSON.stringify(value);
  }

  return String(value);
};

const fieldLabel = (key) =>
  key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/^./, (character) => character.toUpperCase());

const formatDate = (value) => {
  if (!value) {
    return "N/A";
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? asText(value)
    : date.toLocaleDateString("en-IN");
};

const localDateValue = (value) => {
  if (!value) {
    return "";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const bookingId = (booking) => String(booking._id);

const getAttendees = (booking) =>
  Array.isArray(booking.attendees) ? booking.attendees : null;

const getAccountHolder = (booking) => ({
  userId: booking.userId,
  name: booking.userName,
  email: booking.userEmail,
  phone: booking.userPhone,
});

const getBookingDate = (booking) => booking.bookingDate;
const getBookingStatus = (booking) => booking.status;
const getPaymentStatus = (booking) => booking.paymentStatus;
const getTicketCount = (booking) => {
  const count = Number(booking.numberOfTickets);
  return Number.isFinite(count) && count > 0 ? count : 0;
};

const valueEntries = (record) =>
  Object.entries(record || {}).filter(
    ([, value]) => value !== undefined && value !== null && value !== ""
  );

function DetailFields({ values, emptyMessage }) {
  const entries = valueEntries(values);

  if (!entries.length) {
    return <p className="booking-detail-empty">{emptyMessage}</p>;
  }

  return (
    <dl className="booking-detail-fields">
      {entries.map(([key, value]) => (
        <div className="booking-detail-field" key={key}>
          <dt>{fieldLabel(key)}</dt>
          <dd>{asText(value)}</dd>
        </div>
      ))}
    </dl>
  );
}

const getApiErrorMessage = (error, backendName) => {
  const status = error.response?.status;

  if (status === 401) {
    return `${backendName} rejected the current admin session (401). Sign in again.`;
  }
  if (status === 403) {
    return `${backendName} denied access to this booking data (403).`;
  }
  if (status === 404) {
    return `${backendName} could not find this booking (404).`;
  }
  if (!error.response) {
    if (error.isAxiosError || error.message === "Network Error") {
      return `Could not connect to ${backendName}. Check the service and network connection.`;
    }

    return error.message || `${backendName} request failed.`;
  }

  return (
    error.response.data?.message ||
    `${backendName} request failed (HTTP ${status}).`
  );
};

const fetchBookingRecords = async () => {
  const [userResult, adminResult] = await Promise.allSettled([
    userApi.get("/booking/getBookings"),
    adminApi.get("/bookings/getbookings"),
  ]);

  if (userResult.status === "rejected") {
    throw new Error(getApiErrorMessage(userResult.reason, "User Backend"));
  }

  const userResponse = userResult.value.data;
  if (
    userResponse?.success !== true ||
    !Array.isArray(userResponse.bookings)
  ) {
    throw new Error(
      userResponse?.message ||
        "User Backend returned an incomplete bookings response."
    );
  }

  const uniqueBookings = new Map();
  for (const booking of userResponse.bookings) {
    if (
      !booking ||
      typeof booking !== "object" ||
      typeof booking._id !== "string" ||
      !booking._id
    ) {
      throw new Error(
        "User Backend returned a booking without its stable _id."
      );
    }

    uniqueBookings.set(booking._id, booking);
  }

  let emailStatusError = "";
  const adminBookingBySourceId = new Map();
  if (adminResult.status === "fulfilled") {
    const adminResponse = adminResult.value.data;
    if (
      adminResponse?.success === true &&
      Array.isArray(adminResponse.bookings)
    ) {
      adminResponse.bookings.forEach((booking) => {
        if (
          booking &&
          typeof booking.sourceBookingId === "string"
        ) {
          adminBookingBySourceId.set(booking.sourceBookingId, booking);
        }
      });
    } else {
      emailStatusError =
        adminResponse?.message ||
        "Admin Backend returned an incomplete email-status response.";
    }
  } else {
    emailStatusError = getApiErrorMessage(
      adminResult.reason,
      "Admin Backend email status"
    );
  }

  const bookingList = [...uniqueBookings.values()];
  const detailsByBookingId = new Map();
  let nextBookingIndex = 0;
  const workerCount = Math.min(5, bookingList.length);

  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (nextBookingIndex < bookingList.length) {
        const booking = bookingList[nextBookingIndex];
        nextBookingIndex += 1;
        const id = booking._id;

        try {
          const response = await userApi.get(
            `/booking/getbooking/${encodeURIComponent(id)}`
          );
          const result = response.data;

          if (
            result?.success !== true ||
            !result.booking ||
            String(result.booking._id) !== id
          ) {
            throw new Error(
              result?.message ||
                "User Backend returned incomplete or mismatched booking details."
            );
          }

          detailsByBookingId.set(id, { booking: result.booking });
        } catch (error) {
          detailsByBookingId.set(id, {
            error: getApiErrorMessage(error, "User Backend booking details"),
          });
        }
      }
    })
  );

  return {
    emailStatusError,
    bookings: bookingList.map((booking) => {
      const id = booking._id;
      const detailResult = detailsByBookingId.get(id);
      const adminBooking = adminBookingBySourceId.get(id);
      const detailBooking = detailResult?.booking || {};
      const mergedBooking = {
        ...booking,
        ...detailBooking,
        _id: id,
        sourceBookingId: id,
      };

      if (
        !Array.isArray(detailBooking.attendees) &&
        Array.isArray(booking.attendees)
      ) {
        mergedBooking.attendees = booking.attendees;
      }

      if (typeof adminBooking?.emailSent === "boolean") {
        mergedBooking.emailSent = adminBooking.emailSent;
      }
      if (typeof adminBooking?.emailDeliveryStatus === "string") {
        mergedBooking.emailDeliveryStatus =
          adminBooking.emailDeliveryStatus;
      } else if (mergedBooking.emailSent === true) {
        mergedBooking.emailDeliveryStatus = "sent";
      }

      return {
        ...mergedBooking,
        detailFetchError: detailResult?.error || "",
      };
    }),
  };
};

const automaticallySendPendingConfirmationEmails = async (
  bookings,
  updateBooking
) => {
  const pendingBookings = bookings.filter((booking) => {
    const status = booking.emailDeliveryStatus;
    return (
      booking.status === "Confirmed" &&
      booking.emailSent !== true &&
      status !== "sending" &&
      status !== "failed" &&
      status !== "sent" &&
      typeof booking.userEmail === "string" &&
      booking.userEmail.trim() !== "" &&
      typeof booking.eventName === "string" &&
      booking.eventName.trim() !== "" &&
      Number.isInteger(Number(booking.numberOfTickets)) &&
      Number(booking.numberOfTickets) > 0
    );
  });

  let nextBookingIndex = 0;
  const workerCount = Math.min(2, pendingBookings.length);
  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (nextBookingIndex < pendingBookings.length) {
        const booking = pendingBookings[nextBookingIndex];
        nextBookingIndex += 1;
        const sourceBookingId = String(
          booking.sourceBookingId || booking._id
        );
        const bookingPayload = { ...booking };
        delete bookingPayload.detailFetchError;
        updateBooking(sourceBookingId, {
          emailDeliveryStatus: "sending",
        });

        try {
          const response = await adminApi.post(
            `/bookings/resend-confirmation/${encodeURIComponent(sourceBookingId)}`,
            {
              ...bookingPayload,
              sourceBookingId,
            }
          );
          const sent = response.data.emailSent === true;
          updateBooking(sourceBookingId, {
            emailSent: sent,
            emailDeliveryStatus: sent
              ? "sent"
              : response.data.sending
                ? "sending"
                : "failed",
          });
        } catch (error) {
          console.error(
            "AUTOMATIC BOOKING EMAIL ERROR:",
            error.response?.data || error.message
          );
          updateBooking(sourceBookingId, {
            emailDeliveryStatus: "failed",
          });
        }
      }
    })
  );
};

function Bookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [emailStatusError, setEmailStatusError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);
  const [resendingBookingId, setResendingBookingId] = useState(null);
  const [expandedBookingId, setExpandedBookingId] = useState(null);
  const [search, setSearch] = useState("");
  const [eventFilter, setEventFilter] = useState("all");
  const [bookingStatusFilter, setBookingStatusFilter] = useState("all");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");
  const [bookingDateFilter, setBookingDateFilter] = useState("");

  useEffect(() => {
    let active = true;

    fetchBookingRecords()
      .then(({ bookings: bookingData, emailStatusError: statusError }) => {
        if (active) {
          setBookings(bookingData);
          setEmailStatusError(statusError);
          void automaticallySendPendingConfirmationEmails(
            bookingData,
            (sourceBookingId, updates) => {
              if (!active) {
                return;
              }
              setBookings((currentBookings) =>
                currentBookings.map((booking) =>
                  String(booking.sourceBookingId || booking._id) ===
                  sourceBookingId
                    ? { ...booking, ...updates }
                    : booking
                )
              );
            }
          );
        }
      })
      .catch((error) => {
        console.error(
          "BOOKING FETCH ERROR:",
          error.response?.data || error.message
        );
        if (active) {
          setBookings([]);
          setEmailStatusError("");
          setLoadError(
            error.response?.data?.message ||
              error.message ||
            "Bookings could not be loaded from the User Backend."
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [reloadCount]);

  const retryFetchBookings = () => {
    setLoading(true);
    setLoadError("");
    setReloadCount((currentCount) => currentCount + 1);
  };

  const eventGroups = useMemo(() => {
    const groups = new Map();

    bookings.forEach((booking) => {
      const id = booking.eventId ? String(booking.eventId) : "";
      const key = id ? `event:${id}` : `booking:${bookingId(booking)}`;

      if (!groups.has(key)) {
        groups.set(key, {
          key,
          eventId: id,
          bookings: [],
        });
      }

      groups.get(key).bookings.push({
        booking,
        key: `${key}:${bookingId(booking)}`,
      });
    });

    return [...groups.values()];
  }, [bookings]);

  const bookingStatuses = useMemo(
    () =>
      [...new Set(bookings.map(getBookingStatus).filter(Boolean).map(String))],
    [bookings]
  );
  const paymentStatuses = useMemo(
    () =>
      [...new Set(bookings.map(getPaymentStatus).filter(Boolean).map(String))],
    [bookings]
  );

  const filteredGroups = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return eventGroups
      .filter((group) => eventFilter === "all" || group.key === eventFilter)
      .map((group) => ({
        ...group,
        bookings: group.bookings.filter(({ booking }) => {
          const holder = getAccountHolder(booking);
          const name = holder.name;
          const email = holder.email;
          const matchesSearch =
            !normalizedSearch ||
            [name, email, bookingId(booking)]
              .some((value) =>
                String(value || "").toLowerCase().includes(normalizedSearch)
              );
          const status = getBookingStatus(booking);
          const paymentStatus = getPaymentStatus(booking);
          const matchesBookingStatus =
            bookingStatusFilter === "all" ||
            String(status || "") === bookingStatusFilter;
          const matchesPaymentStatus =
            paymentStatusFilter === "all" ||
            String(paymentStatus || "") === paymentStatusFilter;
          const matchesDate =
            !bookingDateFilter ||
            localDateValue(getBookingDate(booking)) === bookingDateFilter;

          return (
            matchesSearch &&
            matchesBookingStatus &&
            matchesPaymentStatus &&
            matchesDate
          );
        }),
      }))
      .filter((group) => group.bookings.length > 0);
  }, [
    eventGroups,
    eventFilter,
    search,
    bookingStatusFilter,
    paymentStatusFilter,
    bookingDateFilter,
  ]);

  const totalTickets = bookings.reduce(
    (total, booking) => total + getTicketCount(booking),
    0
  );
  const totalAttendees = bookings.reduce((total, booking) => {
    const attendees = getAttendees(booking);
    return total + (attendees ? attendees.length : 0);
  }, 0);

  const resendConfirmationEmail = async (booking, key) => {
    const sourceBookingId = bookingId(booking);

    if (!sourceBookingId) {
      window.alert("This booking does not have an ID for email delivery.");
      return;
    }

    try {
      setResendingBookingId(key);

      const response = await adminApi.post(
        `/bookings/resend-confirmation/${sourceBookingId}`,
        {
          ...booking,
          sourceBookingId,
        }
      );

      if (response.data.emailSent !== true) {
        throw new Error(
          response.data.emailError ||
            response.data.message ||
            "Booking confirmation email could not be sent."
        );
      }

      setBookings((currentBookings) =>
        currentBookings.map((currentBooking) =>
          currentBooking._id === booking._id
            ? {
                ...currentBooking,
                emailSent: true,
                emailDeliveryStatus: "sent",
              }
            : currentBooking
        )
      );
      window.alert(
        response.data.message ||
          "Booking confirmation email sent successfully."
      );
    } catch (error) {
      console.error(
        "BOOKING EMAIL RESEND ERROR:",
        error.response?.data || error.message
      );
      window.alert(
        error.response?.data?.emailError ||
          error.response?.data?.message ||
          error.message ||
          "Booking confirmation email could not be sent."
      );
    } finally {
      setResendingBookingId(null);
    }
  };

  if (loading) {
    return (
      <div className="bookings-page">
        <div className="bookings-loading">Loading bookings...</div>
      </div>
    );
  }

  return (
    <main className="bookings-page">
      <header className="bookings-header">
        <div>
          <h1>Bookings</h1>
          <p>Manage event bookings, attendee details, and confirmations.</p>
        </div>
        <span className="booking-count">
          {bookings.length} booking records
        </span>
      </header>

      <section className="booking-summary" aria-label="Booking totals">
        <div className="booking-summary-card">
          <span>Total events</span>
          <strong>{eventGroups.length}</strong>
        </div>
        <div className="booking-summary-card">
          <span>Booking records</span>
          <strong>{bookings.length}</strong>
        </div>
        <div className="booking-summary-card">
          <span>Tickets booked</span>
          <strong>{totalTickets}</strong>
        </div>
        <div className="booking-summary-card">
          <span>Registered attendees</span>
          <strong>{totalAttendees}</strong>
        </div>
      </section>

      <section className="booking-filters" aria-label="Filter bookings">
        <label className="booking-search">
          <span>Search bookings</span>
          <input
            type="search"
            placeholder="Name, email, or booking ID"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <label>
          <span>Event</span>
          <select
            value={eventFilter}
            onChange={(event) => setEventFilter(event.target.value)}
          >
            <option value="all">All events</option>
            {eventGroups.map((group) => {
              const booking = group.bookings[0]?.booking;
              const name = booking.eventName || "Unnamed event";
              return (
                <option key={group.key} value={group.key}>
                  {String(name)}
                  {group.eventId ? ` · ${group.eventId}` : ""}
                </option>
              );
            })}
          </select>
        </label>
        <label>
          <span>Booking status</span>
          <select
            value={bookingStatusFilter}
            onChange={(event) => setBookingStatusFilter(event.target.value)}
          >
            <option value="all">All statuses</option>
            {bookingStatuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Payment status</span>
          <select
            value={paymentStatusFilter}
            onChange={(event) => setPaymentStatusFilter(event.target.value)}
          >
            <option value="all">All statuses</option>
            {paymentStatuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Booking date</span>
          <input
            type="date"
            value={bookingDateFilter}
            onChange={(event) => setBookingDateFilter(event.target.value)}
          />
        </label>
      </section>

      {emailStatusError && (
        <p className="booking-data-warning" role="status">
          Booking details loaded, but confirmation email status could not be
          checked: {emailStatusError}
        </p>
      )}

      {loadError ? (
        <section className="bookings-message bookings-error" role="alert">
          <h2>Bookings could not be loaded</h2>
          <p>{loadError}</p>
          <button type="button" onClick={retryFetchBookings}>
            Try again
          </button>
        </section>
      ) : filteredGroups.length === 0 ? (
        <section className="bookings-message">
          <h2>{bookings.length ? "No matching bookings" : "No bookings found"}</h2>
          <p>
            {bookings.length
              ? "Try changing or clearing the search and filters."
              : "There are no booking records available from the User Backend."}
          </p>
        </section>
      ) : (
        <section className="booking-event-list" aria-label="Events and bookings">
          {filteredGroups.map((group) => {
            const eventBooking = group.bookings[0].booking;
            const eventName = eventBooking.eventName || "Unnamed event";
            const eventDate = eventBooking.eventDate;
            const eventTime = eventBooking.eventTime;
            const eventLocation = eventBooking.eventLocation;
            const groupTickets = group.bookings.reduce(
              (total, entry) => total + getTicketCount(entry.booking),
              0
            );

            return (
              <details className="booking-event" key={group.key}>
                <summary className="booking-event-summary">
                  <span className="booking-event-heading">
                    <strong>{String(eventName)}</strong>
                    <span>
                      {formatDate(eventDate)} · {asText(eventTime)} ·{" "}
                      {asText(eventLocation)}
                    </span>
                  </span>
                  <span className="booking-event-totals">
                    <span>
                      {group.bookings.length}{" "}
                      {group.bookings.length === 1 ? "booking" : "bookings"}
                    </span>
                    <span>
                      {groupTickets} {groupTickets === 1 ? "ticket" : "tickets"}
                    </span>
                  </span>
                  <span className="booking-event-chevron" aria-hidden="true">
                    +
                  </span>
                </summary>

                <div className="booking-record-list">
                  <div className="booking-record-table-wrap">
                    <table className="booking-record-table">
                      <colgroup>
                        <col className="booking-column-id" />
                        <col className="booking-column-customer" />
                        <col className="booking-column-date" />
                        <col className="booking-column-tickets" />
                        <col className="booking-column-status" />
                        <col className="booking-column-email" />
                        <col className="booking-column-details" />
                      </colgroup>
                      <thead>
                        <tr>
                          <th>Booking ID</th>
                          <th>Booked by</th>
                          <th>Booking date</th>
                          <th>Tickets</th>
                          <th>Status</th>
                          <th>Email</th>
                          <th>Details</th>
                        </tr>
                      </thead>
                      <tbody>
                        {group.bookings.map(({ booking, key }) => {
                          const holder = getAccountHolder(booking);
                          const name = holder.name;
                          const email = holder.email;
                          const status = getBookingStatus(booking);
                          const paymentStatus = getPaymentStatus(booking);
                          const attendees = getAttendees(booking);
                          const entryIsExpanded = expandedBookingId === key;

                          return (
                            <Fragment key={key}>
                              <tr className="booking-table-row">
                                <td className="booking-id-cell">
                                  {bookingId(booking)}
                                </td>
                                <td className="booking-customer-cell">
                                  <strong>
                                    {asText(name, "Name unavailable")}
                                  </strong>
                                  <span className="booking-table-secondary">
                                    {asText(email, "Email unavailable")}
                                  </span>
                                </td>
                                <td>{formatDate(getBookingDate(booking))}</td>
                                <td className="booking-centered-cell">
                                  {getTicketCount(booking)}
                                </td>
                                <td>
                                  <span className="booking-status-badge">
                                    {asText(status)}
                                  </span>
                                </td>
                                <td>
                                  <div className="booking-email-actions">
                                    <span
                                      className={
                                        booking.emailSent === true
                                          ? "booking-email-status is-sent"
                                          : booking.emailDeliveryStatus === "sending"
                                            ? "booking-email-status is-sending"
                                            : "booking-email-status"
                                      }
                                    >
                                      {booking.emailSent === true
                                        ? "Sent"
                                        : booking.emailDeliveryStatus === "sending"
                                          ? "Sending"
                                          : booking.emailDeliveryStatus === "failed"
                                            ? "Failed"
                                        : booking.emailSent === false
                                          ? "Not sent"
                                          : "Unavailable"}
                                    </span>
                                    {booking.emailSent !== true &&
                                      booking.emailDeliveryStatus !== "sending" && (
                                      <button
                                        className="resend-booking-email"
                                        type="button"
                                        disabled={resendingBookingId === key}
                                        onClick={() =>
                                          resendConfirmationEmail(booking, key)
                                        }
                                      >
                                        {resendingBookingId === key
                                          ? "Sending..."
                                          : "Resend"}
                                      </button>
                                    )}
                                  </div>
                                </td>
                                <td>
                                  <button
                                    className="booking-details-toggle"
                                    type="button"
                                    aria-expanded={entryIsExpanded}
                                    onClick={() =>
                                      setExpandedBookingId(
                                        entryIsExpanded ? null : key
                                      )
                                    }
                                  >
                                    {entryIsExpanded
                                      ? "Hide details"
                                      : "View details"}
                                  </button>
                                </td>
                              </tr>
                              {entryIsExpanded && (
                                <tr className="booking-detail-row">
                                  <td colSpan={7}>
                                    <div className="booking-detail-panel">
                                      {booking.detailFetchError && (
                                        <p
                                          className="booking-detail-warning"
                                          role="alert"
                                        >
                                          Complete booking details could not be
                                          loaded: {booking.detailFetchError} List
                                          data, if present, is shown below.
                                        </p>
                                      )}
                                      <section>
                                        <h3>Account holder</h3>
                                        <DetailFields
                                          values={holder}
                                          emptyMessage="Account holder details are unavailable."
                                        />
                                      </section>
                                      <section>
                                        <h3>Booking and payment</h3>
                                        <DetailFields
                                          values={{
                                            bookingId: bookingId(booking),
                                            bookingDate: getBookingDate(booking),
                                            numberOfTickets:
                                              booking.numberOfTickets,
                                            ticketPrice: booking.ticketPrice,
                                            totalAmount: booking.totalAmount,
                                            paymentStatus,
                                          }}
                                          emptyMessage="Booking and payment details are unavailable."
                                        />
                                      </section>
                                      <section className="booking-attendees">
                                        <div className="booking-attendees-heading">
                                          <h3>Registered attendees</h3>
                                          {attendees && (
                                            <span>
                                              {attendees.length}{" "}
                                              {attendees.length === 1
                                                ? "attendee"
                                                : "attendees"}
                                            </span>
                                          )}
                                        </div>
                                        {!attendees || attendees.length === 0 ? (
                                          <p className="booking-detail-empty">
                                            {!attendees
                                              ? "The booking response did not include an attendees array."
                                              : "The booking response contains no attendee records."}
                                          </p>
                                        ) : (
                                          <div className="booking-attendee-list">
                                            {attendees.map(
                                              (attendee, attendeeIndex) => (
                                                <article
                                                  className="booking-attendee-card"
                                                  key={
                                                    attendee?._id ||
                                                    `${key}:attendee:${attendeeIndex}`
                                                  }
                                                >
                                                  <h4>
                                                    Attendee {attendeeIndex + 1}
                                                  </h4>
                                                  <DetailFields
                                                    values={
                                                      attendee &&
                                                      typeof attendee ===
                                                        "object"
                                                        ? attendee
                                                        : {
                                                            attendee: asText(
                                                              attendee
                                                            ),
                                                          }
                                                    }
                                                    emptyMessage="No attendee fields were provided."
                                                  />
                                                </article>
                                              )
                                            )}
                                          </div>
                                        )}
                                      </section>
                                      <section className="booking-email-detail">
                                        <h3>Confirmation email</h3>
                                        <p>
                                          {booking.emailSent === true
                                            ? "Confirmation email sent."
                                            : booking.emailSent === false
                                              ? "Confirmation email is not confirmed as sent."
                                              : "Confirmation email status is unavailable."}
                                        </p>
                                      </section>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </details>
            );
          })}
        </section>
      )}
    </main>
  );
}

export default Bookings;
