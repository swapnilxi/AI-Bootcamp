"use client";

import { ArrowUpRight } from "lucide-react";
import { CompanyPill } from "@/components/learning/primitives";
import { Button } from "@/components/ui/Button";
import { useCompanySimulations } from "@/lib/simulationStore";

const previews = [
  { company: "Microsoft", focus: "Copilot workflows and Azure AI Search" },
  { company: "Apple", focus: "On-device intelligence and spatial AI" },
] as const;

export function SimulationPreview() {
  const { allProjects } = useCompanySimulations();
  return (
    <section
      id="company-simulations"
      aria-labelledby="company-simulations-title"
      className="relative grid min-w-0 scroll-mt-28 gap-5 overflow-hidden rounded-3xl border border-cream/15 bg-gradient-to-b from-[rgb(var(--card-glass-top-rgb-ch))] to-[rgb(var(--card-glass-bottom-rgb-ch))] p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:items-center lg:gap-9"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(249,115,22,0.48),transparent)]" />
      <div className="space-y-3">
        <h2 id="company-simulations-title" className="font-serif text-3xl text-cream sm:text-4xl">Company simulations</h2>
        <p className="max-w-[50ch] text-sm leading-relaxed text-text-muted">
          Practice production AI engineering through project briefs modeled on Microsoft and Apple toolchains.
        </p>
        <Button href="/paths/company-simulation" variant="secondary" size="sm" className="gap-2">
          Browse engineering briefs <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
      <ul className="divide-y divide-black-line rounded-2xl border border-black-line bg-black-raised/70 px-4 sm:px-5">
        {previews.map(({ company, focus }) => {
          const count = allProjects.filter((project) => project.company === company).length;
          return (
            <li key={company} className="space-y-2 py-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CompanyPill company={company} />
                <span className="text-xs tabular-nums text-text-muted">{count} {count === 1 ? "brief" : "briefs"}</span>
              </div>
              <p className="text-sm text-text-muted">{focus}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
