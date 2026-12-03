import { useState } from "react";

import { Dialog } from "@base-ui/react/dialog";
import { X as XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const CONFIRMATION_WORD = "УДАЛИТЬ";

type DeleteAccountDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  isPending?: boolean;
};

function DeleteAccountDialog({
  open,
  onOpenChange,
  onConfirm,
  isPending = false,
}: DeleteAccountDialogProps) {
  const [confirmation, setConfirmation] = useState("");

  const isConfirmed =
    confirmation.trim().toUpperCase() === CONFIRMATION_WORD;

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setConfirmation("");
    }

    onOpenChange(nextOpen);
  };

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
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
                Удалить аккаунт?
              </Dialog.Title>

              <Dialog.Description className="text-sm leading-relaxed text-foreground/70">
                Аккаунт и связанные с ним данные будут удалены безвозвратно:
                объявления, история передач и баллы. Это действие нельзя
                отменить.
              </Dialog.Description>

              <Field>
                <FieldLabel
                  htmlFor="delete-account-confirmation"
                  className="text-sm font-semibold text-foreground"
                >
                  Введите «{CONFIRMATION_WORD}», чтобы подтвердить
                </FieldLabel>

                <Input
                  id="delete-account-confirmation"
                  type="text"
                  autoComplete="off"
                  value={confirmation}
                  disabled={isPending}
                  onChange={(event) => setConfirmation(event.target.value)}
                  className="h-11 rounded-auth-field px-4 text-base"
                />

                <FieldDescription>
                  Так мы убедимся, что вы удаляете аккаунт осознанно.
                </FieldDescription>
              </Field>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                <Button
                  type="button"
                  variant="gray"
                  size="lg"
                  disabled={isPending}
                  onClick={() => handleOpenChange(false)}
                  className="h-10 min-w-[120px] text-sm font-semibold"
                >
                  Оставить
                </Button>
                <Button
                  type="button"
                  variant="red"
                  size="lg"
                  disabled={isPending || !isConfirmed}
                  onClick={onConfirm}
                  className="h-10 min-w-[150px] text-sm font-semibold"
                >
                  {isPending ? "Удаляем…" : "Удалить аккаунт"}
                </Button>
              </div>
            </div>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export { DeleteAccountDialog };
export type { DeleteAccountDialogProps };
