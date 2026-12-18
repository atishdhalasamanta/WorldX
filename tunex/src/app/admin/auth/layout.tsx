import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "TuneX Studio — Admin Authentication",
  description: "Management and operational workspace authorization. Powered by WorldX Team.",
};

export default function AdminAuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-dvh w-full bg-[#080b16] text-[#f8fafc] flex flex-col justify-between overflow-x-hidden selection:bg-cyan-500/25 selection:text-cyan-200">
      <div className="fixed inset-0 pointer-events-none z-0" aria-hidden="true">
        <div className="absolute top-0 right-1/4 h-[500px] w-[500px] rounded-full bg-violet-600/[0.08] blur-[140px]" />
        <div className="absolute bottom-1/4 left-1/4 h-[600px] w-[600px] rounded-full bg-cyan-600/[0.06] blur-[160px]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(139,92,246,0.06)_0%,_transparent_65%)]" />
      </div>
      <div className="relative z-10 flex-1 flex flex-col">
        {children}
      </div>
    </div>
  );
}
