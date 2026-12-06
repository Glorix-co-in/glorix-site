import ImageField from "./ImageField";
import { For, Show } from "solid-js";
import type { CollectionChange, ContentData } from "../../shared/content";
import type { Doc } from "../../convex/_generated/dataModel";
import { collections, fieldValue, type Field } from "./collections";
import { assetFolder } from "./assetNaming";
import type { CollectionEditorState } from "./useCollectionEditor";
import { ToggleField, TextField, Section } from "./EventFields";
import CampaignFields from "./CampaignFields";
import { formatBookingOpening } from "../bookings/formatters";
import {
  allowsRevealPreview,
  revealPreviewParam,
} from "../bookings/revealPreview";
import styles from "./Admin.module.css";

function CollectionField(props: {
  field: Field;
  draft: CollectionChange;
  events: Doc<"events">[];
  editor: CollectionEditorState;
}) {
  const value = () => fieldValue(props.draft.data, props.field.key);
  const folder = () =>
    assetFolder(
      props.draft.table,
      fieldValue(props.draft.data, "name"),
      fieldValue(props.draft.data, "title"),
      fieldValue(props.draft.data, "alt"),
      fieldValue(props.draft.data, "id"),
    );
  return (
    <Show
      when={props.field.kind === "checkbox"}
      fallback={
        <Show
          when={props.field.kind === "event"}
          fallback={
            <Show
              when={[
                "image",
                "src",
                "logo",
                "desktopImage",
                "mobileImage",
              ].includes(props.field.key)}
              fallback={
                <TextField
                  label={props.field.label}
                  value={
                    typeof value() === "boolean"
                      ? undefined
                      : (value() as string | number | undefined)
                  }
                  type={
                    props.field.kind === "number"
                      ? "number"
                      : props.field.kind === "url"
                        ? "url"
                        : "text"
                  }
                  multiline={props.field.kind === "textarea"}
                  required={props.field.required}
                  hint={props.field.hint}
                  placeholder={props.field.placeholder}
                  rows={props.field.rows}
                  wide={props.field.wide}
                  min={props.field.min}
                  max={props.field.max}
                  step="1"
                  onChange={(value) =>
                    props.editor.field(
                      props.field.key,
                      props.field.kind === "number"
                        ? value === ""
                          ? undefined
                          : Number(value)
                        : value || (props.field.required ? "" : undefined),
                    )
                  }
                />
              }
            >
              <ImageField
                label={props.field.label}
                name={props.field.key}
                folder={folder()}
                value={String(value() ?? "")}
                required={props.field.required}
                wide={props.field.wide}
                onChange={(v) =>
                  props.editor.field(
                    props.field.key,
                    v || (props.field.required ? "" : undefined),
                  )
                }
              />
            </Show>
          }
        >
          <label class={styles.field}>
            <span>{props.field.label}</span>
            <select
              value={String(value() ?? "")}
              onChange={(event) =>
                props.editor.field(
                  props.field.key,
                  event.currentTarget.value || undefined,
                )
              }
            >
              <option value="">No linked event</option>
              <For each={props.events}>
                {(event) => (
                  <option value={event.id}>
                    {event.title} · {event.date}
                  </option>
                )}
              </For>
            </select>
          </label>
        </Show>
      }
    >
      <>
        <ToggleField
          label={props.field.label}
          checked={
            props.field.key === "videoMuted"
              ? value() !== false
              : Boolean(value())
          }
          onChange={(checked) => props.editor.field(props.field.key, checked)}
        />
        <Show when={props.field.hint}>
          <p class={styles.hint}>{props.field.hint}</p>
        </Show>
      </>
    </Show>
  );
}

