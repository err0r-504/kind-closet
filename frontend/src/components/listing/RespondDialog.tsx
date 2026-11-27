import { useState, type FormEvent } from "react";

import { Dialog } from "@base-ui/react/dialog";
import { X as XIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useRespondToListingMutation } from "@/hooks/useListings";
import { getApiErrorMessage } from "@/lib/getApiErrorMessage";
import type { TransferDto } from "@/types/api-aliases";

type RespondDialogProps = {
  listingId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (transfer: TransferDto) => void;
};

function RespondDialog({
  listingId,
  open,
  onOpenChange,
  onSuccess,
}: RespondDialogProps) {
  const [message, setMessage] = useState("");
  const respondMutation = useRespondToListingMutation();

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setMessage("");
    }

    onOpenChange(nextOpen);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedMessage = message.trim();

    try {
      const transfer = await respondMutation.mutateAsync({
        id: listingId,
        data: { initialMessage: trimmedMessage || null },
      });

      toast.success("Отклик отправлен");
      handleOpenChange(false);
      onSuccess?.(transfer);
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Не удалось отправить отклик. Попробуйте ещё раз.",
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
                Написать автору
              </Dialog.Title>

              <p className="text-sm leading-relaxed text-foreground/70">
                Автор получит отклик и сможет ответить вам в чате. Можно сразу
                добавить первое сообщение.
              </p>

              <label
                htmlFor="respond-initial-message"
                className="flex flex-col gap-1.5 text-sm font-semibold text-foreground"
              >
                Первое сообщение{" "}
                <span className="font-normal text-muted-foreground">
                  (необязательно)
                </span>
              </label>

              <Textarea
                id="respond-initial-message"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Здравствуйте! Хочу забрать эту вещь…"
                rows={4}
                maxLength={2000}
              />

              <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                <Button
                  type="button"
                  variant="gray"
                  size="lg"
                  disabled={respondMutation.isPending}
                  onClick={() => handleOpenChange(false)}
                  className="h-10 min-w-[120px] text-sm font-semibold"
                >
                  Отмена
                </Button>
                <Button
                  type="submit"
                  variant="green"
                  size="lg"
                  disabled={respondMutation.isPending}
                  className="h-10 min-w-[140px] text-sm font-semibold"
                >
                  {respondMutation.isPending ? "Отправляем…" : "Отправить"}
                </Button>
              </div>
            </form>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export { RespondDialog };
export type { RespondDialogProps };
