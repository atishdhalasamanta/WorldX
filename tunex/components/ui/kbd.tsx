import * as React from "react";
import { cn } from "@/lib/utils";

export type KbdProps = React.HTMLAttributes<HTMLElement>;

function Kbd({ className, ...props }: KbdProps) {
  return (
    <kbd
      className={cn(
        "pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border border-cyan-500/30 bg-black/50 px-1.5 font-mono text-[10px] font-medium text-cyan-200/90 shadow-[0_0_8px_rgba(6,182,212,0.15)]",
        className
      )}
      {...props}
    />
  );
}

export { Kbd };

