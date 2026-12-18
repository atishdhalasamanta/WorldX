"use client";

import { InputHTMLAttributes, forwardRef } from "react";
import { Label } from "@/components/ui/label";
import { AlertCircle } from "lucide-react";

export interface StudioInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  description?: string;
  error?: string;
  icon?: React.ReactNode;
  required?: boolean;
}

export const StudioInput = forwardRef<HTMLInputElement, StudioInputProps>(
  ({ label, description, error, icon, required, className, id, ...props }, ref) => {
    const inputId = id || label?.replace(/\s+/g, "-").toLowerCase() || "";

    return (
      <div className="space-y-1.5">
        {(label || icon) && (
          <Label
            htmlFor={inputId}
            className="text-xs font-medium text-[#c4b5fd] flex items-center gap-1.5"
          >
            {icon}
            {label}
            {required && <span className="text-[#d946ef]">*</span>}
          </Label>
        )}
        <div className="relative">
          {icon && <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8B5CF6]">{icon}</div>}
          <input
            id={inputId}
            ref={ref}
            className={`
              w-full rounded-xl border border-[#8b5cf6]/15 bg-[#0f0a28]/60 text-[#f5f3ff] placeholder:text-[#8B5CF6]/40
              transition-all duration-200
              focus:border-[#d946ef]/50 focus:ring-2 focus:ring-[#d946ef]/10
              ${icon ? "pl-10" : "pl-3"}
              ${error ? "border-[#d946ef]/50" : ""}
              ${className || ""}
            `}
            {...props}
          />
        </div>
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
);
StudioInput.displayName = "StudioInput";
