"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase/client";
import { getAuditLogs, getAuditLogStats, getAdmins, getActions, getTables, exportAuditLogs, deleteAuditLogsBeforeDate, type AuditLog } from "../actions/audit-logs";
import { useToast } from "@/components/ui/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AdminPageHeader } from "../components/AdminPageHeader";
import { AdminEmptyState } from "../components/AdminEmptyState";
import {
  Search,
  Download,
  Trash2,
  Shield,
  Clock,
  CheckCircle,
  XCircle,
   Calendar,
} from "lucide-react";

export default function AuditLogsPage() {
  interface AdminInfo {
    id: string;
    name: string | null;
    email: string | null;
  }

  interface AuditLogStats {
    total: number;
    successful: number;
    failed: number;
    today: number;
  }

  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [adminFilter, setAdminFilter] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [tableFilter, setTableFilter] = useState("");
  const [successFilter, setSuccessFilter] = useState<"all" | "true" | "false">("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [stats, setStats] = useState<AuditLogStats>({ total: 0, successful: 0, failed: 0, today: 0 });
  const [admins, setAdmins] = useState<AdminInfo[]>([]);
  const [actions, setActions] = useState<string[]>([]);
  const [tables, setTables] = useState<string[]>([]);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteDate, setDeleteDate] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [logsData, statsData, adminsData, actionsData, tablesData] = await Promise.all([
          getAuditLogs({
            search: searchQuery || undefined,
            admin_id: adminFilter || undefined,
            action: actionFilter || undefined,
            table_name: tableFilter || undefined,
            success: successFilter === "all" ? undefined : successFilter === "true",
            date_from: dateFrom || undefined,
            date_to: dateTo || undefined,
          }),
          getAuditLogStats(),
          getAdmins(),
          getActions(),
          getTables(),
        ]);
        setLogs(logsData);
        setStats(statsData);
        setAdmins(adminsData);
        setActions(actionsData);
        setTables(tablesData);
      } catch (err) {
        console.error("Failed to load audit logs:", err);
        toast({ title: "Error", description: "Failed to load audit logs", variant: "destructive" });
      } finally {
        setLoading(false);
      }
    };
    fetchData();

    // Set up real-time subscription
    const channel = supabase
      .channel('audit-logs-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'admin_logs' }, () => {
        fetchData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [searchQuery, adminFilter, actionFilter, tableFilter, successFilter, dateFrom, dateTo, toast]);

  async function handleExport() {
    try {
      const result = await exportAuditLogs({
        search: searchQuery || undefined,
        admin_id: adminFilter || undefined,
        action: actionFilter || undefined,
        table_name: tableFilter || undefined,
        success: successFilter === "all" ? undefined : successFilter === "true",
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      });

      if (result.success && result.data) {
        const blob = new Blob([result.data], { type: "text/csv" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = result.filename;
        a.click();
        URL.revokeObjectURL(url);
        toast({ title: "Export successful", description: "Audit logs have been exported." });
      } else {
        toast({ title: "Export failed", description: result.error, variant: "destructive" });
      }
    } catch (err) {
      console.error("Failed to export audit logs:", err);
      toast({ title: "Error", description: "Failed to export audit logs", variant: "destructive" });
    }
  }

  async function handleDeleteOldLogs() {
    if (!deleteDate) return;
    try {
      const result = await deleteAuditLogsBeforeDate(deleteDate);
      if (result.success) {
        toast({ title: "Logs deleted", description: "Audit logs before the specified date have been deleted." });
        setDeleteDialogOpen(false);
        setDeleteDate("");
        // Refresh logs
        const logsData = await getAuditLogs();
        setLogs(logsData);
        const statsData = await getAuditLogStats();
        setStats(statsData);
      } else {
        toast({ title: "Deletion failed", description: result.error, variant: "destructive" });
      }
    } catch (err) {
      console.error("Failed to delete audit logs:", err);
      toast({ title: "Error", description: "Failed to delete audit logs", variant: "destructive" });
    }
  }

  const summaryCards = [
    { title: "Total Actions", value: stats.total || 0, icon: Shield, accent: "from-violet-500 to-cyan-600" },
    { title: "Successful", value: stats.successful || 0, icon: CheckCircle, accent: "from-green-500 to-emerald-600" },
    { title: "Failed", value: stats.failed || 0, icon: XCircle, accent: "from-cyan-500 to-crimson-600" },
    { title: "Today", value: stats.today || 0, icon: Clock, accent: "from-blue-500 to-indigo-600" },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Audit Logs"
        description="Track all administrative actions, database mutations, and system access records."
        breadcrumb={[
          { label: "Admin", href: "/admin/dashboard" },
          { label: "Audit Logs" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              onClick={handleExport}
              variant="outline"
              className="border-cyan-500/20 bg-[#090b18] text-slate-200 hover:bg-cyan-950/40 hover:text-cyan-300"
            >
              <Download className="mr-2 size-4 text-cyan-400" /> Export CSV
            </Button>
            <Button
              onClick={() => setDeleteDialogOpen(true)}
              variant="outline"
              className="border-rose-500/30 bg-[#090b18] text-rose-300 hover:bg-rose-950/40 hover:text-rose-200"
            >
              <Trash2 className="mr-2 size-4 text-rose-400" /> Prune Old Logs
            </Button>
          </div>
        }
      />

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {summaryCards.map((card, index) => (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + index * 0.05 }}
          >
            <Card className="border-cyan-500/20 bg-[#111A32]/90 backdrop-blur-md shadow-lg shadow-cyan-950/20">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <card.icon className="size-5 text-cyan-400" />
                </div>
                <p className="text-2xl font-bold font-mono text-slate-100">{loading ? <Skeleton className="h-8 w-16 bg-cyan-950/30" /> : card.value}</p>
                <p className="text-xs text-slate-400 mt-1">{card.title}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-cyan-400/60" />
            <Input
              placeholder="Search logs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="border-cyan-500/20 bg-[#111A32]/90 pl-9 text-slate-100 placeholder:text-slate-500 w-64 focus-visible:ring-cyan-500 rounded-xl"
            />
          </div>
          <select
            value={adminFilter}
            onChange={(e) => setAdminFilter(e.target.value)}
            className="border border-cyan-500/20 bg-[#111A32] text-slate-200 px-3 py-2 rounded-xl text-xs outline-none focus:ring-1 focus:ring-cyan-400"
          >
            <option value="">All Admins</option>
            {admins.map((admin) => (
              <option key={admin.id} value={admin.id}>{admin.name}</option>
            ))}
          </select>
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="border border-cyan-500/20 bg-[#111A32] text-slate-200 px-3 py-2 rounded-xl text-xs outline-none focus:ring-1 focus:ring-cyan-400"
          >
            <option value="">All Actions</option>
            {actions.map((action) => (
              <option key={action} value={action}>{action}</option>
            ))}
          </select>
          <select
            value={tableFilter}
            onChange={(e) => setTableFilter(e.target.value)}
            className="border border-cyan-500/20 bg-[#111A32] text-slate-200 px-3 py-2 rounded-xl text-xs outline-none focus:ring-1 focus:ring-cyan-400"
          >
            <option value="">All Tables</option>
            {tables.map((table) => (
              <option key={table} value={table}>{table}</option>
            ))}
          </select>
          <select
            value={successFilter}
            onChange={(e) => setSuccessFilter(e.target.value as "all" | "true" | "false")}
            className="border border-cyan-500/20 bg-[#111A32] text-slate-200 px-3 py-2 rounded-xl text-xs outline-none focus:ring-1 focus:ring-cyan-400"
          >
            <option value="all">All Status</option>
            <option value="true">Successful</option>
            <option value="false">Failed</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2">
            <Calendar className="size-4 text-cyan-400" />
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="border-cyan-500/20 bg-[#111A32] text-slate-200 w-36 text-xs rounded-xl"
            />
            <span className="text-slate-400 text-xs">to</span>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="border-cyan-500/20 bg-[#111A32] text-slate-200 w-36 text-xs rounded-xl"
            />
          </div>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="rounded-2xl border border-cyan-500/20 bg-[#111A32]/90 backdrop-blur-md overflow-hidden shadow-xl"
      >
        {loading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 10 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full bg-cyan-950/20" />
            ))}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-cyan-500/15 hover:bg-transparent">
                <TableHead className="text-cyan-300/80 font-medium">Admin</TableHead>
                <TableHead className="text-cyan-300/80 font-medium">Action</TableHead>
                <TableHead className="text-cyan-300/80 font-medium">Table</TableHead>
                <TableHead className="text-cyan-300/80 font-medium">Status</TableHead>
                <TableHead className="text-cyan-300/80 font-medium">IP Address</TableHead>
                <TableHead className="text-cyan-300/80 font-medium">Browser</TableHead>
                <TableHead className="text-cyan-300/80 font-medium">Device</TableHead>
                <TableHead className="text-cyan-300/80 font-medium">Created At</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.length > 0 ? (
                logs.map((log: AuditLog) => (
                  <TableRow key={log.id} className="border-cyan-500/10 hover:bg-cyan-950/20 transition-colors">
                    <TableCell className="text-slate-100 font-medium">{log.admin_name}</TableCell>
                    <TableCell className="text-cyan-200 font-mono text-xs">{log.action}</TableCell>
                    <TableCell className="text-slate-300 font-mono text-xs">{log.table_name || "-"}</TableCell>
                    <TableCell>
                      <Badge className={log.success ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" : "bg-rose-500/15 text-rose-300 border-rose-500/30"}>
                        {log.success ? "Success" : "Failed"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-slate-400 font-mono text-xs">{log.ip_address || "-"}</TableCell>
                    <TableCell className="text-slate-400 text-xs">{log.browser || "-"}</TableCell>
                    <TableCell className="text-slate-400 text-xs">{log.device || "-"}</TableCell>
                    <TableCell className="text-slate-400 font-mono text-xs">{new Date(log.created_at).toLocaleString()}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={8} className="p-0">
                    <AdminEmptyState
                      icon={<Shield className="size-8 text-cyan-400" />}
                      title="No audit logs recorded"
                      description="Administrative events and data mutations will be tracked here in real-time."
                    />
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </motion.div>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="bg-[#111A32] border-cyan-500/20 text-slate-100">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-slate-100">Prune Old Audit Logs</AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400">
              This will permanently delete all audit logs recorded before the specified date. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-300">Delete logs recorded before</label>
            <Input
              type="date"
              value={deleteDate}
              onChange={(e) => setDeleteDate(e.target.value)}
              className="border-cyan-500/20 bg-[#090b18] text-slate-200"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-cyan-500/20 text-slate-300 hover:bg-cyan-950/30">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteOldLogs}
              disabled={!deleteDate}
              className="bg-rose-600 hover:bg-rose-700 text-white"
            >
              Delete Logs
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
