import type { ImageLoaderProps } from "next/image";

const PEXELS_HOST = "images.pexels.com";

export function isPexelsPhoto(src: string): boolean {
  try {
    return new URL(src).hostname === PEXELS_HOST;
  } catch {
    return false;
  }
}

/**
 * next/image loader for Pexels photos. Pexels resizes and compresses on its
 * own CDN (`w`, `auto=compress`), so the browser fetches each size straight
 * from Pexels instead of through this site's image optimizer, where the same
 * bytes would be billed as our bandwidth. The page still gets a full srcset.
 */
export function pexelsLoader({ src, width }: ImageLoaderProps): string {
  const url = new URL(src);
  url.searchParams.set("auto", "compress");
  url.searchParams.set("cs", "tinysrgb");
  url.searchParams.set("w", String(width));
  return url.toString();
}
