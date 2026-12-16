"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";

export function LearningActivity() {
  const { status } = useSession();
  useEffect(() => {
    if (status !== "authenticated") return;
    let activityAt = Date.now();
    let visibleSince = Date.now();
    const recordActivity = () => { activityAt = Date.now(); };
    const visibilityChanged = () => { visibleSince = Date.now(); recordActivity(); };
    const track = () => {
      const now = Date.now();
      if (document.hidden || now - visibleSince < 29_000) return;
      const playing = Array.from(document.querySelectorAll("video")).some((video) => !video.paused && !video.ended);
      if (playing || now - activityAt < 120_000) fetch("/api/lms/activity", { method: "POST" }).catch(() => {});
    };
    const timer = window.setInterval(track, 30_000);
    document.addEventListener("visibilitychange", visibilityChanged);
    window.addEventListener("pointerdown", recordActivity);
    window.addEventListener("keydown", recordActivity);
    window.addEventListener("scroll", recordActivity, { capture: true, passive: true });
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", visibilityChanged);
      window.removeEventListener("pointerdown", recordActivity);
      window.removeEventListener("keydown", recordActivity);
      window.removeEventListener("scroll", recordActivity, true);
    };
  }, [status]);
  return null;
}
