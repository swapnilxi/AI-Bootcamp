import { ViewerSkeleton } from "@/features/lms/components/LmsLoading";

export default function Loading() {
  return <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6">
    <ViewerSkeleton className="min-h-36" />
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"><ViewerSkeleton /><ViewerSkeleton /><ViewerSkeleton /></div>
  </div>;
}
