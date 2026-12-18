import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"
import { Loader2 } from "lucide-react"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-xl font-medium whitespace-nowrap transition-all duration-200 outline-none select-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "border border-violet-400/30 bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 text-white shadow-[0_6px_22px_rgba(139,92,246,0.25)] hover:brightness-110 hover:shadow-[0_8px_28px_rgba(6,182,212,0.3)] active:scale-[0.98]",
        primary:
          "border border-violet-400/30 bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 text-white shadow-[0_6px_22px_rgba(139,92,246,0.25)] hover:brightness-110 hover:shadow-[0_8px_28px_rgba(6,182,212,0.3)] active:scale-[0.98]",
        gradient:
          "border border-violet-400/30 bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 text-white shadow-[0_6px_22px_rgba(139,92,246,0.25)] hover:brightness-110 hover:shadow-[0_8px_28px_rgba(6,182,212,0.3)] active:scale-[0.98]",
        secondary:
          "border border-violet-400/20 bg-[#111A32] text-[#f8fafc] hover:bg-[#17152e] hover:border-violet-400/40 active:scale-[0.98]",
        outline:
          "border border-violet-400/25 bg-[#090b18]/80 text-[#f8fafc] hover:bg-violet-500/10 hover:border-violet-400/45 active:scale-[0.98]",
        ghost:
          "text-[#c4b5fd] hover:text-[#f8fafc] hover:bg-violet-500/12 active:scale-[0.98]",
        destructive:
          "border border-red-500/30 bg-red-500/15 text-red-200 hover:bg-red-500/25 hover:border-red-500/50 active:scale-[0.98]",
        link:
          "text-[#06b6d4] underline-offset-4 hover:underline hover:text-cyan-300",
        neon:
          "border border-cyan-400/50 bg-cyan-400/10 text-cyan-200 shadow-[0_0_20px_rgba(6,182,212,0.2)] hover:bg-cyan-400/20 hover:border-cyan-300 hover:shadow-[0_0_26px_rgba(6,182,212,0.35)] active:scale-[0.98]",
        glass:
          "border border-violet-400/20 bg-white/[0.05] text-[#f8fafc] backdrop-blur-xl shadow-lg hover:bg-white/[0.1] hover:border-cyan-400/40 active:scale-[0.98]",
      },
      size: {
        default: "h-9 px-3.5 py-2 text-sm",
        xs: "h-6 px-2 text-xs rounded-lg [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 px-2.5 text-xs rounded-lg [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-11 px-6 text-base rounded-xl",
        icon: "size-9 rounded-xl",
        "icon-xs": "size-6 rounded-lg [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8 rounded-lg [&_svg:not([class*='size-'])]:size-3.5",
        "icon-lg": "size-11 rounded-xl",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

interface ButtonProps
  extends React.ComponentProps<"button">,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
  loading?: boolean
}

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  loading = false,
  children,
  disabled,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button"

  if (asChild) {
    return (
      <Comp
        data-slot="button"
        data-variant={variant}
        data-size={size}
        className={cn(buttonVariants({ variant, size, className }))}
        disabled={disabled || loading}
        {...props}
      >
        {children}
      </Comp>
    )
  }

  return (
    <button
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin shrink-0 text-current" />}
      {children}
    </button>
  )
}

export { Button, buttonVariants, type ButtonProps }
