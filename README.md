# Moti's Books

Moti's personal reading tracker that looks like a real bookcase. It is made for iPhone first: open it in Safari, tap Share, then **Add to Home Screen**, and it runs full screen with its own icon.

- **Search the world's books** through Open Library (Google Books as a fallback), or add one by hand.
- **Four shelves**: To read, Currently reading, Read, and Did not finish, with start and finish dates.
- **A bookcase view**: books stand as spines sized by page count; "Read" gets a shelf per year.
- **Ratings with half stars**, plus notes.
- **Statistics**: books and pages per year and month, days per book, ratings, most-read authors.
- **Password login**, so only you can change your shelf.

Built with React 19, TypeScript, Vite, Tailwind CSS, TanStack Query, Recharts, Express 5 and PostgreSQL.

## Run it locally

1. Install Node.js 20 or newer, and have a PostgreSQL database.
2. Run `cp .env.example .env`, then fill in `DATABASE_URL` and `APP_PASSWORD`.
3. Run `npm install`.
4. Run `npm run dev` and open http://localhost:5173.

To fill a **local** database with sample books, run `npm run seed:demo`.

## Deploy on Render

| Setting | Value |
|---|---|
| Build command | `npm install` (on Render, `npm install` also builds the app) |
| Start command | `npm start` |
| Environment | `DATABASE_URL`, `APP_PASSWORD`, `NODE_ENV=production`, `NODE_VERSION=22`; `GOOGLE_BOOKS_API_KEY` (needed for reliable search, especially in Hebrew); optionally `SESSION_SECRET` and `BOOKS_COUNTRY` (default `IL`) |

For a database that stays free, use a free [Neon](https://neon.tech) Postgres and put its connection string in `DATABASE_URL`.

To keep the free Render service from sleeping, point a free uptime monitor (for example UptimeRobot) at `/api/health` every 5 minutes. It doesn't touch the database.

The tables are created automatically when the server starts. Books from version 1 (the old `books` table) are copied onto the "Read" shelf once. The old table is not changed.
