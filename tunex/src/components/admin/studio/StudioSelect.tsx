"use client";

import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AlertCircle } from "lucide-react";

export interface StudioSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface StudioSelectProps {
  label?: string;
  description?: string;
  value?: string;
  placeholder?: string;
  options: StudioSelectOption[];
  onChange: (value: string) => void;
  error?: string;
  icon?: React.ReactNode;
}

export function StudioSelect({
  label,
  description,
  value,
  placeholder = "Select...",
  options,
  onChange,
  error,
  icon,
}: StudioSelectProps) {
  return (
    <div className="space-y-1.5">
      {label && (
        <Label className="text-xs font-medium text-[#c4b5fd] flex items-center gap-1.5">
          {icon}
          {label}
        </Label>
      )}
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger
          className={`
            w-full rounded-xl border border-[#8b5cf6]/15 bg-[#0f0a28]/60 text-[#f5f3ff]
            transition-all duration-200
            focus:border-[#d946ef]/50 focus:ring-2 focus:ring-[#d946ef]/10
            ${error ? "border-[#d946ef]/50" : ""}
          `}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent className="bg-[#0a041f] border-[#8b5cf6]/20 text-[#f5f3ff]">
          {options.map((opt) => (
            <SelectItem
              key={opt.value}
              value={opt.value}
              disabled={opt.disabled}
              className="focus:bg-violet-950/40 focus:text-[#f5f3ff]"
            >
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {description && <p className="text-[11px] text-[#8B5CF6]/50">{description}</p>}
      {error && (
        <p className="text-[11px] text-[#d946ef] flex items-center gap-1">
          <AlertCircle className="size-3" />
          {error}
        </p>
      )}
    </div>
  );
}
