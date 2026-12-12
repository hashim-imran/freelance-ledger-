import { NextRequest } from "next/server";
import { prisma } from "./db";
import { hashSessionToken, SESSION_COOKIE_NAME } from "./security";

export type AuthActor = {
  id: string;
  email: string;
  name: string;
  businessName: string;
};

export async function requireAuth(request: NextRequest): Promise<AuthActor | null> {
  const rawToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashSessionToken(rawToken) },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          businessName: true,
        },
      },
    },
  });

  if (!session || session.expiresAt <= new Date()) {
    return null;
  }

  return session.user;
}
