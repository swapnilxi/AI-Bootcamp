# LMS Feature (`src/features/lms`)

End-to-end, modular Learning Management System inspired by Udemy, Graphy, and TagMango.

## Structure

```
src/features/lms/
  index.ts             Public client-safe exports (components, hooks, schemas, types, routes)
  server/index.ts      Public server-only exports (access, portal loaders)
  types.ts             Prisma-independent API & UI shapes
  routes.ts            Central LMS_ROUTES URL map
  schemas/lms.ts       Shared Zod validation schemas
  hooks/               Client hooks (useLmsPortal, useCoursePlayer)
  components/          Modular LMS portal, player, studio, certificate & moved lesson components
  server/
    access.ts          Reuses courses access rules for enrolled/preview learners & creators
    portal.ts          Aggregates portal, player, and analytics payloads
    routes/            Modular Next.js route handlers mounted by src/app/api/lms/**
```

## Components Moved into LMS

- `LessonViewer.tsx` (moved from `src/components/lessons/`)
- `InteractivityPicker.tsx` (moved from `src/components/lessons/`)
- `SwipeDeck.tsx` (moved from `src/components/lessons/`)
- `LessonAiPanel.tsx` (moved from `src/components/ai/`)

## Reused Platform Modules

- `@/features/courses/server` (`getClassAccess`, `hasClassEntitlement`, `notifyIfCourseCompleted`)
- `@/lib/prisma`, `@/lib/auth`, `@/lib/roles`, `@/lib/notify/dispatch`, `@/lib/learning/progress`
- `@/components/learning/primitives`, `@/components/ui/*`
