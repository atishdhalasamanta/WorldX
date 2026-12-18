"use client";

import { useState } from "react";
import { useStudioDraft, ColorLab, LivePreview, PREVIEW_MODES } from "@/components/studio";

interface StudioShellProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  appearanceDraft?: import("@/components/studio").AppearanceDraft;
  previewProps?: Record<string, unknown>;
  actions?: React.ReactNode;
}

export default function StudioShell({
  title,
  subtitle,
  children,
  appearanceDraft,
  previewProps,
  actions,
}: StudioShellProps) {
  const { draft, updateToken, updateGradient, updateBlend, updateHarmony, reset, applyPreset } = useStudioDraft(appearanceDraft);
  const [previewMode, setPreviewMode] = useState<(typeof PREVIEW_MODES)[number]>("Card");

  return (
    <div className="relative min-h-screen">
      {/* Ambient background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-40 -left-40 size-96 rounded-full bg-violet-600/20 blur-[120px]" />
        <div className="absolute top-1/3 -right-20 size-80 rounded-full bg-cyan-500/15 blur-[100px]" />
        <div className="absolute bottom-20 left-1/3 size-64 rounded-full bg-fuchsia-500/10 blur-[90px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1600px] px-4 py-4 sm:px-6 xl:h-screen xl:overflow-hidden">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-violet-500/15 px-4 py-3 sm:px-6 xl:h-16 xl:py-0">
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-violet-400 sm:text-3xl xl:text-2xl">
              {title}
            </h1>
            {subtitle && <p className="truncate text-xs text-violet-300/70">{subtitle}</p>}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>

        {/* Main Studio */}
        <div className="mt-4 grid gap-4 grid-cols-1 xl:grid-cols-[400px_1fr]">
          {/* Left: Live Preview */}
          <div className="min-h-0 h-full overflow-y-auto no-scrollbar">
            <div className="rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-950/40 to-violet-950/20 p-4 space-y-3">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-cyan-300">Live Preview</h2>
                <div className="flex gap-1 overflow-x-auto">
                  <div className="inline-flex gap-1 p-1 bg-violet-950/30 rounded-xl border border-violet-500/20">
                    {PREVIEW_MODES.map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setPreviewMode(mode)}
                        className={`whitespace-nowrap px-2 py-1 rounded-lg text-[10px] font-medium transition-all duration-200 ${
                          previewMode === mode
                            ? "bg-gradient-to-r from-cyan-500 to-violet-600 text-tx-primary shadow-lg shadow-cyan-500/20"
                            : "text-violet-300/70 hover:text-tx-hover hover:bg-violet-500/10"
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="w-full overflow-hidden rounded-xl border border-violet-500/10 bg-violet-950/20">
                <LivePreview
                  mode={previewMode}
                  draft={draft}
                  {...previewProps}
                />
              </div>
            </div>
          </div>

          {/* Right: Form + Appearance */}
          <div className="min-h-0 h-full space-y-4 overflow-y-auto no-scrollbar">
            {children}

            {/* Visual Design */}
            <ColorLab
              draft={draft}
              onUpdateToken={updateToken}
              onUpdateGradient={updateGradient}
              onUpdateBlend={updateBlend}
              onUpdateHarmony={updateHarmony}
              onReset={reset}
              onApplyPreset={applyPreset}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
