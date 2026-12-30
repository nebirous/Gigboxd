# Manual QA with seed data

This checklist verifies the main journeys. Concerts and venues come only from the project's own catalogue. It uses the sample artists and events in `seed.sql`.

## Setup

1. In a new Supabase project, run `schema.sql` once.
2. Run `seed.sql` once in the Supabase SQL editor.
3. Start the app with `npm run dev` and create a new email account.

The seed includes these event IDs:

| Event | URL |
| --- | --- |
| A Moon Shaped Pool Tour | `/event/e1111111-1111-1111-1111-111111111111` |
| Future Nostalgia Tour | `/event/e2222222-2222-2222-2222-222222222222` |
| The Big Steppers Tour | `/event/e3333333-3333-3333-3333-333333333333` |

## Checklist

### Authentication and navigation

- Visit `/`: unauthenticated users must be sent to `/login`.
- Submit invalid credentials: an inline error must appear on the login page.
- Create an account. If email confirmation is enabled, a confirmation message must appear instead of redirecting to a broken profile.
- After signing in, visit `/diary`: it must redirect to `/profile/<username>/gigs`.

### Language

- Switch between Spanish and English from the navigation. Every page must follow, and dates must stay as `dd/mm/yyyy`.

### Search and event pages

- Open `/discover` and search for `Radiohead` under **Past**. The seeded concert must appear even though its title does not name the band.
- Search in capitals and with or without accents (for example `RADIOHÉAD`). The results must be the same.
- Search for a random string. Confirm the no-results state suggests a next action.
- Open each seeded event URL above. Confirm that title, date, venue and **Add to my diary** are visible.
- Open the artist page from the event. Its past concerts must include the seeded one.

### Logging and diary

- On the Radiohead event page, choose **Add to my diary**, then **I went**, a rating with a half star and a short note; save. You must return to the concert page with your entry visible.
- Edit the entry, change the rating and save.
- Use **LOG** in the navigation to add a concert with a future date by hand. Only **I’m going** must be accepted, without a rating.
- Add another by hand with two artists and a past date. Each artist can be rated separately.
- Submit once with a required field empty; the inline validation message must be shown. Add a concert already in your diary; the duplicate message must appear.
- Open `/diary`: past concerts are ordered by concert date and grouped by year, and the future one appears under **Coming up**. Try the search, type, notes and year filters.
- Delete an entry from its concert page. It must ask first, and also leave your favourites.

### Photos and posters

- In an entry, add a photo (JPG or PNG), choose it as the poster, then pick a drawing, then go back to **Automatic**.
- With a second account, open the same concert: neither the photos nor the chosen poster may be visible.

### Profile, favourites and privacy

- On the profile, add the attended concert to a favourites slot, refresh the page, then remove it.
- In `/settings`, change picture, username, name, city and description. A username already taken must be rejected.
- With a second account, open the first profile: attended concerts are visible, plans and notes are not.
- Turn on **Private diary** and repeat: concerts and favourites must be hidden.
- With a new account that has no logs, verify the profile and diary show their empty states.

### Phone

- Repeat logging a concert on a real phone: on-screen keyboard, no zoom when typing on iPhone, and photos taken with the phone (HEIC included). This has not been checked yet.

## Cleanup

Run `unseed.sql` to delete sample artists, venues, and events. Delete the test user and its logs from Supabase Auth/database if the environment is shared.

## Known test boundary

The checklist intentionally does not require MusicBrainz. It validates the local database fallback. MusicBrainz search should be tested separately with network access.
