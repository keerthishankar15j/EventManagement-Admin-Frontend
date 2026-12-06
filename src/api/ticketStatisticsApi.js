import adminApi from "./axiosConfig";

const isFiniteNumber = (value) =>
  typeof value === "number" && Number.isFinite(value);

const SUMMARY_FIELDS = [
  "totalEvents",
  "totalTicketCapacity",
  "totalBookedTickets",
  "totalRemainingTickets",
  "totalTicketValue",
  "totalConfirmedBookingRevenue",
];

const EVENT_FIELDS = [
  "totalTickets",
  "bookedTickets",
  "remainingTickets",
  "ticketPrice",
  "totalTicketValue",
  "bookedRevenue",
];

const isValidEvent = (event) =>
  Boolean(
    event &&
      typeof event === "object" &&
      typeof event.eventId === "string" &&
      typeof event.eventName === "string" &&
      EVENT_FIELDS.every((field) => isFiniteNumber(event[field])) &&
      ["Available", "Sold Out", "Over Capacity"].includes(
        event.availabilityStatus
      )
  );

export const getTicketStatistics = async (signal) => {
  const response = await adminApi.get("/events/ticket-statistics", {
    signal,
  });
  const payload = response.data;

  if (payload?.success !== true) {
    throw new Error(
      payload?.message || "Unable to retrieve ticket statistics."
    );
  }

  const events = payload.data;
  const summary = payload.summary;

  if (
    !Array.isArray(events) ||
    events.some((event) => !isValidEvent(event)) ||
    !summary ||
    typeof summary !== "object" ||
    SUMMARY_FIELDS.some((field) => !isFiniteNumber(summary[field]))
  ) {
    throw new Error(
      "The Admin API returned ticket statistics in an unexpected format."
    );
  }

  return { events, summary };
};
