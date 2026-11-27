import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ChangeEvent,
  type DragEvent,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Loader2,
  Star,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  IMAGE_ACCEPT_ATTRIBUTE,
  MAX_LISTING_IMAGES,
  MIN_LISTING_IMAGES,
  compressImage,
  isSupportedImage,
} from "@/lib/imageCompression";
import { cn } from "@/lib/utils";

const REORDER_MIME = "application/x-listing-image-reorder";

export type ImageUploadItem = {
  id: string;
  file: File;
};

type ImageUploaderProps = {
  items: ImageUploadItem[];
  onChange: (items: ImageUploadItem[]) => void;
  maxCount?: number;
  minCount?: number;
  disabled?: boolean;
  isUploading?: boolean;
  uploadProgress?: number;
  label?: string;
  className?: string;
};

type PreviewUrlEntry = { url: string; refs: number };

const previewUrlCache = new Map<File, PreviewUrlEntry>();
const previewUrlListeners = new Set<() => void>();

function notifyPreviewUrlListeners(): void {
  for (const listener of previewUrlListeners) {
    listener();
  }
}

function subscribePreviewUrls(listener: () => void): () => void {
  previewUrlListeners.add(listener);

  return () => {
    previewUrlListeners.delete(listener);
  };
}

function acquirePreviewUrl(file: File): string {
  const existing = previewUrlCache.get(file);

  if (existing) {
    existing.refs += 1;
    notifyPreviewUrlListeners();
    return existing.url;
  }

  const url = URL.createObjectURL(file);
  previewUrlCache.set(file, { url, refs: 1 });
  notifyPreviewUrlListeners();
  return url;
}

function releasePreviewUrl(file: File): void {
  const existing = previewUrlCache.get(file);

  if (!existing) {
    return;
  }

  existing.refs -= 1;

  if (existing.refs <= 0) {
    URL.revokeObjectURL(existing.url);
    previewUrlCache.delete(file);
  }

  notifyPreviewUrlListeners();
}

function usePreviewUrl(file: File): string | null {
  const getSnapshot = useCallback(
    () => previewUrlCache.get(file)?.url ?? null,
    [file],
  );

  const url = useSyncExternalStore(
    subscribePreviewUrls,
    getSnapshot,
    getSnapshot,
  );

  useEffect(() => {
    acquirePreviewUrl(file);

    return () => releasePreviewUrl(file);
  }, [file]);

  return url;
}

type ImageThumbProps = {
  item: ImageUploadItem;
  index: number;
  total: number;
  isCover: boolean;
  showOrderControls: boolean;
  disabled: boolean;
  isDragging: boolean;
  onRemove: (index: number) => void;
  onMakeCover: (index: number) => void;
  onMove: (index: number, direction: -1 | 1) => void;
  onDragStart: (index: number) => void;
  onDragEnter: (index: number) => void;
  onDragEnd: () => void;
};

const iconButtonClass =
  "flex size-7 items-center justify-center rounded-full bg-black/45 text-white transition-colors hover:bg-black/70 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80";

function ImageThumb({
  item,
  index,
  total,
  isCover,
  showOrderControls,
  disabled,
  isDragging,
  onRemove,
  onMakeCover,
  onMove,
  onDragStart,
  onDragEnter,
  onDragEnd,
}: ImageThumbProps) {
  const previewUrl = usePreviewUrl(item.file);

  return (
    <li
      draggable={!disabled}
      onDragStart={(event: DragEvent<HTMLLIElement>) => {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData(REORDER_MIME, String(index));
        onDragStart(index);
      }}
      onDragOver={(event) => {
        if (event.dataTransfer.types.includes(REORDER_MIME)) {
          event.preventDefault();
        }
      }}
      onDragEnter={(event) => {
        if (event.dataTransfer.types.includes(REORDER_MIME)) {
          event.preventDefault();
          onDragEnter(index);
        }
      }}
      onDragEnd={onDragEnd}
      className={cn(
        "group relative aspect-square overflow-hidden rounded-[14px] border border-[#EDE4D8] bg-muted/40",
        !disabled && "cursor-grab active:cursor-grabbing",
        isDragging && "ring-2 ring-primary",
      )}
    >
      {previewUrl ? (
        <img
          src={previewUrl}
          alt={`Фото ${index + 1}`}
          draggable={false}
          className="size-full object-cover"
        />
      ) : (
        <div className="flex size-full items-center justify-center text-muted-foreground">
          <Loader2 className="size-5 animate-spin" />
        </div>
      )}

      {showOrderControls && isCover && (
        <span className="absolute top-1.5 left-1.5 rounded-full bg-button-green px-2 py-0.5 text-[11px] font-semibold text-button-green-foreground shadow">
          Обложка
        </span>
      )}

      {showOrderControls ? (
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-gradient-to-t from-black/65 to-transparent p-1.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
          {!isCover && (
            <button
              type="button"
              aria-label="Сделать главной"
              disabled={disabled}
              onClick={() => onMakeCover(index)}
              className={iconButtonClass}
            >
              <Star className="size-4" />
            </button>
          )}
          <button
            type="button"
            aria-label="Переместить влево"
            disabled={disabled || index === 0}
            onClick={() => onMove(index, -1)}
            className={iconButtonClass}
          >
            <ArrowLeft className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Переместить вправо"
            disabled={disabled || index === total - 1}
            onClick={() => onMove(index, 1)}
            className={iconButtonClass}
          >
            <ArrowRight className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Удалить фото"
            disabled={disabled}
            onClick={() => onRemove(index)}
            className={cn(iconButtonClass, "hover:bg-destructive")}
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          aria-label="Удалить фото"
          disabled={disabled}
          onClick={() => onRemove(index)}
          className={cn(
            iconButtonClass,
            "absolute top-1.5 right-1.5 hover:bg-destructive",
          )}
        >
          <Trash2 className="size-4" />
        </button>
      )}
    </li>
  );
}

