/**
 * Task 6.3 — share-card generation (Property 10).
 *
 * Property 10: `generateShareCard` resolves to a PNG `Blob` with `size > 0`
 * for both the whatsapp and instagram formats.
 *
 * jsdom has no real canvas/Image pipeline, so `Image` and `OffscreenCanvas`
 * are stubbed. Inputs are synthetic — no real seed-bank birth data.
 */

import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { generateShareCard, type ShareFormat } from '@/lib/shareCard';

/** Minimal Image stand-in that fires `onload` as soon as `src` is set. */
class MockImage {
  onload: (() => void) | null = null;
  onerror: ((e: unknown) => void) | null = null;
  private _src = '';
  set src(value: string) {
    this._src = value;
    queueMicrotask(() => this.onload?.());
  }
  get src(): string {
    return this._src;
  }
}

/** Minimal OffscreenCanvas stand-in returning a cheap 2D context. */
class MockOffscreenCanvas {
  width: number;
  height: number;
  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
  }
  getContext(): Record<string, unknown> {
    return {
      fillStyle: '',
      fillRect: vi.fn(),
      drawImage: vi.fn(),
      font: '',
      fillText: vi.fn(),
      textAlign: '',
      textBaseline: '',
    };
  }
  convertToBlob(): Promise<Blob> {
    return Promise.resolve(new Blob(['png-bytes'], { type: 'image/png' }));
  }
}

const g = globalThis as unknown as { Image: unknown; OffscreenCanvas: unknown };
const originalImage = g.Image;
const originalOffscreen = g.OffscreenCanvas;

beforeAll(() => {
  g.Image = MockImage;
  g.OffscreenCanvas = MockOffscreenCanvas;
});

afterAll(() => {
  g.Image = originalImage;
  g.OffscreenCanvas = originalOffscreen;
});

function makeSvg(): SVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '400');
  svg.setAttribute('height', '400');
  const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  rect.setAttribute('width', '400');
  rect.setAttribute('height', '400');
  svg.appendChild(rect);
  return svg;
}

describe('generateShareCard (Task 6.3 — Property 10)', () => {
  const formats: ShareFormat[] = ['whatsapp', 'instagram'];

  for (const format of formats) {
    it(`${format} — resolves to a non-empty image/png Blob`, async () => {
      const blob = await generateShareCard({
        chartSvgElement: makeSvg(),
        name: 'Test Native',
        nakshatraName: 'Rohini',
        format,
        lang: 'en',
      });

      expect(blob).toBeInstanceOf(Blob);
      expect(blob.type).toBe('image/png');
      expect(blob.size).toBeGreaterThan(0);
    });
  }
});
