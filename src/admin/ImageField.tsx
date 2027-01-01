import { createContext, createSignal, Show, useContext } from "solid-js";
import { genUploader } from "uploadthing/client";
import type { ImageUploadRouter } from "../../server/uploadRouter";
import { assetUrl } from "../assetUrl";
import { TextField } from "./EventFields";
import { convertToAvif, maxSourceBytes } from "./avif";
import { slugifyAssetSegment, uploadFileName } from "./assetNaming";
import styles from "./Admin.module.css";

// Same endpoint as the admin API; image bytes go straight to UploadThing.
const uploader = genUploader<ImageUploadRouter>({ url: "/api/admin" });
export const ImageUploadsEnabled = createContext<() => boolean>(() => false);

export default function ImageField(props: {
  label: string;
  value?: string | null;
  required?: boolean;
  placeholder?: string;
  hint?: string;
  wide?: boolean;
  /** Structured UploadThing folder prefix, e.g. `events__kirdaar-live-2026`. */
  folder?: string;
  /** Field key used in the automatic file name; defaults to the label. */
  name?: string;
  onChange: (value: string) => void;
}) {
  const uploadsEnabled = useContext(ImageUploadsEnabled);
  const [busy, setBusy] = createSignal(false, { name: "image-upload-busy" });
  const [progress, setProgress] = createSignal(0, {
    name: "image-upload-progress",
  });
  const [message, setMessage] = createSignal("", {
    name: "image-upload-message",
  });

  const fieldKey = () =>
    slugifyAssetSegment(props.name ?? props.label) || "image";

  async function upload(file?: File) {
    if (!file) return;
    setBusy(true);
    setProgress(0);
    try {
      // 1. Convert + downscale to AVIF in the browser (WASM, no server cost).
      setMessage("Converting image to AVIF…");
      const converted = await convertToAvif(
        file,
        uploadFileName(props.folder ?? "content", fieldKey()),
      );
      // 2. Upload the converted file straight to UploadThing. Our Netlify
      //    function only issues a presigned URL and receives a callback.
      setMessage("Uploading…");
      const [result] = await uploader.uploadFiles("image", {
        files: [converted],
        onUploadProgress: ({ progress }) => setProgress(Math.round(progress)),
      });
      if (!result?.ufsUrl) throw new Error("Upload failed.");
      props.onChange(result.ufsUrl);
      setMessage(`Uploaded ${converted.name}. Save the draft to use it.`);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Upload failed. Please retry.",
      );
    } finally {
      setBusy(false);
      setProgress(0);
    }
  }

  return (
    <div class={[styles.field, { [styles.wide]: props.wide }]}>
      <TextField
        label={props.label}
        value={props.value}
        required={props.required}
        placeholder={props.placeholder}
        hint={props.hint}
        onChange={props.onChange}
      />
      <Show
        when={uploadsEnabled()}
        fallback={
          <small>Paste an HTTPS image URL or enter a site asset path.</small>
        }
      >
        <div class={styles.uploadRow}>
          <label
            class={[
              styles.secondary,
              styles.uploadButton,
              { [styles.uploadBusy]: busy() },
            ]}
          >
            <Show when={busy()} fallback="Upload image">
              {message() === "Uploading…"
                ? `Uploading… ${progress()}%`
                : "Converting…"}
            </Show>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              disabled={busy()}
              class={styles.fileInput}
              onChange={(e) => {
                void upload(e.currentTarget.files?.[0]);
                e.currentTarget.value = "";
              }}
            />
          </label>
          <small>
            JPEG, PNG, WebP or AVIF up to{" "}
            {Math.round(maxSourceBytes / 1024 / 1024)} MB. Converted to AVIF in
            your browser.
          </small>
        </div>
      </Show>
      <Show when={message()}>
        <small role="status">{message()}</small>
      </Show>
      <Show when={props.value}>
        {(value) => (
          <img
            src={assetUrl(value())}
            alt="Selected image preview"
            style={{
              "max-width": "160px",
              "max-height": "120px",
              "object-fit": "contain",
              "border-radius": "6px",
            }}
          />
        )}
      </Show>
    </div>
  );
}
