# web-app

Web front end for the Hurghada charities platform.

## Stack

- React single-page app built with Vite
- TanStack Router (routing) and TanStack Query (server state)
- shadcn/ui components
- Bilingual: Arabic (RTL) and English

The API lives in [backend-core](https://github.com/Abdelghani-Adel/charities-backend-core).

## Local development

Requires Node 22+ and pnpm 10.

```bash
pnpm install
pnpm dev          # http://localhost:5173, proxies /api to backend-core on :3000
pnpm build        # generates routes, type-checks, builds
pnpm lint
pnpm test
```

- Routes are files in `src/routes` (TanStack Router file-based routing).
- Pages inside the shell live under `src/routes/_app/admin` and `src/routes/_app/charity`. The `_app` route requires a signed-in user, and each area checks the role. A page that needs a permission calls `requireAny(context.user, '...')` in its `beforeLoad`; buttons use `<Can permission="...">`. These only decide what to show, the API enforces access.
- The sidebar is the list in `src/layout/nav.ts`. An item without its own route file shows a "being built" page.
- Lists and tabs follow the rules in [CLAUDE.md](CLAUDE.md): paged, with filters, page and tab in the URL (nuqs).
- Theme colours are CSS variables in `src/index.css`, taken from the prototype.
- `API_PROXY_TARGET` points the dev server at an API other than `http://localhost:3000`.
- Translations live in `src/i18n/locales/{ar,en}.json`. Arabic is the default and switches the page to RTL.
- UI components come from shadcn/ui (`pnpm dlx shadcn@latest add <component>`), configured with RTL support.

## Deployment

Pushing to `main` deploys to the Vercel project `charities-web-app`. `vercel.json` forwards `/api` to the API project, so the session cookie stays on one address, and sends every other path to the app.
