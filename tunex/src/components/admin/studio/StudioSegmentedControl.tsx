"use client";

import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export interface StudioSegmentedOption {
  value: string;
  label: string;
  description?: string;
  icon?: React.ComponentType<{ className?: string }>;
  activeClass?: string;
}

export interface StudioSegmentedControlProps {
  label?: string;
  description?: string;
  options: StudioSegmentedOption[];
  value: string;
  onChange: (value: string) => void;
  icon?: React.ReactNode;
  layout?: "horizontal" | "vertical";
}

export function StudioSegmentedControl({
  label,
  description,
  options,
  value,
  onChange,
  icon,
  layout = "horizontal",
}: StudioSegmentedControlProps) {
  return (
    <div className="space-y-1.5">
      {label && (
        <Label className="text-xs font-medium text-[#c4b5fd] flex items-center gap-1.5">
          {icon}
          {label}
        </Label>
      )}
      {description && <p className="text-[11px] text-[#8B5CF6]/50">{description}</p>}
      <div
        className={cn(
          "flex gap-2",
          layout === "vertical" && "flex-col"
        )}
      >
        {options.map((opt) => {
          const isActive = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={cn(
                "flex items-center justify-center gap-2 rounded-xl border text-sm font-medium transition-all",
                layout === "horizontal"
                  ? "flex-1 py-2.5 px-4"
                  : "py-3 px-4 text-left",
                isActive
                  ? opt.activeClass ||
                    "border-cyan-500/50 bg-cyan-500/10 text-cyan-300 shadow-lg shadow-cyan-500/20"
                  : "border-violet-500/20 bg-violet-950/40 text-violet-300/70 hover:border-violet-500/30"
              )}
            >
              {opt.icon && <opt.icon className="size-4" />}
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
