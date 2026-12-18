"use client";

import { useState, useRef, useEffect } from "react";
import { supabase } from "@/lib/supabase/client";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { Camera, RotateCw, ZoomIn, Upload, Trash2 } from "lucide-react";
import { MediaImage } from "@/components/media/MediaImage";

interface AdminProfile {
  id: string;
  avatar_url: string | null;
}

interface AdminAccount {
  id: string;
  full_name: string;
  supabase_user_id: string | null;
}

interface ProfilePictureUploadProps {
  profile: AdminProfile;
  adminAccount: AdminAccount;
  onRefresh: () => void;
}

function getFileExtension(file: File): string {
  const nameExt = file.name.split(".").pop()?.toLowerCase();
  if (nameExt && nameExt.length <= 10) {
    return nameExt;
  }

  const mimeMap: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/png": "png",
    "image/gif": "gif",
    "image/webp": "webp",
    "image/svg+xml": "svg",
    "image/bmp": "bmp",
  };

  return mimeMap[file.type] || "jpg";
}

export default function ProfilePictureUpload({ profile, adminAccount, onRefresh }: ProfilePictureUploadProps) {
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [rotation, setRotation] = useState(0);
  const [zoom, setZoom] = useState(100);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("File size must be less than 5MB");
        return;
      }
      if (!file.type.startsWith("image/")) {
        toast.error("Please select an image file");
        return;
      }
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || !adminAccount.supabase_user_id) {
      toast.error("Admin user ID not found");
      return;
    }

    try {
      setUploading(true);

      const extension = getFileExtension(selectedFile);
      const timestamp = Date.now();
      const filePath = `${adminAccount.supabase_user_id}/profile-picture-${timestamp}.${extension}`;

      console.debug("Profile picture upload:", {
        supabaseUserId: adminAccount.supabase_user_id,
        bucket: "admin-avatars",
        path: filePath,
      });

      const { error: uploadError } = await supabase.storage
        .from("admin-avatars")
        .upload(filePath, selectedFile, { upsert: false });

      if (uploadError) {
        console.error("Profile picture upload failed:", {
          error: uploadError,
          bucket: "admin-avatars",
          path: filePath,
        });
        throw uploadError;
      }

      const { data: { publicUrl } } = supabase.storage
        .from("admin-avatars")
        .getPublicUrl(filePath);

      const { error: updateError } = await supabase
        .from("admin_profiles")
        .update({ avatar_url: publicUrl })
        .eq("id", profile.id);

      if (updateError) {
        console.error("Database update failed:", updateError);
        throw new Error("Image uploaded but profile update failed");
      }

      toast.success("Profile picture updated successfully");
      setUploadDialogOpen(false);
      setSelectedFile(null);
      setPreviewUrl(null);
      setRotation(0);
      setZoom(100);
      onRefresh();
    } catch (error: unknown) {
      console.error("Error uploading profile picture:", error);
      const err = error as { message?: string };
      toast.error(err.message || "Profile picture upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    try {
      const { data: { user: supabaseUser } } = await supabase.auth.getUser();
      if (!supabaseUser) {
        toast.error("Unable to authenticate with Supabase. Please sign in again.");
        return;
      }

      if (profile.avatar_url) {
        const filePath = profile.avatar_url.split("/").pop();
        if (filePath) {
          const { error: removeError } = await supabase.storage
            .from("admin-avatars")
            .remove([`${supabaseUser.id}/${filePath}`]);

          if (removeError) {
            console.error("Profile picture remove failed:", removeError);
            toast.error("Failed to delete previous profile picture.");
            return;
          }
        }
      }

      const { error } = await supabase
        .from("admin_profiles")
        .update({ avatar_url: null })
        .eq("id", profile.id);

      if (error) throw error;

      toast.success("Profile picture deleted successfully");
      onRefresh();
    } catch (error: unknown) {
      console.error("Error deleting profile picture:", error);
      toast.error("Failed to delete profile picture");
    }
  };

  const handleRotate = () => {
    setRotation((prev) => (prev + 90) % 360);
  };

  const handleReset = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setRotation(0);
    setZoom(100);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
      <CardHeader>
        <CardTitle className="text-tx-heading flex items-center gap-2">
          <Camera className="w-5 h-5" />
          Profile Picture
        </CardTitle>
        <CardDescription className="text-violet-300/70">
          Upload, crop, and manage your profile picture
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col items-center space-y-4">
          <div className="relative w-40 h-40 rounded-full border-4 border-violet-500/20 overflow-hidden shadow-lg shadow-violet-500/10">
            {profile.avatar_url ? (
              <MediaImage
                src={profile.avatar_url}
                alt={adminAccount.full_name}
                aspectRatio="square"
                fallbackType="avatar"
                className="border-0"
                priority={true}
              />
            ) : (
              <div className="flex items-center justify-center h-full bg-gradient-to-br from-cyan-600 to-violet-600">
                <span className="text-tx-heading text-5xl font-bold">
                  {adminAccount.full_name.charAt(0).toUpperCase()}
                </span>
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="border-violet-500/20/20 hover:bg-violet-950/30">
                  <Upload className="w-4 h-4 mr-2" />
                  Upload
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-[#111A32] border-violet-500/20">
                <DialogHeader>
                  <DialogTitle>Upload Profile Picture</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  {!previewUrl ? (
                    <div className="border-2 border-dashed border-violet-500/20/20 rounded-lg p-8 text-center">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileSelect}
                        className="hidden"
                        id="avatar-upload"
                      />
                      <label
                        htmlFor="avatar-upload"
                        className="cursor-pointer flex flex-col items-center"
                      >
                        <Upload className="w-12 h-12 text-violet-300/70 mb-2" />
                        <p className="text-violet-300/70">Click to select an image</p>
                        <p className="text-xs text-violet-300/50 mt-1">Max size: 5MB</p>
                      </label>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex items-center justify-center">
                        <div
                          className="relative overflow-hidden rounded-full w-56 h-56 border-2 border-violet-500/20 shadow-lg shadow-violet-500/10"
                          style={{
                            transform: `rotate(${rotation}deg) scale(${zoom / 100})`,
                          }}
                        >
                          <MediaImage
                            src={previewUrl}
                            alt="Preview"
                            aspectRatio="square"
                            fallbackType="avatar"
                            className="border-0"
                            unoptimized={previewUrl?.startsWith('blob:')}
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-4 justify-center">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleRotate}
                          className="border-violet-500/20/20 hover:bg-violet-950/30"
                        >
                          <RotateCw className="w-4 h-4 mr-2" />
                          Rotate
                        </Button>
                        <div className="flex items-center gap-2">
                          <ZoomIn className="w-4 h-4 text-violet-300/70" />
                          <Slider
                            value={[zoom]}
                            onValueChange={(value) => setZoom(value[0])}
                            min={50}
                            max={150}
                            step={5}
                            className="w-24"
                          />
                          <span className="text-sm text-violet-300/70 w-8">{zoom}%</span>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          onClick={handleReset}
                          className="flex-1 border-violet-500/20/20 hover:bg-violet-950/30"
                        >
                          Cancel
                        </Button>
                        <Button
                          onClick={handleUpload}
                          disabled={uploading}
                          className="flex-1 bg-cyan-600 hover:bg-cyan-700"
                        >
                          {uploading ? "Uploading..." : "Upload"}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </DialogContent>
            </Dialog>

            {profile.avatar_url && (
              <Button
                variant="outline"
                onClick={handleDelete}
                className="border-cyan-500/50 text-cyan-400 hover:bg-cyan-500/10"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
