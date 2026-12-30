import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  claims: { sub: "me" } as { sub: string } | null,
  error: null as { code: string } | null,
  update: vi.fn(),
  eq: vi.fn(),
  files: {
    upload: vi.fn(), remove: vi.fn(), list: vi.fn(),
    getPublicUrl: (path: string) => ({ data: { publicUrl: `http://files/${path}` } }),
  },
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/utils/supabase/server", () => ({
  createClient: async () => ({
    auth: { getClaims: async () => ({ data: db.claims && { claims: db.claims } }) },
    from: () => ({ update: (row: unknown) => {
      db.update(row);
      return { eq: (...args: unknown[]) => {
        db.eq(...args);
        return { select: () => ({ single: async () => ({ error: db.error }) }) };
      } };
    } }),
    storage: { from: () => db.files },
  }),
}));

import { saveProfile } from "./actions";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
function form(extra: Record<string, string | Blob> = {}) {
  const data = new FormData();
  for (const [name, value] of Object.entries({ username: "ana", ...extra })) data.set(name, value);
  return data;
}

beforeEach(() => {
  vi.clearAllMocks();
  db.claims = { sub: "me" };
  db.error = null;
  db.files.upload.mockResolvedValue({ error: null });
  db.files.remove.mockResolvedValue({ error: null });
  db.files.list.mockResolvedValue({ data: [{ name: "old.jpg" }] });
});

describe("saving the profile", () => {
  it("only touches the visitor's own row and leaves the picture alone", async () => {
    expect(await saveProfile(form())).toEqual({ ok: true });
    expect(db.eq).toHaveBeenCalledWith("id", "me");
    expect(db.update.mock.calls[0][0]).not.toHaveProperty("avatar_url");
    expect(db.files.remove).not.toHaveBeenCalled();
  });

  it("does nothing when signed out or with a bad username", async () => {
    expect(await saveProfile(form({ username: "a" }))).toEqual({ ok: false, errors: { username: "usernameLength" } });
    db.claims = null;
    expect(await saveProfile(form())).toEqual({ ok: false });
    expect(db.update).not.toHaveBeenCalled();
  });

  it("replaces the picture and clears the old one", async () => {
    await saveProfile(form({ avatar: new File([JPEG], "a.jpg") }));
    const path = db.files.upload.mock.calls[0][0];
    expect(path).toMatch(/^me\/.+\.jpg$/);
    expect(db.update.mock.calls[0][0].avatar_url).toBe(`http://files/${path}`);
    expect(db.files.remove).toHaveBeenCalledWith(["me/old.jpg"]);
  });

  it("rejects a file that is not a photo", async () => {
    expect(await saveProfile(form({ avatar: new File(["<svg>"], "a.jpg") }))).toEqual({ ok: false, errors: { avatar: "photo" } });
    expect(db.files.upload).not.toHaveBeenCalled();
  });

  it("keeps the old picture when the username is taken", async () => {
    db.error = { code: "23505" };
    expect(await saveProfile(form({ avatar: new File([JPEG], "a.jpg") }))).toEqual({ ok: false, errors: { username: "usernameTaken" } });
    expect(db.files.remove).toHaveBeenCalledExactlyOnceWith([db.files.upload.mock.calls[0][0]]);
  });

  it("removes the picture on request", async () => {
    await saveProfile(form({ removeAvatar: "true" }));
    expect(db.update.mock.calls[0][0].avatar_url).toBeNull();
    expect(db.files.remove).toHaveBeenCalledWith(["me/old.jpg"]);
  });
});
