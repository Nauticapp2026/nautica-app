'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { ImagePlus, Loader2, Star, X } from 'lucide-react';

import { ImageCropperModal } from './image-cropper-modal';

type UploadFn = (file: File) => Promise<{ error?: string; url?: string }>;

export function ImagesUploader({
  urls,
  onChange,
  upload,
  onError,
  max = 10,
  cropAspectRatio,
  recommendedSize,
  portada = false,
}: {
  urls: string[];
  onChange: (next: string[]) => void;
  upload: UploadFn;
  onError?: (msg: string) => void;
  max?: number;
  // Si está seteado, antes de subir cada imagen el usuario debe recortarla con
  // este aspect ratio. La selección queda forzada a 1 archivo por vez.
  cropAspectRatio?: number;
  // Texto que se muestra debajo del uploader. Ej: "1200×675 px (16:9)".
  recommendedSize?: string;
  // Marca la primera imagen como portada y deja pasar cualquier otra al primer lugar.
  portada?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [pendingCrop, setPendingCrop] = useState<File | null>(null);

  const cropEnabled = typeof cropAspectRatio === 'number' && cropAspectRatio > 0;

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (urls.length + files.length > max) {
      onError?.(`Podés subir hasta ${max} imágenes.`);
      return;
    }
    if (cropEnabled) {
      // Sólo procesamos uno por vez (el input ya está en single-mode cuando
      // cropEnabled). Después del recorte, el upload arranca.
      setPendingCrop(files[0]);
      if (inputRef.current) inputRef.current.value = '';
      return;
    }
    await uploadFiles(Array.from(files));
    if (inputRef.current) inputRef.current.value = '';
  };

  const uploadFiles = async (files: File[]) => {
    setUploading(true);
    const nuevas: string[] = [];
    for (const file of files) {
      const res = await upload(file);
      if (res.error) {
        onError?.(res.error);
        break;
      }
      if (res.url) nuevas.push(res.url);
    }
    if (nuevas.length > 0) onChange([...urls, ...nuevas]);
    setUploading(false);
  };

  const handleCropConfirm = async (cropped: File) => {
    setPendingCrop(null);
    await uploadFiles([cropped]);
  };

  const hacerPortada = (idx: number) => {
    const next = urls.slice();
    const [elegida] = next.splice(idx, 1);
    next.unshift(elegida);
    onChange(next);
  };

  const remove = (idx: number) => {
    const next = urls.slice();
    next.splice(idx, 1);
    onChange(next);
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {urls.map((url, i) => (
          <div
            key={url}
            className="group border-line-soft bg-foam relative h-20 w-20 overflow-hidden rounded-[14px] border"
          >
            <Image
              src={url}
              alt={`Imagen ${i + 1}`}
              fill
              sizes="80px"
              className="object-cover"
              unoptimized
            />
            <button
              type="button"
              onClick={() => remove(i)}
              title="Quitar imagen"
              aria-label="Quitar imagen"
              className="bg-danger hover:bg-danger/90 absolute top-1 right-1 hidden h-5 w-5 items-center justify-center rounded-full text-white shadow group-hover:flex"
            >
              <X className="h-3 w-3" strokeWidth={3} />
            </button>
            {portada && i === 0 && (
              <span className="bg-deep/85 absolute right-0 bottom-0 left-0 py-0.5 text-center text-[10px] font-semibold text-white">
                Portada
              </span>
            )}
            {portada && i > 0 && (
              <button
                type="button"
                onClick={() => hacerPortada(i)}
                title="Hacer portada"
                aria-label="Hacer portada"
                className="bg-deep/85 hover:bg-deep absolute right-0 bottom-0 left-0 hidden items-center justify-center gap-1 py-0.5 text-[10px] font-semibold text-white group-hover:flex"
              >
                <Star className="h-3 w-3" />
                Portada
              </button>
            )}
          </div>
        ))}
        {urls.length < max && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="border-line-strong hover:border-primary hover:text-primary text-ink-muted/60 flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-[14px] border border-dashed bg-white transition-colors disabled:cursor-not-allowed disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <>
                <ImagePlus className="h-5 w-5" />
                <span className="text-[10px]">Agregar</span>
              </>
            )}
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        multiple={!cropEnabled}
        className="hidden"
        onChange={(e) => void handleFiles(e.target.files)}
      />
      <p className="text-ink-muted/85 mt-2 text-xs">
        {recommendedSize && (
          <>
            Tamaño recomendado: <span className="font-semibold">{recommendedSize}</span>.{' '}
          </>
        )}
        Hasta {max} imágenes. JPG, PNG, WebP o GIF (máx. 8 MB c/u).
      </p>

      {pendingCrop && cropEnabled && (
        <ImageCropperModal
          file={pendingCrop}
          aspect={cropAspectRatio!}
          recommendedSize={recommendedSize}
          onCancel={() => setPendingCrop(null)}
          onConfirm={handleCropConfirm}
        />
      )}
    </div>
  );
}
