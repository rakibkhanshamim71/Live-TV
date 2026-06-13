"use client";

import Image from "next/image";
import { useState } from "react";

interface ReusableImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
}

export default function ReusableImage({
  src,
  alt,
  width = 300,
  height = 300,
  className = "",
}: ReusableImageProps) {
  const [imageSrc, setImageSrc] = useState(src);
  const [loading, setLoading] = useState(true);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {loading && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/20 backdrop-blur-sm">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-white/30 border-t-white" />
        </div>
      )}

      <Image
        src={imageSrc}
        alt={alt}
        width={width}
        height={height}
        unoptimized
        className={`transition-opacity duration-300 ${
          loading ? "opacity-0" : "opacity-100"
        }`}
        onLoad={() => setLoading(false)}
        onError={() => {
          setImageSrc("/fallback.png");
          setLoading(false);
        }}
      />
    </div>
  );
}
