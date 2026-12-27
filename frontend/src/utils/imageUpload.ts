/**
 * Compresses and converts uploaded image files (JPG, PNG, WEBP) for product photography.
 * - If Cloudinary cloudName & uploadPreset are configured, uploads directly to Cloudinary CDN.
 * - Otherwise resizes cleanly via HTML5 Canvas (max 1000px, 0.84 quality JPEG/WebP) so multi-image
 *   galleries store fast, sharp photos in persistent storage without external dependencies.
 */
export async function processProductImageUpload(
  file: File,
  cloudinary?: { cloudName?: string; uploadPreset?: string }
): Promise<string> {
  if (cloudinary?.cloudName && cloudinary?.uploadPreset) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', cloudinary.uploadPreset);
    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudinary.cloudName}/image/upload`,
      { method: 'POST', body: formData }
    );
    if (res.ok) {
      const json = (await res.json()) as { secure_url?: string };
      if (json.secure_url) return json.secure_url;
    }
  }

  return compressImageToDataUrl(file, 1000, 0.84);
}

function compressImageToDataUrl(file: File, maxDimension: number, quality: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        let { width, height } = img;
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
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}
