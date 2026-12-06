import { createEffect } from "solid-js";
export default function PageTitle(props: { title: string; suffix?: boolean }) {
  createEffect(
    () => ({ title: props.title, suffix: props.suffix !== false }),
    ({ title, suffix }) => {
      document.title = suffix ? title + " | GLORIX" : title;
    },
    { name: "page-title" },
  );
  return null;
}
