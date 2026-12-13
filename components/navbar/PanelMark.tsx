const SHIELD = "polygon(50% 0%, 100% 14%, 92% 68%, 50% 100%, 8% 68%, 0% 14%)";

type Props = {
  size?: "sm" | "lg";
  className?: string;
};

export default function PanelMark({ size = "sm", className = "" }: Props) {
  const frame = size === "lg" ? "h-[4.5rem] w-16" : "h-10 w-9";

  return (
    <span
      aria-hidden
      className={`relative inline-flex shrink-0 overflow-hidden drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)] ${frame} ${className}`}
      style={{ clipPath: SHIELD }}
    >
      <img
        src="/logo-shield.png"
        alt=""
        className="absolute left-1/2 top-[47%] h-[175%] w-[175%] max-w-none -translate-x-1/2 -translate-y-1/2 object-cover"
      />
    </span>
  );
}
