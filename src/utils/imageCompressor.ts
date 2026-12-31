/**
 * Client-side image compressor for EG4 Lite Movil.
 * Accepts files up to 10 MB and resizes them to max 360px side so IndexedDB
 * stays fast and lightweight on mobile devices.
 */

export interface CompressOptions {
  maxDimension?: number;
  quality?: number;
  preserveTransparency?: boolean;
  maxInputBytes?: number;
}

const DEFAULT_MAX_INPUT = 10 * 1024 * 1024; // 10 MB

export function compressImageFile(file: File, options: CompressOptions = {}): Promise<string> {
  const {
    maxDimension = 360,
    quality = options.preserveTransparency ? 0.82 : 0.72,
    preserveTransparency = false,
    maxInputBytes = DEFAULT_MAX_INPUT,
  } = options;

  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('El archivo seleccionado no es una imagen válida.'));
      return;
    }
    if (file.size > maxInputBytes) {
      reject(new Error('La imagen supera el límite máximo permitido de 10 MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onerror = () => reject(new Error('No se pudo procesar la imagen.'));
      img.onload = () => {
        try {
          let width = img.naturalWidth || img.width;
          let height = img.naturalHeight || img.height;

          if (width > maxDimension || height > maxDimension) {
            if (width >= height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, width);
          canvas.height = Math.max(1, height);
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(dataUrl);
            return;
          }

          if (!preserveTransparency) {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }

          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          if (preserveTransparency) {
            // Try WebP with transparency if supported, else PNG
            const webp = canvas.toDataURL('image/webp', quality);
            if (webp.startsWith('data:image/webp')) {
              resolve(webp);
            } else {
              resolve(canvas.toDataURL('image/png'));
            }
          } else {
            resolve(canvas.toDataURL('image/jpeg', quality));
          }
        } catch {
          resolve(dataUrl);
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
