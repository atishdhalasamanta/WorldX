"use client";

import { useState } from 'react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { ImageFallback } from './ImageFallback';
import { isAllowedImageSrc } from '@/lib/image-hosts';
import type { MediaImageProps, ImageAspectRatio } from '@/types/image';

const aspectRatioClasses: Record<ImageAspectRatio, string> = {
  square: 'aspect-square',
  portrait: 'aspect-[3/4]',
  video: 'aspect-video',
  wide: 'aspect-[16/9]',
  custom: '',
};

// Enhanced responsive sizes for different aspect ratios to maximize visual quality
const aspectRatioSizes: Record<ImageAspectRatio, string> = {
  square: '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 400px',
  portrait: '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 300px',
  video: '(max-width: 640px) 100vw, (max-width: 1024px) 66vw, (max-width: 1280px) 50vw, 800px',
  wide: '(max-width: 640px) 100vw, (max-width: 1024px) 66vw, (max-width: 1280px) 50vw, 800px',
  custom: '(max-width: 640px) 100vw, (max-width: 1024px) 66vw, (max-width: 1280px) 50vw, 800px',
};

export function MediaImage({
  src,
  alt,
  aspectRatio = 'square',
  objectFit = 'cover',
  fallbackType = 'generic',
  className,
  priority = false,
  sizes,
  onLoad,
  onError,
  onClick,
  unoptimized = false,
}: MediaImageProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  // 1. Double check for empty/whitespace data strings or invalid entries
  const cleanSrc = src && typeof src === 'string' ? src.trim() : null;
  const isBlobUrl = Boolean(cleanSrc?.startsWith('blob:'));
  const isDataUrl = Boolean(cleanSrc?.startsWith('data:'));
  const startsWithHttp = Boolean(cleanSrc?.startsWith('http://'));
  const startsWithHttps = Boolean(cleanSrc?.startsWith('https://'));
  const isHttpUrl = startsWithHttp || startsWithHttps;
  const isRelativeUrl = Boolean(cleanSrc?.startsWith('/'));
  const isValidImageSrc = Boolean(cleanSrc && (isBlobUrl || isDataUrl || isHttpUrl || isRelativeUrl));

  // Remote hosts that aren't in next.config's images.remotePatterns
  // would crash `next/image` at render time. Fall back to a native <img>
  // (which loads from any URL) so seeded/external images never break a page.
  const isRemoteNotAllowed = isHttpUrl && !isAllowedImageSrc(cleanSrc);
  const isCloudinary = Boolean(cleanSrc?.includes('res.cloudinary.com'));

  // Use aspect-ratio-specific sizes if custom sizes not provided
  const responsiveSizes = sizes || aspectRatioSizes[aspectRatio];

  const handleLoad = () => {
    setImageLoaded(true);
    onLoad?.();
  };

  const handleError = () => {
    setImageError(true);
    setImageLoaded(true);
    onError?.();
  };

  const aspectClass = aspectRatioClasses[aspectRatio];

  if (!cleanSrc || imageError) {
    return (
      <div className={cn('relative w-full overflow-hidden rounded-xl', aspectClass, className)}>
        <ImageFallback type={fallbackType} />
      </div>
    );
  }

  const imageStyles = cn(
    'transition-opacity duration-500 absolute inset-0 w-full h-full',
    objectFit === 'cover' ? 'object-cover object-center' : 'object-contain',
    imageLoaded ? 'opacity-100' : 'opacity-0'
  );

  return (
    <div
      className={cn('relative w-full overflow-hidden rounded-xl', aspectClass, className)}
      onClick={onClick}
      style={onClick ? { cursor: 'pointer' } : undefined}
    >
      {!imageLoaded && (
        <Skeleton className="absolute inset-0 w-full h-full bg-gradient-to-br from-violet-950/50 to-cyan-950/30" />
      )}

      {/* Conditionally switch to native <img> for blob URLs or invalid remote URLs */}
      {isBlobUrl || !isValidImageSrc || isRemoteNotAllowed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={cleanSrc}
          alt={alt}
          className={imageStyles}
          style={{ objectPosition: 'center' }}
          loading={priority ? 'eager' : 'lazy'}
          onLoad={handleLoad}
          onError={handleError}
        />
      ) : (
        <Image
          src={cleanSrc}
          alt={alt}
          fill
          sizes={responsiveSizes}
          priority={priority}
          unoptimized={unoptimized || isCloudinary}
          quality={95}
          className={imageStyles}
          style={{ objectPosition: 'center' }}
          onLoad={handleLoad}
          onError={handleError}
        />
      )}
    </div>
  );
}
