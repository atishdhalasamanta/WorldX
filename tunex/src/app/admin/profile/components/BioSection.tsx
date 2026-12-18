"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Edit,
  Save,
  X,
  Music2,
  Search,
  Eye,
  EyeOff,
  Music,
} from "lucide-react";
import { FaFacebook, FaInstagram, FaYoutube } from "react-icons/fa";
import SafeImage from "@/components/ui/SafeImage";
import { updateAdminProfile } from "../../actions/profile";
import {
  getAdminFavoriteArtistIds,
  getAdminFavoriteSongIds,
  setAdminFavoriteArtists,
  setAdminFavoriteSongs,
} from "../../actions/profile";
import { supabase } from "@/lib/supabase/client";

interface AdminProfile {
  id: string;
  admin_id: string;
  bio: string | null;
  skills: string[] | null;
  experience: string | null;
  website: string | null;
  github: string | null;
  linkedin: string | null;
  instagram: string | null;
  threads: string | null;
  facebook: string | null;
  youtube: string | null;
  twitter: string | null;
  favorite_genres: string[] | null;
  music_profile_visibility: string;
}

interface BioSectionProps {
  profile: AdminProfile;
  onRefresh: () => void;
}

const DEFAULT_GENRES = [
  "Pop",
  "Bollywood",
  "Hindi",
  "Punjabi",
  "Bengali",
  "Tamil",
  "Telugu",
  "English",
  "Hip-Hop",
  "Rap",
  "Rock",
  "Indie",
  "EDM",
  "Classical",
  "Devotional",
  "Lo-fi",
  "Jazz",
  "R&B",
  "Sufi",
  "Folk",
  "Instrumental",
  "Romantic",
  "Acoustic",
  "Cinematic",
];

interface ArtistOption {
  id: string;
  name: string;
  photo_url?: string | null;
  display_name?: string | null;
}

interface SongOption {
  id: string;
  title: string;
  artist: string;
  cover_url?: string | null;
  duration?: number | null;
}

