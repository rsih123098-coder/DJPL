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

## Supabase And Vercel

For production, use Supabase Postgres as the database and Vercel as the Next.js host.

Detailed deployment steps are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

Set these environment variables in Vercel:

```bash
DATABASE_URL="postgres://prisma.[PROJECT-REF]:[PRISMA-PASSWORD]@[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgres://prisma.[PROJECT-REF]:[PRISMA-PASSWORD]@[REGION].pooler.supabase.com:5432/postgres"
OPENAI_API_KEY=""
SPOTIFY_CLIENT_ID=""
SPOTIFY_CLIENT_SECRET=""
APP_USER_ID="00000000-0000-0000-0000-000000000001"
```

`DATABASE_URL` is used by the app at runtime. `DIRECT_URL` is used by Prisma migrations. Before the first Vercel deploy, run migrations against Supabase:

```bash
npm run db:deploy
npm run db:seed
```

The app uses Prisma directly, not the Supabase Data API. If this remains true, you can turn off the Data API in Supabase API settings for a smaller public surface.

## Notes

- `.env` is intentionally ignored so API keys and secrets do not get committed.
- Prisma Client is generated into `src/generated/prisma` and is intentionally ignored.
- `npm run dev` and `npm run build` run `prisma generate` before starting Next.js.
