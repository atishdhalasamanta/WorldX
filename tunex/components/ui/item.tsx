"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const itemVariants = cva(
  "group relative flex w-full items-center gap-3 rounded-xl p-3 transition-all duration-200 text-left select-none outline-none focus-visible:ring-2 focus-visible:ring-violet-500/50",
  {
    variants: {
      variant: {
        default:
          "border border-violet-500/15 bg-[#11142a]/80 hover:bg-[#17152e]/90 hover:border-violet-500/30 text-[#f8fafc]",
        glass:
          "border border-violet-500/20 bg-white/[0.025] hover:bg-white/[0.06] hover:border-cyan-500/35 backdrop-blur-xl text-[#f8fafc]",
        ghost:
          "border-transparent hover:bg-violet-500/10 hover:text-cyan-300 text-[#c4b5fd]",
        active:
          "border-cyan-500/40 bg-gradient-to-r from-violet-900/30 via-indigo-900/20 to-cyan-900/20 text-[#f8fafc] shadow-[0_0_20px_rgba(6,182,212,0.18)]",
      },
      size: {
        sm: "p-2 gap-2 text-xs",
        default: "p-3 gap-3 text-sm",
        lg: "p-4 gap-4 text-base",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ItemProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof itemVariants> {
  asChild?: boolean;
}

function Item({ className, variant, size, ...props }: ItemProps) {
  return (
    <div
      data-slot="item"
      className={cn(itemVariants({ variant, size }), className)}
      {...props}
    />
  );
}

function ItemIcon({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="item-icon"
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-lg border border-violet-500/25 bg-violet-500/10 text-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.15)] group-hover:border-cyan-500/40 group-hover:scale-105 transition-transform",
        className
      )}
      {...props}
    />
  );
}

function ItemContent({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="item-content"
      className={cn("flex min-w-0 flex-1 flex-col gap-0.5", className)}
      {...props}
    />
  );
}

function ItemTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h4
      data-slot="item-title"
      className={cn(
        "font-display text-sm font-semibold tracking-tight text-[#f8fafc] truncate",
        className
      )}
      {...props}
    />
  );
}

function ItemDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      data-slot="item-description"
      className={cn("font-sans text-xs text-[#c4b5fd]/80 truncate", className)}
      {...props}
    />
  );
}

function ItemAction({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="item-action"
      className={cn("flex shrink-0 items-center gap-2", className)}
      {...props}
    />
  );
}

function ItemBadge({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      data-slot="item-badge"
      className={cn(
        "inline-flex items-center rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-cyan-300 uppercase",
        className
      )}
      {...props}
    />
  );
}

export {
  Item,
  ItemIcon,
  ItemContent,
  ItemTitle,
  ItemDescription,
  ItemAction,
  ItemBadge,
  itemVariants,
};
