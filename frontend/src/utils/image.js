/**
 * Reads an image file and returns a resized, compressed data URL so it can be
 * submitted through the existing JSON API (no dedicated upload endpoint).
 */
export const fileToCompressedDataUrl = (file, maxWidth = 1100, quality = 0.72) =>
  new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No file selected'));
      return;
    }

    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file'));
      return;
    }

    const reader = new FileReader();

    reader.onerror = () => reject(new Error('Could not read the image file'));

    reader.onload = () => {
      const image = new Image();

      image.onerror = () => reject(new Error('Could not load the image'));

      image.onload = () => {
        const scale = Math.min(1, maxWidth / image.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);

        const context = canvas.getContext('2d');
        context.drawImage(image, 0, 0, canvas.width, canvas.height);

        resolve(canvas.toDataURL('image/jpeg', quality));
      };

      image.src = reader.result;
    };

    reader.readAsDataURL(file);
  });
