"use client";

import Link from "next/link";
import { panel, primary, secondary } from "@/features/lms/components/workspaceStyles";

export default function LmsError({ reset }: { reset: () => void }) {
  return <section className={`${panel} mx-auto my-12 w-[calc(100%-2rem)] max-w-xl space-y-4`}>
    <h1 className="font-serif text-3xl text-cream">Learning workspace unavailable</h1>
    <p role="alert" className="text-sm text-text-muted">The workspace couldn’t load. Try again to reconnect.</p>
    <div className="flex flex-wrap gap-3"><button type="button" className={primary} onClick={reset}>Try again</button><Link href="/lms" className={secondary}>My Learning</Link></div>
  </section>;
}
