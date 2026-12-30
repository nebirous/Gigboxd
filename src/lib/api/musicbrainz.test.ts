import { afterEach, describe, expect, it, vi } from "vitest";
import { searchArtist } from "./musicbrainz";

function respond(...bodies: unknown[]) {
  const fetchMock = vi.fn();
  for (const body of bodies) fetchMock.mockResolvedValueOnce({ ok: true, json: async () => body });
  vi.stubGlobal("fetch", fetchMock);
}

afterEach(() => vi.unstubAllGlobals());

describe("MusicBrainz search", () => {
  it("normalizes MusicBrainz artists, drops weak matches and escapes the query", async () => {
    respond({
      artists: [
        { id: "m1", name: "AC/DC", score: 100, country: "AU", disambiguation: "rock band" },
        { id: "m2", name: "Other", score: 40 },
      ],
    });

    expect(await searchArtist("AC/DC")).toEqual([{ mbid: "m1", name: "AC/DC", disambiguation: "AU · rock band" }]);
    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(new URL(String(url)).searchParams.get("query")).toBe("AC\\/DC");
    expect(new Headers(init?.headers).get("User-Agent")).toContain("Gigboxd");
  });
});
