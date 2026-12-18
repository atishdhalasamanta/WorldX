export type ImageAspectRatio = 'square' | 'portrait' | 'video' | 'wide' | 'custom';
export type ImageFit = 'cover' | 'contain';
export type FallbackType = 'song' | 'artist' | 'album' | 'movie' | 'playlist' | 'avatar' | 'banner' | 'generic';

export interface ImageSource {
  file?: File | null;
  filePreview?: string | null;
  url?: string;
  existingUrl?: string;
  cloudinaryUrl?: string;
}

export interface ImageValidationOptions {
  maxSizeMB?: number;
  allowedTypes?: string[];
}

export interface MediaImageProps {
  src?: string | null;
  alt: string;
  aspectRatio?: ImageAspectRatio;
  objectFit?: ImageFit;
  fallbackType?: FallbackType;
  className?: string;
  priority?: boolean;
  sizes?: string;
  onLoad?: () => void;
  onError?: () => void;
  onClick?: () => void;
  unoptimized?: boolean;
}

export interface ImageUploadFieldProps {
  label: string;
  required?: boolean;
  imageSource: ImageSource;
  onFileChange: (file: File | null) => void;
  onUrlChange: (url: string) => void;
  onRemove?: () => void;
  error?: string;
  aspectRatio?: ImageAspectRatio;
  fallbackType?: FallbackType;
  validationOptions?: ImageValidationOptions;
  disabled?: boolean;
}

export interface ImagePreviewState {
  preview: string | null;
  isLoading: boolean;
  error: string | null;
}
