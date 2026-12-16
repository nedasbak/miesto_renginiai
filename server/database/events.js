import db from "./db.js";

export const events = db.collection("events");
export const activeEventFilter = { isDeleting: { $ne: true } };
export const publicEventFilter = { ...activeEventFilter, status: "approved" };

export function eventDetails(event) {
  const id = event._id.toHexString();

  return {
    id,
    title: event.title,
    categoryId: event.categoryId.toHexString(),
    startsAt: event.startsAt,
    location: event.location,
    status: event.status,
    imageUrl: "/api/events/" + id + "/image",
  };
}
