// SPDX-License-Identifier: MIT
/**
 * Share Card Generator
 *
 * Renders a birth-chart SVG onto an offscreen canvas, overlays a watermark
 * text row, and returns the result as a PNG Blob.
 *
 * Supported formats:
 *   whatsapp  → 800×800 px
 *   instagram → 1080×1080 px
 *
 * Uses only native browser APIs (XMLSerializer, OffscreenCanvas / HTMLCanvas,
 * Canvas 2D). No external packages.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ShareFormat = 'whatsapp' | 'instagram';

export interface ShareCardConfig {
  /** The SVG element that renders the birth chart. */
  chartSvgElement: SVGElement;
  /** Name of the native (shown in the watermark). */
  name:            string;
  /** English nakshatra name (shown in the watermark). */
  nakshatraName:   string;
  /** Target platform — determines output dimensions. */
  format:          ShareFormat;
  /** Display language for the watermark text. */
  lang:            'en' | 'hi';
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const DIMENSIONS: Record<ShareFormat, { width: number; height: number }> = {
  whatsapp:  { width: 800,  height: 800  },
  instagram: { width: 1080, height: 1080 },
};

/** Watermark height as a fraction of total canvas height. */
const WATERMARK_HEIGHT_FRACTION = 0.07;

/** Devanagari-safe font stack — falls back gracefully if Noto is unavailable. */
const FONT_STACK = '"Noto Sans Devanagari", "Noto Sans", Arial, sans-serif';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Serialise an SVG element to a data-URL string.
 */
function svgToDataURL(svgEl: SVGElement): string {
  const serializer = new XMLSerializer();
  let svgString    = serializer.serializeToString(svgEl);

  // Ensure XML declaration has correct encoding
  if (!svgString.startsWith('<svg') && !svgString.includes('xmlns')) {
    svgString = svgString.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }

  const encoded = encodeURIComponent(svgString);
  return `data:image/svg+xml;charset=utf-8,${encoded}`;
}

/**
 * Load an image URL and return an HTMLImageElement once loaded.
 */
function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload  = () => resolve(img);
    img.onerror = (e) => reject(new Error(`Image load failed: ${String(e)}`));
    img.src     = url;
  });
}

/**
 * Obtain a 2D rendering context from either OffscreenCanvas (preferred) or a
 * regular HTMLCanvasElement (jsdom / older-browser fallback).
 */
function createCanvas(
  width:  number,
  height: number,
): { ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D; toBlob: () => Promise<Blob> } {
  if (typeof OffscreenCanvas !== 'undefined') {
    const oc  = new OffscreenCanvas(width, height);
    const ctx = oc.getContext('2d');
    if (!ctx) throw new Error('OffscreenCanvas 2D context unavailable');
    return {
      ctx,
      toBlob: () => oc.convertToBlob({ type: 'image/png' }),
    };
  }

  // Fallback: DOM canvas
  const canvas         = document.createElement('canvas');
  canvas.width         = width;
  canvas.height        = height;
  const ctx            = canvas.getContext('2d');
  if (!ctx) throw new Error('HTMLCanvas 2D context unavailable');
  return {
    ctx,
    toBlob: () =>
      new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else reject(new Error('canvas.toBlob returned null'));
          },
          'image/png',
        );
      }),
  };
}

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------

/**
 * Generate a shareable PNG Blob from a birth-chart SVG.
 *
 * @param config  Rendering options (SVG element, name, nakshatra, format, lang).
 * @returns A PNG Blob ready for `navigator.share` or as a download link.
 */
export async function generateShareCard(config: ShareCardConfig): Promise<Blob> {
  const { chartSvgElement, name, nakshatraName, format, lang } = config;
  const { width, height } = DIMENSIONS[format];

  const { ctx, toBlob } = createCanvas(width, height);

  // --- Background fill ---
  ctx.fillStyle = '#0d1117'; // deep navy — matches app theme
  ctx.fillRect(0, 0, width, height);

  // --- Draw SVG chart ---
  const svgDataURL = svgToDataURL(chartSvgElement);
  const chartImg   = await loadImage(svgDataURL);

  // Reserve bottom strip for watermark; chart fills the rest
  const watermarkHeight = Math.round(height * WATERMARK_HEIGHT_FRACTION);
  const chartAreaHeight = height - watermarkHeight;
  ctx.drawImage(chartImg, 0, 0, width, chartAreaHeight);

  // --- Watermark strip ---
  ctx.fillStyle = 'rgba(0, 0, 0, 0.60)';
  ctx.fillRect(0, chartAreaHeight, width, watermarkHeight);

  const fontSize = Math.round(watermarkHeight * 0.45);
  ctx.font       = `${fontSize}px ${FONT_STACK}`;
  ctx.fillStyle  = '#e8d5b7'; // warm parchment
  ctx.textAlign  = 'center';
  ctx.textBaseline = 'middle';

  const watermarkText =
    lang === 'hi'
      ? `${name} · ${nakshatraName} · Vedic Rajkumar`
      : `${name} · ${nakshatraName} · Vedic Rajkumar`;

  ctx.fillText(
    watermarkText,
    width / 2,
    chartAreaHeight + watermarkHeight / 2,
    width - 32, // maxWidth — prevents overflow
  );

  return toBlob();
}
