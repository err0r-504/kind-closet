import { useState, type FormEvent } from "react";

import { Dialog } from "@base-ui/react/dialog";
import { X as XIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useReportListingMutation } from "@/hooks/useListings";
import { getApiErrorMessage } from "@/lib/getApiErrorMessage";

type ReportDialogProps = {
  listingId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

function ReportDialog({ listingId, open, onOpenChange }: ReportDialogProps) {
  const [reason, setReason] = useState("");
  const reportMutation = useReportListingMutation();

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
      await reportMutation.mutateAsync({
        id: listingId,
        data: { reason: trimmedReason },
      });

      toast.success("Жалоба отправлена");
      handleOpenChange(false);
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Не удалось отправить жалобу. Попробуйте ещё раз.",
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
                Пожаловаться на объявление
              </Dialog.Title>

              <p className="text-sm leading-relaxed text-foreground/70">
                Опишите, что нарушает правила: недостоверные данные, запрещённый
                товар или неуважительное поведение. Жалоба уйдёт модератору.
              </p>

              <label
                htmlFor="report-reason"
                className="flex flex-col gap-1.5 text-sm font-semibold text-foreground"
              >
                Причина жалобы
              </label>

              <Textarea
                id="report-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Опишите проблему…"
                rows={4}
                maxLength={2000}
                required
              />

              <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                <Button
                  type="button"
                  variant="gray"
                  size="lg"
                  disabled={reportMutation.isPending}
                  onClick={() => handleOpenChange(false)}
                  className="h-10 min-w-[120px] text-sm font-semibold"
                >
                  Отмена
                </Button>
                <Button
                  type="submit"
                  variant="red"
                  size="lg"
                  disabled={reportMutation.isPending || !trimmedReason}
                  className="h-10 min-w-[140px] text-sm font-semibold"
                >
                  {reportMutation.isPending ? "Отправляем…" : "Отправить"}
                </Button>
              </div>
            </form>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export { ReportDialog };
export type { ReportDialogProps };
