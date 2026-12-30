import * as React from "react";

import { cn } from "@/lib/utils";

const Kbd = React.forwardRef<HTMLElement, React.ComponentProps<"kbd">>(
  ({ className, ...props }, ref) => {
    return (
      <kbd
        ref={ref}
        className={cn(
          "shrink-0 rounded-md border border-input bg-secondary px-1.5 py-0.5 font-mono text-[11px] font-medium text-foreground shadow-sm",
          className,
        )}
        {...props}
      />
    );
  },
);
Kbd.displayName = "Kbd";

export { Kbd };
