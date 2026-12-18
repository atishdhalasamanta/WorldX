import { dark } from "@clerk/themes";

/**
 * User Login Clerk Theme:
 * Midnight Blue, Electric Cyan (#06B6D4), and Neon Violet (#8b5cf6)
 */
export const clerkAppearanceLogin = {
  theme: dark,
  variables: {
    colorBackground: "transparent",
    colorPrimary: "#06B6D4",
    colorDanger: "#f43f5e",
    colorSuccess: "#10b981",
    colorText: "#f0fdfa",
    colorTextSecondary: "#a5f3fc",
    colorInputBackground: "rgba(8, 12, 24, 0.75)",
    colorInputText: "#f0fdfa",
    borderRadius: "1rem",
    spacingUnit: "0.75rem",
  },
  elements: {
    card: "bg-transparent shadow-none border-0 p-0",
    header: "text-[#f0fdfa]",
    headerTitle: "text-[#06B6D4] font-bold text-xl",
    headerSubtitle: "text-[#a5f3fc]/80 text-sm",
    socialButtonsBlockButton:
      "bg-[#0a0f20]/90 border border-[#06B6D4]/25 text-[#f0fdfa] hover:border-[#06B6D4]/60 hover:bg-[#101730] hover:shadow-[0_0_25px_rgba(6,212,223,0.3)] transition-all duration-300 rounded-xl h-auto py-2.5",
    socialButtonsBlockButtonText: "text-[#e0f2fe] font-medium text-xs",
    socialButtonsBlockButtonIcon: "text-[#f0fdfa]",
    providerIcon__apple: "![--cl-icon-fill:#f0fdfa] ![filter:none]",
    socialButtonsBlockButtonIconGoogle: "text-[#f0fdfa]",
    socialButtonsBlockButtonIconMeta: "text-[#f0fdfa]",
    socialButtonsBlockButtonIconGithub: "text-[#f0fdfa]",
    socialButtonsBlockButtonIconMicrosoft: "text-[#f0fdfa]",
    socialButtonsBlockButtonIconX: "text-[#f0fdfa]",
    socialButtonsBlockButtonIconLinkedIn: "text-[#f0fdfa]",
    socialButtonsBlockButtonIconGitHub: "text-[#f0fdfa]",
    formLabel: "text-[#a5f3fc] text-xs font-semibold mb-1 tracking-wide",
    formInput:
      "bg-[#080d1c] border border-[#06B6D4]/20 text-[#f0fdfa] rounded-xl focus:border-[#06B6D4] focus:ring-2 focus:ring-[#06B6D4]/40 transition-all duration-200 px-4 py-2.5 h-auto placeholder:text-[#64748b]",
    formButtonPrimary:
      "bg-gradient-to-r from-[#06B6D4] via-[#3b82f6] to-[#8b5cf6] hover:opacity-95 text-[#030712] font-bold rounded-xl shadow-[0_10px_28px_-10px_rgba(6,212,223,0.7)] hover:shadow-[0_16px_40px_-10px_rgba(6,212,223,0.85)] transition-all duration-300 h-auto py-3 text-sm active:scale-[0.98]",
    footerActionText: "text-[#a5f3fc]/70 text-xs",
    footerActionLink:
      "text-[#06B6D4] hover:text-[#8b5cf6] font-semibold transition-colors duration-200 text-xs",
  },
} as const;

/**
 * User Registration Clerk Theme:
 * Deep Indigo, Electric Blue (#3b82f6), and Luminous Aqua (#38bdf8)
 */
export const clerkAppearanceSignup = {
  theme: dark,
  variables: {
    colorBackground: "transparent",
    colorPrimary: "#38bdf8",
    colorDanger: "#f43f5e",
    colorSuccess: "#10b981",
    colorText: "#f0f9ff",
    colorTextSecondary: "#bae6fd",
    colorInputBackground: "rgba(6, 10, 24, 0.75)",
    colorInputText: "#f0f9ff",
    borderRadius: "1rem",
    spacingUnit: "0.75rem",
  },
  elements: {
    card: "bg-transparent shadow-none border-0 p-0",
    header: "text-[#f0f9ff]",
    headerTitle: "text-[#38bdf8] font-bold text-xl",
    headerSubtitle: "text-[#bae6fd]/80 text-sm",
    socialButtonsBlockButton:
      "bg-[#080e24]/90 border border-[#38bdf8]/25 text-[#f0f9ff] hover:border-[#38bdf8]/60 hover:bg-[#0f1a40] hover:shadow-[0_0_25px_rgba(56,189,248,0.3)] transition-all duration-300 rounded-xl h-auto py-2.5",
    socialButtonsBlockButtonText: "text-[#bae6fd] font-medium text-xs",
    socialButtonsBlockButtonIcon: "text-[#f0f9ff]",
    providerIcon__apple: "![--cl-icon-fill:#f0f9ff] ![filter:none]",
    socialButtonsBlockButtonIconGoogle: "text-[#f0f9ff]",
    socialButtonsBlockButtonIconMeta: "text-[#f0f9ff]",
    socialButtonsBlockButtonIconGithub: "text-[#f0f9ff]",
    socialButtonsBlockButtonIconMicrosoft: "text-[#f0f9ff]",
    socialButtonsBlockButtonIconX: "text-[#f0f9ff]",
    socialButtonsBlockButtonIconLinkedIn: "text-[#f0f9ff]",
    socialButtonsBlockButtonIconGitHub: "text-[#f0f9ff]",
    formLabel: "text-[#bae6fd] text-xs font-semibold mb-1 tracking-wide",
    formInput:
      "bg-[#060b1e] border border-[#38bdf8]/20 text-[#f0f9ff] rounded-xl focus:border-[#38bdf8] focus:ring-2 focus:ring-[#38bdf8]/40 transition-all duration-200 px-4 py-2.5 h-auto placeholder:text-[#64748b]",
    formButtonPrimary:
      "bg-gradient-to-r from-[#38bdf8] via-[#3b82f6] to-[#6366f1] hover:opacity-95 text-[#020617] font-bold rounded-xl shadow-[0_10px_28px_-10px_rgba(56,189,248,0.7)] hover:shadow-[0_16px_40px_-10px_rgba(56,189,248,0.85)] transition-all duration-300 h-auto py-3 text-sm active:scale-[0.98]",
    footerActionText: "text-[#bae6fd]/70 text-xs",
    footerActionLink:
      "text-[#38bdf8] hover:text-[#3b82f6] font-semibold transition-colors duration-200 text-xs",
  },
} as const;

export const clerkAppearance = clerkAppearanceLogin;
