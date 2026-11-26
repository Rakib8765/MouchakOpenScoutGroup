# MouchakOpenScout

An independent bilingual copy of the current Mouchak Open Scout Group website, with secure content management, a Join/Contact inbox, Gmail notifications, and persistent images.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — API server (use its managed workflow for the assigned port)
- `pnpm --filter @workspace/mouchak-open-scout run dev` — website (use its managed workflow to supply routing and port configuration)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- The old provider-authenticated verification scripts are historical and must not be run against the code-only Admin flow.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: Vite frontend and esbuild ESM API
- Authentication: server-verified Admin access code and short-lived code sessions
- Media: App Storage, direct presigned uploads, persisted object paths in PostgreSQL
- Email: connected Gmail account through the connectors SDK

## Where things live

- `artifacts/mouchak-open-scout/src/` — public website, bilingual dictionary, theme, and Admin UI.
- `artifacts/api-server/src/routes/` — public content, submissions, administration and storage endpoints.
- `lib/api-spec/openapi.yaml` — API source of truth; regenerate after changes.
- `lib/db/src/schema/` — content/settings, allowlist, inbox and upload metadata.
- `artifacts/api-server/src/data/site-seed.json` — original complete public content snapshot.

## Architecture decisions

- Preserve the **current live source content**, including its names, roles, punctuation and bilingual text, rather than the older outline in the original request. The user explicitly resolved that discrepancy in favor of the live source.
- Admin must use the existing code-only gate: one Access code field and Enter button, with Change Admin Code available inside Admin. Do not reintroduce email, password-account or Gmail sign-in.
- The three `sections` card records are separate from `cub`, `scout` and `rover` member/story records. Their first image controls home/list cards and the respective detail-page cover.
- Store submissions before emailing. An uncertain Gmail transport result must not trigger a blind retry, because it may have delivered already.
- Source photos are imported into this project's own storage with stable object keys. Subsequent databases can reuse the same objects.

## Product

Public pages include Home, About, all 40 leaders and details, Scout Sections and section/member details, Activities, Gallery, Awards, Notices, Learning, Contact and Join. EN/BN and light/dark preferences persist. Admin provides bilingual CRUD, drafts, ordering, image/media management, site settings, inbox search, read/archive states and email status.

## User preferences

- Build in this project, as explicitly confirmed by the user.
- Do not alter the original Mouchak Scout Portal or its live website.
- Do not publish the site or request/add a payment method.

## Gotchas

- Keep the storage blueprint's sidecar credentials unchanged. Its template is compatible with `@google-cloud/storage` 7.x and `google-auth-library` 9.x; the 9.x/11.x storage/auth combination attempted to discover a GCP project and failed in this environment.
- Never save `blob:` URLs, base64 content or signed upload URLs as image references. Complete and validate the upload, then persist its stable serving URL.
- Preserve all published/draft content and unedited bilingual/media fields when editing.
- Verify the unauthenticated Admin gate without entering an access code or logging in when instructed by the user; do not use the historical provider-authenticated scripts.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
