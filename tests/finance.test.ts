import { describe, it, expect } from "vitest";
import {
  allocateFifo,
  calcSaleTotals,
  calcProfitLoss,
  inventoryValuationKobo,
  totalQtyOnHand,
  balanceOwedKobo,
  paymentStatusFor,
  type FifoLot,
} from "@/lib/finance";

const lot = (id: string, qty: number, costKobo: number): FifoLot => ({
  id,
  remainingQty: qty,
  remainingCostKobo: costKobo,
});

describe("FIFO allocation", () => {
  it("consumes oldest lots first", () => {
    const r = allocateFifo(
      [lot("a", 10, 100000), lot("b", 10, 120000)],
      12
    );
    expect(r.allocations).toHaveLength(2);
    expect(r.allocations[0]).toMatchObject({ lotId: "a", qty: 10 });
    expect(r.allocations[1]).toMatchObject({ lotId: "b", qty: 2 });
    // 10 units @ ₦100 (100000/10) + 2 units @ ₦120 (120000/10)
    expect(r.totalCostKobo).toBe(100000 + 24000);
  });

  it("keeps totals exact with fractional quantities (no float drift)", () => {
    const r = allocateFifo([lot("a", 3, 1000)], 1);
    expect(r.totalCostKobo).toBe(333); // 1000/3 = 333.33 -> 333
    expect(r.allocations.reduce((s, a) => s + a.costKobo, 0)).toBe(
      r.totalCostKobo
    );
  });

  it("sums allocations exactly across multiple fractional lots", () => {
    const r = allocateFifo(
      [lot("a", 7, 1000), lot("b", 5, 777)],
      9
    );
    const sum = r.allocations.reduce((s, a) => s + a.costKobo, 0);
    expect(sum).toBe(r.totalCostKobo);
    expect(r.totalCostKobo).toBe(Math.round(1000 + (777 * 2) / 5));
  });

  it("throws on oversell", () => {
    expect(() => allocateFifo([lot("a", 5, 50000)], 6)).toThrow(
      /Insufficient stock/
    );
  });

  it("throws on non-positive quantity", () => {
    expect(() => allocateFifo([lot("a", 5, 50000)], 0)).toThrow();
  });

  it("skips empty lots", () => {
    const r = allocateFifo([lot("a", 0, 0), lot("b", 4, 40000)], 2);
    expect(r.allocations).toHaveLength(1);
    expect(r.allocations[0].lotId).toBe("b");
  });
});

describe("sale totals", () => {
  it("net = gross − discount", () => {
    expect(calcSaleTotals(500000, 50000)).toEqual({
      grossKobo: 500000,
      discountKobo: 50000,
      netKobo: 450000,
    });
  });

  it("rejects discount greater than gross", () => {
    expect(() => calcSaleTotals(1000, 2000)).toThrow();
  });
});

describe("profit & loss", () => {
  it("computes net sales, gross profit and net profit", () => {
    const p = calcProfitLoss({
      grossSalesKobo: 1_000_000, // ₦10,000
      discountsKobo: 100_000, // ₦1,000
      returnsKobo: 50_000, // ₦500
      cogsKobo: 500_000, // ₦5,000
      expensesKobo: 120_000, // ₦1,200
    });
    expect(p.netSalesKobo).toBe(850_000);
    expect(p.grossProfitKobo).toBe(350_000);
    expect(p.netProfitKobo).toBe(230_000);
  });

  it("adjusts COGS for returned (restocked) items", () => {
    const p = calcProfitLoss({
      grossSalesKobo: 1_000_000,
      discountsKobo: 0,
      returnsKobo: 200_000,
      cogsKobo: 600_000,
      returnsCogsKobo: 120_000,
      expensesKobo: 0,
    });
    expect(p.netSalesKobo).toBe(800_000);
    expect(p.cogsKobo).toBe(480_000);
    expect(p.grossProfitKobo).toBe(320_000);
  });

  it("can report a loss (negative net profit)", () => {
    const p = calcProfitLoss({
      grossSalesKobo: 100_000,
      discountsKobo: 0,
      returnsKobo: 0,
      cogsKobo: 80_000,
      expensesKobo: 50_000,
    });
    expect(p.netProfitKobo).toBe(-30_000);
  });
});

describe("inventory valuation", () => {
  it("sums remaining batch costs", () => {
    expect(
      inventoryValuationKobo([lot("a", 10, 100000), lot("b", 5, 60000)])
    ).toBe(160000);
  });

  it("sums quantities on hand", () => {
    expect(totalQtyOnHand([lot("a", 10.5, 1), lot("b", 5, 1)])).toBeCloseTo(
      15.5,
      9
    );
  });
});

describe("debts and payment status", () => {
  it("balance owed = total − paid", () => {
    expect(balanceOwedKobo(500000, 200000)).toBe(300000);
    expect(balanceOwedKobo(500000, 500000)).toBe(0);
  });

  it("rejects overpayment", () => {
    expect(() => balanceOwedKobo(500000, 600000)).toThrow();
  });

  it("derives paid/partial/unpaid status", () => {
    expect(paymentStatusFor(500000, 0)).toBe("unpaid");
    expect(paymentStatusFor(500000, 200000)).toBe("partial");
    expect(paymentStatusFor(500000, 500000)).toBe("paid");
  });
});
