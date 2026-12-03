import acousticGuitar from "@/assets/images/(example for mini-card) acoustic guitar.png";
import backpack from "@/assets/images/(example for mini-card) backpack.png";
import childBed from "@/assets/images/(example for mini-card) child bed.png";
import monopolyGame from "@/assets/images/(example for mini-card) monopoly game.png";
import pushkinTales from "@/assets/images/(example for mini-card) pushkin tales.png";
import warmBlanket from "@/assets/images/(example for mini-card) warm blanket.png";

export const catalogCardImages: string[] = [
  acousticGuitar,
  backpack,
  childBed,
  monopolyGame,
  pushkinTales,
  warmBlanket,
];

export function catalogCardImage(index: number): string {
  const safeIndex = Math.abs(Math.trunc(index));

  return catalogCardImages[safeIndex % catalogCardImages.length];
}
