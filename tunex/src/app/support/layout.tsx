import { SupportPageHeader } from "@/components/support/SupportPageHeader";

export default function SupportLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="relative min-h-dvh w-full bg-[#090b18] text-foreground flex flex-col">
      {/* Soft ambient glow that anchors the standalone support theme */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 size-[40rem] rounded-full bg-cyan-600/10 blur-3xl" />
        <div className="absolute top-1/3 -right-32 size-[28rem] rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="absolute bottom-0 -left-32 size-[28rem] rounded-full bg-violet-500/10 blur-3xl" />
      </div>

      <div className="relative z-10 flex flex-1 flex-col">
        <SupportPageHeader />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 lg:px-8 pb-20">
          {children}
        </main>
      </div>
    </div>
  );
}

