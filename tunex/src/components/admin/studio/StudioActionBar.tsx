"use client";

import { Button } from "@/components/ui/button";
import { Loader2, Save, Sparkles, ArrowLeft, Download, Clock, History } from "lucide-react";

export interface StudioActionBarProps {
  mode: "create" | "edit";
  isSaving: boolean;
  isPublishing: boolean;
  hasUnsavedChanges: boolean;
  lastSaved: Date | null;
  isFormValid: boolean;
  onSaveDraft: () => void;
  onPublish: () => void;
  onCancel: () => void;
  onSaveAsVersion?: () => void;
  showSaveAsVersion?: boolean;
  showDraftButton?: boolean;
  draftDisabled?: boolean;
  publishDisabled?: boolean;
  publishLabel?: string;
  extraActions?: React.ReactNode;
  versionCount?: number;
}

export function StudioActionBar({
  mode,
  isSaving,
  isPublishing,
  hasUnsavedChanges,
  lastSaved,
  isFormValid,
  onSaveDraft,
  onPublish,
  onCancel,
  onSaveAsVersion,
  showSaveAsVersion = false,
  showDraftButton = true,
  draftDisabled = false,
  publishDisabled = false,
  publishLabel,
  extraActions,
  versionCount,
}: StudioActionBarProps) {
  const defaultPublishLabel = mode === "edit" ? "Update Song" : "Publish Song";
  const label = publishLabel || defaultPublishLabel;

  return (
    <div className="sticky bottom-0 z-20 border-t border-violet-500/20 bg-[#111A32]/90 backdrop-blur-xl">
      <div className="mx-auto max-w-[1600px] px-4 py-3 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs text-violet-300/70">
            {lastSaved && !isSaving && !isPublishing && (
              <>
                <Clock className="size-3" />
                <span>Saved {formatLastSaved(lastSaved)}</span>
              </>
            )}
            {isSaving && (
              <>
                <Loader2 className="size-3 animate-spin" />
                <span>Saving draft...</span>
              </>
            )}
            {hasUnsavedChanges && !isSaving && !isPublishing && (
              <span className="text-red-400">Unsaved changes</span>
            )}
            {versionCount !== undefined && (
              <>
                <History className="size-3" />
                <span>{versionCount} version{versionCount !== 1 ? "s" : ""}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            {extraActions}
            {onSaveAsVersion && showSaveAsVersion && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onSaveAsVersion}
                disabled={isSaving || isPublishing}
                className="h-8 gap-1.5 border border-violet-500/20 bg-violet-950/40 text-violet-200/90 hover:bg-violet-950/30"
              >
                <Download className="size-3" />
                Save as Version
              </Button>
            )}
            {onCancel && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onCancel}
                disabled={isSaving || isPublishing}
                className="h-8 gap-1.5 border border-violet-500/20 bg-violet-950/40 text-violet-200/90 hover:bg-violet-950/30"
              >
                <ArrowLeft className="size-3" />
                Cancel
              </Button>
            )}
            {showDraftButton && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onSaveDraft}
                disabled={isSaving || isPublishing || draftDisabled}
                className="h-8 gap-1.5 border border-violet-500/20 bg-violet-950/40 text-violet-200/90 hover:bg-violet-950/30"
              >
                {isSaving ? (
                  <Loader2 className="size-3 animate-spin" />
                ) : (
                  <Save className="size-3" />
                )}
                Save Draft
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              onClick={onPublish}
              disabled={isSaving || isPublishing || publishDisabled || !isFormValid}
              className="h-8 gap-1.5 bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-600 hover:to-violet-700 text-tx-primary shadow-lg shadow-cyan-500/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isPublishing ? (
                <Loader2 className="size-3 animate-spin" />
              ) : (
                <Sparkles className="size-3" />
              )}
              {label}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function formatLastSaved(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return date.toLocaleTimeString();
}
