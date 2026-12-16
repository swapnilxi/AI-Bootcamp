"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { CompanyPill, DifficultyPill, MetaPill } from "@/components/learning/primitives";
import type { CompanySimulationProject } from "@/data/companySimulations";
import { useSimulationProject } from "@/lib/simulationStore";
import { lmsLinks } from "../links";
import { type WorkSummary } from "../work";
import { LmsResourceViewer } from "./LmsResourceViewer";
import { LmsWorkspaceShell } from "./LmsWorkspaceShell";
import { WorkSubmission } from "./WorkSubmission";
import { field, label, panel, primary, secondary } from "./workspaceStyles";

const stageInfo = {
  REQUIREMENTS: { title: "Requirements", skill: "Requirements analysis" },
  ARCHITECTURE: { title: "Architecture", skill: "Systems design" },
  IMPLEMENTATION: { title: "Implementation", skill: "Engineering implementation" },
  TESTING: { title: "Testing", skill: "Verification and evaluation" },
  DEPLOYMENT: { title: "Deployment", skill: "Production readiness" },
};

export function LmsSimulationWorkspace({ simulation, activeId, work, signedIn }: {
  simulation: CompanySimulationProject; activeId: string; work: Record<string, WorkSummary | null>; signedIn: boolean;
}) {
  const { project, toggleTask, updateNotes } = useSimulationProject(simulation.slug);
  const data = project && (!signedIn || project.started !== undefined) ? project : simulation;
  const completedTasks = data.tasks.filter((task) => task.completed);
  const completed = completedTasks.length;
  const total = data.tasks.length;
  const progressPct = total ? Math.floor(completed / total * 100) : 0;
  const active = data.tasks.find((task) => task.id === activeId);
  const next = data.tasks.find((task) => !task.completed);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const base = lmsLinks.simulation(data.slug);
  const sections = Object.entries(stageInfo).flatMap(([stage, meta]) => {
    const items = data.tasks.filter((task) => task.stage === stage).map((task) => ({ id: task.id, label: task.title, href: lmsLinks.simulation(data.slug, task.id), completed: task.completed }));
    return items.length ? [{ id: stage, title: meta.title, items }] : [];
  });
  const href = next ? lmsLinks.simulation(data.slug, next.id) : lmsLinks.simulation(data.slug, "summary");

  async function notes(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const saved = await updateNotes(String(new FormData(event.currentTarget).get("notes") ?? ""));
    setMessage(saved ? "Notes saved." : "");
    if (!saved) setError("Unable to save your notes.");
    setBusy(false);
  }

  return <LmsWorkspaceShell backHref="/lms" backLabel="My Learning" eyebrow="Company simulation" title={data.title}
    activeItemId={activeId} sidebarTitle="Workday agenda" progressPct={progressPct} progressLabel={`${completed}/${total} tasks`}
    trackActivity sections={[{ id: "brief", title: "Workday", items: [{ id: "brief", label: "Company briefing", href: base }, { id: "summary", label: "Skills summary", href: lmsLinks.simulation(data.slug, "summary") }] }, ...sections]}>
    {activeId === "brief" && <>
      <section className={`${panel} space-y-4 bg-[linear-gradient(180deg,#181614_0%,#0E0D0C_100%)]`}>
        <div className="flex flex-wrap gap-2"><CompanyPill company={data.company} /><DifficultyPill level={data.difficulty} /><MetaPill>{data.estimatedHours} hours</MetaPill></div>
        <h2 className="font-serif text-3xl text-cream">Your briefing at {data.company}</h2>
        <p className="text-sm text-orange">Your role · AI engineer</p>
        <p className="text-sm leading-relaxed text-text-muted">{data.businessContext}</p>
        <p className="text-sm leading-relaxed text-cream">{data.problemStatement}</p>
        <Link className={primary} href={href}>{next ? (completed ? "Continue workday" : "Open first task") : "View skills summary"}<ArrowRight className="h-4 w-4" /></Link>
      </section>
      <LmsResourceViewer title="Engineering brief" filename={`${data.slug}-engineering-brief.md`} sections={[{ title: "Architecture", content: data.architecture }, { title: "Requirements", content: data.requirements.join("\n") }, { title: "Tooling", content: data.techStack.join(" · ") }]} links={data.starterRepoUrl ? [{ title: "Starter repository", href: data.starterRepoUrl }] : []} />
      <section className={`${panel} space-y-3`}><h2 className="font-serif text-2xl text-cream">Engineering notes</h2><form onSubmit={notes} className="space-y-3"><label className={label}><span>Notes</span><textarea key={data.notes ?? ""} defaultValue={data.notes ?? ""} name="notes" className={field} maxLength={50_000} rows={4} /></label><button className={secondary} type="submit" disabled={busy}>Save notes</button></form>{message && <p role="status" className="text-sm text-emerald-300">{message}</p>}{error && <p role="alert" className="text-sm text-red-300">{error}</p>}</section>
    </>}
    {active && <>
      <section className={`${panel} space-y-4`}>
        <div className="flex flex-wrap gap-2"><CompanyPill company={data.company} /><MetaPill>{stageInfo[active.stage].title}</MetaPill>{active.completed && <MetaPill>Completed</MetaPill>}</div>
        <h2 className="font-serif text-3xl text-cream">{active.title}</h2>
        <LmsResourceViewer title="Task briefing" filename={`${active.id}-brief.md`} sections={[{ title: "Assignment", content: active.detail }, { title: "System context", content: data.architecture }, { title: "Evidence to submit", content: `Include the artifact for this task and describe the decision, implementation, or result that demonstrates ${stageInfo[active.stage].skill.toLowerCase()}.` }]} links={data.starterRepoUrl ? [{ title: "Starter repository", href: data.starterRepoUrl }] : []} />
        {!work[active.id]?.submittedAt && <button className={secondary} type="button" disabled={busy} aria-pressed={!!active.completed} onClick={async () => {
          setBusy(true);
          setError("");
          if (!await toggleTask(active.id)) setError("Unable to save task completion.");
          setBusy(false);
        }}>{active.completed ? "Reopen task" : "Mark task complete"}</button>}
        {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      </section>
      <WorkSubmission kind="simulation" slug={data.slug} taskId={active.id} work={work[active.id] ?? null} signedIn={signedIn} returnHref={lmsLinks.simulation(data.slug, active.id)} />
      <div className="flex flex-wrap gap-3"><Link className={secondary} href={base}>Company briefing</Link>{next && next.id !== active.id && <Link className={secondary} href={href}>Next unfinished task</Link>}<Link className={secondary} href={lmsLinks.simulation(data.slug, "summary")}>Skills summary</Link></div>
    </>}
    {activeId === "summary" && <section className={`${panel} space-y-5`}>
      <h2 className="font-serif text-3xl text-cream">Skills demonstrated</h2>
      <p className="text-sm text-text-muted">{completed} of {total} tasks complete. Submitted work is listed below.</p>
      <ul className="space-y-3">{data.tasks.filter((task) => work[task.id]?.submittedAt).map((task) => <li className="flex items-start gap-3" key={task.id}><CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-orange" /><div><h3 className="font-medium text-cream">{stageInfo[task.stage].skill}</h3><Link className="text-sm text-orange hover:underline" href={lmsLinks.simulation(data.slug, task.id)}>{task.title}</Link><p className="whitespace-pre-wrap text-sm text-text-muted">{work[task.id]?.feedback ?? "Awaiting mentor feedback"}</p></div></li>)}</ul>
      {!Object.values(work).some((row) => row?.submittedAt) && <p className="text-sm text-text-muted">Submit a task artifact to add evidence to this summary.</p>}
      {next && <Link className={primary} href={href}>Continue workday</Link>}
    </section>}
  </LmsWorkspaceShell>;
}
