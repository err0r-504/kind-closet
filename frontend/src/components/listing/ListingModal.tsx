import { useMemo } from "react";

import { Dialog } from "@base-ui/react/dialog";
import { X as XIcon } from "lucide-react";
import { useNavigate } from "react-router";

import emptyProfilePic from "@/assets/images/empty-profile-pic.png";
import { ListingLocationMap } from "@/components/map/ListingLocationMap";
import { ListingGallery } from "@/components/listing/ListingGallery";
import { FavoriteButton } from "@/components/listing/FavoriteButton";
import type { Listing, ListingStatus } from "@/components/listing/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { resolveListingCoordinates } from "@/lib/mapDefaults";
import { cn } from "@/lib/utils";

type ListingModalProps = {
  listing: Listing | null;
  onClose: () => void;
};

function StatusBadge({ status }: { status: ListingStatus }) {
  const isYellow = status.tone === "yellow";

  return (
    <span
      className={cn(
        "flex items-center gap-2 text-xs font-bold",
        isYellow ? "text-[#D99A2B]" : "text-[#2A9D8F]",
      )}
    >
      <span
        className={cn(
          "size-2 shrink-0",
          isYellow ? "rounded-full bg-[#E9B949]" : "rotate-45 bg-[#2A9D8F]",
        )}
      />
      {status.label}
    </span>
  );
}

function ListingModal({ listing, onClose }: ListingModalProps) {
  const navigate = useNavigate();

  const coordinates = useMemo(
    () =>
      listing
        ? (listing.coordinates ??
          resolveListingCoordinates({
            city: listing.address.city,
            seed: listing.id ?? listing.title,
          }))
        : resolveListingCoordinates({}),
    [listing],
  );

  const addressRows = listing
    ? [
        { label: "Город", value: listing.address.city },
        { label: "Улица", value: listing.address.street },
        { label: "Корпус", value: listing.address.building },
        { label: "Район", value: listing.address.district },
      ]
    : [];

  return (
    <Dialog.Root
      open={listing !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[100] bg-[#333333]/80" />

        <Dialog.Viewport className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto p-4">
          <Dialog.Popup className="relative my-auto max-h-[calc(100dvh-2rem)] w-full max-w-[640px] overflow-y-auto rounded-[20px] bg-[#F7EFE4] p-5 shadow-[0px_20px_60px_rgba(0,0,0,0.35)] outline-none">
            <Dialog.Close
              aria-label="Закрыть"
              className="absolute top-3 right-3 z-20 flex size-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-[#CDB894] outline-none"
            >
              <XIcon className="size-5" />
            </Dialog.Close>

            {listing && (
              <div className="flex flex-col gap-3">
                <div className="relative grid grid-cols-1 gap-5 lg:grid-cols-2">
                  <ListingGallery
                    images={listing.gallery}
                    alt={listing.title}
                  />

                  <div className="flex min-h-0 flex-col gap-3 lg:absolute lg:inset-y-0 lg:right-0 lg:w-[calc(50%-10px)]">
                    <div className="flex items-center justify-between gap-4 pr-8">
                      <StatusBadge status={listing.leftStatus} />
                      <StatusBadge status={listing.rightStatus} />
                    </div>

                    <Dialog.Title className="text-xl leading-tight font-bold text-foreground">
                      {listing.title}
                    </Dialog.Title>

                    <div className="h-24 overflow-y-auto rounded-2xl border border-[#EDE4D8] bg-[#F7EFE4] p-3 shadow-[0px_2px_10px_rgba(0,0,0,0.12)] lg:h-auto lg:min-h-0 lg:flex-1 [scrollbar-color:#CDB894_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#CDB894] [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar]:w-2">
                      <p className="text-sm leading-relaxed text-foreground/80">
                        {listing.fullDescription}
                      </p>
                    </div>

                    <div className="flex flex-col gap-1 text-sm text-foreground/70">
                      <p>
                        Тип сделки:{" "}
                        <span className="font-bold text-foreground">
                          {listing.dealType}
                        </span>
                      </p>
                      <p>
                        Опубликовано:{" "}
                        <span className="font-bold text-foreground">
                          {listing.publishedAt}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-3 pt-1">
                      <Avatar size="lg">
                        {listing.owner.avatarUrl && (
                          <AvatarImage
                            src={listing.owner.avatarUrl}
                            alt={listing.owner.name}
                          />
                        )}
                        <AvatarFallback>
                          <img
                            src={emptyProfilePic}
                            alt=""
                            aria-hidden
                            className="size-full rounded-full object-cover"
                          />
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-base font-semibold text-foreground">
                        {listing.owner.name}
                      </span>
                    </div>
                  </div>
                </div>

                <section className="flex flex-col gap-3">
                  <h3 className="text-center text-lg font-semibold text-foreground">
                    Где находится вещь?
                  </h3>

                  <div className="flex flex-col gap-4 md:flex-row">
                    <ListingLocationMap
                      coordinates={coordinates}
                      title={listing.title}
                      city={listing.address.city}
                      address={listing.address.street}
                      className="min-h-[120px] w-full md:w-[60%]"
                    />

                    <div className="flex flex-1 flex-col gap-2 rounded-2xl border border-[#EDE4D8] bg-[#F7EFE4] p-3 shadow-[0px_2px_10px_rgba(0,0,0,0.12)]">
                      <h4 className="text-center text-sm font-semibold text-foreground">
                        Адрес
                      </h4>
                      <dl className="flex flex-col gap-1 text-sm">
                        {addressRows.map((row) => (
                          <div
                            key={row.label}
                            className="flex items-baseline justify-between gap-4"
                          >
                            <dt className="text-foreground/70">{row.label}:</dt>
                            <dd className="text-right font-bold text-foreground">
                              {row.value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  </div>
                </section>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Button
                    type="button"
                    variant="yellow"
                    size="lg"
                    disabled={!listing.id}
                    onClick={() => {
                      if (!listing.id) {
                        return;
                      }

                      onClose();
                      navigate(`/listings/${listing.id}`);
                    }}
                    className="h-9 min-w-[150px] text-sm font-semibold"
                  >
                    Открыть объявление
                  </Button>
                  <Button
                    type="button"
                    variant="green"
                    size="lg"
                    className="h-9 min-w-[150px] text-sm font-semibold"
                  >
                    Написать
                  </Button>
                  <FavoriteButton
                    entityType="listing"
                    entityId={listing.id ?? ""}
                    withLabel
                    className="h-9 min-w-[150px] text-sm font-semibold"
                  />
                </div>
              </div>
            )}
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export { ListingModal };
export type { ListingModalProps };