export default function BioSection({ profile, onRefresh }: BioSectionProps) {
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "success" | "error">("idle");
  const [saveError, setSaveError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    bio: profile.bio || "",
    favorite_genres: profile.favorite_genres || [],
    music_profile_visibility: profile.music_profile_visibility || "public",
    instagram: profile.instagram || "",
    facebook: profile.facebook || "",
    youtube: profile.youtube || "",
    twitter: profile.twitter || "",
  });

  const [selectedArtistIds, setSelectedArtistIds] = useState<string[]>([]);
  const [selectedSongIds, setSelectedSongIds] = useState<string[]>([]);

  const [genres, setGenres] = useState<Array<{ id: string; name: string }>>([]);
  const [artists, setArtists] = useState<ArtistOption[]>([]);
  const [songs, setSongs] = useState<SongOption[]>([]);

  const [artistSearch, setArtistSearch] = useState("");
  const [songSearch, setSongSearch] = useState("");
  const [artistDropdownOpen, setArtistDropdownOpen] = useState(false);
  const [songDropdownOpen, setSongDropdownOpen] = useState(false);
  const [loadingArtists, setLoadingArtists] = useState(false);
  const [loadingSongs, setLoadingSongs] = useState(false);

  const artistDropdownRef = useRef<HTMLDivElement>(null);
  const songDropdownRef = useRef<HTMLDivElement>(null);
  const artistInputRef = useRef<HTMLInputElement>(null);
  const songInputRef = useRef<HTMLInputElement>(null);

  const adminId = profile.admin_id;

  useEffect(() => {
    if (!editDialogOpen) return;

    let cancelled = false;

    async function loadData() {
      setLoadingArtists(true);
      setLoadingSongs(true);
      try {
        const [artistRes, songRes, favArtistRes, favSongRes] = await Promise.all([
          supabase
            .from("artists")
            .select("id, name, photo_url, display_name")
            .eq("published", true)
            .eq("is_active", true)
            .is("deleted_at", null)
            .order("name", { ascending: true })
            .limit(100),
          supabase
            .from("songs")
            .select("id, title, artist, cover_url, duration")
            .eq("published", true)
            .is("deleted_at", null)
            .order("title", { ascending: true })
            .limit(100),
          getAdminFavoriteArtistIds(adminId),
          getAdminFavoriteSongIds(adminId),
        ]);

        if (!cancelled) {
          if (artistRes.error) {
            console.error("Failed to load artists:", artistRes.error);
          } else {
            setArtists(artistRes.data || []);
          }

          if (songRes.error) {
            console.error("Failed to load songs:", songRes.error);
          } else {
            setSongs(songRes.data || []);
          }

          setSelectedArtistIds(favArtistRes);
          setSelectedSongIds(favSongRes);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Failed to load music data:", err);
        }
      } finally {
        if (!cancelled) {
          setLoadingArtists(false);
          setLoadingSongs(false);
        }
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, [editDialogOpen, adminId]);

  useEffect(() => {
    async function loadGenres() {
      try {
        const res = await fetch("/api/explore/genres");
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setGenres(data.map((g: { id: string; name: string }) => ({ id: g.id, name: g.name })));
          } else {
            setGenres(DEFAULT_GENRES.map((name) => ({ id: name.toLowerCase().replace(/\s+/g, "-"), name })));
          }
        } else {
          setGenres(DEFAULT_GENRES.map((name) => ({ id: name.toLowerCase().replace(/\s+/g, "-"), name })));
        }
      } catch {
        setGenres(DEFAULT_GENRES.map((name) => ({ id: name.toLowerCase().replace(/\s+/g, "-"), name })));
      }
    }

    loadGenres();
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (artistDropdownRef.current && !artistDropdownRef.current.contains(event.target as Node)) {
        setArtistDropdownOpen(false);
      }
      if (songDropdownRef.current && !songDropdownRef.current.contains(event.target as Node)) {
        setSongDropdownOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredArtists = useMemo(() => {
    if (!artistSearch.trim()) return artists;
    const term = artistSearch.toLowerCase().trim();
    return artists.filter(
      (a) =>
        a.name.toLowerCase().includes(term) ||
        a.display_name?.toLowerCase().includes(term)
    );
  }, [artistSearch, artists]);

  const filteredSongs = useMemo(() => {
    if (!songSearch.trim()) return songs;
    const term = songSearch.toLowerCase().trim();
    return songs.filter(
      (s) =>
        s.title.toLowerCase().includes(term) ||
        s.artist.toLowerCase().includes(term)
    );
  }, [songSearch, songs]);

  const selectedArtistObjects = useMemo(
    () => artists.filter((a) => selectedArtistIds.includes(a.id)),
    [artists, selectedArtistIds]
  );

  const selectedSongObjects = useMemo(
    () => songs.filter((s) => selectedSongIds.includes(s.id)),
    [songs, selectedSongIds]
  );

  const toggleArtist = useCallback(
    (artistId: string) => {
      setSelectedArtistIds((prev) =>
        prev.includes(artistId) ? prev.filter((id) => id !== artistId) : [...prev, artistId]
      );
    },
    []
  );

  const toggleSong = useCallback(
    (songId: string) => {
      setSelectedSongIds((prev) =>
        prev.includes(songId) ? prev.filter((id) => id !== songId) : [...prev, songId]
      );
    },
    []
  );

  const handleSave = async () => {
    if (saving) return;

    setSaving(true);
    setSaveStatus("saving");
    setSaveError(null);

    try {
      const [profileResult, artistsResult, songsResult] = await Promise.all([
        updateAdminProfile({
          bio: formData.bio || null,
          favorite_genres: formData.favorite_genres.length > 0 ? formData.favorite_genres : null,
          music_profile_visibility: formData.music_profile_visibility,
          instagram: formData.instagram || null,
          facebook: formData.facebook || null,
          youtube: formData.youtube || null,
          twitter: formData.twitter || null,
        }),
        setAdminFavoriteArtists(adminId, selectedArtistIds),
        setAdminFavoriteSongs(adminId, selectedSongIds),
      ]);

      if (!profileResult.success) {
        throw new Error(profileResult.error || "Failed to update music profile");
      }
      if (!artistsResult.success) {
        throw new Error(artistsResult.error || "Failed to update favorite artists");
      }
      if (!songsResult.success) {
        throw new Error(songsResult.error || "Failed to update favorite songs");
      }

      setSaveStatus("success");
      toast.success("Music profile updated successfully");
      setEditDialogOpen(false);
      onRefresh();

      setTimeout(() => setSaveStatus("idle"), 3000);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to update music profile";
      setSaveStatus("error");
      setSaveError(message);
      toast.error(message);
      setTimeout(() => {
        setSaveStatus("idle");
        setSaveError(null);
      }, 5000);
    } finally {
      setSaving(false);
    }
  };

  const saveButtonLabel = saveStatus === "saving"
    ? "Saving..."
    : saveStatus === "success"
      ? "Saved ✓"
      : saveStatus === "error"
        ? "Retry"
        : "Save Changes";

  return (
    <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-tx-heading flex items-center gap-2">
              <Music2 className="w-5 h-5 text-cyan-400" />
              Music Profile
            </CardTitle>
            <CardDescription className="text-violet-300/70">
              Customize your TuneX listener profile and music preferences
            </CardDescription>
          </div>
          <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="border-violet-500/20 bg-violet-950/40 text-violet-200 hover:bg-violet-900/40 hover:text-white">
                <Edit className="w-4 h-4 mr-2 text-cyan-400" />
                Edit
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-[#080d22]/95 border-violet-500/30 text-slate-100 max-w-3xl max-h-[90vh] overflow-hidden flex flex-col rounded-2xl shadow-2xl shadow-cyan-950/40 backdrop-blur-2xl">
              <DialogHeader>
                <div className="flex items-center gap-3 mb-1">
                  <div className="grid size-10 place-items-center rounded-xl bg-cyan-500/10 border border-cyan-500/25 text-cyan-400">
                    <Music className="size-5" />
                  </div>
                  <div>
                    <DialogTitle className="text-lg font-bold bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
                      Edit Music Profile & Bio
                    </DialogTitle>
                    <CardDescription className="text-violet-300/60 text-xs">
                      Tune your favorite genres, curated artists, tracks, and public links
                    </CardDescription>
                  </div>
                </div>
              </DialogHeader>
              <ScrollArea className="flex-1 pr-4">
                <div className="space-y-6 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="bio">About Me</Label>
                    <Textarea
                      id="bio"
                      value={formData.bio}
                      onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                      placeholder="Tell the TuneX community a little about yourself, your music taste, or what you enjoy listening to..."
                      className="bg-violet-950/40 border-violet-500/20 min-h-[120px] text-tx-primary placeholder:text-violet-300/50"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Favorite Genres</Label>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {formData.favorite_genres.map((genre) => (
                        <span
                          key={genre}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium bg-gradient-to-r from-cyan-500/20 to-violet-500/20 border border-cyan-500/30 text-cyan-200"
                        >
                          <Music className="w-3.5 h-3.5" />
                          {genre}
                          <button
                            type="button"
                            onClick={() =>
                              setFormData({
                                ...formData,
                                favorite_genres: formData.favorite_genres.filter((g) => g !== genre),
                              })
                            }
                            className="ml-0.5 rounded-full hover:bg-cyan-500/20 transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="relative">
                      <select
                        value=""
                        onChange={(e) => {
                          const value = e.target.value;
                          if (value && !formData.favorite_genres.includes(value)) {
                            setFormData({
                              ...formData,
                              favorite_genres: [...formData.favorite_genres, value],
                            });
                          }
                          e.target.value = "";
                        }}
                        className="h-10 w-full rounded-xl border border-violet-500/20 bg-violet-950/40 px-3 py-2 text-sm text-tx-metadata focus:border-cyan-500/60 focus:ring-cyan-500/10"
                      >
                        <option value="" disabled>
                          Add a genre...
                        </option>
                        {genres
                          .filter((g) => !formData.favorite_genres.includes(g.name))
                          .map((g) => (
                            <option key={g.id} value={g.name}>
                              {g.name}
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Favorite Artists</Label>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {selectedArtistObjects.map((artist) => (
                        <span
                          key={artist.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium bg-gradient-to-r from-violet-500/20 to-cyan-500/20 border border-violet-500/30 text-violet-200"
                        >
                          {artist.photo_url ? (
                            <SafeImage
                              src={artist.photo_url}
                              alt={artist.name}
                              width={18}
                              height={18}
                              className="size-[18px] rounded-full object-cover"
                            />
                          ) : (
                            <span className="flex size-[18px] shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-cyan-600 text-[10px] font-bold text-tx-metadata">
                              {artist.name.charAt(0).toUpperCase()}
                            </span>
                          )}
                          {artist.display_name || artist.name}
                          <button
                            type="button"
                            onClick={() => toggleArtist(artist.id)}
                            className="ml-0.5 rounded-full hover:bg-violet-500/20 transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="relative" ref={artistDropdownRef}>
                      <Search className="absolute left-3 top-1/2 w-4 h-4 -translate-y-1/2 text-violet-300/50 pointer-events-none" />
                      <Input
                        ref={artistInputRef}
                        value={artistSearch}
                        onChange={(e) => {
                          setArtistSearch(e.target.value);
                          setArtistDropdownOpen(true);
                        }}
                        onFocus={() => setArtistDropdownOpen(true)}
                        placeholder="Search and add artists you love..."
                        className="pl-9 bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50"
                      />
                      {artistDropdownOpen && (
                        <div className="absolute z-50 w-full mt-1.5 rounded-xl border-2 border-violet-500/20 bg-[#111A32] shadow-2xl max-h-[240px] overflow-y-auto scrollbar-thin">
                          {loadingArtists ? (
                            <div className="p-3 space-y-2">
                              {Array.from({ length: 3 }).map((_, i) => (
                                <div key={i} className="h-10 w-full rounded-lg bg-violet-950/30 animate-pulse" />
                              ))}
                            </div>
                          ) : filteredArtists.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-6 text-violet-300/50">
                              <Music2 className="w-8 h-8 mb-2 opacity-50" />
                              <p className="text-sm">No artists found</p>
                            </div>
                          ) : (
                            filteredArtists.map((artist, index) => {
                              const isSelected = selectedArtistIds.includes(artist.id);
                              return (
                                <button
                                  key={artist.id}
                                  type="button"
                                  onClick={() => {
                                    toggleArtist(artist.id);
                                    setArtistSearch("");
                                  }}
                                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors ${
                                    index === 0 ? "rounded-t-xl" : ""
                                  } ${
                                    isSelected
                                      ? "bg-cyan-500/10"
                                      : "hover:bg-violet-500/5"
                                  }`}
                                  style={{
                                    color: "#B8C4D9",
                                    borderBottom:
                                      index < filteredArtists.length - 1
                                        ? "1px solid rgba(88, 48, 112, 0.2)"
                                        : "none",
                                  }}
                                >
                                  {artist.photo_url ? (
                                    <SafeImage
                                      src={artist.photo_url}
                                      alt={artist.name}
                                      width={28}
                                      height={28}
                                      className="size-7 rounded-full object-cover shrink-0"
                                    />
                                  ) : (
                                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-cyan-600 text-xs font-bold text-tx-metadata">
                                      {artist.name.charAt(0).toUpperCase()}
                                    </span>
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <span className="truncate block text-sm font-medium text-tx-metadata">
                                      {artist.name}
                                    </span>
                                    {artist.display_name && (
                                      <span className="truncate block text-xs text-violet-300/50">
                                        {artist.display_name}
                                      </span>
                                    )}
                                  </div>
                                  {isSelected && (
                                    <span className="text-cyan-400 text-xs">✓</span>
                                  )}
                                </button>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Favorite Songs</Label>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {selectedSongObjects.map((song) => (
                        <span
                          key={song.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium bg-gradient-to-r from-emerald-500/20 to-cyan-500/20 border border-emerald-500/30 text-emerald-200"
                        >
                          <Music className="w-3.5 h-3.5" />
                          {song.title}
                          <button
                            type="button"
                            onClick={() => toggleSong(song.id)}
                            className="ml-0.5 rounded-full hover:bg-emerald-500/20 transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="relative" ref={songDropdownRef}>
                      <Search className="absolute left-3 top-1/2 w-4 h-4 -translate-y-1/2 text-violet-300/50 pointer-events-none" />
                      <Input
                        ref={songInputRef}
                        value={songSearch}
                        onChange={(e) => {
                          setSongSearch(e.target.value);
                          setSongDropdownOpen(true);
                        }}
                        onFocus={() => setSongDropdownOpen(true)}
                        placeholder="Search and add songs you enjoy..."
                        className="pl-9 bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50"
                      />
                      {songDropdownOpen && (
                        <div className="absolute z-50 w-full mt-1.5 rounded-xl border-2 border-violet-500/20 bg-[#111A32] shadow-2xl max-h-[240px] overflow-y-auto scrollbar-thin">
                          {loadingSongs ? (
                            <div className="p-3 space-y-2">
                              {Array.from({ length: 3 }).map((_, i) => (
                                <div key={i} className="h-10 w-full rounded-lg bg-violet-950/30 animate-pulse" />
                              ))}
                            </div>
                          ) : filteredSongs.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-6 text-violet-300/50">
                              <Music2 className="w-8 h-8 mb-2 opacity-50" />
                              <p className="text-sm">No songs found</p>
                            </div>
                          ) : (
                            filteredSongs.map((song, index) => {
                              const isSelected = selectedSongIds.includes(song.id);
                              return (
                                <button
                                  key={song.id}
                                  type="button"
                                  onClick={() => {
                                    toggleSong(song.id);
                                    setSongSearch("");
                                  }}
                                  className={`w-full flex items-center gap-3 px-3 py-2 text-left transition-colors ${
                                    index === 0 ? "rounded-t-xl" : ""
                                  } ${
                                    isSelected
                                      ? "bg-cyan-500/10"
                                      : "hover:bg-violet-500/5"
                                  }`}
                                  style={{
                                    color: "#B8C4D9",
                                    borderBottom:
                                      index < filteredSongs.length - 1
                                        ? "1px solid rgba(88, 48, 112, 0.2)"
                                        : "none",
                                  }}
                                >
                                  <div className="relative size-8 shrink-0 rounded-lg overflow-hidden bg-[#0f021a]">
                                    {song.cover_url ? (
                                      <SafeImage
                                        src={song.cover_url}
                                        alt={song.title}
                                        fill
                                        className="object-cover"
                                        sizes="32px"
                                      />
                                    ) : (
                                      <div className="w-full h-full flex items-center justify-center">
                                        <Music2 className="w-4 h-4 text-violet-300/45" />
                                      </div>
                                    )}
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <p className="text-sm font-medium truncate text-tx-metadata">
                                      {song.title}
                                    </p>
                                    <p className="text-xs text-violet-300/70 truncate">
                                      {song.artist}
                                    </p>
                                  </div>
                                  {isSelected && (
                                    <span className="text-cyan-400 text-xs">✓</span>
                                  )}
                                </button>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Music Profile</Label>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setFormData({ ...formData, music_profile_visibility: "public" })
                        }
                        className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border transition-all ${
                          formData.music_profile_visibility === "public"
                            ? "border-cyan-500/40 bg-cyan-500/10 text-cyan-200"
                            : "border-violet-500/20 bg-violet-950/40 text-violet-300/70 hover:bg-violet-950/30"
                        }`}
                      >
                        <Eye className="w-4 h-4" />
                        <span className="text-sm font-medium">Public</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setFormData({ ...formData, music_profile_visibility: "private" })
                        }
                        className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border transition-all ${
                          formData.music_profile_visibility === "private"
                            ? "border-violet-500/40 bg-violet-500/10 text-violet-200"
                            : "border-violet-500/20 bg-violet-950/40 text-violet-300/70 hover:bg-violet-950/30"
                        }`}
                      >
                        <EyeOff className="w-4 h-4" />
                        <span className="text-sm font-medium">Private</span>
                      </button>
                    </div>
                    <p className="text-xs text-violet-300/50">
                      Choose whether other TuneX users can see your music profile.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <Label>Social Links</Label>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="instagram" className="flex items-center gap-2 text-violet-200/80">
                          <FaInstagram className="w-4 h-4 text-pink-400" />
                          Instagram
                        </Label>
                        <Input
                          id="instagram"
                          value={formData.instagram}
                          onChange={(e) => setFormData({ ...formData, instagram: e.target.value })}
                          placeholder="https://instagram.com/..."
                          className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="youtube" className="flex items-center gap-2 text-violet-200/80">
                          <FaYoutube className="w-4 h-4 text-red-400" />
                          YouTube
                        </Label>
                        <Input
                          id="youtube"
                          value={formData.youtube}
                          onChange={(e) => setFormData({ ...formData, youtube: e.target.value })}
                          placeholder="https://youtube.com/@..."
                          className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="facebook" className="flex items-center gap-2 text-violet-200/80">
                          <FaFacebook className="w-4 h-4 text-blue-400" />
                          Facebook
                        </Label>
                        <Input
                          id="facebook"
                          value={formData.facebook}
                          onChange={(e) => setFormData({ ...formData, facebook: e.target.value })}
                          placeholder="https://facebook.com/..."
                          className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="twitter" className="flex items-center gap-2 text-violet-200/80">
                          <span className="text-sm font-bold text-sky-400">𝕏</span>
                          X
                        </Label>
                        <Input
                          id="twitter"
                          value={formData.twitter}
                          onChange={(e) => setFormData({ ...formData, twitter: e.target.value })}
                          placeholder="https://x.com/..."
                          className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50"
                        />
                      </div>
                    </div>
                  </div>

                  {saveStatus === "error" && saveError && (
                    <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
                      {saveError}
                    </div>
                  )}

                  <div className="flex gap-2 justify-end pt-2">
                    <Button
                      variant="outline"
                      onClick={() => setEditDialogOpen(false)}
                      className="border-violet-500/20 hover:bg-violet-950/30"
                    >
                      <X className="w-4 h-4 mr-2" />
                      Cancel
                    </Button>
                    <Button onClick={handleSave} disabled={saving} className="bg-gradient-to-r from-cyan-600 to-violet-600 hover:from-cyan-700 hover:to-violet-700">
                      <Save className="w-4 h-4 mr-2" />
                      {saveButtonLabel}
                    </Button>
                  </div>
                </div>
              </ScrollArea>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {profile.bio && (
          <div>
            <p className="text-sm text-violet-300/70 mb-1">About Me</p>
            <p className="text-tx-primary whitespace-pre-wrap">{profile.bio}</p>
          </div>
        )}

        {profile.favorite_genres && profile.favorite_genres.length > 0 && (
          <div>
            <p className="text-sm text-violet-300/70 mb-2">Favorite Genres</p>
            <div className="flex flex-wrap gap-2">
              {profile.favorite_genres.map((genre) => (
                <span
                  key={genre}
                  className="px-3 py-1 bg-gradient-to-r from-cyan-500/10 to-violet-500/10 border border-cyan-500/20 text-cyan-200 text-sm rounded-full"
                >
                  {genre}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          {profile.instagram && (
            <a
              href={profile.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-violet-300/70 hover:text-tx-hover transition-colors"
            >
              <FaInstagram className="w-4 h-4 text-pink-400" />
              <span className="text-sm">Instagram</span>
            </a>
          )}
          {profile.youtube && (
            <a
              href={profile.youtube}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-violet-300/70 hover:text-tx-hover transition-colors"
            >
              <FaYoutube className="w-4 h-4 text-red-400" />
              <span className="text-sm">YouTube</span>
            </a>
          )}
          {profile.facebook && (
            <a
              href={profile.facebook}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-violet-300/70 hover:text-tx-hover transition-colors"
            >
              <FaFacebook className="w-4 h-4 text-blue-400" />
              <span className="text-sm">Facebook</span>
            </a>
          )}
          {profile.twitter && (
            <a
              href={profile.twitter}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-violet-300/70 hover:text-tx-hover transition-colors"
            >
              <span className="text-sm font-bold text-sky-400">𝕏</span>
              <span className="text-sm">X</span>
            </a>
          )}
        </div>

        {!profile.bio && !profile.favorite_genres?.length && !profile.instagram && !profile.youtube && !profile.facebook && !profile.twitter && (
          <p className="text-center text-violet-300/70 py-4">No music profile information added yet</p>
        )}
      </CardContent>
    </Card>
  );
}
