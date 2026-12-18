import { cn } from "@/lib/utils"

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        "animate-pulse rounded-xl bg-[#17213B]/80 border border-[#263451]/30",
        className
      )}
      {...props}
    />
  )
}

export { Skeleton }
