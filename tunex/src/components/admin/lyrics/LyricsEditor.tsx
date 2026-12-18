"use client";

import React, { useState, useCallback, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Type,
  Trash2,
  Languages,
  Copy,
  Check,
  AlignLeft,
  Music2,
  Eye,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export interface LyricsEditorProps {
  value: string;
  onChange: (value: string) => void;
  translationValue?: string;
  onTranslationChange?: (trans: string) => void;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  maxLength?: number;
  className?: string;
}

export function LyricsEditor({
  value,
  onChange,
  translationValue = "",
  onTranslationChange,
  label = "Song Lyrics",
  placeholder = "Paste or type synced song lyrics here...",
  disabled = false,
  maxLength = 15000,
  className = "",
}: LyricsEditorProps) {
  const [localValue, setLocalValue] = useState(value);
  const [localTrans, setLocalTrans] = useState(translationValue);
  const [activeTab, setActiveTab] = useState<"lyrics" | "translation" | "preview">("lyrics");
  const [copied, setCopied] = useState(false);

  // Sync if external props change
  React.useEffect(() => {
    setTimeout(() => setLocalValue(value), 0);
  }, [value]);

  React.useEffect(() => {
    setTimeout(() => setLocalTrans(translationValue), 0);
  }, [translationValue]);

  const characterCount = localValue.length;
  const wordCount = useMemo(() => {
    const trimmed = localValue.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  }, [localValue]);

  const lines = useMemo(() => {
    if (!localValue.trim()) return [];
    return localValue.split("\n");
  }, [localValue]);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const next = e.target.value;
      if (next.length <= maxLength) {
        setLocalValue(next);
        onChange(next);
      }
    },
    [onChange, maxLength]
  );

  const handleTransChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const next = e.target.value;
      setLocalTrans(next);
      onTranslationChange?.(next);
    },
    [onTranslationChange]
  );

  const handleClear = useCallback(() => {
    setLocalValue("");
    onChange("");
    toast.info("Lyrics cleared");
  }, [onChange]);

  const handleCopy = useCallback(() => {
    if (!localValue) return;
    navigator.clipboard.writeText(localValue);
    setCopied(true);
    toast.success("Lyrics copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  }, [localValue]);

  const handleTrimSpacing = useCallback(() => {
    const cleaned = localValue
      .split("\n")
      .map((l) => l.trimEnd())
      .filter((l, idx, arr) => !(l === "" && arr[idx - 1] === ""))
      .join("\n");
    setLocalValue(cleaned);
    onChange(cleaned);
    toast.success("Excess blank lines removed");
  }, [localValue, onChange]);

  return (
    <div
      className={cn(
        "rounded-2xl border border-violet-500/20 bg-[#080d22]/90 p-5 backdrop-blur-xl shadow-xl space-y-4",
        className
      )}
    >
      {/* Editor Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-violet-500/15 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="grid size-9 place-items-center rounded-xl bg-cyan-500/10 border border-cyan-500/25 text-cyan-400">
            <Type className="size-4" />
          </div>
          <div>
            <Label className="text-sm font-bold text-white flex items-center gap-2">
              {label}
              <span className="text-[10px] text-cyan-300 font-mono font-normal">
                TuneX Lyric Studio
              </span>
            </Label>
            <p className="text-[11px] text-violet-300/50">
              Karaoke formatting, synchronized verses, and multilingual translations
            </p>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex items-center gap-1.5">
          {localValue && (
            <>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleCopy}
                className="h-8 gap-1.5 text-xs text-violet-300 hover:text-cyan-300 hover:bg-violet-900/30"
              >
                {copied ? <Check className="size-3 text-emerald-400" /> : <Copy className="size-3" />}
                <span className="hidden sm:inline">Copy</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleTrimSpacing}
                className="h-8 gap-1.5 text-xs text-violet-300 hover:text-cyan-300 hover:bg-violet-900/30"
                title="Format whitespace and blank lines"
              >
                <AlignLeft className="size-3" />
                <span className="hidden sm:inline">Clean Lines</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClear}
                disabled={disabled}
                className="h-8 gap-1.5 text-xs text-red-400 hover:text-red-300 hover:bg-red-500/10"
              >
                <Trash2 className="size-3" />
                <span className="hidden sm:inline">Clear</span>
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as "lyrics" | "translation" | "preview")}
        className="w-full"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <TabsList className="h-9 bg-violet-950/40 border border-violet-500/20 p-0.5 rounded-xl">
            <TabsTrigger
              value="lyrics"
              className="text-xs data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-300 rounded-lg gap-1.5"
            >
              <Type className="size-3" />
              Primary Lyrics
            </TabsTrigger>
            <TabsTrigger
              value="translation"
              className="text-xs data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-300 rounded-lg gap-1.5"
            >
              <Languages className="size-3" />
              Translation
            </TabsTrigger>
            <TabsTrigger
              value="preview"
              className="text-xs data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-300 rounded-lg gap-1.5"
            >
              <Eye className="size-3" />
              Live Preview
            </TabsTrigger>
          </TabsList>

          {/* Stats Badges */}
          <div className="flex items-center gap-2 text-[10px] text-violet-300/60 font-mono">
            <span className="rounded-md bg-violet-950/50 border border-violet-500/20 px-2 py-0.5">
              {lines.length} lines
            </span>
            <span className="rounded-md bg-violet-950/50 border border-violet-500/20 px-2 py-0.5">
              {wordCount} words
            </span>
            <span className="tabular-nums">
              {characterCount}/{maxLength}
            </span>
          </div>
        </div>

        {/* Tab 1: Primary Lyrics */}
        <TabsContent value="lyrics" className="focus:outline-none space-y-2 mt-0">
          <div className="relative rounded-xl border border-violet-500/25 bg-[#050818] overflow-hidden focus-within:border-cyan-400">
            <Textarea
              value={localValue}
              onChange={handleChange}
              placeholder={placeholder}
              disabled={disabled}
              className="min-h-[260px] border-0 bg-transparent p-4 text-xs sm:text-sm text-slate-100 placeholder:text-violet-400/40 focus-visible:ring-0 resize-y font-mono leading-relaxed"
            />
            {!localValue && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-violet-400/30">
                <Music2 className="size-10 mb-2 opacity-50" />
                <p className="text-xs font-sans">Type or paste lyrics line-by-line</p>
                <p className="text-[10px] text-violet-300/30 font-sans mt-0.5">
                  Blank lines will be recognized as verse separators
                </p>
              </div>
            )}
          </div>
        </TabsContent>

        {/* Tab 2: Translation */}
        <TabsContent value="translation" className="focus:outline-none space-y-2 mt-0">
          <div className="relative rounded-xl border border-violet-500/25 bg-[#050818] overflow-hidden focus-within:border-cyan-400">
            <Textarea
              value={localTrans}
              onChange={handleTransChange}
              placeholder="English translation or localized meaning of the lyrics..."
              disabled={disabled}
              className="min-h-[260px] border-0 bg-transparent p-4 text-xs sm:text-sm text-slate-100 placeholder:text-violet-400/40 focus-visible:ring-0 resize-y font-mono leading-relaxed"
            />
            {!localTrans && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-violet-400/30">
                <Languages className="size-10 mb-2 opacity-50" />
                <p className="text-xs font-sans">No translation added yet</p>
                <p className="text-[10px] text-violet-300/30 font-sans mt-0.5">
                  Listeners can toggle this translation while streaming
                </p>
              </div>
            )}
          </div>
        </TabsContent>

        {/* Tab 3: Live Preview */}
        <TabsContent value="preview" className="focus:outline-none mt-0">
          <div className="rounded-xl border border-violet-500/25 bg-gradient-to-b from-[#060a1d] to-[#040612] p-5 max-h-[300px] overflow-y-auto">
            {lines.length > 0 ? (
              <div className="space-y-2">
                {lines.map((line, idx) => (
                  <div key={idx} className="flex items-start gap-3 group">
                    <span className="w-8 shrink-0 select-none text-right font-mono text-[10px] text-violet-400/40 group-hover:text-cyan-400">
                      {idx + 1}
                    </span>
                    <p
                      className={cn(
                        "text-xs leading-relaxed font-medium transition-colors",
                        line.trim()
                          ? "text-slate-100 group-hover:text-cyan-300"
                          : "h-3 text-transparent"
                      )}
                    >
                      {line || " "}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-12 text-center text-violet-300/40 text-xs">
                Enter lyrics in the editor to view the real-time line display preview
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
