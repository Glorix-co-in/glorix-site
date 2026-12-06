/** Resolve both existing site assets and remotely hosted media. */
export function assetUrl(path: string): string {
  if (/^https:\/\//i.test(path)) return path;
  return `/${path.replace(/^\/+/, "")}`;
}
