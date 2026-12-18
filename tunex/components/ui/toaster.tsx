"use client"

import { useToast } from "@/components/ui/use-toast"
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast"
import { CheckCircle2, AlertCircle, Info } from "lucide-react"

const icons = {
  default: Info,
  success: CheckCircle2,
  destructive: AlertCircle,
} as const

export function Toaster() {
  const { toasts } = useToast()

  return (
    <ToastProvider swipeDirection="right">
      {toasts.map(({ id, title, description, action, variant, ...props }) => {
        const Icon = icons[(variant as keyof typeof icons) ?? "default"]
        return (
          <Toast key={id} variant={variant} {...props}>
            <div className="flex items-start gap-3">
              <Icon
                className={
                  variant === "success"
                    ? "mt-0.5 size-5 shrink-0 text-green-400"
                    : variant === "destructive"
                      ? "mt-0.5 size-5 shrink-0 text-cyan-400"
                      : "mt-0.5 size-5 shrink-0 text-[#7c3aed]"
                }
              />
              <div className="grid gap-1">
                {title && <ToastTitle>{title}</ToastTitle>}
                {description && (
                  <ToastDescription>{description}</ToastDescription>
                )}
              </div>
            </div>
            {action}
            <ToastClose />
          </Toast>
        )
      })}
      <ToastViewport />
    </ToastProvider>
  )
}
