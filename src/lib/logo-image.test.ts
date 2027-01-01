import { describe, expect, it } from "vitest";
import { logoAspect, logoBounds } from "./logo-image";

/** 5x4 image filled with `bg`, pixels at (1,1) and (3,2) set to `ink`. */
const img = (bg: number[], ink: number[]) => {
  const px = new Uint8ClampedArray(5 * 4 * 4);
  for (let i = 0; i < 20; i++) px.set(bg, i * 4);
  for (const [x, y] of [[1, 1], [3, 2]]) px.set(ink, (y * 5 + x) * 4);
  return px;
};
const box = { x: 1, y: 1, w: 3, h: 2 };

describe("logoBounds", () => {
  it("trims transparent margins", () => expect(logoBounds(img([0, 0, 0, 0], [200, 0, 0, 255]), 5, 4)).toEqual(box));
  it("trims white margins", () => expect(logoBounds(img([255, 255, 255, 255], [0, 0, 0, 255]), 5, 4)).toEqual(box));
  it("keeps a coloured background", () => expect(logoBounds(img([230, 0, 20, 255], [255, 255, 255, 255]), 5, 4)).toEqual({ x: 0, y: 0, w: 5, h: 4 }));
  it("keeps yellow (bright, but not white)", () => expect(logoBounds(img([0, 0, 0, 0], [255, 240, 0, 255]), 5, 4)).toEqual(box));
  it("white logo on transparent is invisible", () => expect(logoBounds(img([0, 0, 0, 0], [255, 255, 255, 255]), 5, 4)).toBe("invisible"));
  it("empty image is invisible", () => expect(logoBounds(img([0, 0, 0, 0], [0, 0, 0, 0]), 5, 4)).toBe("invisible"));
});

describe("logoAspect", () => {
  it.each([["https://x/brands/a-600x150.png", 4], ["https://x/brands/a.png", null], ["https://x/a-600x0.png", null]])("%s", (u, a) => expect(logoAspect(u)).toBe(a));
});
