import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import ClientClerkProvider from "./ClientClerkProvider";
import GlobalPlayer from "@/app/components/GlobalPlayer";
import { UserPresenceTracker } from "@/app/components/UserPresenceTracker";
import { TimezoneProvider } from "@/components/providers/TimezoneProvider";
import { PersonalizationProvider } from "@/components/providers/PersonalizationProvider";
import { ConnectProvider } from "@/components/connect/ConnectProvider";
import { isAbortError } from "@/lib/media";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

if (typeof window !== "undefined") {
  window.addEventListener("unhandledrejection", (event) => {
    if (isAbortError(event.reason)) {
      event.preventDefault();
    }
  });
}

export const metadata: Metadata = {
  title: "TuneX — Powered by WorldX Team",
  description: "TuneX — Premium futuristic music streaming platform. Powered by WorldX Team.",
  icons: {
    icon: [
      { url: "/icon.png?v=2", type: "image/png" },
      { url: "/favicon.ico?v=2", sizes: "any" },
      { url: "/icon.png", type: "image/png" },
    ],
    shortcut: "/icon.png?v=2",
    apple: "/apple-icon.png?v=2",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${spaceGrotesk.variable} font-sans h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col bg-[#080b16] text-[#f8fafc] selection:bg-cyan-500/25 selection:text-cyan-200">
        <ClientClerkProvider>
          <ConnectProvider>
            <UserPresenceTracker />
            <TooltipProvider>
              <TimezoneProvider />
              <PersonalizationProvider />
              {children}
            </TooltipProvider>
            <GlobalPlayer />
            <Toaster />
          </ConnectProvider>
        </ClientClerkProvider>
      </body>
    </html>
  );
}
