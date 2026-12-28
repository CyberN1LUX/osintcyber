/*
 * From Uiverse.io by carlosepcc - https://uiverse.io/carlosepcc/ugly-vampirebat-30
 * MIT License, Copyright (c) carlosepcc, carlosepcc (Ing. Carlos Enrique), carlosepcc (Ing. Carlos Enrique)
 */

import { cn } from "@/lib/utils";

type CoinIconProps = {
  className?: string;
  animate?: boolean;
};

/** Restrained cyan/obsidian `$` coin token adapted from Uiverse.io. */
export function CoinIcon({ className, animate = false }: CoinIconProps) {
  return (
    <span
      aria-hidden
      className={cn(
        "loader inline-flex aspect-square w-7 shrink-0 items-center justify-center rounded-full border border-primary/35 border-r-2 border-r-primary bg-primary/12 font-mono text-xs font-bold leading-none text-primary select-none",
        animate && "animate-bounce motion-reduce:animate-none",
        className,
      )}
    >
      $
    </span>
  );
}
