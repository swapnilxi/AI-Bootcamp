import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveLessonAccess } from "../access";
import { noteCreateSchema } from "../../schemas/lms";

interface LessonParams {
  params: Promise<{ lessonId: string }>;
}

interface NoteParams {
  params: Promise<{ lessonId: string; noteId: string }>;
}

export async function GET(_req: Request, { params }: LessonParams) {
  try {
    const { lessonId } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ notes: [] });
    }

    const access = await resolveLessonAccess(session, lessonId);
    if (!access.ok) {
      return NextResponse.json({ error: access.error }, { status: access.status });
    }

    const notes = await prisma.lessonNote.findMany({
      where: { userId: session.user.id, lessonId },
      orderBy: [{ timestampSec: "asc" }, { createdAt: "desc" }],
    });

    return NextResponse.json({
      notes: notes.map((n) => ({
        id: n.id,
        lessonId: n.lessonId,
        content: n.content,
        timestampSec: n.timestampSec,
        createdAt: n.createdAt.toISOString(),
        updatedAt: n.updatedAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("GET lesson notes error:", error);
    return NextResponse.json({ error: "Failed to load notes" }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: LessonParams) {
  try {
    const { lessonId } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Please sign in to save notes" }, { status: 401 });
    }

    const access = await resolveLessonAccess(session, lessonId);
    if (!access.ok) {
      return NextResponse.json({ error: access.error }, { status: access.status });
    }

    const body = await req.json().catch(() => ({}));
    const parsed = noteCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.errors[0]?.message || "Invalid note" }, { status: 400 });
    }

    const note = await prisma.lessonNote.create({
      data: {
        userId: session.user.id,
        lessonId,
        content: parsed.data.content,
        timestampSec: parsed.data.timestampSec ?? null,
      },
    });

    return NextResponse.json(
      {
        note: {
          id: note.id,
          lessonId: note.lessonId,
          content: note.content,
          timestampSec: note.timestampSec,
          createdAt: note.createdAt.toISOString(),
          updatedAt: note.updatedAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST lesson note error:", error);
    return NextResponse.json({ error: "Failed to save note" }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: NoteParams) {
  try {
    const { lessonId, noteId } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const deleted = await prisma.lessonNote.deleteMany({
      where: { id: noteId, lessonId, userId: session.user.id },
    });

    if (deleted.count === 0) {
      return NextResponse.json({ error: "Note not found" }, { status: 404 });
    }

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE lesson note error:", error);
    return NextResponse.json({ error: "Failed to delete note" }, { status: 500 });
  }
}
