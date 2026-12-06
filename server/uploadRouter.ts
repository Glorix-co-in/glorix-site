import {
  createUploadthing,
  UploadThingError,
  type FileRouter,
} from "uploadthing/server";

/**
 * UploadThing file router for admin image uploads.
 *
 * The browser converts images to AVIF *before* uploading, so Netlify is never
 * asked to run any image-processing work. The image bytes go straight to
 * UploadThing storage; this router only answers the small JSON presign +
 * callback requests, and rejects everything unless the admin session cookie is
 * valid.
 */
export function createImageRouter(isAuthorized: (req: Request) => boolean) {
  const f = createUploadthing();

  return {
    image: f(
      { image: { maxFileSize: "4MB", maxFileCount: 1, minFileCount: 1 } },
      { awaitServerData: true },
    )
      .middleware(async ({ req }) => {
        if (!isAuthorized(req)) {
          throw new UploadThingError({
            code: "FORBIDDEN",
            message: "Your session expired. Sign in again.",
          });
        }
        return {};
      })
      .onUploadComplete(async ({ file }) => ({
        url: file.ufsUrl,
        key: file.key,
        name: file.name,
      })),
  } satisfies FileRouter;
}

export type ImageUploadRouter = ReturnType<typeof createImageRouter>;
