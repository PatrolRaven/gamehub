# GameHub

[English](README.md) · [Русский](README.ru.md)

**Personal gaming library and progress tracker**

GameHub is a Russian-language full-stack portfolio application for discovering video games, organizing a personal collection and tracking playthrough progress across devices.

![Next.js](https://img.shields.io/badge/Next.js-000000?logo=nextdotjs&logoColor=white) ![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-0891B2?logo=tailwindcss&logoColor=white) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white) ![IndexedDB](https://img.shields.io/badge/IndexedDB-local_storage-555555) ![Netlify](https://img.shields.io/badge/Netlify-00C7B7?logo=netlify&logoColor=white)

**[Live demo on Netlify](https://main--gamehub-ai3x.netlify.app/)**

![GameHub home page](docs/screenshots/home.png)

## Features

- Game catalog with search by title or developer, genre and platform filters, sorting, game details and screenshots.
- Personal library with four playthrough statuses, ratings and playtime.
- Favorites, library statistics and recent activity.
- Email/password authentication and server-side sessions.
- Account library and favorites synchronized through Neon PostgreSQL.
- Separate guest collections with explicit import into an account.
- Offline library edits with a persistent operation queue and synchronization when connectivity returns.
- Responsive navigation and loading, empty and error states.

## Screenshots

| Catalog | Personal library |
| --- | --- |
| ![Catalog](docs/screenshots/catalog.png) | ![Library](docs/screenshots/library.png) |

### Statistics and activity

![Statistics with demonstration data](docs/screenshots/statistics.png)

Screenshots show the Russian-language interface and sample library data.

## Architecture

```mermaid
flowchart TD
    UI["Next.js / React UI"] <--> IDB["IndexedDB: library, history, outbox"]
    UI <--> LS["localStorage: guest favorites"]
    IDB <--> API["Next.js API"]
    UI <--> API
    API <--> DB["Neon PostgreSQL: users, sessions, library, favorites"]
```

The library uses an IndexedDB-backed local snapshot for React and a persistent outbox for account changes. Server-side operation receipts prevent duplicate application of retried requests. The API derives the account identity from the authenticated session.

## Local setup

With repository access, clone the project and install dependencies:

```bash
git clone https://github.com/PatrolRaven/gamehub.git
cd gamehub
npm ci
```

1. Copy `.env.example` to `.env.local` and set `DATABASE_URL` to your Neon connection string. Keep it server-only and never commit its value.
2. Apply the SQL migrations in `db/migrations/` in order: `001_auth.sql`, `002_library.sql`, `003_favorites.sql`. On an existing database, apply only pending migrations. Use the Neon SQL Editor; neither the application nor Netlify applies migrations automatically.
3. Run `npm run dev` and open <http://localhost:3000>.

For Netlify deployment, configure `DATABASE_URL` in the site's environment settings.

## Quality checks

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

The final application release passed TypeScript, ESLint, 25 automated tests and the production build. Library synchronization was manually confirmed across browser sessions. Authenticated favorites synchronization, mobile layout and cold offline restart were not fully end-to-end tested.

## Data storage and known limitations

- Guest library and history are stored in IndexedDB. Legacy library keys in localStorage remain after a one-time import. Guest favorites use localStorage.
- Account library and favorites are stored in Neon. Guest items are copied only on explicit request; existing account entries win on duplicates, and guest data remains in the browser.
- Library edits are saved offline and sent when connectivity returns. Retried requests are idempotent. History stays local. Concurrent edits to the same field use the last value accepted by the server.
- Account favorites can be read from cache, but changes require connectivity and server confirmation.
- In production, a service worker caches the public shells of `/library` and `/favorites` after successful online visits. Navigate directly to those addresses offline. First use requires connectivity. Clearing browser data removes local caches and pending changes.
- Offline logout immediately hides account data and blocks the session for that browser; server token revocation requires repeating logout online. Explicit login creates a new session.
- Authentication uses email/password, scrypt hashing and HttpOnly cookies. Email verification, password reset, OAuth and login rate limiting are not implemented.

GameHub is a portfolio demo with a sample game catalog, not a commercial gaming service.
