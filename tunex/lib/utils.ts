import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDuration(seconds: number | null | undefined): string {
  if (!seconds || !Number.isFinite(seconds)) return "--"
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, "0")}`
}

export async function getAudioDurationFromFile(file: File): Promise<number | null> {
  try {
    const audio = new Audio()
    const url = URL.createObjectURL(file)
    audio.src = url
    await new Promise<void>((resolve, reject) => {
      const onReady = () => resolve()
      const onError = () => {
        URL.revokeObjectURL(url)
        reject(new Error("Failed to load audio metadata"))
      }
      audio.addEventListener("loadedmetadata", onReady, { once: true })
      audio.addEventListener("error", onError, { once: true })
      setTimeout(() => {
        URL.revokeObjectURL(url)
        reject(new Error("Audio metadata load timeout"))
      }, 5000)
    })
    const duration = audio.duration
    URL.revokeObjectURL(url)
    if (duration && Number.isFinite(duration) && duration > 0) {
      return Math.round(duration)
    }
    return null
  } catch {
    return null
  }
}
