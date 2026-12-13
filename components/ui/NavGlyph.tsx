import type { LucideIcon } from "lucide-react";

type NavGlyphProps = {
  icon: LucideIcon;
  active?: boolean;
  size?: "sm" | "md" | "lg";
  tone?: "gold" | "danger";
};

const FRAME = {
  sm: "h-8 w-8 rounded-xl",
  md: "h-9 w-9 rounded-2xl",
  lg: "h-12 w-12 rounded-2xl",
} as const;

const GLYPH = {
  sm: "h-4 w-4",
  md: "h-[18px] w-[18px]",
  lg: "h-5 w-5",
} as const;

export default function NavGlyph({
  icon: Icon,
  active = false,
  size = "md",
  tone = "gold",
}: NavGlyphProps) {
  const look =
    tone === "danger"
      ? "bg-red-500/10 text-red-300 ring-1 ring-inset ring-red-400/35"
      : active
        ? "bg-zks-gold text-zks-black shadow-[0_0_18px_rgba(212,175,55,0.35)]"
        : "bg-white/[0.04] text-zks-gold-mid ring-1 ring-inset ring-zks-gold-mid/35";

  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center ${FRAME[size]} ${look}`}
    >
      <Icon className={GLYPH[size]} strokeWidth={2.25} />
    </span>
  );
}
