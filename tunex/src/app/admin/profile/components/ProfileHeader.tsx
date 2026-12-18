"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase/client";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Edit, MapPin, Calendar, Clock, ShieldCheck } from "lucide-react";
import { format, isValid } from "date-fns";
import SafeImage from "@/components/ui/SafeImage";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface AdminProfile {
  id: string;
  admin_id: string;
  username: string | null;
  avatar_url: string | null;
  cover_url: string | null;
  verified: boolean;
  is_online: boolean;
  last_login: string | null;
  last_active: string | null;
  created_at: string;
  profile_completion: number;
}

interface AdminAccount {
  id: string;
  full_name: string;
  email: string;
  admin_code: string;
  role: string;
  account_status: string;
  created_at: string;
  last_login_at: string | null;
}

interface ProfileHeaderProps {
  profile: AdminProfile;
  adminAccount: AdminAccount;
  onRefresh: () => void;
  displayIsOnline: boolean;
  statusLabel: string;
}

export default function ProfileHeader({ profile, adminAccount, onRefresh, displayIsOnline, statusLabel }: ProfileHeaderProps) {
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingUsername, setEditingUsername] = useState(profile.username || "");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(interval);
  }, []);

  const handleUpdateUsername = async () => {
    try {
      const { error } = await supabase
        .from("admin_profiles")
        .update({ username: editingUsername })
        .eq("id", profile.id);

      if (error) throw error;

      toast.success("Username updated successfully");
      setEditDialogOpen(false);
      onRefresh();
    } catch (error: unknown) {
      console.error("Error updating username:", error);
      toast.error("Failed to update username");
    }
  };

  const safeFormat = (dateString: string | null | undefined, formatStr: string, fallback = "Unknown") => {
    if (!dateString) return fallback;
    const date = new Date(dateString);
    return isValid(date) ? format(date, formatStr) : fallback;
  };

  return (
    <div className="space-y-6">
      {/* Main Profile Card */}
      <Card className="relative overflow-hidden border-violet-500/20 bg-[#111A32]/80 backdrop-blur-xl">
        {/* Animated background grid */}
        <div className="absolute inset-0 opacity-[0.03]" aria-hidden="true">
          <div className="absolute inset-0 bg-[linear-gradient(rgba(139,92,246,0.5)_1px,transparent_1px),linear-gradient(90deg,rgba(139,92,246,0.5)_1px,transparent_1px)] bg-[size:40px_40px]" />
        </div>
        
        {/* Neon glow orbs */}
        <div className="absolute -top-32 -right-32 size-64 rounded-full bg-violet-600/10 blur-3xl" aria-hidden="true" />
        <div className="absolute -bottom-32 -left-32 size-64 rounded-full bg-cyan-500/10 blur-3xl" aria-hidden="true" />
        
        {/* Cover Banner */}
        <div className="relative h-48 sm:h-56 md:h-64 lg:h-72 xl:h-80 w-full overflow-hidden">
          {profile.cover_url && (
            <SafeImage
              src={profile.cover_url}
              alt="Cover"
              fill
              className="object-cover object-center"
              priority
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 100vw, 100vw"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#050508] via-[#050508]/60 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-br from-violet-600/10 via-transparent to-cyan-600/10" />
          
          {/* Animated border glow */}
          <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-violet-500/50 to-transparent" />
        </div>

        <CardContent className="relative pb-8">
          {/* Profile Picture */}
          <div className="absolute -top-16 left-6 sm:left-8">
            <div className="relative">
              <div className={cn(
                "absolute -inset-1 rounded-full opacity-75 blur-md transition-all duration-500",
                displayIsOnline 
                  ? "bg-gradient-to-r from-cyan-400 to-violet-500 animate-pulse" 
                  : "bg-violet-500/20"
              )} />
              <Avatar className="relative w-32 h-32 sm:w-40 sm:h-40 border-4 border-[#050508] shadow-2xl">
                <AvatarImage 
                  src={profile.avatar_url || undefined} 
                  alt={adminAccount.full_name} 
                  className="object-cover"
                />
                <AvatarFallback className="bg-gradient-to-br from-cyan-600 to-violet-600 text-tx-heading text-3xl sm:text-4xl font-bold">
                  {adminAccount.full_name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              
              {/* Online Status Indicator */}
              <div className={cn(
                "absolute bottom-2 right-2 size-5 rounded-full border-3 border-[#050508] shadow-lg transition-all duration-300",
                displayIsOnline 
                  ? "bg-emerald-400 shadow-emerald-400/50" 
                  : "bg-violet-500/40"
              )}>
                {displayIsOnline && (
                  <div className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-75" />
                )}
              </div>
            </div>
          </div>

          {/* Header Content */}
          <div className="pt-20 sm:pt-24">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div className="flex-1 min-w-0">
                {/* Name and Badges */}
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-violet-100 via-cyan-100 to-violet-100">
                    {adminAccount.full_name}
                  </h1>
                  {profile.verified && (
                    <Badge className="bg-blue-600/90 text-tx-heading border border-blue-400/30 shadow-lg shadow-blue-500/20">
                      <ShieldCheck className="w-3 h-3 mr-1" />
                      Verified
                    </Badge>
                  )}
                  <Badge 
                    variant={displayIsOnline ? "default" : "secondary"} 
                    className={cn(
                      "border shadow-lg transition-all duration-300",
                      displayIsOnline 
                        ? "bg-emerald-600/90 text-tx-primary border-emerald-400/30 shadow-emerald-500/20" 
                        : "bg-violet-500/10 text-violet-300 border-violet-500/20"
                    )}
                  >
                    <span className={cn(
                      "size-1.5 rounded-full mr-1.5",
                      displayIsOnline ? "bg-white" : "bg-violet-400"
                    )} />
                    {statusLabel}
                  </Badge>
                </div>

                {/* Username and Role */}
                <div className="flex items-center gap-2 mt-3 text-violet-300/70">
                  <span className="text-sm font-mono">@{profile.username || "username"}</span>
                  <span className="text-violet-300/45">•</span>
                  <span className="text-sm font-mono">{adminAccount.admin_code}</span>
                  <span className="text-violet-300/45">•</span>
                  <Badge variant="outline" className="text-xs border-violet-500/30 text-violet-300 bg-violet-500/5">
                    {adminAccount.role.replace("_", " ").toUpperCase()}
                  </Badge>
                </div>

                {/* Info Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
                  <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-violet-500/5 border border-violet-500/10">
                    <MapPin className="w-4 h-4 text-cyan-400" />
                    <span className="text-xs text-violet-300/70 font-mono">
                      ID: {adminAccount.id.slice(0, 8)}...
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-violet-500/5 border border-violet-500/10">
                    <Calendar className="w-4 h-4 text-cyan-400" />
                    <span className="text-xs text-violet-300/70">
                      Joined {safeFormat(adminAccount.created_at, "MMM yyyy")}
                    </span>
                  </div>
                  {profile.last_login && (
                    <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-violet-500/5 border border-violet-500/10">
                      <Clock className="w-4 h-4 text-cyan-400" />
                      <span className="text-xs text-violet-300/70">
                        Last login {safeFormat(profile.last_login, "MMM dd, yyyy HH:mm")}
                      </span>
                    </div>
                  )}
                  {profile.last_active && (
                    <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-violet-500/5 border border-violet-500/10">
                      <Clock className="w-4 h-4 text-cyan-400" />
                      <span className="text-xs text-violet-300/70">
                        Last active {safeFormat(profile.last_active, "MMM dd, yyyy HH:mm")}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
                <DialogTrigger asChild>
                  <Button 
                    variant="outline" 
                    className="shrink-0 border-violet-500/20 bg-violet-500/5 hover:bg-violet-500/10 hover:border-violet-500/30 text-violet-200 shadow-lg shadow-violet-500/5"
                  >
                    <Edit className="w-4 h-4 mr-2" />
                    Edit Profile
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-[#111A32] border-violet-500/20 backdrop-blur-xl">
                  <DialogHeader>
                    <DialogTitle className="text-tx-heading">Edit Username</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="username" className="text-violet-200">Username</Label>
                      <Input
                        id="username"
                        value={editingUsername}
                        onChange={(e) => setEditingUsername(e.target.value)}
                        placeholder="Enter username"
                        className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-400/40"
                      />
                    </div>
                    <Button 
                      onClick={handleUpdateUsername} 
                      className="w-full bg-cyan-600 hover:bg-cyan-700 text-tx-primary shadow-lg shadow-cyan-500/20"
                    >
                      Save Changes
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Session & Status Cards */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Current Session Card */}
        <Card className="border-violet-500/20 bg-[#111A32]/80 backdrop-blur-xl relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 to-violet-500/5" />
          <CardHeader className="relative pb-3">
            <CardTitle className="text-[11px] font-semibold uppercase tracking-[0.12em] text-violet-400/70">
              Current Session
            </CardTitle>
          </CardHeader>
          <CardContent className="relative space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-violet-300/70">Status</span>
              <div className="flex items-center gap-1.5">
                <span className={cn(
                  "size-2 rounded-full",
                  displayIsOnline ? "bg-emerald-400" : "bg-violet-500/40"
                )} />
                <span className={cn(
                  "text-xs font-medium",
                  displayIsOnline ? "text-emerald-400" : "text-violet-400/60"
                )}>
                  {displayIsOnline ? "Active" : "Inactive"}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-violet-300/70">Login Time</span>
              <span className="text-xs text-violet-200 font-mono">
                {adminAccount.last_login_at 
                  ? safeFormat(adminAccount.last_login_at, "HH:mm")
                  : "--"
                }
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-violet-300/70">Session Duration</span>
              <span className="text-xs text-violet-200 font-mono">
                {adminAccount.last_login_at 
                  ? Math.floor((now - new Date(adminAccount.last_login_at).getTime()) / 1000 / 60)
                  : 0
                }m
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-violet-300/70">Heartbeat</span>
              <span className={cn(
                "text-xs font-medium",
                displayIsOnline ? "text-emerald-400" : "text-violet-400/60"
              )}>
                {displayIsOnline ? "Connected" : "Disconnected"}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Profile Completion Card */}
        <Card className="border-violet-500/20 bg-[#111A32]/80 backdrop-blur-xl relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 to-cyan-500/5" />
          <CardHeader className="relative pb-3">
            <CardTitle className="text-[11px] font-semibold uppercase tracking-[0.12em] text-violet-400/70">
              Profile Completion
            </CardTitle>
          </CardHeader>
          <CardContent className="relative space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-violet-300/70">Completion</span>
              <span className="text-xs text-violet-200 font-mono">{profile.profile_completion || 0}%</span>
            </div>
            <div className="h-2 rounded-full bg-violet-500/10 overflow-hidden">
              <div 
                className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-violet-500 transition-all duration-500"
                style={{ width: `${profile.profile_completion || 0}%` }}
              />
            </div>
            <p className="text-[10px] text-violet-400/50">
              {profile.profile_completion && profile.profile_completion >= 80 
                ? "Profile is complete" 
                : "Complete your profile to 100%"}
            </p>
          </CardContent>
        </Card>

        {/* Account Status Card */}
        <Card className="border-violet-500/20 bg-[#111A32]/80 backdrop-blur-xl relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-cyan-500/5" />
          <CardHeader className="relative pb-3">
            <CardTitle className="text-[11px] font-semibold uppercase tracking-[0.12em] text-violet-400/70">
              Account Status
            </CardTitle>
          </CardHeader>
          <CardContent className="relative space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-violet-300/70">Status</span>
              <Badge className="bg-emerald-600/90 text-tx-primary border border-emerald-400/30">
                {adminAccount.account_status?.toUpperCase() || "ACTIVE"}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-violet-300/70">Role</span>
              <span className="text-xs text-violet-200 font-medium">
                {adminAccount.role.replace("_", " ").toUpperCase()}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-violet-300/70">Email</span>
              <span className="text-xs text-violet-200 font-mono truncate max-w-[120px]">
                {adminAccount.email}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
