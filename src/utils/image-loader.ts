import type { ImageLoaderProps } from "next/image";

const UPLOADS = `${(process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/api\/?$/, "")}/storage/`;

/** Whether the server makes small copies of this picture: only of photos uploaded in the CMS. */
export const hasSmallCopies = (src: string) => src.startsWith(UPLOADS) && /\.(png|jpe?g|webp)$/i.test(src);

/**
 * The address of a small copy. The server makes it the first time it is asked for. Anything else
 * (icons, suppliers' own pictures) is used as it is.
 */
export default function imageLoader({ src, width }: ImageLoaderProps): string {
  return hasSmallCopies(src) ? `${UPLOADS}resized/${width}/${src.slice(UPLOADS.length)}.webp` : src;
}
