import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ClientSchema } from "@/lib/validators";

export async function GET(request: NextRequest) {
  const actor = await requireAuth(request);
  if (!actor) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  const clients = await prisma.client.findMany({
    where: { userId: actor.id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ clients });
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

  const parsed = ClientSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { message: parsed.error.issues[0]?.message || "Invalid client data." },
      { status: 400 },
    );
  }

  const client = await prisma.client.create({
    data: {
      userId: actor.id,
      name: parsed.data.name,
      company: parsed.data.company,
      email: parsed.data.email.toLowerCase(),
      phone: parsed.data.phone,
      address: parsed.data.address,
    },
  });

  return NextResponse.json({ client }, { status: 201 });
}
