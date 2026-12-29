# Gigboxd

A personal Next.js and TypeScript app for keeping a concert diary. Find an artist or event, log a show and revisit it in your diary.

## Explore the code

- [Discovery](src/app/discover/) and [artist pages](src/app/artist/)
- [Show logging](src/app/log/) and [diary](src/app/diary/)
- [Authentication](AUTHENTICATION.md) and [database schema](schema.sql)

## Local setup

Install dependencies with `npm ci`. Configure a dedicated Supabase project as described below, then run `npm run dev` and open [localhost:3000](http://localhost:3000).

## Environment

`.env.local` needs `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
Saving artists from MusicBrainz (no API key; free for non-commercial use only) and
caching Ticketmaster and Setlist.fm results also needs `SUPABASE_SECRET_KEY`
(server only, never prefix it with `NEXT_PUBLIC_`).

## Database

New project: run `schema.sql`. Existing project: run the files in `migrations/` you have not applied yet.

## Checks

Run `npm run lint`, `npm test` and `npm run build`. For end-to-end checks, see [manual testing](MANUAL_TESTING.md).

## AI-assisted development

> [!IMPORTANT]
> **AI Documentation**: For AI coding tools, please refer to [AI_CONTEXT.md](./AI_CONTEXT.md) for a comprehensive overview of the tech stack, architecture, and coding patterns.
