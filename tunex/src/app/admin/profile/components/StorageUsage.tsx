"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { HardDrive, Image as ImageIcon, FileText, Database } from "lucide-react";

interface StorageUsageProps {
  adminId: string;
}

interface StorageData {
  profile_storage_used: number;
  images: number;
  documents: number;
  total_storage: number;
  used_percentage: number;
  remaining_percentage: number;
}

export default function StorageUsage({ adminId }: StorageUsageProps) {
  const [loading, setLoading] = useState(true);
  const [storageData, setStorageData] = useState<StorageData>({
    profile_storage_used: 0,
    images: 0,
    documents: 0,
    total_storage: 5 * 1024 * 1024 * 1024, // 5GB default
    used_percentage: 0,
    remaining_percentage: 100,
  });

  const loadStorageData = useCallback(async () => {
    try {
      setLoading(true);

      // Get performance stats for storage used
      const { data: perfData } = await supabase
        .from("admin_performance_stats")
        .select("storage_used")
        .eq("admin_id", adminId)
        .maybeSingle();

      const storageUsed = perfData?.storage_used || 0;
      const totalStorage = 5 * 1024 * 1024 * 1024; // 5GB
      const usedPercentage = (storageUsed / totalStorage) * 100;
      const remainingPercentage = 100 - usedPercentage;

      // Calculate images and documents (estimate based on typical sizes)
      const images = Math.floor(storageUsed * 0.7); // 70% images
      const documents = Math.floor(storageUsed * 0.3); // 30% documents

      setStorageData({
        profile_storage_used: storageUsed,
        images,
        documents,
        total_storage: totalStorage,
        used_percentage: usedPercentage,
        remaining_percentage: remainingPercentage,
      });
    } catch (error) {
      console.error("Error loading storage data:", error);
    } finally {
      setLoading(false);
    }
  }, [adminId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadStorageData();
  }, [adminId, loadStorageData]);

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + " " + sizes[i];
  };

  if (loading) {
    return (
      <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="text-tx-heading flex items-center gap-2">
            <HardDrive className="w-5 h-5" />
            Storage Usage
          </CardTitle>
          <CardDescription className="text-violet-300/70">
            Monitor your storage consumption
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
      <CardHeader>
        <CardTitle className="text-tx-heading flex items-center gap-2">
          <HardDrive className="w-5 h-5" />
          Storage Usage
        </CardTitle>
        <CardDescription className="text-violet-300/70">
          Monitor your storage consumption across different file types
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Overall Progress */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-violet-300/70">Total Storage Used</span>
            <span className="text-sm text-tx-primary font-medium">
              {formatBytes(storageData.profile_storage_used)} / {formatBytes(storageData.total_storage)}
            </span>
          </div>
          <Progress value={storageData.used_percentage} className="h-3 bg-violet-950/30" />
          <div className="flex items-center justify-between mt-2 text-xs text-violet-300/70">
            <span>{storageData.used_percentage.toFixed(1)}% used</span>
            <span>{storageData.remaining_percentage.toFixed(1)}% remaining</span>
          </div>
        </div>

        {/* Storage Breakdown */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="p-4 rounded-lg bg-violet-950/40 border border-violet-500/20">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-purple-500/10">
                <ImageIcon className="w-5 h-5 text-purple-400" />
              </div>
              <div>
                <p className="text-sm text-violet-300/70">Images</p>
                <p className="text-lg font-bold text-tx-heading">{formatBytes(storageData.images)}</p>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-violet-950/40 border border-violet-500/20">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-blue-500/10">
                <FileText className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <p className="text-sm text-violet-300/70">Documents</p>
                <p className="text-lg font-bold text-tx-heading">{formatBytes(storageData.documents)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Profile Storage */}
        <div className="p-4 rounded-lg bg-violet-950/40 border border-violet-500/20">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-full bg-cyan-500/10">
              <Database className="w-5 h-5 text-cyan-400" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-violet-300/70">Profile Storage</p>
              <p className="text-lg font-bold text-tx-heading">{formatBytes(storageData.profile_storage_used)}</p>
            </div>
          </div>
        </div>

        {/* Storage Warning */}
        {storageData.used_percentage > 80 && (
          <div className="p-4 rounded-lg bg-cyan-500/10 border border-cyan-500/20">
            <p className="text-sm text-cyan-400">
              ⚠️ You are using {storageData.used_percentage.toFixed(1)}% of your storage. Consider cleaning up old files.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
