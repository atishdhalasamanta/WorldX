/**
 * Theme configuration for TuneX authentication pages
 * Each flow has its own distinct music-inspired color palette, gradients, and audio visualizer identity
 */

export type AuthTheme =
  | "user-login"
  | "user-signup"
  | "admin-login"
  | "admin-register"
  | "secret-code"
  | "forgot-password"
  | "forgot-secret-code";

export interface AuthThemeConfig {
  name: string;
  // Background colors
  bgBase: string;
  bgGradient1: string;
  bgGradient2: string;
  bgGradient3: string;
  // Accent colors
  primaryAccent: string;
  secondaryAccent: string;
  tertiaryAccent: string;
  // Border and glow colors
  borderColor: string;
  glowColor: string;
  // Text colors
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  // Icon colors
  iconColor: string;
  // Status colors
  successBg: string;
  successText: string;
  errorBg: string;
  errorText: string;
  // Music visualization identity
  visualizerType:
    | "user-login"
    | "user-signup"
    | "admin-login"
    | "admin-register"
    | "secret-code"
    | "forgot-password"
    | "forgot-secret-code";
  waveformColor1: string;
  waveformColor2: string;
  buttonGradient: string;
  buttonHoverShadow: string;
  // Animation timing
  animationSpeed: string;
}

