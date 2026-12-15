import { z } from "zod";

const safeHttpUrl = z
  .string()
  .trim()
  .url("Must be a valid URL")
  .refine((u) => /^https?:\/\//i.test(u), { message: "URL must use http:// or https://" });

export const moduleCreateSchema = z.object({
  title: z.string().trim().min(2, "Module title must be at least 2 characters").max(120),
  summary: z.string().trim().max(400).optional().nullable(),
});

export const moduleUpdateSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  summary: z.string().trim().max(400).optional().nullable(),
  order: z.coerce.number().int().min(0).optional(),
  lessonIds: z.array(z.string().min(1)).optional(),
});

export const lessonResourceSchema = z.object({
  title: z.string().trim().min(1, "Resource title is required").max(120),
  url: safeHttpUrl,
  kind: z.enum(["link", "repo", "pdf", "slides", "dataset", "docs"]).default("link"),
});

export const lessonResourcesUpdateSchema = z.object({
  resources: z.array(lessonResourceSchema).max(20),
});

export const noteCreateSchema = z.object({
  content: z.string().trim().min(1, "Note cannot be empty").max(4000),
  timestampSec: z.coerce.number().int().min(0).max(86400).optional().nullable(),
});

export const discussionCreateSchema = z.object({
  courseId: z.string().min(1),
  parentId: z.string().min(1).optional().nullable(),
  title: z.string().trim().min(3).max(160).optional().nullable(),
  body: z.string().trim().min(2, "Message is too short").max(4000),
});

export const discussionActionSchema = z.object({
  action: z.enum(["upvote", "markAnswered", "pin"]),
});

export const reviewCreateSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().nullable(),
  comment: z.string().trim().min(5, "Please share a few words in your review").max(2000),
});

export const announcementCreateSchema = z.object({
  title: z.string().trim().min(3, "Announcement title must be at least 3 characters").max(160),
  body: z.string().trim().min(5, "Announcement body must be at least 5 characters").max(4000),
});

export const quizAttemptSubmitSchema = z.object({
  questions: z
    .array(
      z.object({
        question: z.string(),
        options: z.array(z.string()),
        answerIndex: z.number().int().min(0),
        explanation: z.string(),
      })
    )
    .min(1)
    .max(20),
  answers: z.array(z.number().int().min(-1)).min(1).max(20),
});
