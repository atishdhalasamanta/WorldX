"use client";

import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { getActivityLogs, type ActivityLog } from "../actions/admin-pages";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  Search,
  Filter,
  FileText,
  Download,
  Calendar,
  Shield,
  Key,
  Database,
  Copy,
  Check,
} from "lucide-react";
import { AdminPageHeader } from "../components/AdminPageHeader";
import { AdminEmptyState } from "../components/AdminEmptyState";
import { toast } from "sonner";

const actionIcons: Record<string, React.ElementType> = {
  login: Key,
  logout: Key,
  created: FileText,
  updated: FileText,
  deleted: FileText,
  approved: Shield,
  rejected: Shield,
  imported: Database,
};

const actionColors: Record<string, string> = {
  login: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20",
  logout: "text-slate-400 bg-slate-800/40 border-slate-700/40",
  created: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
  updated: "text-blue-400 bg-blue-500/10 border-blue-500/20",
  deleted: "text-rose-400 bg-rose-500/10 border-rose-500/20",
  approved: "text-cyan-300 bg-cyan-500/10 border-cyan-500/20",
  rejected: "text-amber-400 bg-amber-500/10 border-amber-500/20",
  imported: "text-violet-400 bg-violet-500/10 border-violet-500/20",
};

export default function AdminActivityLogsPage() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [actionFilter, setActionFilter] = useState("all");
  const [categoryTab, setCategoryTab] = useState<"all" | "security" | "catalogue" | "admin">("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Detail dialog state
  const [selectedLog, setSelectedLog] = useState<ActivityLog | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    getActivityLogs().then((result) => {
      if (result.success) {
        setLogs(result.data || []);
      }
      setLoading(false);
    });
  }, []);

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const q = searchQuery.toLowerCase();
      const detailsStr =
        typeof log.details === "object" ? JSON.stringify(log.details) : String(log.details || "");

      const matchesSearch =
        !q ||
        (log.action && log.action.toLowerCase().includes(q)) ||
        (log.entity && log.entity.toLowerCase().includes(q)) ||
        (log.admin_email && log.admin_email.toLowerCase().includes(q)) ||
        detailsStr.toLowerCase().includes(q);

      const matchesAction = actionFilter === "all" || log.action?.toLowerCase() === actionFilter.toLowerCase();

      // Category tab filtering
      let matchesCategory = true;
      const act = log.action?.toLowerCase() || "";
      const ent = log.entity?.toLowerCase() || "";
      if (categoryTab === "security") {
        matchesCategory = act.includes("login") || act.includes("logout") || ent.includes("auth") || act.includes("session");
      } else if (categoryTab === "catalogue") {
        matchesCategory = ent.includes("song") || ent.includes("artist") || ent.includes("playlist") || ent.includes("album") || ent.includes("movie");
      } else if (categoryTab === "admin") {
        matchesCategory = ent.includes("admin") || act.includes("approve") || act.includes("reject") || ent.includes("role");
      }

      const logDate = log.created_at ? new Date(log.created_at) : null;
      let matchesDateFrom = true;
      if (dateFrom && logDate) {
        matchesDateFrom = logDate >= new Date(dateFrom);
      }

      let matchesDateTo = true;
      if (dateTo && logDate) {
        const to = new Date(dateTo);
        to.setHours(23, 59, 59, 999);
        matchesDateTo = logDate <= to;
      }

      return matchesSearch && matchesAction && matchesCategory && matchesDateFrom && matchesDateTo;
    });
  }, [logs, searchQuery, actionFilter, categoryTab, dateFrom, dateTo]);

  const exportToCSV = () => {
    const headers = ["Action", "Entity", "Admin Email", "Details", "Timestamp"];
    const rows = filteredLogs.map((log) => [
      log.action || "",
      log.entity || "",
      log.admin_email || "",
      typeof log.details === "object" ? JSON.stringify(log.details) : String(log.details || ""),
      log.created_at || "",
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `activity-logs-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Activity logs exported to CSV");
  };

  const uniqueActions = Array.from(new Set(logs.map((log) => log.action).filter(Boolean)));

  const formatDetails = (details: Record<string, unknown> | undefined) => {
    if (!details || typeof details !== "object") return String(details || "");
    return Object.entries(details)
      .map(([key, value]) => `${key}: ${value}`)
      .join(", ");
  };

  const handleCopyDetails = () => {
    if (!selectedLog) return;
    const payload = JSON.stringify(
      {
        id: selectedLog.id,
        action: selectedLog.action,
        entity: selectedLog.entity,
        admin_email: selectedLog.admin_email,
        details: selectedLog.details,
        created_at: selectedLog.created_at,
      },
      null,
      2
    );
    navigator.clipboard.writeText(payload);
    setCopied(true);
    toast.success("Activity details copied as formatted JSON");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Audit & Activity Center"
        description="Immutable administrative audit trail, security events, authentication records, and catalogue mutations."
        breadcrumb={[
          { label: "Admin", href: "/admin/dashboard" },
          { label: "Activity Logs" },
        ]}
        actions={
          <Button
            onClick={exportToCSV}
            variant="outline"
            className="border-violet-500/25 bg-[#111A32] text-slate-200 hover:bg-violet-500/15 hover:text-cyan-300 text-xs font-semibold rounded-xl"
          >
            <Download className="mr-2 size-4 text-cyan-400" />
            Export CSV
          </Button>
        }
      />

      {/* Main Container */}
      <div className="rounded-2xl border border-violet-500/20 bg-[#111A32]/90 backdrop-blur-xl overflow-hidden shadow-2xl">
        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 p-3 border-b border-violet-500/15 bg-[#090b18]/60 overflow-x-auto">
          {(
            [
              { id: "all", label: "All Activity", count: logs.length },
              {
                id: "security",
                label: "Logins & Security",
                count: logs.filter((l) => ["login", "logout"].includes(l.action?.toLowerCase() || "")).length,
              },
              {
                id: "catalogue",
                label: "Catalogue Changes",
                count: logs.filter((l) =>
                  ["song", "artist", "playlist", "album", "movie"].some((k) => l.entity?.toLowerCase().includes(k))
                ).length,
              },
              {
                id: "admin",
                label: "Admin Operations",
                count: logs.filter((l) => l.entity?.toLowerCase().includes("admin") || ["approved", "rejected"].includes(l.action?.toLowerCase() || "")).length,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setCategoryTab(tab.id)}
              className={cn(
                "py-1.5 px-3 rounded-xl text-xs font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 select-none",
                categoryTab === tab.id
                  ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-sm"
                  : "text-violet-300/70 hover:text-white hover:bg-violet-500/10"
              )}
            >
              <span>{tab.label}</span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-black/30">
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Filter Controls Bar */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between p-4 sm:p-5 border-b border-violet-500/15">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-cyan-400/60" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search action, entity, admin..."
                className="pl-9 h-10 bg-[#090b18]/80 border-violet-500/25 text-slate-100 placeholder:text-violet-400/40 text-xs rounded-xl"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Filter className="size-4 text-cyan-400/70 shrink-0" />
              <Select value={actionFilter} onValueChange={setActionFilter}>
                <SelectTrigger className="w-full sm:w-[170px] bg-[#090b18]/80 border-violet-500/25 text-slate-200 h-10 text-xs rounded-xl">
                  <SelectValue placeholder="Filter by action" />
                </SelectTrigger>
                <SelectContent className="bg-[#17152e] border-violet-500/25 text-slate-200">
                  <SelectItem value="all">All Actions</SelectItem>
                  {uniqueActions.map((action) => (
                    <SelectItem key={action} value={action} className="capitalize text-xs">
                      {action}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Calendar className="size-4 text-cyan-400/70 shrink-0" />
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                aria-label="Filter from date"
                className="w-full sm:w-[145px] bg-[#090b18]/80 border-violet-500/25 text-slate-200 text-xs h-10 rounded-xl"
              />
              <span className="text-violet-400/50 text-xs shrink-0">to</span>
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                aria-label="Filter to date"
                className="w-full sm:w-[145px] bg-[#090b18]/80 border-violet-500/25 text-slate-200 text-xs h-10 rounded-xl"
              />
            </div>
          </div>
        </div>

        {/* Data Table */}
        {loading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="h-9 w-9 rounded-lg bg-violet-500/10 animate-pulse" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-40 bg-violet-500/10 rounded animate-pulse" />
                  <div className="h-3 w-64 bg-violet-500/5 rounded animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="hidden md:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-violet-500/15 hover:bg-transparent">
                  <TableHead className="text-cyan-400/80 text-xs font-semibold uppercase tracking-wider">Action</TableHead>
                  <TableHead className="text-cyan-400/80 text-xs font-semibold uppercase tracking-wider">Target Entity</TableHead>
                  <TableHead className="text-cyan-400/80 text-xs font-semibold uppercase tracking-wider">Administrator</TableHead>
                  <TableHead className="text-cyan-400/80 text-xs font-semibold uppercase tracking-wider">Operation Details</TableHead>
                  <TableHead className="text-cyan-400/80 text-xs font-semibold uppercase tracking-wider text-right">Timestamp</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLogs.length > 0 ? (
                  filteredLogs.map((log, index) => {
                    const Icon = actionIcons[log.action?.toLowerCase()] || FileText;
                    const colorClass = actionColors[log.action?.toLowerCase()] || "text-slate-400 bg-slate-800/40 border-slate-700/40";

                    return (
                      <motion.tr
                        key={log.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.015 }}
                        onClick={() => setSelectedLog(log)}
                        className="border-b border-violet-500/10 hover:bg-violet-500/10 transition-colors cursor-pointer group"
                      >
                        <TableCell className="py-3.5">
                          <div className="flex items-center gap-2.5">
                            <div className={cn("grid size-8 place-items-center rounded-lg border", colorClass)}>
                              <Icon className="size-4" />
                            </div>
                            <span className="text-slate-100 text-xs sm:text-sm font-semibold capitalize group-hover:text-cyan-300 transition-colors">
                              {log.action || "unknown"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-slate-300 text-xs capitalize py-3.5 font-mono">
                          {log.entity || "system"}
                        </TableCell>
                        <TableCell className="py-3.5">
                          <div className="flex items-center gap-2">
                            <div className="grid size-6 place-items-center rounded-full bg-gradient-to-br from-violet-600 to-cyan-600 text-[10px] font-bold text-white shadow-sm">
                              {(log.admin_email || "A").charAt(0).toUpperCase()}
                            </div>
                            <span className="text-slate-300 text-xs font-mono truncate max-w-[170px]">
                              {log.admin_email || "system"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-slate-400 text-xs max-w-[280px] truncate py-3.5 font-mono">
                          {formatDetails(log.details)}
                        </TableCell>
                        <TableCell className="text-slate-400 text-xs whitespace-nowrap py-3.5 text-right font-mono">
                          {log.created_at ? new Date(log.created_at).toLocaleString() : "—"}
                        </TableCell>
                      </motion.tr>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={5}>
                      <AdminEmptyState
                        icon={<FileText className="size-6 text-cyan-400" />}
                        title="No activity logs found"
                        description="Activity logs will appear here as administrative actions are performed."
                      />
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Mobile / Tablet Cards */}
        <div className="md:hidden space-y-3 p-4">
          {filteredLogs.length > 0 ? (
            filteredLogs.map((log, index) => {
              const Icon = actionIcons[log.action?.toLowerCase()] || FileText;
              const colorClass = actionColors[log.action?.toLowerCase()] || "text-slate-400 bg-slate-800/40 border-slate-700/40";

              return (
                <motion.div
                  key={log.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.02 }}
                  onClick={() => setSelectedLog(log)}
                  className="rounded-xl border border-violet-500/20 bg-[#090b18]/80 p-4 hover:border-cyan-400/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2">
                      <div className={cn("grid size-8 place-items-center rounded-lg border", colorClass)}>
                        <Icon className="size-4" />
                      </div>
                      <span className="text-slate-100 font-semibold capitalize text-sm">{log.action || "unknown"}</span>
                    </div>
                    <span className="text-violet-400/60 text-xs whitespace-nowrap font-mono">
                      {log.created_at ? new Date(log.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—"}
                    </span>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-violet-300/60">Entity</span>
                      <span className="text-slate-200 font-mono capitalize">{log.entity || "system"}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-violet-300/60">Admin</span>
                      <span className="text-slate-300 font-mono truncate max-w-[140px]">{log.admin_email || "system"}</span>
                    </div>
                    <div className="pt-2 border-t border-violet-500/10">
                      <span className="text-violet-300/60 block mb-1">Details</span>
                      <span className="text-slate-300 font-mono text-[11px] break-words">{formatDetails(log.details)}</span>
                    </div>
                  </div>
                </motion.div>
              );
            })
          ) : (
            <AdminEmptyState
              icon={<FileText className="size-6 text-cyan-400" />}
              title="No activity logs found"
              description="Activity logs will appear here as administrative actions are performed."
            />
          )}
        </div>
      </div>

      {/* Activity Detail Dialog */}
      <Dialog open={Boolean(selectedLog)} onOpenChange={(open) => !open && setSelectedLog(null)}>
        <DialogContent className="border-violet-500/25 bg-[#111A32]/98 backdrop-blur-2xl text-slate-100 max-w-lg p-5">
          <DialogHeader>
            <div className="flex items-center justify-between gap-2 mb-1">
              <Badge variant="neon" className="font-mono text-[10px] uppercase">
                {selectedLog?.entity} RECORD
              </Badge>
              <span className="text-xs font-mono text-cyan-300/60">
                {selectedLog?.created_at ? new Date(selectedLog.created_at).toLocaleString() : "—"}
              </span>
            </div>
            <DialogTitle className="text-lg font-bold text-white capitalize flex items-center gap-2">
              <span>{selectedLog?.action} Operation</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-violet-300/70">
              Full cryptographic event details and immutable payload trace.
            </DialogDescription>
          </DialogHeader>

          {selectedLog && (
            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-3 rounded-xl bg-[#090b18]/70 border border-violet-500/15 space-y-1">
                  <span className="text-[10px] uppercase font-mono text-violet-400/60">Administrator</span>
                  <p className="font-mono font-semibold text-cyan-300 truncate">{selectedLog.admin_email || "System"}</p>
                </div>
                <div className="p-3 rounded-xl bg-[#090b18]/70 border border-violet-500/15 space-y-1">
                  <span className="text-[10px] uppercase font-mono text-violet-400/60">Event ID</span>
                  <p className="font-mono font-semibold text-slate-200 truncate">{selectedLog.id}</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-violet-200">Structured Payload</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleCopyDetails}
                    className="h-6 px-2 text-[10px] text-cyan-400 hover:text-cyan-200 hover:bg-violet-500/15 gap-1"
                  >
                    {copied ? <Check className="size-3 text-emerald-400" /> : <Copy className="size-3" />}
                    <span>{copied ? "Copied!" : "Copy JSON"}</span>
                  </Button>
                </div>
                <div className="rounded-xl border border-violet-500/20 bg-[#090b18] p-3 text-[11px] font-mono text-cyan-200/90 max-h-56 overflow-y-auto whitespace-pre-wrap leading-relaxed">
                  {JSON.stringify(selectedLog.details || {}, null, 2)}
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedLog(null)}
              className="text-xs border-violet-500/25 bg-[#17152e] text-violet-200 hover:bg-violet-500/15"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
