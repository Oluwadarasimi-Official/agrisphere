import { describe, it, expect } from "vitest";
import {
  nairaToKobo,
  koboToNaira,
  formatNaira,
  addKobo,
  assertKobo,
} from "@/lib/money";

describe("money helpers (integer kobo)", () => {
  it("converts naira to kobo exactly", () => {
    expect(nairaToKobo(3000)).toBe(300000);
    expect(nairaToKobo("3,000.50")).toBe(300050);
    expect(nairaToKobo("₦ 1,234.56")).toBe(123456);
    expect(nairaToKobo(0)).toBe(0);
  });

  it("rejects invalid amounts", () => {
    expect(() => nairaToKobo("abc")).toThrow();
    expect(() => nairaToKobo(-5)).toThrow();
    expect(() => nairaToKobo(NaN)).toThrow();
  });

  it("converts kobo back to naira", () => {
    expect(koboToNaira(300050)).toBeCloseTo(3000.5, 10);
    expect(koboToNaira(0)).toBe(0);
  });

  it("formats naira with the ₦ symbol and thousands separators", () => {
    expect(formatNaira(300000)).toBe("₦3,000.00");
    expect(formatNaira(123456789)).toBe("₦1,234,567.89");
    expect(formatNaira(null)).toBe("₦0.00");
  });

  it("adds kobo integers without float drift", () => {
    // 0.1 + 0.2 naira in float = 0.30000000000000004; in kobo it is exact
    expect(addKobo(nairaToKobo(0.1), nairaToKobo(0.2))).toBe(30);
  });

  it("assertKobo validates safe non-negative integers", () => {
    expect(() => assertKobo(100)).not.toThrow();
    expect(() => assertKobo(1.5)).toThrow();
    expect(() => assertKobo(-1)).toThrow();
    expect(() => assertKobo("100")).toThrow();
  });
});
