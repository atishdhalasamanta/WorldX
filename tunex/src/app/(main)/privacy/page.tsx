import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { TuneXBrand } from "@/components/ui/TuneXBrand";

export default function PrivacyPage() {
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

        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white mb-2">Privacy Policy</h1>
        <p className="text-xs font-mono text-cyan-300/60 mb-8">Last updated: 2026 • TuneX Audio Platform</p>

        <div className="space-y-6 text-sm leading-relaxed text-slate-300/90 font-sans">
          <p>
            TuneX (&quot;we&quot;, &quot;our&quot;, or &quot;us&quot;) is committed to
            protecting your privacy. This Privacy Policy explains how we collect,
            use, disclose, and safeguard your information when you use our music
            streaming platform.
          </p>

          <h2 className="text-lg font-bold text-cyan-100 tracking-tight">1. Information We Collect</h2>
          <p>
            We may collect information about you in a variety of ways, including
            when you create an account, stream music, interact with playlists,
            or contact our support team.
          </p>

          <h2 className="text-lg font-bold text-cyan-100 tracking-tight">2. How We Use Your Information</h2>
          <p>
            We use your data to power audio playback, generate personalized
            recommendations, maintain playlist libraries, and protect platform security.
          </p>

          <h2 className="text-lg font-bold text-cyan-100 tracking-tight">3. Data Protection & Security</h2>
          <p>
            Your listening history and authentication credentials are encrypted
            using industry-standard TLS protocols and authenticated via Clerk.
          </p>
        </div>
      </div>
    </div>
  );
}
