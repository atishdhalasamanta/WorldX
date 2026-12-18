"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase/client";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Upload, Trash2, Image as ImageIcon } from "lucide-react";
import { MediaImage } from "@/components/media/MediaImage";

interface AdminProfile {
  id: string;
  cover_url: string | null;
}

interface AdminAccount {
  id: string;
  supabase_user_id: string | null;
}

interface CoverImageUploadProps {
  profile: AdminProfile;
  adminAccount: AdminAccount;
  onRefresh: () => void;
}

export default function CoverImageUpload({ profile, adminAccount, onRefresh }: CoverImageUploadProps) {
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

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
      if (file.size > 10 * 1024 * 1024) {
        toast.error("File size must be less than 10MB");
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

      const fileExt = selectedFile.name.split(".").pop();
      const timestamp = Date.now();
      const fileName = `cover-${timestamp}.${fileExt}`;
      const filePath = `${adminAccount.supabase_user_id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("admin-covers")
        .upload(filePath, selectedFile, { upsert: false });

      if (uploadError) {
        console.error("Storage upload error:", uploadError);
        throw uploadError;
      }

      const { data: { publicUrl } } = supabase.storage
        .from("admin-covers")
        .getPublicUrl(filePath);

      const { error: updateError } = await supabase
        .from("admin_profiles")
        .update({ cover_url: publicUrl })
        .eq("id", profile.id);

      if (updateError) {
        console.error("Database update failed:", updateError);
        throw new Error("Image uploaded but profile update failed");
      }

      toast.success("Cover image updated successfully");
      setUploadDialogOpen(false);
      setSelectedFile(null);
      setPreviewUrl(null);
      onRefresh();
    } catch (error: unknown) {
      console.error("Error uploading cover image:", error);
      const err = error as { message?: string };
      toast.error(err.message || "Failed to upload cover image");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!adminAccount.supabase_user_id) {
      toast.error("Admin user ID not found");
      return;
    }

    try {
      if (profile.cover_url) {
        const filePath = profile.cover_url.split("/").pop();
        if (filePath) {
          await supabase.storage
            .from("admin-covers")
            .remove([`${adminAccount.supabase_user_id}/${filePath}`]);
        }
      }

      const { error } = await supabase
        .from("admin_profiles")
        .update({ cover_url: null })
        .eq("id", profile.id);

      if (error) throw error;

      toast.success("Cover image deleted successfully");
      onRefresh();
    } catch (error: unknown) {
      console.error("Error deleting cover image:", error);
      toast.error("Failed to delete cover image");
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
  };

  return (
    <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
      <CardHeader>
        <CardTitle className="text-tx-heading flex items-center gap-2">
          <ImageIcon className="w-5 h-5" />
          Cover Image
        </CardTitle>
        <CardDescription className="text-violet-300/70">
          Upload a custom cover banner for your profile
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="relative h-40 w-full rounded-lg overflow-hidden bg-gradient-to-br from-cyan-600/20 via-violet-600/10 to-indigo-600/20 border border-violet-500/20 shadow-lg shadow-violet-500/10">
            {profile.cover_url ? (
              <MediaImage src={profile.cover_url} alt="Cover" aspectRatio="video" fallbackType="banner" className="border-0" priority={true} />
            ) : (
              <div className="flex items-center justify-center h-full">
                <ImageIcon className="w-12 h-12 text-violet-300/50" />
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="flex-1 border-violet-500/20/20 hover:bg-violet-950/30">
                  <Upload className="w-4 h-4 mr-2" />
                  Upload Cover
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-[#111A32] border-violet-500/20">
                <DialogHeader>
                  <DialogTitle>Upload Cover Image</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  {!previewUrl ? (
                    <div className="border-2 border-dashed border-violet-500/20/20 rounded-lg p-8 text-center">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileSelect}
                        className="hidden"
                        id="cover-upload"
                      />
                      <label
                        htmlFor="cover-upload"
                        className="cursor-pointer flex flex-col items-center"
                      >
                        <Upload className="w-12 h-12 text-violet-300/70 mb-2" />
                        <p className="text-violet-300/70">Click to select an image</p>
                        <p className="text-xs text-violet-300/50 mt-1">Max size: 10MB</p>
                      </label>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="relative h-56 rounded-lg overflow-hidden border border-violet-500/20 shadow-lg shadow-violet-500/10">
                        <MediaImage
                          src={previewUrl}
                          alt="Preview"
                          aspectRatio="video"
                          fallbackType="banner"
                          unoptimized={previewUrl?.startsWith("blob:")}
                          className="border-0"
                        />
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

            {profile.cover_url && (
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
