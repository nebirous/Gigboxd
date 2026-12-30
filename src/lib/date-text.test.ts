import { describe, expect, it } from "vitest";
import { maskDate, parseDate, toDateText } from "./date-text";
import { formatEventDate } from "./format";

describe("dates typed as day/month/year", () => {
  it("adds the slashes while typing", () => {
    expect(maskDate("2607")).toBe("26/07");
    expect(maskDate("26072016")).toBe("26/07/2016");
    expect(maskDate("26/072016")).toBe("26/07/2016");
    expect(maskDate("6/7/2016")).toBe("6/7/2016");
    expect(maskDate("26/")).toBe("26/");
  });

  it("reads the day first", () => {
    expect(parseDate("06/07/2016")).toBe("2016-07-06");
    expect(toDateText("2016-07-06")).toBe("06/07/2016");
  });

  it("refuses incomplete or impossible dates", () => {
    for (const text of ["", "06/07", "31/02/2020", "07/26/2016", "01/01/1800"]) expect(parseDate(text)).toBe("");
  });

  it("shows dates the same way in both languages", () => {
    expect(formatEventDate("2016-07-06", "es")).toBe("06/07/2016");
    expect(formatEventDate("2016-07-06", "en")).toBe("06/07/2016");
    expect(formatEventDate("2026-08-27", "es", "2026-08-29")).toBe("27/08/2026 – 29/08/2026");
    expect(formatEventDate("2026-08-27", "es", "2026-08-27")).toBe("27/08/2026");
  });
});
