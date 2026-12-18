import * as React from "react";
import { cn } from "@/lib/utils";
import { CheckCircle2 } from "lucide-react";

interface SuccessStateProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function SuccessState({
  icon: Icon = CheckCircle2,
  title,
  description,
  action,
  className,
  ...props
}: SuccessStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.04] p-8 text-center shadow-[0_0_30px_rgba(16,185,129,0.08)]",
        className
      )}
      {...props}
    >
      <div className="mb-4 grid size-16 place-items-center rounded-full bg-emerald-500/15 border border-emerald-500/30 shadow-[0_0_20px_rgba(16,185,129,0.25)]">
        <Icon className="size-8 text-emerald-400" />
      </div>
      <h3 className="mb-2 text-lg font-bold text-slate-100">{title}</h3>
      {description && (
        <p className="mb-6 max-w-md text-sm text-emerald-200/70">{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

interface InlineSuccessProps {
  message: string;
  className?: string;
}

export function InlineSuccess({ message, className }: InlineSuccessProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.05] px-3.5 py-2.5 text-xs font-medium text-emerald-300",
        className
      )}
    >
      <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
      <span>{message}</span>
    </div>
  );
}
