import { useState } from "react";

import cardBike1 from "@/assets/images/(example for card) child bike 1.png";
import cardBike2 from "@/assets/images/(example for card) child bike 2.png";
import cardBike3 from "@/assets/images/(example for card) child bike 3.png";
import cardBike4 from "@/assets/images/(example for card) child bike 4.png";
import acousticGuitar from "@/assets/images/(example for mini-card) acoustic guitar.png";
import backpack from "@/assets/images/(example for mini-card) backpack.png";
import childBed from "@/assets/images/(example for mini-card) child bed.png";
import monopolyGame from "@/assets/images/(example for mini-card) monopoly game.png";
import pushkinTales from "@/assets/images/(example for mini-card) pushkin tales.png";
import warmBlanket from "@/assets/images/(example for mini-card) warm blanket.png";
import { CatalogFilters } from "@/components/catalog/CatalogFilters";
import { CatalogSearchBar } from "@/components/catalog/CatalogSearchBar";
import { ListingCard } from "@/components/catalog/ListingCard";
import { ListingModal } from "@/components/listing/ListingModal";
import type { Listing, ListingStatus } from "@/components/listing/types";

const gallery = [cardBike1, cardBike2, cardBike3, cardBike4];

const statusActual: ListingStatus = { label: "Актуально", tone: "yellow" };
const statusVerified: ListingStatus = { label: "Проверено", tone: "green" };

const listings: Listing[] = [
  {
    image: acousticGuitar,
    title: "Гитара акустическая",
    description: "Отдам в хорошие руки. Состояние отличное, есть чехол.",
    favorite: false,
    gallery,
    leftStatus: statusActual,
    rightStatus: statusVerified,
    fullDescription:
      "Отдаю акустическую гитару в добрые руки. Инструмент покупался три года назад, всё это время бережно хранился дома. Состояние отличное: без трещин, царапин и сколов, гриф ровный, строй держит стабильно. В комплекте — плотный чехол, запасной комплект струн и каподастр. Отлично подойдёт новичку или ребёнку для первых занятий музыкой.",
    dealType: "Обмен",
    publishedAt: "12 ноября 2026",
    owner: { name: "Анна К." },
    address: {
      city: "Москва",
      street: "ул. Тверская",
      building: "12, к. 3",
      district: "Тверской",
    },
  },
  {
    image: backpack,
    title: "Рюкзак школьный",
    description:
      "Прочный рюкзак с несколькими отделениями для книг и тетрадей.",
    favorite: true,
    gallery,
    leftStatus: statusActual,
    rightStatus: statusVerified,
    fullDescription:
      "Крепкий школьный рюкзак с ортопедической спинкой и несколькими отделениями. Внутри — вместительный отсек для учебников и тетрадей, отдельный карман под ноутбук, а также небольшие кармашки для мелочей. Ткань водоотталкивающая, фурнитура работает плавно. Использовался один учебный год, выглядит почти как новый.",
    dealType: "Подарю",
    publishedAt: "10 ноября 2026",
    owner: { name: "Игорь М." },
    address: {
      city: "Москва",
      street: "ул. Ленина",
      building: "5, к. 1",
      district: "Центральный",
    },
  },
  {
    image: childBed,
    title: "Детская кроватка",
    description: "Кроватка из натурального дерева с бортиками и матрасом.",
    favorite: false,
    gallery,
    leftStatus: statusActual,
    rightStatus: statusVerified,
    fullDescription:
      "Детская кроватка из натурального дерева, покрыта безопасным лаком без запаха. В комплекте идут удобный матрас, защитные бортики и съёмные колёсики для перемещения. Регулируется высота дна в несколько положений. Кроватка аккуратно разобрана и готова к передаче. Забирать желательно самовывозом.",
    dealType: "За баллы",
    publishedAt: "8 ноября 2026",
    owner: { name: "Мария П." },
    address: {
      city: "Санкт-Петербург",
      street: "Невский пр.",
      building: "88, к. 2",
      district: "Невский",
    },
  },
  {
    image: monopolyGame,
    title: "Настольная игра «Монополия»",
    description: "Полный комплект, все фишки и карточки на месте.",
    favorite: true,
    gallery,
    leftStatus: statusActual,
    rightStatus: statusVerified,
    fullDescription:
      "Классическая настольная игра «Монополия». Комплект полный: игровое поле, все карточки, купюры, фишки и кости на месте. Коробка немного потёрта по углам, но всё содержимое в отличном состоянии. Отличный вариант для семейных вечеров и компании друзей.",
    dealType: "Обмен",
    publishedAt: "6 ноября 2026",
    owner: { name: "Дмитрий С." },
    address: {
      city: "Казань",
      street: "ул. Баумана",
      building: "7",
      district: "Вахитовский",
    },
  },
  {
    image: pushkinTales,
    title: "Сказки А. С. Пушкина",
    description: "Сборник с яркими иллюстрациями, читали пару раз.",
    favorite: false,
    gallery,
    leftStatus: statusActual,
    rightStatus: statusVerified,
    fullDescription:
      "Сборник сказок А. С. Пушкина с крупным шрифтом и яркими иллюстрациями на каждом развороте. Книга в хорошем состоянии: страницы чистые, без пометок и надрывов. Подойдёт для домашнего чтения и для младших школьников. Отдаю с радостью, книга уже выросла из нашего возраста.",
    dealType: "Благотворительность",
    publishedAt: "4 ноября 2026",
    owner: { name: "Ольга В." },
    address: {
      city: "Москва",
      street: "ул. Арбат",
      building: "20",
      district: "Арбат",
    },
  },
  {
    image: warmBlanket,
    title: "Тёплый плед",
    description: "Мягкий шерстяной плед, тёплый и очень уютный.",
    favorite: true,
    gallery,
    leftStatus: statusActual,
    rightStatus: statusVerified,
    fullDescription:
      "Мягкий шерстяной плед в спокойном светлом цвете. Тёплый, приятный на ощупь, не скатывается и не линяет после стирки. Размер подходит для укрытия на диване или кровати. Стирался однажды при деликатном режиме, выглядит как новый. Отдам вместе с небольшой декоративной корзиной.",
    dealType: "Подарю",
    publishedAt: "2 ноября 2026",
    owner: { name: "Сергей Н." },
    address: {
      city: "Екатеринбург",
      street: "ул. Мира",
      building: "15, к. 4",
      district: "Ленинский",
    },
  },
];

export function CatalogPage() {
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);

  return (
    <div className="mx-auto w-full max-w-[1600px] pb-16">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[22%_1fr]">
        <CatalogFilters className="lg:sticky lg:top-28 lg:self-start" />

        <div className="flex min-w-0 flex-col gap-6">
          <CatalogSearchBar />

          <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
            {listings.map((listing) => (
              <ListingCard
                key={listing.title}
                image={listing.image}
                title={listing.title}
                description={listing.description}
                favorite={listing.favorite}
                onClick={() => setSelectedListing(listing)}
              />
            ))}
          </div>
        </div>
      </div>

      <ListingModal
        listing={selectedListing}
        onClose={() => setSelectedListing(null)}
      />
    </div>
  );
}
