# T1

A Glorix UI experiment with Solid 2 and Convex.

```sh
pnpm install
pnpm dev --port 3100 --strictPort
```

Frontend: http://127.0.0.1:3100

For a fresh local database, start Convex with `pnpm exec convex dev` and select the local deployment. In another terminal, run `pnpm exec convex run seed:run '{}'` and `pnpm exec convex run publishing:publish '{}'` once to populate the site.

After editing content in Convex, run `publishing:publish` with `{}` in the dashboard.

Manage all site content at `/admin`. The local password is `ADMIN_PASSWORD` in `.env.local`.

For Netlify, set `VITE_CONVEX_URL` for both builds and functions. Deployment settings are in `netlify.toml`.

Admin functions also need `ADMIN_PASSWORD` and `ADMIN_API_SECRET`. Set the same `ADMIN_API_SECRET` in Convex.

## Production cutover

1. Prepare a production Convex deployment with the schema and functions from this branch. Set `ADMIN_API_SECRET` there. Run `seed:run` and then `publishing:publish` for a fresh database. If the target already contains content, review the existing records before running an import.
2. In the intended Netlify project, set the Production context's `VITE_CONVEX_URL` for Builds and Functions. Set `ADMIN_PASSWORD` and `ADMIN_API_SECRET` for Functions. An existing Functions value for `CONVEX_URL` takes precedence, so it must reference the same backend if present.
3. Verify a Deploy Preview against a separate Convex deployment before merging. Check the homepage, event links with `.html` and query parameters, booking cards, and admin sign-in. The repository config sets the Node version, build command, and publish directory.

The Netlify build publishes the frontend. Deploy and initialize Convex separately with this setup.

## Schedule a poster reveal

1. In **Admin → Events**, set the event's booking opening time in IST. Add its details posters and, if needed, a separate featured Upcoming Events image under **Media**.
2. In **Home carousel**, link the event to a slide. Use **Use linked event posters** to fill the image fields from the event, or enter separate desktop and mobile assets. Enable **Show poster reveal countdown before booking opens**.
3. Save the drafts and publish. The homepage countdown uses the event's booking opening time. The poster and Upcoming Events listing become visible at that time. On localhost and the dev preview host, the carousel editor links to the published after-reveal preview.

To align an already seeded dev database with the Kirdaar release on `main`, run `pnpm exec convex run seed:alignMainRelease '{}'`, then review and publish the resulting drafts in the admin panel. This replaces the retired Dandiya homepage slides with the Kirdaar reveal and keeps the historical event records. A fresh database gets the same content through `seed:run`.

Run `pnpm typecheck`, `pnpm build`, and `pnpm lint` from the project root.
