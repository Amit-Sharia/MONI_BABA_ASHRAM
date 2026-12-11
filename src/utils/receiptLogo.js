/**
 * Helper to convert SVG logo to a PNG data URL for jsPDF embedding
 */
import logoSvgUrl from '../assets/logo.webp';

let cachedLogoPng = null;

export async function getReceiptLogoDataUrl() {
  if (cachedLogoPng) return cachedLogoPng;
  if (typeof window === 'undefined') return null;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 520;
        canvas.height = 90;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0, 520, 90);
        cachedLogoPng = canvas.toDataURL('image/png');
        resolve(cachedLogoPng);
      } catch (e) {
        console.warn('Could not rasterize logo for PDF:', e);
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = logoSvgUrl;
  });
}
