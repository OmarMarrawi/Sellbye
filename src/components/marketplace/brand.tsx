"use client";

import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm",
        className,
      )}
    >
      <span className="text-lg font-black leading-none">S</span>
    </div>
  );
}

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <BrandMark />
      {!compact && (
        <span className="hidden text-lg leading-none tracking-tight sm:block">
          <span className="font-extrabold text-primary">Sell</span>
          <span className="font-bold text-muted-foreground">bye</span>
        </span>
      )}
    </span>
  );
}
