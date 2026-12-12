export type RawLineItem = {
  description: string;
  quantity: number;
  unitPriceDollars: number;
};

export type ComputedLineItem = {
  description: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
};

export type ComputedInvoiceTotals = {
  items: ComputedLineItem[];
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
};

export function dollarsToCents(dollars: number): number {
  if (!Number.isFinite(dollars) || dollars < 0) {
    throw new Error("Amount must be a non-negative finite number");
  }
  return Math.round(dollars * 100);
}

export function formatCents(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents) / 100;
  return `${sign}$${abs.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function calculateInvoiceTotals(
  rawItems: RawLineItem[],
  taxRatePct: number,
): ComputedInvoiceTotals {
  if (rawItems.length === 0) {
    throw new Error("Invoice must contain at least one line item");
  }
  const safeTaxRate = Math.max(0, Math.min(100, Number.isFinite(taxRatePct) ? taxRatePct : 0));

  const items: ComputedLineItem[] = rawItems.map((item) => {
    const qty = Math.max(1, Math.round(item.quantity));
    const unitPriceCents = dollarsToCents(item.unitPriceDollars);
    const lineTotalCents = qty * unitPriceCents;
    return {
      description: item.description.trim(),
      quantity: qty,
      unitPriceCents,
      lineTotalCents,
    };
  });

  const subtotalCents = items.reduce((sum, item) => sum + item.lineTotalCents, 0);
  const taxCents = Math.round((subtotalCents * safeTaxRate) / 100);
  const totalCents = subtotalCents + taxCents;

  return { items, subtotalCents, taxCents, totalCents };
}

export function calculateNetProfitCents(paidRevenueCents: number, totalExpensesCents: number): {
  netProfitCents: number;
  profitMarginPct: number;
} {
  const netProfitCents = paidRevenueCents - totalExpensesCents;
  const profitMarginPct =
    paidRevenueCents > 0
      ? Number(((netProfitCents / paidRevenueCents) * 100).toFixed(1))
      : 0;
  return { netProfitCents, profitMarginPct };
}
