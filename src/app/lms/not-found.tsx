import Link from "next/link";
import { panel, secondary } from "@/features/lms/components/workspaceStyles";

export default function MissingLearningItem() {
  return <section className={`${panel} mx-auto my-12 w-[calc(100%-2rem)] max-w-xl space-y-4`}>
    <h1 className="font-serif text-3xl text-cream">Learning item unavailable</h1>
    <p className="text-sm text-text-muted">This link may be out of date. Open your curriculum to choose another item.</p>
    <Link href="/lms" className={secondary}>My Learning</Link>
  </section>;
}
