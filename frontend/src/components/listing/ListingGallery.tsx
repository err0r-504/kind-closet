import { useRef, useState } from "react";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

const VISIBLE_THUMBNAILS = 5;

type ListingGalleryProps = {
  images: string[];
  alt: string;
  className?: string;
};

function ListingGallery({ images, alt, className }: ListingGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const stripRef = useRef<HTMLDivElement>(null);

  const activeImage = images[activeIndex] ?? images[0];
  const isScrollable = images.length > VISIBLE_THUMBNAILS;

  function scrollStrip(direction: -1 | 1) {
    stripRef.current?.scrollBy({
      left: direction * VISIBLE_THUMBNAILS * 56,
      behavior: "smooth",
    });
  }

  return (
    <div className={cn("flex w-full flex-col gap-2", className)}>
      <div className="aspect-square w-full overflow-hidden rounded-[20px] border border-[#EDE4D8] bg-muted/40">
        <img src={activeImage} alt={alt} className="size-full object-cover" />
      </div>

      <div className="flex items-center gap-2">
        {isScrollable && (
          <button
            type="button"
            aria-label="Предыдущие фото"
            onClick={() => scrollStrip(-1)}
            className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-black/5"
          >
            <ChevronLeft className="size-5" />
          </button>
        )}

        <div
          ref={stripRef}
          className="flex flex-1 gap-2 overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {images.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Показать фото ${index + 1}`}
              aria-current={index === activeIndex}
              className={cn(
                "size-12 shrink-0 overflow-hidden rounded-[10px] border-2 transition-colors",
                index === activeIndex
                  ? "border-[#8C8C8C]"
                  : "border-transparent",
              )}
            >
              <img
                src={image}
                alt=""
                aria-hidden
                className="size-full object-cover"
              />
            </button>
          ))}
        </div>

        {isScrollable && (
          <button
            type="button"
            aria-label="Следующие фото"
            onClick={() => scrollStrip(1)}
            className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-black/5"
          >
            <ChevronRight className="size-5" />
          </button>
        )}
      </div>
    </div>
  );
}

export { ListingGallery };
export type { ListingGalleryProps };
