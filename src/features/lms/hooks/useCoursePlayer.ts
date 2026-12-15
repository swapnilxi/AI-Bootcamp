"use client";

import { useCallback, useEffect, useState } from "react";
import { LMS_ROUTES } from "../routes";
import type { LmsCoursePlayerData } from "../types";

export function useCoursePlayer(courseId: string, lessonId?: string | null, initialData?: LmsCoursePlayerData) {
  const [data, setData] = useState<LmsCoursePlayerData | null>(initialData ?? null);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (targetLessonId?: string | null) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(LMS_ROUTES.player(courseId, targetLessonId ?? undefined));
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(body.error || "Could not load course");
        }
        setData(body);
      } catch (err) {
        setError((err as Error).message || "Failed to load course");
      } finally {
        setLoading(false);
      }
    },
    [courseId]
  );

  useEffect(() => {
    if (!initialData) {
      load(lessonId);
    }
  }, [initialData, lessonId, load]);

  return { data, setData, loading, error, reload: load };
}
