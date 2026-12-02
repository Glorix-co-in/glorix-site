import type { ContentData } from "../../shared/content";

export const kirdaarEvent = {
  id: "kirdaar-live-2026",
  title: "KIRDAAR PERFORMING LIVE: THE LEGACY CONTINUES",
  image: "assets/home/kirdaar_live_2026_carousel_portrait.avif",
  featuredBookingImage: "assets/events/kirdaar_live_2026_bookings.avif",
  date: "20th December 2026",
  status: "open",
  bookingLink:
    "https://thumpn.com/event/TF8KFM/kirdaar-performing-live-the-legacy-continues-delhi",
  isFeatured: true,
  bookingOrder: 1,
  details: {
    tags: ["Live Performance", "Hip Hop", "Rap"],
    dateRange: null,
    time: "5:00 PM - 9:00 PM",
    duration: "4 Hours",
    ageLimit: "18+",
    languages: "Hindi, English",
    genre: "Hip Hop",
    venue: "Rakazo by Monet, Ansal Plaza, New Delhi",
    venueLink: "https://maps.app.goo.gl/qKj2BB945hbrZRmx6",
    detailsImage: {
      landscape: "assets/home/kirdaar_live_2026_carousel_landscape.avif",
      portrait: "assets/home/kirdaar_live_2026_carousel_portrait.avif",
    },
    aboutEvent:
      "Glorix Entertainment Presents: KIRDAAR – LIVE IN DELHI\n\nAfter making his appearance on LEGACY, the rap reality show featuring hip-hop icons Raftaar and KR$NA as judges, KIRDAAR is now bringing his music and energy to Delhi for the first time after the show! Known for his distinctive style, powerful delivery and connection with the hip-hop culture, KIRDAAR is all set to bring an exciting live experience to the capital. This is your chance to witness the artist up close, experience his music live and be part of an evening filled with beats, energy and the true spirit of hip-hop. Expect an atmosphere packed with music, engaging performances and unforgettable moments as Delhi gets ready to welcome KIRDAAR. Whether you're a dedicated hip-hop enthusiast or simply love discovering fresh sounds, this is an experience you wouldn't want to miss. From LEGACY to Delhi – witness the next chapter of KIRDAAR's journey, LIVE. Get your tickets now and be part of the experience!",
    description:
      "Glorix Entertainment presents KIRDAAR Performing Live: The Legacy Continues on 20 December 2026 at Rakazo by Monet, Ansal Plaza, New Delhi.",
    highlights: [
      "First Delhi live show after LEGACY",
      "Runs approximately 4 hours",
      "Strictly 18+ — carry a valid photo ID",
      "Limited paid parking",
    ],
    priceFrom: 99,
    bookingOpensAtISO: "2026-12-02T18:00:00+05:30",
    bookingEndsAtISO: "2026-12-20T21:00:00+05:30",
    eventStartsAtISO: "2026-12-20T17:00:00+05:30",
    defaultArtists: ["Kirdaar"],
    artists: ["Kirdaar"],
  },
} satisfies ContentData<"events">;
