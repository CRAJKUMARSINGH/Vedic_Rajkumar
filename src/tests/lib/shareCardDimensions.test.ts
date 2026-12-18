/**
 * Task 6.4 — share-card output dimensions.
 *
 * Asserts the canvas allocated for each share format matches the design
 * contract: whatsapp → 800×800, instagram → 1080×1080.
 *
 * `OffscreenCanvas` is stubbed so the constructor arguments (the format
 * dimensions) can be captured. Inputs are synthetic — no real seed-bank data.
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import { generateShareCard, type ShareFormat } from '@/lib/shareCard';

const canvasCalls: Array<{ width: number; height: number }> = [];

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

/** OffscreenCanvas stand-in that records the dimensions it was constructed with. */
class MockOffscreenCanvas {
  width: number;
  height: number;
  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    canvasCalls.push({ width, height });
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

beforeEach(() => {
  canvasCalls.length = 0;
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

describe('generateShareCard dimensions (Task 6.4)', () => {
  const expected: Record<ShareFormat, { width: number; height: number }> = {
    whatsapp: { width: 800, height: 800 },
    instagram: { width: 1080, height: 1080 },
  };

  (Object.keys(expected) as ShareFormat[]).forEach((format) => {
    it(`${format} → ${expected[format].width}×${expected[format].height}`, async () => {
      await generateShareCard({
        chartSvgElement: makeSvg(),
        name: 'Test Native',
        nakshatraName: 'Rohini',
        format,
        lang: 'en',
      });

      expect(canvasCalls).toHaveLength(1);
      expect(canvasCalls[0]).toEqual(expected[format]);
    });
  });
});
