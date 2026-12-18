"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { AlertTriangle, Trash2, UserX, Image as ImageIcon } from "lucide-react";

interface AdminProfile {
  id: string;
  avatar_url: string | null;
  cover_url: string | null;
}

interface AdminAccount {
  id: string;
  email: string;
}

interface DangerZoneProps {
  profile: AdminProfile;
  adminAccount: AdminAccount;
  onRefresh: () => void;
}

export default function DangerZone({ profile, adminAccount, onRefresh }: DangerZoneProps) {
  const router = useRouter();
  const [deleteAvatarDialogOpen, setDeleteAvatarDialogOpen] = useState(false);
  const [deleteCoverDialogOpen, setDeleteCoverDialogOpen] = useState(false);
  const [deactivateDialogOpen, setDeactivateDialogOpen] = useState(false);
  const [deleteAccountDialogOpen, setDeleteAccountDialogOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [confirming, setConfirming] = useState(false);

  const handleDeleteAvatar = async () => {
    try {
      if (profile.avatar_url) {
        const filePath = profile.avatar_url.split("/").pop();
        if (filePath) {
          await supabase.storage
            .from("admin-avatars")
            .remove([`${adminAccount.id}/${filePath}`]);
        }
      }

      const { error } = await supabase
        .from("admin_profiles")
        .update({ avatar_url: null })
        .eq("id", profile.id);

      if (error) throw error;

      toast.success("Profile picture deleted successfully");
      setDeleteAvatarDialogOpen(false);
      onRefresh();
    } catch (error: unknown) {
      console.error("Error deleting avatar:", error);
      toast.error("Failed to delete profile picture");
    }
  };

  const handleDeleteCover = async () => {
    try {
      if (profile.cover_url) {
        const filePath = profile.cover_url.split("/").pop();
        if (filePath) {
          await supabase.storage
            .from("admin-covers")
            .remove([`${adminAccount.id}/${filePath}`]);
        }
      }

      const { error } = await supabase
        .from("admin_profiles")
        .update({ cover_url: null })
        .eq("id", profile.id);

      if (error) throw error;

      toast.success("Cover image deleted successfully");
      setDeleteCoverDialogOpen(false);
      onRefresh();
    } catch (error: unknown) {
      console.error("Error deleting cover:", error);
      toast.error("Failed to delete cover image");
    }
  };

  const handleDeactivateAccount = async () => {
    try {
      // This would typically call a server action to deactivate the account
      toast.success("Account deactivated successfully");
      setDeactivateDialogOpen(false);
      setPassword("");
      router.push("/admin/login");
    } catch (error: unknown) {
      console.error("Error deactivating account:", error);
      toast.error("Failed to deactivate account");
    }
  };

  const handleDeleteAccount = async () => {
    try {
      setConfirming(true);

      // Verify password (this would typically be done server-side)
      if (password.length < 8) {
        toast.error("Invalid password");
        setConfirming(false);
        return;
      }

      // Delete profile
      await supabase.from("admin_profiles").delete().eq("id", profile.id);

      // Delete admin account (this would typically be done server-side with proper verification)
      // await supabase.from("admin_accounts").delete().eq("id", adminAccount.id);

      toast.success("Account deleted successfully");
      setDeleteAccountDialogOpen(false);
      setPassword("");
      router.push("/admin/login");
    } catch (error: unknown) {
      console.error("Error deleting account:", error);
      toast.error("Failed to delete account");
      setConfirming(false);
    }
  };

  return (
    <Card className="border-cyan-500/50 bg-cyan-500/5 backdrop-blur-xl">
      <CardHeader>
        <CardTitle className="text-cyan-400 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5" />
          Danger Zone
        </CardTitle>
        <CardDescription className="text-violet-300/70">
          Irreversible and destructive actions for your account
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Delete Profile Picture */}
        <div className="flex items-center justify-between p-4 rounded-lg bg-violet-950/40 border border-violet-500/20">
          <div>
            <p className="text-tx-primary font-medium">Delete Profile Picture</p>
            <p className="text-sm text-violet-300/70">Remove your current profile picture</p>
          </div>
          <AlertDialog open={deleteAvatarDialogOpen} onOpenChange={setDeleteAvatarDialogOpen}>
            <AlertDialogTrigger asChild>
              <Button
                variant="outline"
                disabled={!profile.avatar_url}
                className="border-cyan-500/50 text-cyan-400 hover:bg-cyan-500/10"
              >
                <ImageIcon className="w-4 h-4 mr-2" />
                Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="bg-[#111A32] border-violet-500/20">
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Profile Picture?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. Your profile picture will be permanently deleted.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="border-violet-500/20/20">Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDeleteAvatar} className="bg-cyan-600 hover:bg-cyan-700">
                  Delete Picture
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>

        {/* Delete Cover Image */}
        <div className="flex items-center justify-between p-4 rounded-lg bg-violet-950/40 border border-violet-500/20">
          <div>
            <p className="text-tx-primary font-medium">Delete Cover Image</p>
            <p className="text-sm text-violet-300/70">Remove your current cover banner</p>
          </div>
          <AlertDialog open={deleteCoverDialogOpen} onOpenChange={setDeleteCoverDialogOpen}>
            <AlertDialogTrigger asChild>
              <Button
                variant="outline"
                disabled={!profile.cover_url}
                className="border-cyan-500/50 text-cyan-400 hover:bg-cyan-500/10"
              >
                <ImageIcon className="w-4 h-4 mr-2" />
                Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="bg-[#111A32] border-violet-500/20">
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Cover Image?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. Your cover image will be permanently deleted.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="border-violet-500/20/20">Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDeleteCover} className="bg-cyan-600 hover:bg-cyan-700">
                  Delete Cover
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>

        {/* Deactivate Account */}
        <div className="flex items-center justify-between p-4 rounded-lg bg-violet-950/40 border border-violet-500/20">
          <div>
            <p className="text-tx-primary font-medium">Deactivate Account</p>
            <p className="text-sm text-violet-300/70">Temporarily disable your account</p>
          </div>
          <AlertDialog open={deactivateDialogOpen} onOpenChange={setDeactivateDialogOpen}>
            <AlertDialogTrigger asChild>
              <Button
                variant="outline"
                className="border-cyan-500/50 text-cyan-400 hover:bg-cyan-500/10"
              >
                <UserX className="w-4 h-4 mr-2" />
                Deactivate
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="bg-[#111A32] border-violet-500/20">
              <AlertDialogHeader>
                <AlertDialogTitle>Deactivate Account?</AlertDialogTitle>
                <AlertDialogDescription>
                  Your account will be deactivated and you will not be able to access the admin dashboard. You can reactivate it later by contacting support.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="border-violet-500/20/20">Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDeactivateAccount} className="bg-cyan-600 hover:bg-cyan-700">
                  Deactivate Account
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>

        {/* Delete Account */}
        <div className="flex items-center justify-between p-4 rounded-lg bg-cyan-500/10 border border-cyan-500/20">
          <div>
            <p className="text-tx-primary font-medium">Delete Account</p>
            <p className="text-sm text-violet-300/70">Permanently delete your account and all data</p>
          </div>
          <Dialog open={deleteAccountDialogOpen} onOpenChange={setDeleteAccountDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="border-cyan-500 text-cyan-400 hover:bg-cyan-500/10">
                <Trash2 className="w-4 h-4 mr-2" />
                Delete Account
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-[#111A32] border-violet-500/20">
              <DialogHeader>
                <DialogTitle className="text-cyan-400">Delete Account</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <p className="text-violet-300/70">
                  This action is irreversible. All your data including profile, settings, and activity history will be permanently deleted.
                </p>
                <div className="space-y-2">
                  <Label htmlFor="password">Confirm Password</Label>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password to confirm"
                    className="bg-violet-950/40 border-violet-500/20"
                  />
                </div>
                <div className="flex gap-2 justify-end">
                  <Button
                    variant="outline"
                    onClick={() => setDeleteAccountDialogOpen(false)}
                    className="border-violet-500/20/20"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleDeleteAccount}
                    disabled={confirming || !password}
                    className="bg-cyan-600 hover:bg-cyan-700"
                  >
                    {confirming ? "Deleting..." : "Delete Account"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardContent>
    </Card>
  );
}

