import * as React from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./alert-dialog";
import { LucideIcon, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  variant?: "default" | "destructive";
  icon?: LucideIcon;
  loading?: boolean;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmText = "Confirm",
  cancelText = "Cancel",
  onConfirm,
  variant = "default",
  icon: Icon,
  loading = false,
}: ConfirmDialogProps) {
  const handleConfirm = () => {
    onConfirm();
    if (!loading) {
      onOpenChange(false);
    }
  };

  const ResolvedIcon = Icon || (variant === "destructive" ? AlertTriangle : undefined);

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="border-violet-500/25 bg-[#111A32]/95 backdrop-blur-2xl shadow-[0_0_35px_rgba(139,92,246,0.15)] max-w-[460px]">
        <AlertDialogHeader>
          {ResolvedIcon && (
            <div
              className={cn(
                "mb-2 grid size-12 place-items-center rounded-2xl border",
                variant === "destructive"
                  ? "bg-rose-500/15 border-rose-500/30 text-rose-400 shadow-[0_0_18px_rgba(244,63,94,0.2)]"
                  : "bg-cyan-500/15 border-cyan-500/30 text-cyan-400 shadow-[0_0_18px_rgba(6,182,212,0.2)]"
              )}
            >
              <ResolvedIcon className="size-6" />
            </div>
          )}
          <AlertDialogTitle className="text-tx-heading text-lg font-bold">
            {title}
          </AlertDialogTitle>
          {description && (
            <AlertDialogDescription className="text-violet-300/70 text-xs leading-relaxed">
              {description}
            </AlertDialogDescription>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter className="mt-4 gap-2 sm:gap-0">
          <AlertDialogCancel
            disabled={loading}
            className="border-violet-500/20 text-violet-300/80 hover:text-white hover:bg-violet-500/15 text-xs rounded-xl"
          >
            {cancelText}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirm}
            disabled={loading}
            className={cn(
              "text-xs font-semibold rounded-xl text-white transition-all cursor-pointer",
              variant === "destructive"
                ? "bg-rose-600 hover:bg-rose-700 shadow-[0_0_18px_rgba(244,63,94,0.35)]"
                : "border border-violet-500/30 bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-600 hover:brightness-110 shadow-[0_0_18px_rgba(139,92,246,0.35)]"
            )}
          >
            {loading ? (
              <>
                <div className="mr-2 grid size-4 animate-spin place-items-center rounded-full border-2 border-white/20 border-t-white" />
                Processing...
              </>
            ) : (
              confirmText
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// Hook for easier usage
export function useConfirmDialog() {
  const [isOpen, setIsOpen] = React.useState(false);
  const [config, setConfig] = React.useState<Omit<ConfirmDialogProps, "open" | "onOpenChange">>({
    title: "",
    description: "",
    confirmText: "Confirm",
    cancelText: "Cancel",
    onConfirm: () => {},
    variant: "default",
    loading: false,
  });

  const confirm = (
    props: Omit<ConfirmDialogProps, "open" | "onOpenChange" | "loading">
  ) => {
    setConfig({ ...props, loading: false });
    setIsOpen(true);
    return new Promise<boolean>((resolve) => {
      setConfig((prev) => ({
        ...prev,
        onConfirm: () => {
          props.onConfirm();
          resolve(true);
        },
      }));
    });
  };

  const Dialog = () => (
    <ConfirmDialog
      {...config}
      open={isOpen}
      onOpenChange={setIsOpen}
    />
  );

  return { confirm, Dialog, isOpen, setIsOpen };
}
