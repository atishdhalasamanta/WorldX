import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { TuneXBrand } from "@/components/ui/TuneXBrand";

export default function TermsPage() {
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

        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white mb-2">Terms of Service</h1>
        <p className="text-xs font-mono text-cyan-300/60 mb-8">Last updated: 2026 • TuneX Audio Platform</p>

        <div className="space-y-6 text-sm leading-relaxed text-slate-300/90 font-sans">
          <p>
            By accessing or using TuneX, you agree to be bound by these Terms of
            Service. If you do not agree to these terms, please do not use our
            platform.
          </p>

          <h2 className="text-lg font-bold text-cyan-100 tracking-tight">1. Use of Service</h2>
          <p>
            TuneX provides a music streaming platform for personal,
            non-commercial use. You may use our services in accordance with
            these terms and applicable laws.
          </p>

          <h2 className="text-lg font-bold text-cyan-100 tracking-tight">2. User Accounts</h2>
          <p>
            You are responsible for maintaining the confidentiality of your
            account credentials and for all activities that occur under your
            account.
          </p>

          <h2 className="text-lg font-bold text-cyan-100 tracking-tight">3. Intellectual Property</h2>
          <p>
            All content provided on TuneX is the property of TuneX or its
            licensors and is protected by applicable intellectual property laws.
          </p>

          <h2 className="text-lg font-bold text-cyan-100 tracking-tight">4. Contact Us</h2>
          <p>
            For questions about these Terms, please reach out through our
            support page or customer care channels.
          </p>
        </div>
      </div>
    </div>
  );
}
