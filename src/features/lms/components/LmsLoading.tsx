import { Skeleton } from "@/components/ui/Skeleton";
import { panel } from "./workspaceStyles";

export function ViewerSkeleton({ className = "min-h-[24rem]" }: { className?: string }) {
  return <div className={`${panel} ${className}`} aria-busy="true" aria-label="Loading lesson content">
    <Skeleton className="mb-5 h-5 w-2/5 rounded-lg" />
    <Skeleton className="mb-3 h-3 w-4/5 rounded-lg" />
    <Skeleton className="h-3 w-3/5 rounded-lg" />
  </div>;
}

export function CoursePlayerSkeleton() {
  return <div className="mx-auto w-full max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 lg:px-8" aria-busy="true" aria-label="Loading course player">
    <div className={`${panel} flex min-h-20 items-center gap-4`}><Skeleton className="h-9 w-24 rounded-full" /><Skeleton className="h-6 w-2/5 rounded-lg" /></div>
    <div className="grid gap-6 lg:grid-cols-12"><div className="space-y-6 lg:col-span-8 xl:col-span-9"><ViewerSkeleton className="aspect-video" /><ViewerSkeleton className="min-h-36" /></div><ViewerSkeleton className="hidden lg:col-span-4 lg:block xl:col-span-3" /></div>
  </div>;
}
