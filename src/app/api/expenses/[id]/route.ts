import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const actor = await requireAuth(request);
  if (!actor) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const deleted = await prisma.expense.deleteMany({
    where: { id, userId: actor.id },
  });
  if (deleted.count === 0) {
    return NextResponse.json({ message: "Expense not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
