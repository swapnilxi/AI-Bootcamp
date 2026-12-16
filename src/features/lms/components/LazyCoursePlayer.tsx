"use client";

import dynamic from "next/dynamic";
import { CoursePlayerSkeleton } from "./LmsLoading";

export const LazyCoursePlayer = dynamic(() => import("./LmsCoursePlayer").then((module) => module.LmsCoursePlayer), {
  loading: CoursePlayerSkeleton,
});
