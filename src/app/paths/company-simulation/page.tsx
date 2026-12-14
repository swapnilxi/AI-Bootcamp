import React from "react";
import Link from "next/link";
import { PageHeader, MetaPill, CompanyPill } from "@/components/learning/primitives";
import { Button } from "@/components/ui/Button";
import { CompanySimulationGrid } from "@/components/learning/CompanySimulationCards";

export const metadata = {
  title: "Company Simulation | AI Bootcamp",
  description:
    "Simulate production AI engineering at Microsoft and Apple. Build enterprise Copilot workflows, Azure Hybrid RAG, on-device Apple Intelligence, and spatial visionOS agents.",
};

export default function CompanySimulationPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <PageHeader
        eyebrow="Company Simulation"
        title="Experience engineering inside Microsoft & Apple"
        lede="Work on real-world engineering problems modeled on production AI teams at Microsoft and Apple. Experience company-specific toolchains, privacy constraints, and enterprise architecture."
        actions={
          <div className="flex items-center gap-3">
            <Button href="/paths" variant="outline" size="md">
              ← All Paths
            </Button>
            <Button href="/projects?tab=simulation" variant="secondary" size="md">
              View in Projects Tab
            </Button>
          </div>
        }
      />

      {/* Company Overview Cards */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="relative overflow-hidden rounded-2xl border border-blue-500/30 bg-gradient-to-b from-[rgb(var(--card-glass-top-rgb-ch))] to-[rgb(var(--card-glass-bottom-rgb-ch))] p-6 space-y-3 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.12)] dark:shadow-[0_20px_50px_-15px_rgba(0,0,0,0.85)] hover:border-blue-500/50 transition-colors">
          <div className="absolute top-0 inset-x-0 h-px bg-[linear-gradient(90deg,transparent_10%,rgba(59,130,246,0.6)_50%,transparent_90%)] pointer-events-none" />
          <div className="flex items-center justify-between">
            <CompanyPill company="Microsoft" />
            <span className="text-xs text-text-muted">2 Production Projects</span>
          </div>
          <h2 className="font-heading text-lg font-semibold tracking-tight text-text leading-snug">Enterprise Copilot & Azure AI</h2>
          <p className="text-sm leading-relaxed text-text-muted">
            Simulate building within Microsoft 365 and Azure environments. Master Semantic Kernel, Microsoft Graph API integration, and enterprise-grade hybrid retrieval with Azure AI Search.
          </p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-sky-400/30 bg-gradient-to-b from-[rgb(var(--card-glass-top-rgb-ch))] to-[rgb(var(--card-glass-bottom-rgb-ch))] p-6 space-y-3 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.12)] dark:shadow-[0_20px_50px_-15px_rgba(0,0,0,0.85)] hover:border-sky-400/50 transition-colors">
          <div className="absolute top-0 inset-x-0 h-px bg-[linear-gradient(90deg,transparent_10%,rgba(56,189,248,0.6)_50%,transparent_90%)] pointer-events-none" />
          <div className="flex items-center justify-between">
            <CompanyPill company="Apple" />
            <span className="text-xs text-text-muted">2 On-Device Projects</span>
          </div>
          <h2 className="font-heading text-lg font-semibold tracking-tight text-text leading-snug">Apple Intelligence & Spatial Computing</h2>
          <p className="text-sm leading-relaxed text-text-muted">
            Simulate building on Apple platforms. Work with on-device CoreML quantization, App Intents schema routing, zero-telemetry privacy guarantees, and visionOS spatial perception agents.
          </p>
        </div>
      </div>

      {/* Main Filterable Projects Section */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-black-line pb-4">
          <div>
            <h2 className="font-serif text-2xl text-text">Simulation Engineering Briefs</h2>
            <p className="text-sm text-text-muted mt-1">
              Select a company to filter simulations, or work through them sequentially.
            </p>
          </div>
        </div>

        <CompanySimulationGrid showCompanyPicker={true} />
      </section>
    </div>
  );
}

