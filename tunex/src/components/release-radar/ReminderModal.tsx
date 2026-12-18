"use client";

import { useState } from "react";
import SafeImage from "@/components/ui/SafeImage";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, BellRing, X, Calendar, Clock, Trash2, CheckCircle2 } from "lucide-react";
import type { ReleaseRadarItem, ReminderTiming } from "@/types/release-radar";

interface ReminderModalProps {
  isOpen: boolean;
  onClose: () => void;
  release: ReleaseRadarItem | null;
  onSaveReminder: (releaseId: string, timing: ReminderTiming) => Promise<void>;
  onDeleteReminder: (releaseId: string) => Promise<void>;
}

export function ReminderModal({
  isOpen,
  onClose,
  release,
  onSaveReminder,
  onDeleteReminder,
}: ReminderModalProps) {
  const [timing, setTiming] = useState<ReminderTiming>(
    release?.reminderTiming || "on_release"
  );
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!isOpen || !release) return null;

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveReminder(release.id, timing);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await onDeleteReminder(release.id);
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/75 backdrop-blur-md"
          aria-hidden="true"
        />

        {/* Modal Dialog */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.2 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="reminder-modal-title"
          className="relative z-10 w-full max-w-md rounded-3xl border border-fuchsia-500/30 bg-gradient-to-b from-[#0e041e] via-[#080214] to-[#04010a] p-6 text-tx-metadata shadow-[0_0_50px_rgba(217,70,239,0.2)] backdrop-blur-2xl"
        >
          {/* Neon Glow Accents */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 -right-12 h-36 w-36 rounded-full bg-fuchsia-600/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-12 -left-12 h-36 w-36 rounded-full bg-cyan-600/20 blur-3xl"
          />

          {/* Header */}
          <div className="flex items-center justify-between border-b border-fuchsia-500/15 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="grid size-9 place-items-center rounded-xl border border-fuchsia-500/30 bg-fuchsia-500/15 text-fuchsia-400 shadow-[0_0_15px_rgba(217,70,239,0.3)]">
                <BellRing className="size-4.5" />
              </div>
              <div>
                <h3 id="reminder-modal-title" className="text-base font-bold text-tx-heading">
                  Release Reminder
                </h3>
                <p className="text-xs text-fuchsia-200/60">
                  TuneX In-App Release Tracker
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="grid size-8 place-items-center rounded-full text-tx-muted hover:bg-white/10 hover:text-tx-hover transition"
              aria-label="Close reminder dialog"
            >
              <X className="size-5" />
            </button>
          </div>

          {/* Release Preview Card */}
          <div className="mt-5 flex items-center gap-3.5 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
            <div className="relative size-14 shrink-0 rounded-xl overflow-hidden border border-fuchsia-500/20 bg-black/40">
              <SafeImage
                src={release.coverUrl || "/images/default-album.png"}
                alt={release.title}
                fill
                unoptimized
                className="object-cover"
                sizes="56px"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 mb-0.5">
                <span className="rounded-md border border-fuchsia-500/40 bg-fuchsia-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-fuchsia-300">
                  {release.type}
                </span>
                <span className="text-[10px] text-cyan-300/80 font-mono">
                  {release.daysUntilRelease && release.daysUntilRelease > 0
                    ? `Drops in ${release.daysUntilRelease} ${release.daysUntilRelease === 1 ? "day" : "days"}`
                    : "Upcoming"}
                </span>
              </div>
              <h4 className="text-sm font-bold text-tx-heading truncate">{release.title}</h4>
              <p className="text-xs text-tx-muted truncate">{release.artist}</p>
            </div>
          </div>

          {/* Date info */}
          <div className="mt-3 flex items-center gap-2 text-xs text-cyan-200/70 px-1">
            <Calendar className="size-3.5 text-cyan-400" />
            <span>Scheduled drop date:</span>
            <span className="font-semibold text-tx-primary">
              {new Date(release.releaseDate).toLocaleDateString(undefined, {
                weekday: "short",
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </span>
          </div>

          {/* Timing Option Selector */}
          <div className="mt-5 space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-fuchsia-200/60">
              When should TuneX notify you?
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setTiming("on_release")}
                className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                  timing === "on_release"
                    ? "border-fuchsia-400 bg-fuchsia-500/20 text-tx-primary shadow-[0_0_15px_rgba(217,70,239,0.25)]"
                    : "border-white/10 bg-white/[0.02] text-tx-muted hover:border-white/20 hover:text-tx-hover"
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-xs font-bold text-tx-primary">On Release Day</span>
                  {timing === "on_release" && (
                    <CheckCircle2 className="size-3.5 text-fuchsia-400" />
                  )}
                </div>
                <span className="mt-1 text-[10px] text-tx-muted leading-relaxed">
                  Alerts on release morning as soon as track unlocks
                </span>
              </button>

              <button
                type="button"
                onClick={() => setTiming("one_day_before")}
                className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                  timing === "one_day_before"
                    ? "border-cyan-400 bg-cyan-500/20 text-tx-primary shadow-[0_0_15px_rgba(6,182,212,0.25)]"
                    : "border-white/10 bg-white/[0.02] text-tx-muted hover:border-white/20 hover:text-tx-hover"
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-xs font-bold text-tx-primary">1 Day Before</span>
                  {timing === "one_day_before" && (
                    <CheckCircle2 className="size-3.5 text-cyan-400" />
                  )}
                </div>
                <span className="mt-1 text-[10px] text-tx-muted leading-relaxed">
                  24-hour advance reminder so you are ready for drop
                </span>
              </button>
            </div>
          </div>

          {/* Honest in-app reminder disclosure */}
          <div className="mt-4 rounded-xl border border-cyan-500/15 bg-cyan-950/20 p-2.5 flex items-start gap-2 text-[11px] text-cyan-200/70">
            <Clock className="size-4 shrink-0 text-cyan-400 mt-0.5" />
            <p className="leading-relaxed">
              TuneX release alerts appear in your in-app notification center and on your Release Radar timeline.
            </p>
          </div>

          {/* Actions */}
          <div className="mt-6 flex items-center justify-between gap-3 pt-3 border-t border-white/10">
            {release.hasReminder ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/20 transition disabled:opacity-50"
              >
                <Trash2 className="size-3.5" />
                <span>{deleting ? "Removing..." : "Remove"}</span>
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-tx-primary hover:bg-white/10 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-fuchsia-600 via-purple-600 to-cyan-600 px-5 py-2 text-xs font-bold text-tx-primary shadow-[0_0_20px_rgba(217,70,239,0.3)] hover:brightness-110 active:scale-[0.98] transition disabled:opacity-50"
              >
                <Bell className="size-3.5" />
                <span>{saving ? "Saving..." : release.hasReminder ? "Update Reminder" : "Set Reminder"}</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
