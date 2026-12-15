import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { DifficultyPill, MetaPill } from "@/components/learning/primitives";
import { LabBench, type LabParameter } from "@/components/learning/LabBench";
import { LmsWorkspaceShell, type LmsSidebarSection } from "@/features/lms";

export const dynamic = "force-dynamic";

interface Step {
  title: string;
  detail: string;
}

export default async function LmsLabWorkspacePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const lab = await prisma.lab.findUnique({ where: { slug } });
  if (!lab) notFound();

  const steps = lab.steps as unknown as Step[];
  const objectives = lab.objectives as string[];

  const sections: LmsSidebarSection[] = [
    {
      id: "lab-steps",
      title: "Guided Lab Steps",
      items: [
        {
          id: "bench",
          label: "Interactive Sandbox",
          sublabel: `${lab.estimatedMinutes} min hands-on`,
          href: `/lms/lab/${slug}`,
        },
        ...steps.map((s, i) => ({
          id: `step-${i}`,
          label: `${i + 1}. ${s.title}`,
          sublabel: s.detail,
          href: `/lms/lab/${slug}#lab-bench`,
        })),
      ],
    },
  ];

  return (
    <LmsWorkspaceShell
      backHref="/labs"
      backLabel="AI Labs"
      eyebrow={`LMS Lab · ${lab.kind.replace("_", "-")}`}
      title={lab.title}
      sidebarTitle="Lab Guide"
      sections={sections}
      activeItemId="bench"
      badges={
        <div className="hidden md:flex items-center gap-2">
          <DifficultyPill level={lab.difficulty} />
          <MetaPill>{lab.estimatedMinutes}m</MetaPill>
        </div>
      }
    >
      <div className="rounded-2xl border border-white/[0.08] bg-[#141210] p-6 space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-orange">
          Hands-On Experiment
        </p>
        <h2 className="font-serif text-2xl sm:text-3xl text-cream">{lab.title}</h2>
        <p className="text-sm leading-relaxed text-text-muted">{lab.description}</p>
      </div>

      <div id="lab-bench">
        <LabBench
          parameters={lab.parameters as unknown as LabParameter[]}
          steps={steps}
          labTitle={lab.title}
        />
      </div>

      <section className="rounded-2xl border border-white/[0.08] bg-[#141210] p-6 space-y-3">
        <h3 className="font-serif text-xl text-cream">Learning Objectives</h3>
        <ul className="space-y-2">
          {objectives.map((o) => (
            <li key={o} className="flex gap-2.5 text-sm text-text-muted">
              <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-orange" />
              <span>{o}</span>
            </li>
          ))}
        </ul>
      </section>
    </LmsWorkspaceShell>
  );
}
