"use client";

import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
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

interface AdminConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "default" | "destructive";
  loading?: boolean;
}

export function AdminConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "default",
  loading = false,
}: AdminConfirmDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onClose}>
      <AlertDialogContent className="bg-[#111A32] border-[#263451] text-[#F8FAFC] backdrop-blur-2xl shadow-2xl shadow-black/80 max-w-md">
        <AlertDialogHeader>
          <div className="flex items-center gap-3">
            {variant === "destructive" ? (
              <div className="grid size-10 place-items-center rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 shrink-0">
                <AlertTriangle className="size-5" />
              </div>
            ) : (
              <div className="grid size-10 place-items-center rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 shrink-0">
                <AlertTriangle className="size-5" />
              </div>
            )}
            <AlertDialogTitle className="text-[#F8FAFC] font-display text-base font-bold">
              {title}
            </AlertDialogTitle>
          </div>
          {description && (
            <AlertDialogDescription className="text-[#8291AA] mt-2 text-xs leading-relaxed">
              {description}
            </AlertDialogDescription>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter className="mt-4 gap-2">
          <AlertDialogCancel
            disabled={loading}
            className="bg-transparent border-[#263451] text-[#B8C4D9] hover:bg-[#17213B] hover:text-[#F8FAFC] rounded-xl"
          >
            {cancelLabel}
          </AlertDialogCancel>
          <AlertDialogAction
            disabled={loading}
            onClick={onConfirm}
            className={cn(
              "rounded-xl font-medium text-xs transition-all",
              variant === "destructive"
                ? "bg-[#EF4444] text-white hover:bg-[#dc2626] shadow-[0_0_20px_rgba(239,68,68,0.3)]"
                : "bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white hover:opacity-90 font-semibold shadow-[0_0_20px_rgba(6,182,212,0.3)]"
            )}
          >
            {loading ? "Processing..." : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export default AdminConfirmDialog;
