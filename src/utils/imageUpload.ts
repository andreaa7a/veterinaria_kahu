/**
 * Lee un archivo de imagen local y lo redimensiona a un tamaño compacto
 * (máximo 480 px) en formato JPEG para guardarlo de forma segura en localStorage.
 */
export function resizeImageFileToDataUrl(
  file: File,
  maxSize = 480,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('El archivo seleccionado no es una imagen válida.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      reject(new Error('No pudimos leer el archivo de imagen.'));
    };

    reader.onload = () => {
      const dataUrl = reader.result;
      if (typeof dataUrl !== 'string') {
        reject(new Error('Formato de imagen no compatible.'));
        return;
      }

      const img = new Image();
      img.onerror = () => {
        reject(new Error('No pudimos procesar la imagen seleccionada.'));
      };

      img.onload = () => {
        const { width, height } = img;
        if (!width || !height) {
          reject(new Error('Dimensiones de imagen no válidas.'));
          return;
        }

        let targetWidth = width;
        let targetHeight = height;

        if (width > maxSize || height > maxSize) {
          if (width >= height) {
            targetWidth = maxSize;
            targetHeight = Math.round((height * maxSize) / width);
          } else {
            targetHeight = maxSize;
            targetWidth = Math.round((width * maxSize) / height);
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetWidth, targetHeight);
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        try {
          const compressed = canvas.toDataURL('image/jpeg', quality);
          resolve(compressed);
        } catch {
          resolve(dataUrl);
        }
      };

      img.src = dataUrl;
    };

    reader.readAsDataURL(file);
  });
}
