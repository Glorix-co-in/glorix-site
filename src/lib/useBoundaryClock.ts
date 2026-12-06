import {
  createEffect,
  createMemo,
  createSignal,
  type Accessor,
} from "solid-js";

// Schedule deadlines instead of refiltering every second.
export function useBoundaryClock(boundaries: Accessor<number[]>) {
  const [tick, setTick] = createSignal(0, {
    name: "booking-boundary-tick",
  });
  const now = createMemo(
    () => {
      boundaries();
      tick();
      return Date.now();
    },
    { name: "booking-boundary-time" },
  );
  createEffect(
    () => ({ times: boundaries(), current: now() }),
    ({ times, current }) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const update = () => setTick((value) => value + 1);
      const next = times.find((time) => time > current);
      if (next !== undefined)
        timer = setTimeout(
          update,
          Math.max(1, Math.min(next - Date.now(), 2_147_483_647)),
        );
      window.addEventListener("focus", update);
      return () => {
        if (timer) clearTimeout(timer);
        window.removeEventListener("focus", update);
      };
    },
    { name: "booking-boundary-schedule" },
  );
  return now;
}
