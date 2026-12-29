import { describe, expect, it } from "vitest";
import { databaseError, parseEntry } from "./log-entry";

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};
const parse = (fields: Record<string, string>, date = "2024-05-01") => parseEntry(form(fields), date, "2026-12-30");

describe("parseEntry", () => {
  it("accepts half stars from 0.5 to 5", () => {
    expect(parse({ rating: "0.5" })).toMatchObject({ rating: 0.5 });
    expect(parse({ rating: "5" })).toMatchObject({ rating: 5 });
  });

  it("refuses other values", () => {
    for (const rating of ["0", "0.4", "3.7", "5.5", "abc"]) expect(parse({ rating })).toEqual({ error: "rating" });
  });

  it("ties the status to the date", () => {
    expect(parse({ status: "Going" })).toEqual({ error: "pastGoing" });
    expect(parse({ status: "Attended" }, "2027-06-01")).toEqual({ error: "futureAttended" });
    expect(parse({ status: "Going", rating: "4" }, "2026-12-30")).toMatchObject({ status: "Going", rating: null });
  });
});

describe("databaseError", () => {
  it("names the half star limit of a database without the migration", () => {
    expect(databaseError({ code: "23514", message: 'violates check constraint "logs_rating_check"' })).toBe("halfStar");
  });
});
