export const SLIDE_IMAGE_BUCKET = "slide-images";

const PATH_PATTERN = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/;

export function slideImageUrl(path: string | null | undefined): string | null {
  if (!path || !PATH_PATTERN.test(path)) return null;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${SLIDE_IMAGE_BUCKET}/${path}`;
}
