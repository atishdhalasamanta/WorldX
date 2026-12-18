"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { AdminConfirmDialog } from "@/app/admin/components/AdminConfirmDialog";
import {
  CREDIT_ROLE_CATEGORIES,
  CREDIT_SOURCES,
  getCreditRoleMeta,
  getCreditSourceLabel,
  type CreditRoleCategory,
  type CreditVerificationStatus,
} from "@/lib/credits/types";
import {
  bulkEditSongCredits,
  type AdminArtistDirectoryItem,
  type BulkCreditOperation,
} from "@/app/admin/actions/song-credits";
import { ArtistCreditLinker } from "./ArtistCreditLinker";
import { cn } from "@/lib/utils";

interface BulkCreditsDialogProps {
  open: boolean;
  selectedSongIds: string[];
  selectedSongTitles: string[];
  artists: AdminArtistDirectoryItem[];
  onClose: () => void;
  onCompleted: () => void;
  onArtistCreated?: (artist: AdminArtistDirectoryItem) => void;
}

type BulkMode =
  | "add_credit"
  | "verify_and_attribute"
  | "reassign_role"
  | "remove_credits";

export function BulkCreditsDialog({
  open,
  selectedSongIds,
  selectedSongTitles,
  artists,
  onClose,
  onCompleted,
  onArtistCreated,
}: BulkCreditsDialogProps) {
  const [mode, setMode] = useState<BulkMode>("add_credit");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Add credit state
  const [addRole, setAddRole] = useState<CreditRoleCategory>("composer");
  const [addOfficialRole, setAddOfficialRole] = useState("Composer");
  const [addOfficialTouched, setAddOfficialTouched] = useState(false);
  const [addName, setAddName] = useState("");
  const [addArtistId, setAddArtistId] = useState<string | null>(null);
  const [addAllowUnlinked, setAddAllowUnlinked] = useState(false);
  const [addSource, setAddSource] = useState("official_label");
  const [addSourceUrl, setAddSourceUrl] = useState("");
  const [addStatus, setAddStatus] =
    useState<CreditVerificationStatus>("verified");
  const [addNotes, setAddNotes] = useState("");

  // Verify & attribute state
  const [verifyTargetRole, setVerifyTargetRole] = useState<
    "all" | CreditRoleCategory
  >("all");
  const [verifyStatus, setVerifyStatus] =
    useState<CreditVerificationStatus>("verified");
  const [overwriteSource, setOverwriteSource] = useState(false);
  const [verifySource, setVerifySource] = useState("official_label");
  const [verifySourceUrl, setVerifySourceUrl] = useState("");

  // Reassign role state
  const [reassignName, setReassignName] = useState("");
  const [reassignArtistId, setReassignArtistId] = useState<string | null>(null);
  const [reassignAllowUnlinked, setReassignAllowUnlinked] = useState(false);
  const [reassignFromRole, setReassignFromRole] = useState<
    "all" | CreditRoleCategory
  >("singer");
  const [reassignToRole, setReassignToRole] =
    useState<CreditRoleCategory>("composer");
  const [reassignToOfficial, setReassignToOfficial] = useState("Composer");
  const [reassignToOfficialTouched, setReassignToOfficialTouched] =
    useState(false);
  const [reassignStatus, setReassignStatus] =
    useState<CreditVerificationStatus>("verified");
  const [reassignSource, setReassignSource] = useState("official_label");

  // Remove credits state
  const [removeName, setRemoveName] = useState("");
  const [removeArtistId, setRemoveArtistId] = useState<string | null>(null);
  const [removeAllowUnlinked, setRemoveAllowUnlinked] = useState(false);
  const [removeRole, setRemoveRole] = useState<"all" | CreditRoleCategory>(
    "all",
  );

  const handleDialogOpenChange = (next: boolean) => {
    if (!next) {
      setConfirmOpen(false);
      setIsSubmitting(false);
      onClose();
    }
  };

  const buildOperation = (): BulkCreditOperation | null => {
    if (mode === "add_credit") {
      if (!addName.trim()) {
        toast.error("Please enter or select a contributor name");
        return null;
      }
      return {
        mode: "add_credit",
        songIds: selectedSongIds,
        credit: {
          artist_id: addArtistId,
          contributor_name: addName.trim(),
          role_category: addRole,
          official_role:
            addOfficialRole.trim() || getCreditRoleMeta(addRole).label,
          source: addSource,
          source_url: addSourceUrl.trim() || null,
          verification_status: addStatus,
          notes: addNotes.trim() || null,
          allowUnlinked: addAllowUnlinked,
        },
      };
    }

    if (mode === "verify_and_attribute") {
      return {
        mode: "verify_and_attribute",
        songIds: selectedSongIds,
        targetRoleCategory: verifyTargetRole,
        verification_status: verifyStatus,
        source: overwriteSource ? verifySource : undefined,
        source_url: overwriteSource ? verifySourceUrl.trim() || null : undefined,
        overwriteSource,
      };
    }

    if (mode === "reassign_role") {
      if (!reassignArtistId && !reassignName.trim()) {
        toast.error(
          "Select or enter the contributor whose role should be reassigned",
        );
        return null;
      }
      return {
        mode: "reassign_role",
        songIds: selectedSongIds,
        matchArtistId: reassignArtistId,
        matchContributorName: reassignName.trim() || null,
        fromRoleCategory: reassignFromRole,
        toRoleCategory: reassignToRole,
        toOfficialRole:
          reassignToOfficial.trim() || getCreditRoleMeta(reassignToRole).label,
        verification_status: reassignStatus,
        source: reassignSource,
      };
    }

    if (!removeArtistId && !removeName.trim() && removeRole === "all") {
      toast.error(
        "Specify a contributor and/or a specific role category before removing credits",
      );
      return null;
    }

    return {
      mode: "remove_credits",
      songIds: selectedSongIds,
      matchArtistId: removeArtistId,
      matchContributorName: removeName.trim() || null,
      roleCategory: removeRole,
    };
  };

  const getConfirmationSummary = (): string => {
    const count = selectedSongIds.length;
    if (mode === "add_credit") {
      return `Add "${addName.trim()}" as ${addOfficialRole.trim() || getCreditRoleMeta(addRole).label} (${getCreditSourceLabel(addSource)}, ${addStatus}) to ${count} selected song${count === 1 ? "" : "s"}. Songs that already have this contributor in ${getCreditRoleMeta(addRole).label} will be skipped automatically to prevent duplicates.`;
    }
    if (mode === "verify_and_attribute") {
      const roleText =
        verifyTargetRole === "all"
          ? "all existing credit roles"
          : `${getCreditRoleMeta(verifyTargetRole).label} credits`;
      return `Set ${roleText} to "${verifyStatus}"${overwriteSource ? ` and attribute source "${getCreditSourceLabel(verifySource)}"` : ""} across ${count} selected song${count === 1 ? "" : "s"}.`;
    }
    if (mode === "reassign_role") {
      const targetText = reassignName.trim() || "selected contributor";
      const fromText =
        reassignFromRole === "all"
          ? "any role"
          : getCreditRoleMeta(reassignFromRole).label;
      return `Reassign "${targetText}" from ${fromText} to ${reassignToOfficial.trim() || getCreditRoleMeta(reassignToRole).label} across ${count} selected song${count === 1 ? "" : "s"}, updating song_credits, song_artists, and songs metadata.`;
    }
    const targetText = removeName.trim()
      ? `"${removeName.trim()}"`
      : "all contributors";
    const roleText =
      removeRole === "all" ? "all roles" : getCreditRoleMeta(removeRole).label;
    return `Remove ${targetText} (${roleText}) across ${count} selected song${count === 1 ? "" : "s"}. This updates song_credits and song_artists immediately.`;
  };

  const handleRequestConfirm = () => {
    const op = buildOperation();
    if (!op) return;
    setConfirmOpen(true);
  };

  const handleExecute = async () => {
    const op = buildOperation();
    if (!op) return;

    setIsSubmitting(true);
    try {
      const res = await bulkEditSongCredits(op);
      setConfirmOpen(false);

      if (!res.success) {
        toast.error(res.error || "Bulk credit edit failed");
        return;
      }

      const parts = [
        `${res.updatedSongs}/${res.processedSongs} songs updated`,
        `${res.creditsAffected} credit records affected`,
      ];
      if (res.skippedDuplicates > 0) {
        parts.push(`${res.skippedDuplicates} duplicates skipped`);
      }
      if (res.errors.length > 0) {
        toast.warning(`${parts.join(" • ")} (${res.errors.length} warnings)`);
      } else {
        toast.success(parts.join(" • "));
      }

      onCompleted();
      onClose();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Bulk credit edit failed",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const modeTabs: Array<{
    key: BulkMode;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { key: "add_credit", label: "Add Credit", icon: Plus },
    { key: "verify_and_attribute", label: "Verify & Source", icon: ShieldCheck },
    { key: "reassign_role", label: "Reassign Role", icon: RefreshCw },
    { key: "remove_credits", label: "Remove Credits", icon: Trash2 },
  ];

  return (
    <>
      <Dialog open={open} onOpenChange={handleDialogOpenChange}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-hidden flex flex-col bg-[#0B1020]/95 border-[#263451] text-slate-100 backdrop-blur-2xl p-0 shadow-2xl shadow-cyan-950/50">
          <DialogHeader className="px-6 pt-5 pb-4 border-b border-[#263451] bg-[#111A32]/70 shrink-0">
            <DialogTitle className="text-base font-bold text-white flex items-center gap-2">
              <Layers className="size-4 text-cyan-400" />
              <span>Bulk Credit Editor</span>
              <Badge className="bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 text-[11px]">
                {selectedSongIds.length} Tracks Selected
              </Badge>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400 truncate">
              Selected: {selectedSongTitles.slice(0, 4).join(", ")}
              {selectedSongTitles.length > 4
                ? ` +${selectedSongTitles.length - 4} more`
                : ""}
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {/* Operation Mode Selector */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {modeTabs.map((tab) => {
                const Icon = tab.icon;
                const active = mode === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setMode(tab.key)}
                    className={cn(
                      "flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-all",
                      active
                        ? "border-cyan-400/60 bg-cyan-500/15 text-cyan-200 shadow-[0_0_15px_rgba(6,182,212,0.18)]"
                        : "border-[#263451] bg-[#111A32]/60 text-slate-400 hover:text-slate-200",
                    )}
                  >
                    <Icon className="size-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {mode === "add_credit" && (
              <div className="space-y-4 rounded-2xl border border-[#263451] bg-[#111A32]/50 p-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-[11px] text-slate-300">
                      Role Category
                    </Label>
                    <Select
                      value={addRole}
                      onValueChange={(val) => {
                        const r = val as CreditRoleCategory;
                        setAddRole(r);
                        if (!addOfficialTouched) {
                          setAddOfficialRole(getCreditRoleMeta(r).label);
                        }
                      }}
                    >
                      <SelectTrigger className="h-9 bg-[#080B16]/90 border-[#263451] text-xs text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-[#0D1224] border-[#263451] text-xs text-slate-100">
                        {CREDIT_ROLE_CATEGORIES.map((r) => (
                          <SelectItem key={r.value} value={r.value}>
                            {r.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[11px] text-slate-300">
                      Official Role Title
                    </Label>
                    <Input
                      value={addOfficialRole}
                      onChange={(e) => {
                        setAddOfficialRole(e.target.value);
                        setAddOfficialTouched(true);
                      }}
                      placeholder="e.g. Music Composer, Playback Singer"
                      className="h-9 bg-[#080B16]/90 border-[#263451] text-xs text-white"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[11px] text-slate-300">
                    Contributor / Artist
                  </Label>
                  <ArtistCreditLinker
                    artists={artists}
                    contributorName={addName}
                    selectedArtistId={addArtistId}
                    allowUnlinked={addAllowUnlinked}
                    onArtistCreated={onArtistCreated}
                    onChange={(next) => {
                      setAddName(next.contributorName);
                      setAddArtistId(next.artistId);
                      setAddAllowUnlinked(next.allowUnlinked);
                    }}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-[11px] text-slate-300">Source</Label>
                    <Select value={addSource} onValueChange={setAddSource}>
                      <SelectTrigger className="h-9 bg-[#080B16]/90 border-[#263451] text-xs text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-[#0D1224] border-[#263451] text-xs text-slate-100">
                        {CREDIT_SOURCES.map((s) => (
                          <SelectItem key={s.value} value={s.value}>
                            {s.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[11px] text-slate-300">
                      Verification Status
                    </Label>
                    <Select
                      value={addStatus}
                      onValueChange={(val) =>
                        setAddStatus(val as CreditVerificationStatus)
                      }
                    >
                      <SelectTrigger className="h-9 bg-[#080B16]/90 border-[#263451] text-xs text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-[#0D1224] border-[#263451] text-xs text-slate-100">
                        <SelectItem value="verified">Verified</SelectItem>
                        <SelectItem value="pending_review">
                          Pending Review
                        </SelectItem>
                        <SelectItem value="unverified">Unverified</SelectItem>
                        <SelectItem value="disputed">Disputed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[11px] text-slate-300">
                      Source URL (Optional)
                    </Label>
                    <Input
                      value={addSourceUrl}
                      onChange={(e) => setAddSourceUrl(e.target.value)}
                      placeholder="https://..."
                      className="h-9 bg-[#080B16]/90 border-[#263451] text-xs text-white"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[11px] text-slate-300">
                    Notes (Optional)
                  </Label>
                  <Input
                    value={addNotes}
                    onChange={(e) => setAddNotes(e.target.value)}
                    placeholder="Editorial verification note..."
                    className="h-9 bg-[#080B16]/90 border-[#263451] text-xs text-white"
                  />
                </div>
              </div>
            )}

            {mode === "verify_and_attribute" && (
              <div className="space-y-4 rounded-2xl border border-[#263451] bg-[#111A32]/50 p-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-[11px] text-slate-300">
                      Target Credit Roles
                    </Label>
                    <Select
                      value={verifyTargetRole}
                      onValueChange={(val) =>
                        setVerifyTargetRole(val as "all" | CreditRoleCategory)
                      }
                    >
                      <SelectTrigger className="h-9 bg-[#080B16]/90 border-[#263451] text-xs text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-[#0D1224] border-[#263451] text-xs text-slate-100">
                        <SelectItem value="all">All Existing Credits</SelectItem>
                        {CREDIT_ROLE_CATEGORIES.map((r) => (
                          <SelectItem key={r.value} value={r.value}>
                            {r.pluralLabel} Only
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[11px] text-slate-300">
                      New Verification Status
                    </Label>
                    <Select
                      value={verifyStatus}
                      onValueChange={(val) =>
                        setVerifyStatus(val as CreditVerificationStatus)
                      }
                    >
                      <SelectTrigger className="h-9 bg-[#080B16]/90 border-[#263451] text-xs text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-[#0D1224] border-[#263451] text-xs text-slate-100">
                        <SelectItem value="verified">Verified</SelectItem>
                        <SelectItem value="pending_review">
                          Pending Review
                        </SelectItem>
                        <SelectItem value="unverified">Unverified</SelectItem>
                        <SelectItem value="disputed">Disputed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-[#263451] bg-[#080B16]/60 px-3 py-2.5">
                  <div>
                    <p className="text-xs font-medium text-slate-200">
                      Update Source Attribution
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Replace the source field on matching credits across selected songs
                    </p>
                  </div>
                  <Switch
                    checked={overwriteSource}
                    onCheckedChange={setOverwriteSource}
                  />
                </div>

                {overwriteSource && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-[11px] text-slate-300">
                        Source
                      </Label>
                      <Select
                        value={verifySource}
                        onValueChange={setVerifySource}
                      >
                        <SelectTrigger className="h-9 bg-[#080B16]/90 border-[#263451] text-xs text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-[#0D1224] border-[#263451] text-xs text-slate-100">
                          {CREDIT_SOURCES.map((s) => (
                            <SelectItem key={s.value} value={s.value}>
                              {s.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-[11px] text-slate-300">
                        Source URL (Optional)
                      </Label>
                      <Input
                        value={verifySourceUrl}
                        onChange={(e) => setVerifySourceUrl(e.target.value)}
                        placeholder="https://..."
                        className="h-9 bg-[#080B16]/90 border-[#263451] text-xs text-white"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {mode === "reassign_role" && (
              <div className="space-y-4 rounded-2xl border border-[#263451] bg-[#111A32]/50 p-4">
                <div className="space-y-1.5">
                  <Label className="text-[11px] text-slate-300">
                    Contributor to Reassign
                  </Label>
                  <ArtistCreditLinker
                    artists={artists}
                    contributorName={reassignName}
                    selectedArtistId={reassignArtistId}
                    allowUnlinked={reassignAllowUnlinked}
                    onArtistCreated={onArtistCreated}
                    onChange={(next) => {
                      setReassignName(next.contributorName);
                      setReassignArtistId(next.artistId);
                      setReassignAllowUnlinked(next.allowUnlinked);
                    }}
                    placeholder="Select contributor (e.g. Shashwat Sachdev, Irshad Kamil)..."
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-[11px] text-slate-300">
                      Current Role
                    </Label>
                    <Select
                      value={reassignFromRole}
                      onValueChange={(val) =>
                        setReassignFromRole(val as "all" | CreditRoleCategory)
                      }
                    >
                      <SelectTrigger className="h-9 bg-[#080B16]/90 border-[#263451] text-xs text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-[#0D1224] border-[#263451] text-xs text-slate-100">
                        <SelectItem value="all">Any Role</SelectItem>
                        {CREDIT_ROLE_CATEGORIES.map((r) => (
                          <SelectItem key={r.value} value={r.value}>
                            {r.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[11px] text-slate-300">
                      New Role Category
                    </Label>
                    <Select
                      value={reassignToRole}
                      onValueChange={(val) => {
                        const r = val as CreditRoleCategory;
                        setReassignToRole(r);
                        if (!reassignToOfficialTouched) {
                          setReassignToOfficial(getCreditRoleMeta(r).label);
                        }
                      }}
                    >
                      <SelectTrigger className="h-9 bg-[#080B16]/90 border-[#263451] text-xs text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-[#0D1224] border-[#263451] text-xs text-slate-100">
                        {CREDIT_ROLE_CATEGORIES.map((r) => (
                          <SelectItem key={r.value} value={r.value}>
                            {r.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[11px] text-slate-300">
                      Official Role Label
                    </Label>
                    <Input
                      value={reassignToOfficial}
                      onChange={(e) => {
                        setReassignToOfficial(e.target.value);
                        setReassignToOfficialTouched(true);
                      }}
                      className="h-9 bg-[#080B16]/90 border-[#263451] text-xs text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-[11px] text-slate-300">Source</Label>
                    <Select
                      value={reassignSource}
                      onValueChange={setReassignSource}
                    >
                      <SelectTrigger className="h-9 bg-[#080B16]/90 border-[#263451] text-xs text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-[#0D1224] border-[#263451] text-xs text-slate-100">
                        {CREDIT_SOURCES.map((s) => (
                          <SelectItem key={s.value} value={s.value}>
                            {s.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[11px] text-slate-300">
                      Verification Status
                    </Label>
                    <Select
                      value={reassignStatus}
                      onValueChange={(val) =>
                        setReassignStatus(val as CreditVerificationStatus)
                      }
                    >
                      <SelectTrigger className="h-9 bg-[#080B16]/90 border-[#263451] text-xs text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-[#0D1224] border-[#263451] text-xs text-slate-100">
                        <SelectItem value="verified">Verified</SelectItem>
                        <SelectItem value="pending_review">
                          Pending Review
                        </SelectItem>
                        <SelectItem value="unverified">Unverified</SelectItem>
                        <SelectItem value="disputed">Disputed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            )}

            {mode === "remove_credits" && (
              <div className="space-y-4 rounded-2xl border border-rose-500/30 bg-rose-950/15 p-4">
                <div className="space-y-1.5">
                  <Label className="text-[11px] text-slate-300">
                    Contributor to Remove (Optional if filtering by Role)
                  </Label>
                  <ArtistCreditLinker
                    artists={artists}
                    contributorName={removeName}
                    selectedArtistId={removeArtistId}
                    allowUnlinked={removeAllowUnlinked}
                    onArtistCreated={onArtistCreated}
                    onChange={(next) => {
                      setRemoveName(next.contributorName);
                      setRemoveArtistId(next.artistId);
                      setRemoveAllowUnlinked(next.allowUnlinked);
                    }}
                    placeholder="Leave blank to remove all contributors in the chosen role..."
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[11px] text-slate-300">
                    Role Category Filter
                  </Label>
                  <Select
                    value={removeRole}
                    onValueChange={(val) =>
                      setRemoveRole(val as "all" | CreditRoleCategory)
                    }
                  >
                    <SelectTrigger className="h-9 bg-[#080B16]/90 border-[#263451] text-xs text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-[#0D1224] border-[#263451] text-xs text-slate-100">
                      <SelectItem value="all">
                        All Roles for Selected Contributor
                      </SelectItem>
                      {CREDIT_ROLE_CATEGORIES.map((r) => (
                        <SelectItem key={r.value} value={r.value}>
                          {r.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="px-6 py-4 border-t border-[#263451] bg-[#111A32]/70 shrink-0">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="border-[#263451] bg-transparent text-slate-300 hover:bg-[#17213B]"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleRequestConfirm}
              className={cn(
                "font-semibold text-xs",
                mode === "remove_credits"
                  ? "bg-rose-600 hover:bg-rose-500 text-white"
                  : "bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white",
              )}
            >
              {isSubmitting ? (
                <Loader2 className="size-3.5 mr-1.5 animate-spin" />
              ) : (
                <CheckCircle2 className="size-3.5 mr-1.5" />
              )}
              Review & Confirm Bulk Edit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AdminConfirmDialog
        open={confirmOpen}
        onClose={() => !isSubmitting && setConfirmOpen(false)}
        onConfirm={handleExecute}
        title={`Confirm Bulk Credit Edit (${selectedSongIds.length} Tracks)`}
        description={getConfirmationSummary()}
        confirmLabel="Apply Changes to Supabase"
        variant={mode === "remove_credits" ? "destructive" : "default"}
        loading={isSubmitting}
      />
    </>
  );
}
