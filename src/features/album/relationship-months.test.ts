import { describe, expect, it } from "vitest";
import { getRelationshipMonths } from "./relationship-months";

describe("getRelationshipMonths", () => {
  it("keeps the counter at 16 before the 13th in June 2026", () => {
    expect(getRelationshipMonths(new Date(2026, 5, 10))).toBe(16);
  });

  it("increments the counter on the 13th of each month", () => {
    expect(getRelationshipMonths(new Date(2026, 5, 13))).toBe(17);
  });

  it("does not increment every 13 days inside the same month", () => {
    expect(getRelationshipMonths(new Date(2026, 5, 26))).toBe(17);
  });

  it("waits until the next monthly anniversary day", () => {
    expect(getRelationshipMonths(new Date(2026, 6, 12))).toBe(17);
    expect(getRelationshipMonths(new Date(2026, 6, 13))).toBe(18);
  });

  it("changes at midnight in Argentina on the 13th", () => {
    expect(getRelationshipMonths(new Date("2026-07-13T02:59:59.000Z"))).toBe(17);
    expect(getRelationshipMonths(new Date("2026-07-13T03:00:00.000Z"))).toBe(18);
  });
});
