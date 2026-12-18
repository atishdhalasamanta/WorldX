"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ChevronRight,
  Home,
  Copy,
  Check,
  Save,
  X,
  MoreVertical,
  ExternalLink,
  Loader2,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface EditPageHeaderProps {
  breadcrumbs: BreadcrumbItem[];
  title: string;
  subtitle?: string;
  entityId?: string;
  entityType?: string;
  status?: string;
  statusVariant?: "active" | "draft" | "inactive" | "banned" | "published";
  lastUpdated?: string | Date | null;
  isSaving?: boolean;
  onSave?: () => void;
  onCancel?: () => void;
  onDelete?: () => void;
  viewUrl?: string;
  actions?: React.ReactNode;
  hasUnsavedChanges?: boolean;
}

export function EditPageHeader({
  breadcrumbs,
  title,
  subtitle,
  entityId,
  entityType,
  status,
  statusVariant = "active",
  lastUpdated,
  isSaving = false,
  onSave,
  onCancel,
  onDelete,
  viewUrl,
  actions,
}: EditPageHeaderProps) {
  const [copiedId, setCopiedId] = useState(false);

  const handleCopyId = () => {
    if (!entityId) return;
    navigator.clipboard.writeText(entityId);
    setCopiedId(true);
    toast.success("Entity ID copied to clipboard");
    setTimeout(() => setCopiedId(false), 2000);
  };

  const getStatusBadge = () => {
    if (!status) return null;
    const variants = {
      active: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
      published: "border-cyan-500/30 bg-cyan-500/10 text-cyan-300",
      draft: "border-amber-500/30 bg-amber-500/10 text-amber-300",
      inactive: "border-slate-500/30 bg-slate-500/10 text-slate-300",
      banned: "border-red-500/30 bg-red-500/10 text-red-300",
    };
    return (
      <Badge
        variant="outline"
        className={cn(
          "px-2.5 py-0.5 text-xs font-semibold capitalize tracking-wide rounded-full border shadow-sm",
          variants[statusVariant] || variants.active
        )}
      >
        <span className="mr-1.5 size-1.5 rounded-full bg-current inline-block animate-pulse" />
        {status}
      </Badge>
    );
  };

  return (
    <div className="relative mb-6 rounded-2xl border border-violet-500/20 bg-[#070b1e]/90 p-5 backdrop-blur-xl shadow-2xl shadow-cyan-950/20">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="mb-3">
        <ol className="flex flex-wrap items-center gap-1.5 text-xs text-violet-300/60">
          <li className="flex items-center">
            <Link
              href="/admin"
              className="flex items-center gap-1 transition-colors hover:text-cyan-400"
            >
              <Home className="size-3.5 text-cyan-400" />
              <span>Admin</span>
            </Link>
          </li>
          {breadcrumbs.map((crumb, idx) => (
            <li key={idx} className="flex items-center gap-1.5">
              <ChevronRight className="size-3 text-violet-400/40" />
              {crumb.href ? (
                <Link
                  href={crumb.href}
                  className="transition-colors hover:text-cyan-300 hover:underline"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span className="font-medium text-cyan-200">{crumb.label}</span>
              )}
            </li>
          ))}
        </ol>
      </nav>

      {/* Main Header Info & Actions */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-black tracking-tight bg-gradient-to-r from-cyan-400 via-blue-400 to-violet-400 bg-clip-text text-transparent truncate">
              {title}
            </h1>
            {getStatusBadge()}
            {entityType && (
              <span className="rounded-lg border border-violet-500/20 bg-violet-950/30 px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider text-violet-300">
                {entityType}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-violet-300/60">
            {subtitle && <span>{subtitle}</span>}
            {entityId && (
              <button
                type="button"
                onClick={handleCopyId}
                className="group flex items-center gap-1.5 font-mono text-[11px] text-cyan-400/80 hover:text-cyan-300"
                title="Click to copy ID"
              >
                <span>ID: {entityId.length > 18 ? `${entityId.slice(0, 8)}...${entityId.slice(-6)}` : entityId}</span>
                {copiedId ? (
                  <Check className="size-3 text-emerald-400" />
                ) : (
                  <Copy className="size-3 opacity-60 group-hover:opacity-100" />
                )}
              </button>
            )}
            {lastUpdated && (
              <span className="text-violet-300/40">
                Updated: {typeof lastUpdated === "string" ? lastUpdated : new Date(lastUpdated).toLocaleDateString()}
              </span>
            )}
          </div>
        </div>

        {/* Header Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {actions}

          {viewUrl && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => window.open(viewUrl, "_blank", "noopener,noreferrer")}
              className="h-9 gap-1.5 border-violet-500/20 bg-violet-950/30 text-xs text-violet-200 hover:bg-violet-900/40 hover:text-white"
            >
              <ExternalLink className="size-3.5" />
              <span className="hidden sm:inline">View Live</span>
            </Button>
          )}

          {onCancel && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onCancel}
              disabled={isSaving}
              className="h-9 gap-1.5 border-violet-500/20 bg-violet-950/40 text-xs text-violet-200 hover:bg-violet-900/40 hover:text-white"
            >
              <X className="size-3.5" />
              Cancel
            </Button>
          )}

          {onSave && (
            <Button
              type="button"
              size="sm"
              onClick={onSave}
              disabled={isSaving}
              className="h-9 gap-2 bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 px-4 text-xs font-semibold text-white shadow-lg shadow-cyan-500/20 hover:from-cyan-400 hover:via-blue-500 hover:to-violet-500"
            >
              {isSaving ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="size-3.5" />
                  Save Changes
                </>
              )}
            </Button>
          )}

          {(onDelete || viewUrl) && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-9 border-violet-500/20 bg-violet-950/40 text-violet-300 hover:bg-violet-900/40 hover:text-white"
                >
                  <MoreVertical className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-48 border border-violet-500/20 bg-[#090e24] text-slate-100 shadow-2xl backdrop-blur-xl"
              >
                {viewUrl && (
                  <DropdownMenuItem
                    onClick={() => window.open(viewUrl, "_blank")}
                    className="gap-2 text-xs text-cyan-300 hover:bg-cyan-500/10 cursor-pointer"
                  >
                    <ExternalLink className="size-3.5" />
                    Open Live Link
                  </DropdownMenuItem>
                )}
                {entityId && (
                  <DropdownMenuItem
                    onClick={handleCopyId}
                    className="gap-2 text-xs text-violet-200 hover:bg-violet-500/10 cursor-pointer"
                  >
                    <Copy className="size-3.5" />
                    Copy ID
                  </DropdownMenuItem>
                )}
                {onDelete && (
                  <>
                    <DropdownMenuSeparator className="bg-violet-500/20" />
                    <DropdownMenuItem
                      onClick={onDelete}
                      className="gap-2 text-xs text-red-400 hover:bg-red-500/10 cursor-pointer"
                    >
                      <Trash2 className="size-3.5" />
                      Delete Item
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </div>
  );
}

