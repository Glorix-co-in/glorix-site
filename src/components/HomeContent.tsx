import { assetUrl } from "../assetUrl";
import styles from "./Collaborations.module.css";
import { createMemo, For } from "solid-js";
import { useBookings } from "../bookings/useBookings";
import { timestamp } from "../bookings/rules";
import { useContent } from "../content/useContent";
import MediaCarousel from "./MediaCarousel";
import GalleryGrid from "./GalleryGrid";
export function HomeCarousel() {
  const bookings = useBookings();
  const content = useContent();
  const reveal = createMemo(
    () => {
      for (const slide of content.carousel) {
        if (!slide.countdownBeforeBooking) continue;
        const event = bookings.getEvent(slide.eventId);
        const opensAt = timestamp(event?.details.bookingOpensAtISO);
        if (event && Number.isFinite(opensAt) && !bookings.hasOpened(event))
          return { opensAt, title: event.title };
      }
      return undefined;
    },
    { name: "home-poster-reveal" },
  );
  const slides = createMemo(
    () => {
      const campaigns = bookings
        .campaigns()
        .flatMap(({ effects }) =>
          effects.homeCarousel ? [effects.homeCarousel] : [],
        );
      return [
        ...campaigns.filter((slide) => slide.position !== "last"),
        ...content.carousel,
        ...campaigns.filter((slide) => slide.position === "last"),
      ].filter((slide) => {
        const event = bookings.getEvent(slide.eventId);
        if (
          "countdownBeforeBooking" in slide &&
          slide.countdownBeforeBooking &&
          (!event || !bookings.hasOpened(event))
        )
          return false;
        return (
          !slide.showWhenBookingOpen ||
          Boolean(event && bookings.canBook(event))
        );
      });
    },
    { name: "home-slides" },
  );
  return (
    <MediaCarousel
      slides={slides()}
      label="Featured events"
      reveal={reveal()}
      home
    />
  );
}
export function HomeGallery() {
  const content = useContent();
  const items = createMemo(
    () =>
      content.gallery
        .filter(
          (item) =>
            item.homeOrder && item.homeOrder >= 1 && item.homeOrder <= 11,
        )
        .sort((a, b) => a.homeOrder! - b.homeOrder!),
    { name: "home-gallery" },
  );
  return <GalleryGrid items={items()} home />;
}
export function Collaborations() {
  const content = useContent();
  return (
    <div
      class={styles.marquee}
      id="collaborationMarquee"
      data-animate="collaborations"
    >
      <For each={[0, 1]}>
        {() => (
          <div class={styles.content}>
            <For each={content.collaborations}>
              {(brand) => (
                <div class={styles.item}>
                  <img
                    src={assetUrl(brand.logo)}
                    alt={brand.name}
                    class={styles.logo}
                    loading="lazy"
                  />
                  <span class={styles.name}>{brand.name}</span>
                </div>
              )}
            </For>
          </div>
        )}
      </For>
    </div>
  );
}
