import * as React from "react"
import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex min-h-20 w-full rounded-xl border border-violet-500/25 bg-[#090b18]/70 px-3.5 py-2.5 text-sm text-[#f8fafc] placeholder:text-[#94a3b8]/60 shadow-inner shadow-black/20 transition-all outline-none focus-visible:border-[#06b6d4] focus-visible:ring-2 focus-visible:ring-[#06b6d4]/30 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-rose-500 aria-invalid:ring-2 aria-invalid:ring-rose-500/20 leading-relaxed",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
