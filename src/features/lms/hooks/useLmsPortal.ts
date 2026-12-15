"use client";

import { useCallback, useEffect, useState } from "react";
import { LMS_ROUTES } from "../routes";
import type { LmsPortalData } from "../types";

export function useLmsPortal(initialData?: LmsPortalData) {
  const [data, setData] = useState<LmsPortalData | null>(initialData ?? null);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(LMS_ROUTES.portal);
      if (!res.ok) throw new Error("Failed to load LMS portal");
      const json: LmsPortalData = await res.json();
      setData(json);
    } catch (err) {
      setError((err as Error).message || "Could not load LMS portal");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialData) {
      refetch();
    }
  }, [initialData, refetch]);

  return { data, loading, error, refetch, setData };
}
