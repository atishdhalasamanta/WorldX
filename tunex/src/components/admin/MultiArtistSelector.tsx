"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { supabase } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Plus,
  AlertCircle,
  UserPlus,
  X,
  Search,
} from "lucide-react";
import Image from "next/image";
import { isAllowedImageSrc } from "@/lib/image-hosts";

export interface ArtistOption {
  id: string;
  name: string;
  photo_url?: string | null;
  display_name?: string | null;
}

interface MultiArtistSelectorProps {
  value?: string[]; // array of artist IDs
  onValueChange: (artistIds: string[], artistNames: string[]) => void;
  label?: string;
  required?: boolean;
  placeholder?: string;
  disabled?: boolean;
  error?: string;
  className?: string;
  allowClear?: boolean;
  onCreateNew?: () => void;
  createNewLabel?: string;
  maxSelections?: number;
}

export function MultiArtistSelector({
  value = [],
  onValueChange,
  label = "Artists",
  required = false,
  placeholder = "Search and select artists...",
  disabled = false,
  error,
  className = "",
  allowClear = true,
  onCreateNew,
  createNewLabel = "Create new artist",
  maxSelections = 10,
}: MultiArtistSelectorProps) {
  const { toast } = useToast();
  const [artists, setArtists] = useState<ArtistOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);

  const selectedArtistObjects = useCallback(
    (ids: string[]) => artists.filter((a) => ids.includes(a.id)),
    [artists]
  );

  useEffect(() => {
    async function loadArtists() {
      setLoading(true);
      try {
        const { data, error, status, statusText } = await supabase
          .from("artists")
          .select("id, name, photo_url, display_name")
          .eq("published", true)
          .eq("is_active", true)
          .is("deleted_at", null)
          .order("name", { ascending: true });

        if (error) {
          console.error("Failed to load artists:", { error, status, statusText });
          toast({
            title: "Error",
            description: "Failed to load artists",
            variant: "destructive",
          });
          setArtists([]);
          return;
        }

        const uniqueArtists = Array.from(
          new Map((data || []).map((artist) => [artist.id, artist])).values()
        );

        setArtists(uniqueArtists);
      } catch (err) {
        console.error("Failed to load artists:", err);
        toast({
          title: "Error",
          description: "Failed to load artists",
          variant: "destructive",
        });
        setArtists([]);
      } finally {
        setLoading(false);
      }
    }
    loadArtists();
  }, [toast]);

  const filteredArtists = useMemo(() => {
    const base = !searchQuery.trim()
      ? artists
      : artists.filter((a) => {
          const query = searchQuery.toLowerCase().trim();
          return (
            a.name.toLowerCase().includes(query) ||
            a.display_name?.toLowerCase().includes(query)
          );
        });

    return Array.from(new Map(base.map((artist) => [artist.id, artist])).values());
  }, [searchQuery, artists]);

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setSearchQuery("");
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = useCallback(
    (artistId: string) => {
      if (value.includes(artistId)) {
        // Remove if already selected
        const newIds = value.filter((id) => id !== artistId);
        const newNames = selectedArtistObjects(newIds).map((a) => a.name);
        onValueChange(newIds, newNames);
      } else {
        // Add if not selected and under limit
        if (value.length >= maxSelections) {
          toast({
            title: "Limit reached",
            description: `Maximum ${maxSelections} artists allowed`,
            variant: "destructive",
          });
          return;
        }
        const newIds = [...value, artistId];
        const newNames = selectedArtistObjects(newIds).map((a) => a.name);
        onValueChange(newIds, newNames);
      }
    },
    [value, maxSelections, onValueChange, selectedArtistObjects, toast]
  );

  const handleRemove = useCallback(
    (artistId: string, e: React.MouseEvent) => {
      e.stopPropagation();
      const newIds = value.filter((id) => id !== artistId);
      const newNames = selectedArtistObjects(newIds).map((a) => a.name);
      onValueChange(newIds, newNames);
    },
    [value, onValueChange, selectedArtistObjects]
  );

  const handleClearAll = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onValueChange([], []);
    },
    [onValueChange]
  );

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setSearchQuery(e.target.value);
      setHighlightedIndex(-1);
      setIsOpen(true);
    },
    []
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const visibleArtists = filteredArtists.filter(
        (a) => !value.includes(a.id)
      );
      
      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          setHighlightedIndex((prev) =>
            prev < visibleArtists.length - 1 ? prev + 1 : prev
          );
          setIsOpen(true);
          break;
        case "ArrowUp":
          e.preventDefault();
          setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : 0));
          break;
        case "Enter":
          if (highlightedIndex >= 0 && highlightedIndex < visibleArtists.length) {
            e.preventDefault();
            handleSelect(visibleArtists[highlightedIndex].id);
            setSearchQuery("");
            setHighlightedIndex(-1);
          }
          break;
        case "Escape":
          setIsOpen(false);
          setSearchQuery("");
          setHighlightedIndex(-1);
          inputRef.current?.blur();
          break;
        case "Backspace":
          if (!searchQuery && value.length > 0) {
            // Remove last selected artist on backspace when input is empty
            const lastId = value[value.length - 1];
            handleRemove(lastId, { stopPropagation: () => {} } as React.MouseEvent);
          }
          break;
        default:
          break;
      }
    },
    [filteredArtists, value, highlightedIndex, handleSelect, handleRemove, searchQuery]
  );

  const selectedArtists = selectedArtistObjects(value);
  const hasReachedLimit = value.length >= maxSelections;
  const availableArtists = filteredArtists.filter((a) => !value.includes(a.id));

  return (
    <div className={`space-y-1.5 ${className}`} ref={triggerRef}>
      {label && (
        <Label className="text-sm font-medium text-violet-200/90">
          {label}
          {required && <span className="ml-1 text-[#06B6D4]">*</span>}
        </Label>
      )}
      
      {/* Selected artists chips */}
      <div className="flex flex-wrap gap-2 min-h-[48px]">
        {selectedArtists.map((artist) => (
          <motion.span
            key={artist.id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all"
            style={{
              background: "linear-gradient(135deg, rgba(6, 212, 223, 0.15) 0%, rgba(124, 56, 237, 0.15) 100%)",
              border: "1px solid rgba(6, 212, 223, 0.3)",
              color: "#B8C4D9",
            }}
          >
            {artist.photo_url ? (
              isAllowedImageSrc(artist.photo_url) ? (
                <Image
                  src={artist.photo_url}
                  alt={artist.name}
                  width={20}
                  height={20}
                  className="size-5 rounded-full object-cover"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={artist.photo_url}
                  alt={artist.name}
                  width={20}
                  height={20}
                  className="size-5 rounded-full object-cover"
                />
              )
            ) : (
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-cyan-600 text-xs font-bold text-[#B8C4D9]">
                {artist.name.charAt(0).toUpperCase()}
              </span>
            )}
            <span className="truncate max-w-[150px]">{artist.name}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={(e) => handleRemove(artist.id, e)}
              disabled={disabled}
              className="h-5 w-5 p-0 text-violet-300/70 hover:text-[#B8C4D9] hover:bg-violet-500/10 rounded-full"
            >
              <X className="size-3.5" />
            </Button>
          </motion.span>
        ))}
        
        {/* Search input */}
        {(!hasReachedLimit || value.length === 0) && (
          <div className="relative flex-1 min-w-[200px]">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none"
              style={{ color: "rgba(184, 223, 248, 0.4)" }}
            />
            <Input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              onFocus={() => setIsOpen(true)}
              onClick={(e) => {
                e.stopPropagation();
                setIsOpen(true);
              }}
              placeholder={value.length > 0 ? "" : placeholder}
              disabled={disabled || hasReachedLimit}
              className="h-12 pl-9 pr-10 rounded-xl border bg-[#111A32] text-[#B8C4D9] focus:border-[#06B6D4]/60 focus:ring-[#06B6D4]/10"
              style={{
                borderColor: error ? "rgba(6, 212, 223, 0.5)" : "rgba(88, 48, 112, 0.4)",
              }}
            />
            {searchQuery && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => {
                  setSearchQuery("");
                  setHighlightedIndex(-1);
                  inputRef.current?.focus();
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 text-violet-300/70 hover:text-[#B8C4D9]"
              >
                <X className="size-4" />
              </Button>
            )}
          </div>
        )}
        
        {hasReachedLimit && value.length > 0 && (
          <span className="flex items-center text-xs text-violet-300/50 px-2">
            Max {maxSelections} artists
          </span>
        )}
      </div>

      {/* Dropdown */}
      <AnimatePresence>
        {isOpen && !disabled && (
          <motion.div
            ref={dropdownRef}
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute z-50 w-full mt-1.5 rounded-xl border-2 overflow-hidden shadow-2xl"
            style={{
              backgroundColor: "#111A32",
              borderColor: "rgba(88, 48, 112, 0.4)",
              maxHeight: "320px",
            }}
          >
            {loading ? (
              <div className="space-y-2 p-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full bg-violet-950/30" />
                ))}
              </div>
            ) : availableArtists.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-6 text-center px-4">
                {searchQuery ? (
                  <>
                    <UserPlus className="size-8 text-violet-300/50 mb-2" />
                    <p className="text-sm text-violet-300/70">
                       No artists found matching &ldquo;{searchQuery}&rdquo;
                    </p>
                    {onCreateNew && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={onCreateNew}
                        className="mt-2 text-violet-300/70 hover:text-[#B8C4D9]"
                      >
                        <Plus className="mr-2 size-4" />
                        {createNewLabel}
                      </Button>
                    )}
                  </>
                ) : (
                  <>
                    <UserPlus className="size-8 text-violet-300/50 mb-2" />
                    <p className="text-sm text-violet-300/70">
                      {value.length >= maxSelections
                        ? "Maximum artists selected"
                        : "All available artists are already selected"}
                    </p>
                  </>
                )}
              </div>
            ) : (
              <div className="max-h-[280px] overflow-y-auto scrollbar-thin scrollbar-track-transparent scrollbar-thumb-violet-500/20">
                {availableArtists.map((artist, index) => (
                  <motion.button
                    key={artist.id}
                    type="button"
                    onClick={() => handleSelect(artist.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors ${
                      index === highlightedIndex
                        ? "bg-violet-500/10"
                        : "hover:bg-violet-500/5"
                    }`}
                    style={{
                      color: "#B8C4D9",
                      borderBottom: index < availableArtists.length - 1 ? "1px solid rgba(88, 48, 112, 0.2)" : "none",
                    }}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.02 }}
                  >
                    {artist.photo_url ? (
                      isAllowedImageSrc(artist.photo_url) ? (
                        <Image
                          src={artist.photo_url}
                          alt={artist.name}
                          width={32}
                          height={32}
                          className="size-8 rounded-full object-cover shrink-0"
                        />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={artist.photo_url}
                          alt={artist.name}
                          width={32}
                          height={32}
                          className="size-8 rounded-full object-cover shrink-0"
                        />
                      )
                    ) : (
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-cyan-600 text-sm font-bold text-[#B8C4D9]">
                        {artist.name.charAt(0).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <span className="truncate block font-medium text-[#B8C4D9]">
                        {artist.name}
                      </span>
                      {artist.display_name && (
                        <span className="truncate block text-xs text-violet-300/50">
                          {artist.display_name}
                        </span>
                      )}
                    </div>
                    {value.includes(artist.id) && (
                      <span className="text-violet-300/70">✓</span>
                    )}
                  </motion.button>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {error && (
        <div className="mt-1.5 flex items-center gap-1.5 text-xs text-[#06B6D4]">
          <AlertCircle className="size-3.5" />
          {error}
        </div>
      )}
      
      {/* Clear all button */}
      {allowClear && value.length > 0 && (
        <div className="mt-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleClearAll}
            disabled={disabled}
            className="text-violet-300/70 hover:text-[#B8C4D9] gap-1"
          >
            <X className="size-3.5" />
            Clear all
          </Button>
        </div>
      )}
    </div>
  );
}

// Need to import motion and AnimatePresence
import { motion, AnimatePresence } from "framer-motion";