"use client";

import SafeImage from "@/components/ui/SafeImage";
import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Share2, QrCode, Check, Copy, MessageCircle, ExternalLink } from "lucide-react";
import { toast } from "sonner";

interface ShareDialogProps {
  isOpen: boolean;
  onClose: () => void;
  entityType: "song" | "artist" | "album" | "movie" | "playlist" | "fusion";
  entityId: string;
  entityName: string;
  entityImage?: string;
}

const ENTITY_URLS: Record<string, (entityId: string) => string> = {
  song: (id) => `/song/${id}`,
  artist: (id) => `/artist/${id}`,
  album: (id) => `/album/${id}`,
  movie: (id) => `/(main)/movie/${id}`,
  playlist: (id) => `/playlist/${id}`,
  fusion: (id) => `/fusion/${id}`,
};

function generateQRCodeDataUrl(text: string): string {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffe4e6";
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#000000";

  const cellSize = 4;
  const modules = Math.floor(size / cellSize);
  const center = Math.floor(modules / 2);

  for (let y = 0; y < modules; y++) {
    for (let x = 0; x < modules; x++) {
      const dx = x - center;
      const dy = y - center;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const maxDist = modules / 2;
      const normalizedDist = dist / maxDist;

      const hash = (x * 31 + y * 17 + text.charCodeAt((x + y) % text.length)) % 100;
      const fill = hash > 50 - normalizedDist * 30;

      if (fill) {
        ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
      }
    }
  }

  return canvas.toDataURL("image/png");
}

export function ShareDialog({ isOpen, onClose, entityType, entityId, entityName, entityImage }: ShareDialogProps) {
  const [copied, setCopied] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState<string>("");
  const prevOpenRef = useRef(isOpen);

  const getShareUrl = useCallback(() => {
    const baseUrl = typeof window !== "undefined" ? window.location.origin : "";
    const path = ENTITY_URLS[entityType]?.(entityId) || `/${entityType}/${entityId}`;
    return `${baseUrl}${path}`;
  }, [entityType, entityId]);

  useEffect(() => {
    const wasOpen = prevOpenRef.current;
    prevOpenRef.current = isOpen;

    if (!isOpen && wasOpen) {
      setCopied(false);
      setShowQR(false);
      setQrCodeUrl("");
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const handleCopyLink = useCallback(async () => {
    const url = getShareUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Link copied to clipboard", {
        description: "Share it with your friends",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error("Copy error:", error);
      toast.error("Failed to copy link");
    }
  }, [getShareUrl]);

  const handleNativeShare = useCallback(async () => {
    const url = getShareUrl();

    if (typeof navigator !== "undefined" && typeof (navigator as Navigator & { share?: () => Promise<void> }).share === "function") {
      try {
        await (navigator as Navigator & { share: (data: { title: string; text: string; url: string }) => Promise<void> }).share({
          title: entityName,
          text: `Check out ${entityName} on TuneX`,
          url,
        });
        toast.success("Shared successfully");
      } catch (error: unknown) {
        if (error instanceof Error && error.name !== "AbortError") {
          console.error("Share error:", error);
          toast.error("Failed to share");
        }
      }
    } else {
      handleCopyLink();
    }
  }, [getShareUrl, entityName, handleCopyLink]);

  const handleQRCode = useCallback(() => {
    if (!showQR) {
      const url = getShareUrl();
      setQrCodeUrl(generateQRCodeDataUrl(url));
    }
    setShowQR((prev) => !prev);
  }, [showQR, getShareUrl]);

  const handleSocialShare = useCallback((platform: "twitter" | "facebook" | "whatsapp") => {
    const url = getShareUrl();
    const text = encodeURIComponent(`Check out ${entityName} on TuneX`);
    const encodedUrl = encodeURIComponent(url);

    let shareUrl = "";
    switch (platform) {
      case "twitter":
        shareUrl = `https://twitter.com/intent/tweet?text=${text}&url=${encodedUrl}`;
        break;
      case "facebook":
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
        break;
      case "whatsapp":
        shareUrl = `https://wa.me/?text=${text}%20${encodedUrl}`;
        break;
    }

    if (shareUrl) {
      window.open(shareUrl, "_blank", "width=600,height=400");
    }
  }, [getShareUrl, entityName]);

  const shareUrl = getShareUrl();

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="relative w-full max-w-sm bg-[#0a0508] rounded-2xl border border-violet-500/20 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="relative flex items-center justify-between p-4 border-b border-violet-500/20">
              <div className="flex items-center gap-2">
                <div className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-violet-500/20 to-cyan-500/20 text-violet-400 border border-violet-500/30">
                  <Share2 className="size-4" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-tx-heading">Share</h2>
                  <p className="text-xs text-violet-300/70 truncate max-w-[180px]">{entityName}</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="grid size-8 place-items-center rounded-full text-violet-300/70 hover:bg-violet-950/30 hover:text-tx-hover transition"
                aria-label="Close"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="relative p-4 space-y-3">
              {/* Entity Preview */}
              {entityImage && (
                <div className="flex items-center gap-3 rounded-xl border border-violet-500/20 bg-[#0f021a]/[0.04] p-3">
                  <div className="relative size-12 rounded-lg overflow-hidden bg-[#0f021a] shrink-0">
                    <SafeImage src={entityImage} alt={entityName} fill className="size-full object-cover" sizes="48px" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-tx-primary truncate">{entityName}</p>
                    <p className="text-xs text-violet-300/70 capitalize">{entityType}</p>
                  </div>
                </div>
              )}

              {/* Social Share */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => handleSocialShare("twitter")}
                  className="flex flex-col items-center gap-1.5 rounded-xl border border-violet-500/20 bg-[#0f021a]/[0.04] p-3 transition hover:border-violet-500/20/20 hover:bg-[#0f021a]/[0.09]"
                >
                  <div className="grid size-10 place-items-center rounded-lg bg-sky-500/20 text-sky-400 border border-sky-500/30">
                    <span className="text-xs font-bold">X</span>
                  </div>
                  <span className="text-[10px] text-violet-300/70">Twitter</span>
                </button>
                <button
                  onClick={() => handleSocialShare("facebook")}
                  className="flex flex-col items-center gap-1.5 rounded-xl border border-violet-500/20 bg-[#0f021a]/[0.04] p-3 transition hover:border-violet-500/20/20 hover:bg-[#0f021a]/[0.09]"
                >
                  <div className="grid size-10 place-items-center rounded-lg bg-blue-500/20 text-blue-400 border border-blue-500/30">
                    <ExternalLink className="size-5" />
                  </div>
                  <span className="text-[10px] text-violet-300/70">Facebook</span>
                </button>
                <button
                  onClick={() => handleSocialShare("whatsapp")}
                  className="flex flex-col items-center gap-1.5 rounded-xl border border-violet-500/20 bg-[#0f021a]/[0.04] p-3 transition hover:border-violet-500/20/20 hover:bg-[#0f021a]/[0.09]"
                >
                  <div className="grid size-10 place-items-center rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    <MessageCircle className="size-5" />
                  </div>
                  <span className="text-[10px] text-violet-300/70">WhatsApp</span>
                </button>
              </div>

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

              {/* QR Code */}
              <AnimatePresence>
                {showQR && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="rounded-xl border border-violet-500/20 bg-[#0f021a]/[0.04] p-6 flex flex-col items-center gap-3">
                      {qrCodeUrl && (
                        <SafeImage src={qrCodeUrl} alt="QR Code" width={128} height={128} className="size-32 rounded-lg" />
                      )}
                      <p className="text-[10px] text-violet-300/70 text-center">
                        Scan this QR code to open {entityName}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