function CarouselRevealFields(props: {
  slide: ContentData<"carousel">;
  events: Doc<"events">[];
  editor: CollectionEditorState;
}) {
  const linkedEvent = () =>
    props.events.find((event) => event.id === props.slide.eventId);
  const opensLabel = () =>
    formatBookingOpening(linkedEvent()?.details.bookingOpensAtISO);
  const previewSearch = () =>
    "?" +
    new URLSearchParams({ [revealPreviewParam]: props.slide.eventId ?? "" });

  return (
    <Show when={linkedEvent()}>
      {(event) => (
        <div class={styles.wide}>
          <button
            class={styles.secondary}
            type="button"
            onClick={() => {
              const { details, image } = event();
              props.editor.field(
                "desktopImage",
                details.detailsImage?.landscape || image,
              );
              props.editor.field(
                "mobileImage",
                details.detailsImage?.portrait || image,
              );
              props.editor.field("alt", event().title);
            }}
          >
            Use linked event posters
          </button>
          <Show when={props.slide.countdownBeforeBooking}>
            <p class={styles.hint}>
              {opensLabel()
                ? `The poster replaces the countdown when booking opens on ${opensLabel()} IST.`
                : "Set a booking opening date and time on the linked event first."}
            </p>
            <Show
              when={
                opensLabel() &&
                !import.meta.env.SSR &&
                allowsRevealPreview(window.location.hostname)
              }
            >
              <p class={styles.hint}>
                Test the published reveal{" "}
                <a
                  href={`/${previewSearch()}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  on the homepage
                </a>
                {" or "}
                <a
                  href={`/bookings${previewSearch()}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  in bookings
                </a>
                .
              </p>
            </Show>
          </Show>
        </div>
      )}
    </Show>
  );
}

export default function CollectionEditor(props: {
  draft: CollectionChange;
  editor: CollectionEditorState;
  events: Doc<"events">[];
  busy: boolean;
  onSave: (publish: boolean) => void;
}) {
  return (
    <form
      id="content-form"
      class={styles.editor}
      onSubmit={(event) => {
        event.preventDefault();
        props.onSave(false);
      }}
    >
      <fieldset class={styles.formFields} disabled={props.busy}>
        <Show
          when={props.draft.table === "campaigns" && props.draft.data}
          keyed
          fallback={
            <Section fieldsClass={styles.collectionFields}>
              <Show when={props.draft.table === "carousel" && props.draft.data}>
                {(slide) => (
                  <label class={styles.field}>
                    <span>Slide type</span>
                    <select
                      value={slide().mediaType ?? "image"}
                      onChange={(event) =>
                        props.editor.field(
                          "mediaType",
                          event.currentTarget.value,
                        )
                      }
                    >
                      <option value="image">Image</option>
                      <option value="video">Video</option>
                    </select>
                  </label>
                )}
              </Show>
              <For each={collections[props.draft.table].fields}>
                {(field) => (
                  <Show
                    when={
                      props.draft.table !== "carousel" ||
                      (field.key !== "mediaType" &&
                        (props.draft.data.mediaType === "video"
                          ? !["desktopImage", "mobileImage"].includes(field.key)
                          : ![
                              "desktopVideo",
                              "mobileVideo",
                              "videoMuted",
                            ].includes(field.key)))
                    }
                  >
                    <CollectionField
                      field={
                        props.draft.table === "carousel" &&
                        props.draft.data.mediaType === "video" &&
                        field.key === "desktopVideo"
                          ? { ...field, required: true }
                          : field
                      }
                      draft={props.draft}
                      events={props.events}
                      editor={props.editor}
                    />
                  </Show>
                )}
              </For>
              <Show
                when={
                  props.draft.table === "carousel" &&
                  props.draft.data.mediaType !== "video" &&
                  props.draft.data
                }
              >
                {(slide) => (
                  <CarouselRevealFields
                    slide={slide()}
                    events={props.events}
                    editor={props.editor}
                  />
                )}
              </Show>
            </Section>
          }
        >
          {(campaign) => (
            <CampaignFields
              value={campaign}
              editor={props.editor}
              events={props.events}
              isNew={!props.draft.original}
              disabled={props.busy}
            />
          )}
        </Show>
      </fieldset>
    </form>
  );
}
