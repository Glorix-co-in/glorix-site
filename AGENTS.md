# Agent Guide

This is a SolidJS 2.x project. Solid is not React: components run once (there is no re-render), reactivity is fine-grained through signals, and effects/memos have Solid-specific semantics. Do not port React patterns.

## Versioned skills (in node_modules — read on demand)

The installed packages ship agent skills that match their exact installed versions:

- `node_modules/solid-js/skills/reactivity-diagnostics/SKILL.md` — repair guide mapping every dev-mode diagnostic code (e.g. `REACTIVE_WRITE_IN_OWNED_SCOPE`, `STRICT_READ_UNTRACKED`) to its prescribed fix. Read it whenever a Solid diagnostic code appears in test output or the browser console.
- `node_modules/@solidjs/diagnostics/skills/agent-loops/SKILL.md` — how to capture reactive evidence (which scopes re-ran and why, wasted recomputes, cost tables) and assert budgets, in tests and against live pages.

## Reactive diagnostics — capture evidence instead of guessing

Use these whenever you are debugging reactivity (something doesn't update, updates too often, or is slow) or verifying a change didn't regress update granularity:

- **In tests:** `captureArtifact()` from `@solidjs/diagnostics` wraps a scenario and returns a serializable artifact of diagnostics + rerun attribution; matchers from `@solidjs/diagnostics/vitest` (`toHaveNoDiagnostics`, `toStayWithinRerunBudget`, `toHaveNoWaste`, …) assert on it. No browser needed.
- **Against the running dev server** (`diagnostics: true` in vite.config.ts; dev-only, no-op in builds). Requires an open page connected to the dev server (e.g. via a browser tool):
  - `GET /__solid/diagnostics` — status and connected client count
  - `POST /__solid/diagnostics` with JSON `{"method":"begin"}` then `{"method":"end"}` — capture a session into an artifact
  - `{"method":"whyDidRun","params":{"name":"<scope name>"}}` — recorded re-runs of one named scope in the open session
  - `{"method":"costs"}` — running cost tables for the open session

Name your signals/memos/effects (the `{ name: "..." }` option) — attribution reports scopes by name.

## Environments and release workflow

- The `main` and `dev` branches and their Netlify sites are intentionally separate. Client-facing `main` is on the client's Netlify account (`glorixtickets`); the developer controls `glorix-new`, including `https://dev--glorix-new.netlify.app/` for `dev`.
- The client-facing site uses Convex `dev/glorix-main`, `utmost-alpaca-49` (`https://utmost-alpaca-49.convex.cloud`). Convex labels it **Development**, but it serves the client's live site: treat writes, deployments, schema changes and data operations as production changes.
- Developer testing uses a separate Convex deployment, `dev/roboxgamer`, `deafening-jaguar-676` (`https://deafening-jaguar-676.convex.cloud`). Check the active URL and deployment identity before running Convex commands; `.env.local` is normally configured for this dev deployment. The ignored `.env.cloud-backup.local` holds the previous client environment; never print or commit its secrets.
- `pnpm exec convex dev` pushes functions and schema to the selected deployment and continues watching. Never run it against the client backend for ordinary dev work. For an explicitly authorized client rollout, verify the merged commit, select the exact target, use `pnpm exec convex dev --once`, then restore the dev selection. Do not seed, import, or publish content on the client deployment unless requested.
- `netlify.toml` uses `pnpm build`: this deploys the frontend, not Convex functions/schema. When backend changes are released, coordinate the separately authorized Convex deployment with the Netlify release. Do not assume a Git push or merge deploys the backend.
- Published site data is versioned in Convex. The frontend subscribes to the current publication and requests `/api/content?version=...`; Netlify caches the immutable snapshot by version. Admin edits are drafts until published. Video slide URLs point directly to external storage, not Netlify-hosted video files.
- For local full-stack development, `netlify dev` runs the Netlify routes/functions and Vite; the selected Convex deployment must be reachable. A local Convex database is a separate option, not the default cloud dev deployment. Never copy or seed data into a target without verifying the source and destination.

# Image assets

- Convert new raster images to AVIF before referencing or committing them to the site. AVIF is the default image format for this project.
- For a new image, convert only the explicitly intended input using ImageMagick, for example `magick "<input>" -auto-orient -quality 50 "<output>.avif"`. Quality 50 is a starting point, not a guaranteed quality or size target. Avoid overwriting existing assets unless replacement is intended; preserve the source until the result is verified.
- Check the command succeeds, inspect the resulting AVIF's dimensions and size with `magick identify`, and visually compare the result with the source, especially for transparency, orientation, text and color. Choose settings appropriate to the asset. Update only intended references in the relevant code or content, and verify the image in context when practical. Published Convex content may contain paths independently of repository seed data; a local reference edit does not update it.
- If AVIF is unsuitable or the original format must remain in use, ask the user before proceeding.