export const authThemes: Record<AuthTheme, AuthThemeConfig> = {
  // 1. User Login: Midnight blue, electric cyan, and neon violet.
  "user-login": {
    name: "Midnight Blue + Electric Cyan + Neon Violet",
    bgBase: "#080B16",
    bgGradient1: "rgba(6, 182, 212, 0.28)",
    bgGradient2: "rgba(99, 102, 241, 0.26)",
    bgGradient3: "rgba(17, 26, 50, 0.65)",
    primaryAccent: "#06B6D4",
    secondaryAccent: "#6366F1",
    tertiaryAccent: "#8B5CF6",
    borderColor: "rgba(38, 52, 81, 0.8)",
    glowColor: "rgba(6, 182, 212, 0.45)",
    textPrimary: "#F8FAFC",
    textSecondary: "#B8C4D9",
    textMuted: "#8291AA",
    iconColor: "#06B6D4",
    successBg: "rgba(34, 197, 94, 0.15)",
    successText: "#22C55E",
    errorBg: "rgba(239, 68, 68, 0.15)",
    errorText: "#EF4444",
    visualizerType: "user-login",
    waveformColor1: "#06B6D4",
    waveformColor2: "#6366F1",
    buttonGradient: "linear-gradient(115deg, #06B6D4 0%, #6366F1 50%, #8B5CF6 90%, #06B6D4 120%)",
    buttonHoverShadow: "0 16px 40px -10px rgba(6, 182, 212, 0.65)",
    animationSpeed: "12s",
  },

  // 2. User Registration: Deep indigo, electric blue, and luminous aqua.
  "user-signup": {
    name: "Deep Indigo + Electric Blue + Luminous Aqua",
    bgBase: "#080B16",
    bgGradient1: "rgba(56, 189, 248, 0.28)",
    bgGradient2: "rgba(99, 102, 241, 0.26)",
    bgGradient3: "rgba(17, 26, 50, 0.65)",
    primaryAccent: "#38bdf8",
    secondaryAccent: "#6366F1",
    tertiaryAccent: "#8B5CF6",
    borderColor: "rgba(38, 52, 81, 0.8)",
    glowColor: "rgba(56, 189, 248, 0.45)",
    textPrimary: "#F8FAFC",
    textSecondary: "#B8C4D9",
    textMuted: "#8291AA",
    iconColor: "#38bdf8",
    successBg: "rgba(34, 197, 94, 0.15)",
    successText: "#22C55E",
    errorBg: "rgba(239, 68, 68, 0.15)",
    errorText: "#EF4444",
    visualizerType: "user-signup",
    waveformColor1: "#38bdf8",
    waveformColor2: "#6366F1",
    buttonGradient: "linear-gradient(115deg, #38bdf8 0%, #6366F1 50%, #8B5CF6 90%, #38bdf8 125%)",
    buttonHoverShadow: "0 16px 40px -10px rgba(56, 189, 248, 0.65)",
    animationSpeed: "11s",
  },

  // 3. Admin Login: Midnight Navy, Electric Cyan, and Neon Violet
  "admin-login": {
    name: "Midnight Navy + Electric Cyan + Neon Violet",
    bgBase: "#080B16",
    bgGradient1: "rgba(6, 182, 212, 0.28)",
    bgGradient2: "rgba(99, 102, 241, 0.26)",
    bgGradient3: "rgba(17, 26, 50, 0.70)",
    primaryAccent: "#06B6D4",
    secondaryAccent: "#6366F1",
    tertiaryAccent: "#8B5CF6",
    borderColor: "rgba(38, 52, 81, 0.8)",
    glowColor: "rgba(6, 182, 212, 0.45)",
    textPrimary: "#F8FAFC",
    textSecondary: "#B8C4D9",
    textMuted: "#8291AA",
    iconColor: "#06B6D4",
    successBg: "rgba(34, 197, 94, 0.15)",
    successText: "#22C55E",
    errorBg: "rgba(239, 68, 68, 0.15)",
    errorText: "#EF4444",
    visualizerType: "admin-login",
    waveformColor1: "#06B6D4",
    waveformColor2: "#6366F1",
    buttonGradient: "linear-gradient(115deg, #06B6D4 0%, #6366F1 48%, #8B5CF6 85%, #06B6D4 120%)",
    buttonHoverShadow: "0 16px 40px -10px rgba(6, 182, 212, 0.65)",
    animationSpeed: "10s",
  },

  // 4. Admin Registration: Deep Midnight Indigo, Electric Violet, and Restrained Magenta
  "admin-register": {
    name: "Midnight Indigo + Electric Violet + Restrained Magenta",
    bgBase: "#080B16",
    bgGradient1: "rgba(99, 102, 241, 0.28)",
    bgGradient2: "rgba(139, 92, 246, 0.24)",
    bgGradient3: "rgba(6, 182, 212, 0.20)",
    primaryAccent: "#6366F1",
    secondaryAccent: "#06B6D4",
    tertiaryAccent: "#8B5CF6",
    borderColor: "rgba(38, 52, 81, 0.8)",
    glowColor: "rgba(99, 102, 241, 0.45)",
    textPrimary: "#F8FAFC",
    textSecondary: "#B8C4D9",
    textMuted: "#8291AA",
    iconColor: "#6366F1",
    successBg: "rgba(34, 197, 94, 0.15)",
    successText: "#22C55E",
    errorBg: "rgba(239, 68, 68, 0.15)",
    errorText: "#EF4444",
    visualizerType: "admin-register",
    waveformColor1: "#6366F1",
    waveformColor2: "#06B6D4",
    buttonGradient: "linear-gradient(115deg, #6366F1 0%, #8B5CF6 45%, #06B6D4 85%, #6366F1 120%)",
    buttonHoverShadow: "0 16px 40px -10px rgba(99, 102, 241, 0.65)",
    animationSpeed: "9s",
  },

  // 5. Secret-Code Verification: Midnight purple with animated violet and magenta waveforms.
  "secret-code": {
    name: "Midnight Purple + Animated Violet + Magenta Waveforms",
    bgBase: "#080B16",
    bgGradient1: "rgba(99, 102, 241, 0.28)",
    bgGradient2: "rgba(6, 182, 212, 0.24)",
    bgGradient3: "rgba(17, 26, 50, 0.65)",
    primaryAccent: "#06B6D4",
    secondaryAccent: "#6366F1",
    tertiaryAccent: "#8B5CF6",
    borderColor: "rgba(38, 52, 81, 0.8)",
    glowColor: "rgba(6, 182, 212, 0.45)",
    textPrimary: "#F8FAFC",
    textSecondary: "#B8C4D9",
    textMuted: "#8291AA",
    iconColor: "#06B6D4",
    successBg: "rgba(34, 197, 94, 0.15)",
    successText: "#22C55E",
    errorBg: "rgba(239, 68, 68, 0.15)",
    errorText: "#EF4444",
    visualizerType: "secret-code",
    waveformColor1: "#06B6D4",
    waveformColor2: "#6366F1",
    buttonGradient: "linear-gradient(115deg, #06B6D4 0%, #6366F1 50%, #8B5CF6 88%, #06B6D4 122%)",
    buttonHoverShadow: "0 16px 40px -10px rgba(6, 182, 212, 0.65)",
    animationSpeed: "8s",
  },

  // 6. Forgot Password: Deep ocean blue with cyan frequency lines and blue lighting.
  "forgot-password": {
    name: "Deep Ocean Blue + Cyan Frequency Lines + Blue Lighting",
    bgBase: "#080B16",
    bgGradient1: "rgba(6, 182, 212, 0.28)",
    bgGradient2: "rgba(99, 102, 241, 0.26)",
    bgGradient3: "rgba(17, 26, 50, 0.65)",
    primaryAccent: "#06B6D4",
    secondaryAccent: "#6366F1",
    tertiaryAccent: "#8B5CF6",
    borderColor: "rgba(38, 52, 81, 0.8)",
    glowColor: "rgba(6, 182, 212, 0.45)",
    textPrimary: "#F8FAFC",
    textSecondary: "#B8C4D9",
    textMuted: "#8291AA",
    iconColor: "#06B6D4",
    successBg: "rgba(34, 197, 94, 0.15)",
    successText: "#22C55E",
    errorBg: "rgba(239, 68, 68, 0.15)",
    errorText: "#EF4444",
    visualizerType: "forgot-password",
    waveformColor1: "#06B6D4",
    waveformColor2: "#6366F1",
    buttonGradient: "linear-gradient(115deg, #06B6D4 0%, #6366F1 50%, #8B5CF6 88%, #06B6D4 120%)",
    buttonHoverShadow: "0 16px 40px -10px rgba(6, 182, 212, 0.65)",
    animationSpeed: "10s",
  },

  // 7. Forgot Secret Code: Deep emerald with teal waveforms and green ambient lighting.
  "forgot-secret-code": {
    name: "Deep Emerald + Teal Waveforms + Green Ambient Lighting",
    bgBase: "#080B16",
    bgGradient1: "rgba(6, 182, 212, 0.28)",
    bgGradient2: "rgba(34, 197, 94, 0.24)",
    bgGradient3: "rgba(17, 26, 50, 0.65)",
    primaryAccent: "#06B6D4",
    secondaryAccent: "#22C55E",
    tertiaryAccent: "#6366F1",
    borderColor: "rgba(38, 52, 81, 0.8)",
    glowColor: "rgba(6, 182, 212, 0.45)",
    textPrimary: "#F8FAFC",
    textSecondary: "#B8C4D9",
    textMuted: "#8291AA",
    iconColor: "#06B6D4",
    successBg: "rgba(34, 197, 94, 0.15)",
    successText: "#22C55E",
    errorBg: "rgba(239, 68, 68, 0.15)",
    errorText: "#EF4444",
    visualizerType: "forgot-secret-code",
    waveformColor1: "#06B6D4",
    waveformColor2: "#22C55E",
    buttonGradient: "linear-gradient(115deg, #06B6D4 0%, #22C55E 50%, #6366F1 88%, #06B6D4 122%)",
    buttonHoverShadow: "0 16px 40px -10px rgba(6, 182, 212, 0.65)",
    animationSpeed: "9s",
  },
};
