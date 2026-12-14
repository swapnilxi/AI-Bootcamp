import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { resetPasswordSchema } from "@/lib/validations/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const result = resetPasswordSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: "Validation error", issues: result.error.format() },
        { status: 400 }
      );
    }

    const { token, password } = result.data;

    const storedToken = `sha256:${createHash("sha256").update(token).digest("hex")}`;
    const matchingToken = { resetToken: { in: [storedToken, token] }, resetTokenExpires: { gt: new Date() } };
    const user = await prisma.user.findFirst({ where: matchingToken, select: { id: true } });

    const invalidToken = () => NextResponse.json(
      { error: "Invalid or expired password reset token" },
      { status: 400 }
    );
    if (!user) return invalidToken();

    const hashedPassword = await bcrypt.hash(password, 12);
    const updated = await prisma.user.updateMany({
      where: { id: user.id, ...matchingToken, resetTokenExpires: { gt: new Date() } },
      data: {
        password: hashedPassword,
        resetToken: null,
        resetTokenExpires: null,
        sessionVersion: { increment: 1 },
      },
    });
    if (!updated.count) return invalidToken();

    return NextResponse.json({
      message: "Password reset successful! You can now log in with your new password.",
    });
  } catch (error) {
    console.error("Reset password error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
