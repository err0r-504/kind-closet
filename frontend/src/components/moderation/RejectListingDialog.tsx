import { useState, type FormEvent } from "react";

import { Dialog } from "@base-ui/react/dialog";
import { X as XIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useRejectListingMutation } from "@/hooks/useModeration";
import { getApiErrorMessage } from "@/lib/getApiErrorMessage";

type RejectListingDialogProps = {
  listingId: string;
  listingTitle?: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

function RejectListingDialog({
  listingId,
  listingTitle,
  open,
  onOpenChange,
}: RejectListingDialogProps) {
  const [reason, setReason] = useState("");
  const rejectMutation = useRejectListingMutation();

  const trimmedReason = reason.trim();

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setReason("");
    }

    onOpenChange(nextOpen);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!trimmedReason) {
      return;
    }

    try {
      await rejectMutation.mutateAsync({
        id: listingId,
        data: { reason: trimmedReason },
      });

      toast.success("Объявление отклонено");
      handleOpenChange(false);
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Не удалось отклонить объявление. Попробуйте ещё раз.",
        ),
      );
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[100] bg-[#333333]/80" />

        <Dialog.Viewport className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto p-4">
          <Dialog.Popup className="relative my-auto w-full max-w-[480px] rounded-[20px] bg-[#F7EFE4] p-5 shadow-[0px_20px_60px_rgba(0,0,0,0.35)] outline-none">
            <Dialog.Close
              aria-label="Закрыть"
              className="absolute top-3 right-3 z-20 flex size-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-[#CDB894] outline-none"
            >
              <XIcon className="size-5" />
            </Dialog.Close>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <Dialog.Title className="pr-8 text-xl leading-tight font-bold text-foreground">
                Отклонить объявление
              </Dialog.Title>

              {listingTitle && (
                <p className="truncate text-sm font-semibold text-foreground/80">
                  {listingTitle}
                </p>
              )}

              <p className="text-sm leading-relaxed text-foreground/70">
                Укажите, что нарушает правила: недостоверные данные, запрещённый
                товар или оформление. Причину увидит автор объявления.
              </p>

              <label
                htmlFor="reject-listing-reason"
                className="flex flex-col gap-1.5 text-sm font-semibold text-foreground"
              >
                Причина отклонения
              </label>

              <Textarea
                id="reject-listing-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Опишите причину…"
                rows={4}
                maxLength={2000}
                required
              />

              <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                <Button
                  type="button"
                  variant="gray"
                  size="lg"
                  disabled={rejectMutation.isPending}
                  onClick={() => handleOpenChange(false)}
                  className="h-10 min-w-[120px] text-sm font-semibold"
                >
                  Отмена
                </Button>
                <Button
                  type="submit"
                  variant="red"
                  size="lg"
                  disabled={rejectMutation.isPending || !trimmedReason}
                  className="h-10 min-w-[140px] text-sm font-semibold"
                >
                  {rejectMutation.isPending ? "Отклоняем…" : "Отклонить"}
                </Button>
              </div>
            </form>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export { RejectListingDialog };
export type { RejectListingDialogProps };
