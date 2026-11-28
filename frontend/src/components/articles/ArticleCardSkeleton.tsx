import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type ArticleCardSkeletonProps = {
  className?: string;
};

function ArticleCardSkeleton({ className }: ArticleCardSkeletonProps) {
  return (
    <div
      aria-hidden
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl border border-[#EDE4D8] bg-background shadow-[0px_4px_20px_rgba(0,0,0,0.1)]",
        className,
      )}
    >
      <Skeleton className="aspect-[16/10] w-full rounded-none" />

      <div className="flex flex-1 flex-col gap-2 p-4">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />

        <div className="flex gap-1.5 pt-1">
          <Skeleton className="h-6 w-16 rounded-4xl" />
          <Skeleton className="h-6 w-20 rounded-4xl" />
        </div>

        <div className="mt-auto pt-2">
          <Skeleton className="h-4 w-28" />
        </div>
      </div>
    </div>
  );
}

export { ArticleCardSkeleton };
export type { ArticleCardSkeletonProps };
