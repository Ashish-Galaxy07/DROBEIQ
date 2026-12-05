"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, RefreshCw, Upload } from "lucide-react";
import { toast } from "sonner";
import {
  MAX_IMAGE_SIZE_BYTES,
  validateImageFileClient,
} from "@/lib/validators";
import { cn } from "@/lib/utils";

/**
 * Re-encodes garment photos through an offscreen canvas so browser-baked EXIF
 * orientation is preserved while GPS, device, and camera EXIF metadata are stripped.
 */
async function stripImageMetadataClient(file: File): Promise<File> {
  if (
    typeof createImageBitmap !== "function" ||
    typeof document === "undefined"
  ) {
    return file;
  }

  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d");
    if (!ctx || bitmap.width === 0 || bitmap.height === 0) {
      return file;
    }

    ctx.drawImage(bitmap, 0, 0);

    const outputMime =
      file.type === "image/png"
        ? "image/png"
        : file.type === "image/webp"
          ? "image/webp"
          : "image/jpeg";
    const outputExt =
      outputMime === "image/png"
        ? "png"
        : outputMime === "image/webp"
          ? "webp"
          : "jpg";

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, outputMime, 0.92);
    });

    if (!blob || blob.size === 0 || blob.size > MAX_IMAGE_SIZE_BYTES) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, "") || "garment";
    return new File([blob], `${baseName}.${outputExt}`, {
      type: blob.type || outputMime,
    });
  } catch {
    return file;
  } finally {
    bitmap?.close();
  }
}

export function ClothingImageUpload({
  imageUrl,
  onUploaded,
}: {
  imageUrl: string;
  onUploaded: (result: { url: string; path: string }) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    setError(null);
    const validationError = validateImageFileClient(file);
    if (validationError) {
      setError(validationError);
      toast.error(validationError);
      return;
    }

    setIsUploading(true);
    try {
      const sanitizedFile = await stripImageMetadataClient(file);
      const formData = new FormData();
      formData.append("file", sanitizedFile);

      const res = await fetch("/api/wardrobe/upload", {
        method: "POST",
        body: formData,
      });

      const payload = (await res.json()) as {
        url?: string;
        path?: string;
        error?: string;
      };

      if (!res.ok || !payload.url || !payload.path) {
        const message = payload.error ?? "Upload failed. Please try again.";
        setError(message);
        toast.error(message);
        return;
      }

      onUploaded({ url: payload.url, path: payload.path });
      toast.success("Clothing photo uploaded.");
    } catch {
      setError("Network error while uploading image.");
      toast.error("Network error while uploading image.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            void handleFile(file);
          }
          e.target.value = "";
        }}
      />

      {imageUrl ? (
        <div className="relative overflow-hidden rounded-2xl border border-border bg-muted aspect-[3/4] max-h-[380px] w-full group">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt="Uploaded garment preview"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-[#1C1917]/70 via-[#1C1917]/30 to-transparent p-4">
            <span className="text-xs font-medium text-[#FAF8F5]">
              Photo ready
            </span>
            <button
              type="button"
              disabled={isUploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-card/95 px-3 py-1.5 text-xs font-medium text-foreground shadow-sm transition hover:bg-card cursor-pointer disabled:opacity-50"
            >
              {isUploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              Replace Photo
            </button>
          </div>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={() => !isUploading && inputRef.current?.click()}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === " ") && !isUploading) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) {
              void handleFile(file);
            }
          }}
          className={cn(
            "flex flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-12 text-center transition-all cursor-pointer aspect-[3/4] max-h-[380px] w-full",
            isDragging
              ? "border-taupe bg-accent/60"
              : "border-input bg-muted/40 hover:border-taupe hover:bg-muted/70"
          )}
        >
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-border bg-card shadow-2xs">
            {isUploading ? (
              <Loader2 className="h-5 w-5 animate-spin text-taupe" />
            ) : isDragging ? (
              <Upload className="h-5 w-5 text-foreground" />
            ) : (
              <ImagePlus className="h-5 w-5 text-taupe" />
            )}
          </div>
          <p className="text-sm font-medium text-foreground">
            {isUploading ? "Uploading garment photo..." : "Upload clothing photo"}
          </p>
          <p className="mt-1.5 max-w-[230px] text-xs leading-relaxed text-muted-foreground">
            Drag and drop or click to browse. JPEG, PNG, WebP, or AVIF up to 5
            MB.
          </p>
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
