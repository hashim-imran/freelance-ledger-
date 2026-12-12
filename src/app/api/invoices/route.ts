import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { calculateInvoiceTotals } from "@/lib/invoice-math";
import { CreateInvoiceSchema } from "@/lib/validators";

export async function GET(request: NextRequest) {
  const actor = await requireAuth(request);
  if (!actor) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  const invoices = await prisma.invoice.findMany({
    where: { userId: actor.id },
    include: { client: true, items: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ invoices });
}

export async function POST(request: NextRequest) {
  const actor = await requireAuth(request);
  if (!actor) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = CreateInvoiceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { message: parsed.error.issues[0]?.message || "Invalid invoice payload." },
      { status: 400 },
    );
  }

  // Enforce ownership: client must belong to the authenticated user
  const client = await prisma.client.findFirst({
    where: { id: parsed.data.clientId, userId: actor.id },
  });
  if (!client) {
    return NextResponse.json({ message: "Selected client not found." }, { status: 404 });
  }

  const totals = calculateInvoiceTotals(parsed.data.items, parsed.data.taxRatePct);

  try {
    const invoice = await prisma.invoice.create({
      data: {
        userId: actor.id,
        clientId: client.id,
        invoiceNumber: parsed.data.invoiceNumber,
        issueDate: new Date(parsed.data.issueDate),
        dueDate: new Date(parsed.data.dueDate),
        taxRatePct: parsed.data.taxRatePct,
        subtotalCents: totals.subtotalCents,
        taxCents: totals.taxCents,
        totalCents: totals.totalCents,
        notes: parsed.data.notes,
        items: {
          create: totals.items,
        },
      },
      include: { client: true, items: true },
    });

    return NextResponse.json({ invoice }, { status: 201 });
  } catch {
    return NextResponse.json(
      { message: "Invoice number already exists. Use a unique invoice number." },
      { status: 409 },
    );
  }
}
