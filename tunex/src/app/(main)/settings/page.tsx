"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useUser, useClerk } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AuthLoadingSkeleton, AuthSessionErrorState } from "@/components/auth/AuthLoadingUI";
import { fetchWithAuthRetry } from "@/lib/auth/fetch-with-auth";
import { performExplicitLogout } from "@/lib/auth/logout";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import TimezoneSelect from "@/components/ui/timezone-select";
import { ConnectedDevices } from "@/components/settings/ConnectedDevices";
import { PersonalizationStudio } from "@/components/settings/PersonalizationStudio";
import { AppearanceAccessibilitySettings } from "@/components/ui/appearance-accessibility-settings";
import { usePlayerStore } from "@/lib/playerStore";
import {
  getTimezoneLabel,
  isValidTimezone,
  dispatchTimezoneChange,
} from "@/lib/timezone";
import {
  Settings2,
  User2,
  PlayCircle,
  Bell,
  Shield,
  Globe2,
  Music2,
  Save,
  Loader2,
  CheckCircle2,
  Monitor,
  Sliders,
  LogOut,
} from "lucide-react";

type SettingsState = {
  fullName: string;
  timezone: string;
  country: string;
  state: string;
  city: string;
  country_code: string;
  theme: "dark" | "light" | "system";
  autoplay: boolean;
  audioQuality: string;
  crossfade: boolean;
  personalizedRecommendations: boolean;
  notificationsPush: boolean;
  notificationsEmail: boolean;
  notificationsNewMusic: boolean;
  notificationsPlaylistInvites: boolean;
  notificationsFollowers: boolean;
  notificationsRoomInvites: boolean;
  publicProfile: boolean;
  showActivity: boolean;
  showOnlineStatus: boolean;
  analyticsOptOut: boolean;
  language: string;
  dateFormat: string;
  units: "metric" | "imperial";
};

const LS_KEY = "tunex-user-settings";

const defaultState: SettingsState = {
  fullName: "",
  timezone: "UTC",
  country: "",
  state: "",
  city: "",
  country_code: "",
  theme: "dark",
  autoplay: true,
  audioQuality: "high",
  crossfade: false,
  personalizedRecommendations: true,
  notificationsPush: true,
  notificationsEmail: true,
  notificationsNewMusic: true,
  notificationsPlaylistInvites: true,
  notificationsFollowers: true,
  notificationsRoomInvites: true,
  publicProfile: false,
  showActivity: true,
  showOnlineStatus: true,
  analyticsOptOut: false,
  language: "en",
  dateFormat: "MM/DD/YYYY",
  units: "metric",
};

function loadStoredSettings(): Partial<SettingsState> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<SettingsState>;
  } catch {
    return {};
  }
}

function saveStoredSettings(state: SettingsState) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

