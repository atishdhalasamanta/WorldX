"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Share2, Copy, Check, QrCode, Music2 } from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import { useState, useCallback } from "react";
import QRCode from "qrcode";
import { toast } from "sonner";

export interface FusionShareCardProps {
  fusion: {
    id: string;
    name: string;
    description?: string;
    cover_url?: string;
    fusion_type: string;
    match_score: number;
    member_count?: number;
    song_count?: number;
    created_by?: string;
    created_at?: string;
    members?: Array<{
      id: string;
      name: string;
      avatar_url?: string;
    }>;
  };
  onClose?: () => void;
}

export function FusionShareCard({ fusion, onClose }: FusionShareCardProps) {
  const [copied, setCopied] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string | null>(null);

  const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/fusion/${fusion.id}` : "";

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success("Link copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy link");
    }
  }, [shareUrl]);

  const handleNativeShare = useCallback(async () => {
    if (typeof navigator !== "undefined" && typeof (navigator as Navigator & { share?: () => Promise<void> }).share === "function") {
      try {
        await (navigator as Navigator & { share: (data: { title: string; text: string; url: string }) => Promise<void> }).share({
          title: fusion.name,
          text: `Check out ${fusion.name} fusion on TuneX - ${fusion.match_score}% match!`,
          url: shareUrl,
        });
        toast.success("Shared successfully");
      } catch {
        handleCopyLink();
      }
    } else {
      handleCopyLink();
    }
  }, [fusion.name, fusion.match_score, shareUrl, handleCopyLink]);

  const handleQRCode = useCallback(async () => {
    const newShowQR = !showQR;
    setShowQR(newShowQR);
    if (newShowQR && !qrCodeDataUrl) {
      try {
        const dataUrl = await QRCode.toDataURL(shareUrl, {
          width: 256,
          margin: 2,
          color: {
            dark: "#ffe4e6",
            light: "#00000000",
          },
        });
        setQrCodeDataUrl(dataUrl);
      } catch {
        toast.error("Failed to generate QR code");
      }
    }
  }, [showQR, qrCodeDataUrl, shareUrl]);

  const memberNames = fusion.members?.map((m) => m.name).join(", ") || fusion.created_by || "Unknown";

  return (
    <div className="w-full max-w-sm bg-[#0a0508] rounded-2xl border border-violet-500/20 shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="relative flex items-center justify-between p-4 border-b border-violet-500/20">
        <div className="flex items-center gap-3">
          <div className="relative size-12 rounded-xl overflow-hidden bg-[#0f021a] shrink-0">
            {fusion.cover_url ? (
               <SafeImage src={fusion.cover_url} alt={fusion.name} fill className="object-cover" sizes="48px" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-600/20 to-indigo-800/20">
                <Music2 className="w-6 h-6 text-purple-400/40" />
              </div>
            )}
          </div>
          <div>
            <h2 className="text-lg font-bold text-tx-heading">{fusion.name}</h2>
            <p className="text-xs text-violet-300/70">{fusion.fusion_type} Fusion</p>
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="grid size-8 place-items-center rounded-full text-violet-300/70 hover:bg-violet-950/30 hover:text-tx-hover transition"
            aria-label="Close"
          >
            <QrCode className="size-4" />
          </button>
        )}
      </div>

      <div className="relative p-4 space-y-4">
        {/* Fusion Info */}
        <div className="flex items-center gap-3 rounded-xl border border-violet-500/20 bg-[#0f021a]/[0.04] p-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-sm font-semibold text-tx-primary">{fusion.match_score}% Match</span>
            </div>
            <p className="text-xs text-violet-300/70">
              {fusion.song_count ?? 0} songs
            </p>
            <p className="text-xs text-violet-300/50 truncate">
              {memberNames}
            </p>
          </div>
        </div>

        {/* Member Avatars */}
        {fusion.members && fusion.members.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-violet-300/70">Members:</span>
            <div className="flex -space-x-2">
              {fusion.members.slice(0, 5).map((member) => (
                <div
                  key={member.id}
                  className="relative size-8 rounded-full border-2 border-[#0a0508] bg-[#0f021a] overflow-hidden"
                  title={member.name}
                >
                  {member.avatar_url ? (
                     <SafeImage src={member.avatar_url} alt={member.name} fill className="object-cover" sizes="32px" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-violet-300/70">
                      {member.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Copy Link */}
        <button
          onClick={handleCopyLink}
          className="w-full flex items-center gap-3 rounded-xl border border-violet-500/20 bg-[#0f021a]/[0.04] p-3.5 text-left transition hover:border-violet-500/20/20 hover:bg-[#0f021a]/[0.09]"
        >
          <div className="grid size-10 place-items-center rounded-lg bg-gradient-to-br from-violet-500/20 to-cyan-500/20 text-violet-400 border border-violet-500/30 shrink-0">
            {copied ? <Check className="size-5" /> : <Copy className="size-5" />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-tx-primary">Copy Link</p>
            <p className="text-xs text-violet-300/70 truncate">{shareUrl}</p>
          </div>
        </button>

        {/* Native Share */}
        {typeof navigator !== "undefined" && typeof (navigator as Navigator & { share?: () => Promise<void> }).share === "function" && (
          <button
            onClick={handleNativeShare}
            className="w-full flex items-center gap-3 rounded-xl border border-violet-500/20 bg-[#0f021a]/[0.04] p-3.5 text-left transition hover:border-violet-500/20/20 hover:bg-[#0f021a]/[0.09]"
          >
            <div className="grid size-10 place-items-center rounded-lg bg-gradient-to-br from-indigo-500/20 to-violet-500/20 text-indigo-400 border border-indigo-500/30 shrink-0">
              <Share2 className="size-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-tx-primary">Share</p>
              <p className="text-xs text-violet-300/70">Use your device share sheet</p>
            </div>
          </button>
        )}

        {/* QR Code */}
        <button
          onClick={handleQRCode}
          className="w-full flex items-center gap-3 rounded-xl border border-violet-500/20 bg-[#0f021a]/[0.04] p-3.5 text-left transition hover:border-violet-500/20/20 hover:bg-[#0f021a]/[0.09]"
        >
          <div className="grid size-10 place-items-center rounded-lg bg-gradient-to-br from-cyan-500/20 to-cyan-500/20 text-cyan-400 border border-cyan-500/30 shrink-0">
            <QrCode className="size-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-tx-primary">QR Code</p>
            <p className="text-xs text-violet-300/70">Scan to open on another device</p>
          </div>
        </button>

        {/* QR Code Display */}
        <AnimatePresence>
          {showQR && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="rounded-xl border border-violet-500/20 bg-[#0f021a]/[0.04] p-6 flex flex-col items-center gap-3">
                {qrCodeDataUrl ? (
                  <div className="rounded-xl border border-violet-500/20 bg-[#0f021a] p-3">
                    <SafeImage src={qrCodeDataUrl} alt="QR Code" width={128} height={128} className="rounded-lg" />
                  </div>
                ) : (
                  <div className="grid size-32 place-items-center rounded-xl border-2 border-dashed border-violet-500/20/20 bg-[#111A32]/50">
                    <div className="text-center">
                      <QrCode className="size-10 text-violet-300/50 mx-auto mb-1 animate-pulse" />
                      <p className="text-[10px] text-violet-300/70">Generating...</p>
                    </div>
                  </div>
                )}
                <p className="text-[10px] text-violet-300/70 text-center">
                  Scan to open on another device
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

