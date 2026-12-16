"use client";

import React, { useState } from "react";
import Link from "next/link";
import { lmsLinks } from "../links";
import { Award, Check, Copy, Download, ShieldCheck, ArrowLeft } from "lucide-react";

export interface CertificateViewProps {
  code: string;
  recipientName: string;
  courseTitle: string;
  courseId: string | null;
  courseSlug?: string | null;
  trackSlug?: string | null;
  difficulty: string | null;
  estimatedHours: number | null;
  instructorName: string | null;
  issuedAt: string;
}

export function LmsCertificateView({ cert }: { cert: CertificateViewProps }) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(new URL(lmsLinks.verification(cert.code), window.location.origin).href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      /* silent */
    }
  }

  return (
    <div className="mx-auto w-full min-w-0 max-w-4xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <Link
          href={cert.trackSlug ? lmsLinks.certification(cert.trackSlug) : lmsLinks.course(cert.courseSlug || cert.courseId || "")}
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-text-muted hover:text-orange transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          {cert.trackSlug ? "Back to track" : "Back to course"}
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={copyLink}
            className="inline-flex items-center gap-2 rounded-full border border-cream/20 bg-white/[0.02] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-cream hover:bg-cream/10 cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Link Copied" : "Share Verification Link"}
          </button>
          <a
            href={`/api/lms/certificates/${encodeURIComponent(cert.code)}/pdf`}
            download
            className="inline-flex items-center gap-2 rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A] shadow-[0_8px_24px_-8px_rgba(249,115,22,0.45)] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Download PDF
          </a>
        </div>
      </div>

      {/* Luxury Obsidian Certificate Frame */}
      <div className="relative overflow-hidden rounded-3xl border border-cream/25 bg-[linear-gradient(180deg,#181614_0%,#0C0B0A_100%)] p-8 sm:p-14 shadow-[0_32px_96px_-20px_rgba(0,0,0,0.95)]">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent_10%,rgba(249,115,22,0.7)_50%,transparent_90%)]" />
        <div className="pointer-events-none absolute inset-4 rounded-2xl border border-cream/10" />

        <div className="relative space-y-8 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-orange/35 bg-orange/10 px-4 py-1 text-[11px] font-semibold uppercase tracking-widest text-orange">
            <Award className="h-4 w-4" />
            {cert.trackSlug ? "AI Bootcamp · Exam Preparation Certificate" : "AI Bootcamp · Certificate of Completion"}
          </div>

          <div className="space-y-3">
            <p className="text-xs uppercase tracking-[0.25em] text-text-muted">This certifies that</p>
            <h1 className="font-serif text-4xl font-normal text-cream sm:text-5xl">
              {cert.recipientName}
            </h1>
            <p className="mx-auto max-w-xl text-sm leading-relaxed text-text-muted">
              {cert.trackSlug ? "has completed the AI Bootcamp requirements and assessment for" : "has completed the course requirements for"}
            </p>
          </div>

          <div className="mx-auto max-w-2xl rounded-2xl border border-cream/15 bg-white/[0.02] px-6 py-5">
            <h2 className="font-heading text-2xl font-semibold tracking-tight text-gold-metal">
              {cert.courseTitle}
            </h2>
            {cert.estimatedHours !== null && <p className="mt-1.5 text-xs uppercase tracking-widest text-text-muted">
              {cert.difficulty} · {cert.estimatedHours} hours
            </p>}
          </div>

          <div className="grid gap-6 border-t border-white/[0.08] pt-8 sm:grid-cols-3 text-left sm:text-center">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">Instructor</p>
              <p className="mt-1 text-sm font-medium text-cream">
                {cert.instructorName || "AI Bootcamp Faculty"}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">Issued Date</p>
              <p className="mt-1 text-sm font-medium text-cream">
                {new Date(cert.issuedAt).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">Verification ID</p>
              <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-xs text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
                {cert.code}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
