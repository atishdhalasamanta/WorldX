"use client";

import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

export interface StudioToggleProps {
  label?: string;
  description?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  icon?: React.ComponentType<{ className?: string }>;
  iconOnColor?: string;
  iconOffColor?: string;
  disabled?: boolean;
}

export function StudioToggle({
  label,
  description,
  checked,
  onCheckedChange,
  icon: Icon,
  iconOnColor = "text-emerald-400",
  iconOffColor = "text-violet-400",
  disabled,
}: StudioToggleProps) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-violet-500/20 bg-violet-950/40 p-4">
      <div className="flex items-center gap-3">
        {Icon && <Icon className={`size-5 ${checked ? iconOnColor : iconOffColor}`} />}
        {(label || description) && (
          <div>
            {label && <Label className="text-sm font-medium text-tx-primary cursor-pointer">{label}</Label>}
            {description && <p className="text-xs text-violet-300/70">{description}</p>}
          </div>
        )}
      </div>
      <Switch
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        className={cn(
          "data-[state=checked]:bg-cyan-500 data-[state=unchecked]:bg-[#443]/60"
        )}
      />
    </div>
  );
}