function ImageUploader({
  items,
  onChange,
  maxCount = MAX_LISTING_IMAGES,
  minCount = MIN_LISTING_IMAGES,
  disabled = false,
  isUploading = false,
  uploadProgress = 0,
  label,
  className,
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const isMultiple = maxCount > 1;
  const canAddMore = items.length < maxCount;

  const addFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const incoming = Array.from(fileList).filter(isSupportedImage);

      if (incoming.length === 0) {
        setError("Можно загрузить только изображения (JPG, PNG, WebP).");
        return;
      }

      const available = maxCount - items.length;

      if (available <= 0) {
        setError(`Можно загрузить не больше ${maxCount} фото.`);
        return;
      }

      const accepted = incoming.slice(0, available);
      setError(
        incoming.length > available
          ? `Можно загрузить не больше ${maxCount} фото — лишние файлы пропущены.`
          : null,
      );

      setIsProcessing(true);

      try {
        const compressed = await Promise.all(
          accepted.map(async (file) => ({
            id: crypto.randomUUID(),
            file: await compressImage(file),
          })),
        );

        onChange([...items, ...compressed]);
      } finally {
        setIsProcessing(false);
      }
    },
    [items, maxCount, onChange],
  );

  const openPicker = () => inputRef.current?.click();

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;

    if (files && files.length > 0) {
      void addFiles(files);
    }

    event.target.value = "";
  };

  const handleZoneDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (disabled || !canAddMore) {
      return;
    }

    if (event.dataTransfer.types.includes("Files")) {
      event.preventDefault();
      setIsDragOver(true);
    }
  };

  const handleZoneDragLeave = () => setIsDragOver(false);

  const handleZoneDrop = (event: DragEvent<HTMLDivElement>) => {
    if (disabled || !canAddMore) {
      return;
    }

    if (!event.dataTransfer.types.includes("Files")) {
      return;
    }

    event.preventDefault();
    setIsDragOver(false);
    void addFiles(event.dataTransfer.files);
  };

  const removeAt = (index: number) => {
    onChange(items.filter((_, itemIndex) => itemIndex !== index));
  };

  const makeCover = (index: number) => {
    if (index <= 0) {
      return;
    }

    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.unshift(moved);
    onChange(next);
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;

    if (target < 0 || target >= items.length) {
      return;
    }

    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const reorderTo = (from: number, to: number) => {
    if (
      from === to ||
      from < 0 ||
      to < 0 ||
      from >= items.length ||
      to >= items.length
    ) {
      return;
    }

    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };

  const handleDragStart = (index: number) => setDragIndex(index);

  const handleDragEnter = (index: number) => {
    if (dragIndex === null || dragIndex === index) {
      return;
    }

    reorderTo(dragIndex, index);
    setDragIndex(index);
  };

  const handleDragEnd = () => setDragIndex(null);

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-foreground">
          {label ?? (isMultiple ? "Фото объявления" : "Фото")}
        </span>
        <span className="text-xs text-muted-foreground">
          {items.length}/{maxCount}
        </span>
      </div>

      <div
        onDragOver={handleZoneDragOver}
        onDragLeave={handleZoneDragLeave}
        onDrop={handleZoneDrop}
        className={cn(
          "flex flex-col items-center justify-center gap-2 rounded-[20px] border-2 border-dashed border-[#D9CBB8] bg-[#FBF6EE] px-4 py-6 text-center transition-colors",
          isDragOver && "border-primary bg-primary/5",
          (disabled || !canAddMore) && "opacity-60",
        )}
      >
        <ImagePlus className="size-7 text-muted-foreground" />
        <p className="text-sm font-medium text-foreground">
          {canAddMore ? "Перетащите фото сюда" : "Достигнут лимит фото"}
        </p>
        <p className="text-xs text-muted-foreground">
          JPG, PNG или WebP. Сжатие выполняется на устройстве.
        </p>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={openPicker}
          disabled={disabled || !canAddMore}
          className="mt-1"
        >
          Выбрать файлы
        </Button>

        <input
          ref={inputRef}
          type="file"
          accept={IMAGE_ACCEPT_ATTRIBUTE}
          multiple={isMultiple}
          className="sr-only"
          disabled={disabled || !canAddMore}
          onChange={handleInputChange}
        />
      </div>

      {isMultiple && minCount > 0 && (
        <p className="text-xs text-muted-foreground">
          От {minCount} до {maxCount} фото. Первое фото — обложка; перетащите
          фото, чтобы изменить порядок.
        </p>
      )}

      {isProcessing && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Сжимаем изображения…
        </p>
      )}

      {isUploading && (
        <div className="flex items-center gap-2">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{
                width: `${Math.min(100, Math.max(0, uploadProgress))}%`,
              }}
            />
          </div>
          <span className="w-10 shrink-0 text-right text-xs text-muted-foreground">
            {Math.round(uploadProgress)}%
          </span>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {items.length > 0 && (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
          {items.map((item, index) => (
            <ImageThumb
              key={item.id}
              item={item}
              index={index}
              total={items.length}
              isCover={index === 0}
              showOrderControls={isMultiple}
              disabled={disabled}
              isDragging={dragIndex === index}
              onRemove={removeAt}
              onMakeCover={makeCover}
              onMove={moveItem}
              onDragStart={handleDragStart}
              onDragEnter={handleDragEnter}
              onDragEnd={handleDragEnd}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

export { ImageUploader };
export type { ImageUploaderProps };
