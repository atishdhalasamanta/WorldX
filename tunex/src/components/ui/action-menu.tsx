"use client";

import * as React from "react";
import { MoreHorizontal, Edit, Trash2, Eye, Copy } from "lucide-react";
import { Button } from "./button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./dropdown-menu";
import { cn } from "@/lib/utils";

export interface ActionMenuItem {
  label: string;
  icon?: React.ElementType;
  onClick: () => void;
  destructive?: boolean;
  disabled?: boolean;
  hidden?: boolean;
}

export interface ActionMenuProps {
  items?: ActionMenuItem[];
  onEdit?: () => void;
  onDelete?: () => void;
  onView?: () => void;
  onCopyLink?: () => void;
  deleteLabel?: string;
  editLabel?: string;
  viewLabel?: string;
  disabled?: boolean;
  align?: "start" | "center" | "end";
  className?: string;
  triggerClassName?: string;
  children?: React.ReactNode;
}

export function ActionMenu({
  items = [],
  onEdit,
  onDelete,
  onView,
  onCopyLink,
  deleteLabel = "Delete",
  editLabel = "Edit",
  viewLabel = "View Details",
  disabled = false,
  align = "end",
  className,
  triggerClassName,
  children,
}: ActionMenuProps) {
  const defaultItems: ActionMenuItem[] = [];

  if (onView) {
    defaultItems.push({
      label: viewLabel,
      icon: Eye,
      onClick: onView,
    });
  }

  if (onEdit) {
    defaultItems.push({
      label: editLabel,
      icon: Edit,
      onClick: onEdit,
    });
  }

  if (onCopyLink) {
    defaultItems.push({
      label: "Copy Link",
      icon: Copy,
      onClick: onCopyLink,
    });
  }

  const allItems = [...defaultItems, ...items.filter((i) => !i.hidden)];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {children ? (
          children
        ) : (
          <Button
            variant="ghost"
            size="icon"
            disabled={disabled}
            className={cn(
              "size-8 rounded-lg border border-violet-500/15 bg-[#111A32]/60 text-violet-300 hover:bg-violet-500/20 hover:text-cyan-300 hover:border-violet-500/35 transition-colors",
              triggerClassName
            )}
            aria-label="Actions"
          >
            <MoreHorizontal className="size-4" />
          </Button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align={align}
        className={cn(
          "w-48 rounded-xl border border-violet-500/25 bg-[#17152e]/98 p-1.5 shadow-2xl backdrop-blur-2xl text-slate-100 z-50",
          className
        )}
      >
        {allItems.map((item, idx) => {
          const Icon = item.icon;
          return (
            <DropdownMenuItem
              key={idx}
              onClick={item.onClick}
              disabled={item.disabled}
              className={cn(
                "rounded-lg text-xs cursor-pointer flex items-center gap-2 px-2.5 py-1.5 transition-colors",
                item.destructive
                  ? "text-rose-400 hover:bg-rose-500/15 hover:text-rose-300 focus:bg-rose-500/15 focus:text-rose-300"
                  : "text-violet-200 hover:bg-violet-500/15 hover:text-cyan-300 focus:bg-violet-500/15 focus:text-cyan-300"
              )}
            >
              {Icon && <Icon className="size-3.5 shrink-0" />}
              <span>{item.label}</span>
            </DropdownMenuItem>
          );
        })}

        {onDelete && (
          <>
            {allItems.length > 0 && <DropdownMenuSeparator className="bg-violet-500/15 my-1" />}
            <DropdownMenuItem
              onClick={onDelete}
              className="rounded-lg text-xs cursor-pointer flex items-center gap-2 px-2.5 py-1.5 text-rose-400 hover:bg-rose-500/15 hover:text-rose-300 focus:bg-rose-500/15 focus:text-rose-300 transition-colors"
            >
              <Trash2 className="size-3.5 shrink-0" />
              <span>{deleteLabel}</span>
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
