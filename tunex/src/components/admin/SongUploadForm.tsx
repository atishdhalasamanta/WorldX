"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Upload,
  Music2,
  Video,
  X,
  Loader2,
  AlertCircle,
  Calendar,
  Eye,
  EyeOff,
  Shield,
  ImageIcon,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArtistSelector } from "@/components/admin/ArtistSelector";
import { ImageUploadField } from "@/components/media";
import type { ImageSource } from "@/types/image";
import { uploadToCloudinaryClient } from "@/lib/cloudinary/client-upload";
import { Progress } from "@/components/ui/progress";
import { getAudioDurationFromFile, formatDuration } from "@/lib/utils";

type SongUploadFormProps = {
  onSuccess?: (song: { id: string; title: string; artist: string; cover_url?: string | null; duration?: number | null }) => void;
  redirectPath?: string;
};

export default function SongUploadForm({ onSuccess, redirectPath }: SongUploadFormProps) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [artistId, setArtistId] = useState("");
  const [artist, setArtist] = useState("");
  const [artistIds, setArtistIds] = useState<string[]>([]);
  const [artistNames, setArtistNames] = useState<string[]>([]);
  const [album, setAlbum] = useState("");
  const [genre, setGenre] = useState("");
  const [customGenre, setCustomGenre] = useState("");
  const [language, setLanguage] = useState("");
  const [releaseDate, setReleaseDate] = useState("");
  const [lyrics, setLyrics] = useState("");
  const [isExplicit, setIsExplicit] = useState(false);
  const [visibility, setVisibility] = useState<"public" | "private">("public");

  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoThumbnailFile, setVideoThumbnailFile] = useState<File | null>(null);

  const [audioUrl, setAudioUrl] = useState("");
  const [videoUrl, setVideoUrl] = useState("");

  const [coverImageSource, setCoverImageSource] = useState<ImageSource>({});
  const [isUploading, setIsUploading] = useState(false);

  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [imageProgress, setImageProgress] = useState(0);
  const [audioProgress, setAudioProgress] = useState(0);
  const [videoProgress, setVideoProgress] = useState(0);

  const [detectedDuration, setDetectedDuration] = useState<number | null>(null);

  const [errors, setErrors] = useState<{
    title?: string;
    artist?: string;
    genre?: string;
    language?: string;
    audio?: string;
    cover?: string;
  }>({});


  const handleAudioFileChange = async (file: File | null) => {
    setAudioFile(file);
    setDetectedDuration(null);
    if (file) {
      setAudioUrl("");
      setErrors((prev) => ({ ...prev, audio: undefined }));
      const duration = await getAudioDurationFromFile(file);
      setDetectedDuration(duration);
    }
  };

  const handleAudioUrlChange = (url: string) => {
    setAudioUrl(url);
    if (url) {
      setAudioFile(null);
      setErrors((prev) => ({ ...prev, audio: undefined }));
    }
  };

  const handleVideoFileChange = (file: File | null) => {
    setVideoFile(file);
    if (videoUrl) setVideoUrl("");
  };

  const handleVideoUrlChange = (url: string) => {
    setVideoUrl(url);
    if (url) setVideoFile(null);
  };

  const validateForm = (): boolean => {
    const newErrors: typeof errors = {};

    if (!title.trim()) {
      newErrors.title = "Song title is required";
    }

    if (artistIds.length === 0 && !artistId) {
      newErrors.artist = "Please select at least one artist";
    }

    if (!genre) {
      newErrors.genre = "Please select a genre";
    } else if (genre === "Other" && !customGenre.trim()) {
      newErrors.genre = "Please enter a custom genre";
    }

    if (!language) {
      newErrors.language = "Please select a language";
    }

    if (!audioFile && !audioUrl.trim()) {
      newErrors.audio = "Please provide either an audio file or audio URL";
    }

    if (!coverImageSource.file && !coverImageSource.url) {
      newErrors.cover = "Please provide either a cover image file or cover image URL";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsUploading(true);
    setUploadingImage(false);
    setUploadingAudio(false);
    setUploadingVideo(false);
    setImageProgress(0);
    setAudioProgress(0);
    setVideoProgress(0);

    try {
      let finalAudioUrl = audioUrl.trim() || null;
      let finalCoverUrl = coverImageSource.url?.trim() || null;
      let finalVideoUrl = videoUrl.trim() || null;
      let coverPublicId: string | undefined;
      let audioPublicId: string | undefined;
      let videoPublicId: string | undefined;

      if (coverImageSource.file) {
        setUploadingImage(true);
        try {
          const imageResult = await uploadToCloudinaryClient(coverImageSource.file, {
            resourceType: "image",
            folder: "tunex/songs/covers",
            onProgress: (p) => setImageProgress(p),
          });
          finalCoverUrl = imageResult.secureUrl;
          coverPublicId = imageResult.publicId;
        } catch (err) {
          throw new Error(
            `Cover upload failed: ${err instanceof Error ? err.message : "Unknown error"}`
          );
        } finally {
          setUploadingImage(false);
          setImageProgress(0);
        }
      }

      if (audioFile) {
        setUploadingAudio(true);
        try {
          const audioResult = await uploadToCloudinaryClient(audioFile, {
            resourceType: "audio",
            folder: "tunex/songs/audio",
            onProgress: (p) => setAudioProgress(p),
          });
          finalAudioUrl = audioResult.secureUrl;
          audioPublicId = audioResult.publicId;
        } catch (err) {
          throw new Error(
            `Audio upload failed: ${err instanceof Error ? err.message : "Unknown error"}`
          );
        } finally {
          setUploadingAudio(false);
          setAudioProgress(0);
        }
      }

      if (videoFile) {
        setUploadingVideo(true);
        try {
          const videoResult = await uploadToCloudinaryClient(videoFile, {
            resourceType: "video",
            folder: "tunex/songs/video",
            onProgress: (p) => setVideoProgress(p),
          });
          finalVideoUrl = videoResult.secureUrl;
          videoPublicId = videoResult.publicId;
        } catch (err) {
          throw new Error(
            `Video upload failed: ${err instanceof Error ? err.message : "Unknown error"}`
          );
        } finally {
          setUploadingVideo(false);
          setVideoProgress(0);
        }
      }

      const payload = {
        title,
        artist: artistNames.length > 0 ? artistNames.join(", ") : artist,
        artist_id: artistIds.length > 0 ? artistIds[0] : artistId,
        artist_ids: artistIds.length > 0 ? artistIds : (artistId ? [artistId] : []),
        album,
        genre: genre === "Other" ? customGenre.trim() : genre,
        language,
        lyrics,
        lyrics_type: "plain",
        explicit: isExplicit,
        audio_url: finalAudioUrl,
        cover_url: finalCoverUrl,
        video_url: finalVideoUrl,
        has_video: Boolean(finalVideoUrl),
        cover_public_id: coverPublicId || null,
        audio_public_id: audioPublicId || null,
        video_public_id: videoPublicId || null,
        duration: detectedDuration,
      };

      const response = await fetch("/api/songs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      let result: { success: boolean; error?: string; data?: { id: string; title: string; artist: string; cover_url?: string | null; duration?: number | null; [key: string]: unknown } } | null = null;
      try {
        result = await response.json();
      } catch {
        result = null;
      }

      if (!response.ok || !result?.success) {
        throw new Error(result?.error || `Upload failed with status ${response.status}`);
      }

      const createdSong = result.data;

      if (!createdSong?.id) {
        throw new Error("Song was created but no ID was returned");
      }

      if (onSuccess) {
        onSuccess({
          id: createdSong.id,
          title: createdSong.title,
          artist: createdSong.artist,
          cover_url: createdSong.cover_url,
          duration: createdSong.duration,
        });
      }

      if (redirectPath) {
        router.push(redirectPath);
      }
    } catch (err) {
      console.error("Upload failed:", err);
      toast.error(err instanceof Error ? err.message : "Failed to upload song. Please try again.");
    } finally {
      setIsUploading(false);
      setUploadingImage(false);
      setUploadingAudio(false);
      setUploadingVideo(false);
      setImageProgress(0);
      setAudioProgress(0);
      setVideoProgress(0);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Basic Information */}
      <div className="rounded-2xl border border-[#6366F1]/25 bg-[#17213B]/90 p-5">
        <h2 className="mb-4 text-lg font-semibold text-[#F8FAFC]">Basic Information</h2>
        <div className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-[#8B5CF6]">
              Song Title <span className="text-[#06B6D4]">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter song title"
              className={`h-12 w-full rounded-xl border bg-[#111A32] px-4 text-sm text-[#B8C4D9] outline-none transition placeholder:text-[#8291AA] focus:border-[#06B6D4]/60 focus:ring-[#06B6D4]/10 ${
                errors.title ? "border-[#06B6D4]/50" : "border-[#263451]/40"
              }`}
            />
            {errors.title && (
              <div className="mt-1.5 flex items-center gap-1.5 text-xs text-[#06B6D4]">
                <AlertCircle className="size-3.5" />
                {errors.title}
              </div>
            )}
          </div>

          <div>
            <ArtistSelector
              multiSelect
              values={artistIds}
              onValuesChange={(ids, names) => {
                setArtistIds(ids);
                setArtistNames(names);
                setArtistId(ids.length > 0 ? ids[0] : "");
                setArtist(names.length > 0 ? names.join(", ") : "");
              }}
              required
              placeholder="Select artists"
              error={errors.artist}
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-[#8B5CF6]">
                Album Name
              </label>
              <input
                type="text"
                value={album}
                onChange={(e) => setAlbum(e.target.value)}
                placeholder="Enter album name"
                className="h-12 w-full rounded-xl border-[#263451]/40 bg-[#111A32] px-4 text-sm text-[#B8C4D9] outline-none transition placeholder:text-[#8291AA] focus:border-[#06B6D4]/60 focus:ring-[#06B6D4]/10"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-[#8B5CF6]">
                Genre
              </label>
              <Select
                value={genre}
                onValueChange={(value) => {
                  setGenre(value);
                  if (value !== "Other") {
                    setCustomGenre("");
                  }
                }}
              >
                <SelectTrigger
                  className={`h-12 w-full border bg-[#111A32] text-[#B8C4D9] focus:border-[#06B6D4]/60 focus:ring-[#06B6D4]/10 ${
                    errors.genre ? "border-[#06B6D4]/50" : "border-[#263451]/40"
                  }`}
                >
                  <SelectValue placeholder="Select genre" />
                </SelectTrigger>
                  <SelectContent className="scrollbar-hidden !max-h-60 bg-[#111A32] border-[#263451]/40 !text-[#B8C4D9]">
                  <SelectItem value="Pop">Pop</SelectItem>
                  <SelectItem value="Rock">Rock</SelectItem>
                  <SelectItem value="Hip Hop">Hip Hop</SelectItem>
                  <SelectItem value="Rap">Rap</SelectItem>
                  <SelectItem value="R&B">R&B</SelectItem>
                  <SelectItem value="Soul">Soul</SelectItem>
                  <SelectItem value="Jazz">Jazz</SelectItem>
                  <SelectItem value="Blues">Blues</SelectItem>
                  <SelectItem value="Classical">Classical</SelectItem>
                  <SelectItem value="Country">Country</SelectItem>
                  <SelectItem value="Folk">Folk</SelectItem>
                  <SelectItem value="Indie">Indie</SelectItem>
                  <SelectItem value="Alternative">Alternative</SelectItem>
                  <SelectItem value="Metal">Metal</SelectItem>
                  <SelectItem value="Punk">Punk</SelectItem>
                  <SelectItem value="Reggae">Reggae</SelectItem>
                  <SelectItem value="Ska">Ska</SelectItem>
                  <SelectItem value="Gospel">Gospel</SelectItem>
                  <SelectItem value="Latin">Latin</SelectItem>
                  <SelectItem value="Electronic">Electronic</SelectItem>
                  <SelectItem value="EDM">EDM</SelectItem>
                  <SelectItem value="House">House</SelectItem>
                  <SelectItem value="Deep House">Deep House</SelectItem>
                  <SelectItem value="Tech House">Tech House</SelectItem>
                  <SelectItem value="Progressive House">Progressive House</SelectItem>
                  <SelectItem value="Techno">Techno</SelectItem>
                  <SelectItem value="Trance">Trance</SelectItem>
                  <SelectItem value="Dubstep">Dubstep</SelectItem>
                  <SelectItem value="Drum & Bass">Drum & Bass</SelectItem>
                  <SelectItem value="Hardstyle">Hardstyle</SelectItem>
                  <SelectItem value="Chillout">Chillout</SelectItem>
                  <SelectItem value="Synthwave">Synthwave</SelectItem>
                  <SelectItem value="Vaporwave">Vaporwave</SelectItem>
                  <SelectItem value="Electropop">Electropop</SelectItem>
                  <SelectItem value="Dancehall">Dancehall</SelectItem>
                  <SelectItem value="Reggaeton">Reggaeton</SelectItem>
                  <SelectItem value="Bachata">Bachata</SelectItem>
                  <SelectItem value="Cumbia">Cumbia</SelectItem>
                  <SelectItem value="Afrobeats">Afrobeats</SelectItem>
                  <SelectItem value="Amapiano">Amapiano</SelectItem>
                  <SelectItem value="Highlife">Highlife</SelectItem>
                  <SelectItem value="Mandopop">Mandopop</SelectItem>
                  <SelectItem value="Cantopop">Cantopop</SelectItem>
                  <SelectItem value="Bhangra">Bhangra</SelectItem>
                  <SelectItem value="Ghazal">Ghazal</SelectItem>
                  <SelectItem value="Qawwali">Qawwali</SelectItem>
                  <SelectItem value="Bhajan">Bhajan</SelectItem>
                  <SelectItem value="Rabindra">Rabindra</SelectItem>
                  <SelectItem value="Sangeet">Sangeet</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
              {genre === "Other" && (
                <div className="mt-3">
                  <label className="mb-2 block text-sm font-medium text-[#8B5CF6]">
                    Enter your genre
                  </label>
                  <input
                    type="text"
                    value={customGenre}
                    onChange={(e) => setCustomGenre(e.target.value)}
                    placeholder="Type your genre..."
                    className={`h-12 w-full rounded-xl border bg-[#111A32] px-4 text-sm text-[#B8C4D9] outline-none transition placeholder:text-[#8291AA] focus:border-[#06B6D4]/60 focus:ring-[#06B6D4]/10 ${
                      errors.genre ? "border-[#06B6D4]/50" : "border-[#263451]/40"
                    }`}
                  />
                </div>
              )}
              {errors.genre && (
                <div className="mt-1.5 flex items-center gap-1.5 text-xs text-[#06B6D4]">
                  <AlertCircle className="size-3.5" />
                  {errors.genre}
                </div>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-[#8B5CF6]">
                Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="h-12 w-full rounded-xl border-[#263451]/40 bg-[#111A32] px-4 text-sm text-[#B8C4D9] outline-none transition focus:border-[#06B6D4]/60 focus:ring-[#06B6D4]/10"
              >
                <option value="">Select language</option>
                <option value="English">English</option>
                <option value="Spanish">Spanish</option>
                <option value="French">French</option>
                <option value="German">German</option>
                <option value="Italian">Italian</option>
                <option value="Portuguese">Portuguese</option>
                <option value="Hindi">Hindi</option>
                <option value="Chinese">Chinese</option>
                <option value="Japanese">Japanese</option>
                <option value="Korean">Korean</option>
                <option value="Arabic">Arabic</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-[#8B5CF6]">
                Release Date
              </label>
              <div className="relative">
                <input
                  type="date"
                  value={releaseDate}
                  onChange={(e) => setReleaseDate(e.target.value)}
                  className="h-12 w-full rounded-xl border-[#263451]/40 bg-[#111A32] px-4 text-sm text-[#B8C4D9] outline-none transition focus:border-[#06B6D4]/60 focus:ring-[#06B6D4]/10 [color-scheme:dark]"
                />
                <Calendar className="absolute right-4 top-1/2 size-4 -translate-y-1/2 text-[#8291AA] pointer-events-none" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Audio Source */}
      <div className="rounded-2xl border border-[#6366F1]/25 bg-[#17213B]/90 p-5">
        <h2 className="mb-4 text-lg font-semibold text-[#F8FAFC]">Audio Source</h2>
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-sm font-medium text-[#8B5CF6]">
              Upload Audio File <span className="text-[#06B6D4]">*</span>
            </p>
            <label className="group relative flex h-14 cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-[#6366F1]/25 bg-[#111A32] px-4 transition-all hover:border-[#06B6D4]/50">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#d946ef]/15 text-[#06B6D4]">
                <Music2 className="size-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[#A0B0D8]">
                  {audioFile ? audioFile.name : "Choose audio file"}
                </p>
                <p className="truncate text-xs text-[#8291AA]">
                  {audioFile ? audioFile.size.toLocaleString() + " bytes" : "MP3, WAV, FLAC, OGG, AAC"}
                </p>
              </div>
              <input
                type="file"
                accept="audio/*"
                onChange={(e) => handleAudioFileChange(e.target.files?.[0] || null)}
                className="hidden"
              />
              {audioFile && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    handleAudioFileChange(null);
                  }}
                  className="rounded-lg p-2 text-[#8291AA] transition hover:bg-[#17213B]/50 hover:text-[#A0B0D8]"
                >
                  <X className="size-4" />
                </button>
              )}
            </label>
            {detectedDuration !== null && (
              <p className="mt-1.5 text-xs text-emerald-400/80">
                Detected duration: {formatDuration(detectedDuration)}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 text-center">
            <div className="flex-1 h-px bg-[#6366F1]/25" />
            <span className="text-xs text-[#8291AA]">OR</span>
            <div className="flex-1 h-px bg-[#6366F1]/25" />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-[#8B5CF6]">
              Audio URL
            </label>
            <input
              type="url"
              value={audioUrl}
              onChange={(e) => handleAudioUrlChange(e.target.value)}
              placeholder="https://example.com/audio.mp3"
              className="h-12 w-full rounded-xl border-[#263451]/40 bg-[#111A32] px-4 text-sm text-[#B8C4D9] outline-none transition placeholder:text-[#8291AA] focus:border-[#06B6D4]/60 focus:ring-[#06B6D4]/10"
            />
          </div>

          {errors.audio && (
            <div className="flex items-center gap-2 text-xs text-[#06B6D4]">
              <AlertCircle className="size-4" />
              {errors.audio}
            </div>
          )}
        </div>
      </div>

      {/* Cover Artwork */}
      <div className="rounded-2xl border border-[#6366F1]/25 bg-[#17213B]/90 p-5">
        <h2 className="mb-4 text-lg font-semibold text-[#F8FAFC]">Cover Artwork</h2>
        <ImageUploadField
          label="Cover Image"
          required
          imageSource={coverImageSource}
          onFileChange={(file) => setCoverImageSource({ ...coverImageSource, file, filePreview: file ? URL.createObjectURL(file) : null, url: '' })}
          onUrlChange={(url) => setCoverImageSource({ ...coverImageSource, url, file: null, filePreview: null })}
          onRemove={() => setCoverImageSource({})}
          error={errors.cover}
          aspectRatio="square"
          fallbackType="song"
          validationOptions={{ maxSizeMB: 10, allowedTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] }}
        />
      </div>

      {/* Music Video */}
      <div className="rounded-2xl border border-[#6366F1]/25 bg-[#17213B]/90 p-5">
        <h2 className="mb-4 text-lg font-semibold text-[#F8FAFC]">Music Video (Optional)</h2>
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-sm font-medium text-[#8B5CF6]">
              Upload Video File
            </p>
            <label className="group relative flex h-14 cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-[#6366F1]/25 bg-[#111A32] px-4 transition-all hover:border-[#06B6D4]/50">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#d946ef]/15 text-[#06B6D4]">
                <Video className="size-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[#A0B0D8]">
                  {videoFile ? videoFile.name : "Choose video file"}
                </p>
                <p className="truncate text-xs text-[#8291AA]">
                  {videoFile ? videoFile.size.toLocaleString() + " bytes" : "MP4, WEBM, OGG"}
                </p>
              </div>
              <input
                type="file"
                accept="video/*"
                onChange={(e) => handleVideoFileChange(e.target.files?.[0] || null)}
                className="hidden"
              />
              {videoFile && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    handleVideoFileChange(null);
                  }}
                  className="rounded-lg p-2 text-[#8291AA] transition hover:bg-[#17213B]/50 hover:text-[#A0B0D8]"
                >
                  <X className="size-4" />
                </button>
              )}
            </label>
          </div>

          <div className="flex items-center gap-2 text-center">
            <div className="flex-1 h-px bg-[#6366F1]/25" />
            <span className="text-xs text-[#8291AA]">OR</span>
            <div className="flex-1 h-px bg-[#6366F1]/25" />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-[#8B5CF6]">
              Video URL
            </label>
            <input
              type="url"
              value={videoUrl}
              onChange={(e) => handleVideoUrlChange(e.target.value)}
              placeholder="https://example.com/video.mp4"
              className="h-12 w-full rounded-xl border-[#263451]/40 bg-[#111A32] px-4 text-sm text-[#B8C4D9] outline-none transition placeholder:text-[#8291AA] focus:border-[#06B6D4]/60 focus:ring-[#06B6D4]/10"
            />
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-[#8B5CF6]">
              Video Thumbnail (Optional)
            </p>
            <label className="group relative flex h-14 cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-[#6366F1]/25 bg-[#111A32] px-4 transition-all hover:border-[#06B6D4]/50">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#d946ef]/15 text-[#06B6D4]">
                <ImageIcon className="size-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[#A0B0D8]">
                  {videoThumbnailFile ? videoThumbnailFile.name : "Choose video thumbnail"}
                </p>
                <p className="truncate text-xs text-[#8291AA]">
                  {videoThumbnailFile ? videoThumbnailFile.size.toLocaleString() + " bytes" : "JPG, PNG, WEBP"}
                </p>
              </div>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setVideoThumbnailFile(e.target.files?.[0] || null)}
                className="hidden"
              />
              {videoThumbnailFile && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setVideoThumbnailFile(null);
                  }}
                  className="rounded-lg p-2 text-[#8291AA] transition hover:bg-[#17213B]/50 hover:text-[#A0B0D8]"
                >
                  <X className="size-4" />
                </button>
              )}
            </label>
          </div>
        </div>
      </div>

      {/* Additional Information */}
      <div className="rounded-2xl border border-[#6366F1]/25 bg-[#17213B]/90 p-5">
        <h2 className="mb-4 text-lg font-semibold text-[#F8FAFC]">Additional Information</h2>
        <div className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-[#8B5CF6]">
              Lyrics (Optional)
            </label>
            <textarea
              value={lyrics}
              onChange={(e) => setLyrics(e.target.value)}
              placeholder="Enter song lyrics..."
              rows={6}
              className="w-full resize-none rounded-xl border-[#263451]/40 bg-[#111A32] p-4 text-sm text-[#B8C4D9] outline-none transition placeholder:text-[#8291AA] focus:border-[#06B6D4]/60 focus:ring-[#06B6D4]/10 no-scrollbar"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[#6366F1]/25 bg-[#111A32] p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex size-9 items-center justify-center rounded-lg bg-[#d946ef]/15 text-[#06B6D4]">
                    <Shield className="size-5" />
                  </div>
                  <div>
                    <p className="font-medium text-[#B8C0F0]">
                      Explicit Content
                    </p>
                    <p className="mt-0.5 text-xs text-[#8291AA]">
                      Contains mature content
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsExplicit(!isExplicit)}
                  className={`relative h-7 w-14 rounded-full transition-colors duration-300 ${
                    isExplicit
                      ? "bg-[#d946ef]"
                      : "bg-[#1e1e3a]/70"
                  }`}
                >
                  <span
                    className={`absolute top-1 size-5 rounded-full bg-[#050510] transition-transform duration-300 ${
                      isExplicit ? "translate-x-7" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-[#6366F1]/25 bg-[#111A32] p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex size-9 items-center justify-center rounded-lg bg-[#D9A6F2]/15 text-[#D9A6F2]">
                    {visibility === "public" ? (
                      <Eye className="size-5" />
                    ) : (
                      <EyeOff className="size-5" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-[#B8C0F0]">
                      {visibility === "public" ? "Public" : "Private"}
                    </p>
                    <p className="mt-0.5 text-xs text-[#8291AA]">
                      {visibility === "public"
                        ? "Visible to everyone"
                        : "Only you can see"}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setVisibility(
                      visibility === "public" ? "private" : "public"
                    )
                  }
                  className={`relative h-7 w-14 rounded-full transition-colors duration-300 ${
                    visibility === "public"
                      ? "bg-[#D9A6F2]"
                      : "bg-[#1e1e3a]/70"
                  }`}
                >
                  <span
                    className={`absolute top-1 size-5 rounded-full bg-[#050510] transition-transform duration-300 ${
                      visibility === "public" ? "translate-x-7" : "translate-x-1"
                    }`}
                  />
                </button>
          </div>
        </div>
      </div>
      </div>
      </div>

      {/* Submit Button */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
        {(uploadingImage || uploadingAudio || uploadingVideo || isUploading) && (
          <div className="flex flex-col gap-2 sm:w-64">
            {uploadingImage && (
              <div>
                <div className="flex items-center justify-between text-xs text-[#8291AA]">
                  <span>Uploading Image...</span>
                  <span>{imageProgress}%</span>
                </div>
                <Progress value={imageProgress} className="mt-1 h-1.5 w-full" />
              </div>
            )}
            {uploadingAudio && (
              <div>
                <div className="flex items-center justify-between text-xs text-[#8291AA]">
                  <span>Uploading Audio...</span>
                  <span>{audioProgress}%</span>
                </div>
                <Progress value={audioProgress} className="mt-1 h-1.5 w-full" />
              </div>
            )}
            {uploadingVideo && (
              <div>
                <div className="flex items-center justify-between text-xs text-[#8291AA]">
                  <span>Uploading Video...</span>
                  <span>{videoProgress}%</span>
                </div>
                <Progress value={videoProgress} className="mt-1 h-1.5 w-full" />
              </div>
            )}
            {!uploadingImage && !uploadingAudio && !uploadingVideo && isUploading && (
              <div className="flex items-center gap-3">
                <Progress value={undefined} className="h-1.5 w-full" />
                <span className="text-xs text-[#8291AA] whitespace-nowrap">Saving song...</span>
              </div>
            )}
          </div>
        )}
        <button
          type="submit"
          disabled={isUploading}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#d946ef] px-8 font-semibold text-[#050510] transition-all hover:bg-[#a855f7] hover:shadow-[0_0_30px_rgba(138,43,226,0.3)] hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          {isUploading ? (
            <>
              <Loader2 className="size-5 animate-spin" />
              Uploading...
            </>
          ) : (
            <>
              <Upload className="size-5" />
              Upload Song
            </>
          )}
        </button>
      </div>
    </form>
  );
}
