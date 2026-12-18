"use client"

import * as React from "react"
import { DayPicker, type DayPickerProps } from "react-day-picker"
import { cn } from "@/lib/utils"
import { buttonVariants } from "@/components/ui/button"

export type CalendarProps = DayPickerProps

function Calendar({ className, classNames, showOutsideDays = true, ...props }: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn("rdp-auto", className)}
      classNames={{
        months: "flex flex-col sm:flex-row gap-2",
        month: "flex flex-col gap-2",
        month_caption: "flex justify-center pt-1 relative items-center w-full",
        caption_label: "text-sm font-medium text-tx-primary",
        nav: "absolute z-10 flex items-center justify-between w-full",
        chevron: cn(
          buttonVariants({ variant: "ghost", size: "sm" }),
          "absolute z-10 hover:bg-violet-950/30 text-violet-300/70 hover:text-tx-hover",
        ),
        weekday: "text-[0.7rem] font-medium text-violet-300/70 w-9",
        weekdays: "flex justify-between",
        week: "flex w-full",
        day_button: cn(
          "relative flex size-9 items-center justify-center rounded-md border border-transparent text-sm font-normal transition-colors",
          "hover:bg-violet-950/30 hover:text-tx-hover focus:outline-none",
        ),
        range_start: "bg-violet-950/30 text-tx-primary",
        range_middle: "bg-violet-950/30",
        range_end: "bg-cyan-600 text-tx-primary font-bold",
        today: "bg-violet-950/30 font-bold text-cyan-400",
        selected:
          "bg-cyan-600 text-tx-primary font-bold hover:bg-cyan-500 hover:text-tx-primary focus:bg-cyan-500 focus:text-tx-primary",
        hidden: "invisible",
        ...classNames,
      }}
      {...props}
    />
  )
}

Calendar.displayName = "Calendar"

export { Calendar }
