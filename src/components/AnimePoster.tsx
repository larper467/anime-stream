"use client";

import Image from "next/image";
import { useState } from "react";

const FALLBACK_IMAGE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#312e81"/><stop offset="1" stop-color="#111827"/></linearGradient></defs><rect width="400" height="600" fill="url(#g)"/><circle cx="200" cy="230" r="72" fill="#8b5cf6" opacity=".22"/><text x="200" y="350" fill="#e4e4e7" font-family="Arial,sans-serif" font-size="26" font-weight="700" text-anchor="middle">ANIMORA</text></svg>',
)}`;

export default function AnimePoster({ src, alt, sizes, className }: {
  src?: string | null;
  alt: string;
  sizes: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <Image
      src={!failed && src ? src : FALLBACK_IMAGE}
      alt={alt}
      fill
      sizes={sizes}
      unoptimized
      loading="lazy"
      className={className}
      onError={() => setFailed(true)}
    />
  );
}
