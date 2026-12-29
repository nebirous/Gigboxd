import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ deletes: [] as string[], failOn: "" }));

vi.mock("@/utils/supabase/server", () => ({
  createClient: async () => ({
    auth: { getClaims: async () => ({ data: { claims: { sub: "user-1" } } }) },
    from: (table: string) => ({
      delete: () => ({
        eq: (_: string, user: string) => ({
          eq: async (__: string, event: string) => {
            db.deletes.push(`${table}:${user}:${event}`);
            return { error: db.failOn === table ? { message: "boom" } : null };
          },
        }),
      }),
    }),
  }),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { deleteLogEntry } from "./actions";

const form = () => {
  const data = new FormData();
  data.set("eventId", "event-1");
  return data;
};

beforeEach(() => {
  db.deletes = [];
  db.failOn = "";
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
});
