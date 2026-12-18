import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Tooltip } from "./Tooltip";

type Size = "sm" | "md" | "lg";

interface IconButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  size?: Size;
  tooltip?: string;
  tooltipSide?: "top" | "bottom" | "left" | "right";
  active?: boolean;
  htmlFor?: string;
}

const sizeClasses: Record<Size, string> = {
  sm: "size-8",
  md: "size-10",
  lg: "size-12",
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    {
      children,
      size = "md",
      tooltip,
      tooltipSide = "top",
      active = false,
      htmlFor,
      className,
      disabled,
      type = "button",
      ...props
    },
    ref
  ) => {
    const button = (
      <Button
        ref={ref}
        type={type}
        variant="ghost"
        size="icon"
        disabled={disabled}
        className={cn(
          // Size
          sizeClasses[size],

          // Layout
          "rounded-full border",

          // Animation
          "transition-all duration-300 ease-out",
          "hover:scale-105 active:scale-95",

          // Focus
          "focus-visible:ring-2",
          "focus-visible:ring-violet-500",
          "focus-visible:ring-offset-2",
          "focus-visible:ring-offset-black",

          // Disabled
          "disabled:pointer-events-none disabled:opacity-50",

          // Theme
          active
            ? [
                "border-cyan-700",
                "bg-gradient-to-br",
                "from-cyan-700",
                "via-violet-800",
                "to-cyan-950",
                "text-violet-100",
                "shadow-lg",
                "shadow-cyan-950/40",
                "hover:from-cyan-600",
                "hover:via-violet-700",
                "hover:to-cyan-900",
              ].join(" ")
            : [
                "border-cyan-900/40",
                "bg-[#0a0214]",
                "text-violet-300",
                "hover:border-cyan-700",
                "hover:bg-gradient-to-br",
                "hover:from-cyan-950",
                "hover:via-violet-950",
                "hover:to-black",
                "hover:text-violet-100",
              ].join(" "),

          className
        )}
        {...props}
      >
        {children}
      </Button>
    );

    const content = tooltip ? (
      <Tooltip label={tooltip} side={tooltipSide}>
        {button}
      </Tooltip>
    ) : (
      button
    );

    if (htmlFor) {
      return (
        <label
          htmlFor={htmlFor}
          className={cn(
            "inline-flex cursor-pointer",
            disabled && "pointer-events-none opacity-50"
          )}
        >
          {content}
        </label>
      );
    }

    return content;
  }
);

IconButton.displayName = "IconButton";