import type { ParentProps } from "solid-js";
import { HydrationScript } from "@solidjs/web";

// The Vite plugin prerenders this shell; it ships no client JavaScript.
export default function Document(props: ParentProps) {
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta
          name="description"
          content="Explore upcoming and past GLORIX events."
        />
        <meta name="theme-color" content="#000000" />
        <link rel="icon" href="/favicon.ico" />
        <link
          rel="icon"
          type="image/png"
          sizes="32x32"
          href="/favicon-32x32.png"
        />
        <link
          rel="icon"
          type="image/png"
          sizes="16x16"
          href="/favicon-16x16.png"
        />
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/7.0.1/css/all.min.css"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;500;600;700&family=Open+Sans:wght@300;400;600;800&display=swap"
        />
        <title>Book Event Tickets — GLORIX</title>
        <HydrationScript />
      </head>
      <body>{props.children}</body>
    </html>
  );
}
