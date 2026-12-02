import { createContext, createMemo, useContext } from "solid-js";
import type { SiteContent } from "../content/useContent";
import type { BookingEvent, BookingOption } from "./types";
import {
  canBook,
  eventDate,
  hasBookingOpened,
  hasBookingEnded,
  isUpcoming,
  isVisible,
  bookingUrl,
  slotAvailable,
  timestamp,
} from "./rules";
import { useBoundaryClock } from "../lib/useBoundaryClock";

export function createBookings(
  state: SiteContent,
  previewId: () => string | null = () => null,
) {
  const boundaries = createMemo(
    () =>
      [
        ...state.events.flatMap((event) => [
          Date.parse(event.details.bookingOpensAtISO || ""),
          Date.parse(event.details.bookingEndsAtISO || ""),
        ]),
        ...state.campaigns.flatMap((campaign) => [
          Date.parse(campaign.startsAt),
          Date.parse(campaign.endsAt),
        ]),
      ]
        .filter(Number.isFinite)
        .sort((a, b) => a - b),
    { name: "booking-boundaries" },
  );
  const now = useBoundaryClock(boundaries);
  const previewEvent = createMemo(
    () => {
      const id = previewId();
      return id &&
        state.carousel.some(
          (slide) => slide.countdownBeforeBooking && slide.eventId === id,
        )
        ? id
        : null;
    },
    { name: "poster-reveal-preview" },
  );
  const eventTime = (event: BookingEvent) => {
    const current = now();
    if (previewEvent() !== event.id) return current;
    const opensAt = timestamp(event.details.bookingOpensAtISO);
    return Number.isFinite(opensAt) ? Math.max(current, opensAt) : current;
  };
  const sameItems = <T>(a: T[], b: T[]) =>
    a.length === b.length && a.every((item, index) => item === b[index]);
  const visible = createMemo(
    () => state.events.filter((event) => isVisible(event, eventTime(event))),
    { name: "visible-bookings", equals: sameItems },
  );
  const upcoming = createMemo(
    () =>
      visible()
        .filter((event) => isUpcoming(event, now()))
        .sort(
          (a, b) =>
            (a.bookingOrder ?? Infinity) - (b.bookingOrder ?? Infinity) ||
            eventDate(a) - eventDate(b),
        ),
    { name: "upcoming-bookings", equals: sameItems },
  );
  const past = createMemo(
    () =>
      visible()
        .filter((event) => !isUpcoming(event, now()))
        .sort((a, b) => eventDate(b) - eventDate(a)),
    { name: "past-bookings", equals: sameItems },
  );
  const campaigns = createMemo(
    () =>
      state.campaigns.filter(
        (campaign) =>
          campaign.enabled &&
          Date.parse(campaign.startsAt) <= now() &&
          now() < Date.parse(campaign.endsAt),
      ),
    { name: "active-campaigns", equals: sameItems },
  );

  const announcement = createMemo(
    () =>
      visible().find((event) => event.announcement && isUpcoming(event, now())),
    { name: "announcement-event" },
  );

  return {
    state,
    upcoming,
    past,
    campaigns,
    announcement,
    getEvent: (id?: string) =>
      state.events.find(
        (event) => event.id === id && event.status !== "hidden",
      ),
    canBook: (event: BookingEvent) => canBook(event, eventTime(event)),
    hasOpened: (event: BookingEvent) =>
      hasBookingOpened(event, eventTime(event)),
    hasEnded: (event: BookingEvent) => hasBookingEnded(event, now()),
    bookingUrl: (event: BookingEvent) => bookingUrl(event, eventTime(event)),
    slotAvailable: (option: BookingOption) =>
      slotAvailable(option, state.events, now()),
    price: (event: BookingEvent) =>
      campaigns().find((campaign) => campaign.eventIds.includes(event.id))
        ?.effects.priceFrom ?? event.details.priceFrom,
  };
}
export type Bookings = ReturnType<typeof createBookings>;
export const BookingsContext = createContext<Bookings>();
export const useBookings = () => useContext(BookingsContext);
