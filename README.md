<div align="center">

<img src="artifacts/mouchak-open-scout/public/images/scout-emblem.png" alt="Mouchak Open Scout Group emblem" width="140" />

# MouchakOpenScoutGroup

**Be Prepared · সদা প্রস্তুত**

Leadership, service, friendship and adventure since **5 March 1999**.

[![Live website](https://img.shields.io/badge/Visit-Live%20Website-052e16?style=flat-square)](https://mouchakopenscoutgroup.replit.app/)
[![Node.js 24](https://img.shields.io/badge/Node.js-24-43853d?style=flat-square)](https://nodejs.org/)
[![TypeScript 5.9](https://img.shields.io/badge/TypeScript-5.9-3178c6?style=flat-square)](https://www.typescriptlang.org/)
[![License MIT](https://img.shields.io/badge/License-MIT-052e16?style=flat-square)](#license--credits)

[Visit the website](https://mouchakopenscoutgroup.replit.app/) · [Explore features](#features) · [Get started](#getting-started) · [GitHub repository](https://github.com/Rakib8765/MouchakOpenScoutGroup)

</div>

---

## About the project

The website for **Mouchak Open Scout Group**, Mouchak, Kaliakair, Gazipur, Bangladesh — established on **5 March 1999** at **Mouchak National Scout Training Centre**.

It brings the group's people, scouting sections, activities, achievements and notices together, with ways to join the group and get in touch.

**Live site:** https://mouchakopenscoutgroup.replit.app/

## Features

| Area | What's included |
| --- | --- |
| **Home & About** | An introduction to the group, its history, mission and values. |
| **Leadership** | Profiles for **40 leaders**. |
| **Scout Sections** | **Cub Scout, Scout and Rover Scout** sections. |
| **Activities & Gallery** | Group activities, photos and scouting stories. |
| **Awards & Notice Board** | Achievements, announcements and upcoming notices. |
| **Join & Contact** | Join and contact forms, saved submissions and Gmail notifications. |
| **Admin panel** | **Code-only entry**, content management, image uploads, list ordering and a Join/Contact inbox. |
| **Languages** | Bilingual **English / বাংলা**, with an EN/BN toggle. |
| **Appearance** | Light and dark modes with saved preferences. |

## Emblem & visual identity

The emblem above is the **existing group emblem**, not a replacement or a newly generated logo.

- **Repository image:** [`artifacts/mouchak-open-scout/public/images/scout-emblem.png`](artifacts/mouchak-open-scout/public/images/scout-emblem.png)
- **Live image:** [scout-emblem.png](https://mouchakopenscoutgroup.replit.app/images/scout-emblem.png)
- **Live favicon:** [favicon.ico](https://mouchakopenscoutgroup.replit.app/favicon.ico)

## Tech stack

| Layer | Technology |
| --- | --- |
| **Workspace & runtime** | **pnpm workspaces**, **Node.js 24**, **TypeScript 5.9** |
| **Frontend** | **React** and **Vite** |
| **API** | **Express 5**, bundled as **ESM with esbuild** |
| **Database** | **PostgreSQL** with **Drizzle ORM** |
| **Validation** | **Zod (`zod/v4`)** and **drizzle-zod** |
| **API generation** | **Orval**, generated from the **OpenAPI specification** |
| **Admin authentication** | Server-verified Admin access code with short-lived code sessions |
| **Media storage** | **App Storage** with presigned uploads and persistent object references |
| **Notifications** | **Gmail** through the **Replit connectors SDK** |

## Getting started

### 1. Prerequisites

- **Node.js 24** and **pnpm**.
- A **PostgreSQL** database.
- The required **`DATABASE_URL`** environment variable.
- Configured App Storage and Gmail connection for uploads and notification delivery.

Keep credentials in your environment, never in this README or Git history.

### 2. Install dependencies

From the repository root:

```sh
pnpm install
```

**Use pnpm only.** The root installation script rejects other package managers.

### 3. Set up the development database

Configure `DATABASE_URL` for your **development database**, then run:

```sh
pnpm --filter @workspace/db run push
```

> **Development only:** this command changes the target database schema. Do not point it at the production database.

### 4. Start the API and website

Run the services in separate terminals, or use their existing managed Replit workflows.

**API server**

```sh
pnpm --filter @workspace/api-server run dev
```

**Website**

```sh
pnpm --filter @workspace/mouchak-open-scout run dev
```

> **Replit:** the managed workflows supply the assigned ports, frontend base path and `/api` routing.
>
> **Standalone local setup:** set `PORT` separately for each service, using different available ports. The frontend also requires `BASE_PATH` (`/` when served at the root). Route `/api` to the API server and website requests to Vite through the same origin. Starting the two commands alone does not provide Replit's path routing.

### 5. Run checks and builds

**Type-check the workspace**

```sh
pnpm run typecheck
```

**Type-check and build all packages**

```sh
pnpm run build
```

Standalone frontend builds also require the `PORT` and `BASE_PATH` environment settings described above.

### 6. Regenerate API clients and validation

After changing the OpenAPI specification:

```sh
pnpm --filter @workspace/api-spec run codegen
```

## Repository guide

```text
artifacts/
  mouchak-open-scout/   Public website, bilingual UI and Admin panel
  api-server/          Express API, content, forms, email and storage
lib/
  api-spec/            OpenAPI specification and Orval configuration
  db/                  PostgreSQL schema and Drizzle configuration
replit.md              Project instructions and operating notes
```

## Admin & data handling

- Admin uses a **server-verified access code**, not an email/password or Gmail sign-in.
- Successful access creates a **short-lived code session**.
- Join and Contact submissions are **saved before notification emails are sent**.
- Uploaded images use persistent App Storage references rather than temporary browser URLs.
- Never commit access codes, passwords, API keys, connection strings or session credentials.

## License & credits

**MIT**, as declared in the root [`package.json`](package.json).

**Prepared by Asrafuzzaman, Mouchak Open Scout Group**.

---

<div align="center">

**Mouchak Open Scout Group**<br />
Mouchak, Kaliakair, Gazipur, Bangladesh<br />
**Be Prepared · সদা প্রস্তুত**

</div>
