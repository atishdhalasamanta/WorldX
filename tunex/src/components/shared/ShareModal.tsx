"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Share2,
  Copy,
  Check,
  X,
  MessageCircle,
  Send,
  Globe,
  Sparkles,
  Music2,
  Disc3,
  User,
  ListMusic,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";
import SafeImage from "@/components/ui/SafeImage";

export type ShareType = "song" | "album" | "artist" | "playlist";

export interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: ShareType;
  id: string;
  title: string;
  subtitle?: string;
  imageUrl?: string;
  customUrl?: string;
}

export function ShareModal({
  isOpen,
  onClose,
  type,
  id,
  title,
  subtitle,
  imageUrl,
  customUrl,
}: ShareModalProps) {
  const [copied, setCopied] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string | null>(null);
  const [qrGenerating, setQrGenerating] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const getShareUrl = useCallback(() => {
    if (customUrl) return customUrl;
    if (typeof window === "undefined") return "";
    const origin = window.location.origin;
    switch (type) {
      case "song":
        return `${origin}/discover?play=${encodeURIComponent(id)}`;
      case "album":
        return `${origin}/albums/${encodeURIComponent(id)}`;
      case "artist":
        return `${origin}/artists/${encodeURIComponent(id)}`;
      case "playlist":
        return `${origin}/playlists/${encodeURIComponent(id)}`;
      default:
        return `${origin}`;
    }
  }, [customUrl, type, id]);

  const shareUrl = getShareUrl();

  // Generate QR code when showQR is toggled to true
  useEffect(() => {
    if (showQR && !qrCodeDataUrl && shareUrl) {
      let cancelled = false;
      const generateQR = async () => {
        if (cancelled) return;
        setQrGenerating(true);
        // Use a simple QR code generation approach
        try {
          // Use a QR code generation service or library
          // For simplicity, we'll use a canvas-based approach
          const canvas = canvasRef.current;
          if (!canvas) return;

          // Dynamic import of QR code library if available
          let qrcode: { toCanvas: (canvas: HTMLCanvasElement, text: string, options?: { width: number; margin: number; color: { dark: string; light: string } }) => Promise<void> } | null = null;
          try {
            const mod = await import("qrcode");
            qrcode = mod.default || mod;
          } catch {
            // Fallback: use a QR code API
          }

          if (qrcode) {
            await qrcode.toCanvas(canvas, shareUrl, {
              width: 200,
              margin: 2,
              color: { dark: "#06b6d4", light: "#090b18" },
            });
            if (!cancelled) {
              setQrCodeDataUrl(canvas.toDataURL("image/png"));
            }
          } else {
            // Fallback to external QR code API
            const apiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(shareUrl)}&color=06b6d4&bgcolor=02030a`;
            if (!cancelled) {
              setQrCodeDataUrl(apiUrl);
            }
          }
        } catch (error) {
          console.warn("QR code generation failed:", error);
        } finally {
          if (!cancelled) {
            setQrGenerating(false);
          }
        }
      };
      generateQR();
      return () => { cancelled = true; };
    }
  }, [showQR, shareUrl, qrCodeDataUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success("Link copied to clipboard!", {
        description: "You can now paste and share this music link anywhere.",
      });
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error("Failed to copy link");
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${title} — TuneX`,
          text: subtitle ? `Listen to ${title} by ${subtitle} on TuneX!` : `Check out ${title} on TuneX!`,
          url: shareUrl,
        });
        toast.success("Shared successfully!");
      } catch (e: unknown) {
        if ((e as { name?: string }).name !== "AbortError") {
          toast.error("Share action could not be completed");
        }
      }
    } else {
      handleCopy();
    }
  };

  const getShareText = () =>
    encodeURIComponent(`🎶 Listen to "${title}" on TuneX: ${shareUrl}`);

  const TypeIcon = {
    song: Music2,
    album: Disc3,
    artist: User,
    playlist: ListMusic,
  }[type];

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-md"
          />

          {/* Modal Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: "spring", damping: 25, stiffness: 350 }}
            className="relative w-full max-w-md overflow-hidden rounded-[28px] border border-violet-500/30 bg-[#111A32]/95 p-6 shadow-[0_0_50px_rgba(139,92,246,0.3)] backdrop-blur-2xl"
          >
            {/* Top Glow Ambient */}
            <div className="pointer-events-none absolute -top-24 left-1/2 h-40 w-80 -translate-x-1/2 rounded-full bg-cyan-500/20 blur-3xl" />

            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-violet-500/15">
              <div className="flex items-center gap-2.5">
                <div className="grid size-9 place-items-center rounded-xl bg-gradient-to-tr from-cyan-500/20 to-violet-600/30 border border-cyan-500/30 text-cyan-300">
                  <Share2 className="size-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-tx-heading capitalize">
                    Share {type}
                  </h3>
                  <p className="text-xs text-violet-300/60">
                    TuneX Universal Music Link
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="grid size-8 place-items-center rounded-full text-violet-300/60 hover:bg-white/10 hover:text-tx-hover transition"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Item Preview Card */}
            <div className="mt-4 flex items-center gap-3.5 rounded-2xl border border-violet-500/20 bg-white/[0.03] p-3">
              <div className="relative size-14 shrink-0 overflow-hidden rounded-xl border border-violet-500/30 bg-violet-950/60">
                {imageUrl ? (
                  <SafeImage
                    src={imageUrl}
                    alt={title}
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-violet-400">
                    <TypeIcon className="size-6" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-tx-primary">
                  {title}
                </p>
                {subtitle && (
                  <p className="truncate text-xs text-violet-300/65">
                    {subtitle}
                  </p>
                )}
                <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-cyan-400">
                  <Sparkles className="size-3" /> TuneX Platform
                </span>
              </div>
            </div>

            {/* Copy Link Input Bar */}
            <div className="mt-4 space-y-1.5">
              <label className="text-xs font-medium text-violet-200/80">
                Direct Link
              </label>
              <div className="flex items-center gap-2 rounded-xl border border-violet-500/20 bg-black/40 px-3 py-1.5">
                <Globe className="size-4 shrink-0 text-cyan-400" />
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  className="w-full bg-transparent text-xs text-violet-200 font-mono focus:outline-none select-all"
                />
                <button
                  type="button"
                  onClick={handleCopy}
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    copied
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                      : "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-500/30"
                  }`}
                >
                  {copied ? (
                    <>
                      <Check className="size-3.5" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="size-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Quick Share Buttons */}
            <div className="mt-5">
              <p className="text-xs font-medium text-violet-300/70 mb-2.5">
                Quick Share
              </p>
              <div className="grid grid-cols-4 gap-2">
                {/* WhatsApp */}
                <a
                  href={`https://api.whatsapp.com/send?text=${getShareText()}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center justify-center gap-1 rounded-xl border border-emerald-500/20 bg-emerald-500/10 py-2.5 text-emerald-400 hover:bg-emerald-500/20 transition group"
                >
                  <MessageCircle className="size-5 transition-transform group-hover:scale-110" />
                  <span className="text-[10px] font-medium">WhatsApp</span>
                </a>

                {/* X / Twitter */}
                <a
                  href={`https://twitter.com/intent/tweet?text=${getShareText()}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center justify-center gap-1 rounded-xl border border-sky-500/20 bg-sky-500/10 py-2.5 text-sky-400 hover:bg-sky-500/20 transition group"
                >
                  <svg className="size-5 transition-transform group-hover:scale-110 fill-current" viewBox="0 0 24 24">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                  <span className="text-[10px] font-medium">X (Twitter)</span>
                </a>

                {/* Telegram */}
                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(title)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center justify-center gap-1 rounded-xl border border-blue-500/20 bg-blue-500/10 py-2.5 text-blue-400 hover:bg-blue-500/20 transition group"
                >
                  <Send className="size-5 transition-transform group-hover:scale-110" />
                  <span className="text-[10px] font-medium">Telegram</span>
                </a>

                {/* Native Share */}
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="flex flex-col items-center justify-center gap-1 rounded-xl border border-violet-500/20 bg-violet-500/10 py-2.5 text-violet-300 hover:bg-violet-500/20 transition group"
                >
                  <Share2 className="size-5 transition-transform group-hover:scale-110" />
                  <span className="text-[10px] font-medium">More</span>
                </button>
              </div>
            </div>

            {/* QR Code Section */}
            <div className="mt-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-medium text-violet-300/70">QR Code</p>
                <button
                  type="button"
                  onClick={() => setShowQR((prev) => !prev)}
                  className={showQR
                    ? "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-medium transition-all bg-violet-500/20 text-violet-300 border border-violet-500/30"
                    : "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-medium transition-all bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 hover:bg-cyan-500/20"
                  }
                >
                  <Smartphone className="size-3" />
                  <span>{showQR ? "Hide" : "Show"} QR</span>
                </button>
              </div>
              {showQR && (
                <div className="flex flex-col items-center gap-3 rounded-xl border border-cyan-500/20 bg-black/30 p-4">
                  {qrGenerating ? (
                    <div className="flex flex-col items-center gap-2 text-cyan-400/70">
                      <div className="size-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
                      <span className="text-xs">Generating QR code...</span>
                    </div>
                  ) : qrCodeDataUrl ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={qrCodeDataUrl}
                        alt={`QR code for ${title}`}
                        className="size-48 rounded-lg bg-white/5"
                      />
                      <p className="text-[10px] text-violet-300/60 text-center max-w-xs">
                        Scan with your phone to open &ldquo;{title}&rdquo; on TuneX
                      </p>
                      <a
                        href={qrCodeDataUrl}
                        download={`tunex-${type}-${id}.png`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 text-xs font-semibold hover:bg-cyan-500/30 transition"
                      >
                        <Copy className="size-3" />
                        <span>Download QR</span>
                      </a>
                    </>
                  ) : (
                    <p className="text-xs text-red-400/80">Failed to generate QR code</p>
                  )}
                  <canvas ref={canvasRef} className="hidden" width="200" height="200" />
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="mt-5 pt-3 border-t border-violet-500/10 text-center">
              <span className="text-[11px] text-violet-300/50">
                TuneX Music • Powered by WorldX Team
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
