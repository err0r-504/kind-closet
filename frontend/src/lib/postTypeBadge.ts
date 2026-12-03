import { postTypeLabel } from "@/lib/catalogFilters";

// (1 — Give, 2 — Seek, 3 — Lend, 4 — Borrow)
const postTypeBadgeTones: Record<number, { background: string; text: string }> =
  {
    1: { background: "--button-green", text: "--button-green-foreground" },
    2: { background: "--button-blue", text: "--button-blue-foreground" },
    3: { background: "--button-brown", text: "--accent-brown" },
    4: { background: "--button-red", text: "--button-red-foreground" },
  };

export type PostTypeBadgeStyle = {
  label: string;
  color: string;
  backgroundColor: string;
};

export function postTypeBadge(
  postType?: number | null,
): PostTypeBadgeStyle | undefined {
  if (postType === undefined || postType === null) {
    return undefined;
  }

  const tone = postTypeBadgeTones[postType];
  const label = postTypeLabel(postType);

  if (!tone || !label) {
    return undefined;
  }

  return {
    label,
    color: `var(${tone.text})`,
    backgroundColor: `var(${tone.background})`,
  };
}
