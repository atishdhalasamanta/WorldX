import { LucideIcon } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface AdminStatCardProps {
  title: string;
  value: string | number;
  change?: { value: number; label: string };
  icon: LucideIcon;
  href?: string;
  loading?: boolean;
  className?: string;
}

export function AdminStatCard({
  title,
  value,
  change,
  icon: Icon,
  href,
  loading,
  className,
}: AdminStatCardProps) {
  const isPositive = change && change.value > 0;
  const isNegative = change && change.value < 0;

  const content = (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2, transition: { duration: 0.2 } }}
      className={cn(
        "group relative overflow-hidden rounded-2xl border border-[#263451] bg-gradient-to-br from-[#111A32] to-[#0D1224] p-5 backdrop-blur-xl transition-all duration-300 shadow-lg",
        "hover:border-[#06B6D4]/50 hover:shadow-[0_0_30px_rgba(6,182,212,0.15)]",
        href && "cursor-pointer",
        className
      )}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/[0.04] to-transparent pointer-events-none" />
      <div className="relative flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-semibold text-cyan-300/70 uppercase tracking-wider mb-2 font-display">
            {title}
          </p>
          {loading ? (
            <div className="h-8 w-24 bg-cyan-500/10 rounded-lg animate-pulse" />
          ) : (
            <p className="text-2xl sm:text-3xl font-bold text-slate-100 font-display tracking-tight">
              {typeof value === "number" ? value.toLocaleString() : value}
            </p>
          )}
          {change && !loading && (
            <div className="flex items-center gap-1.5 mt-2.5 font-sans">
              <span
                className={cn(
                  "text-[11px] font-bold px-2 py-0.5 rounded-full border",
                  isPositive
                    ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
                    : isNegative
                    ? "text-rose-400 bg-rose-500/10 border-rose-500/20"
                    : "text-cyan-300 bg-cyan-500/10 border-cyan-500/20"
                )}
              >
                {isPositive ? "+" : ""}
                {change.value}%
              </span>
              <span className="text-[11px] text-slate-400">{change.label}</span>
            </div>
          )}
        </div>
        <div className="shrink-0 ml-4">
          <div className="grid size-12 place-items-center rounded-2xl border border-cyan-500/25 bg-gradient-to-br from-cyan-500/15 via-blue-600/15 to-indigo-600/15 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.2)] group-hover:scale-105 transition-transform">
            <Icon className="size-5 text-cyan-300" />
          </div>
        </div>
      </div>
      <div className="absolute -bottom-8 -right-8 size-28 rounded-full bg-cyan-500/10 blur-2xl pointer-events-none" />
    </motion.div>
  );

  if (href) {
    return (
      <Link href={href} className="block no-underline">
        {content}
      </Link>
    );
  }

  return content;
}

export default AdminStatCard;
