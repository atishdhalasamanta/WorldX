"use client"

import * as React from "react"
import { Separator as SeparatorPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

interface SeparatorProps extends React.ComponentProps<typeof SeparatorPrimitive.Root> {
  variant?: "default" | "cyber" | "glow";
}

function Separator({
  className,
  orientation = "horizontal",
  decorative = true,
  variant = "default",
  ...props
}: SeparatorProps) {
  const variantStyles = {
    default: "bg-[#263451]/70",
    cyber: "bg-gradient-to-r from-transparent via-[#06B6D4]/40 to-transparent",
    glow: "bg-gradient-to-r from-[#6366F1]/40 via-[#06B6D4]/40 to-transparent",
  };

  return (
    <SeparatorPrimitive.Root
      data-slot="separator"
      decorative={decorative}
      orientation={orientation}
      className={cn(
        "shrink-0 data-horizontal:h-px data-horizontal:w-full data-vertical:w-px data-vertical:self-stretch",
        variantStyles[variant],
        className
      )}
      {...props}
    />
  )
}

export { Separator }
