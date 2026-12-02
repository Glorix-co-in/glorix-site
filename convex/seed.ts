import { v } from "convex/values";
import { internalMutation } from "./_generated/server";
import { seeds } from "./seedData";
import type { ContentTable } from "./validators";
import { kirdaarEvent } from "./seedData/kirdaar";
import { readContent } from "./content";
import { canonical } from "../shared/events";
import { recordData } from "../shared/content";

export const run = internalMutation({
  args: {},
  returns: v.object({
    status: v.union(v.literal("seeded"), v.literal("already-seeded")),
    inserted: v.number(),
  }),
  handler: async (ctx) => {
    const previous = await ctx.db
      .query("seeds")
      .withIndex("by_key", (q) => q.eq("key", "glorix-v1"))
      .unique();
    if (previous) return { status: "already-seeded" as const, inserted: 0 };

    const tables = Object.keys(seeds) as ContentTable[];
    for (const table of tables) {
      if (await ctx.db.query(table).first()) {
        throw new Error(
          `Cannot seed: ${table} already contains data. The seed only runs on empty content tables.`,
        );
      }
    }

    let inserted = 0;
    for (const table of tables) {
      for (const [position, row] of seeds[table].entries()) {
        await ctx.db.insert(table, { ...row, position });
        inserted++;
      }
    }
    await ctx.db.insert("seeds", { key: "glorix-v1", completedAt: Date.now() });
    return { status: "seeded" as const, inserted };
  },
});

const retiredCarouselImages = new Set([
  "assets/events/glorix_dandiya_night_2026_landscape.avif",
  "assets/events/dandiya_1H.avif",
  "assets/events/dandiya_2H.avif",
  "assets/events/dandiya_3H.avif",
]);

// Align the known release records as drafts. Existing publications stay intact.
export const alignMainRelease = internalMutation({
  args: {},
  returns: v.object({ updated: v.number(), removedSlides: v.number() }),
  handler: async (ctx) => {
    const content = await readContent(ctx);
    if (!content.seeded)
      throw new Error("Run seed:run on an empty database first.");
    let updated = 0;
    let removedSlides = 0;
    const sourceSlide = seeds.carousel.find(
      (slide) => slide.eventId === kirdaarEvent.id,
    );
    if (!sourceSlide)
      throw new Error("The release carousel slide is missing from the seed.");

    for (const [position, source] of seeds.events.entries()) {
      const current = content.events.find((event) => event.id === source.id);
      if (!current) {
        await ctx.db.insert("events", { ...source, position });
        updated++;
        continue;
      }
      const details =
        current.id === kirdaarEvent.id
          ? source.details
          : {
              ...current.details,
              date: source.details.date,
              dateRange: source.details.dateRange,
              bookingOpensAt: source.details.bookingOpensAt,
              description: source.details.description,
            };
      const currentData = recordData<"events">(current);
      const next =
        current.id === kirdaarEvent.id
          ? source
          : { ...currentData, details };
      if (canonical(next) !== canonical(currentData)) {
        await ctx.db.replace("events", current._id, {
          ...next,
          position: current.position,
        });
        updated++;
      }
    }

    for (const slide of content.carousel) {
      if (!retiredCarouselImages.has(slide.desktopImage)) continue;
      await ctx.db.delete("carousel", slide._id);
      removedSlides++;
    }
    const currentSlide = content.carousel.find(
      (slide) =>
        slide.eventId === sourceSlide.eventId ||
        slide.desktopImage === sourceSlide.desktopImage,
    );
    if (!currentSlide) {
      await ctx.db.insert("carousel", { ...sourceSlide, position: 0 });
      updated++;
    } else if (
      canonical(sourceSlide) !== canonical(recordData(currentSlide)) ||
      currentSlide.position !== 0
    ) {
      await ctx.db.replace("carousel", currentSlide._id, {
        ...sourceSlide,
        position: 0,
      });
      updated++;
    }

    for (const [position, source] of seeds.campaigns.entries()) {
      const current = content.campaigns.find(
        (campaign) => campaign.id === source.id,
      );
      if (!current) {
        await ctx.db.insert("campaigns", { ...source, position });
        updated++;
      } else if (canonical(source) !== canonical(recordData(current))) {
        await ctx.db.replace("campaigns", current._id, {
          ...source,
          position: current.position,
        });
        updated++;
      }
    }

    const artist = content.artists.find((item) => item.name === "Kirdaar");
    const sourceArtist = seeds.artists.find((item) => item.name === "Kirdaar");
    if (artist && sourceArtist && artist.link !== sourceArtist.link) {
      await ctx.db.patch("artists", artist._id, { link: sourceArtist.link });
      updated++;
    }
    return { updated, removedSlides };
  },
});
