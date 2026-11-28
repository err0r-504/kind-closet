import { CalendarDays } from "lucide-react";
import { Link } from "react-router";

import placeholderImage from "@/assets/images/placeholder-image.png";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type ArticleCardProps = {
  image?: string | null;
  title: string;
  description: string;
  date?: string | null;
  tags?: string[];
  href: string;
  className?: string;
};

function ArticleCard({
  image,
  title,
  description,
  date,
  tags = [],
  href,
  className,
}: ArticleCardProps) {
  return (
    <Link
      to={href}
      className={cn(
        "group/card flex flex-col overflow-hidden rounded-2xl border border-[#EDE4D8] bg-background shadow-[0px_4px_20px_rgba(0,0,0,0.1)] outline-none transition-transform duration-200 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-[#CDB894]",
        className,
      )}
    >
      <div className="aspect-[16/10] w-full overflow-hidden bg-muted/40">
        <img
          src={image || placeholderImage}
          alt={title}
          loading="lazy"
          className="size-full object-cover transition-transform duration-300 group-hover/card:scale-105"
        />
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="line-clamp-2 text-left text-base font-bold text-foreground">
          {title}
        </h3>
        <p className="line-clamp-2 text-left text-sm text-muted-foreground">
          {description}
        </p>

        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <Badge
                key={tag}
                variant="secondary"
                className="h-6 bg-[#EFE6DA] px-3 text-xs font-semibold text-foreground"
              >
                {tag}
              </Badge>
            ))}
          </div>
        )}

        {date && (
          <div className="mt-auto flex items-center gap-1.5 pt-2 text-xs font-semibold text-muted-foreground">
            <CalendarDays className="size-3.5" aria-hidden />
            {date}
          </div>
        )}
      </div>
    </Link>
  );
}

export { ArticleCard };
export type { ArticleCardProps };
