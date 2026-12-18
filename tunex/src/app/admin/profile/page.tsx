"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAdminAuth } from "../components/AdminAuthGuard";
import { AdminPageHeader } from "../components/AdminPageHeader";
import { toast } from "sonner";
import ProfileHeader from "./components/ProfileHeader";
import PersonalInformation from "./components/PersonalInformation";
import ImportantDatesCalendar from "./components/ImportantDatesCalendar";
import SecurityCenter from "./components/SecurityCenter";
import ProfilePictureUpload from "./components/ProfilePictureUpload";
import CoverImageUpload from "./components/CoverImageUpload";
import LoginHistory from "./components/LoginHistory";
import ActivityTimeline from "./components/ActivityTimeline";
import DashboardStatistics from "./components/DashboardStatistics";
import ProfileCompletion from "./components/ProfileCompletion";
import BioSection from "./components/BioSection";
import Preferences from "./components/Preferences";
import type { AdminPreferences, NotificationSettings } from "./components/Preferences";
import NotificationCenter from "./components/NotificationCenter";
import StorageUsage from "./components/StorageUsage";
import AdminPerformance from "./components/AdminPerformance";
import ConnectedAccounts from "./components/ConnectedAccounts";
import type { ConnectedAccountInfo } from "./components/ConnectedAccounts";
import DataExport from "./components/DataExport";
import DangerZone from "./components/DangerZone";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { User, Shield, History, Activity, BarChart3, Settings, Bell, HardDrive, Link, Download, AlertTriangle } from "lucide-react";
import { getAdminProfile } from "../actions/profile";

interface AdminProfile {
  id: string;
  admin_id: string;
  username: string | null;
  phone: string | null;
  gender: string | null;
  date_of_birth: string | null;
  country: string | null;
  state: string | null;
  city: string | null;
  address: string | null;
  language: string;
  timezone: string;
  avatar_url: string | null;
  cover_url: string | null;
  bio: string | null;
  skills: string[] | null;
  experience: string | null;
  website: string | null;
  github: string | null;
  linkedin: string | null;
  instagram: string | null;
  twitter: string | null;
  facebook: string | null;
  youtube: string | null;
  threads: string | null;
  profile_completion: number;
  preferences: AdminPreferences;
  notification_settings: NotificationSettings;
  two_factor_enabled: boolean;
  secret_code_enabled: boolean;
  recovery_email: string | null;
  recovery_phone: string | null;
  last_password_change: string | null;
  failed_login_attempts: number;
  trusted_devices: unknown[];
  connected_accounts: Record<string, ConnectedAccountInfo>;
  login_count: number;
  last_login: string | null;
  last_active: string | null;
  verified: boolean;
  email_verified: boolean;
  phone_verified: boolean;
  is_online: boolean;
  created_at: string;
  updated_at: string;
  favorite_genres: string[] | null;
  music_profile_visibility: string;
  [key: string]: unknown;
}

interface AdminAccount {
  id: string;
  full_name: string;
  email: string;
  admin_code: string;
  role: string;
  status: string;
  account_status: string;
  created_at: string;
  supabase_user_id: string | null;
  last_login_at: string | null;
  [key: string]: unknown;
}

