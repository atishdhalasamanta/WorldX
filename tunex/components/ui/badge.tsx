import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "group/badge inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1.5 overflow-hidden rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide whitespace-nowrap transition-all select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        default:
          "border-violet-500/30 bg-violet-600/20 text-violet-200 shadow-[0_0_12px_rgba(139,92,246,0.15)]",
        secondary:
          "border-violet-500/20 bg-[#17152e] text-[#c4b5fd]",
        neon:
          "border-cyan-400/40 bg-cyan-400/10 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.15)]",
        violet:
          "border-violet-400/40 bg-violet-500/15 text-violet-300 shadow-[0_0_12px_rgba(139,92,246,0.15)]",
        success:
          "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
        warning:
          "border-amber-500/40 bg-amber-500/15 text-amber-300",
        destructive:
          "border-rose-500/40 bg-rose-500/15 text-rose-300",
        outline:
          "border-violet-500/30 bg-transparent text-[#f8fafc]",
        ghost:
          "border-transparent bg-white/[0.04] text-[#c4b5fd]",
        link:
          "border-transparent text-[#06b6d4] underline-offset-4 hover:underline",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
