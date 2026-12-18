"use client";

import Image, { type ImageProps } from "next/image";
import { isAllowedImageSrc } from "@/lib/image-hosts";

export function SafeImage(props: ImageProps) {
  const { src, alt, ...rest } = props;

  if (!src) {
    return null;
  }

  const isStaticImage = typeof src === "object" && src !== null && "src" in src;
  const isAllowed = typeof src === "string" ? isAllowedImageSrc(src) : isStaticImage;

  if (isAllowed) {
    return <Image src={src} alt={alt} {...rest} />;
  }

  const srcStr = typeof src === "string" ? src : isStaticImage ? (src as { src: string }).src : "";

  // For unconfigured remote hosts, fall back to a native <img>
  // (next/image would crash at render time). For local paths this is
  // unreachable because isAllowedImageSrc returns true for "/" paths.
  // next/image-only props are dropped so they never reach the DOM.
  const {
    fill,
    sizes,
    quality: _quality,
    priority: _priority,
    placeholder: _placeholder,
    blurDataURL: _blurDataURL,
    loader: _loader,
    unoptimized: _unoptimized,
    overrideSrc: _overrideSrc,
    onLoadingComplete: _onLoadingComplete,
    ...imgProps
  } = rest;

  const hasObjectFitClass = Boolean(props.className?.includes("object-"));
  const style = fill
    ? {
        position: "absolute" as const,
        inset: 0,
        width: "100%",
        height: "100%",
        ...(hasObjectFitClass ? {} : { objectFit: "cover" as const }),
        ...props.style,
      }
    : props.style;

  return (
    // eslint-disable-next-line @next/next/no-img-element -- Fallback for hosts missing from images.remotePatterns
    <img
      src={srcStr || ""}
      alt={alt ?? ""}
      {...imgProps}
      style={style}
      sizes={sizes}
    />
  );
}

export default SafeImage;
