import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ deletes: [] as string[], failOn: "", photos: [] as string[], removed: [] as string[], failFiles: false, upsert: vi.fn() }));

vi.mock("@/utils/supabase/server", () => ({
  createClient: async () => ({
    auth: { getClaims: async () => ({ data: { claims: { sub: "user-1" } } }) },
    storage: {
      from: () => ({
        remove: async (paths: string[]) => {
          if (db.failFiles) return { error: { message: "boom" } };
          db.removed.push(...paths);
          return { error: null };
        },
      }),
    },
    from: (table: string) => ({
      select: () => ({ eq: () => ({ eq: async () => ({ data: db.photos.map((id) => ({ id })) }) }) }),
      upsert: db.upsert,
      delete: () => {
        const values: string[] = [];
        const query = {
          eq: (_: string, value: string) => {
            values.push(value);
            return query;
          },
          then: (resolve: (result: unknown) => void) => {
            db.deletes.push([table, ...values].join(":"));
            resolve({ error: db.failOn === table ? { message: "boom" } : null });
          },
        };
        return query;
      },
    }),
  }),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { deleteLogEntry, deletePhoto, setPoster } from "./actions";

const form = () => {
  const data = new FormData();
  data.set("eventId", "event-1");
  return data;
};

beforeEach(() => {
  db.deletes = [];
  db.failOn = "";
  db.photos = [];
  db.removed = [];
  db.failFiles = false;
  db.upsert.mockReset().mockResolvedValue({ error: null });
});

describe("deleteLogEntry", () => {
  it("removes only the visitor's entry and favourite", async () => {
    await expect(deleteLogEntry(form())).rejects.toThrow("redirect:/event/event-1");

    expect(db.deletes).toEqual(["logs:user-1:event-1", "best_gigs:user-1:event-1"]);
  });

  it("keeps the favourite when the entry cannot be removed", async () => {
    db.failOn = "logs";

    await expect(deleteLogEntry(form())).rejects.toThrow("error=delete");
    expect(db.deletes).toEqual(["logs:user-1:event-1"]);
  });

  it("takes the photo files with it, but only once the entry is gone", async () => {
    db.photos = ["p1", "p2"];
    db.failOn = "logs";
    await expect(deleteLogEntry(form())).rejects.toThrow("error=delete");
    expect(db.removed).toEqual([]);

    db.failOn = "";
    await expect(deleteLogEntry(form())).rejects.toThrow("redirect:/event/event-1");
    expect(db.removed).toEqual(["user-1/event-1/p1.jpg", "user-1/event-1/p2.jpg"]);
  });
});

describe("choosing a poster", () => {
  it("saves a known scene or a photo for the visitor, and forgets it on request", async () => {
    expect(await setPoster("event-1", { scene: "raven", photoId: null })).toEqual({ ok: true });
    expect(db.upsert).toHaveBeenLastCalledWith({ user_id: "user-1", event_id: "event-1", scene: "raven", photo_id: null });

    expect(await setPoster("event-1", null)).toEqual({ ok: true });
    expect(db.deletes).toEqual(["log_posters:user-1:event-1"]);
  });

  it("refuses a scene that does not exist", async () => {
    expect(await setPoster("event-1", { scene: "nope", photoId: null })).toEqual({ ok: false });
    expect(db.upsert).not.toHaveBeenCalled();
  });
});

describe("deletePhoto", () => {
  it("keeps the photo listed when its file could not be removed", async () => {
    db.failFiles = true;
    expect(await deletePhoto("event-1", "p1")).toEqual({ ok: false });
    expect(db.deletes).toEqual([]);

    db.failFiles = false;
    expect(await deletePhoto("event-1", "p1")).toEqual({ ok: true });
    expect(db.deletes).toEqual(["log_photos:user-1:event-1:p1"]);
  });
});
