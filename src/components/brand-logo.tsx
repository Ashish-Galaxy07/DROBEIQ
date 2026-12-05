import Link from "next/link";
import { cn } from "@/lib/utils";

export function BrandLogo({
  href = "/",
  className,
  subtitle = false,
}: {
  href?: string;
  className?: string;
  subtitle?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2.5 group", className)}
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card shadow-2xs transition-transform duration-200 group-hover:-translate-y-0.5">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="text-foreground"
        >
          <path
            d="M12 4a2 2 0 1 1 2 2c0 .74-.4 1.39-1 1.73V9l8.2 4.65A1.5 1.5 0 0 1 20.46 16H3.54a1.5 1.5 0 0 1-.74-2.35L11 9V7.73A2 2 0 0 1 12 4Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M6.5 19.5h11"
            stroke="#8B7B6B"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="flex flex-col">
        <span className="font-serif text-xl font-semibold tracking-[0.14em] text-foreground leading-none">
          CLOSETIQ
        </span>
        {subtitle && (
          <span className="mt-0.5 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Personal Wardrobe
          </span>
        )}
      </span>
    </Link>
  );
}
