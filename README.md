# DJPY

AI DJ Second Brain for digging tracks, keeping DJ decision notes, and preparing future set-building workflows.

## Local Setup

1. Install dependencies.

```bash
npm install
```

2. Create your local environment file.

```bash
cp .env.example .env
```

3. Start Postgres with Docker.

```bash
docker compose up -d
```

4. Run migrations and seed data.

```bash
npm run db:migrate
npm run db:seed
```

5. Start the app.

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Spotify

Create a Spotify Developer app, then set `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET` in `.env`. The app currently uses Spotify's Client Credentials Flow for public track metadata.

## Notes

- `.env` is intentionally ignored so API keys and secrets do not get committed.
- Prisma Client is generated into `src/generated/prisma` and is intentionally ignored.
- `npm run dev` and `npm run build` run `prisma generate` before starting Next.js.