function UserSettingsContent() {
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk();
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "success" | "error">("idle");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [form, setForm] = useState<SettingsState>(defaultState);
  const mountedRef = useRef(true);
  const userFirstNameRef = useRef(user?.firstName ?? null);

  useEffect(() => {
    userFirstNameRef.current = user?.firstName ?? null;
  }, [user?.firstName]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Load settings from server
  const loadSettings = useCallback(async (showSpinner = false) => {
    if (!isLoaded || !user?.id) return;
    if (showSpinner) {
      setLoading(true);
    }
    setLoadError(null);
    try {
      const { response: res, isTransientError } = await fetchWithAuthRetry("/api/user/settings", {
        credentials: "include",
      });

      if (!mountedRef.current) return;

      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          const data = json.data;
          const stored = loadStoredSettings();
          setForm({
            ...defaultState,
            fullName: data.full_name ?? stored.fullName ?? userFirstNameRef.current ?? "",
            timezone: data.timezone && isValidTimezone(data.timezone)
              ? data.timezone
              : stored.timezone ?? defaultState.timezone,
            country: data.country ?? stored.country ?? "",
            state: data.state ?? stored.state ?? "",
            city: data.city ?? stored.city ?? "",
            country_code: data.country_code ?? stored.country_code ?? "",
            theme: stored.theme ?? defaultState.theme,
            autoplay: stored.autoplay ?? defaultState.autoplay,
            audioQuality: stored.audioQuality ?? defaultState.audioQuality,
            crossfade: stored.crossfade ?? defaultState.crossfade,
            personalizedRecommendations:
              stored.personalizedRecommendations ??
              usePlayerStore.getState().personalizedRecommendationsEnabled ??
              defaultState.personalizedRecommendations,
            notificationsPush: data.notification_prefs?.push ?? stored.notificationsPush ?? defaultState.notificationsPush,
            notificationsEmail: data.notification_prefs?.email ?? stored.notificationsEmail ?? defaultState.notificationsEmail,
            notificationsNewMusic: data.notification_prefs?.newReleases ?? stored.notificationsNewMusic ?? defaultState.notificationsNewMusic,
            notificationsPlaylistInvites:
              data.notification_prefs?.playlistInvites ??
              stored.notificationsPlaylistInvites ??
              defaultState.notificationsPlaylistInvites,
            notificationsFollowers:
              data.notification_prefs?.newFollowers ??
              stored.notificationsFollowers ??
              defaultState.notificationsFollowers,
            notificationsRoomInvites:
              data.notification_prefs?.roomInvites ??
              stored.notificationsRoomInvites ??
              defaultState.notificationsRoomInvites,
            publicProfile: data.public_profile ?? stored.publicProfile ?? defaultState.publicProfile,
            showActivity: data.show_activity ?? stored.showActivity ?? defaultState.showActivity,
            showOnlineStatus: data.show_online_status ?? stored.showOnlineStatus ?? defaultState.showOnlineStatus,
            analyticsOptOut: data.analytics_opt_out ?? stored.analyticsOptOut ?? defaultState.analyticsOptOut,
            language: stored.language ?? defaultState.language,
            dateFormat: stored.dateFormat ?? defaultState.dateFormat,
            units: stored.units ?? defaultState.units,
          });
        }
      } else if (isTransientError) {
        setLoadError("Unable to sync settings from the server right now. Please retry.");
      }
    } catch {
      if (mountedRef.current) {
        setLoadError("Network interruption while loading settings. Your session is safe.");
      }
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [isLoaded, user?.id]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadSettings(false);
    }, 0);
    return () => clearTimeout(id);
  }, [loadSettings]);

  const update = useCallback(
    <K extends keyof SettingsState>(key: K, value: SettingsState[K]) => {
      setForm((prev) => {
        const next = { ...prev, [key]: value };
        saveStoredSettings(next);
        if (key === "personalizedRecommendations") {
          usePlayerStore.getState().setPersonalizedRecommendationsEnabled(Boolean(value));
        }
        return next;
      });
    },
    []
  );

  const handleSave = async () => {
    if (!user?.id) return;
    setSaving(true);
    setSaveStatus("saving");
    setSaveError(null);

    try {
      const res = await fetch("/api/user/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          timezone: form.timezone,
          full_name: form.fullName,
          country: form.country,
          state: form.state,
          city: form.city,
          country_code: form.country_code,
          public_profile: form.publicProfile,
          show_activity: form.showActivity,
          show_online_status: form.showOnlineStatus,
          analytics_opt_out: form.analyticsOptOut,
          notification_prefs: {
            push: form.notificationsPush,
            email: form.notificationsEmail,
            newReleases: form.notificationsNewMusic,
            playlistInvites: form.notificationsPlaylistInvites,
            newFollowers: form.notificationsFollowers,
            roomInvites: form.notificationsRoomInvites,
          },
        }),
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.error || `Failed to save (${res.status})`);
      }

      setSaveStatus("success");
      dispatchTimezoneChange(form.timezone);
      saveStoredSettings(form);
      toast.success("Settings saved successfully");

      // Clear success status after 3 seconds
      setTimeout(() => {
        if (mountedRef.current) setSaveStatus("idle");
      }, 3000);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to save settings";
      setSaveStatus("error");
      setSaveError(message);
      toast.error(message);

      setTimeout(() => {
        if (mountedRef.current) {
          setSaveStatus("idle");
          setSaveError(null);
        }
      }, 5000);
    } finally {
      setSaving(false);
    }
  };

  if (!isLoaded || loading) {
    return (
      <AuthLoadingSkeleton
        title="Loading Settings"
        subtitle="Synchronizing your TuneX preferences and devices..."
      />
    );
  }

  if (loadError) {
    return (
      <AuthSessionErrorState
        title="Unable to Sync Settings"
        description={loadError}
        isOffline={typeof navigator !== "undefined" && !navigator.onLine}
        onRetry={() => void loadSettings(true)}
      />
    );
  }

  if (!user) {
    return (
      <AuthLoadingSkeleton
        title="Redirecting to Sign In"
        subtitle="Preparing TuneX authentication..."
      />
    );
  }

  const saveButtonLabel = saveStatus === "saving"
    ? "Saving..."
    : saveStatus === "success"
      ? "Saved ✓"
      : saveStatus === "error"
        ? "Retry Save"
        : "Save Changes";

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      {/* ── Page Header ─────────────────────────────────── */}
      <div className="mb-8">
        <div className="flex items-center gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-violet-500/20 ring-1 ring-cyan-500/15">
            <Settings2 className="size-5 text-cyan-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-cyan-50">
              Settings
            </h1>
            <p className="text-sm text-cyan-100/50">
              Manage your TuneX preferences and account
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* ── Account / Profile ─────────────────────────── */}
        <Card className="border-cyan-500/15 bg-[#111A32]/80 backdrop-blur-xl lg:col-span-2">
          <CardHeader className="flex flex-row items-center gap-3 pb-4">
            <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-cyan-500/10">
              <User2 className="size-4.5 text-cyan-400" />
            </div>
            <div>
              <CardTitle className="text-cyan-50">Account &amp; Profile</CardTitle>
              <CardDescription className="text-cyan-100/50">
                Your public profile information
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label
                  htmlFor="fullName"
                  className="text-xs font-medium uppercase tracking-wider text-cyan-100/60"
                >
                  Display Name
                </Label>
                <Input
                  id="fullName"
                  type="text"
                  value={form.fullName}
                  onChange={(e) => update("fullName", e.target.value)}
                  placeholder="Your display name"
                  className="h-10 w-full rounded-xl border border-cyan-500/20 bg-[#060a12]/70 px-3 text-sm text-cyan-100 placeholder:text-cyan-100/30 focus:border-cyan-400 focus-visible:ring-1 focus-visible:ring-cyan-500/30"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-medium uppercase tracking-wider text-cyan-100/60">
                  Email
                </Label>
                <Input
                  type="email"
                  value={user.primaryEmailAddress?.emailAddress ?? ""}
                  readOnly
                  className="h-10 w-full rounded-xl border border-cyan-500/10 bg-[#060a12]/40 px-3 text-sm text-cyan-100/40 cursor-not-allowed"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-cyan-500/10">
              <p className="text-xs text-cyan-100/50">
                Your session stays active across refreshes until you sign out.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  void performExplicitLogout({
                    signOut,
                    userId: user.id,
                    redirectTo: "/user/login",
                    onNavigate: (path) => router.push(path),
                  });
                }}
                className="rounded-xl border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 text-xs gap-1.5 cursor-pointer"
              >
                <LogOut className="size-3.5" />
                Sign Out of TuneX
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* ── Timezone & Region ─────────────────────────── */}
        <Card className="border-cyan-500/15 bg-[#111A32]/80 backdrop-blur-xl">
          <CardHeader className="flex flex-row items-center gap-3 pb-4">
            <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-cyan-500/10">
              <Globe2 className="size-4.5 text-cyan-400" />
            </div>
            <div>
              <CardTitle className="text-cyan-50">
                Timezone &amp; Region
              </CardTitle>
              <CardDescription className="text-cyan-100/50">
                How times and dates are shown
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label
                htmlFor="timezone"
                className="text-xs font-medium uppercase tracking-wider text-cyan-100/60"
              >
                Timezone
              </Label>
              <TimezoneSelect
                value={form.timezone}
                onValueChange={(v) => update("timezone", v)}
              />
              <p className="text-xs text-cyan-100/40">
                {getTimezoneLabel(form.timezone)}
              </p>
            </div>
            <div className="space-y-2">
              <Label
                htmlFor="language"
                className="text-xs font-medium uppercase tracking-wider text-cyan-100/60"
              >
                Language
              </Label>
              <Select
                value={form.language}
                onValueChange={(v) => update("language", v)}
              >
                <SelectTrigger
                  id="language"
                  className="h-10 w-full border-cyan-500/15 bg-[#060a12]/70 text-cyan-100"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-cyan-500/15 bg-[#111A32]">
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="hi">Hindi / हिंदी</SelectItem>
                  <SelectItem value="es">Spanish / Español</SelectItem>
                  <SelectItem value="fr">French / Français</SelectItem>
                  <SelectItem value="de">German / Deutsch</SelectItem>
                  <SelectItem value="ja">Japanese / 日本語</SelectItem>
                  <SelectItem value="ko">Korean / 한국어</SelectItem>
                  <SelectItem value="pt">Portuguese / Português</SelectItem>
                  <SelectItem value="ar">Arabic / العربية</SelectItem>
                  <SelectItem value="zh">Chinese / 中文</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label
                htmlFor="dateFormat"
                className="text-xs font-medium uppercase tracking-wider text-cyan-100/60"
              >
                Date Format
              </Label>
              <Select
                value={form.dateFormat}
                onValueChange={(v) => update("dateFormat", v)}
              >
                <SelectTrigger
                  id="dateFormat"
                  className="h-10 w-full border-cyan-500/15 bg-[#060a12]/70 text-cyan-100"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-cyan-500/15 bg-[#111A32]">
                  <SelectItem value="MM/DD/YYYY">MM/DD/YYYY</SelectItem>
                  <SelectItem value="DD/MM/YYYY">DD/MM/YYYY</SelectItem>
                  <SelectItem value="YYYY-MM-DD">YYYY-MM-DD</SelectItem>
                  <SelectItem value="DD MMM YYYY">DD MMM YYYY</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* ── Playback ──────────────────────────────────── */}
        <Card className="border-cyan-500/15 bg-[#111A32]/80 backdrop-blur-xl">
          <CardHeader className="flex flex-row items-center gap-3 pb-4">
            <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-cyan-500/10">
              <PlayCircle className="size-4.5 text-cyan-400" />
            </div>
            <div>
              <CardTitle className="text-cyan-50">Playback</CardTitle>
              <CardDescription className="text-cyan-100/50">
                Music and player preferences
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-cyan-100">
                  Autoplay
                </p>
                <p className="text-xs text-cyan-100/45">
                  Automatically play similar songs
                </p>
              </div>
              <Switch
                checked={form.autoplay}
                onCheckedChange={(v) => update("autoplay", v)}
              />
            </div>
            <Separator className="border-cyan-500/10" />
            <div className="space-y-2">
              <Label className="text-xs font-medium uppercase tracking-wider text-cyan-100/60">
                Audio Quality
              </Label>
              <Select
                value={form.audioQuality}
                onValueChange={(v) => update("audioQuality", v)}
              >
                <SelectTrigger className="h-10 w-full border-cyan-500/15 bg-[#060a12]/70 text-cyan-100">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-cyan-500/15 bg-[#111A32]">
                  <SelectItem value="low">Low (128 kbps)</SelectItem>
                  <SelectItem value="medium">Medium (256 kbps)</SelectItem>
                  <SelectItem value="high">High (320 kbps)</SelectItem>
                  <SelectItem value="lossless">Lossless</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-cyan-100">
                  Crossfade
                </p>
                <p className="text-xs text-cyan-100/45">
                  Smooth transition between tracks
                </p>
              </div>
              <Switch
                checked={form.crossfade}
                onCheckedChange={(v) => update("crossfade", v)}
              />
            </div>
            <Separator className="border-cyan-500/10" />
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-cyan-100">
                  Personalized Recommendations
                </p>
                <p className="text-xs text-cyan-100/45">
                  Tailor TuneX Flow radio and queue discovery using your liked tracks and listening history
                </p>
              </div>
              <Switch
                checked={form.personalizedRecommendations}
                onCheckedChange={(v) => update("personalizedRecommendations", v)}
              />
            </div>
          </CardContent>
        </Card>

        {/* ── Audio Lab & Sound Customization ────────────── */}
        <Card className="border-fuchsia-500/25 bg-gradient-to-br from-[#111A32]/95 via-[#120724]/90 to-[#111A32]/95 backdrop-blur-xl lg:col-span-2 shadow-[0_0_25px_rgba(217,70,239,0.08)]">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4">
            <div className="flex items-center gap-3">
              <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-fuchsia-500/20 to-purple-500/20 border border-fuchsia-500/30 text-fuchsia-300">
                <Sliders className="size-4.5" />
              </div>
              <div>
                <CardTitle className="text-cyan-50 flex items-center gap-2">
                  TuneX Audio Lab
                  <span className="rounded-full border border-fuchsia-500/40 bg-fuchsia-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-fuchsia-300">
                    10-Band DSP
                  </span>
                </CardTitle>
                <CardDescription className="text-cyan-100/50">
                  Acoustic equalizer, safe gain preamp headroom, and custom audio profiles
                </CardDescription>
              </div>
            </div>
            <Button
              type="button"
              onClick={() => usePlayerStore.getState().openAudioLab()}
              className="gap-2 rounded-xl border border-fuchsia-500/30 bg-gradient-to-r from-fuchsia-600 via-purple-600 to-cyan-600 text-xs font-bold text-tx-primary shadow-[0_0_15px_rgba(217,70,239,0.25)] hover:brightness-110 transition active:scale-[0.99] shrink-0"
            >
              <Sliders className="size-3.5" />
              <span>Launch Audio Lab</span>
            </Button>
          </CardHeader>
          <CardContent className="space-y-4 pt-1">
            <p className="text-xs text-cyan-100/70 leading-relaxed">
              Fine-tune frequencies from sub-bass (31 Hz) to crystalline treble (16 kHz) with smooth Web Audio parameter transitions. Select studio presets or save private custom sound profiles synced to your account.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px]">
              <div className="rounded-lg border border-cyan-500/15 bg-black/30 p-2.5">
                <p className="text-cyan-400 font-semibold">10-Band Filters</p>
                <p className="text-cyan-200/50 text-[10px]">31 Hz – 16 kHz peaking DSP</p>
              </div>
              <div className="rounded-lg border border-cyan-500/15 bg-black/30 p-2.5">
                <p className="text-purple-400 font-semibold">Preamp Headroom</p>
                <p className="text-cyan-200/50 text-[10px]">-12 dB safe gain guard</p>
              </div>
              <div className="rounded-lg border border-cyan-500/15 bg-black/30 p-2.5">
                <p className="text-fuchsia-400 font-semibold">Studio Presets</p>
                <p className="text-cyan-200/50 text-[10px]">Acoustic, Bass, Clarity &amp; Club</p>
              </div>
              <div className="rounded-lg border border-cyan-500/15 bg-black/30 p-2.5">
                <p className="text-emerald-400 font-semibold">Private Profiles</p>
                <p className="text-cyan-200/50 text-[10px]">User-scoped cloud sync</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── Notifications ─────────────────────────────── */}
        <Card className="border-cyan-500/15 bg-[#111A32]/80 backdrop-blur-xl">
          <CardHeader className="flex flex-row items-center gap-3 pb-4">
            <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-cyan-500/10">
              <Bell className="size-4.5 text-cyan-400" />
            </div>
            <div>
              <CardTitle className="text-cyan-50">Notifications</CardTitle>
              <CardDescription className="text-cyan-100/50">
                Choose how you get notified
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            {[
              {
                key: "notificationsPush" as const,
                label: "Push Notifications",
                desc: "Receive alerts on this device",
              },
              {
                key: "notificationsEmail" as const,
                label: "Email Notifications",
                desc: "Updates sent to your inbox",
              },
              {
                key: "notificationsNewMusic" as const,
                label: "New Music Alerts",
                desc: "Notify when artists you follow release",
              },
              {
                key: "notificationsPlaylistInvites" as const,
                label: "Collaborative Playlist Invites",
                desc: "Notify when added as a collaborator",
              },
              {
                key: "notificationsFollowers" as const,
                label: "New Followers",
                desc: "Notify when listeners follow your profile",
              },
              {
                key: "notificationsRoomInvites" as const,
                label: "Listening Room Invites",
                desc: "Notify for shared listening sessions",
              },
            ].map(({ key, label, desc }) => (
              <div
                key={key}
                className="flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-medium text-cyan-100">
                    {label}
                  </p>
                  <p className="text-xs text-cyan-100/45">{desc}</p>
                </div>
                <Switch
                  checked={form[key]}
                  onCheckedChange={(v) => update(key, v)}
                />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* ── Privacy ───────────────────────────────────── */}
        <Card className="border-cyan-500/15 bg-[#111A32]/80 backdrop-blur-xl">
          <CardHeader className="flex flex-row items-center gap-3 pb-4">
            <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-cyan-500/10">
              <Shield className="size-4.5 text-cyan-400" />
            </div>
            <div>
              <CardTitle className="text-cyan-50">Privacy</CardTitle>
              <CardDescription className="text-cyan-100/50">
                Control your visibility and data
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-cyan-100">
                  Public Profile
                </p>
                <p className="text-xs text-cyan-100/45">
                  Let others find and view your profile
                </p>
              </div>
              <Switch
                checked={form.publicProfile}
                onCheckedChange={(v) => update("publicProfile", v)}
              />
            </div>
            <Separator className="border-cyan-500/10" />
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-cyan-100">
                  Activity Status
                </p>
                <p className="text-xs text-cyan-100/45">
                  Show when you&apos;re listening
                </p>
              </div>
              <Switch
                checked={form.showActivity}
                onCheckedChange={(v) => update("showActivity", v)}
              />
            </div>
            <Separator className="border-cyan-500/10" />
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-cyan-100">
                  Online Status
                </p>
                <p className="text-xs text-cyan-100/45">
                  Show when you&apos;re active in Social Hub &amp; Listening Rooms
                </p>
              </div>
              <Switch
                checked={form.showOnlineStatus}
                onCheckedChange={(v) => update("showOnlineStatus", v)}
              />
            </div>
            <Separator className="border-cyan-500/10" />
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-cyan-100">
                  Pause Listening Analytics (Wrapped Opt-Out)
                </p>
                <p className="text-xs text-cyan-100/45">
                  Stop recording new play events for Wrapped statistics
                </p>
              </div>
              <Switch
                checked={form.analyticsOptOut}
                onCheckedChange={(v) => update("analyticsOptOut", v)}
              />
            </div>
            <Separator className="border-cyan-500/10" />
          </CardContent>
        </Card>

        {/* ── Connected Devices ─────────────────────────── */}
        <Card className="border-cyan-500/15 bg-[#111A32]/80 backdrop-blur-xl lg:col-span-2">
          <CardHeader className="flex flex-row items-center gap-3 pb-4">
            <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-cyan-500/10">
              <Monitor className="size-4.5 text-cyan-400" />
            </div>
            <div>
              <CardTitle className="text-cyan-50">Connected Devices</CardTitle>
              <CardDescription className="text-cyan-100/50">
                Manage devices and control where your music plays
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <ConnectedDevices />
          </CardContent>
        </Card>

        {/* ── Music Preferences ─────────────────────────── */}
        <Card className="border-cyan-500/15 bg-[#111A32]/80 backdrop-blur-xl lg:col-span-2">
          <CardHeader className="flex flex-row items-center gap-3 pb-4">
            <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-cyan-500/10">
              <Music2 className="size-4.5 text-cyan-400" />
            </div>
            <div>
              <CardTitle className="text-cyan-50">
                Music &amp; Player Preferences
              </CardTitle>
              <CardDescription className="text-cyan-100/50">
                Fine-tune how TuneX plays your music
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
              {[
                {
                  label: "Default Playback Quality",
                  desc: "Streaming bitrate preference",
                  value: form.audioQuality,
                  onChange: (v: string) => update("audioQuality", v),
                  options: [
                    { v: "low", l: "Low (128 kbps)" },
                    { v: "medium", l: "Medium (256 kbps)" },
                    { v: "high", l: "High (320 kbps)" },
                    { v: "lossless", l: "Lossless" },
                  ],
                },
                {
                  label: "Crossfade Duration",
                  desc: "Transition between tracks",
                  value: form.crossfade ? "on" : "off",
                  onChange: (v: string) =>
                    update("crossfade", v === "on"),
                  options: [
                    { v: "off", l: "Off" },
                    { v: "on", l: "On" },
                  ],
                },
                {
                  label: "Default Volume",
                  desc: "Starting volume level",
                  value: "80",
                  onChange: () => {},
                  options: [
                    { v: "50", l: "50%" },
                    { v: "80", l: "80%" },
                    { v: "100", l: "100%" },
                  ],
                },
              ].map(({ label, desc, value, onChange, options }) => (
                <div key={label} className="space-y-2">
                  <Label className="text-xs font-medium uppercase tracking-wider text-cyan-100/60">
                    {label}
                  </Label>
                  <Select value={value} onValueChange={onChange}>
                    <SelectTrigger className="h-10 w-full border-cyan-500/15 bg-[#060a12]/70 text-cyan-100">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="border-cyan-500/15 bg-[#111A32]">
                      {options.map(({ v, l }) => (
                        <SelectItem key={v} value={v}>
                          {l}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-cyan-100/40">{desc}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* ── Personalization Studio (Appearance) ──────────── */}
        <PersonalizationStudio className="lg:col-span-2" />

        {/* ── Appearance & Accessibility ──────────────────── */}
        <AppearanceAccessibilitySettings className="border-violet-500/20 bg-[#111A32]/85 lg:col-span-2" />
      </div>

      {/* ── Save Bar ───────────────────────────────────── */}
      <div className="sticky bottom-4 mt-8 flex items-center justify-between rounded-2xl border border-cyan-500/15 bg-[#111A32]/90 px-5 py-4 backdrop-blur-xl">
        <div className="flex items-center gap-2 text-xs">
          {saveStatus === "success" ? (
            <>
              <CheckCircle2 className="size-4 text-emerald-400" />
              <span className="text-emerald-300">Saved successfully</span>
            </>
          ) : saveStatus === "error" && saveError ? (
            <span className="text-red-300">{saveError}</span>
          ) : (
            <>
              <CheckCircle2 className="size-4 text-cyan-500/60" />
              <span className="text-cyan-100/50">Changes are saved to your account</span>
            </>
          )}
        </div>
        <Button
          onClick={handleSave}
          disabled={saving}
          className={cn(
            "gap-2 rounded-xl border px-6 text-sm font-semibold text-tx-primary shadow-[0_0_20px_rgba(6,182,212,0.15)]",
            saveStatus === "success"
              ? "border-emerald-500/30 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500"
              : saveStatus === "error"
                ? "border-red-500/30 bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500"
                : "border-cyan-500/20 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500"
          )}
        >
          {saving ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="size-4" />
              {saveButtonLabel}
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

function Separator({
  className,
}: {
  className?: string;
} & React.ComponentProps<"hr">) {
  return (
    <hr
      className={cn("border-t border-cyan-500/10", className)}
    />
  );
}

export default function UserSettingsPage() {
  return (
    <AuthGuard
      title="Verifying Settings Session"
      subtitle="Securing your TuneX preferences..."
    >
      <UserSettingsContent />
    </AuthGuard>
  );
}
