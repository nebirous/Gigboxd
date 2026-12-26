import { afterEach, describe, expect, it, vi } from "vitest";
import { searchSetlists } from "./setlist-fm";
import { searchArtist } from "./spotify";
import { searchEvents } from "./ticketmaster";

function respond(...bodies: unknown[]) {
  const fetchMock = vi.fn();
  for (const body of bodies) fetchMock.mockResolvedValueOnce({ ok: true, json: async () => body });
  vi.stubGlobal("fetch", fetchMock);
}

afterEach(() => vi.unstubAllGlobals());

describe("external API normalizers", () => {
  it("normalizes a Setlist.fm result", async () => {
    respond({
      total: 1,
      itemsPerPage: 20,
      setlist: [{
        id: "s1",
        eventDate: "26-07-2016",
        artist: { name: "Radiohead" },
        venue: { name: "MSG", city: { name: "New York", country: { name: "USA" }, coords: { lat: 40.5, long: -73.5 } } },
        sets: { set: [{ song: [{ name: "Burn the Witch" }] }, { encore: 1, song: [{ name: "Creep" }] }] },
        tour: { name: "AMSP" },
      }],
    });

    const { setlists, totalPages } = await searchSetlists("Radiohead");

    expect(totalPages).toBe(1);
    expect(setlists[0]).toEqual({
      setlist_fm_id: "s1",
      title: "Radiohead at MSG",
      date: "2016-07-26",
      artist_name: "Radiohead",
      venue: { name: "MSG", city: "New York", country: "USA", latitude: 40.5, longitude: -73.5 },
      setlist: [{ name: "Burn the Witch", encore: false }, { name: "Creep", encore: true }],
      tour_name: "AMSP",
    });
  });

  it("normalizes a Ticketmaster event and picks the widest 16:9 image", async () => {
    respond({
      page: { totalPages: 2 },
      _embedded: {
        events: [{
          id: "t1",
          name: "Fest",
          dates: { start: { localDate: "2027-05-01" } },
          images: [
            { url: "square", ratio: "1_1", width: 2000 },
            { url: "small", ratio: "16_9", width: 100 },
            { url: "big", ratio: "16_9", width: 1000 },
          ],
          classifications: [{ genre: { name: "Festival" } }],
          _embedded: {
            venues: [{ id: "v1", name: "Park", city: { name: "Granada" }, country: { name: "Spain" }, location: { latitude: "37.5", longitude: "-3.5" } }],
            attractions: [{ name: "Band" }],
          },
        }],
      },
    });

    const { events } = await searchEvents("fest");

    expect(events[0]).toEqual({
      ticketmaster_id: "t1",
      title: "Fest",
      date: "2027-05-01",
      image_url: "big",
      venue: { name: "Park", city: "Granada", country: "Spain", latitude: 37.5, longitude: -3.5, ticketmaster_id: "v1" },
      artists: ["Band"],
      is_festival: true,
    });
  });

  it("normalizes a Spotify artist", async () => {
    respond(
      { access_token: "token", expires_in: 3600 },
      { artists: { items: [{ id: "a1", name: "Band", images: [{ url: "img" }] }] } },
    );

    expect(await searchArtist("band")).toEqual([{ spotify_id: "a1", name: "Band", image_url: "img", genres: [] }]);
  });
});
