"use client";

import { useImagePreview } from '@/hooks/useImagePreview';
import { MediaImage } from '@/components/media/MediaImage';
import type { ImageSource, ImageAspectRatio, FallbackType, ImageValidationOptions } from '@/types/image';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState, useEffect } from 'react';

interface ArtworkPreviewProps {
  imageSource: ImageSource;
  onFileChange: (file: File | null) => void;
  onUrlChange: (url: string) => void;
  onRemove?: () => void;
  label?: string;
  aspectRatio?: ImageAspectRatio;
  fallbackType?: FallbackType;
  validationOptions?: ImageValidationOptions;
  disabled?: boolean;
  className?: string;
  error?: string;
}

export function ArtworkPreview({
  imageSource,
  onFileChange,
  onUrlChange,
  onRemove,
  label = 'Cover Image',
  aspectRatio = 'square',
  fallbackType = 'song',
  validationOptions,
  disabled = false,
  className,
  error,
}: ArtworkPreviewProps) {
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);

  useEffect(() => {
    if (imageSource.file && imageSource.file.type.startsWith('image/')) {
      const url = URL.createObjectURL(imageSource.file);
      // Sync thumbnail state with selected file (legitimate side-effect: blob URL lifecycle)
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setThumbUrl(url);
      return () => {
        URL.revokeObjectURL(url);
        setThumbUrl(null);
      };
    }
    setThumbUrl(null);
  }, [imageSource.file]);

  const {
    preview,
    isLoading,
    error: previewError,
    setFile,
    setUrl,
    remove,
  } = useImagePreview(imageSource, validationOptions);

  const handleFileSelect = (file: File | null) => {
    const result = setFile(file);
    if (result !== null) {
      onFileChange(result);
    } else if (file === null) {
      onFileChange(null);
    }
  };

  const handleUrlChange = (url: string) => {
    setUrl(url);
    onUrlChange(url);
  };

  const handleRemove = () => {
    remove();
    onFileChange(null);
    onUrlChange('');
    onRemove?.();
  };

  const displayError = error || previewError;

  return (
    <div className={cn('space-y-3', className)}>
      <label className="block text-sm font-medium text-[#8B5CF6]">
        {label}
      </label>

      {/* Preview */}
      {(preview || imageSource.file || imageSource.url || imageSource.existingUrl) && (
        <div className="relative w-full max-w-[200px]">
          <MediaImage
            src={preview}
            alt={label}
            aspectRatio={aspectRatio}
            fallbackType={fallbackType}
            className="rounded-xl border border-[#6366F1]/25"
            unoptimized={!!preview?.startsWith('blob:')}
          />
          {!disabled && (
            <button
              type="button"
              onClick={handleRemove}
              className="absolute top-2 right-2 rounded-lg bg-black/60 p-2 text-tx-primary backdrop-blur-sm transition hover:bg-black/80"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      )}

      {/* Upload Area */}
      <label
        className={cn(
          'group relative flex h-14 cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed px-4 transition-all',
          'border-[#6366F1]/25 bg-[#111A32] hover:border-[#06B6D4]/50',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
      >
        {thumbUrl ? (
          <div className="size-10 shrink-0 overflow-hidden rounded-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={thumbUrl}
              alt=""
              className="h-full w-full object-cover object-center"
            />
          </div>
        ) : (
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#d946ef]/15 text-[#06B6D4]">
            <svg className="size-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-[#A0B0D8]">
            {imageSource.file ? imageSource.file.name : 'Choose image file'}
          </p>
          <p className="truncate text-xs text-[#8291AA]">
            {imageSource.file 
              ? `${(imageSource.file.size / 1024 / 1024).toFixed(2)} MB`
              : 'JPG, PNG, WEBP'
            }
          </p>
        </div>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => handleFileSelect(e.target.files?.[0] || null)}
          disabled={disabled}
          className="hidden"
        />
      </label>

      {/* URL Input */}
      <div className="flex items-center gap-2 text-center">
        <div className="flex-1 h-px bg-[#6366F1]/25" />
        <span className="text-xs text-[#8291AA]">OR</span>
        <div className="flex-1 h-px bg-[#6366F1]/25" />
      </div>

      <input
        type="url"
        value={imageSource.url || ''}
        onChange={(e) => handleUrlChange(e.target.value)}
        placeholder="https://example.com/image.jpg"
        disabled={disabled}
        className={cn(
          'h-12 w-full rounded-xl border bg-[#111A32] px-4 text-sm text-[#B8C4D9] outline-none transition placeholder:text-[#8291AA] focus:border-[#06B6D4]/60 focus:ring-[#06B6D4]/10',
          displayError ? 'border-[#06B6D4]/50' : 'border-[#263451]/40',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
      />

      {/* Error */}
      {displayError && (
        <div className="flex items-center gap-1.5 text-xs text-[#06B6D4]">
          <svg className="size-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          {displayError}
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="flex items-center gap-2 text-xs text-[#8291AA]">
          <div className="size-2 animate-spin rounded-full border-2 border-[#06B6D4] border-t-transparent" />
          Loading image...
        </div>
      )}
    </div>
  );
}
