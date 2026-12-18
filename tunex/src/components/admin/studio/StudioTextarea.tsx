"use client";

import { TextareaHTMLAttributes, forwardRef } from "react";
import { Label } from "@/components/ui/label";
import { AlertCircle } from "lucide-react";

export interface StudioTextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  description?: string;
  error?: string;
  icon?: React.ReactNode;
}

export const StudioTextarea = forwardRef<HTMLTextAreaElement, StudioTextareaProps>(
  ({ label, description, error, icon, className, id, ...props }, ref) => {
    const textareaId = id || label?.replace(/\s+/g, "-").toLowerCase() || "";

    return (
      <div className="space-y-1.5">
        {label && (
          <Label
            htmlFor={textareaId}
            className="text-xs font-medium text-[#c4b5fd] flex items-center gap-1.5"
          >
            {icon}
            {label}
          </Label>
        )}
        <textarea
          id={textareaId}
          ref={ref}
          className={`
            w-full rounded-xl border border-[#8b5cf6]/15 bg-[#0f0a28]/60 text-[#f5f3ff] placeholder:text-[#8B5CF6]/40
            resize-none transition-all duration-200
            focus:border-[#d946ef]/50 focus:ring-2 focus:ring-[#d946ef]/10
            ${error ? "border-[#d946ef]/50" : ""}
            ${className || ""}
          `}
          {...props}
        />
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
StudioTextarea.displayName = "StudioTextarea";
