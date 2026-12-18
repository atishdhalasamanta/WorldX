import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "TuneX — Authentication",
  description: "Secure access to the TuneX music streaming platform. Powered by WorldX Team.",
};

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="relative min-h-dvh w-full bg-[#080b16] text-[#f8fafc] flex flex-col justify-between overflow-x-hidden selection:bg-cyan-500/25 selection:text-cyan-200">
      {/* Subtle atmospheric glow background */}
      <div className="fixed inset-0 pointer-events-none z-0" aria-hidden="true">
        <div className="absolute top-0 left-1/4 h-[500px] w-[500px] rounded-full bg-violet-600/[0.06] blur-[150px]" />
        <div className="absolute bottom-0 right-1/4 h-[500px] w-[500px] rounded-full bg-cyan-600/[0.05] blur-[150px]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.06)_0%,_transparent_60%)]" />
      </div>
      <div className="relative z-10 flex-1 flex flex-col">
        {children}
      </div>
    </div>
  );
}
