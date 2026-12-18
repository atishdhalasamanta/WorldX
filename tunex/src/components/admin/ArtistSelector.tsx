"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Plus,
  AlertCircle,
  UserPlus,
  X,
} from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";

export interface ArtistOption {
  id: string;
  name: string;
  photo_url?: string | null;
  display_name?: string | null;
}

interface ArtistSelectorProps {
  value?: string | null;
  onValueChange?: (artistId: string | null, artistName: string) => void;
  label?: string;
  required?: boolean;
  placeholder?: string;
  disabled?: boolean;
  error?: string;
  className?: string;
  allowClear?: boolean;
  onCreateNew?: () => void;
  createNewLabel?: string;
  multiSelect?: boolean;
  values?: string[];
  onValuesChange?: (artistIds: string[], artistNames: string[]) => void;
}

export function ArtistSelector({
  value,
  onValueChange,
  label = "Artist",
  required = false,
  placeholder = "Select an artist",
  disabled = false,
  error,
  className = "",
  allowClear = true,
  onCreateNew,
  createNewLabel = "Create new artist",
  multiSelect = false,
  values = [],
  onValuesChange,
}: ArtistSelectorProps) {
  const { toast } = useToast();
  const [artists, setArtists] = useState<ArtistOption[]>([]);
  const [loading, setLoading] = useState(true);

  const selectedArtist = useCallback(
    (id: string) => artists.find((a) => a.id === id),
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

        setArtists(data || []);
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

  const handleSelect = useCallback(
    (artistId: string) => {
      if (multiSelect) {
        const newValues = values.includes(artistId)
          ? values.filter((id) => id !== artistId)
          : [...values, artistId];
        
        const selectedArtists = newValues
          .map((id) => artists.find((a) => a.id === id))
          .filter((a): a is ArtistOption => a !== undefined);
        
        onValuesChange?.(newValues, selectedArtists.map((a) => a.name));
      } else {
        const artist = selectedArtist(artistId);
        if (artist) {
          onValueChange?.(artist.id, artist.name);
        } else {
          onValueChange?.(artistId, "");
        }
      }
    },
    [onValueChange, selectedArtist, multiSelect, values, artists, onValuesChange]
  );

  const handleClear = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (multiSelect) {
        onValuesChange?.([], []);
      } else {
        onValueChange?.(null, "");
      }
    },
    [onValueChange, multiSelect, onValuesChange]
  );

  const artistsList = artists;
  const selectedName = value ? selectedArtist(value)?.name : undefined;
  const selectedNames = multiSelect
    ? values
        .map((id) => artists.find((a) => a.id === id)?.name)
        .filter((n): n is string => n !== undefined)
    : [];

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label className="text-sm font-medium text-violet-200/90">
          {label}
          {required && <span className="ml-1 text-[#06B6D4]">*</span>}
        </label>
      )}
      <div className="flex gap-2">
        <Select
          value={multiSelect ? undefined : (value || undefined)}
          onValueChange={handleSelect}
          disabled={disabled || loading}
        >
          <SelectTrigger
            className={`h-12 w-full border bg-[#111A32] text-[#B8C4D9] focus:border-[#06B6D4]/60 focus:ring-[#06B6D4]/10 ${
              error ? "border-[#06B6D4]/50" : "border-[#263451]/40"
            }`}
          >
            <SelectValue placeholder={loading ? "Loading artists..." : placeholder}>
              {multiSelect ? (
                selectedNames.length > 0 ? (
                  <span className="flex items-center gap-2 truncate text-[#B8C4D9]">
                    <span className="truncate text-[#B8C4D9]">
                      {selectedNames.length === 1
                        ? selectedNames[0]
                        : `${selectedNames[0]} +${selectedNames.length - 1}`}
                    </span>
                  </span>
                ) : null
              ) : selectedName ? (
                <span className="flex items-center gap-2 truncate text-[#B8C4D9]">
                  {artists.find((a) => a.id === value)?.photo_url && (
                    <SafeImage
                      src={artists.find((a) => a.id === value)!.photo_url!}
                      alt={selectedName}
                      width={24}
                      height={24}
                      className="size-6 rounded-full object-cover"
                    />
                  )}
                  <span className="truncate text-[#B8C4D9]">{selectedName}</span>
                </span>
              ) : null}
            </SelectValue>
          </SelectTrigger>
          <SelectContent className="bg-[#111A32] border-[#263451]/40 text-[#B8C4D9]">
            {loading ? (
              <div className="space-y-2 p-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full bg-violet-950/30" />
                ))}
              </div>
            ) : artistsList.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-6 text-center">
                <UserPlus className="size-8 text-violet-300/50 mb-2" />
                <p className="text-sm text-violet-300/70">
                  No artists available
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
              </div>
            ) : (
              <div className="max-h-60 overflow-y-auto">
                {artistsList.map((artist) => (
                  <SelectItem 
                    key={artist.id} 
                    value={artist.id}
                    className={multiSelect && values.includes(artist.id) ? "bg-violet-500/20" : ""}
                  >
                    <span className="flex items-center gap-2 truncate text-[#B8C4D9]">
                      {multiSelect && (
                        <span className={`size-4 rounded border ${
                          values.includes(artist.id)
                            ? "bg-[#06B6D4] border-[#06B6D4]"
                            : "border-violet-500/40"
                        } flex items-center justify-center`}>
                          {values.includes(artist.id) && (
                            <span className="text-[#111A32] text-xs">✓</span>
                          )}
                        </span>
                      )}
                      {artist.photo_url ? (
                        <SafeImage
                          src={artist.photo_url}
                          alt={artist.name}
                          width={24}
                          height={24}
                          className="size-6 rounded-full object-cover shrink-0"
                        />
                      ) : (
                        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-cyan-600 text-xs font-bold text-[#B8C4D9]">
                          {artist.name.charAt(0).toUpperCase()}
                        </span>
                      )}
                      <span className="truncate text-[#B8C4D9]">{artist.name}</span>
                      {artist.display_name && (
                        <span className="text-xs text-violet-300/50 truncate">
                          ({artist.display_name})
                        </span>
                      )}
                    </span>
                  </SelectItem>
                ))}
              </div>
            )}
          </SelectContent>
        </Select>
        {allowClear && (value || (multiSelect && values.length > 0)) && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={handleClear}
            disabled={disabled}
            className="h-12 w-12 border-[#263451]/40 bg-[#111A32] text-violet-300/70 hover:text-[#B8C4D9]"
            title="Clear selection"
          >
            <X className="size-4" />
          </Button>
        )}
      </div>
      {error && (
        <div className="mt-1.5 flex items-center gap-1.5 text-xs text-[#06B6D4]">
          <AlertCircle className="size-3.5" />
          {error}
        </div>
      )}
    </div>
  );
}
