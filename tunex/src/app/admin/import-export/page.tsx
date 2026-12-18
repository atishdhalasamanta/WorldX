"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Download,
  Upload,
  FileSpreadsheet,
  FileJson,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Eye,
  Trash2,
  ArrowRight,
  ShieldAlert,
  Clock,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { PageHeader } from "@/components/ui/page-header";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface ImportHistoryItem {
  id: string;
  filename: string;
  entityType: string;
  total: number;
  created: number;
  updated: number;
  skipped: number;
  timestamp: string;
}

export default function ImportExportCenterPage() {
  const [activeTab, setActiveTab] = useState<"export" | "import">("export");
  const [exporting, setExporting] = useState<string | null>(null);

  // Import State
  const [importEntity, setImportEntity] = useState<"songs" | "artists">("songs");
  const [parsedRows, setParsedRows] = useState<Record<string, string>[]>([]);
  const [fileName, setFileName] = useState("");
  const [overwriteExisting, setOverwriteExisting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [importReport, setImportReport] = useState<{
    processed: number;
    created: number;
    updated: number;
    skipped: number;
    errors: { row: number; error: string }[];
    artistDetection?: {
      artistsCreated: number;
      artistsMatched: number;
      duplicateWarningsCount: number;
      createdArtists: Array<{ id: string; name: string; slug: string | null }>;
      duplicateWarnings: Array<{ row: number; artistId: string; artistName: string }>;
    };
  } | null>(null);

  // Local Import History
  const [importHistory, setImportHistory] = useState<ImportHistoryItem[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const stored = localStorage.getItem("tunex_import_history");
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const saveHistory = (item: ImportHistoryItem) => {
    setImportHistory((prev) => {
      const next = [item, ...prev].slice(0, 20);
      try {
        localStorage.setItem("tunex_import_history", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Export handler
  const handleExport = async (entity: "songs" | "artists" | "playlists" | "activity_logs", format: "csv" | "json") => {
    setExporting(`${entity}-${format}`);
    try {
      const res = await fetch(`/api/${entity === "activity_logs" ? "admin/activity" : entity === "songs" ? "songs" : entity === "artists" ? "artists" : "playlists"}?limit=1000`);
      const data = await res.json();
      const list = Array.isArray(data) ? data : data.data || data.songs || data.artists || [];

      if (!list || list.length === 0) {
        toast.error(`No records found to export for ${entity}`);
        return;
      }

      let content = "";
      let mimeType = "";
      let fileExt = "";

      if (format === "json") {
        content = JSON.stringify(list, null, 2);
        mimeType = "application/json";
        fileExt = "json";
      } else {
        const keys = Object.keys(list[0]);
        const header = keys.join(",");
        const rows = list.map((item: Record<string, unknown>) =>
          keys
            .map((k) => {
              const val = item[k];
              const str = typeof val === "object" ? JSON.stringify(val) : String(val ?? "");
              return `"${str.replace(/"/g, '""')}"`;
            })
            .join(",")
        );
        content = [header, ...rows].join("\n");
        mimeType = "text/csv";
        fileExt = "csv";
      }

      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `tunex-${entity}-${new Date().toISOString().split("T")[0]}.${fileExt}`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Successfully exported ${list.length} ${entity} records to ${fileExt.toUpperCase()}`);
    } catch {
      toast.error(`Failed to export ${entity}`);
    } finally {
      setExporting(null);
    }
  };

  // CSV Parsing
  const handleFileLoaded = (file: File) => {
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (!text) return;

      const lines = text.split(/\r\n|\n/).filter((line) => line.trim().length > 0);
      if (lines.length < 2) {
        toast.error("CSV file must contain a header row and at least one data row");
        return;
      }

      const headers = lines[0].split(",").map((h) => h.replace(/^["']|["']$/g, "").trim());
      const rows: Record<string, string>[] = [];

      for (let i = 1; i < lines.length; i++) {
        // Regex to parse comma separated values handling quotes
        const values = lines[i].match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || lines[i].split(",");
        const row: Record<string, string> = {};
        headers.forEach((header, idx) => {
          const val = values[idx] ? values[idx].replace(/^["']|["']$/g, "").trim() : "";
          row[header] = val;
        });
        rows.push(row);
      }

      setParsedRows(rows);
      toast.success(`Parsed ${rows.length} records from ${file.name}`);
    };
    reader.readAsText(file);
  };

  // Execute Import
  const executeImport = async () => {
    setConfirmDialogOpen(false);
    setIsImporting(true);
    setImportProgress(15);

    try {
      setImportProgress(45);
      const res = await fetch("/api/admin/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entityType: importEntity,
          records: parsedRows,
          overwriteExisting,
        }),
      });

      setImportProgress(85);
      const data = await res.json();

      if (data.success) {
        setImportProgress(100);
        setImportReport(data);
        saveHistory({
          id: Math.random().toString(36).substring(7),
          filename: fileName,
          entityType: importEntity,
          total: parsedRows.length,
          created: data.created,
          updated: data.updated,
          skipped: data.skipped,
          timestamp: new Date().toLocaleTimeString(),
        });
        toast.success(`Import complete! ${data.created} created, ${data.updated} updated, ${data.skipped} skipped.`);
      } else {
        toast.error(data.error || "Import operation failed");
      }
    } catch {
      toast.error("Network error during import");
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Import & Export Center"
        description="Safely migrate catalogue songs, artist bios, playlists, and audit records with CSV validation, pre-import preview, and collision detection."
        breadcrumb={[
          { label: "Admin", href: "/admin/dashboard" },
          { label: "Import & Export" },
        ]}
        badge="CATALOGUE MIGRATION"
        badgeVariant="violet"
      />

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "export" | "import")} className="w-full">
        <TabsList className="bg-[#111A32] border border-violet-500/20 p-1 rounded-xl">
          <TabsTrigger value="export" className="gap-2 text-xs">
            <Download className="size-3.5 text-cyan-400" />
            <span>Export Data</span>
          </TabsTrigger>
          <TabsTrigger value="import" className="gap-2 text-xs">
            <Upload className="size-3.5 text-violet-400" />
            <span>Import CSV</span>
          </TabsTrigger>
        </TabsList>

        {/* ── EXPORT TAB ────────────────────────────────────────── */}
        <TabsContent value="export" className="space-y-6 pt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                id: "songs" as const,
                title: "Songs Catalog",
                desc: "Export all tracks with audio URLs, duration, genre, and artist metadata.",
                count: "Master Library",
              },
              {
                id: "artists" as const,
                title: "Artists & Bios",
                desc: "Export artist roster with slugs, genres, verified status, and artwork.",
                count: "Verified Roster",
              },
              {
                id: "playlists" as const,
                title: "Playlists & Mixes",
                desc: "Export curated and user playlist structures and track links.",
                count: "Curations",
              },
              {
                id: "activity_logs" as const,
                title: "Audit & Activity Logs",
                desc: "Export administrator audit trail, security events, and login history.",
                count: "Audit Trail",
              },
            ].map((item) => (
              <Card key={item.id} className="border-violet-500/20 bg-[#111A32]/85 backdrop-blur-xl">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono text-cyan-400/80 font-bold">{item.count}</span>
                    <FileSpreadsheet className="size-4 text-violet-400" />
                  </div>
                  <CardTitle className="text-base font-bold text-slate-100 mt-1">{item.title}</CardTitle>
                  <CardDescription className="text-xs text-violet-200/60 leading-relaxed">{item.desc}</CardDescription>
                </CardHeader>
                <CardContent className="pt-2 flex items-center gap-2">
                  <Button
                    onClick={() => handleExport(item.id, "csv")}
                    disabled={Boolean(exporting)}
                    size="sm"
                    className="flex-1 text-xs gap-1.5 border border-cyan-500/30 bg-[#090b18] hover:bg-cyan-500/15 text-cyan-300"
                  >
                    {exporting === `${item.id}-csv` ? <Spinner size="sm" /> : <Download className="size-3.5" />}
                    <span>CSV</span>
                  </Button>
                  <Button
                    onClick={() => handleExport(item.id, "json")}
                    disabled={Boolean(exporting)}
                    size="sm"
                    variant="outline"
                    className="flex-1 text-xs gap-1.5 border border-violet-500/30 bg-[#090b18] hover:bg-violet-500/15 text-violet-300"
                  >
                    {exporting === `${item.id}-json` ? <Spinner size="sm" /> : <FileJson className="size-3.5" />}
                    <span>JSON</span>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* ── IMPORT TAB ────────────────────────────────────────── */}
        <TabsContent value="import" className="space-y-6 pt-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left: Upload & Config Card */}
            <Card className="border-violet-500/20 bg-[#111A32]/85 backdrop-blur-xl lg:col-span-1">
              <CardHeader>
                <CardTitle className="text-base font-bold text-slate-100 flex items-center gap-2">
                  <Upload className="size-4 text-violet-400" />
                  <span>Upload CSV File</span>
                </CardTitle>
                <CardDescription className="text-xs text-violet-300/60">
                  Select your target schema and drag your .csv file here.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-5">
                {/* Target Entity Selector */}
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-violet-200">Import Target</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {(["songs", "artists"] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => {
                          setImportEntity(type);
                          setParsedRows([]);
                          setImportReport(null);
                        }}
                        className={cn(
                          "py-2 px-3 rounded-xl border text-xs font-semibold uppercase tracking-wider transition-all select-none",
                          importEntity === type
                            ? "bg-violet-600/30 border-cyan-400/50 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.2)]"
                            : "bg-[#090b18]/60 border-violet-500/20 text-violet-300/70 hover:text-white"
                        )}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dropzone */}
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-violet-200">CSV Document</Label>
                  <div className="p-4 rounded-xl border border-dashed border-violet-500/30 bg-[#090b18]/70 text-center space-y-3">
                    <FileSpreadsheet className="size-8 text-cyan-400/60 mx-auto" />
                    <div>
                      <p className="text-xs font-semibold text-slate-200">
                        {fileName || "Select or drop CSV file"}
                      </p>
                      <p className="text-[10px] text-violet-300/50 mt-0.5">
                        Required fields for {importEntity}: {importEntity === "songs" ? "title, artist" : "name"}
                      </p>
                    </div>
                    <label className="inline-block cursor-pointer">
                      <input
                        type="file"
                        accept=".csv"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleFileLoaded(file);
                        }}
                      />
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-violet-500/30 bg-[#17152e] text-xs font-semibold text-cyan-300 hover:bg-violet-500/20 transition-colors">
                        Browse Files
                      </span>
                    </label>
                  </div>
                </div>

                {/* Overwrite Protection Toggle */}
                <div className="p-3.5 rounded-xl border border-amber-500/25 bg-amber-500/5 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="size-4 text-amber-400" />
                      <Label htmlFor="overwrite-toggle" className="text-xs font-bold text-amber-200 cursor-pointer">
                        Overwrite Duplicates
                      </Label>
                    </div>
                    <Switch
                      id="overwrite-toggle"
                      checked={overwriteExisting}
                      onCheckedChange={setOverwriteExisting}
                    />
                  </div>
                  <p className="text-[11px] text-amber-300/70 leading-relaxed">
                    Default is <strong className="text-amber-200">OFF</strong>. When disabled, existing records are safely skipped without modification.
                  </p>
                </div>

                {/* Actions */}
                {parsedRows.length > 0 && (
                  <Button
                    onClick={() => setConfirmDialogOpen(true)}
                    disabled={isImporting}
                    className="w-full gap-2 border border-violet-500/30 bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-600 text-white font-bold text-xs rounded-xl shadow-[0_0_15px_rgba(139,92,246,0.3)] hover:brightness-110"
                  >
                    {isImporting ? <Spinner size="sm" /> : <ArrowRight className="size-3.5" />}
                    <span>Start Import ({parsedRows.length} Rows)</span>
                  </Button>
                )}

                {isImporting && (
                  <div className="space-y-1.5 pt-2">
                    <div className="flex justify-between text-[11px] text-cyan-300 font-mono">
                      <span>Importing records...</span>
                      <span>{importProgress}%</span>
                    </div>
                    <Progress value={importProgress} className="h-1.5 bg-[#090b18]" />
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Right: Preview Table & Report */}
            <div className="lg:col-span-2 space-y-6">
              {parsedRows.length > 0 ? (
                <Card className="border-violet-500/20 bg-[#111A32]/85 backdrop-blur-xl">
                  <CardHeader className="pb-3 flex flex-row items-center justify-between">
                    <div>
                      <CardTitle className="text-sm font-bold text-slate-100 flex items-center gap-2">
                        <Eye className="size-4 text-cyan-400" />
                        <span>Pre-Import Preview</span>
                        <Badge variant="neon" className="font-mono text-[10px] ml-1">
                          {parsedRows.length} RECORDS
                        </Badge>
                      </CardTitle>
                      <CardDescription className="text-xs text-violet-300/60">
                        Displaying first 10 rows parsed from {fileName}
                      </CardDescription>
                    </div>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setParsedRows([]);
                        setFileName("");
                      }}
                      className="text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 h-7 px-2"
                    >
                      <Trash2 className="size-3 mr-1" />
                      Clear
                    </Button>
                  </CardHeader>
                  <CardContent className="p-0 overflow-x-auto">
                    <Table>
                      <TableHeader className="bg-[#090b18]/60">
                        <TableRow className="border-violet-500/15">
                          <TableHead className="text-[11px] text-violet-300/70 font-mono">#</TableHead>
                          {Object.keys(parsedRows[0] || {})
                            .slice(0, 5)
                            .map((col) => (
                              <TableHead key={col} className="text-[11px] text-cyan-300 font-mono uppercase">
                                {col}
                              </TableHead>
                            ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {parsedRows.slice(0, 10).map((row, idx) => (
                          <TableRow key={idx} className="border-violet-500/10 hover:bg-violet-500/5">
                            <TableCell className="text-[11px] text-violet-400/60 font-mono py-2.5">
                              {idx + 1}
                            </TableCell>
                            {Object.values(row)
                              .slice(0, 5)
                              .map((val, cellIdx) => (
                                <TableCell key={cellIdx} className="text-xs text-slate-200 truncate max-w-[160px] py-2.5 font-mono">
                                  {val || "—"}
                                </TableCell>
                              ))}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              ) : (
                <div className="py-16 rounded-2xl border border-dashed border-violet-500/20 bg-[#111A32]/40 text-center space-y-3 p-6">
                  <FileSpreadsheet className="size-10 text-violet-400/40 mx-auto" />
                  <p className="text-sm font-semibold text-slate-300">No active import session</p>
                  <p className="text-xs text-violet-300/60 max-w-sm mx-auto">
                    Choose a CSV file on the left to preview columns and perform safety checks before inserting into the live database.
                  </p>
                </div>
              )}

              {/* Import Report Card */}
              {importReport && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <Card className="border-emerald-500/30 bg-[#111A32]/95 backdrop-blur-xl">
                    <CardHeader className="pb-3 flex flex-row items-center justify-between">
                      <CardTitle className="text-sm font-bold text-emerald-400 flex items-center gap-2">
                        <CheckCircle2 className="size-4" />
                        <span>Import Results Summary</span>
                      </CardTitle>
                      <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 font-mono text-[10px]">
                        COMPLETED
                      </Badge>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-4 gap-2 text-center">
                        <div className="p-2.5 rounded-xl bg-[#090b18] border border-violet-500/15">
                          <p className="text-[10px] text-violet-300/60 font-mono uppercase">Processed</p>
                          <p className="text-base font-bold text-slate-100">{importReport.processed}</p>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#090b18] border border-emerald-500/25">
                          <p className="text-[10px] text-emerald-300/60 font-mono uppercase">Created</p>
                          <p className="text-base font-bold text-emerald-400">{importReport.created}</p>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#090b18] border border-cyan-500/25">
                          <p className="text-[10px] text-cyan-300/60 font-mono uppercase">Updated</p>
                          <p className="text-base font-bold text-cyan-400">{importReport.updated}</p>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#090b18] border border-amber-500/25">
                          <p className="text-[10px] text-amber-300/60 font-mono uppercase">Skipped</p>
                          <p className="text-base font-bold text-amber-400">{importReport.skipped}</p>
                        </div>
                      </div>

                      {importReport.artistDetection && (
                        <div className="p-3 rounded-xl bg-[#090b18]/80 border border-cyan-500/20 space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-cyan-300">Automatic Artist Detection</span>
                            <span className="font-mono text-[11px] text-slate-300">
                              {importReport.artistDetection.artistsMatched} matched •{" "}
                              <span className="text-emerald-400">{importReport.artistDetection.artistsCreated} created</span>
                              {importReport.artistDetection.duplicateWarningsCount > 0 && (
                                <span className="text-amber-400">
                                  {" "}• {importReport.artistDetection.duplicateWarningsCount} duplicate warnings
                                </span>
                              )}
                            </span>
                          </div>
                          {importReport.artistDetection.createdArtists.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {importReport.artistDetection.createdArtists.slice(0, 12).map((a) => (
                                <Badge key={a.id} variant="outline" className="border-emerald-500/30 text-emerald-300 text-[10px]">
                                  + {a.name}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {importReport.errors.length > 0 && (
                        <div className="space-y-2 pt-2 border-t border-violet-500/15">
                          <p className="text-xs font-bold text-rose-400 flex items-center gap-1.5">
                            <XCircle className="size-3.5" />
                            <span>Row Errors ({importReport.errors.length})</span>
                          </p>
                          <div className="max-h-36 overflow-y-auto space-y-1 pr-2">
                            {importReport.errors.map((err, i) => (
                              <div key={i} className="text-[11px] font-mono p-1.5 rounded-lg bg-rose-500/10 text-rose-300 border border-rose-500/20 flex justify-between">
                                <span>Row {err.row}:</span>
                                <span>{err.error}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              )}

              {/* Import History */}
              {importHistory.length > 0 && (
                <Card className="border-violet-500/20 bg-[#111A32]/85 backdrop-blur-xl">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-bold text-slate-100 flex items-center gap-2">
                      <Clock className="size-4 text-violet-400" />
                      <span>Recent Import History</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {importHistory.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-[#090b18]/60 border border-violet-500/15 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-slate-200">{item.filename}</p>
                          <p className="text-[10px] text-violet-300/60 font-mono capitalize">
                            {item.entityType} • {item.timestamp}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono text-emerald-400">+{item.created} new</span>
                          {item.skipped > 0 && (
                            <span className="text-[11px] font-mono text-amber-400">{item.skipped} skipped</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Confirmation Dialog before importing */}
      <AlertDialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
        <AlertDialogContent className="border-violet-500/25 bg-[#111A32]/95 backdrop-blur-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold text-slate-100 flex items-center gap-2">
              <AlertTriangle className="size-4.5 text-amber-400" />
              <span>Confirm CSV Import</span>
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-violet-200/80 leading-relaxed">
              You are about to import <strong className="text-white">{parsedRows.length} {importEntity}</strong> into the database.
              {overwriteExisting ? (
                <span className="block mt-2 text-rose-300 font-semibold">
                  ⚠️ Overwrite is enabled. Matching records will be updated with new CSV data.
                </span>
              ) : (
                <span className="block mt-2 text-emerald-300">
                  ✓ Safety mode: Any existing records will be skipped to prevent overwriting data.
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-violet-500/20 text-violet-300 text-xs">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={executeImport}
              className="bg-gradient-to-r from-violet-600 to-cyan-600 text-white font-semibold text-xs"
            >
              Confirm &amp; Import
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
