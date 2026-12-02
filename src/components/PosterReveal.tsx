import { createMemo, For, Show } from "solid-js";
import { useClock } from "../lib/useClock";
import styles from "./PosterReveal.module.css";

const indiaDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  day: "numeric",
  month: "long",
  year: "numeric",
});
const indiaTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});
const units = ["Hours", "Minutes", "Seconds"] as const;
const progressWindow = 12 * 60 * 60 * 1000;

export default function PosterReveal(props: {
  opensAt: number;
  title: string;
}) {
  const now = useClock();
  const remaining = createMemo(() => Math.max(0, props.opensAt - now()), {
    name: "poster-reveal-remaining",
  });
  const digits = createMemo(
    () => {
      const seconds = Math.ceil(remaining() / 1000);
      return [
        Math.floor(seconds / 3600),
        Math.floor(seconds / 60) % 60,
        seconds % 60,
      ].map((value) => String(value).padStart(2, "0"));
    },
    { name: "poster-reveal-digits" },
  );
  const revealLabel = createMemo(
    () => {
      const date = indiaDate.format(props.opensAt);
      const day = date === indiaDate.format(now()) ? "Today" : date;
      return `${day} at ${indiaTime.format(props.opensAt)} IST`;
    },
    { name: "poster-reveal-date" },
  );

  return (
    <div class={styles.slide} data-poster-reveal>
      <div class={styles.frame}>
        <div class={styles.story}>
          <div class={styles.top}>
            <span>Poster reveal</span>
            <span class={styles.live}>
              <i aria-hidden="true" /> Live
            </span>
          </div>
          <h2 class={styles.heading}>
            <span>Countdown</span>
            <span class={styles.outline}>Started</span>
          </h2>
          <div class={styles.poster} aria-hidden="true">
            <div class={[styles.glow, styles.glowYellow]} />
            <div class={[styles.glow, styles.glowPurple]} />
            <span class={styles.symbol}>?</span>
            <span class={styles.tape}>Sealed</span>
          </div>
          <div
            class={styles.clock}
            role="timer"
            aria-label={`Time until the poster reveal for ${props.title}`}
          >
            <For each={units}>
              {(unit, index) => (
                <>
                  <Show when={index() > 0}>
                    <span class={styles.separator} aria-hidden="true">
                      :
                    </span>
                  </Show>
                  <div class={styles.unit}>
                    <div class={styles.digits}>
                      <For each={digits()[index()].split("")}>
                        {(digit) => <span class={styles.digit}>{digit}</span>}
                      </For>
                    </div>
                    <span class={styles.label}>{unit}</span>
                  </div>
                </>
              )}
            </For>
          </div>
          <div class={styles.footer}>
            <p class={styles.time}>{revealLabel()}</p>
            <p class={styles.caption}>Poster reveal</p>
            <div class={styles.progress} aria-hidden="true">
              <i
                style={{
                  width: `${Math.max(0, 1 - remaining() / progressWindow) * 100}%`,
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
