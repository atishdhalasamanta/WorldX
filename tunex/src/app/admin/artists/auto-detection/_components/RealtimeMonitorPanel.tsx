"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  PauseCircle,
  Play,
  RotateCcw,
  StopCircle,
  Terminal,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge, formatDurationMs } from "./status-badge";
import type { ArtistDetectionLogRow, DetectionJobRow } from "./types";

export function RealtimeMonitorPanel({
  activeJob,
  jobs,
  logs,
  isProcessingLoop,
  compact = false,
  onPauseJob,
  onCancelJob,
  onResumeOrRetryJob,
}: {
  activeJob: DetectionJobRow | null;
  jobs: DetectionJobRow[];
  logs: ArtistDetectionLogRow[];
  isProcessingLoop: boolean;
  compact?: boolean;
  onPauseJob: (jobId: string) => void;
  onCancelJob: (jobId: string) => void;
  onResumeOrRetryJob: (jobId: string) => void;
}) {
  const [nowTick, setNowTick] = useState(() => Date.now());

  const monitoredJob = activeJob || jobs[0] || null;
  const isRunning =
    Boolean(monitoredJob) &&
    (monitoredJob?.status === "pending" || monitoredJob?.status === "detecting");

  useEffect(() => {
    if (!isRunning) return;
    const id = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, [isRunning]);

  const pct =
    monitoredJob && monitoredJob.total_artists > 0
      ? Math.min(100, Math.round((monitoredJob.scanned_artists / monitoredJob.total_artists) * 100))
      : 0;

  const startTimeMs = monitoredJob?.started_at
    ? new Date(monitoredJob.started_at).getTime()
    : monitoredJob?.created_at
      ? new Date(monitoredJob.created_at).getTime()
      : 0;
  const endTimeMs = monitoredJob?.completed_at
    ? new Date(monitoredJob.completed_at).getTime()
    : isRunning
      ? nowTick
      : monitoredJob?.updated_at
        ? new Date(monitoredJob.updated_at).getTime()
        : nowTick;
  const durationLabel = startTimeMs > 0 ? formatDurationMs(endTimeMs - startTimeMs) : "0s";

  const telemetry = monitoredJob?.error_details || {};
  const recentEvents = telemetry.recent_events || [];
  const jobErrors = telemetry.errors || [];

  return (
    <div className="space-y-4">
      <Card className="border-[#263451] bg-gradient-to-br from-[#111A32]/90 via-[#0D1224]/95 to-[#080B16] backdrop-blur-xl shadow-xl">
        <CardHeader className="pb-3 pt-4 px-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="relative flex size-9 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10">
                {isRunning ? (
                  <>
                    <Loader2 className="size-4 animate-spin text-cyan-300" />
                    <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-cyan-400 animate-ping" />
                  </>
                ) : (
                  <Activity className="size-4 text-indigo-300" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <CardTitle className="font-display text-sm font-semibold text-[#F8FAFC]">
                    Real-Time Detection Monitor
                  </CardTitle>
                  {monitoredJob ? (
                    <StatusBadge status={monitoredJob.status} />
                  ) : (
                    <Badge variant="outline" className="border-[#263451] text-[#8291AA] text-[10px]">
                      Idle
                    </Badge>
                  )}
                </div>
                <p className="text-[11px] text-[#8291AA] mt-0.5">
                  {monitoredJob ? (
                    <>
                      Job <span className="font-mono text-cyan-300">{monitoredJob.id.slice(0, 8)}</span>
                      {" • "}Stage:{" "}
                      <span className="text-[#F8FAFC] font-medium">
                        {telemetry.stage || monitoredJob.status}
                      </span>
                      {" • "}Target:{" "}
                      <span className="text-indigo-300">{monitoredJob.target_filter}</span>
                    </>
                  ) : (
                    "No detection jobs recorded yet. Launch a scan to monitor live pipeline telemetry."
                  )}
                </p>
              </div>
            </div>

            {monitoredJob && (
              <div className="flex items-center gap-2 flex-wrap">
                {isRunning ? (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onPauseJob(monitoredJob.id)}
                      className="h-8 border-amber-500/35 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20 text-xs"
                    >
                      <PauseCircle className="mr-1.5 size-3.5" />
                      Pause
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onCancelJob(monitoredJob.id)}
                      className="h-8 border-rose-500/35 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20 text-xs"
                    >
                      <StopCircle className="mr-1.5 size-3.5" />
                      Cancel
                    </Button>
                  </>
                ) : (
                  (monitoredJob.status === "paused" ||
                    monitoredJob.status === "failed" ||
                    monitoredJob.status === "cancelled" ||
                    monitoredJob.status === "completed_with_errors") && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isProcessingLoop}
                      onClick={() => onResumeOrRetryJob(monitoredJob.id)}
                      className="h-8 border-cyan-500/40 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20 text-xs"
                    >
                      {monitoredJob.last_processed_index < monitoredJob.total_artists ? (
                        <>
                          <Play className="mr-1.5 size-3.5" />
                          Resume ({monitoredJob.total_artists - monitoredJob.last_processed_index} left)
                        </>
                      ) : (
                        <>
                          <RotateCcw className="mr-1.5 size-3.5" />
                          Retry Failed
                        </>
                      )}
                    </Button>
                  )
                )}
              </div>
            )}
          </div>
        </CardHeader>

        {monitoredJob && (
          <CardContent className="px-4 pb-4 space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#B8C4D9]">
                  Artists Scanned:{" "}
                  <span className="font-mono font-semibold text-cyan-300">
                    {monitoredJob.scanned_artists}
                  </span>{" "}
                  / {monitoredJob.total_artists}
                </span>
                <span className="font-mono text-xs font-semibold text-[#F8FAFC]">{pct}%</span>
              </div>
              <Progress
                value={pct}
                className="h-2 bg-[#0D1224] [&>div]:bg-gradient-to-r [&>div]:from-[#6366F1] [&>div]:to-[#06B6D4]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              <div className="rounded-lg border border-[#263451] bg-[#0D1224]/80 px-2.5 py-2">
                <p className="text-[10px] text-[#8291AA]">New Discovered</p>
                <p className="font-mono text-sm font-bold text-cyan-300">
                  {telemetry.new_discovered ?? monitoredJob.found_count + monitoredJob.needs_review_count}
                </p>
              </div>
              <div className="rounded-lg border border-[#263451] bg-[#0D1224]/80 px-2.5 py-2">
                <p className="text-[10px] text-[#8291AA]">Existing Matched</p>
                <p className="font-mono text-sm font-bold text-indigo-300">
                  {telemetry.existing_matched ?? monitoredJob.scanned_artists}
                </p>
              </div>
              <div className="rounded-lg border border-[#263451] bg-[#0D1224]/80 px-2.5 py-2">
                <p className="text-[10px] text-[#8291AA]">Enrichments Found</p>
                <p className="font-mono text-sm font-bold text-emerald-300">
                  {monitoredJob.found_count}
                </p>
              </div>
              <div className="rounded-lg border border-[#263451] bg-[#0D1224]/80 px-2.5 py-2">
                <p className="text-[10px] text-[#8291AA]">Needs Review</p>
                <p className="font-mono text-sm font-bold text-amber-300">
                  {monitoredJob.needs_review_count}
                </p>
              </div>
              <div className="rounded-lg border border-[#263451] bg-[#0D1224]/80 px-2.5 py-2">
                <p className="text-[10px] text-[#8291AA]">Failed Tasks</p>
                <p className="font-mono text-sm font-bold text-rose-300">
                  {monitoredJob.failed_count}
                </p>
              </div>
              <div className="rounded-lg border border-[#263451] bg-[#0D1224]/80 px-2.5 py-2">
                <p className="text-[10px] text-[#8291AA]">Duration / Last</p>
                <p className="font-mono text-xs font-semibold text-[#F8FAFC] truncate">
                  {durationLabel} •{" "}
                  {new Date(telemetry.last_activity || monitoredJob.updated_at).toLocaleTimeString()}
                </p>
              </div>
            </div>

            {!compact && (
              <div className="grid gap-3 lg:grid-cols-2 pt-1">
                {/* Live Activity Timeline */}
                <div className="rounded-xl border border-[#263451] bg-[#0D1224]/70 p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <Terminal className="size-3.5 text-cyan-300" />
                    <span className="text-xs font-semibold text-[#F8FAFC]">
                      Live Job Activity Timeline
                    </span>
                  </div>
                  <ScrollArea className="h-48 pr-2">
                    {recentEvents.length === 0 ? (
                      <p className="text-xs text-[#8291AA] py-4 text-center">
                        No telemetry events recorded for this job yet.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {recentEvents.map((ev, idx) => (
                          <div
                            key={`${ev.at}-${idx}`}
                            className="flex items-start gap-2 rounded-lg border border-[#263451]/70 bg-[#111A32]/60 px-2.5 py-1.5 text-[11px]"
                          >
                            <span
                              className={
                                ev.level === "error"
                                  ? "mt-1 size-2 shrink-0 rounded-full bg-rose-400"
                                  : ev.level === "success"
                                    ? "mt-1 size-2 shrink-0 rounded-full bg-emerald-400"
                                    : ev.level === "warning"
                                      ? "mt-1 size-2 shrink-0 rounded-full bg-amber-400"
                                      : "mt-1 size-2 shrink-0 rounded-full bg-cyan-400"
                              }
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-medium text-[#F8FAFC] truncate">
                                  {ev.artist || "Pipeline"}
                                </span>
                                <span className="font-mono text-[10px] text-[#8291AA] shrink-0">
                                  {new Date(ev.at).toLocaleTimeString()}
                                </span>
                              </div>
                              <p className="text-[#B8C4D9] break-words">{ev.message}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </ScrollArea>
                </div>

                {/* Expandable Error Details & Persistent Audit Logs */}
                <div className="rounded-xl border border-[#263451] bg-[#0D1224]/70 p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle className="size-3.5 text-amber-300" />
                    <span className="text-xs font-semibold text-[#F8FAFC]">
                      Error Diagnostics &amp; Recent Audit Stream
                    </span>
                  </div>
                  <ScrollArea className="h-48 pr-2">
                    {monitoredJob.error_message && (
                      <div className="mb-2 rounded-lg border border-rose-500/35 bg-rose-500/10 p-2 text-xs text-rose-200">
                        {monitoredJob.error_message}
                      </div>
                    )}
                    {jobErrors.length > 0 && (
                      <Accordion type="single" collapsible className="mb-2">
                        <AccordionItem value="errors" className="border-[#263451]">
                          <AccordionTrigger className="py-1.5 text-xs text-rose-300">
                            View {jobErrors.length} artist error trace(s)
                          </AccordionTrigger>
                          <AccordionContent className="space-y-1.5">
                            {jobErrors.map((er, i) => (
                              <div
                                key={`${er.artist_id}-${i}`}
                                className="rounded border border-rose-500/20 bg-[#111A32] p-2 text-[11px]"
                              >
                                <span className="font-semibold text-white">{er.artist_name}:</span>{" "}
                                <span className="text-rose-300">{er.error}</span>
                              </div>
                            ))}
                          </AccordionContent>
                        </AccordionItem>
                      </Accordion>
                    )}
                    <div className="space-y-1.5">
                      {logs.slice(0, 15).map((log) => (
                        <div
                          key={log.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[#263451]/60 bg-[#111A32]/50 px-2.5 py-1.5 text-[11px]"
                        >
                          <div className="min-w-0 truncate">
                            <span className="font-medium text-[#F8FAFC]">{log.raw_name}</span>
                            <span className="mx-1.5 text-[#8291AA]">•</span>
                            <span className="text-cyan-300">{log.action}</span>
                          </div>
                          <span className="font-mono text-[10px] text-[#8291AA] shrink-0">
                            {new Date(log.created_at).toLocaleTimeString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              </div>
            )}
          </CardContent>
        )}
      </Card>

      {!compact && (
        <Card className="border-[#263451] bg-[#111A32]/75 backdrop-blur-md">
          <CardHeader className="pb-2 pt-3.5 px-4">
            <CardTitle className="font-display text-sm font-semibold text-[#F8FAFC]">
              Persisted Job History ({jobs.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="border-[#263451] hover:bg-transparent">
                  <TableHead className="text-cyan-300 text-xs">Job ID &amp; Started</TableHead>
                  <TableHead className="text-cyan-300 text-xs">Trigger / Target</TableHead>
                  <TableHead className="text-cyan-300 text-xs">Status</TableHead>
                  <TableHead className="text-cyan-300 text-xs">Progress</TableHead>
                  <TableHead className="text-cyan-300 text-xs">Results</TableHead>
                  <TableHead className="text-cyan-300 text-xs">Notes</TableHead>
                  <TableHead className="text-cyan-300 text-xs text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {jobs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-10 text-center text-xs text-[#8291AA]">
                      No detection jobs persisted yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  jobs.map((job) => {
                    const canResumeOrRetry =
                      job.status === "paused" ||
                      job.status === "failed" ||
                      job.status === "cancelled" ||
                      job.status === "completed_with_errors";
                    return (
                      <TableRow key={job.id} className="border-[#263451]/70">
                        <TableCell className="text-xs">
                          <div className="font-mono text-cyan-300">{job.id.slice(0, 8)}</div>
                          <div className="text-[11px] text-[#8291AA]">
                            {new Date(job.created_at).toLocaleString()}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs">
                          <div className="font-medium text-[#F8FAFC]">{job.trigger_type}</div>
                          <div className="text-[11px] text-[#8291AA]">{job.target_filter}</div>
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={job.status} />
                        </TableCell>
                        <TableCell className="text-xs font-mono text-[#B8C4D9]">
                          {job.scanned_artists} / {job.total_artists}
                        </TableCell>
                        <TableCell className="text-xs">
                          <span className="text-emerald-300">{job.found_count} found</span>
                          {" • "}
                          <span className="text-amber-300">{job.needs_review_count} review</span>
                          {" • "}
                          <span className="text-rose-300">{job.failed_count} failed</span>
                        </TableCell>
                        <TableCell className="max-w-xs truncate text-xs text-[#B8C4D9]">
                          {job.error_message || (
                            <span className="inline-flex items-center gap-1 text-emerald-400">
                              <CheckCircle2 className="size-3" /> Clean
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {canResumeOrRetry && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isProcessingLoop}
                              onClick={() => onResumeOrRetryJob(job.id)}
                              className="h-7 border-cyan-500/35 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20 text-xs"
                            >
                              <RotateCcw className="size-3 mr-1" />
                              {job.last_processed_index < job.total_artists ? "Resume" : "Retry Failed"}
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
