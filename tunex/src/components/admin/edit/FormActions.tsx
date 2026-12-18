"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Loader2, Save, X, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FormActionsProps {
  isSaving?: boolean;
  hasUnsavedChanges?: boolean;
  onSave?: (e: React.FormEvent) => void;
  onCancel?: () => void;
  onReset?: () => void;
  saveLabel?: string;
  cancelLabel?: string;
  disabled?: boolean;
  className?: string;
  showShortcutHint?: boolean;
  extraActions?: React.ReactNode;
}

export function FormActions({
  isSaving = false,
  hasUnsavedChanges = false,
  onSave,
  onCancel,
  onReset,
  saveLabel = "Save Changes",
  cancelLabel = "Cancel",
  disabled = false,
  className = "",
  showShortcutHint = true,
  extraActions,
}: FormActionsProps) {
  return (
    <div
      className={cn(
        "sticky bottom-4 z-30 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-violet-500/20 bg-[#060a18]/90 p-4 backdrop-blur-xl shadow-2xl shadow-cyan-950/30",
        className
      )}
    >
      <div className="flex items-center gap-3">
        {hasUnsavedChanges ? (
          <div className="flex items-center gap-2">
            <span className="relative flex size-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
              <span className="relative inline-flex size-2.5 rounded-full bg-amber-500" />
            </span>
            <span className="text-xs font-medium text-amber-300">
              Unsaved changes detected
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-emerald-400" />
            <span className="text-xs font-medium text-emerald-400/80">
              All changes saved
            </span>
          </div>
        )}

        {showShortcutHint && (
          <span className="hidden text-[11px] text-violet-300/40 md:inline-block">
            Tip: Press <kbd className="rounded border border-violet-500/30 bg-violet-950/40 px-1 py-0.5 font-mono text-[10px] text-violet-200">Ctrl</kbd> + <kbd className="rounded border border-violet-500/30 bg-violet-950/40 px-1 py-0.5 font-mono text-[10px] text-violet-200">S</kbd> to save
          </span>
        )}
      </div>

      <div className="flex items-center gap-2.5">
        {extraActions}

        {onReset && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onReset}
            disabled={disabled || isSaving || !hasUnsavedChanges}
            className="h-9 gap-1.5 border border-violet-500/20 bg-violet-950/30 text-xs text-violet-300 hover:bg-violet-900/40 hover:text-white"
          >
            <RotateCcw className="size-3.5" />
            Reset
          </Button>
        )}

        {onCancel && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onCancel}
            disabled={disabled || isSaving}
            className="h-9 gap-1.5 border-violet-500/25 bg-violet-950/40 text-xs text-violet-200 hover:bg-violet-900/40 hover:text-white"
          >
            <X className="size-3.5" />
            {cancelLabel}
          </Button>
        )}

        <Button
          type={onSave ? "button" : "submit"}
          onClick={onSave}
          disabled={disabled || isSaving}
          className="relative h-9 gap-2 overflow-hidden bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 px-5 text-xs font-semibold text-white shadow-lg shadow-cyan-500/25 transition-all hover:from-cyan-400 hover:via-blue-500 hover:to-violet-500 hover:shadow-cyan-500/40 active:scale-95 disabled:opacity-50"
        >
          {isSaving ? (
            <>
              <Loader2 className="size-3.5 animate-spin" />
              <span>Saving...</span>
            </>
          ) : (
            <>
              <Save className="size-3.5" />
              <span>{saveLabel}</span>
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

