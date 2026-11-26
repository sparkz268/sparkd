# Sparkd

Zero-profile Instagram bio link: secretly list up to 3 handles, unlock a mutual spark + 72-hour First Date Pass only if both pick each other.

## Run locally

```bash
cd ~/sparkd
npm install
npm run dev -- --hostname 127.0.0.1
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000).

### Without Supabase (demo)

Bottom bar → **Play as @riya** → dashboard → list `@arjun` → First Date Pass unlocks (seed data).

### Day 2 — Instagram-only + Supabase DB

Identity = Instagram @handle + bio verify. **No email / password.**

1. Create a free Supabase project (DB only for us).
2. Copy `.env.example` → `.env.local` (URL + anon `eyJ…` key).
3. SQL Editor → run `supabase/schema.sql`.
4. **Authentication → Providers → Anonymous → Enable** (invisible session so RLS works).
5. Restart `npm run dev`.
6. Home → claim `@handle` → bio verify → secret list.

Other free DBs (Neon, Turso, PlanetScale) also work later — keep Supabase free for now.

## Key RPCs

| Function | Purpose |
|---|---|
| `claim_handle(text)` | Bind `auth.uid()` → unique Instagram handle |
| `verify_me()` | Mark bio verified |
| `upsert_secret_listing(...)` | Save slot + create mutual match if both listed |
| `my_stats()` | Real search / listed / note counters |
| `my_admirer_clues()` | Radar blurred clues without exposing handles |
| `unlock_radar()` | Extra slots + clue reveal |

## Bio verification

`POST /api/verify` with `{ "username": "riya", "mode": "demo" | "live" }`.

Live mode scrapes the public Instagram profile once for `sparkd.gg/{handle}`. Demo mode is fine until Instagram stops blocking datacenter IPs.

## Stack

Next.js App Router · Tailwind · Supabase Auth (SSR cookies) · Postgres RLS · demo fallback without keys
