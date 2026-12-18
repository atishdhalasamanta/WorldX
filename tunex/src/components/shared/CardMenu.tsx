"use client";

import { useRef } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal } from "lucide-react";

interface CardMenuItem {
  icon?: React.ReactNode;
  label: string;
  onClick?: () => void;
  disabled?: boolean;
  destructive?: boolean;
  separatorBefore?: boolean;
}

interface CardMenuProps {
  items?: CardMenuItem[];
  children?: React.ReactNode;
  className?: string;
  isOpen?: boolean;
  onClose?: () => void;
}

export function CardMenu({ items, children, className = "", isOpen, onClose }: CardMenuProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <DropdownMenu open={isOpen} onOpenChange={(open) => { if (!open) onClose?.(); }}>
      <DropdownMenuTrigger asChild>
        <button
          ref={triggerRef}
          type="button"
          className="p-1 rounded-lg text-muted-text hover:text-primary-text hover:bg-primary/15 transition-all"
          aria-label="More options"
        >
          <MoreHorizontal className="size-3.5" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className={`w-56 rounded-xl border-primary/15 bg-background py-1.5 shadow-xl backdrop-blur-xl ${className}`}
      >
        {items && items.length > 0 ? (
          items.map((item, index) => (
            <div key={index}>
              {item.separatorBefore && <DropdownMenuSeparator className="my-1 border-primary/15" />}
              {item.label ? (
                <DropdownMenuItem
                  onClick={item.onClick}
                  disabled={item.disabled}
                  variant={item.destructive ? "destructive" : "default"}
                  className="flex items-center gap-2 px-3 py-2 text-xs text-primary-text hover:bg-primary/15 cursor-pointer"
                >
                  {item.icon && <span className="size-3.5 flex items-center justify-center shrink-0">{item.icon}</span>}
                  {item.label}
                </DropdownMenuItem>
              ) : null}
            </div>
          ))
        ) : (
          children
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
