/** Aspect ratio from an uploaded logo's file name (…-600x174.png), so the site can size it without loading it. */
export function logoAspect(url: string): number | null {
  const m = url.match(/-(\d+)x(\d+)\.png$/);
  return m && +m[1] && +m[2] ? +m[1] / +m[2] : null;
}

export type Box = { x: number; y: number; w: number; h: number };

/**
 * Where the logo is inside RGBA pixels, ignoring transparent or white margins.
 * "invisible" = nothing that would show on the site's white card (empty, or a white logo for dark backgrounds).
 */
export function logoBounds(px: Uint8ClampedArray, w: number, h: number): Box | "invisible" {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      // colour as seen on white
      const a = px[i + 3] / 255;
      const lightest = 255 - Math.max(255 - px[i], 255 - px[i + 1], 255 - px[i + 2]) * a;
      if (lightest > 240) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  return x1 < 0 ? "invisible" : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
