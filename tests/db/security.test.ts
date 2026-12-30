import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { uuid_ossp } from "@electric-sql/pglite/contrib/uuid_ossp";
import { beforeAll, describe, expect, it } from "vitest";
import { containsFolded, fold } from "../../src/lib/fold";

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");

const ALICE = "aaaaaaaa-0000-0000-0000-000000000000";
const BOB = "bbbbbbbb-0000-0000-0000-000000000000";

async function createDb(...files: string[]) {
  const db = new PGlite({ extensions: { uuid_ossp } });
  await db.exec(read("tests/db/supabase-stub.sql"));
  for (const file of files) await db.exec(read(file));
  return db;
}

/** Runs `work` with the privileges Supabase would give this user (null = signed out). */
async function as<T>(db: PGlite, user: string | null, work: () => Promise<T>): Promise<T> {
  await db.exec(`SET request.jwt.claim.sub = '${user ?? ""}'; SET ROLE ${user ? "authenticated" : "anon"};`);
  try {
    return await work();
  } finally {
    await db.exec("RESET ROLE; RESET request.jwt.claim.sub;");
  }
}

const logGig = (db: PGlite, overrides: Record<string, unknown> = {}, withRatings = false) => {
  const gig = {
    title: "Tour", date: "2024-05-01", image: "http://img/poster.jpg",
    venue: "Sala", city: "Granada", country: "Spain",
    status: "Attended", rating: 4, review: "good",
    bands: [{ name: "The Band", isHeadliner: true }],
    ...overrides,
  };
  return db.query<{ log_gig: string }>(
    `SELECT public.${withRatings ? "log_gig_with_ratings" : "log_gig"}($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb) AS log_gig`,
    [gig.title, gig.date, gig.image, gig.venue, gig.city, gig.country, gig.status, gig.rating, gig.review, JSON.stringify(gig.bands)],
  );
};

