import { Skeleton } from "@/components/ui/skeleton";

export function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-gutter-lg" aria-busy="true" aria-label="Memuat ringkasan">
      <div className="grid grid-cols-3 gap-gutter-sm md:gap-gutter-md xl:grid-cols-4">
        <Skeleton className="col-span-3 h-40 rounded-lg xl:col-span-1" />
        <Skeleton className="h-24 rounded-lg" />
        <Skeleton className="h-24 rounded-lg" />
        <Skeleton className="h-24 rounded-lg" />
      </div>
      <Skeleton className="h-64 rounded-lg" />
      <Skeleton className="h-64 rounded-lg" />
    </div>
  );
}
