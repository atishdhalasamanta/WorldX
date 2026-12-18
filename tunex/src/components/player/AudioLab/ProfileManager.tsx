"use client";

import React, { useState } from "react";
import {
  BookmarkPlus,
  Trash2,
  Edit2,
  Check,
  X,
  Sparkles,
  Cloud,
  HardDrive,
  Sliders,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AudioLabProfile } from "@/types/audio-lab";

interface ProfileManagerProps {
  profiles: AudioLabProfile[];
  activeProfileId: string | null;
  isAuthenticated: boolean;
  isSyncing: boolean;
  disabled?: boolean;
  onSaveProfile: (name: string) => boolean;
  onRenameProfile: (id: string, newName: string) => boolean;
  onDeleteProfile: (id: string) => void;
  onSelectProfile: (profile: AudioLabProfile) => void;
}

export function ProfileManager({
  profiles,
  activeProfileId,
  isAuthenticated,
  isSyncing,
  disabled = false,
  onSaveProfile,
  onRenameProfile,
  onDeleteProfile,
  onSelectProfile,
}: ProfileManagerProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [newProfileName, setNewProfileName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProfileName.trim()) return;
    const ok = onSaveProfile(newProfileName);
    if (ok) {
      setNewProfileName("");
      setIsCreating(false);
    }
  };

  const handleStartRename = (profile: AudioLabProfile) => {
    setEditingId(profile.id);
    setEditingName(profile.name);
  };

  const handleSaveRename = (id: string) => {
    if (!editingName.trim()) return;
    const ok = onRenameProfile(id, editingName);
    if (ok) {
      setEditingId(null);
    }
  };

  return (
    <div className="space-y-3">
      {/* Header and Save Button */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-cyan-200/80">
            Custom Sound Profiles
          </label>
          <div className="flex items-center gap-1.5 text-[11px] text-cyan-300/60 font-mono">
            {isAuthenticated ? (
              <span className="flex items-center gap-1 text-emerald-400">
                <Cloud className="h-3 w-3" />
                <span>Account Synced</span>
              </span>
            ) : (
              <span className="flex items-center gap-1 text-amber-400">
                <HardDrive className="h-3 w-3" />
                <span>Local Mode</span>
              </span>
            )}
            {isSyncing && <span className="text-cyan-400 animate-pulse">(syncing...)</span>}
          </div>
        </div>

        {!isCreating && (
          <button
            type="button"
            id="audiolab-save-profile-btn"
            disabled={disabled}
            onClick={() => setIsCreating(true)}
            className={cn(
              "flex items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-gradient-to-r from-cyan-500/20 to-purple-600/20 px-3 py-1.5 text-xs font-semibold text-cyan-100 hover:border-cyan-400 hover:text-tx-hover transition shadow-[0_0_15px_rgba(6,182,212,0.15)]",
              disabled && "opacity-50 pointer-events-none"
            )}
          >
            <BookmarkPlus className="h-3.5 w-3.5 text-cyan-300" />
            <span>Save Current as Profile</span>
          </button>
        )}
      </div>

      {/* Inline Create Profile Form */}
      {isCreating && (
        <form
          onSubmit={handleSave}
          className="flex items-center gap-2 rounded-xl border border-cyan-400/40 bg-[#0c102a]/95 p-2.5 shadow-[0_0_20px_rgba(6,182,212,0.2)] animate-in fade-in zoom-in-95 duration-150"
        >
          <input
            type="text"
            id="new-profile-name-input"
            value={newProfileName}
            onChange={(e) => setNewProfileName(e.target.value)}
            placeholder="e.g. Studio Monitors, Warm Tube, Club Bass..."
            maxLength={40}
            autoFocus
            className="flex-1 rounded-lg border border-cyan-500/20 bg-black/50 px-3 py-1.5 text-xs text-tx-primary placeholder-white/40 outline-none focus:border-cyan-400"
          />
          <button
            type="submit"
            id="confirm-save-profile-btn"
            disabled={!newProfileName.trim()}
            className="flex items-center gap-1 rounded-lg bg-gradient-to-r from-cyan-500 to-purple-600 px-3 py-1.5 text-xs font-semibold text-tx-primary shadow-md disabled:opacity-40"
          >
            <Check className="h-3.5 w-3.5" />
            <span>Save</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsCreating(false);
              setNewProfileName("");
            }}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 text-tx-muted hover:text-tx-hover"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </form>
      )}

      {/* Profiles List */}
      {profiles.length === 0 ? (
        <div className="rounded-xl border border-dashed border-cyan-500/20 bg-[#060814]/50 p-4 text-center">
          <Sliders className="h-6 w-6 text-cyan-400/40 mx-auto mb-1.5" />
          <p className="text-xs text-cyan-200/60 font-medium">
            No custom profiles saved yet.
          </p>
          <p className="text-[11px] text-tx-muted mt-0.5">
            Adjust the 10 frequency bands and save your personal acoustic sound curve.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
          {profiles.map((profile) => {
            const isActive = activeProfileId === profile.id;
            const isEditing = editingId === profile.id;

            return (
              <div
                key={profile.id}
                id={`profile-card-${profile.id}`}
                className={cn(
                  "flex items-center justify-between rounded-xl p-2.5 transition border",
                  isActive
                    ? "border-cyan-400 bg-gradient-to-r from-cyan-500/20 via-purple-600/15 to-[#080b1e] text-tx-primary shadow-[0_0_15px_rgba(6,182,212,0.25)]"
                    : "border-cyan-500/15 bg-[#070916]/80 text-cyan-100 hover:border-cyan-500/30 hover:bg-[#0c0f24]"
                )}
              >
                {isEditing ? (
                  <div className="flex items-center gap-1.5 w-full">
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      maxLength={40}
                      autoFocus
                      className="flex-1 rounded border border-cyan-400/40 bg-black/60 px-2 py-1 text-xs text-tx-primary outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveRename(profile.id)}
                      className="p-1 text-cyan-300 hover:text-tx-hover"
                      title="Save name"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="p-1 text-tx-muted hover:text-tx-hover"
                      title="Cancel"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onSelectProfile(profile)}
                      className="flex items-center gap-2 text-left flex-1 min-w-0"
                    >
                      <div
                        className={cn(
                          "flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border",
                          isActive
                            ? "border-cyan-300 bg-cyan-500/30 text-cyan-200"
                            : "border-cyan-500/20 bg-cyan-950/40 text-cyan-400/60"
                        )}
                      >
                        <Sparkles className="h-3 w-3" />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold">{profile.name}</div>
                        <div className="text-[10px] text-cyan-300/45 font-mono">
                          {profile.preamp >= 0 ? `+${profile.preamp.toFixed(1)}` : profile.preamp.toFixed(1)} dB preamp
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-1 ml-2">
                      <button
                        type="button"
                        onClick={() => handleStartRename(profile)}
                        className="p-1 text-tx-muted hover:text-cyan-300 transition"
                        title="Rename profile"
                        aria-label={`Rename ${profile.name}`}
                      >
                        <Edit2 className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProfile(profile.id)}
                        className="p-1 text-tx-muted hover:text-rose-400 transition"
                        title="Delete profile"
                        aria-label={`Delete ${profile.name}`}
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
