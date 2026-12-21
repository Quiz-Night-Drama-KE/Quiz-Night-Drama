"use client";

import { ImageIcon, LoaderCircleIcon, Trash2Icon } from "@/components/icons";
import { useId, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { FormMessage } from "@/features/auth/form/FormMessage";
import { createClient } from "@/lib/supabase/client";
import { SLIDE_IMAGE_BUCKET, slideImageUrl } from "@/lib/storage/slideImages";
import { cn } from "@/lib/utils";

const MAX_SIDE = 1600;
const MAX_BYTES = 1_500_000;

/** Shrinks a photo to at most 1600px on its longest side and re-encodes it as JPEG, dropping its metadata (EXIF, location). */
async function compressImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("That image couldn’t be read. Try a JPG or PNG.");
  });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("That image couldn’t be read. Try a JPG or PNG.");
  context.fillStyle = "#FFFFFF";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  for (const quality of [0.85, 0.72, 0.6]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (blob && blob.size <= MAX_BYTES) return blob;
  }
  throw new Error("That image is too large. Try a smaller one.");
}

function pickerLabel(isUploading: boolean, hasImage: boolean): string {
  if (isUploading) return "Uploading…";
  return hasImage ? "Replace image" : "Add an image";
}

type SlideImagePickerProps = { orgId: string; path: string; onChange: (path: string) => void };

/** Adds an image to an info slide. Images go in the organization's folder in Storage and show on the venue screen and phones. */
export function SlideImagePicker({ orgId, path, onChange }: Readonly<SlideImagePickerProps>) {
  const inputId = useId();
  const [error, setError] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const url = slideImageUrl(path);

  const upload = async (file: File) => {
    setError("");
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file: JPG, PNG or WebP.");
      return;
    }
    setIsUploading(true);
    try {
      const blob = await compressImage(file);
      const newPath = `${orgId}/${crypto.randomUUID()}.jpg`;
      const { error: uploadError } = await createClient().storage.from(SLIDE_IMAGE_BUCKET).upload(newPath, blob, { contentType: "image/jpeg" });
      if (uploadError) throw new Error("The image couldn’t be uploaded. Try again.");
      onChange(newPath);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The image couldn’t be uploaded. Try again.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="grid gap-2">
      {url && (
        // eslint-disable-next-line @next/next/no-img-element -- a user upload from Supabase Storage, already resized
        <img src={url} alt="" className="max-h-36 max-w-56 rounded-md border border-ink-200 object-cover" />
      )}
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={inputId} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-(--color-focus-ring)")}>
          {isUploading ? <LoaderCircleIcon aria-hidden className="animate-spin" /> : <ImageIcon aria-hidden />}
          {pickerLabel(isUploading, !!url)}
          <input
            id={inputId}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={isUploading}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void upload(file);
            }}
          />
        </label>
        {url && (
          <Button variant="outline" size="sm" onClick={() => onChange("")}>
            <Trash2Icon aria-hidden />
            Remove image
          </Button>
        )}
      </div>
      <FormMessage>{error}</FormMessage>
    </div>
  );
}
