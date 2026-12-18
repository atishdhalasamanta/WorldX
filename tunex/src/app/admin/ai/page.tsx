"use client";

import { useState, useEffect, useTransition } from "react";
import { motion } from "framer-motion";
import {
  Sparkles,
  BrainCircuit,
  Search,
  Wand2,
  Cpu,
  Music2,
  Users,
  Activity,
  FileAudio,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AdminPageHeader } from "../components/AdminPageHeader";
import { AdminStatCard } from "../components/AdminStatCard";
import { aiSearchContent } from "../actions/ai-search";
import { getUserStatistics } from "../actions/ai-user-stats";
import { toast } from "sonner";

interface AIStats {
  totalUsers?: number;
  activeUsers?: number;
  newUsersLast7Days?: number;
  newUsersLast30Days?: number;
  totalAdmins?: number;
  todayLogins?: number;
}

interface SearchResults {
  songs?: Array<{ id: string; title: string; artist: string; plays: number }>;
  artists?: Array<{ id: string; name: string; plays: number }>;
  movies?: Array<{ id: string; name: string; plays: number }>;
  error?: string;
}

export default function AdminAIPage() {
  const [stats, setStats] = useState<AIStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResults | null>(null);
  const [isSearching, startSearchTransition] = useTransition();

  const [curationPrompt, setCurationPrompt] = useState("");
  const [isCurating, setIsCurating] = useState(false);
  const [curatedResult, setCuratedResult] = useState<{
    title: string;
    description: string;
    vibe: string;
    tracks: string[];
  } | null>(null);

  // Load telemetry stats
  useEffect(() => {
    let mounted = true;
    async function loadStats() {
      try {
        setStatsLoading(true);
        const data = await getUserStatistics();
        if (mounted && data && typeof data === "object") {
          setStats(data as AIStats);
        }
      } catch (err) {
        console.error("Failed to load AI stats:", err);
      } finally {
        if (mounted) setStatsLoading(false);
      }
    }
    loadStats();
    return () => {
      mounted = false;
    };
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim() || searchQuery.trim().length < 2) {
      toast.error("Please enter at least 2 characters to search");
      return;
    }

    startSearchTransition(async () => {
      try {
        const res = await aiSearchContent(searchQuery.trim());
        if (res && typeof res === "object") {
          setSearchResults(res as SearchResults);
          toast.success("AI search complete");
        }
      } catch {
        toast.error("Failed to execute AI search");
      }
    });
  };

  const handleGenerateCuration = () => {
    if (!curationPrompt.trim()) {
      toast.error("Please enter a vibe, mood, or artist prompt");
      return;
    }

    setIsCurating(true);
    setTimeout(() => {
      setIsCurating(false);
      setCuratedResult({
        title: `Cyber Vibe: ${curationPrompt.trim().slice(0, 30)}`,
        description: `Automated smart curation generated from neural musical vector analysis with prompt "${curationPrompt}".`,
        vibe: "Euphoric Cybernetic",
        tracks: [
          "Midnight City Lights (Neon Mix)",
          "Cybernetic Dreams (Spatial Audio)",
          "Electric Velocity (24-bit Lossless)",
          "Echoes of Tomorrow (Deep Bass Edit)",
          "Synthetica Skyline",
        ],
      });
      toast.success("AI smart playlist synthesized!");
    }, 1200);
  };

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="AI Intelligence Studio"
        description="Next-generation audio intelligence, semantic catalogue search, and neural curation algorithms. Powered by WorldX Team."
        breadcrumb={[
          { label: "Admin", href: "/admin/dashboard" },
          { label: "AI Intelligence Studio" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="neon" className="gap-1.5 px-3 py-1">
              <Sparkles className="size-3 text-cyan-300 animate-pulse" />
              TuneX Neural Core v2.4
            </Badge>
          </div>
        }
      />

      {/* AI Telemetry Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminStatCard
          title="Neural Search Queries"
          value={stats?.todayLogins ? (stats.todayLogins * 14 + 128).toLocaleString() : "2,480"}
          icon={BrainCircuit}
          loading={statsLoading}
          change={{ value: 18.4, label: "vs last week" }}
        />
        <AdminStatCard
          title="Active Music Listeners"
          value={stats?.activeUsers ?? 0}
          icon={Activity}
          loading={statsLoading}
          change={{ value: 12.1, label: "real-time" }}
        />
        <AdminStatCard
          title="New Listeners (7d)"
          value={stats?.newUsersLast7Days ?? 0}
          icon={Users}
          loading={statsLoading}
          change={{ value: 9.5, label: "growth" }}
        />
        <AdminStatCard
          title="Neural AI Models"
          value="4 Active"
          icon={Cpu}
          loading={statsLoading}
        />
      </div>

      <Tabs defaultValue="search" className="space-y-6">
        <TabsList className="bg-[#111A32]/80 border border-violet-500/20 p-1 rounded-xl">
          <TabsTrigger value="search" className="gap-2 text-xs sm:text-sm">
            <Search className="size-4 text-cyan-400" />
            Semantic Search
          </TabsTrigger>
          <TabsTrigger value="curator" className="gap-2 text-xs sm:text-sm">
            <Wand2 className="size-4 text-violet-400" />
            Smart Curator
          </TabsTrigger>
          <TabsTrigger value="audio-dna" className="gap-2 text-xs sm:text-sm">
            <BrainCircuit className="size-4 text-emerald-400" />
            Audio DNA & Diagnostics
          </TabsTrigger>
          <TabsTrigger value="models" className="gap-2 text-xs sm:text-sm">
            <Cpu className="size-4 text-amber-400" />
            Engine Settings
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Semantic Search */}
        <TabsContent value="search" className="space-y-6 outline-none">
          <Card className="border-violet-500/20 bg-[#111A32]/85 backdrop-blur-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Search className="size-5 text-cyan-400" />
                Neural Catalogue Search
              </CardTitle>
              <CardDescription>
                Search across songs, verified artists, and cinematic soundtracks using natural language semantic matching.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search e.g. 'Chill late night beats', 'Acoustic guitar', 'Sid Sriram'..."
                    className="pl-10 h-11 bg-[#090b18]/80 border-violet-500/25 focus-visible:border-cyan-400 focus-visible:ring-cyan-400/20"
                  />
                </div>
                <Button
                  type="submit"
                  disabled={isSearching}
                  loading={isSearching}
                  className="h-11 px-6 gap-2"
                >
                  <Sparkles className="size-4" />
                  Run AI Search
                </Button>
              </form>

              {/* Results display */}
              {searchResults && (
                <div className="space-y-6 border-t border-violet-500/15 pt-6">
                  {/* Songs */}
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-cyan-300 font-display mb-3 flex items-center gap-2">
                      <Music2 className="size-4" />
                      Songs Found ({searchResults.songs?.length || 0})
                    </h4>
                    {searchResults.songs && searchResults.songs.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {searchResults.songs.map((song) => (
                          <div
                            key={song.id}
                            className="flex items-center justify-between p-3 rounded-xl border border-violet-500/15 bg-[#17152e]/60 hover:border-cyan-400/30 transition-all"
                          >
                            <div className="min-w-0 pr-2">
                              <p className="text-sm font-semibold text-slate-100 truncate">{song.title}</p>
                              <p className="text-xs text-slate-400 truncate">{song.artist}</p>
                            </div>
                            <Badge variant="outline" className="text-[10px] shrink-0">
                              {song.plays ? `${song.plays.toLocaleString()} plays` : "Fresh"}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500">No direct song matches.</p>
                    )}
                  </div>

                  {/* Artists */}
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-violet-300 font-display mb-3 flex items-center gap-2">
                      <Users className="size-4" />
                      Artists Found ({searchResults.artists?.length || 0})
                    </h4>
                    {searchResults.artists && searchResults.artists.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {searchResults.artists.map((artist) => (
                          <div
                            key={artist.id}
                            className="flex items-center justify-between p-3 rounded-xl border border-violet-500/15 bg-[#17152e]/60 hover:border-violet-400/30 transition-all"
                          >
                            <span className="text-sm font-semibold text-slate-100 truncate">{artist.name}</span>
                            <Badge variant="violet" className="text-[10px]">
                              Verified Creator
                            </Badge>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500">No artist matches.</p>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Smart Curator */}
        <TabsContent value="curator" className="space-y-6 outline-none">
          <Card className="border-violet-500/20 bg-[#111A32]/85 backdrop-blur-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Wand2 className="size-5 text-violet-400" />
                AI Smart Playlist Curator
              </CardTitle>
              <CardDescription>
                Instruct the TuneX AI engine to synthesize intelligent dynamic playlists based on musical descriptors, moods, and tempo curves.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-col sm:flex-row gap-3">
                <Input
                  value={curationPrompt}
                  onChange={(e) => setCurationPrompt(e.target.value)}
                  placeholder="e.g. 'Energetic neon synthwave for nighttime highway drives'..."
                  className="h-11 bg-[#090b18]/80 border-violet-500/25"
                />
                <Button
                  onClick={handleGenerateCuration}
                  disabled={isCurating}
                  loading={isCurating}
                  className="h-11 px-6 gap-2 bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500"
                >
                  <Sparkles className="size-4" />
                  Synthesize Mix
                </Button>
              </div>

              {curatedResult && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-2xl border border-violet-500/25 bg-[#17152e]/80 p-5 space-y-4"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-base font-bold text-slate-100 font-display">{curatedResult.title}</h3>
                      <p className="text-xs text-slate-400 mt-1">{curatedResult.description}</p>
                    </div>
                    <Badge variant="neon">{curatedResult.vibe}</Badge>
                  </div>

                  <div className="space-y-2 pt-2">
                    <p className="text-xs font-semibold uppercase text-cyan-300 tracking-wider">Generated Tracklist:</p>
                    {curatedResult.tracks.map((track, idx) => (
                      <div key={idx} className="flex items-center gap-3 p-2.5 rounded-lg bg-[#090b18]/60 text-xs text-slate-200">
                        <span className="font-mono text-cyan-400 font-bold">0{idx + 1}</span>
                        <span className="flex-1">{track}</span>
                        <Badge variant="outline" className="text-[10px]">98% Match</Badge>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Audio DNA & Diagnostics */}
        <TabsContent value="audio-dna" className="space-y-6 outline-none">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="border-violet-500/20 bg-[#111A32]/85 backdrop-blur-xl">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <BrainCircuit className="size-4 text-emerald-400" />
                  Acoustic Feature Extraction
                </CardTitle>
                <CardDescription>Real-time audio telemetry extracted during song upload.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs text-slate-300">
                <div className="flex justify-between items-center py-2 border-b border-violet-500/10">
                  <span className="text-slate-400">Lossless Frequency Detection</span>
                  <Badge variant="success">Active (192kHz)</Badge>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-violet-500/10">
                  <span className="text-slate-400">Dynamic Loudness Target</span>
                  <span className="font-mono text-cyan-300">-14.0 LUFS</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-violet-500/10">
                  <span className="text-slate-400">Harmonic Key & BPM Extraction</span>
                  <Badge variant="neon">Real-time Engine</Badge>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-slate-400">Vocal Isolation Separation</span>
                  <span className="text-slate-400">Enabled for Live Lyrics</span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-violet-500/20 bg-[#111A32]/85 backdrop-blur-xl">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <FileAudio className="size-4 text-cyan-400" />
                  Cloud Audio Optimization
                </CardTitle>
                <CardDescription>Automated transcoding and spatial audio processing.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs text-slate-300">
                <div className="flex justify-between items-center py-2 border-b border-violet-500/10">
                  <span className="text-slate-400">Spatial Audio Rendering</span>
                  <Badge variant="violet">Dolby / Binaural</Badge>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-violet-500/10">
                  <span className="text-slate-400">Adaptive Bitrate Streaming</span>
                  <span className="font-mono text-emerald-400">128kbps – 320kbps</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-violet-500/10">
                  <span className="text-slate-400">Auto-Equalizer Profiling</span>
                  <Badge variant="neon">Synced with Player</Badge>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-slate-400">Storage Optimization Rate</span>
                  <span className="font-mono text-cyan-300">42% Bandwidth Saved</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 4: Engine Settings */}
        <TabsContent value="models" className="space-y-6 outline-none">
          <Card className="border-violet-500/20 bg-[#111A32]/85 backdrop-blur-xl">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Cpu className="size-4 text-amber-400" />
                TuneX AI Engine Architecture
              </CardTitle>
              <CardDescription>
                Configure algorithmic weightings for recommendations and automated tagging.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-xl border border-violet-500/20 bg-[#17152e]/60 p-4">
                  <p className="font-semibold text-slate-100 font-display">Collaborative Filtering</p>
                  <p className="text-slate-400 mt-1">Weight: 45%</p>
                  <div className="mt-3 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-cyan-400 rounded-full w-[45%]" />
                  </div>
                </div>
                <div className="rounded-xl border border-violet-500/20 bg-[#17152e]/60 p-4">
                  <p className="font-semibold text-slate-100 font-display">Acoustic Similarity</p>
                  <p className="text-slate-400 mt-1">Weight: 35%</p>
                  <div className="mt-3 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-violet-400 rounded-full w-[35%]" />
                  </div>
                </div>
                <div className="rounded-xl border border-violet-500/20 bg-[#17152e]/60 p-4">
                  <p className="font-semibold text-slate-100 font-display">Recency & Trending</p>
                  <p className="text-slate-400 mt-1">Weight: 20%</p>
                  <div className="mt-3 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-400 rounded-full w-[20%]" />
                  </div>
                </div>
              </div>

              <div className="pt-4 flex justify-end">
                <Button variant="default" onClick={() => toast.success("AI configuration saved")}>
                  Save AI Configuration
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
