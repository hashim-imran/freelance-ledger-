import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { UpdateInvoiceStatusSchema } from "@/lib/validators";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const actor = await requireAuth(request);
  if (!actor) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const invoice = await prisma.invoice.findFirst({
    where: { id, userId: actor.id },
    include: { client: true, items: true },
  });
  if (!invoice) {
    return NextResponse.json({ message: "Invoice not found." }, { status: 404 });
  }
  return NextResponse.json({ invoice, user: actor });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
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

  const parsed = UpdateInvoiceStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid invoice status." }, { status: 400 });
  }

  const { id } = await context.params;
  const existing = await prisma.invoice.findFirst({
    where: { id, userId: actor.id },
  });
  if (!existing) {
    return NextResponse.json({ message: "Invoice not found." }, { status: 404 });
  }

  const updated = await prisma.invoice.update({
    where: { id: existing.id },
    data: {
      status: parsed.data.status,
      paidAt: parsed.data.status === "PAID" ? new Date() : null,
    },
    include: { client: true, items: true },
  });

  return NextResponse.json({ invoice: updated });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const actor = await requireAuth(request);
  if (!actor) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const deleted = await prisma.invoice.deleteMany({
    where: { id, userId: actor.id },
  });
  if (deleted.count === 0) {
    return NextResponse.json({ message: "Invoice not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
