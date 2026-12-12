import { describe, expect, it } from "vitest";
import {
  calculateInvoiceTotals,
  calculateNetProfitCents,
  dollarsToCents,
  formatCents,
} from "./invoice-math";

describe("invoice math utilities", () => {
  it("converts dollars to integer cents without floating-point drift", () => {
    expect(dollarsToCents(19.99)).toBe(1999);
    expect(dollarsToCents(0)).toBe(0);
    expect(() => dollarsToCents(-5)).toThrow();
  });

  it("formats positive and negative cents cleanly", () => {
    expect(formatCents(125050)).toBe("$1,250.50");
    expect(formatCents(-4500)).toBe("-$45.00");
  });

  it("calculates multi-item invoice subtotal, tax, and grand total accurately", () => {
    const result = calculateInvoiceTotals(
      [
        { description: "UI Design", quantity: 2, unitPriceDollars: 500 },
        { description: "API Integration", quantity: 1, unitPriceDollars: 750.5 },
      ],
      10,
    );

    expect(result.subtotalCents).toBe(175050);
    expect(result.taxCents).toBe(17505);
    expect(result.totalCents).toBe(192555);
    expect(result.items).toHaveLength(2);
  });

  it("rejects empty invoice item lists", () => {
    expect(() => calculateInvoiceTotals([], 10)).toThrow();
  });

  it("computes net profit and profit margin percentage", () => {
    expect(calculateNetProfitCents(100_000, 25_000)).toEqual({
      netProfitCents: 75_000,
      profitMarginPct: 75,
    });
    expect(calculateNetProfitCents(0, 10_000)).toEqual({
      netProfitCents: -10_000,
      profitMarginPct: 0,
    });
  });
});
