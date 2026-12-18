import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { TuneXBrand } from "@/components/ui/TuneXBrand";

export default function CookiesPage() {
  return (
    <div className="min-h-screen bg-[#090b18] text-cyan-50 relative select-none">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgba(6,182,212,0.06),transparent_50%),radial-gradient(ellipse_at_70%_80%,rgba(59,130,246,0.04),transparent_50%)] pointer-events-none" />
      <div className="relative z-10 mx-auto max-w-3xl px-4 py-12 md:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-xs font-semibold text-cyan-300/70 hover:text-cyan-200 transition-colors group mb-8"
        >
          <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
          <TuneXBrand compact={true} />
          <span>Back to TuneX</span>
        </Link>

        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white mb-2">Cookie Policy</h1>
        <p className="text-xs font-mono text-cyan-300/60 mb-8">Last updated: 2026 • TuneX Audio Platform</p>

        <div className="space-y-6 text-sm leading-relaxed text-slate-300/90 font-sans">
          <p>
            This Cookie Policy explains how TuneX uses cookies and similar
            technologies to recognize you when you visit our music streaming platform.
          </p>

          <h2 className="text-lg font-bold text-cyan-100 tracking-tight">1. What Are Cookies</h2>
          <p>
            Cookies are small text tokens stored on your device that allow TuneX
            to preserve your audio playback preferences, volume level, active queue, and authentication state.
          </p>

          <h2 className="text-lg font-bold text-cyan-100 tracking-tight">2. How We Use Cookies</h2>
          <p>
            We use strictly necessary cookies for authentication sessions and
            functional cookies for equalizer presets and audio speed settings.
          </p>
        </div>
      </div>
    </div>
  );
}
