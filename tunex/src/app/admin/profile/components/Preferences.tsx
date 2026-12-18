"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Settings, Bell, Shield, Layout } from "lucide-react";
import { dispatchTimezoneChange } from "@/lib/timezone";

export interface AdminPreferences {
  theme?: string;
  compact_mode?: boolean;
  dashboard_layout?: string;
  auto_logout_time?: number;
}

export interface NotificationSettings {
  email_notifications?: boolean;
  push_notifications?: boolean;
  security_alerts?: boolean;
}

interface AdminProfile {
  id: string;
  preferences: AdminPreferences;
  notification_settings: NotificationSettings;
  language: string;
  timezone: string;
}

interface PreferencesProps {
  profile: AdminProfile;
  onRefresh: () => void;
}

export default function Preferences({ profile, onRefresh }: PreferencesProps) {
  const [preferences, setPreferences] = useState<AdminPreferences>(profile.preferences || {});
  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>(profile.notification_settings || {});
  const [language, setLanguage] = useState(profile.language || "en");
  const [timezone, setTimezone] = useState(profile.timezone || "UTC");

  const handlePreferenceChange = async (key: string, value: unknown) => {
    const newPreferences = { ...preferences, [key]: value } as AdminPreferences;
    setPreferences(newPreferences);

    try {
      const { error } = await supabase
        .from("admin_profiles")
        .update({ preferences: newPreferences })
        .eq("id", profile.id);

      if (error)       throw error;
      toast.success("Preference updated");
    } catch (error: unknown) {
      console.error("Error updating preference:", error);
      toast.error("Failed to update preference");
      setPreferences(preferences); // Revert on error
    }
  };

  const handleNotificationChange = async (key: string, value: unknown) => {
    const newSettings = { ...notificationSettings, [key]: value } as NotificationSettings;
    setNotificationSettings(newSettings);

    try {
      const { error } = await supabase
        .from("admin_profiles")
        .update({ notification_settings: newSettings })
        .eq("id", profile.id);

      if (error)       throw error;
      toast.success("Notification setting updated");
    } catch (error: unknown) {
      console.error("Error updating notification setting:", error);
      toast.error("Failed to update notification setting");
      setNotificationSettings(notificationSettings); // Revert on error
    }
  };

  const handleLanguageChange = async (value: string) => {
    setLanguage(value);
    try {
      const { error } = await supabase
        .from("admin_profiles")
        .update({ language: value })
        .eq("id", profile.id);

      if (error)       throw error;
      toast.success("Language updated");
      onRefresh();
    } catch (error: unknown) {
      console.error("Error updating language:", error);
      toast.error("Failed to update language");
    }
  };

  const handleTimezoneChange = async (value: string) => {
    setTimezone(value);
    try {
      const { error } = await supabase
        .from("admin_profiles")
        .update({ timezone: value })
        .eq("id", profile.id);

      if (error)       throw error;
      dispatchTimezoneChange(value);
      toast.success("Timezone updated");
      onRefresh();
    } catch (error: unknown) {
      console.error("Error updating timezone:", error);
      toast.error("Failed to update timezone");
    }
  };

  return (
    <div className="space-y-6">
      {/* Appearance */}
      <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="text-tx-heading flex items-center gap-2">
            <Layout className="w-5 h-5" />
            Appearance
          </CardTitle>
          <CardDescription className="text-violet-300/70">
            Customize your dashboard appearance
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-lg bg-violet-950/40">
            <div>
              <p className="text-tx-primary font-medium">Theme</p>
              <p className="text-sm text-violet-300/70">Choose your preferred theme</p>
            </div>
            <Select
              value={preferences.theme || "dark"}
              onValueChange={(value) => handlePreferenceChange("theme", value)}
            >
              <SelectTrigger className="bg-violet-950/40 border-violet-500/20 w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[#111A32] border-violet-500/20">
                <SelectItem value="dark">Dark</SelectItem>
                <SelectItem value="light">Light</SelectItem>
                <SelectItem value="system">System</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between p-4 rounded-lg bg-violet-950/40">
            <div>
              <p className="text-tx-primary font-medium">Compact Mode</p>
              <p className="text-sm text-violet-300/70">Use a more compact layout</p>
            </div>
            <Switch
              checked={preferences.compact_mode || false}
              onCheckedChange={(checked) => handlePreferenceChange("compact_mode", checked)}
            />
          </div>

          <div className="flex items-center justify-between p-4 rounded-lg bg-violet-950/40">
            <div>
              <p className="text-tx-primary font-medium">Dashboard Layout</p>
              <p className="text-sm text-violet-300/70">Choose your dashboard layout</p>
            </div>
            <Select
              value={preferences.dashboard_layout || "default"}
              onValueChange={(value) => handlePreferenceChange("dashboard_layout", value)}
            >
              <SelectTrigger className="bg-violet-950/40 border-violet-500/20 w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[#111A32] border-violet-500/20">
                <SelectItem value="default">Default</SelectItem>
                <SelectItem value="grid">Grid</SelectItem>
                <SelectItem value="list">List</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Notifications */}
      <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="text-tx-heading flex items-center gap-2">
            <Bell className="w-5 h-5" />
            Notifications
          </CardTitle>
          <CardDescription className="text-violet-300/70">
            Manage your notification preferences
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-lg bg-violet-950/40">
            <div>
              <p className="text-tx-primary font-medium">Email Notifications</p>
              <p className="text-sm text-violet-300/70">Receive notifications via email</p>
            </div>
            <Switch
              checked={notificationSettings.email_notifications ?? true}
              onCheckedChange={(checked) => handleNotificationChange("email_notifications", checked)}
            />
          </div>

          <div className="flex items-center justify-between p-4 rounded-lg bg-violet-950/40">
            <div>
              <p className="text-tx-primary font-medium">Push Notifications</p>
              <p className="text-sm text-violet-300/70">Receive push notifications</p>
            </div>
            <Switch
              checked={notificationSettings.push_notifications ?? true}
              onCheckedChange={(checked) => handleNotificationChange("push_notifications", checked)}
            />
          </div>

          <div className="flex items-center justify-between p-4 rounded-lg bg-violet-950/40">
            <div>
              <p className="text-tx-primary font-medium">Security Alerts</p>
              <p className="text-sm text-violet-300/70">Get notified about security events</p>
            </div>
            <Switch
              checked={notificationSettings.security_alerts ?? true}
              onCheckedChange={(checked) => handleNotificationChange("security_alerts", checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Security */}
      <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="text-tx-heading flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Security
          </CardTitle>
          <CardDescription className="text-violet-300/70">
            Configure your security settings
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-lg bg-violet-950/40">
            <div>
              <p className="text-tx-primary font-medium">Auto Logout Time</p>
              <p className="text-sm text-violet-300/70">Minutes of inactivity before logout</p>
            </div>
            <div className="flex items-center gap-4">
              <Slider
                value={[preferences.auto_logout_time || 30]}
                onValueChange={(value: number[]) => handlePreferenceChange("auto_logout_time", value[0])}
                min={5}
                max={120}
                step={5}
                className="w-32"
              />
              <span className="text-sm text-tx-primary w-12">{preferences.auto_logout_time || 30}m</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Language & Region */}
      <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="text-tx-heading flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Language & Region
          </CardTitle>
          <CardDescription className="text-violet-300/70">
            Set your language and timezone preferences
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-lg bg-violet-950/40">
            <div>
              <p className="text-tx-primary font-medium">Language</p>
              <p className="text-sm text-violet-300/70">Select your preferred language</p>
            </div>
            <Select
              value={language}
              onValueChange={handleLanguageChange}
            >
              <SelectTrigger className="bg-violet-950/40 border-violet-500/20 w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[#111A32] border-violet-500/20">
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="es">Spanish</SelectItem>
                <SelectItem value="fr">French</SelectItem>
                <SelectItem value="de">German</SelectItem>
                <SelectItem value="it">Italian</SelectItem>
                <SelectItem value="pt">Portuguese</SelectItem>
                <SelectItem value="zh">Chinese</SelectItem>
                <SelectItem value="ja">Japanese</SelectItem>
                <SelectItem value="ko">Korean</SelectItem>
                <SelectItem value="ar">Arabic</SelectItem>
                <SelectItem value="hi">Hindi</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between p-4 rounded-lg bg-violet-950/40">
            <div>
              <p className="text-tx-primary font-medium">Timezone</p>
              <p className="text-sm text-violet-300/70">Select your timezone</p>
            </div>
            <Select
              value={timezone}
              onValueChange={handleTimezoneChange}
            >
              <SelectTrigger className="bg-violet-950/40 border-violet-500/20 w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[#111A32] border-violet-500/20">
                <SelectItem value="UTC">UTC</SelectItem>
                <SelectItem value="America/New_York">America/New_York</SelectItem>
                <SelectItem value="America/Los_Angeles">America/Los_Angeles</SelectItem>
                <SelectItem value="America/Chicago">America/Chicago</SelectItem>
                <SelectItem value="Europe/London">Europe/London</SelectItem>
                <SelectItem value="Europe/Paris">Europe/Paris</SelectItem>
                <SelectItem value="Europe/Berlin">Europe/Berlin</SelectItem>
                <SelectItem value="Asia/Tokyo">Asia/Tokyo</SelectItem>
                <SelectItem value="Asia/Shanghai">Asia/Shanghai</SelectItem>
                <SelectItem value="Asia/Dubai">Asia/Dubai</SelectItem>
                <SelectItem value="Australia/Sydney">Australia/Sydney</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
