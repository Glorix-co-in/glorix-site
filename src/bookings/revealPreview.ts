const previewHosts = new Set([
  "localhost",
  "127.0.0.1",
  "[::1]",
  "dev--glorix-new.netlify.app",
]);

export function allowsRevealPreview(hostname: string) {
  return previewHosts.has(hostname);
}

export const revealPreviewParam = "preview-reveal";