export default function AdminProfilePage() {
  const { session, admin, presenceLoading, refresh } = useAdminAuth();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [adminAccount, setAdminAccount] = useState<AdminAccount | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const loadingRef = useRef(false);

  const displayIsOnline = admin?.isOnline ?? false;
  const statusLabel = presenceLoading ? "Checking..." : (admin?.isOnline ? "Online" : "Offline");

  const loadProfileData = useCallback(async () => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    try {
      setLoading(true);

      const result = await getAdminProfile();
      if (!result) {
        throw new Error("Failed to load admin profile");
      }

      setAdminAccount(result.account as unknown as AdminAccount);
      setProfile(result.profile as unknown as AdminProfile);
    } catch (error: unknown) {
      const err = error as { message?: string; code?: string };
      console.error("Error loading profile:", error);
      console.error("Error details:", JSON.stringify(error, null, 2));
      console.error("Error message:", err.message);
      console.error("Error code:", err.code);
      toast.error("Failed to load profile data");
    } finally {
      setLoading(false);
      loadingRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (session) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      loadProfileData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, refreshKey]);

  const handleRefresh = async () => {
    await refresh();
    setRefreshKey((prev) => prev + 1);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-64 w-full" />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
        </div>
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!profile || !adminAccount) {
    return (
      <Card className="border-cyan-500/50 bg-cyan-500/5">
        <CardHeader>
          <CardTitle className="text-cyan-400">Profile Not Found</CardTitle>
          <CardDescription>
            Unable to load your profile. Please try refreshing the page.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            onClick={handleRefresh}
            className="rounded-xl bg-cyan-500 text-slate-950 font-semibold hover:bg-cyan-400"
          >
            Refresh Profile
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Profile"
        description="Manage your admin account settings"
        breadcrumb={[
          { label: "Admin", href: "/admin/dashboard" },
          { label: "Profile" },
        ]}
      />

      {/* Profile Header */}
      <ProfileHeader
        profile={profile}
        adminAccount={adminAccount}
        onRefresh={handleRefresh}
        displayIsOnline={displayIsOnline}
        statusLabel={statusLabel}
      />

      {/* Profile Completion */}
      <ProfileCompletion profile={profile} />

      {/* Dashboard Statistics */}
      <DashboardStatistics adminId={adminAccount.id} />

      {/* Main Content Tabs */}
      <Tabs defaultValue="personal" className="space-y-6">
        <TabsList className="bg-[#111A32]/90 border border-cyan-500/20 backdrop-blur-xl overflow-x-auto max-w-full justify-start p-1.5 h-auto flex-wrap sm:flex-nowrap gap-1 rounded-xl">
          <TabsTrigger value="personal" className="data-[state=active]:bg-cyan-500/15 data-[state=active]:text-cyan-300 text-slate-400 hover:text-slate-200 text-xs py-2 px-3">
            <User className="size-3.5 mr-1.5" />
            Personal
          </TabsTrigger>
          <TabsTrigger value="security" className="data-[state=active]:bg-cyan-500/15 data-[state=active]:text-cyan-300 text-slate-400 hover:text-slate-200 text-xs py-2 px-3">
            <Shield className="size-3.5 mr-1.5" />
            Security
          </TabsTrigger>
          <TabsTrigger value="activity" className="data-[state=active]:bg-cyan-500/15 data-[state=active]:text-cyan-300 text-slate-400 hover:text-slate-200 text-xs py-2 px-3">
            <Activity className="size-3.5 mr-1.5" />
            Activity
          </TabsTrigger>
          <TabsTrigger value="history" className="data-[state=active]:bg-cyan-500/15 data-[state=active]:text-cyan-300 text-slate-400 hover:text-slate-200 text-xs py-2 px-3">
            <History className="size-3.5 mr-1.5" />
            History
          </TabsTrigger>
          <TabsTrigger value="performance" className="data-[state=active]:bg-cyan-500/15 data-[state=active]:text-cyan-300 text-slate-400 hover:text-slate-200 text-xs py-2 px-3">
            <BarChart3 className="size-3.5 mr-1.5" />
            Performance
          </TabsTrigger>
          <TabsTrigger value="preferences" className="data-[state=active]:bg-cyan-500/15 data-[state=active]:text-cyan-300 text-slate-400 hover:text-slate-200 text-xs py-2 px-3">
            <Settings className="size-3.5 mr-1.5" />
            Preferences
          </TabsTrigger>
          <TabsTrigger value="notifications" className="data-[state=active]:bg-cyan-500/15 data-[state=active]:text-cyan-300 text-slate-400 hover:text-slate-200 text-xs py-2 px-3">
            <Bell className="size-3.5 mr-1.5" />
            Notifications
          </TabsTrigger>
          <TabsTrigger value="storage" className="data-[state=active]:bg-cyan-500/15 data-[state=active]:text-cyan-300 text-slate-400 hover:text-slate-200 text-xs py-2 px-3">
            <HardDrive className="size-3.5 mr-1.5" />
            Storage
          </TabsTrigger>
          <TabsTrigger value="accounts" className="data-[state=active]:bg-cyan-500/15 data-[state=active]:text-cyan-300 text-slate-400 hover:text-slate-200 text-xs py-2 px-3">
            <Link className="size-3.5 mr-1.5" />
            Accounts
          </TabsTrigger>
          <TabsTrigger value="export" className="data-[state=active]:bg-cyan-500/15 data-[state=active]:text-cyan-300 text-slate-400 hover:text-slate-200 text-xs py-2 px-3">
            <Download className="size-3.5 mr-1.5" />
            Export
          </TabsTrigger>
          <TabsTrigger value="danger" className="data-[state=active]:bg-rose-500/15 data-[state=active]:text-rose-400 text-rose-400/70 hover:text-rose-300 text-xs py-2 px-3">
            <AlertTriangle className="size-3.5 mr-1.5" />
            Danger Zone
          </TabsTrigger>
        </TabsList>

        {/* Personal Information Tab */}
        <TabsContent value="personal" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <PersonalInformation
              profile={profile}
              adminAccount={adminAccount}
              onRefresh={handleRefresh}
            />
            <ImportantDatesCalendar
              dateOfBirth={profile.date_of_birth}
              createdAt={profile.created_at}
              lastLogin={profile.last_login}
              lastActive={profile.last_active}
            />
            <BioSection
              profile={profile}
              onRefresh={handleRefresh}
            />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <ProfilePictureUpload
              profile={profile}
              adminAccount={adminAccount}
              onRefresh={handleRefresh}
            />
            <CoverImageUpload
              profile={profile}
              adminAccount={adminAccount}
              onRefresh={handleRefresh}
            />
          </div>
        </TabsContent>

        {/* Security Tab */}
        <TabsContent value="security" className="space-y-6">
          <SecurityCenter
            profile={profile as Parameters<typeof SecurityCenter>[0]["profile"]}
            adminAccount={adminAccount}
            onRefresh={handleRefresh}
          />
        </TabsContent>

        {/* Activity Tab */}
        <TabsContent value="activity" className="space-y-6">
          <ActivityTimeline
            adminId={adminAccount.id}
          />
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history" className="space-y-6">
          <LoginHistory
            adminId={adminAccount.id}
          />
        </TabsContent>

        {/* Performance Tab */}
        <TabsContent value="performance" className="space-y-6">
          <AdminPerformance
            adminId={adminAccount.id}
          />
        </TabsContent>

        {/* Preferences Tab */}
        <TabsContent value="preferences" className="space-y-6">
          <Preferences
            profile={profile}
            onRefresh={handleRefresh}
          />
        </TabsContent>

        {/* Notifications Tab */}
        <TabsContent value="notifications" className="space-y-6">
          <NotificationCenter
            adminId={adminAccount.id}
          />
        </TabsContent>

        {/* Storage Tab */}
        <TabsContent value="storage" className="space-y-6">
          <StorageUsage
            adminId={adminAccount.id}
          />
        </TabsContent>

        {/* Connected Accounts Tab */}
        <TabsContent value="accounts" className="space-y-6">
          <ConnectedAccounts
            profile={profile}
            onRefresh={handleRefresh}
          />
        </TabsContent>

        {/* Export Tab */}
        <TabsContent value="export" className="space-y-6">
          <DataExport
            adminId={adminAccount.id}
            adminAccount={adminAccount}
            profile={profile}
          />
        </TabsContent>

        {/* Danger Zone Tab */}
        <TabsContent value="danger" className="space-y-6">
          <DangerZone
            profile={profile}
            adminAccount={adminAccount}
            onRefresh={handleRefresh}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}