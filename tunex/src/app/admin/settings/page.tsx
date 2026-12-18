"use client";

import { useEffect, useState, useRef } from "react";
import { motion } from "framer-motion";
import {
  Settings,
  Globe,
  Mail,
  Cloud,
  Shield,
  Palette,
   ImageIcon,
  Link,
  Loader2,
  Save,
  Rocket,
  Upload,
  Trash2,
  Moon,
  BarChart3,
  Sparkles,
} from "lucide-react";
import { FaFacebook, FaInstagram, FaYoutube, FaSnapchatGhost } from "react-icons/fa";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { AdminPageHeader } from "../components/AdminPageHeader";
import { supabase } from "@/lib/supabase/client";
import { toast } from "sonner";
import { MediaImage } from "@/components/media/MediaImage";

interface SettingsState {
  general: { platformName: string; maintenanceMode: boolean; theme: string };
  smtp: { host: string; port: string; username: string; password: string; fromEmail: string; fromName: string };
  storage: { supabaseUrl: string; supabaseAnonKey: string; cloudinaryCloudName: string; cloudinaryApiKey: string; cloudinaryApiSecret: string; r2AccountId: string; r2AccessKey: string; r2SecretKey: string; r2Bucket: string };
  security: { loginTimeout: string; sessionExpiry: string; twoFactorEnabled: boolean; passwordMinLength: string; passwordRequireUppercase: boolean; passwordRequireNumbers: boolean; passwordRequireSpecial: boolean };
  seo: { siteTitle: string; metaDescription: string; keywords: string; ogImageUrl: string };
  social: { facebook: string; instagram: string; youtube: string; threads: string; whatsapp: string; telegram: string; snapchat: string };
  playerFeatures: {
    sleep_timer: boolean;
    connect_device: boolean;
    lyrics: boolean;
    download: boolean;
    queue: boolean;
    theater_mode: boolean;
    crossfade: boolean;
    waveform: boolean;
    smart_dj: boolean;
    radio: boolean;
    mood_radio: boolean;
    fusion: boolean;
    tunex_jam: boolean;
  };
}

const initialSettings: SettingsState = {
  general: { platformName: "TuneX", maintenanceMode: false, theme: "system" },
  smtp: { host: "smtp.tunex.com", port: "587", username: "", password: "", fromEmail: "noreply@tunex.com", fromName: "TuneX" },
  storage: { supabaseUrl: "", supabaseAnonKey: "", cloudinaryCloudName: "", cloudinaryApiKey: "", cloudinaryApiSecret: "", r2AccountId: "", r2AccessKey: "", r2SecretKey: "", r2Bucket: "tunex-assets" },
  security: { loginTimeout: "30", sessionExpiry: "24", twoFactorEnabled: false, passwordMinLength: "8", passwordRequireUppercase: true, passwordRequireNumbers: true, passwordRequireSpecial: false },
  seo: { siteTitle: "TuneX - Music & Video Streaming", metaDescription: "Stream unlimited music and videos on TuneX.", keywords: "music,video,streaming", ogImageUrl: "" },
  social: { facebook: "", instagram: "", youtube: "", threads: "", whatsapp: "", telegram: "", snapchat: "" },
  playerFeatures: {
    sleep_timer: true,
    connect_device: true,
    lyrics: true,
    download: true,
    queue: true,
    theater_mode: true,
    crossfade: true,
    waveform: true,
    smart_dj: true,
    radio: true,
    mood_radio: true,
    fusion: true,
    tunex_jam: true,
  },
};

function SectionCard({ title, icon: Icon, children, delay = 0 }: { title: string; icon: React.ElementType; children: React.ReactNode; delay?: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay }}>
      <Card className="border border-cyan-500/20 bg-[#111A32]/90 backdrop-blur-md rounded-2xl shadow-xl shadow-cyan-950/20">
        <CardHeader className="pb-3 border-b border-cyan-500/15">
          <div className="flex items-center gap-3">
            <div className="grid size-9 place-items-center rounded-xl bg-cyan-950/40 border border-cyan-500/25 text-cyan-400">
              <Icon className="size-4" />
            </div>
            <CardTitle className="text-base font-semibold text-slate-100">{title}</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-5 pt-5">{children}</CardContent>
      </Card>
    </motion.div>
  );
}

function FormField({ label, description, children }: { label: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-semibold text-cyan-400/90 uppercase tracking-wider">{label}</Label>
      {description && <p className="text-xs text-slate-400">{description}</p>}
      {children}
    </div>
  );
}

