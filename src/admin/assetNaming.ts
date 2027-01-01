/**
 * UploadThing has no real folders, so we mirror the site's `public/assets/...`
 * structure inside the file name. Segments are lowercase-kebab, joined with
 * `__`, and end with a UTC timestamp so uploads never overwrite each other:
 *
 *   events__kirdaar-live-2026__poster__20261206-213045.avif
 *   artists__rajesh-kumar__image__20261206-213512.avif
 *   gallery__balcony-view__src__20261206-214007.avif
 *   campaigns__holiday-2026__home-carousel-desktop-image__20261206-215958.avif
 *
 * Sorting or searching the UploadThing file list by `__`-prefixed name then
 * reconstructs the folder structure.
 */
export function slugifyAssetSegment(value: string, maxLength = 48): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLength)
    .replace(/-+$/, "");
}

export function assetFolder(...parts: Array<unknown>): string {
  const segments = parts
    .map((part) =>
      part == null || typeof part === "boolean" ? "" : String(part).trim(),
    )
    .filter(Boolean)
    .map((part) => slugifyAssetSegment(part))
    .filter(Boolean);
  return segments.join("__") || "unfiled";
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** `yyyymmdd-hhmmss` in UTC. */
export function assetTimestamp(date = new Date()): string {
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `-${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}`
  );
}

/** Build a structured, unique, URL-safe AVIF file name. */
export function uploadFileName(
  folder: string,
  field: string,
  date = new Date(),
): string {
  const safeFolder = folder
    .split("__")
    .map((segment) => slugifyAssetSegment(segment))
    .filter(Boolean)
    .join("__");
  return `${safeFolder || "unfiled"}__${
    slugifyAssetSegment(field) || "image"
  }__${assetTimestamp(date)}.avif`;
}
