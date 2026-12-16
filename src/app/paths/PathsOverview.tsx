import Link from "next/link";
import { ArrowDown, ArrowUpRight, Clock3 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { PathItem } from "./PathCatalog";

export function PathsOverview({ paths }: { paths: PathItem[] }) {
  const preview = paths.slice(0, 3);
  const longest = Math.max(1, ...preview.map((path) => path.estimatedWeeks));
  return (
    <section
      aria-labelledby="paths-title"
      className="page-enter relative isolate overflow-hidden rounded-3xl border border-cream/15 bg-[radial-gradient(ellipse_at_top_right,rgba(249,115,22,0.14),transparent_55%),linear-gradient(180deg,rgb(var(--card-glass-top-rgb-ch)),rgb(var(--card-glass-bottom-rgb-ch)))] px-5 py-7 sm:p-9 lg:p-12"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent_5%,rgba(249,115,22,0.64)_48%,transparent_95%)]" />
      <div className={preview.length ? "grid min-w-0 gap-7 lg:grid-cols-[minmax(0,1.18fr)_minmax(0,1fr)] lg:items-start lg:gap-11" : "max-w-2xl"}>
        <div className="min-w-0">
          <h1 id="paths-title" className="max-w-[13ch] font-serif text-[clamp(2.85rem,5vw,5.2rem)] leading-[0.94] tracking-tight text-cream">
            Find your AI career path
          </h1>
          <p className="mt-4 max-w-[48ch] text-sm leading-relaxed text-text-muted sm:text-base">
            Compare paths by skill level, time commitment, and what you’ll be able to build.
          </p>

          <div className="mt-6 flex flex-wrap gap-2.5">
            {paths.length > 0 && (
              <Button href="#learning-paths" size="sm" className="w-full gap-2 min-[410px]:w-auto">
                Browse paths <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </Button>
            )}
            <Button
              href="#company-simulations"
              variant={paths.length ? "secondary" : "primary"}
              size="sm"
              className="w-full min-[410px]:w-auto"
            >
              Company simulations
            </Button>
          </div>
        </div>

        {preview.length > 0 && (
          <div role="group" aria-labelledby="paths-comparison-title" className="min-w-0 rounded-2xl border border-black-line bg-black-raised/70 p-4 sm:p-5">
            <div className="flex items-center gap-2 border-b border-black-line pb-3">
              <Clock3 className="h-4 w-4 shrink-0 text-orange" aria-hidden="true" />
              <p id="paths-comparison-title" className="text-[11px] font-semibold uppercase tracking-widest text-text-muted">Estimated time by path</p>
            </div>
            <ul className="divide-y divide-black-line">
              {preview.map((path) => (
                <li key={path.id}>
                  <Link href={`/lms/paths/${path.slug}`} className="group block rounded-lg px-1 py-3 focus-visible:outline focus-visible:outline-orange">
                    <div className="flex items-start justify-between gap-3 text-sm">
                      <span className="min-w-0 font-medium text-cream decoration-orange/60 underline-offset-4 group-hover:underline">{path.title}</span>
                      <span className="flex shrink-0 items-center gap-1.5 text-xs tabular-nums text-text-muted">
                        {path.estimatedWeeks} wk
                        <ArrowUpRight className="h-3.5 w-3.5 text-orange" aria-hidden="true" />
                      </span>
                    </div>
                    <div aria-hidden="true" className="mt-2 h-1 overflow-hidden rounded-full bg-cream/10">
                      <div className="h-full rounded-full bg-gradient-to-r from-orange/60 to-orange" style={{ width: `${path.estimatedWeeks / longest * 100}%` }} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
