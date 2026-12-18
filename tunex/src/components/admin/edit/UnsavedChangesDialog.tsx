"use client";

import React from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { AlertTriangle } from "lucide-react";

interface UnsavedChangesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  title?: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
}

export function UnsavedChangesDialog({
  open,
  onOpenChange,
  onConfirm,
  title = "Unsaved Changes",
  description = "You have unsaved changes that will be lost if you leave this page. Are you sure you want to discard your edits?",
  confirmLabel = "Discard & Leave",
  cancelLabel = "Keep Editing",
}: UnsavedChangesDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="border border-violet-500/20 bg-[#080c1e]/95 backdrop-blur-2xl text-slate-100 max-w-md shadow-2xl shadow-cyan-950/40">
        <AlertDialogHeader>
          <div className="flex items-center gap-3 mb-1">
            <div className="grid size-10 place-items-center rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
              <AlertTriangle className="size-5" />
            </div>
            <AlertDialogTitle className="text-lg font-bold text-white tracking-wide">
              {title}
            </AlertDialogTitle>
          </div>
          <AlertDialogDescription className="text-sm text-violet-200/70 leading-relaxed pt-2">
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2 sm:gap-3 pt-3">
          <AlertDialogCancel className="border border-violet-500/20 bg-violet-950/40 text-violet-200 hover:bg-violet-900/40 hover:text-white">
            {cancelLabel}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="bg-red-500/80 hover:bg-red-600 text-white font-medium border border-red-500/30"
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

