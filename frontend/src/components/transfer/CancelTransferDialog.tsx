import { Dialog } from "@base-ui/react/dialog";
import { X as XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

type CancelTransferDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  isPending?: boolean;
};

function CancelTransferDialog({
  open,
  onOpenChange,
  onConfirm,
  isPending = false,
}: CancelTransferDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[100] bg-[#333333]/80" />

        <Dialog.Viewport className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto p-4">
          <Dialog.Popup className="relative my-auto w-full max-w-[440px] rounded-[20px] bg-[#F7EFE4] p-5 shadow-[0px_20px_60px_rgba(0,0,0,0.35)] outline-none">
            <Dialog.Close
              aria-label="Закрыть"
              className="absolute top-3 right-3 z-20 flex size-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-[#CDB894] outline-none"
            >
              <XIcon className="size-5" />
            </Dialog.Close>

            <div className="flex flex-col gap-4">
              <Dialog.Title className="pr-8 text-xl leading-tight font-bold text-foreground">
                Отменить передачу?
              </Dialog.Title>

              <Dialog.Description className="text-sm leading-relaxed text-foreground/70">
                Передача будет отменена для обеих сторон. Действие нельзя
                отменить.
              </Dialog.Description>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                <Button
                  type="button"
                  variant="gray"
                  size="lg"
                  disabled={isPending}
                  onClick={() => onOpenChange(false)}
                  className="h-10 min-w-[120px] text-sm font-semibold"
                >
                  Оставить
                </Button>
                <Button
                  type="button"
                  variant="red"
                  size="lg"
                  disabled={isPending}
                  onClick={onConfirm}
                  className="h-10 min-w-[150px] text-sm font-semibold"
                >
                  {isPending ? "Отменяем…" : "Отменить передачу"}
                </Button>
              </div>
            </div>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export { CancelTransferDialog };
export type { CancelTransferDialogProps };
