import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { dollarsToCents } from "@/lib/invoice-math";
import { CreateExpenseSchema } from "@/lib/validators";

export async function GET(request: NextRequest) {
  const actor = await requireAuth(request);
  if (!actor) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  const expenses = await prisma.expense.findMany({
    where: { userId: actor.id },
    orderBy: { expenseDate: "desc" },
  });
  return NextResponse.json({ expenses });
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

  const parsed = CreateExpenseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { message: parsed.error.issues[0]?.message || "Invalid expense data." },
      { status: 400 },
    );
  }

  const expense = await prisma.expense.create({
    data: {
      userId: actor.id,
      title: parsed.data.title,
      category: parsed.data.category,
      amountCents: dollarsToCents(parsed.data.amountDollars),
      expenseDate: new Date(parsed.data.expenseDate),
      notes: parsed.data.notes,
    },
  });

  return NextResponse.json({ expense }, { status: 201 });
}
