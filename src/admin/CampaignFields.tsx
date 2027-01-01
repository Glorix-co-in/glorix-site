import ImageField from "./ImageField";
import { For, Show } from "solid-js";
import type { ContentData } from "../../shared/content";
import type { Doc } from "../../convex/_generated/dataModel";
import type { CollectionEditorState } from "./useCollectionEditor";
import { DateTimeField, TextField, ToggleField, Section } from "./EventFields";
import { assetFolder, slugifyAssetSegment } from "./assetNaming";
import TagInput from "./TagInput";
import styles from "./Admin.module.css";

type Campaign = ContentData<"campaigns">;
type Slide = Campaign["effects"]["homePopup"];

function SlideFields(props: {
  label: string;
  value: Slide;
  events: Doc<"events">[];
  folder: string;
  onChange: (patch: Partial<Slide>) => void;
}) {
  return (
    <>
      <ImageField
        label={`${props.label} desktop image`}
        name={`${slugifyAssetSegment(props.label)}-desktop-image`}
        folder={props.folder}
        required
        value={props.value.desktopImage}
        onChange={(value) => props.onChange({ desktopImage: value })}
      />
      <ImageField
        label={`${props.label} mobile image`}
        name={`${slugifyAssetSegment(props.label)}-mobile-image`}
        folder={props.folder}
        value={props.value.mobileImage}
        onChange={(value) =>
          props.onChange({ mobileImage: value || undefined })
        }
      />
      <TextField
        label="Image description"
        required
        value={props.value.alt}
        onChange={(value) => props.onChange({ alt: value })}
      />
      <label class={styles.field}>
        <span>Linked event</span>
        <select
          value={props.value.eventId ?? ""}
          onChange={(event) =>
            props.onChange({ eventId: event.currentTarget.value || undefined })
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
    </>
  );
}

const campaignFolderOf = (value: Campaign) =>
  assetFolder("campaigns", value.id);

export default function CampaignFields(props: {
  value: Campaign;
  editor: CollectionEditorState;
  events: Doc<"events">[];
  isNew: boolean;
  disabled: boolean;
}) {
  return (
    <>
      <Section fieldsClass={styles.campaignFields}>
        <div class={[styles.wide, styles.campaignIdentity]}>
          <TextField
            label="Campaign ID"
            required
            readOnly={!props.isNew}
            value={props.value.id}
            onChange={(value) =>
              props.editor.campaign((draft) => {
                draft.id = value;
              })
            }
          />
          <TextField
            label="Offer starting price (₹)"
            type="number"
            min={0}
            step="any"
            value={props.value.effects.priceFrom}
            onChange={(value) =>
              props.editor.campaign((draft) => {
                draft.effects.priceFrom =
                  value === "" ? undefined : Number(value);
              })
            }
          />
          <ToggleField
            label="Campaign enabled"
            checked={props.value.enabled}
            onChange={(value) =>
              props.editor.campaign((draft) => {
                draft.enabled = value;
              })
            }
          />
        </div>
        <DateTimeField
          label="Starts at"
          required
          value={props.value.startsAt}
          onChange={(value) =>
            props.editor.campaign((draft) => {
              draft.startsAt = value;
            })
          }
        />
        <DateTimeField
          label="Ends at"
          required
          value={props.value.endsAt}
          onChange={(value) =>
            props.editor.campaign((draft) => {
              draft.endsAt = value;
            })
          }
        />
        <TagInput
          label="Apply offer to events"
          wide
          disabled={props.disabled}
          value={props.value.eventIds}
          options={props.events.map((event) => ({
            value: event.id,
            label: `${event.title} · ${event.date}`,
            image: event.image,
          }))}
          placeholder="Search events…"
          onChange={(value) =>
            props.editor.campaign((draft) => {
              draft.eventIds = value;
            })
          }
        />
      </Section>
      <div class={styles.campaignPromotions}>
        <Section fieldsClass={styles.collectionFields}>
          <ToggleField
            label="Add a home carousel promotion"
            checked={Boolean(props.value.effects.homeCarousel)}
            onChange={(enabled) =>
              props.editor.campaign((draft) => {
                draft.effects.homeCarousel = enabled
                  ? { desktopImage: "", alt: "", position: "first" }
                  : undefined;
              })
            }
          />
          <Show when={props.value.effects.homeCarousel}>
            {(carousel) => {
              const update = (patch: Partial<ReturnType<typeof carousel>>) =>
                props.editor.campaign((draft) => {
                  if (draft.effects.homeCarousel)
                    Object.assign(draft.effects.homeCarousel, patch);
                });
              return (
                <>
                  <SlideFields
                    label="Carousel"
                    value={carousel()}
                    events={props.events}
                    folder={campaignFolderOf(props.value) + "__home-carousel"}
                    onChange={update}
                  />
                  <label class={styles.field}>
                    <span>Carousel placement</span>
                    <select
                      value={carousel().position}
                      onChange={(event) =>
                        update({
                          position: event.currentTarget.value as
                            "first" | "last",
                        })
                      }
                    >
                      <option value="first">Before regular slides</option>
                      <option value="last">After regular slides</option>
                    </select>
                  </label>
                  <ToggleField
                    label="Only while booking is open"
                    checked={carousel().showWhenBookingOpen}
                    onChange={(value) => update({ showWhenBookingOpen: value })}
                  />
                </>
              );
            }}
          </Show>
        </Section>
        <Section fieldsClass={styles.collectionFields}>
          <SlideFields
            label="Popup"
            value={props.value.effects.homePopup}
            events={props.events}
            folder={campaignFolderOf(props.value) + "__home-popup"}
            onChange={(patch) =>
              props.editor.campaign((draft) => {
                Object.assign(draft.effects.homePopup, patch);
              })
            }
          />
          <ToggleField
            label="Only while booking is open"
            checked={props.value.effects.homePopup.showWhenBookingOpen}
            onChange={(value) =>
              props.editor.campaign((draft) => {
                draft.effects.homePopup.showWhenBookingOpen = value;
              })
            }
          />
          <small class={styles.hint}>
            Enable the linked event’s home announcement to show this popup.
          </small>
        </Section>
      </div>
    </>
  );
}
