"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import {
  Database,
  Cloud,
  Mail,
  ShieldCheck,
  Server,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Cpu,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Kbd } from "@/components/ui/kbd";
import { Spinner } from "@/components/ui/spinner";
import { PageHeader } from "@/components/ui/page-header";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { SystemHealthReport, ServiceHealth } from "@/app/api/admin/system-health/route";

export default function SystemHealthCenterPage() {
  const [report, setReport] = useState<SystemHealthReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const fetchHealth = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res = await fetch("/api/admin/system-health", {
        cache: "no-store",
      });
      const data = await res.json();
      if (data.success && data.data) {
        setReport(data.data);
        setLastUpdated(new Date());
        if (isManual) {
          toast.success("System health check completed");
        }
      } else {
        toast.error("Failed to fetch system diagnostics");
      }
    } catch {
      toast.error("Network error while connecting to health diagnostics endpoint");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchHealth();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchHealth]);

  useEffect(() => {
    if (autoRefresh) {
      timerRef.current = setInterval(() => {
        fetchHealth();
      }, 30000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [autoRefresh, fetchHealth]);

  const getStatusBadge = (status: ServiceHealth["status"]) => {
    switch (status) {
      case "healthy":
        return (
          <Badge className="bg-emerald-500/15 border-emerald-500/30 text-emerald-400 font-mono text-[11px] gap-1 px-2">
            <CheckCircle2 className="size-3" />
            OPERATIONAL
          </Badge>
        );
      case "degraded":
        return (
          <Badge className="bg-amber-500/15 border-amber-500/30 text-amber-400 font-mono text-[11px] gap-1 px-2">
            <AlertTriangle className="size-3" />
            DEGRADED
          </Badge>
        );
      case "unhealthy":
        return (
          <Badge className="bg-rose-500/15 border-rose-500/30 text-rose-400 font-mono text-[11px] gap-1 px-2">
            <XCircle className="size-3" />
            OUTAGE
          </Badge>
        );
    }
  };

  const getLatencyBadge = (latencyMs: number) => {
    const color =
      latencyMs < 300
        ? "text-emerald-400 border-emerald-500/25 bg-emerald-500/10"
        : latencyMs < 800
        ? "text-amber-400 border-amber-500/25 bg-amber-500/10"
        : "text-rose-400 border-rose-500/25 bg-rose-500/10";

    return (
      <span className={cn("text-[11px] font-mono px-2 py-0.5 rounded-md border", color)}>
        {latencyMs}ms
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Health Center"
        description="Real-time verification of critical cloud infrastructure, database connections, authentication providers, and media CDN pipes."
        breadcrumb={[
          { label: "Admin", href: "/admin/dashboard" },
          { label: "System Health" },
        ]}
        badge={report?.overall === "healthy" ? "ALL SYSTEMS OPERATIONAL" : "SYSTEM ALERTS"}
        badgeVariant={report?.overall === "healthy" ? "success" : "destructive"}
        actions={
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-violet-500/20 bg-[#111A32]/80 text-xs text-violet-200">
              <Switch
                id="auto-refresh"
                checked={autoRefresh}
                onCheckedChange={setAutoRefresh}
                className="scale-90"
              />
              <Label htmlFor="auto-refresh" className="cursor-pointer font-medium select-none text-[11px]">
                Auto (30s)
              </Label>
            </div>

            <Button
              onClick={() => fetchHealth(true)}
              disabled={refreshing}
              size="sm"
              className="gap-2 border border-violet-500/30 bg-[#17152e] hover:bg-violet-500/15 text-slate-100 text-xs font-semibold rounded-xl"
            >
              {refreshing ? <Spinner size="sm" /> : <RefreshCw className="size-3.5 text-cyan-400" />}
              <span>Refresh Status</span>
            </Button>
          </div>
        }
      />

      {/* Main Overall Health Banner */}
      {loading ? (
        <Skeleton className="h-28 w-full rounded-2xl bg-violet-500/10" />
      ) : report ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className={cn(
            "rounded-2xl border p-5 backdrop-blur-xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4",
            report.overall === "healthy"
              ? "border-emerald-500/30 bg-gradient-to-r from-emerald-950/30 via-[#111A32]/90 to-cyan-950/20 shadow-[0_0_25px_rgba(16,185,129,0.12)]"
              : "border-rose-500/35 bg-gradient-to-r from-rose-950/40 via-[#111A32]/95 to-amber-950/25 shadow-[0_0_25px_rgba(244,63,94,0.18)]"
          )}
        >
          <div className="flex items-start sm:items-center gap-4">
            <div
              className={cn(
                "grid size-12 shrink-0 place-items-center rounded-2xl border",
                report.overall === "healthy"
                  ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)]"
                  : "bg-rose-500/15 border-rose-500/30 text-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.2)]"
              )}
            >
              {report.overall === "healthy" ? (
                <CheckCircle2 className="size-6" />
              ) : (
                <AlertTriangle className="size-6" />
              )}
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                {report.overall === "healthy"
                  ? "All Core Services Operational"
                  : "System Degradation or Outage Detected"}
              </h2>
              <p className="text-xs text-violet-200/70 mt-0.5">
                Backend services tested with zero mocked telemetry. Real queries and ping handshakes verified.
              </p>
            </div>
          </div>

          <div className="text-right flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 pt-2 sm:pt-0 border-violet-500/15">
            <span className="text-[11px] font-mono text-cyan-300/70">
              Last Check: {lastUpdated ? lastUpdated.toLocaleTimeString() : "—"}
            </span>
            <span className="text-[10px] text-violet-300/50 flex items-center gap-1 mt-0.5">
              <span>Press</span> <Kbd>Ctrl+K</Kbd> <span>for actions</span>
            </span>
          </div>
        </motion.div>
      ) : null}

      {/* Services Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-44 rounded-2xl bg-violet-500/10" />
            ))
          : report && (
              <>
                {/* 1. Supabase */}
                <Card className="border-violet-500/20 bg-[#111A32]/85 backdrop-blur-xl">
                  <CardHeader className="pb-3 flex flex-row items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="grid size-9 place-items-center rounded-xl bg-violet-500/15 border border-violet-500/25 text-violet-400">
                        <Database className="size-4.5" />
                      </div>
                      <div>
                        <CardTitle className="text-sm font-bold text-slate-100">Supabase</CardTitle>
                        <CardDescription className="text-[11px] text-violet-300/60">
                          PostgreSQL & Storage RLS
                        </CardDescription>
                      </div>
                    </div>
                    {getStatusBadge(report.services.supabase.status)}
                  </CardHeader>
                  <CardContent className="space-y-3 pt-1 text-xs">
                    <p className="text-violet-200/80 leading-relaxed font-mono text-[11px]">
                      {report.services.supabase.details}
                    </p>
                    {report.services.supabase.error && (
                      <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-300 text-[11px] font-mono">
                        Error: {report.services.supabase.error}
                      </div>
                    )}
                    <div className="flex items-center justify-between pt-2 border-t border-violet-500/10">
                      <span className="text-[11px] text-violet-300/50">Response Time</span>
                      {getLatencyBadge(report.services.supabase.latencyMs)}
                    </div>
                  </CardContent>
                </Card>

                {/* 2. Clerk */}
                <Card className="border-violet-500/20 bg-[#111A32]/85 backdrop-blur-xl">
                  <CardHeader className="pb-3 flex flex-row items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="grid size-9 place-items-center rounded-xl bg-cyan-500/15 border border-cyan-500/25 text-cyan-400">
                        <ShieldCheck className="size-4.5" />
                      </div>
                      <div>
                        <CardTitle className="text-sm font-bold text-slate-100">Clerk Auth</CardTitle>
                        <CardDescription className="text-[11px] text-violet-300/60">
                          Listener Identity & JWT
                        </CardDescription>
                      </div>
                    </div>
                    {getStatusBadge(report.services.clerk.status)}
                  </CardHeader>
                  <CardContent className="space-y-3 pt-1 text-xs">
                    <p className="text-violet-200/80 leading-relaxed font-mono text-[11px]">
                      {report.services.clerk.details}
                    </p>
                    {report.services.clerk.error && (
                      <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-300 text-[11px] font-mono">
                        Error: {report.services.clerk.error}
                      </div>
                    )}
                    <div className="flex items-center justify-between pt-2 border-t border-violet-500/10">
                      <span className="text-[11px] text-violet-300/50">Auth API Latency</span>
                      {getLatencyBadge(report.services.clerk.latencyMs)}
                    </div>
                  </CardContent>
                </Card>

                {/* 3. Cloudinary */}
                <Card className="border-violet-500/20 bg-[#111A32]/85 backdrop-blur-xl">
                  <CardHeader className="pb-3 flex flex-row items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="grid size-9 place-items-center rounded-xl bg-indigo-500/15 border border-indigo-500/25 text-indigo-400">
                        <Cloud className="size-4.5" />
                      </div>
                      <div>
                        <CardTitle className="text-sm font-bold text-slate-100">Cloudinary CDN</CardTitle>
                        <CardDescription className="text-[11px] text-violet-300/60">
                          Audio & Cover Delivery
                        </CardDescription>
                      </div>
                    </div>
                    {getStatusBadge(report.services.cloudinary.status)}
                  </CardHeader>
                  <CardContent className="space-y-3 pt-1 text-xs">
                    <p className="text-violet-200/80 leading-relaxed font-mono text-[11px]">
                      {report.services.cloudinary.details}
                    </p>
                    {report.services.cloudinary.error && (
                      <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-300 text-[11px] font-mono">
                        Error: {report.services.cloudinary.error}
                      </div>
                    )}
                    <div className="flex items-center justify-between pt-2 border-t border-violet-500/10">
                      <span className="text-[11px] text-violet-300/50">CDN Handshake</span>
                      {getLatencyBadge(report.services.cloudinary.latencyMs)}
                    </div>
                  </CardContent>
                </Card>

                {/* 4. Email SMTP */}
                <Card className="border-violet-500/20 bg-[#111A32]/85 backdrop-blur-xl">
                  <CardHeader className="pb-3 flex flex-row items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="grid size-9 place-items-center rounded-xl bg-amber-500/15 border border-amber-500/25 text-amber-400">
                        <Mail className="size-4.5" />
                      </div>
                      <div>
                        <CardTitle className="text-sm font-bold text-slate-100">Email Service</CardTitle>
                        <CardDescription className="text-[11px] text-violet-300/60">
                          SMTP Transporter & Alerts
                        </CardDescription>
                      </div>
                    </div>
                    {getStatusBadge(report.services.email.status)}
                  </CardHeader>
                  <CardContent className="space-y-3 pt-1 text-xs">
                    <p className="text-violet-200/80 leading-relaxed font-mono text-[11px]">
                      {report.services.email.details}
                    </p>
                    {report.services.email.error && (
                      <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-300 text-[11px] font-mono">
                        Error: {report.services.email.error}
                      </div>
                    )}
                    <div className="flex items-center justify-between pt-2 border-t border-violet-500/10">
                      <span className="text-[11px] text-violet-300/50">SMTP Verification</span>
                      {getLatencyBadge(report.services.email.latencyMs)}
                    </div>
                  </CardContent>
                </Card>

                {/* 5. Core API Engine */}
                <Card className="border-violet-500/20 bg-[#111A32]/85 backdrop-blur-xl">
                  <CardHeader className="pb-3 flex flex-row items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="grid size-9 place-items-center rounded-xl bg-emerald-500/15 border border-emerald-500/25 text-emerald-400">
                        <Server className="size-4.5" />
                      </div>
                      <div>
                        <CardTitle className="text-sm font-bold text-slate-100">Next.js API Engine</CardTitle>
                        <CardDescription className="text-[11px] text-violet-300/60">
                          Server Actions & Edge Proxy
                        </CardDescription>
                      </div>
                    </div>
                    {getStatusBadge(report.services.api.status)}
                  </CardHeader>
                  <CardContent className="space-y-3 pt-1 text-xs">
                    <p className="text-violet-200/80 leading-relaxed font-mono text-[11px]">
                      {report.services.api.details}
                    </p>
                    <div className="flex items-center justify-between pt-2 border-t border-violet-500/10">
                      <span className="text-[11px] text-violet-300/50">Internal Loop</span>
                      {getLatencyBadge(report.services.api.latencyMs)}
                    </div>
                  </CardContent>
                </Card>

                {/* 6. Runtime Telemetry */}
                <Card className="border-violet-500/20 bg-[#111A32]/85 backdrop-blur-xl">
                  <CardHeader className="pb-3 flex flex-row items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="grid size-9 place-items-center rounded-xl bg-purple-500/15 border border-purple-500/25 text-purple-400">
                        <Cpu className="size-4.5" />
                      </div>
                      <div>
                        <CardTitle className="text-sm font-bold text-slate-100">System Telemetry</CardTitle>
                        <CardDescription className="text-[11px] text-violet-300/60">
                          Memory & Runtime Process
                        </CardDescription>
                      </div>
                    </div>
                    <Badge variant="neon" className="font-mono text-[10px]">
                      {report.system.environment.toUpperCase()}
                    </Badge>
                  </CardHeader>
                  <CardContent className="space-y-2 pt-1 text-xs">
                    <div className="flex justify-between text-violet-200/80 font-mono text-[11px]">
                      <span>Memory Heap:</span>
                      <span className="text-cyan-300 font-bold">
                        {report.system.memoryUsedMb} MB / {report.system.memoryTotalMb} MB
                      </span>
                    </div>
                    <div className="flex justify-between text-violet-200/80 font-mono text-[11px]">
                      <span>Process Uptime:</span>
                      <span className="text-violet-300 font-bold">
                        {Math.floor(report.system.uptimeSeconds / 60)}m {report.system.uptimeSeconds % 60}s
                      </span>
                    </div>
                    <div className="flex justify-between text-violet-200/80 font-mono text-[11px]">
                      <span>Node Engine:</span>
                      <span className="text-slate-300">{report.system.nodeVersion}</span>
                    </div>
                  </CardContent>
                </Card>
              </>
            )}
      </div>
    </div>
  );
}
