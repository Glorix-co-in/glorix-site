import type { BookingEvent } from "../../src/bookings/types";

declare const Netlify: { env: { get(name: string): string | undefined } };

export const config = {
  path: ["/details", "/select-slot", "/events/*"],
  method: "GET",
  onError: "bypass",
};

function escapeHtml(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

async function loadEvents(deployment: string) {
  try {
    const response = await fetch(new URL("/api/query", deployment), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        path: "publishing:snapshot",
        args: {},
        format: "json",
      }),
      signal: AbortSignal.timeout(1500),
    });
    if (!response.ok) return [];
    const result: { status: string; value?: { events: BookingEvent[] } } =
      await response.json();
    return result.status === "success" ? (result.value?.events ?? []) : [];
  } catch {
    return [];
  }
}

export default async function eventMetadata(
  request: Request,
  context: { next(): Promise<Response> },
) {
  const url = new URL(request.url);
  const eventPath = url.pathname.match(
    /^\/events\/([a-z0-9-]+)(?:\/slots)?\/?$/i,
  );
  const id = eventPath?.[1] ?? url.searchParams.get("id");
  const deployment =
    Netlify.env.get("CONVEX_URL") ?? Netlify.env.get("VITE_CONVEX_URL");
  if (!id || !deployment) return context.next();

  const [shell, events] = await Promise.all([
    context.next(),
    loadEvents(deployment),
  ]);
  const event = events.find(
    (item) => item.id === id && item.status !== "hidden",
  );
  if (
    !event ||
    !shell.ok ||
    !shell.headers.get("content-type")?.includes("text/html")
  )
    return shell;

  const slot = url.searchParams.get("slot");
  const slotEvent = event.bookingOptions?.some(
    (option) => option.detailsEventId === slot,
  )
    ? events.find((item) => item.id === slot && item.status !== "hidden")
    : undefined;
  const featured = slotEvent ?? event;
  const title = escapeHtml(`${featured.title} | GLORIX`);
  const description = escapeHtml(
    featured.details.description ||
      `${featured.title} by GLORIX. View event details, venue, timings and tickets.`,
  );
  const imagePath =
    !slotEvent && event.id === "glorix-dandiya-night-2026"
      ? "assets/events/glorix_dandiya_night_2026_landscape_cropped.avif"
      : featured.details.detailsImage?.landscape || featured.image;
  const image = escapeHtml(new URL(imagePath, url.origin).href);
  url.searchParams.delete("preview-reveal");
  const page = escapeHtml(url.href);
  const tags = [
    '<meta property="og:type" content="website">',
    `<meta property="og:url" content="${page}">`,
    `<meta property="og:title" content="${title}">`,
    `<meta property="og:description" content="${description}">`,
    `<meta property="og:image" content="${image}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${title}">`,
    `<meta name="twitter:description" content="${description}">`,
    `<meta name="twitter:image" content="${image}">`,
  ].join("\n");
  const html = (await shell.text())
    .replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${title}</title>`)
    .replace(
      /<meta\s+name="description"[^>]*>/i,
      () => `<meta name="description" content="${description}">`,
    )
    .replace(/<\/head>/i, () => `${tags}\n</head>`);

  const headers = new Headers(shell.headers);
  for (const header of [
    "content-length",
    "content-encoding",
    "etag",
    "last-modified",
  ])
    headers.delete(header);
  headers.set("Cache-Control", "no-store");
  headers.set("Netlify-CDN-Cache-Control", "no-store");
  return new Response(html, { status: shell.status, headers });
}
