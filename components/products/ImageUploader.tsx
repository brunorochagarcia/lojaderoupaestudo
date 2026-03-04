"use client";

import { useState, useRef } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/layout/ConfirmDialog";
import { toast } from "sonner";
import { Upload, X, Star, StarOff } from "lucide-react";
import { cn } from "@/lib/utils";

export interface UploadedImage {
  id?: string;          // existing images have id
  url: string;
  publicId: string;
  isPrimary: boolean;
  order: number;
  isNew?: boolean;      // newly uploaded, not yet saved
  isDeleted?: boolean;  // marked for deletion
}

interface ImageUploaderProps {
  images: UploadedImage[];
  onChange: (images: UploadedImage[]) => void;
  disabled?: boolean;
}

export function ImageUploader({ images, onChange, disabled }: ImageUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<UploadedImage | null>(null);
  const [dragging, setDragging] = useState(false);

  const visibleImages = images.filter((img) => !img.isDeleted);

  async function handleFiles(files: FileList) {
    setIsUploading(true);
    const uploaded: UploadedImage[] = [];

    for (const file of Array.from(files)) {
      const formData = new FormData();
      formData.set("file", file);

      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (!res.ok) {
        const text = await res.text();
        let message = "Falha no upload";
        try {
          message = JSON.parse(text)?.error ?? message;
        } catch {
          // empty or non-JSON body — keep default message
        }
        toast.error(message);
        continue;
      }
      const { url, publicId } = await res.json();
      uploaded.push({
        url,
        publicId,
        isPrimary: images.filter((i) => !i.isDeleted).length === 0 && uploaded.length === 0,
        order: images.length + uploaded.length,
        isNew: true,
      });
    }

    setIsUploading(false);
    if (uploaded.length > 0) {
      onChange([...images, ...uploaded]);
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  }

  function handleSetPrimary(img: UploadedImage) {
    onChange(
      images.map((i) => ({
        ...i,
        isPrimary: i.publicId === img.publicId,
      }))
    );
  }

  function handleDelete(img: UploadedImage) {
    if (img.isNew) {
      // Just remove from list
      const updated = images.filter((i) => i.publicId !== img.publicId);
      // Ensure at least one primary
      if (img.isPrimary && updated.filter((i) => !i.isDeleted).length > 0) {
        updated[0].isPrimary = true;
      }
      onChange(updated);
    } else {
      // Mark for deletion (will be deleted on save)
      const updated = images.map((i) =>
        i.publicId === img.publicId ? { ...i, isDeleted: true, isPrimary: false } : i
      );
      // Ensure at least one primary
      const visible = updated.filter((i) => !i.isDeleted);
      if (visible.length > 0 && !visible.some((i) => i.isPrimary)) {
        const first = visible[0];
        onChange(updated.map((i) => (i.publicId === first.publicId ? { ...i, isPrimary: true } : i)));
      } else {
        onChange(updated);
      }
    }
    setDeleteTarget(null);
  }

  return (
    <div className="space-y-3">
      {/* Drop zone */}
      <div
        className={cn(
          "flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 transition-colors cursor-pointer",
          dragging ? "border-primary bg-primary/5" : "border-muted-foreground/30 hover:border-primary/50",
          disabled && "opacity-50 cursor-not-allowed"
        )}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={disabled ? undefined : handleDrop}
        onClick={() => !disabled && fileInputRef.current?.click()}
      >
        <Upload className="mb-2 h-6 w-6 text-muted-foreground" />
        <p className="text-sm font-medium">
          {isUploading ? "Enviando..." : "Arraste imagens ou clique para selecionar"}
        </p>
        <p className="text-xs text-muted-foreground">JPEG, PNG, WebP, GIF — máx. 5 MB</p>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          className="hidden"
          disabled={disabled || isUploading}
          onChange={(e) => e.target.files && handleFiles(e.target.files)}
        />
      </div>

      {/* Preview grid */}
      {visibleImages.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {visibleImages.map((img) => (
            <div
              key={img.publicId}
              className={cn(
                "group relative aspect-square rounded-lg overflow-hidden border-2 bg-gray-100",
                img.isPrimary ? "border-primary" : "border-transparent"
              )}
            >
              <Image
                src={img.url}
                alt="Imagem do produto"
                fill
                className="object-cover"
                sizes="(max-width: 640px) 33vw, 25vw"
              />

              {/* Overlay de ações */}
              <div className="absolute inset-0 flex items-center justify-center gap-1 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button
                  size="icon"
                  variant="secondary"
                  className="h-7 w-7"
                  title={img.isPrimary ? "Foto principal" : "Definir como principal"}
                  onClick={() => handleSetPrimary(img)}
                >
                  {img.isPrimary ? (
                    <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                  ) : (
                    <StarOff className="h-3 w-3" />
                  )}
                </Button>
                <Button
                  size="icon"
                  variant="destructive"
                  className="h-7 w-7"
                  onClick={() => setDeleteTarget(img)}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>

              {img.isPrimary && (
                <span className="absolute bottom-1 left-1 rounded bg-primary px-1 py-0.5 text-[10px] text-primary-foreground font-medium">
                  Principal
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Remover imagem"
        description="Deseja remover esta imagem do produto?"
        confirmLabel="Remover"
        onConfirm={() => deleteTarget && handleDelete(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
