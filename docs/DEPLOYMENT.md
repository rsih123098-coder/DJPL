# DJPY Deployment Guide

This app deploys as:

```text
Vercel Next.js app -> Prisma -> Supabase Postgres
```

The app does not currently use `supabase-js`, Supabase Auth, anon keys, or service role keys.

## 1. Supabase Project

Use this project:

```text
https://supabase.com/dashboard/project/bmorudwkkypaxoqbsfbn
Project ref: bmorudwkkypaxoqbsfbn
```

## 2. Environment Variables

Use these variables locally in `.env` and in Vercel Project Settings.

```bash
DATABASE_URL=""
DIRECT_URL=""
APP_USER_ID="00000000-0000-0000-0000-000000000001"
SPOTIFY_CLIENT_ID=""
SPOTIFY_CLIENT_SECRET=""
OPENAI_API_KEY=""
```

### DATABASE_URL

Used by the running app on Vercel. Use Supabase's transaction pooler connection string.

Where to find it:

1. Open `https://supabase.com/dashboard/project/bmorudwkkypaxoqbsfbn`.
2. Click `Connect`.
3. Choose `Prisma` or `Connection string`.
4. Copy the Supavisor transaction pooler URL.
5. It should use port `6543`.
6. Add `?pgbouncer=true` if it is not already present.

Shape:

```bash
DATABASE_URL="postgres://prisma.bmorudwkkypaxoqbsfbn:[PRISMA-PASSWORD]@[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true"
```

### DIRECT_URL

Used by Prisma migrations and seeding. Use Supabase's session pooler or direct connection string.

Where to find it:

1. Open `https://supabase.com/dashboard/project/bmorudwkkypaxoqbsfbn`.
2. Click `Connect`.
3. Choose `Prisma` or `Connection string`.
4. Copy the Supavisor session pooler URL.
5. It should use port `5432`.

Shape:

```bash
DIRECT_URL="postgres://prisma.bmorudwkkypaxoqbsfbn:[PRISMA-PASSWORD]@[REGION].pooler.supabase.com:5432/postgres"
```

### PRISMA-PASSWORD

Recommended: create a dedicated `prisma` database user in Supabase SQL Editor.

Where to do it:

1. Open `https://supabase.com/dashboard/project/bmorudwkkypaxoqbsfbn/sql/new`.
2. Run the SQL below with a strong password.
3. Use that password in both `DATABASE_URL` and `DIRECT_URL`.

```sql
create user "prisma" with password 'REPLACE_WITH_STRONG_PASSWORD' bypassrls createdb;
grant "prisma" to "postgres";

grant usage on schema public to prisma;
grant create on schema public to prisma;
grant all on all tables in schema public to prisma;
grant all on all routines in schema public to prisma;
grant all on all sequences in schema public to prisma;

alter default privileges for role postgres in schema public grant all on tables to prisma;
alter default privileges for role postgres in schema public grant all on routines to prisma;
alter default privileges for role postgres in schema public grant all on sequences to prisma;
```

If you do not create a dedicated `prisma` user, Supabase may show a `postgres` connection string instead. It can work, but the dedicated user is cleaner for production.

### APP_USER_ID

This app is currently single-user. Keep this value unless the code is changed for real authentication.

```bash
APP_USER_ID="00000000-0000-0000-0000-000000000001"
```

### SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET

Used to fetch Spotify track metadata.

Where to find them:

1. Open `https://developer.spotify.com/dashboard`.
2. Select the `DJPY` app.
3. `Client ID` is visible on the app page.
4. Click `View client secret` to reveal `Client secret`.
5. Put those values into `.env` locally and Vercel Environment Variables.

### OPENAI_API_KEY

Currently optional. Keep it empty until embeddings or AI features are enabled.

Where to find it:

1. Open `https://platform.openai.com/api-keys`.
2. Create an API key.
3. Put it in `OPENAI_API_KEY`.

## 3. Apply Database Schema To Supabase

After local `.env` contains Supabase `DATABASE_URL` and `DIRECT_URL`, run:

```bash
npm.cmd run db:deploy
npm.cmd run db:seed
```

This creates the DJPY tables and seed collections/tags in Supabase.

## 4. Deploy To Vercel

Recommended path:

1. Open `https://vercel.com/new`.
2. Import GitHub repository `rsih123098-coder/DJPL`.
3. Framework preset should be `Next.js`.
4. Add all environment variables from section 2.
5. Deploy.

After deployment, open `/digging`, save a test track, then check `/library` and `/collection`.

## 5. Important Security Notes

- Do not paste real database passwords or API secrets into chat.
- Do not commit `.env`.
- Do not add `NEXT_PUBLIC_` to secrets.
- This app uses Prisma directly, not Supabase Data API. If you keep it this way, you can turn off Data API exposure in Supabase settings later.
