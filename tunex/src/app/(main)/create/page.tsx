import Link from "next/link";
import { ListMusic, ArrowRight, ArrowLeft, Sparkles, Radio } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AuthGuard } from "@/components/auth/AuthGuard";

export default function CreatePage() {
  const options = [
    {
      title: "Create Playlist",
      href: "/create-playlist",
      badge: "Standard",
      icon: ListMusic,
      color: "cyan",
      desc: "Curate a personalized playlist, set custom themes, design artwork, and organize your favorite frequencies.",
    },
    {
      title: "Playlist Studio",
      href: "/playlist-studio",
      badge: "AI Powered",
      icon: Sparkles,
      color: "violet",
      desc: "Synthesize target mood mixes, tempo curves, and language preferences dynamically with our algorithm engine.",
    },
    {
      title: "Party Mix",
      href: "/party-mix",
      badge: "Interactive",
      icon: Radio,
      color: "emerald",
      desc: "Create real-time synchronized group listening rooms with live vote-driven queue control for parties.",
    },
  ];

  return (
    <AuthGuard title="Verifying Creative Studio" subtitle="Loading your TuneX creation tools...">
    <div className="min-h-full bg-[#090b18] text-cyan-50 px-4 sm:px-6 lg:px-8 pt-8 pb-32 select-none">
      {/* Ambient Glows */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute -left-40 -top-40 size-[500px] rounded-full bg-violet-950/20 blur-[140px]" />
        <div className="absolute -right-40 top-20 size-[450px] rounded-full bg-cyan-950/20 blur-[140px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-5xl">
        {/* Back Link */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/20 bg-white/[0.03] px-3.5 py-2 text-xs font-semibold text-cyan-200 transition-all hover:border-cyan-400 hover:bg-cyan-500/10 mb-8"
        >
          <ArrowLeft className="size-4" />
          <span>Back to Home</span>
        </Link>

        {/* Header */}
        <div className="mb-10">
          <Badge variant="outline" className="border-cyan-500/30 bg-cyan-500/10 text-cyan-300 text-xs font-mono uppercase tracking-widest mb-3">
            Creative Hub
          </Badge>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white mb-3">
            What would you like to create?
          </h1>
          <p className="text-base text-cyan-300/60 max-w-2xl">
            Choose your creative canvas — assemble personal playlists, invoke the algorithmic architect, or initiate a live party session.
          </p>
        </div>

        {/* Options Grid */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {options.map((opt) => {
            const Icon = opt.icon;
            return (
              <Link key={opt.href} href={opt.href} className="group block">
                <Card className="h-full border-cyan-500/20 bg-gradient-to-b from-white/[0.03] to-[#111A32] p-6 transition-all duration-300 hover:border-cyan-400/50 hover:shadow-[0_0_30px_rgba(6,182,212,0.2)] hover:-translate-y-1">
                  <CardContent className="p-0 flex flex-col justify-between h-full">
                    <div>
                      <div className="flex items-center justify-between mb-5">
                        <div className="grid size-12 place-items-center rounded-2xl border border-cyan-500/30 bg-cyan-500/15 text-cyan-300 shadow-[0_0_20px_rgba(6,182,212,0.2)] transition-transform group-hover:scale-110">
                          <Icon className="size-6" />
                        </div>
                        <Badge variant="outline" className="border-cyan-500/30 bg-cyan-950/40 text-cyan-200 text-[10px] font-mono">
                          {opt.badge}
                        </Badge>
                      </div>

                      <h2 className="text-xl font-bold text-white mb-2 group-hover:text-cyan-300 transition-colors">
                        {opt.title}
                      </h2>
                      <p className="text-xs text-cyan-300/60 leading-relaxed mb-6">
                        {opt.desc}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-400 group-hover:text-cyan-300 pt-4 border-t border-white/5">
                      <span>Launch Studio</span>
                      <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
    </AuthGuard>
  );
}
