"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpen, CheckCircle2, Clock, FolderGit2, Lock } from "lucide-react";
import { DifficultyPill, MetaPill } from "@/components/learning/primitives";
import type { LmsPathData } from "../server/paths";
import { lmsLinks } from "../links";
import { LMS_ROUTES } from "../routes";
import { LmsWorkspaceShell } from "./LmsWorkspaceShell";
import { panel, primary } from "./workspaceStyles";

export function LmsPathWorkspace({ initialData: data }: { initialData: LmsPathData }) {
  const { path, next, courses, projects, milestones } = data;
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pathHref = lmsLinks.path(path.slug);

  async function continuePath() {
    if (!data.signedIn) {
      router.push(`/login?callbackUrl=${encodeURIComponent(pathHref)}`);
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (!data.isEnrolled) {
        const response = await fetch(`/api/lms/paths/${encodeURIComponent(path.slug)}/enroll`, { method: "POST" });
        if (!response.ok) throw new Error("The path could not be started. Try again.");
      }
      if (next?.autoEnroll) {
        const response = await fetch(LMS_ROUTES.enroll(next.id), { method: "POST" });
        router.push(response.ok ? next.playerHref : next.href);
      } else if (next) {
        router.push(next.href);
      } else {
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "The path could not be opened.");
    } finally {
      setBusy(false);
    }
  }

  const roadmap = [...courses.map((item) => ({ ...item, kind: "Course", Icon: BookOpen })), ...projects.map((item) => ({ ...item, kind: "Project", Icon: FolderGit2 }))];
  const complete = roadmap.filter((item) => item.isCompleted).length;
  const remaining = data.remainingMinutes >= 60 ? `${Math.floor(data.remainingMinutes / 60)}h ${data.remainingMinutes % 60}m` : `${data.remainingMinutes} min`;
  return (
    <LmsWorkspaceShell backHref="/lms" backLabel="My Learning" eyebrow="Learning path" title={path.title}
      progressPct={data.overallPct} progressLabel={`${data.overallPct}% complete`} activeItemId={next?.id ?? ""} sidebarTitle="Roadmap"
      sections={[{ id: "roadmap", title: "Courses and projects", items: roadmap.map((item) => ({ id: item.id, label: item.title, href: `#roadmap-${item.id}`, completed: item.isCompleted, sublabel: item.isUnlocked ? item.kind : "Locked" })) }]}
    >
      <section className="relative space-y-5 rounded-3xl border border-cream/15 bg-[linear-gradient(180deg,#181614_0%,#0E0D0C_100%)] p-6 sm:p-9">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(249,115,22,.6),transparent)]" />
        <div className="flex flex-wrap items-center gap-2"><DifficultyPill level={path.difficulty} /><MetaPill icon={<Clock className="h-3.5 w-3.5" />}>{remaining} estimated left</MetaPill><MetaPill>{complete} of {roadmap.length} complete</MetaPill></div>
        <p className="max-w-3xl text-base leading-relaxed text-text-muted">{path.description}</p>
        {path.outcome && <p className="text-sm text-cream">{path.outcome}</p>}
        {next && <button className={primary} type="button" onClick={continuePath} disabled={busy}>{busy ? "Opening…" : data.isEnrolled ? "Continue" : "Start path"}<ArrowRight className="h-4 w-4" /></button>}
        {next?.nextLesson && <p className="text-sm text-text-muted">Next lesson · {next.nextLesson}</p>}
        {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      </section>
      <section className="space-y-5" aria-labelledby="path-roadmap">
        <h2 id="path-roadmap" className="font-serif text-3xl text-cream">Path roadmap</h2>
        <ol className="ml-4 space-y-4 border-l border-cream/20 pl-6">
          {roadmap.map(({ Icon, ...item }) => {
            const status = item.isCompleted ? "Completed" : !item.isUnlocked ? "Locked" : item.isStarted ? "In progress" : "Unlocked";
            const Marker = item.isCompleted ? CheckCircle2 : !item.isUnlocked ? Lock : Icon;
            return (
              <li key={item.id} id={`roadmap-${item.id}`} className={`${panel} relative scroll-mt-28 ${item.id === next?.id ? "border-orange/55" : ""}`}>
                <Marker className="absolute -left-[2.1rem] top-6 h-4 w-4 bg-[#0C0B0A] text-orange" aria-hidden />
                <div className="flex flex-wrap gap-2"><MetaPill>{item.kind}</MetaPill><MetaPill>{status}</MetaPill>{item.id === next?.id && <MetaPill>Up next</MetaPill>}</div>
                <h3 className="mt-3 font-heading text-lg font-semibold tracking-tight text-gold-metal">{item.isUnlocked ? <Link className="hover:underline" href={"overviewHref" in item && typeof item.overviewHref === "string" ? item.overviewHref : item.href}>{item.title}</Link> : item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-text-muted">{item.description}</p>
              </li>
            );
          })}
        </ol>
      </section>
      {milestones.length > 0 && <section className={`${panel} space-y-4`}><h2 className="font-serif text-2xl text-cream">Milestones</h2><ul className="space-y-3">{milestones.map((milestone) => <li key={milestone.id}><h3 className="font-medium text-cream">{milestone.title}</h3><p className="text-sm text-text-muted">{milestone.summary}</p></li>)}</ul></section>}
    </LmsWorkspaceShell>
  );
}
