/**
 * Financial calculation engine — pure functions, all money in integer kobo.
 * Inventory costing method: FIFO (oldest batch consumed first).
 */

export interface FifoLot {
  id: string;
  /** remaining quantity in the lot (may be fractional, e.g. kg) */
  remainingQty: number;
  /** total cost of the REMAINING quantity, in kobo */
  remainingCostKobo: number;
}

export interface FifoAllocation {
  lotId: string;
  qty: number;
  /** cost of the allocated qty, in kobo (rounded) */
  costKobo: number;
}

export interface FifoResult {
  allocations: FifoAllocation[];
  /** total COGS for the requested quantity, in kobo */
  totalCostKobo: number;
  /** remaining qty after allocation (for oversell checks) */
  totalAvailableQty: number;
}

/**
 * Allocate `qtyNeeded` from lots oldest-first (FIFO).
 * Cost is allocated proportionally per lot with round-half-up; the final lot
 * absorbs any rounding difference so totals stay exact.
 * Throws if there is insufficient stock (prevents overselling).
 */
export function allocateFifo(lots: FifoLot[], qtyNeeded: number): FifoResult {
  if (qtyNeeded <= 0) throw new Error("Quantity must be positive");
  const totalAvailableQty = lots.reduce((s, l) => s + l.remainingQty, 0);
  if (totalAvailableQty + 1e-9 < qtyNeeded) {
    throw new Error(
      `Insufficient stock: need ${qtyNeeded}, have ${totalAvailableQty}`
    );
  }
  // Plan takes oldest-first.
  const takes: { lot: FifoLot; take: number }[] = [];
  let remaining = qtyNeeded;
  for (const lot of lots) {
    if (remaining <= 1e-9) break;
    if (lot.remainingQty <= 1e-9) continue;
    const take = Math.min(lot.remainingQty, remaining);
    takes.push({ lot, take });
    remaining -= take;
  }
  // Exact proportional costs; round each, then fix any rounding drift on the
  // last allocation so the summed cost is exactly right.
  const exactCosts = takes.map(
    ({ lot, take }) => (lot.remainingCostKobo * take) / lot.remainingQty
  );
  const totalCostKobo = Math.round(
    exactCosts.reduce((s, c) => s + c, 0)
  );
  const allocations: FifoAllocation[] = takes.map(({ lot, take }, i) => ({
    lotId: lot.id,
    qty: take,
    costKobo: Math.round(exactCosts[i]),
  }));
  const drift =
    totalCostKobo - allocations.reduce((s, a) => s + a.costKobo, 0);
  allocations[allocations.length - 1].costKobo += drift;
  return { allocations, totalCostKobo, totalAvailableQty };
}

export interface SaleTotals {
  grossKobo: number;
  discountKobo: number;
  /** net sales = gross − discount */
  netKobo: number;
}

/** net sales = gross − discount (kobo integers). */
export function calcSaleTotals(
  grossKobo: number,
  discountKobo: number
): SaleTotals {
  if (discountKobo > grossKobo) throw new Error("Discount exceeds gross");
  return { grossKobo, discountKobo, netKobo: grossKobo - discountKobo };
}

export interface ProfitLoss {
  grossSalesKobo: number;
  discountsKobo: number;
  returnsKobo: number;
  /** net sales = gross − discounts − returns */
  netSalesKobo: number;
  /** COGS via FIFO, adjusted for returns */
  cogsKobo: number;
  /** gross profit = net sales − COGS */
  grossProfitKobo: number;
  expensesKobo: number;
  /** net profit/loss = gross profit − operating expenses */
  netProfitKobo: number;
}

/**
 * Full P&L for a period. All inputs in kobo integers.
 * returnsCogsKobo = COGS of returned items (restocked), subtracted from COGS.
 */
export function calcProfitLoss(input: {
  grossSalesKobo: number;
  discountsKobo: number;
  returnsKobo: number;
  cogsKobo: number;
  returnsCogsKobo?: number;
  expensesKobo: number;
}): ProfitLoss {
  const {
    grossSalesKobo,
    discountsKobo,
    returnsKobo,
    cogsKobo,
    returnsCogsKobo = 0,
    expensesKobo,
  } = input;
  const netSalesKobo = grossSalesKobo - discountsKobo - returnsKobo;
  const adjustedCogsKobo = cogsKobo - returnsCogsKobo;
  const grossProfitKobo = netSalesKobo - adjustedCogsKobo;
  const netProfitKobo = grossProfitKobo - expensesKobo;
  return {
    grossSalesKobo,
    discountsKobo,
    returnsKobo,
    netSalesKobo,
    cogsKobo: adjustedCogsKobo,
    grossProfitKobo,
    expensesKobo,
    netProfitKobo,
  };
}

/** Inventory valuation = sum of remaining batch costs (kobo). */
export function inventoryValuationKobo(lots: FifoLot[]): number {
  return lots.reduce((s, l) => s + l.remainingCostKobo, 0);
}

/** Total quantity on hand across lots. */
export function totalQtyOnHand(lots: FifoLot[]): number {
  return lots.reduce((s, l) => s + l.remainingQty, 0);
}

/** Amount still owed on a sale/purchase: total − paid (kobo). */
export function balanceOwedKobo(totalKobo: number, paidKobo: number): number {
  if (paidKobo > totalKobo) throw new Error("Paid amount exceeds total");
  return totalKobo - paidKobo;
}

export type PaymentStatus = "paid" | "partial" | "unpaid";

/** Derive payment status from total vs paid. */
export function paymentStatusFor(
  totalKobo: number,
  paidKobo: number
): PaymentStatus {
  if (paidKobo <= 0) return "unpaid";
  if (paidKobo >= totalKobo) return "paid";
  return "partial";
}

/** Idempotency helper: deterministic sale key from business + client token. */
export function saleIdempotencyKey(businessId: string, clientToken: string): string {
  return `${businessId}:${clientToken}`;
}
