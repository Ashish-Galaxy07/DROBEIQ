import { COLOR_HEX_MAP } from "@/types/database";
import { cn } from "@/lib/utils";

export function ColorSwatch({
  color,
  size = "sm",
  className,
}: {
  color: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const hex = COLOR_HEX_MAP[color] ?? "#D6CFC5";
  const dims = size === "md" ? "h-4 w-4" : "h-3 w-3";

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-block shrink-0 rounded-full border border-[#1C1917]/20",
        dims,
        className
      )}
      style={{ backgroundColor: hex }}
    />
  );
}
