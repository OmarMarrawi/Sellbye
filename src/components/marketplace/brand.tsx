"use client";

import { cn } from "@/lib/utils";

/**
 * Brand mark — a brand-gradient tile with a specular highlight on top.
 * The highlight (inset white gradient) is what makes it read as a glossy
 * surface instead of a flat coloured square.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-xl bg-brand-gradient text-primary-foreground shadow-[var(--shadow-brand)]",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/35 to-transparent"
      />
      <span className="relative text-lg font-black leading-none tracking-tight">S</span>
    </div>
  );
}

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="group flex items-center gap-2">
      <span className="transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:rotate-[-6deg] group-hover:scale-105">
        <BrandMark />
      </span>
      {!compact && (
        <span className="hidden text-lg leading-none tracking-tight sm:block">
          <span className="font-extrabold text-primary-foreground">Sell</span>
          <span className="bg-gradient-to-r from-[oklch(0.82_0.17_75)] to-[oklch(0.88_0.16_92)] bg-clip-text font-bold text-transparent">
            bye
          </span>
        </span>
      )}
    </span>
  );
}
