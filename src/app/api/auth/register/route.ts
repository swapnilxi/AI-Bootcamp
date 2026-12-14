import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { notify, notifyRoles } from "@/lib/notify/dispatch";
import { registerSchema } from "@/lib/validations/auth";
import { Prisma, Role } from "@prisma/client";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const result = registerSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: "Validation error", issues: result.error.format() },
        { status: 400 }
      );
    }

    const { name, email, password, role, bio } = result.data;
    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    // Instructor sign-ups start as regular users with a pending application; an admin promotes them on approval
    const wantsInstructor = role === "INSTRUCTOR";
    const assignedRole = Role.USER;

    const user = await prisma.user.create({
      data: {
        name,
        email: normalizedEmail,
        password: hashedPassword,
        role: assignedRole,
        approvalStatus: wantsInstructor ? "PENDING" : "APPROVED",
        bio: bio || (wantsInstructor ? "AI instructor & mentor" : undefined),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        approvalStatus: true,
        bio: true,
        createdAt: true,
      },
    });

    // Welcome the new member; if they applied to teach, tell admins there's a review waiting.
    await Promise.all([
      notify(user, {
        kind: "welcome",
        title: "Welcome to AI Bootcamp",
        body: wantsInstructor
          ? "Your account is created and your instructor application is awaiting admin review. We'll notify you as soon as it's decided."
          : "Your account is ready. Pick a learning path to get started.",
        href: wantsInstructor ? "/dashboard/instructor" : "/paths",
      }),
      wantsInstructor
        ? notifyRoles(["ADMIN", "SUPER_ADMIN"], {
            kind: "instructor_applied",
            title: `New instructor application: ${user.name || user.email}`,
            body: `${user.name || user.email} applied to teach and is waiting for approval.`,
            href: "/dashboard/admin",
          })
        : Promise.resolve(),
    ]);

    return NextResponse.json(
      { message: "Registration successful", user },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
    }
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