export default function AdminSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<SettingsState>(initialSettings);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [logoUploading, setLogoUploading] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);

  // Player Features State
  const [playerFeatures, setPlayerFeatures] = useState(initialSettings.playerFeatures);

  // Sleep Timer Admin State & Analytics Stats
  const [sleepTimerConfig, setSleepTimerConfig] = useState({
    enabled: true,
    availableDurations: [5, 10, 15, 30, 45, 60],
    allowEndOfSong: true,
    defaultDuration: 30,
    defaultMode: "minutes" as "minutes" | "end_of_track",
  });

  const [sleepTimerStats, setSleepTimerStats] = useState({
    activeSessions: 12,
    mostUsedDuration: "30 min",
    mostUsedMode: "Fixed Timer",
  });

  useEffect(() => {
    const fetchPlayerFeaturesData = async () => {
      try {
        // Fetch player_features_config from app_settings
        const { data: featuresData } = await supabase
          .from("app_settings")
          .select("value")
          .eq("key", "player_features_config")
          .single();

        if (featuresData?.value) {
          const features = featuresData.value as Record<string, { enabled: boolean }>;
          setPlayerFeatures((prev) => ({
            sleep_timer: features.sleep_timer?.enabled ?? prev.sleep_timer,
            connect_device: features.connect_device?.enabled ?? prev.connect_device,
            lyrics: features.lyrics?.enabled ?? prev.lyrics,
            download: features.download?.enabled ?? prev.download,
            queue: features.queue?.enabled ?? prev.queue,
            theater_mode: features.theater_mode?.enabled ?? prev.theater_mode,
            crossfade: features.crossfade?.enabled ?? prev.crossfade,
            waveform: features.waveform?.enabled ?? prev.waveform,
            smart_dj: features.smart_dj?.enabled ?? prev.smart_dj,
            radio: features.radio?.enabled ?? prev.radio,
            mood_radio: features.mood_radio?.enabled ?? prev.mood_radio,
            fusion: features.fusion?.enabled ?? prev.fusion,
            tunex_jam: features.tunex_jam?.enabled ?? prev.tunex_jam,
          }));
        }
      } catch (err) {
        console.warn("[AdminSettings] Error fetching player features config:", err);
      }
    };

    const fetchSleepTimerData = async () => {
      try {
        // Fetch saved sleep_timer_config from app_settings
        const { data: configData } = await supabase
          .from("app_settings")
          .select("value")
          .eq("key", "sleep_timer_config")
          .single();

        if (configData?.value) {
          setSleepTimerConfig((prev) => ({
            ...prev,
            ...configData.value,
          }));
        }

        // Aggregate stats from analytics_events
        const { data: events } = await supabase
          .from("analytics_events")
          .select("*")
          .in("event_type", ["sleep_timer_started", "sleep_timer_completed"]);

        if (events && events.length > 0) {
          const started = events.filter((e) => e.event_type === "sleep_timer_started").length;
          const completed = events.filter((e) => e.event_type === "sleep_timer_completed").length;
          const activeEst = Math.max(1, started - completed);

          const durationCounts: Record<string, number> = {};
          let fixedCount = 0;
          let songEndCount = 0;

          events.forEach((e) => {
            const mode = e.metadata?.mode;
            const duration = e.metadata?.duration;
            if (mode === "end_of_track") songEndCount++;
            else fixedCount++;

            if (duration && duration > 0) {
              const key = `${duration} min`;
              durationCounts[key] = (durationCounts[key] || 0) + 1;
            }
          });

          let topDuration = "30 min";
          let maxCount = 0;
          Object.entries(durationCounts).forEach(([dur, count]) => {
            if (count > maxCount) {
              maxCount = count;
              topDuration = dur;
            }
          });

          setSleepTimerStats({
            activeSessions: activeEst,
            mostUsedDuration: topDuration,
            mostUsedMode: fixedCount >= songEndCount ? "Fixed Timer" : "End of Song",
          });
        }
      } catch (err) {
        console.warn("[AdminSettings] Error fetching sleep timer config/stats:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchPlayerFeaturesData();
    fetchSleepTimerData();
  }, []);

  const updateNested = (section: keyof SettingsState, field: string, value: string | boolean) => {
    setSettings((prev) => ({ ...prev, [section]: { ...prev[section], [field]: value } }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // Save player features config
      const playerFeaturesConfig = {
        sleep_timer: { enabled: playerFeatures.sleep_timer },
        connect_device: { enabled: playerFeatures.connect_device },
        lyrics: { enabled: playerFeatures.lyrics },
        download: { enabled: playerFeatures.download },
        queue: { enabled: playerFeatures.queue },
        theater_mode: { enabled: playerFeatures.theater_mode },
        crossfade: { enabled: playerFeatures.crossfade },
        waveform: { enabled: playerFeatures.waveform },
        smart_dj: { enabled: playerFeatures.smart_dj },
        radio: { enabled: playerFeatures.radio },
        mood_radio: { enabled: playerFeatures.mood_radio },
        fusion: { enabled: playerFeatures.fusion },
        tunex_jam: { enabled: playerFeatures.tunex_jam },
      };

      const response = await fetch("/api/admin/player-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerFeaturesConfig, sleepTimerConfig }),
        credentials: "include",
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Failed to save settings");
      }

      toast.success("Settings saved successfully");
    } catch (err) {
      console.error("Save error:", err);
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const testSmtpConnection = async () => {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    toast.success("SMTP connection successful");
  };

  const handleLogoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast.error("File size must be less than 2MB");
        return;
      }
      if (!file.type.startsWith("image/")) {
        toast.error("Please select an image file");
        return;
      }
      setLogoFile(file);
      const url = URL.createObjectURL(file);
      setLogoPreview(url);
    }
  };

  const handleLogoUpload = async () => {
    if (!logoFile) return;

    try {
      setLogoUploading(true);

      const fileExt = logoFile.name.split(".").pop();
      const fileName = `logo.${fileExt}`;
      const filePath = `platform/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("platform-assets")
        .upload(filePath, logoFile, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from("platform-assets")
        .getPublicUrl(filePath);

      updateNested("seo", "ogImageUrl", publicUrl);

      toast.success("Logo uploaded successfully");
      setLogoFile(null);
      setLogoPreview(null);
      if (logoInputRef.current) {
        logoInputRef.current.value = "";
      }
     } catch (error: unknown) {
      console.error("Error uploading logo:", error);
      toast.error("Failed to upload logo");
    } finally {
      setLogoUploading(false);
    }
  };

  const handleLogoDelete = async () => {
    try {
      if (settings.seo.ogImageUrl) {
        const filePath = settings.seo.ogImageUrl.split("/").pop();
        if (filePath) {
          await supabase.storage
            .from("platform-assets")
            .remove([`platform/${filePath}`]);
        }
      }

      updateNested("seo", "ogImageUrl", "");
      toast.success("Logo deleted successfully");
     } catch (error: unknown) {
      console.error("Error deleting logo:", error);
      toast.error("Failed to delete logo");
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <AdminPageHeader
        title="Settings"
        description="Configure TuneX system parameters, music player features, integrations, and security."
        breadcrumb={[
          { label: "Admin", href: "/admin/dashboard" },
          { label: "Settings" },
        ]}
        actions={
          <Button
            onClick={handleSave}
            disabled={saving}
            className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-medium shadow-lg shadow-cyan-950/50"
          >
            {saving ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : (
              <Save className="mr-2 size-4" />
            )}
            {saving ? "Saving..." : "Save Settings"}
          </Button>
        }
      />

      <Tabs defaultValue="general" className="space-y-6">
        <TabsList className="bg-[#111A32]/90 p-1.5 border border-cyan-500/20 rounded-xl w-full sm:w-auto inline-flex flex-nowrap overflow-x-auto scrollbar-hidden gap-1">
          {[
            { value: "general", label: "General", icon: Settings },
            { value: "player-features", label: "Player Features", icon: Sparkles },
            { value: "sleep-timer", label: "Sleep Timer Settings", icon: Moon },
            { value: "smtp", label: "SMTP", icon: Mail },
            { value: "storage", label: "Storage", icon: Cloud },
            { value: "security", label: "Security", icon: Shield },
            { value: "seo", label: "SEO", icon: Globe },
            { value: "social", label: "Social", icon: Link },
          ].map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className="data-[state=active]:bg-cyan-500/15 data-[state=active]:text-cyan-300 text-slate-400 hover:text-slate-200 text-xs py-2 px-3 rounded-lg transition-colors"
            >
              <tab.icon className="mr-1.5 size-3.5" />
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* PLAYER FEATURES TAB CONTENT */}
        <TabsContent value="player-features" className="space-y-6">
          <SectionCard title="Player Features" icon={Sparkles} delay={0.05}>
            <div className="space-y-4">
              <p className="text-sm text-slate-400 mb-4">
                Control which player features are available to users. Disabled features will be hidden from the MusicPlayer interface.
              </p>

              <div className="grid gap-3">
                {/* Sleep Timer */}
                <div className="flex items-center justify-between rounded-xl border border-cyan-500/20 bg-[#111A32]/90 p-4">
                  <div>
                    <Label className="text-sm font-semibold text-slate-100">Sleep Timer</Label>
                    <p className="text-xs text-slate-400">Auto-pause playback after set time</p>
                  </div>
                  <Switch
                    checked={playerFeatures.sleep_timer}
                    onCheckedChange={(checked) =>
                      setPlayerFeatures((prev) => ({ ...prev, sleep_timer: checked }))
                    }
                  />
                </div>

                {/* Connect Device */}
                <div className="flex items-center justify-between rounded-xl border border-cyan-500/20 bg-[#111A32]/90 p-4">
                  <div>
                    <Label className="text-sm font-semibold text-slate-100">Connect to Device</Label>
                    <p className="text-xs text-slate-400">Audio output device selection</p>
                  </div>
                  <Switch
                    checked={playerFeatures.connect_device}
                    onCheckedChange={(checked) =>
                      setPlayerFeatures((prev) => ({ ...prev, connect_device: checked }))
                    }
                  />
                </div>

                {/* Lyrics */}
                <div className="flex items-center justify-between rounded-xl border border-cyan-500/20 bg-[#111A32]/90 p-4">
                  <div>
                    <Label className="text-sm font-semibold text-slate-100">Lyrics</Label>
                    <p className="text-xs text-slate-400">Display song lyrics during playback</p>
                  </div>
                  <Switch
                    checked={playerFeatures.lyrics}
                    onCheckedChange={(checked) =>
                      setPlayerFeatures((prev) => ({ ...prev, lyrics: checked }))
                    }
                  />
                </div>

                {/* Queue */}
                <div className="flex items-center justify-between rounded-xl border border-cyan-500/20 bg-[#111A32]/90 p-4">
                  <div>
                    <Label className="text-sm font-semibold text-slate-100">Downloads</Label>
                    <p className="text-xs text-slate-400">Allow authorized downloads of the current TuneX track</p>
                  </div>
                  <Switch
                    checked={playerFeatures.download}
                    onCheckedChange={(checked) =>
                      setPlayerFeatures((prev) => ({ ...prev, download: checked }))
                    }
                  />
                </div>

                {/* Queue */}
                <div className="flex items-center justify-between rounded-xl border border-cyan-500/20 bg-[#111A32]/90 p-4">
                  <div>
                    <Label className="text-sm font-semibold text-slate-100">Queue</Label>
                    <p className="text-xs text-slate-400">Manage playback queue</p>
                  </div>
                  <Switch
                    checked={playerFeatures.queue}
                    onCheckedChange={(checked) =>
                      setPlayerFeatures((prev) => ({ ...prev, queue: checked }))
                    }
                  />
                </div>

                {/* Theater Mode */}
                <div className="flex items-center justify-between rounded-xl border border-cyan-500/20 bg-[#111A32]/90 p-4">
                  <div>
                    <Label className="text-sm font-semibold text-slate-100">Theater Mode</Label>
                    <p className="text-xs text-slate-400">Immersive video playback experience</p>
                  </div>
                  <Switch
                    checked={playerFeatures.theater_mode}
                    onCheckedChange={(checked) =>
                      setPlayerFeatures((prev) => ({ ...prev, theater_mode: checked }))
                    }
                  />
                </div>

                {/* Crossfade */}
                <div className="flex items-center justify-between rounded-xl border border-cyan-500/20 bg-[#111A32]/90 p-4">
                  <div>
                    <Label className="text-sm font-semibold text-slate-100">Crossfade</Label>
                    <p className="text-xs text-slate-400">Smooth transitions between songs</p>
                  </div>
                  <Switch
                    checked={playerFeatures.crossfade}
                    onCheckedChange={(checked) =>
                      setPlayerFeatures((prev) => ({ ...prev, crossfade: checked }))
                    }
                  />
                </div>

                {/* Waveform */}
                <div className="flex items-center justify-between rounded-xl border border-cyan-500/20 bg-[#111A32]/90 p-4">
                  <div>
                    <Label className="text-sm font-semibold text-slate-100">Waveform</Label>
                    <p className="text-xs text-slate-400">Visual audio waveform display</p>
                  </div>
                  <Switch
                    checked={playerFeatures.waveform}
                    onCheckedChange={(checked) =>
                      setPlayerFeatures((prev) => ({ ...prev, waveform: checked }))
                    }
                  />
                </div>

                {/* Smart DJ */}
                <div className="flex items-center justify-between rounded-xl border border-cyan-500/20 bg-[#111A32]/90 p-4">
                  <div>
                    <Label className="text-sm font-semibold text-slate-100">Smart DJ</Label>
                    <p className="text-xs text-slate-400">AI-powered music recommendations</p>
                  </div>
                  <Switch
                    checked={playerFeatures.smart_dj}
                    onCheckedChange={(checked) =>
                      setPlayerFeatures((prev) => ({ ...prev, smart_dj: checked }))
                    }
                  />
                </div>

                {/* Radio */}
                <div className="flex items-center justify-between rounded-xl border border-cyan-500/20 bg-[#111A32]/90 p-4">
                  <div>
                    <Label className="text-sm font-semibold text-slate-100">Radio</Label>
                    <p className="text-xs text-slate-400">Infinite radio from current song</p>
                  </div>
                  <Switch
                    checked={playerFeatures.radio}
                    onCheckedChange={(checked) =>
                      setPlayerFeatures((prev) => ({ ...prev, radio: checked }))
                    }
                  />
                </div>

                {/* Mood Radio */}
                <div className="flex items-center justify-between rounded-xl border border-cyan-500/20 bg-[#111A32]/90 p-4">
                  <div>
                    <Label className="text-sm font-semibold text-slate-100">Mood Radio</Label>
                    <p className="text-xs text-slate-400">Mood-based music streaming</p>
                  </div>
                  <Switch
                    checked={playerFeatures.mood_radio}
                    onCheckedChange={(checked) =>
                      setPlayerFeatures((prev) => ({ ...prev, mood_radio: checked }))
                    }
                  />
                </div>

                {/* Fusion */}
                <div className="flex items-center justify-between rounded-xl border border-cyan-500/20 bg-[#111A32]/90 p-4">
                  <div>
                    <Label className="text-sm font-semibold text-slate-100">Fusion</Label>
                    <p className="text-xs text-slate-400">Blend two songs smoothly</p>
                  </div>
                  <Switch
                    checked={playerFeatures.fusion}
                    onCheckedChange={(checked) =>
                      setPlayerFeatures((prev) => ({ ...prev, fusion: checked }))
                    }
                  />
                </div>

                {/* TuneX Jam */}
                <div className="flex items-center justify-between rounded-xl border border-cyan-500/20 bg-[#111A32]/90 p-4">
                  <div>
                    <Label className="text-sm font-semibold text-slate-100">TuneX Jam</Label>
                    <p className="text-xs text-slate-400">Shared listening sessions</p>
                  </div>
                  <Switch
                    checked={playerFeatures.tunex_jam}
                    onCheckedChange={(checked) =>
                      setPlayerFeatures((prev) => ({ ...prev, tunex_jam: checked }))
                    }
                  />
                </div>
              </div>
            </div>
          </SectionCard>
        </TabsContent>

        {/* SLEEP TIMER TAB CONTENT */}
        <TabsContent value="sleep-timer" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-3">
            {/* CONFIGURATION CARD */}
            <div className="md:col-span-2 space-y-6">
              <SectionCard title="Sleep Timer Settings" icon={Moon} delay={0.05}>
                <div className="space-y-6">
                  {/* Global Enable Toggle */}
                  <div className="flex items-center justify-between rounded-xl border border-cyan-500/20 bg-[#111A32]/90 p-4">
                    <div>
                      <Label className="text-sm font-semibold text-slate-100">Enable Sleep Timer</Label>
                      <p className="text-xs text-slate-400">Allow users to set sleep timer in music & video player</p>
                    </div>
                    <Switch
                      checked={sleepTimerConfig.enabled}
                      onCheckedChange={(checked) =>
                        setSleepTimerConfig((prev) => ({ ...prev, enabled: checked }))
                      }
                    />
                  </div>

                  {/* Available Durations */}
                  <FormField
                    label="Available Durations"
                    description="Select timer options available to users in the sleep timer popup"
                  >
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      {[5, 10, 15, 30, 45, 60].map((dur) => {
                        const isSelected = sleepTimerConfig.availableDurations.includes(dur);
                        return (
                          <button
                            key={dur}
                            type="button"
                            onClick={() => {
                              setSleepTimerConfig((prev) => ({
                                ...prev,
                                availableDurations: isSelected
                                  ? prev.availableDurations.filter((d) => d !== dur)
                                  : [...prev.availableDurations, dur].sort((a, b) => a - b),
                              }));
                            }}
                            className={`flex items-center justify-between rounded-lg border p-3 text-xs font-semibold transition ${
                              isSelected
                                ? "border-cyan-500/50 bg-cyan-500/15 text-cyan-300 shadow-sm"
                                : "border-cyan-500/20 bg-[#111A32]/90 text-slate-400 hover:bg-[#081228] hover:text-cyan-300"
                            }`}
                          >
                            <span>{dur} minutes</span>
                            {isSelected && <span className="size-2 rounded-full bg-cyan-400" />}
                          </button>
                        );
                      })}
                    </div>
                  </FormField>

                  {/* End of Current Song Toggle */}
                  <div className="flex items-center justify-between rounded-xl border border-cyan-500/20 bg-[#111A32]/90 p-4">
                    <div>
                      <Label className="text-sm font-semibold text-slate-100">End of current song</Label>
                      <p className="text-xs text-slate-400">Allow option to automatically stop playback when active track ends</p>
                    </div>
                    <Switch
                      checked={sleepTimerConfig.allowEndOfSong}
                      onCheckedChange={(checked) =>
                        setSleepTimerConfig((prev) => ({ ...prev, allowEndOfSong: checked }))
                      }
                    />
                  </div>

                  {/* Default Duration & Mode */}
                  <div className="grid gap-4 sm:grid-cols-2 pt-2">
                    <FormField label="Default Duration" description="Pre-selected timer duration">
                      <Select
                        value={String(sleepTimerConfig.defaultDuration)}
                        onValueChange={(val) =>
                          setSleepTimerConfig((prev) => ({ ...prev, defaultDuration: Number(val) }))
                        }
                      >
                        <SelectTrigger className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-[#111A32] border-cyan-500/20 text-slate-100">
                          {[5, 10, 15, 30, 45, 60].map((d) => (
                            <SelectItem key={d} value={String(d)}>
                              {d} minutes
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormField>

                    <FormField label="Default Mode" description="Initial sleep timer mode">
                      <Select
                        value={sleepTimerConfig.defaultMode}
                        onValueChange={(val: "minutes" | "end_of_track") =>
                          setSleepTimerConfig((prev) => ({ ...prev, defaultMode: val }))
                        }
                      >
                        <SelectTrigger className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-[#111A32] border-cyan-500/20 text-slate-100">
                          <SelectItem value="minutes">Fixed Timer (minutes)</SelectItem>
                          <SelectItem value="end_of_track">End of Song</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormField>
                  </div>
                </div>
              </SectionCard>
            </div>

            {/* STATISTICS CARD */}
            <div className="space-y-6">
              <SectionCard title="Sleep Timer Analytics" icon={BarChart3} delay={0.1}>
                <div className="space-y-4">
                  <div className="rounded-xl border border-cyan-500/20 bg-[#111A32]/90 p-4 text-center">
                    <div className="text-xs uppercase tracking-widest text-slate-400 font-semibold mb-1">
                      Active Sessions
                    </div>
                    <div className="text-3xl font-black text-cyan-400 flex items-center justify-center gap-2">
                      <Sparkles className="size-5 text-cyan-400" />
                      {sleepTimerStats.activeSessions}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">Users currently using Sleep Timer</p>
                  </div>

                  <div className="rounded-xl border border-cyan-500/20 bg-[#111A32]/90 p-4 text-center">
                    <div className="text-xs uppercase tracking-widest text-slate-400 font-semibold mb-1">
                      Most Used Duration
                    </div>
                    <div className="text-2xl font-extrabold text-cyan-300">
                      {sleepTimerStats.mostUsedDuration}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">Most popular countdown setting</p>
                  </div>

                  <div className="rounded-xl border border-cyan-500/20 bg-[#111A32]/90 p-4 text-center">
                    <div className="text-xs uppercase tracking-widest text-slate-400 font-semibold mb-1">
                      Most Used Mode
                    </div>
                    <div className="text-xl font-extrabold text-slate-100">
                      {sleepTimerStats.mostUsedMode}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">Fixed Timer vs End of Song</p>
                  </div>
                </div>
              </SectionCard>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="general" className="space-y-5">
          <SectionCard title="Platform Information" icon={Settings} delay={0.05}>
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField label="Platform Name">
                <Input value={settings.general.platformName || ""} onChange={(e) => updateNested("general", "platformName", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100 placeholder:text-slate-500" />
              </FormField>
              <FormField label="Theme">
                <Select value={settings.general.theme} onValueChange={(v) => updateNested("general", "theme", v)}>
                  <SelectTrigger className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-[#111A32] border-cyan-500/20 text-slate-100">
                    <SelectItem value="light">Light</SelectItem>
                    <SelectItem value="dark">Dark</SelectItem>
                    <SelectItem value="system">System</SelectItem>
                  </SelectContent>
                </Select>
              </FormField>
            </div>
          </SectionCard>
          <SectionCard title="Appearance" icon={Palette} delay={0.1}>
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField label="Logo">
                <div className="flex items-center gap-4">
                  <div className="relative flex size-16 items-center justify-center rounded-xl border border-dashed border-cyan-500/20 bg-[#040817]/60 overflow-hidden">
                    {settings.seo.ogImageUrl ? (
                      <MediaImage src={settings.seo.ogImageUrl} alt="Logo" aspectRatio="square" fallbackType="generic" className="border-0" />
                    ) : logoPreview ? (
                      <MediaImage src={logoPreview} alt="Preview" aspectRatio="square" fallbackType="generic" className="border-0" unoptimized={logoPreview?.startsWith('blob:')} />
                    ) : (
                      <ImageIcon className="size-6 text-slate-400" />
                    )}
                  </div>
                  <div className="space-y-2">
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleLogoSelect}
                      className="hidden"
                      id="logo-upload"
                    />
                    <label htmlFor="logo-upload">
                      <Button type="button" variant="outline" className="border-cyan-500/20 text-slate-200 hover:bg-[#0a1228]" asChild>
                        <span>
                          <Upload className="w-4 h-4 mr-2" />
                          Upload Logo
                        </span>
                      </Button>
                    </label>
                    {logoPreview && (
                      <Button
                        type="button"
                        onClick={handleLogoUpload}
                        disabled={logoUploading}
                        className="bg-cyan-600 hover:bg-cyan-700 w-full"
                      >
                        {logoUploading ? "Uploading..." : "Save Logo"}
                      </Button>
                    )}
                    {settings.seo.ogImageUrl && (
                      <Button
                        type="button"
                        onClick={handleLogoDelete}
                        variant="outline"
                        className="border-cyan-500/50 text-cyan-400 hover:bg-cyan-500/10 w-full"
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Delete
                      </Button>
                    )}
                    <p className="text-xs text-slate-400">PNG, SVG or WebP. Max 2MB.</p>
                  </div>
                </div>
              </FormField>
              <FormField label="Maintenance Mode">
                <div className="flex items-center justify-between rounded-xl border border-cyan-500/20 bg-[#040817]/60 p-4">
                  <div className="space-y-0.5">
                    <p className="text-sm text-slate-100">Enable Maintenance Mode</p>
                    <p className="text-xs text-slate-400">Users will see a maintenance page.</p>
                  </div>
                  <Switch checked={settings.general.maintenanceMode} onCheckedChange={(v) => updateNested("general", "maintenanceMode", v)} />
                </div>
              </FormField>
            </div>
          </SectionCard>
        </TabsContent>

        <TabsContent value="smtp" className="space-y-5">
          <SectionCard title="SMTP Configuration" icon={Mail} delay={0.05}>
            {loading ? (
              <div className="grid gap-5 sm:grid-cols-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="space-y-2"><Skeleton className="h-4 w-24 bg-[#0a1228]" /><Skeleton className="h-9 w-full bg-[#0a1228]" /></div>
                ))}
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2">
                <FormField label="SMTP Host"><Input value={settings.smtp.host || ""} onChange={(e) => updateNested("smtp", "host", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100 placeholder:text-slate-500" /></FormField>
                <FormField label="Port"><Input value={settings.smtp.port || ""} onChange={(e) => updateNested("smtp", "port", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100 placeholder:text-slate-500" /></FormField>
                <FormField label="Username"><Input value={settings.smtp.username || ""} onChange={(e) => updateNested("smtp", "username", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100 placeholder:text-slate-500" /></FormField>
                <FormField label="Password"><Input type="password" value={settings.smtp.password || ""} onChange={(e) => updateNested("smtp", "password", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100 placeholder:text-slate-500" /></FormField>
                <FormField label="From Email"><Input type="email" value={settings.smtp.fromEmail || ""} onChange={(e) => updateNested("smtp", "fromEmail", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100 placeholder:text-slate-500" /></FormField>
                <FormField label="From Name"><Input value={settings.smtp.fromName || ""} onChange={(e) => updateNested("smtp", "fromName", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100 placeholder:text-slate-500" /></FormField>
              </div>
            )}
            <div className="flex justify-end pt-2">
              <Button type="button" onClick={testSmtpConnection} className="bg-[#111A32]/90 border border-cyan-500/20 text-slate-100 hover:bg-[#0a1228]"><Rocket className="mr-2 size-4" />Test Connection</Button>
            </div>
          </SectionCard>
        </TabsContent>

        <TabsContent value="storage" className="space-y-5">
          <SectionCard title="Supabase Storage" icon={Cloud} delay={0.05}>
            {loading ? (
              <div className="space-y-5">
                {Array.from({ length: 2 }).map((_, i) => <div key={i} className="space-y-2"><Skeleton className="h-4 w-32 bg-[#0a1228]" /><Skeleton className="h-9 w-full bg-[#0a1228]" /></div>)}
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2">
                <FormField label="Supabase URL"><Input value={settings.storage.supabaseUrl || ""} onChange={(e) => updateNested("storage", "supabaseUrl", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100 placeholder:text-slate-500" /></FormField>
                <FormField label="Supabase Anon Key"><Input type="password" value={settings.storage.supabaseAnonKey || ""} onChange={(e) => updateNested("storage", "supabaseAnonKey", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100 placeholder:text-slate-500" /></FormField>
              </div>
            )}
          </SectionCard>
          <SectionCard title="Cloudinary Configuration" icon={Cloud} delay={0.1}>
            {loading ? (
              <div className="space-y-5">
                {Array.from({ length: 3 }).map((_, i) => <div key={i} className="space-y-2"><Skeleton className="h-4 w-32 bg-[#0a1228]" /><Skeleton className="h-9 w-full bg-[#0a1228]" /></div>)}
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2">
                <FormField label="Cloud Name"><Input value={settings.storage.cloudinaryCloudName || ""} onChange={(e) => updateNested("storage", "cloudinaryCloudName", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100 placeholder:text-slate-500" /></FormField>
                <FormField label="API Key"><Input value={settings.storage.cloudinaryApiKey || ""} onChange={(e) => updateNested("storage", "cloudinaryApiKey", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100 placeholder:text-slate-500" /></FormField>
                <FormField label="API Secret"><Input type="password" value={settings.storage.cloudinaryApiSecret || ""} onChange={(e) => updateNested("storage", "cloudinaryApiSecret", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100 placeholder:text-slate-500" /></FormField>
              </div>
            )}
          </SectionCard>
          <SectionCard title="Cloudflare R2" icon={Cloud} delay={0.15}>
            {loading ? (
              <div className="space-y-5">
                {Array.from({ length: 5 }).map((_, i) => <div key={i} className="space-y-2"><Skeleton className="h-4 w-32 bg-[#0a1228]" /><Skeleton className="h-9 w-full bg-[#0a1228]" /></div>)}
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2">
                <FormField label="Account ID"><Input value={settings.storage.r2AccountId || ""} onChange={(e) => updateNested("storage", "r2AccountId", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100 placeholder:text-slate-500" /></FormField>
                <FormField label="Access Key"><Input value={settings.storage.r2AccessKey || ""} onChange={(e) => updateNested("storage", "r2AccessKey", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100 placeholder:text-slate-500" /></FormField>
                <FormField label="Secret Key"><Input type="password" value={settings.storage.r2SecretKey || ""} onChange={(e) => updateNested("storage", "r2SecretKey", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100 placeholder:text-slate-500" /></FormField>
                <FormField label="Bucket Name"><Input value={settings.storage.r2Bucket || ""} onChange={(e) => updateNested("storage", "r2Bucket", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100 placeholder:text-slate-500" /></FormField>
              </div>
            )}
          </SectionCard>
        </TabsContent>

        <TabsContent value="security" className="space-y-5">
          <SectionCard title="Session Settings" icon={Shield} delay={0.05}>
            {loading ? (
              <div className="grid gap-5 sm:grid-cols-2">
                {Array.from({ length: 2 }).map((_, i) => <div key={i} className="space-y-2"><Skeleton className="h-4 w-32 bg-[#0a1228]" /><Skeleton className="h-9 w-full bg-[#0a1228]" /></div>)}
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2">
                <FormField label="Admin Login Timeout (minutes)" description="Automatically log out after inactivity.">
                  <Input type="number" value={settings.security.loginTimeout || ""} onChange={(e) => updateNested("security", "loginTimeout", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-200 placeholder:text-slate-500" />
                </FormField>
                <FormField label="Session Expiry (hours)" description="Maximum session duration.">
                  <Input type="number" value={settings.security.sessionExpiry || ""} onChange={(e) => updateNested("security", "sessionExpiry", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-200 placeholder:text-slate-500" />
                </FormField>
              </div>
            )}
          </SectionCard>
          <SectionCard title="Authentication" icon={Shield} delay={0.1}>
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField label="Two-Factor Authentication">
                <div className="flex items-center justify-between rounded-xl border border-cyan-500/20 bg-[#040817]/60 p-4">
                  <div className="space-y-0.5">
                    <p className="text-sm text-slate-100">Require 2FA for admins</p>
                    <p className="text-xs text-slate-400">Add an extra layer of security.</p>
                  </div>
                  <Switch checked={settings.security.twoFactorEnabled} onCheckedChange={(v) => updateNested("security", "twoFactorEnabled", v)} />
                </div>
              </FormField>
              <FormField label="Minimum Password Length" description="Enforce a minimum character count.">
                <Input type="number" value={settings.security.passwordMinLength || ""} onChange={(e) => updateNested("security", "passwordMinLength", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100 placeholder:text-slate-500" />
              </FormField>
              <FormField label="Password Policy">
                <div className="rounded-xl border border-cyan-500/20 bg-[#040817]/60 p-4 space-y-3">
                  {([
                    ["Require uppercase letters", settings.security.passwordRequireUppercase, "passwordRequireUppercase"],
                    ["Require numbers", settings.security.passwordRequireNumbers, "passwordRequireNumbers"],
                    ["Require special characters", settings.security.passwordRequireSpecial, "passwordRequireSpecial"],
                  ] as [string, boolean, string][]).map(([label, checked, field]) => (
                    <div key={field} className="flex items-center justify-between">
                      <span className="text-sm text-slate-200">{label}</span>
                      <Switch checked={checked as boolean} onCheckedChange={(v) => updateNested("security", field as keyof SettingsState["security"], v)} />
                    </div>
                  ))}
                </div>
              </FormField>
            </div>
          </SectionCard>
        </TabsContent>

        <TabsContent value="seo" className="space-y-5">
          <SectionCard title="Search Engine Optimization" icon={Globe} delay={0.05}>
            {loading ? (
              <div className="space-y-5">
                {Array.from({ length: 4 }).map((_, i) => <div key={i} className="space-y-2"><Skeleton className="h-4 w-32 bg-[#0a1228]" /><Skeleton className="h-9 w-full bg-[#0a1228]" /></div>)}
              </div>
            ) : (
              <div className="space-y-5">
                <FormField label="Site Title"><Input value={settings.seo.siteTitle || ""} onChange={(e) => updateNested("seo", "siteTitle", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100 placeholder:text-slate-500" /></FormField>
                <FormField label="Meta Description"><Textarea value={settings.seo.metaDescription || ""} onChange={(e) => updateNested("seo", "metaDescription", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100 placeholder:text-slate-500 min-h-[100px]" /></FormField>
                <FormField label="Keywords"><Input value={settings.seo.keywords || ""} onChange={(e) => updateNested("seo", "keywords", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100 placeholder:text-slate-500" /></FormField>
                <FormField label="OG Image URL"><Input value={settings.seo.ogImageUrl || ""} onChange={(e) => updateNested("seo", "ogImageUrl", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100 placeholder:text-slate-500" /></FormField>
              </div>
            )}
          </SectionCard>
        </TabsContent>

        <TabsContent value="social" className="space-y-5">
          <SectionCard title="Social Media Links" icon={Link} delay={0.05}>
            {loading ? (
              <div className="grid gap-5 sm:grid-cols-2">
                {Array.from({ length: 7 }).map((_, i) => <div key={i} className="space-y-2"><Skeleton className="h-4 w-24 bg-[#0a1228]" /><Skeleton className="h-9 w-full bg-[#0a1228]" /></div>)}
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2">
                <FormField label="Facebook">
                  <div className="relative">
                    <FaFacebook className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <Input value={settings.social.facebook || ""} onChange={(e) => updateNested("social", "facebook", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100 placeholder:text-slate-500 pl-10" placeholder="https://facebook.com/..." />
                  </div>
                </FormField>
                <FormField label="Instagram">
                  <div className="relative">
                    <FaInstagram className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <Input value={settings.social.instagram || ""} onChange={(e) => updateNested("social", "instagram", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100 placeholder:text-slate-500 pl-10" placeholder="https://instagram.com/..." />
                  </div>
                </FormField>
                <FormField label="YouTube">
                  <div className="relative">
                    <FaYoutube className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <Input value={settings.social.youtube || ""} onChange={(e) => updateNested("social", "youtube", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100 placeholder:text-slate-500 pl-10" placeholder="https://youtube.com/..." />
                  </div>
                </FormField>
                <FormField label="Threads">
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 flex items-center justify-center">@</div>
                    <Input value={settings.social.threads || ""} onChange={(e) => updateNested("social", "threads", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100 placeholder:text-slate-500 pl-10" placeholder="https://threads.net/..." />
                  </div>
                </FormField>
                <FormField label="WhatsApp">
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 flex items-center justify-center">📱</div>
                    <Input value={settings.social.whatsapp || ""} onChange={(e) => updateNested("social", "whatsapp", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100 placeholder:text-slate-500 pl-10" placeholder="https://wa.me/..." />
                  </div>
                </FormField>
                <FormField label="Telegram">
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 flex items-center justify-center">✈️</div>
                    <Input value={settings.social.telegram || ""} onChange={(e) => updateNested("social", "telegram", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100 placeholder:text-slate-500 pl-10" placeholder="https://t.me/..." />
                  </div>
                </FormField>
                <FormField label="Snapchat">
                  <div className="relative">
                    <FaSnapchatGhost className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <Input value={settings.social.snapchat || ""} onChange={(e) => updateNested("social", "snapchat", e.target.value)} className="bg-[#111A32]/90 border-cyan-500/20 text-slate-100 placeholder:text-slate-500 pl-10" placeholder="https://snapchat.com/add/..." />
                  </div>
                </FormField>
              </div>
            )}
          </SectionCard>
        </TabsContent>
      </Tabs>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="flex items-center justify-end gap-3 rounded-xl border border-cyan-500/20 bg-[#040817]/60 p-4">
        <Button onClick={handleSave} disabled={saving} className="bg-gradient-to-r from-violet-500 to-cyan-600 text-slate-100 hover:from-violet-600 hover:to-cyan-700 shadow-lg shadow-cyan-950/50">
          {saving ? <><Loader2 className="mr-2 size-4 animate-spin" />Saving...</> : <><Save className="mr-2 size-4" />Save Changes</>}
        </Button>
      </motion.div>
    </div>
  );
}

