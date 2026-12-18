"use client";

import { useCallback, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, FileSpreadsheet, FileText, File } from "lucide-react";

type ExportType = "profile" | "login_history" | "activity_history" | "settings";
type ExportFormat = "csv" | "excel" | "pdf";
type ExportData = Record<string, unknown>;

interface DataExportProps {
  adminId: string;
  adminAccount: ExportData;
  profile: ExportData;
}

export default function DataExport({ adminId, adminAccount, profile }: DataExportProps) {
  const [exporting, setExporting] = useState<{ [key: string]: boolean }>({});

  const downloadCSV = useCallback((data: ExportData[], filename: string) => {
    if (data.length === 0) return;

    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(","),
        ...data.map((row) =>
           headers
             .map((header) => {
               const value = row[header] as unknown;
               const stringValue = typeof value === "object" ? JSON.stringify(value) : String(value || "");
            return stringValue.includes(",") ? `"${stringValue}"` : stringValue;
          })
          .join(","),
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${filename}.csv`;
    link.click();
  }, []);

  const downloadExcel = useCallback((data: ExportData[], filename: string) => {
    downloadCSV(data, filename);
    toast.info("Excel export uses CSV format. Install xlsx library for native Excel support.");
  }, [downloadCSV]);

  const downloadPDF = useCallback((data: ExportData[], filename: string) => {
    const textContent = JSON.stringify(data, null, 2);
    const blob = new Blob([textContent], { type: "text/plain;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${filename}.txt`;
    link.click();
    toast.info("PDF export uses text format. Install jsPDF library for native PDF support.");
  }, []);

  const exportData = useCallback(async (type: ExportType, format: ExportFormat) => {
    try {
      setExporting((prev) => ({ ...prev, [`${type}_${format}`]: true }));

      let data: ExportData[] = [];
      let filename = "";

      switch (type) {
        case "profile":
          data = [{ ...adminAccount, ...profile }];
          filename = `profile_export_${Date.now()}`;
          break;
        case "login_history": {
          const { data: loginData } = await supabase
            .from("login_activity")
            .select("*")
            .eq("role", "admin")
            .order("login_at", { ascending: false })
            .limit(100);
          data = (loginData || []) as ExportData[];
          filename = `login_history_${Date.now()}`;
          break;
        }
        case "activity_history": {
          const { data: activityData } = await supabase
            .from("admin_activity_log")
            .select("*")
            .eq("admin_id", adminId)
            .order("created_at", { ascending: false })
            .limit(100);
          data = (activityData || []) as ExportData[];
          filename = `activity_history_${Date.now()}`;
          break;
        }
        case "settings":
          data = [{ preferences: profile.preferences, notification_settings: profile.notification_settings }];
          filename = `settings_export_${Date.now()}`;
          break;
      }

      if (format === "csv") {
        downloadCSV(data, filename);
      } else if (format === "excel") {
        downloadExcel(data, filename);
      } else if (format === "pdf") {
        downloadPDF(data, filename);
      }

      toast.success(`Data exported successfully as ${format.toUpperCase()}`);
    } catch (error: unknown) {
      console.error("Error exporting data:", error);
      toast.error("Failed to export data");
    } finally {
      setExporting((prev) => ({ ...prev, [`${type}_${format}`]: false }));
    }
  }, [adminAccount, adminId, profile, downloadCSV, downloadExcel, downloadPDF]);

  const exportTypes = [
    {
      id: "profile",
      title: "Profile Data",
      description: "Export your complete profile information",
      icon: FileText,
    },
    {
      id: "login_history",
      title: "Login History",
      description: "Export your login activity history",
      icon: FileText,
    },
    {
      id: "activity_history",
      title: "Activity History",
      description: "Export your activity timeline",
      icon: FileText,
    },
    {
      id: "settings",
      title: "Settings",
      description: "Export your preferences and notification settings",
      icon: File,
    },
  ];

  const formats = [
    { id: "csv", name: "CSV", icon: FileSpreadsheet },
    { id: "excel", name: "Excel", icon: FileSpreadsheet },
    { id: "pdf", name: "PDF", icon: File },
  ];

  return (
    <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
      <CardHeader>
        <CardTitle className="text-tx-heading flex items-center gap-2">
          <Download className="w-5 h-5" />
          Data Export
        </CardTitle>
        <CardDescription className="text-violet-300/70">
          Export your data in various formats
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {exportTypes.map((exportType) => {
            const Icon = exportType.icon;
            return (
              <div key={exportType.id} className="p-4 rounded-lg bg-violet-950/40 border border-violet-500/20">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-full bg-blue-500/10">
                      <Icon className="w-5 h-5 text-blue-400" />
                    </div>
                    <div>
                      <p className="text-tx-heading font-medium">{exportType.title}</p>
                      <p className="text-sm text-violet-300/70">{exportType.description}</p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    {formats.map((format) => {
                      const FormatIcon = format.icon;
                      const isLoading = exporting[`${exportType.id}_${format.id}`];
                      return (
                        <Button
                          key={format.id}
                          variant="outline"
                          size="sm"
                          onClick={() => exportData(exportType.id as ExportType, format.id as ExportFormat)}
                          disabled={isLoading}
                          className="border-violet-500/20/20 hover:bg-violet-950/30"
                        >
                          <FormatIcon className="w-4 h-4 mr-2" />
                          {isLoading ? "Exporting..." : format.name}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
