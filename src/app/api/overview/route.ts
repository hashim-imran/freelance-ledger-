import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { calculateNetProfitCents } from "@/lib/invoice-math";

export async function GET(request: NextRequest) {
  const actor = await requireAuth(request);
  if (!actor) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const [clients, invoices, expenses] = await Promise.all([
    prisma.client.findMany({
      where: { userId: actor.id },
      orderBy: { createdAt: "desc" },
    }),
    prisma.invoice.findMany({
      where: { userId: actor.id },
      include: { client: true, items: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.expense.findMany({
      where: { userId: actor.id },
      orderBy: { expenseDate: "desc" },
    }),
  ]);

  const paidRevenueCents = invoices
    .filter((inv) => inv.status === "PAID")
    .reduce((sum, inv) => sum + inv.totalCents, 0);

  const pendingRevenueCents = invoices
    .filter((inv) => inv.status === "SENT" || inv.status === "OVERDUE")
    .reduce((sum, inv) => sum + inv.totalCents, 0);

  const totalExpensesCents = expenses.reduce((sum, exp) => sum + exp.amountCents, 0);
  const { netProfitCents, profitMarginPct } = calculateNetProfitCents(
    paidRevenueCents,
    totalExpensesCents,
  );

  // Build last 6 months chart series
  const now = new Date();
  const months: { key: string; label: string; revenueCents: number; expenseCents: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-US", { month: "short" });
    months.push({ key, label, revenueCents: 0, expenseCents: 0 });
  }
  const monthMap = new Map(months.map((m) => [m.key, m]));

  for (const inv of invoices) {
    if (inv.status !== "PAID") continue;
    const d = inv.paidAt ?? inv.issueDate;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const bucket = monthMap.get(key);
    if (bucket) bucket.revenueCents += inv.totalCents;
  }

  for (const exp of expenses) {
    const d = exp.expenseDate;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const bucket = monthMap.get(key);
    if (bucket) bucket.expenseCents += exp.amountCents;
  }

  return NextResponse.json({
    user: actor,
    summary: {
      paidRevenueCents,
      pendingRevenueCents,
      totalExpensesCents,
      netProfitCents,
      profitMarginPct,
      clientCount: clients.length,
      invoiceCount: invoices.length,
      expenseCount: expenses.length,
    },
    monthlySeries: months,
    clients,
    invoices,
    expenses,
  });
}
