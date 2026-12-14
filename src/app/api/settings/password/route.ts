import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import bcrypt from "bcryptjs";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { changePasswordSchema } from "@/lib/validations/auth";

export async function PUT(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in to update your password." }, { status: 401 });
  }

  const parsed = changePasswordSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const id = session.user.id;
  const limiter = await rateLimit(`change-password:${id}`);
  if (!limiter.success) {
    return NextResponse.json({ error: "Too many attempts. Try again in a minute." }, { status: 429 });
  }

  const user = await prisma.user.findUnique({ where: { id }, select: { password: true } });
  if (!user?.password) {
    return NextResponse.json({ error: "Manage your password through Google." }, { status: 400 });
  }

  const { currentPassword, password } = parsed.data;
  const matches = await bcrypt.compare(currentPassword, user.password);
  if (!matches) {
    return NextResponse.json({ error: "Your current password is incorrect." }, { status: 400 });
  }

  const updated = await prisma.user.updateMany({
    where: { id, password: user.password },
    data: {
      password: await bcrypt.hash(password, 12),
      resetToken: null,
      resetTokenExpires: null,
      sessionVersion: { increment: 1 },
    },
  });
  if (!updated.count) {
    return NextResponse.json({ error: "Your password changed. Sign in again." }, { status: 409 });
  }

  return NextResponse.json({ message: "Password updated." });
}
