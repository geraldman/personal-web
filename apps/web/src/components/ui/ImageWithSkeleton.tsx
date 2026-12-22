"use client";

import Image, { type ImageProps } from "next/image";
import { useCallback, useState } from "react";
import { cn } from "@/lib/utils";

interface ImageWithSkeletonProps extends ImageProps {
  skeletonClassName?: string;
}

function resolveSrcKey(src: ImageProps["src"]): string {
  if (typeof src === "string") return src;
  if ("src" in src) return src.src;
  return src.default.src;
}

export function ImageWithSkeleton({
  src,
  alt,
  className,
  skeletonClassName,
  onLoad,
  onError,
  ...rest
}: ImageWithSkeletonProps) {
  const srcKey = resolveSrcKey(src);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const isLoaded = loadedSrc === srcKey;

  const handleImgRef = useCallback(
    (node: HTMLImageElement | null) => {
      if (node && node.complete && node.naturalWidth > 0) {
        setLoadedSrc(srcKey);
      }
    },
    [srcKey],
  );

  return (
    <>
      {!isLoaded ? (
        <span
          data-image-skeleton
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 z-10 animate-pulse bg-[var(--color-surface-hover)] motion-reduce:animate-none",
            skeletonClassName,
          )}
        />
      ) : null}

      <Image
        {...rest}
        ref={handleImgRef}
        src={src}
        alt={alt}
        onLoad={(event) => {
          setLoadedSrc(srcKey);
          onLoad?.(event);
        }}
        onError={(event) => {
          setLoadedSrc(srcKey);
          onError?.(event);
        }}
        className={cn(
          "transition-opacity duration-200",
          isLoaded ? "opacity-100" : "opacity-0",
          className,
        )}
      />
    </>
  );
}
