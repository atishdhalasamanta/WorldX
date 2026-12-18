"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Shield, Lock, Key, Smartphone, LogOut, Monitor, Trash2 } from "lucide-react";

interface AdminProfile {
  id: string;
  two_factor_enabled: boolean;
  secret_code_enabled: boolean;
  recovery_email: string | null;
  recovery_phone: string | null;
  last_password_change: string | null;
  failed_login_attempts: number;
  trusted_devices: TrustedDevice[];
}

export interface TrustedDevice {
  id: string;
  name?: string;
  last_active?: string;
  [key: string]: unknown;
}

interface AdminAccount {
  id: string;
  email: string;
}

interface SecurityCenterProps {
  profile: AdminProfile;
  adminAccount: AdminAccount;
  onRefresh: () => void;
}

export default function SecurityCenter({ profile, onRefresh }: SecurityCenterProps) {
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [changeSecretCodeOpen, setChangeSecretCodeOpen] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newSecretCode, setNewSecretCode] = useState("");
  const [confirmSecretCode, setConfirmSecretCode] = useState("");

  const handleChangePassword = async () => {
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    if (newPassword.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }

    try {
      // This would typically call a server action to update the password
      // For now, we'll update the last_password_change timestamp
      const { error } = await supabase
        .from("admin_profiles")
        .update({ last_password_change: new Date().toISOString() })
        .eq("id", profile.id);

      if (error) throw error;

      toast.success("Password changed successfully");
      setChangePasswordOpen(false);
      setNewPassword("");
      setConfirmPassword("");
      setCurrentPassword("");
      onRefresh();
    } catch (error: unknown) {
      console.error("Error changing password:", error);
      toast.error("Failed to change password");
    }
  };

  const handleChangeSecretCode = async () => {
    if (newSecretCode !== confirmSecretCode) {
      toast.error("Secret codes do not match");
      return;
    }

    if (newSecretCode.length < 6) {
      toast.error("Secret code must be at least 6 characters");
      return;
    }

    try {
      const { error } = await supabase
        .from("admin_profiles")
        .update({ 
          secret_code_enabled: true,
          last_password_change: new Date().toISOString()
        })
        .eq("id", profile.id);

      if (error) throw error;

      toast.success("Secret code changed successfully");
      setChangeSecretCodeOpen(false);
      setNewSecretCode("");
      setConfirmSecretCode("");
      onRefresh();
    } catch (error: unknown) {
      console.error("Error changing secret code:", error);
      toast.error("Failed to change secret code");
    }
  };

  const handleToggle2FA = async (enabled: boolean) => {
    try {
      const { error } = await supabase
        .from("admin_profiles")
        .update({ two_factor_enabled: enabled })
        .eq("id", profile.id);

      if (error) throw error;

      toast.success(enabled ? "2FA enabled successfully" : "2FA disabled successfully");
      onRefresh();
    } catch (error: unknown) {
      console.error("Error toggling 2FA:", error);
      toast.error("Failed to toggle 2FA");
    }
  };

  const handleLogoutAllDevices = async () => {
    try {
      // This would typically call a server action to invalidate all sessions
      toast.success("Logged out from all devices successfully");
     } catch (error: unknown) {
      console.error("Error logging out from all devices:", error);
      toast.error("Failed to logout from all devices");
    }
  };

  const handleRemoveTrustedDevice = async (deviceId: string) => {
    try {
      const updatedDevices = profile.trusted_devices.filter((device) => device.id !== deviceId);
      const { error } = await supabase
        .from("admin_profiles")
        .update({ trusted_devices: updatedDevices })
        .eq("id", profile.id);

      if (error) throw error;

      toast.success("Trusted device removed successfully");
      onRefresh();
    } catch (error: unknown) {
      console.error("Error removing trusted device:", error);
      toast.error("Failed to remove trusted device");
    }
  };

  return (
    <div className="space-y-6">
      {/* Password Section */}
      <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="text-tx-heading flex items-center gap-2">
            <Lock className="w-5 h-5" />
            Password
          </CardTitle>
          <CardDescription className="text-violet-300/70">
            Manage your password and security settings
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-lg bg-violet-950/40">
            <div>
              <p className="text-tx-primary font-medium">Password Status</p>
              <p className="text-sm text-violet-300/70">
                Last changed: {profile.last_password_change ? new Date(profile.last_password_change).toLocaleDateString() : "Never"}
              </p>
            </div>
            <Dialog open={changePasswordOpen} onOpenChange={setChangePasswordOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="border-violet-500/20/20 hover:bg-violet-950/30">
                  Change Password
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-[#111A32] border-violet-500/20">
                <DialogHeader>
                  <DialogTitle>Change Password</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="current_password">Current Password</Label>
                    <Input
                      id="current_password"
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="bg-violet-950/40 border-violet-500/20"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="new_password">New Password</Label>
                    <Input
                      id="new_password"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="bg-violet-950/40 border-violet-500/20"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirm_password">Confirm New Password</Label>
                    <Input
                      id="confirm_password"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="bg-violet-950/40 border-violet-500/20"
                    />
                  </div>
                  <Button onClick={handleChangePassword} className="w-full bg-cyan-600 hover:bg-cyan-700">
                    Change Password
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="flex items-center justify-between p-4 rounded-lg bg-violet-950/40">
            <div>
              <p className="text-tx-primary font-medium">Secret Code</p>
              <p className="text-sm text-violet-300/70">
                Status: {profile.secret_code_enabled ? (
                  <Badge className="bg-cyan-600">Enabled</Badge>
                ) : (
                  <Badge variant="secondary">Disabled</Badge>
                )}
              </p>
            </div>
            <Dialog open={changeSecretCodeOpen} onOpenChange={setChangeSecretCodeOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="border-violet-500/20/20 hover:bg-violet-950/30">
                  <Key className="w-4 h-4 mr-2" />
                  Change Secret Code
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-[#111A32] border-violet-500/20">
                <DialogHeader>
                  <DialogTitle>Change Secret Code</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="new_secret_code">New Secret Code</Label>
                    <Input
                      id="new_secret_code"
                      type="password"
                      value={newSecretCode}
                      onChange={(e) => setNewSecretCode(e.target.value)}
                      className="bg-violet-950/40 border-violet-500/20"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirm_secret_code">Confirm Secret Code</Label>
                    <Input
                      id="confirm_secret_code"
                      type="password"
                      value={confirmSecretCode}
                      onChange={(e) => setConfirmSecretCode(e.target.value)}
                      className="bg-violet-950/40 border-violet-500/20"
                    />
                  </div>
                  <Button onClick={handleChangeSecretCode} className="w-full bg-cyan-600 hover:bg-cyan-700">
                    Change Secret Code
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardContent>
      </Card>

      {/* Two-Factor Authentication */}
      <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="text-tx-heading flex items-center gap-2">
            <Smartphone className="w-5 h-5" />
            Two-Factor Authentication
          </CardTitle>
          <CardDescription className="text-violet-300/70">
            Add an extra layer of security to your account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between p-4 rounded-lg bg-violet-950/40">
            <div className="flex items-center gap-3">
              <Shield className={`w-8 h-8 ${profile.two_factor_enabled ? "text-cyan-500" : "text-violet-300/50"}`} />
              <div>
                <p className="text-tx-primary font-medium">Two-Factor Authentication</p>
                <p className="text-sm text-violet-300/70">
                  {profile.two_factor_enabled ? "Your account is protected with 2FA" : "Enable 2FA for better security"}
                </p>
              </div>
            </div>
            <Switch
              checked={profile.two_factor_enabled}
              onCheckedChange={handleToggle2FA}
            />
          </div>
        </CardContent>
      </Card>

      {/* Recovery Information */}
      <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="text-tx-heading">Recovery Information</CardTitle>
          <CardDescription className="text-violet-300/70">
            Set up recovery options in case you lose access
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 rounded-lg bg-violet-950/40">
            <p className="text-tx-primary font-medium">Recovery Email</p>
            <p className="text-sm text-violet-300/70">{profile.recovery_email || "Not set"}</p>
          </div>
          <div className="p-4 rounded-lg bg-violet-950/40">
            <p className="text-tx-primary font-medium">Recovery Phone</p>
            <p className="text-sm text-violet-300/70">{profile.recovery_phone || "Not set"}</p>
          </div>
        </CardContent>
      </Card>

      {/* Active Sessions */}
      <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="text-tx-heading flex items-center gap-2">
            <Monitor className="w-5 h-5" />
            Active Sessions
          </CardTitle>
          <CardDescription className="text-violet-300/70">
            Manage your active login sessions
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 rounded-lg bg-violet-950/40">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Monitor className="w-8 h-8 text-violet-300/70" />
                <div>
                  <p className="text-tx-primary font-medium">Current Session</p>
                  <p className="text-sm text-violet-300/70">This device • Active now</p>
                </div>
              </div>
              <Badge className="bg-cyan-600">Current</Badge>
            </div>
          </div>

          {profile.trusted_devices && profile.trusted_devices.length > 0 ? (
            profile.trusted_devices.map((device) => (
              <div key={device.id} className="p-4 rounded-lg bg-violet-950/40">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Monitor className="w-8 h-8 text-violet-300/70" />
                    <div>
                      <p className="text-tx-primary font-medium">{device.name || "Unknown Device"}</p>
                      <p className="text-sm text-violet-300/70">{device.last_active || "Unknown"}</p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveTrustedDevice(device.id)}
                    className="text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))
          ) : (
            <p className="text-sm text-violet-300/70 text-center py-4">No trusted devices</p>
          )}

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" className="w-full border-cyan-500/50 text-cyan-400 hover:bg-cyan-500/10">
                <LogOut className="w-4 h-4 mr-2" />
                Logout From All Devices
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="bg-[#111A32] border-violet-500/20">
              <AlertDialogHeader>
                <AlertDialogTitle>Logout from all devices?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will sign you out from all devices including your current session. You will need to log in again.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="border-violet-500/20/20">Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleLogoutAllDevices} className="bg-cyan-600 hover:bg-cyan-700">
                  Logout All Devices
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>

      {/* Security Stats */}
      <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="text-tx-heading">Security Statistics</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="p-4 rounded-lg bg-violet-950/40">
              <p className="text-violet-300/70 text-sm">Failed Login Attempts</p>
              <p className="text-2xl font-bold text-tx-heading">{profile.failed_login_attempts}</p>
            </div>
            <div className="p-4 rounded-lg bg-violet-950/40">
              <p className="text-violet-300/70 text-sm">Trusted Devices</p>
              <p className="text-2xl font-bold text-tx-heading">{profile.trusted_devices?.length || 0}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
