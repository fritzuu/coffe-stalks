import { useEffect, useState } from "react";
import { resolvePhotoSrc } from "../lib/photo";

interface ResolvedImageProps {
  path: string | null | undefined;
  alt: string;
  className?: string;
  fallback: React.ReactNode;
}

function isDirectUrl(path: string | null | undefined): path is string {
  return Boolean(
    path &&
      (path.startsWith("data:") ||
        path.startsWith("http") ||
        path.startsWith("blob:") ||
        path.startsWith("/"))
  );
}

export function ResolvedImage({
  path,
  alt,
  className,
  fallback,
}: ResolvedImageProps) {
  const [src, setSrc] = useState<string | null>(() =>
    isDirectUrl(path) ? path : null
  );

  useEffect(() => {
    let active = true;
    if (!path) {
      setSrc(null);
      return;
    }
    if (isDirectUrl(path)) {
      setSrc(path);
      return;
    }
    resolvePhotoSrc(path).then((resolved) => {
      if (active) setSrc(resolved);
    });
    return () => {
      active = false;
    };
  }, [path]);

  if (!src) {
    return <>{fallback}</>;
  }

  return <img src={src} alt={alt} className={className} />;
}
