# web-app

Web front end for the Hurghada charities platform.

## Stack

- React single-page app built with Vite
- TanStack Router (routing) and TanStack Query (server state)
- shadcn/ui components
- Bilingual: Arabic (RTL) and English

The API lives in [backend-core](https://github.com/Hurghada-Charities/backend-core).

## Local development

Requires Node 22+ and pnpm 10.

```bash
pnpm install
pnpm dev          # http://localhost:5173, proxies /api to backend-core on :3000
pnpm build        # generates routes, type-checks, builds
pnpm lint
```

- Routes are files in `src/routes` (TanStack Router file-based routing).
- Translations live in `src/i18n/locales/{ar,en}.json`. Arabic is the default and switches the page to RTL.
- UI components come from shadcn/ui (`pnpm dlx shadcn@latest add <component>`), configured with RTL support.