const count = async (db: PGlite, table: string) =>
  (await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM public.${table}`)).rows[0].n;

const MIGRATION = "migrations/20261226_data_security.sql";
const MUSICBRAINZ = "migrations/20261226_musicbrainz.sql";
const HALF_STARS = "migrations/20261230_half_star_ratings.sql";
const VENUES = "migrations/20261230_venues_and_festivals.sql";

const ARTIST_RATINGS = "migrations/20261230002918_log_artist_ratings.sql";

const PHOTOS = "migrations/20261230120000_log_photos_and_posters.sql";

const PRIVATE_PLANS = "migrations/20261230200000_private_plans.sql";

const SEARCH = "migrations/20261230210000_search_and_hardening.sql";

const PRIVATE_NOTES = "migrations/20261230220000_private_notes.sql";

// Both ways of arriving at the schema must behave the same.
describe.each([
  ["fresh install", ["schema.sql"]],
  ["upgraded project", ["tests/fixtures/schema-baseline.sql", MIGRATION, MUSICBRAINZ, HALF_STARS, VENUES, ARTIST_RATINGS, PHOTOS, PRIVATE_PLANS, SEARCH, PRIVATE_NOTES]],
])("database rules (%s)", (_label, files) => {
  let db: PGlite;

  beforeAll(async () => {
    db = await createDb(...files);
    await db.exec(`INSERT INTO auth.users (id) VALUES ('${ALICE}'), ('${BOB}');`);
  });

  it("does not let users write the catalogue directly", async () => {
    for (const sql of [
      "INSERT INTO public.venues (name, city, country) VALUES ('x','y','z')",
      "INSERT INTO public.events (title, date) VALUES ('x', '2024-01-01')",
      "INSERT INTO public.artists (name) VALUES ('x')",
    ]) {
      await expect(as(db, ALICE, () => db.query(sql))).rejects.toThrow("row-level security");
    }
  });

  it("logs a gig in one call, without using the poster as the artist picture", async () => {
    await as(db, ALICE, () => logGig(db));

    for (const table of ["venues", "events", "artists", "event_artists", "logs"]) {
      expect(await count(db, table), table).toBe(1);
    }
    const artist = await db.query("SELECT image_url FROM public.artists");
    expect(artist.rows[0]).toEqual({ image_url: null });
  });

  it("reuses venue, event and artist regardless of case and spaces", async () => {
    await as(db, BOB, () => logGig(db, { title: " tour ", venue: "SALA", city: "granada ", bands: [{ name: "the band" }] }));

    expect(await count(db, "venues")).toBe(1);
    expect(await count(db, "events")).toBe(1);
    expect(await count(db, "artists")).toBe(1);
    expect(await count(db, "logs")).toBe(2);
  });

  it("leaves nothing behind when the log is rejected", async () => {
    await expect(as(db, ALICE, () => logGig(db, { bands: [{ name: "Another" }] }))).rejects.toThrow("logs_user_id_event_id_key");
    await expect(as(db, ALICE, () => logGig(db, { venue: "New", rating: 9 }))).rejects.toThrow();

    expect(await count(db, "artists")).toBe(1);
    expect(await count(db, "venues")).toBe(1);
  });

  it("creates venues as unverified, and nobody can verify their own", async () => {
    await as(db, BOB, () => logGig(db, { venue: "Brand new" }));
    await as(db, BOB, () => db.query("UPDATE public.venues SET verified = true")).catch(() => {});

    const { rows } = await db.query<{ verified: boolean }>("SELECT verified FROM public.venues WHERE name = 'Brand new'");
    expect(rows).toEqual([{ verified: false }]);
  });

  it("accepts half a star", async () => {
    await expect(as(db, BOB, () => logGig(db, { venue: "Half", rating: 0.5 }))).resolves.toBeDefined();
  });

  it("requires a signed-in user", async () => {
    await expect(as(db, null, () => logGig(db, { title: "Anon" }))).rejects.toThrow("permission denied");
  });

  it("rejects a rating on a show you have not attended yet", async () => {
    await expect(
      db.query(`UPDATE public.logs SET status = 'Going' WHERE user_id = '${ALICE}'`),
    ).rejects.toThrow("logs_going_without_rating");
  });

  it("tracks when a log was edited", async () => {
    await db.query(`UPDATE public.logs SET rating = 3 WHERE user_id = '${ALICE}'`);

    const { rows } = await db.query(`SELECT updated_at > created_at AS touched FROM public.logs WHERE user_id = '${ALICE}'`);
    expect(rows[0]).toEqual({ touched: true });
  });

  it("lets people edit only their own profile and picture, with a free and valid username", async () => {
    const rename = (who: string, target: string, name: string) =>
      as(db, who, () => db.query(`UPDATE public.profiles SET username = '${name}' WHERE id = '${target}' RETURNING id`));

    expect((await rename(ALICE, ALICE, "alice")).rows).toHaveLength(1);
    expect((await rename(BOB, ALICE, "hacked")).rows).toHaveLength(0);
    await expect(rename(BOB, BOB, "alice")).rejects.toMatchObject({ code: "23505" });
    await expect(rename(BOB, BOB, "No Valid")).rejects.toMatchObject({ code: "23514" });

    const upload = (who: string) =>
      as(db, who, () => db.query(`INSERT INTO storage.objects (bucket_id, name) VALUES ('avatars', '${ALICE}/x.jpg')`));
    await upload(ALICE);
    await expect(upload(BOB)).rejects.toThrow("row-level security");
    await db.exec("DELETE FROM storage.objects");
  });

  it("hides the diary and best gigs of a private profile from everyone else", async () => {
    await db.exec(`
      INSERT INTO public.best_gigs (user_id, event_id, position) SELECT '${ALICE}', id, 0 FROM public.events LIMIT 1;
      UPDATE public.profiles SET is_public = false WHERE id = '${ALICE}';
    `);
    const visible = async (viewer: string | null, table: string) =>
      (await as(db, viewer, () => db.query(`SELECT 1 FROM public.${table} WHERE user_id = '${ALICE}'`))).rows.length;

    for (const table of ["logs", "best_gigs"]) {
      expect(await visible(ALICE, table), `owner ${table}`).toBe(1);
      expect(await visible(BOB, table), `other user ${table}`).toBe(0);
      expect(await visible(null, table), `signed out ${table}`).toBe(0);
    }
  });

  it("shows the plans of a public profile only to their owner", async () => {
    const event = (await as(db, BOB, () => logGig(db, { title: "Soon", date: "2099-01-01", status: "Going", rating: null }))).rows[0].log_gig;
    const visible = async (viewer: string | null) =>
      (await as(db, viewer, () => db.query("SELECT 1 FROM public.logs WHERE event_id = $1", [event]))).rows.length;

    expect([await visible(BOB), await visible(ALICE), await visible(null)]).toEqual([1, 0, 0]);

    // Once the night has been lived, it is part of the public diary, and can still be edited.
    const updated = await as(db, BOB, () => db.query("UPDATE public.logs SET status = 'Attended' WHERE event_id = $1 RETURNING id", [event]));
    expect(updated.rows).toHaveLength(1);
    expect([await visible(ALICE), await visible(null)]).toEqual([1, 1]);
    await db.query("DELETE FROM public.events WHERE id = $1", [event]);
  });

  it("keeps personal ratings independent, private and tied to this entry", async () => {
    const bands = [{ name: "First", rating: 0.5 }, { name: "Second", rating: 5 }, { name: "Third" }];
    const event = (await as(db, BOB, () => logGig(db, { title: "Trio", bands, rating: null }, true))).rows[0].log_gig;
    const scores = () => db.query<{ artist_id: string; rating: number }>(
      "SELECT artist_id, rating::float FROM public.log_artist_ratings WHERE event_id = $1 ORDER BY rating", [event],
    ).then((r) => r.rows);
    const saved = await as(db, BOB, scores);
    expect(saved.map((row) => row.rating)).toEqual([0.5, 5]);
    expect(await as(db, ALICE, scores)).toEqual([]);
    await expect(as(db, null, scores)).rejects.toThrow("permission denied");
    await as(db, ALICE, () => db.query("DELETE FROM public.log_artist_ratings"));
    await expect(as(db, ALICE, () => db.query(
      "INSERT INTO public.log_artist_ratings VALUES ($1,$2,$3,4)", [BOB, event, saved[0].artist_id],
    ))).rejects.toThrow("row-level security");
    expect(await scores()).toEqual(saved);
    const log = async () => (await db.query<{ rating: number | null; created_at: Date }>(
      "SELECT rating::float, created_at FROM public.logs WHERE event_id = $1 AND user_id = $2", [event, BOB],
    )).rows[0];
    const original = await log();
    expect(original.rating).toBeNull();

    const save = (ratings: Record<string, number> | null, status = "Attended") => as(db, BOB, () => db.query(
      "SELECT public.save_log_entry($1,$2,$3,NULL,$4::jsonb)",
      [event, status, status === "Going" ? null : 3, ratings && JSON.stringify(ratings)],
    ));
    const artist = saved[0].artist_id;
    for (const invalid of [0, 3.01, 4.25, 5.5]) await expect(save({ [artist]: invalid })).rejects.toThrow();
    await expect(save({ [ALICE]: 4 })).rejects.toThrow("foreign key");
    await expect(save({ [artist]: 4 }, "Going")).rejects.toThrow("row-level security");
    expect(await scores()).toEqual(saved);
    expect(await log()).toEqual(original);

    await save({ [artist]: 2.5 });
    await save(null);
    expect(await scores()).toEqual([{ artist_id: artist, rating: 2.5 }]);
    expect(await log()).toEqual({ ...original, rating: 3 });
    await save({});
    expect(await scores()).toEqual([]);
    await save({ [artist]: 4 });
    await as(db, BOB, () => db.query("UPDATE public.logs SET status = 'Going', rating = NULL WHERE event_id = $1", [event]));
    expect(await scores()).toEqual([]);
    await save({ [artist]: 4 });
    await as(db, BOB, () => db.query("DELETE FROM public.logs WHERE event_id = $1", [event]));
    expect(await scores()).toEqual([]);
  });

  it("rolls back manual entries for solo, future or invalid artist ratings", async () => {
    const total = await count(db, "events");
    const bands = [{ name: "Opener", rating: 4 }, { name: "Headliner" }];
    for (const details of [
      { bands: bands.slice(0, 1) }, { bands, date: "2099-01-01" }, { bands, status: "Going" },
      { bands: [...bands, { name: "Third", rating: 1.01 }] },
    ]) {
      await expect(as(db, ALICE, () => logGig(db, { title: "Invalid", rating: null, ...details }, true))).rejects.toThrow();
    }
    expect(await count(db, "events")).toBe(total);
  });

  it("keeps photos and chosen posters private, inside one's own entry and under the limit", async () => {
    const event = (await as(db, BOB, () => logGig(db, { title: "Photos" }))).rows[0].log_gig;
    const other = (await as(db, BOB, () => logGig(db, { title: "Other" }))).rows[0].log_gig;
    const addPhoto = async (user: string, owner = user, night = event) => (await as(db, user, () => db.query<{ id: string }>(
      "INSERT INTO public.log_photos (user_id, event_id) VALUES ($1,$2) RETURNING id", [owner, night],
    ))).rows[0].id;
    const upload = (user: string, path: string, bucket = "log-photos") => as(db, user, () => db.query(
      "INSERT INTO storage.objects (bucket_id, name) VALUES ($1,$2)", [bucket, path],
    ));
    const setPoster = (user: string, scene: string | null, photo: string | null, owner = user) => as(db, user, () => db.query(
      `INSERT INTO public.log_posters (user_id, event_id, scene, photo_id) VALUES ($1,$2,$3,$4)
       ON CONFLICT (user_id, event_id) DO UPDATE SET scene = excluded.scene, photo_id = excluded.photo_id`, [owner, event, scene, photo],
    ));
    const posters = () => db.query<{ scene: string | null; photo_id: string | null }>(
      "SELECT scene, photo_id FROM public.log_posters WHERE event_id = $1", [event]).then((r) => r.rows);

    const photo = await addPhoto(BOB);
    await upload(BOB, `${BOB}/${event}/${photo}.jpg`);
    await setPoster(BOB, null, photo);

    // Bob's profile is public, and still nobody else gets any of it.
    for (const table of ["public.log_photos", "public.log_posters", "storage.objects"]) {
      expect((await as(db, ALICE, () => db.query(`SELECT * FROM ${table}`))).rows, table).toEqual([]);
      await as(db, ALICE, () => db.query(`DELETE FROM ${table}`));
    }
    await expect(as(db, null, () => db.query("SELECT * FROM public.log_photos"))).rejects.toThrow("permission denied");
    await expect(as(db, null, () => db.query("SELECT * FROM public.log_posters"))).rejects.toThrow("permission denied");
    expect((await as(db, null, () => db.query("SELECT * FROM storage.objects"))).rows).toEqual([]);
    expect(await posters()).toEqual([{ scene: null, photo_id: photo }]);

    await expect(addPhoto(ALICE, BOB)).rejects.toThrow("row-level security");
    await expect(addPhoto(ALICE)).rejects.toThrow("foreign key");
    await expect(setPoster(ALICE, "sea", null, BOB)).rejects.toThrow("row-level security");
    // Files need a reserved place of their own.
    await expect(upload(BOB, `${BOB}/${event}/${ALICE}.jpg`)).rejects.toThrow("row-level security");
    await expect(upload(ALICE, `${BOB}/${event}/${photo}.jpg`)).rejects.toThrow("row-level security");

    // One choice at a time, from this very night.
    await expect(setPoster(BOB, "sea", photo)).rejects.toThrow("one_choice");
    await expect(setPoster(BOB, null, null)).rejects.toThrow("one_choice");
    await expect(setPoster(BOB, "<b>", null)).rejects.toThrow("check constraint");
    await expect(setPoster(BOB, null, await addPhoto(BOB, BOB, other))).rejects.toThrow("foreign key");

    await as(db, BOB, () => db.query("DELETE FROM public.log_photos WHERE id = $1", [photo]));
    expect(await posters()).toEqual([]);

    for (let i = 0; i < 12; i++) await addPhoto(BOB);
    await expect(addPhoto(BOB)).rejects.toThrow("photo_limit");

    await setPoster(BOB, "raven", null);
    await as(db, BOB, () => db.query("DELETE FROM public.logs WHERE event_id = $1", [event]));
    expect(await posters()).toEqual([]);
    expect((await db.query("SELECT 1 FROM public.log_photos WHERE event_id = $1", [event])).rows).toEqual([]);
  });

  it("keeps notes private even in a public profile, and lets their owner change or clear them", async () => {
    const event = (await as(db, BOB, () => logGig(db, { title: "Notes", review: "Secret" }))).rows[0].log_gig;
    const notes = () => db.query<{ body: string }>("SELECT body FROM public.log_notes WHERE event_id = $1", [event]).then((r) => r.rows);
    const save = (text: string | null) => as(db, BOB, () => db.query("SELECT public.save_log_entry($1,'Attended',4,$2)", [event, text]));

    expect(await as(db, BOB, notes)).toEqual([{ body: "Secret" }]);
    expect((await as(db, ALICE, () => db.query("SELECT 1 FROM public.logs WHERE event_id = $1", [event]))).rows).toHaveLength(1);
    expect(await as(db, ALICE, notes)).toEqual([]);
    await expect(as(db, null, notes)).rejects.toThrow("permission denied");
    await as(db, ALICE, () => db.query("UPDATE public.log_notes SET body = 'x'"));
    await as(db, ALICE, () => db.query("DELETE FROM public.log_notes"));
    await expect(as(db, ALICE, () => db.query("INSERT INTO public.log_notes VALUES ($1,$2,'x')", [BOB, event])))
      .rejects.toThrow("row-level security");
    expect(await notes()).toEqual([{ body: "Secret" }]);

    await save("Edited");
    expect(await notes()).toEqual([{ body: "Edited" }]);
    await save(null);
    expect(await notes()).toEqual([]);
    await save("Again");
    await as(db, BOB, () => db.query("DELETE FROM public.logs WHERE event_id = $1", [event]));
    expect(await notes()).toEqual([]);
  });

  it("folds names exactly as the site does", async () => {
    for (const name of ["Málaga", "  MOTÖRHEAD ", "Ñu", "Sala Paral·lel", "Sinéad O´Connor", "ラーメン がく", "100%_a\\b"]) {
      const { rows } = await db.query("SELECT public.fold_text($1) AS folded, public.fold_text($1) LIKE $2 AS found", [name, containsFolded(name)]);
      expect(rows[0]).toEqual({ folded: fold(name), found: true });
    }
  });

  it("lets visitors search the catalogue without accents", async () => {
    await db.exec("INSERT INTO public.venues (name, city, country) VALUES ('Sala Trinchera', 'Málaga', 'España')");
    const { rows } = await as(db, null, () => db.query("SELECT name FROM public.venues WHERE search_city LIKE '%malaga%'"));
    expect(rows).toEqual([{ name: "Sala Trinchera" }]);
  });

  it("keeps trigger functions out of the public API, with a fixed search_path", async () => {
    const { rows } = await db.query(`SELECT proname, proconfig IS NOT NULL AS fixed,
        has_function_privilege('anon', oid, 'EXECUTE') OR has_function_privilege('authenticated', oid, 'EXECUTE') AS callable
      FROM pg_proc WHERE pronamespace = 'public'::regnamespace AND prorettype = 'trigger'::regtype ORDER BY proname`);
    expect(rows).toEqual(["clear_plan_artist_ratings", "handle_new_user", "limit_log_photos", "set_profile_updated_at"]
      .map((proname) => ({ proname, fixed: true, callable: false })));
  });
});

describe("upgrading existing data", () => {
  it("merges duplicate venues and clears ratings on Going logs", async () => {
    const db = await createDb("tests/fixtures/schema-baseline.sql");
    await db.exec(`
      INSERT INTO auth.users (id) VALUES ('${ALICE}');
      INSERT INTO public.venues (id, name, city, country) VALUES
        ('11111111-1111-1111-1111-111111111111', 'Sala', 'Granada', 'Spain'),
        ('22222222-2222-2222-2222-222222222222', 'sala ', 'granada', 'spain');
      INSERT INTO public.events (id, title, date, venue_id) VALUES
        ('33333333-3333-3333-3333-333333333333', 'A', '2027-01-01', '22222222-2222-2222-2222-222222222222');
      INSERT INTO public.logs (user_id, event_id, status, rating) VALUES ('${ALICE}', '33333333-3333-3333-3333-333333333333', 'Going', 5);
    `);

    await db.exec(read(MIGRATION));

    expect(await count(db, "venues")).toBe(1);
    const { rows } = await db.query(
      "SELECT e.venue_id, l.rating, l.updated_at = l.created_at AS untouched FROM public.events e JOIN public.logs l ON l.event_id = e.id",
    );
    expect(rows[0]).toEqual({ venue_id: "11111111-1111-1111-1111-111111111111", rating: null, untouched: true });
  });
});

describe("private notes migration", () => {
  it("moves what was already written and leaves nothing readable behind", async () => {
    const db = await createDb("tests/fixtures/schema-baseline.sql", MIGRATION, MUSICBRAINZ, HALF_STARS, VENUES, ARTIST_RATINGS, PHOTOS, PRIVATE_PLANS, SEARCH);
    await db.exec(`INSERT INTO auth.users (id) VALUES ('${ALICE}');`);
    await as(db, ALICE, () => logGig(db, { title: "Written", review: "Line one\nLine two" }));
    await as(db, ALICE, () => logGig(db, { title: "Empty", review: "" }));
    await db.exec(read(PRIVATE_NOTES));

    expect((await db.query("SELECT body FROM public.log_notes")).rows).toEqual([{ body: "Line one\nLine two" }]);
    expect(await count(db, "logs")).toBe(2);
    await expect(db.query("SELECT review_text FROM public.logs")).rejects.toThrow("does not exist");
  });
});

describe("MusicBrainz migration", () => {
  it("keeps every artist and removes what came from Spotify", async () => {
    const db = await createDb("tests/fixtures/schema-baseline.sql", MIGRATION);
    await db.exec(`INSERT INTO public.artists (spotify_id, name, image_url, genres) VALUES
      ('4Z8W', 'From Spotify', 'http://img/a.jpg', ARRAY['rock']),
      ('custom-1', 'Typed in', 'http://img/b.jpg', ARRAY['folk']);`);
    await db.exec(read(MUSICBRAINZ));

    const { rows } = await db.query("SELECT name, image_url, genres, mbid FROM public.artists ORDER BY name");
    expect(rows).toEqual([
      { name: "From Spotify", image_url: null, genres: null, mbid: null },
      { name: "Typed in", image_url: "http://img/b.jpg", genres: ["folk"], mbid: null },
    ]);
  });
});
