import { CanvasTexture, LinearFilter } from "three";

const KATAKANA = "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン";
export const GLYPHS = `${KATAKANA}0123456789Z:.=*+`.padEnd(64, "ー").slice(0, 64);
export const FONT = '"DotGothic16", monospace';

/** The scene paints its own text, so both parts of the font have to be ready. */
export const fontReady = Promise.all([
  document.fonts.load(`64px ${FONT}`, "Aa0"),
  document.fonts.load(`64px ${FONT}`, KATAKANA),
]).catch(() => []);

let atlas: CanvasTexture | undefined;
/** 8 by 8 sheet of glyphs, white on black. */
export function glyphAtlas() {
  if (atlas) return atlas;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#000";
  c.fillRect(0, 0, 512, 512);
  c.fillStyle = "#fff";
  c.font = `54px ${FONT}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  // Mirrored, as in the film.
  [...GLYPHS].forEach((g, i) => {
    c.setTransform(-1, 0, 0, 1, (i % 8) * 64 + 32, Math.floor(i / 8) * 64 + 34);
    c.fillText(g, 0, 0);
  });
  atlas = new CanvasTexture(canvas);
  atlas.generateMipmaps = false;
  atlas.minFilter = LinearFilter;
  return atlas;
}

/** GLSL: samples glyph number i (0 to 63) at uv p within a cell. */
export const sampleGlyph = /* glsl */ `
  uniform sampler2D uAtlas;
  float glyph(float i, vec2 p) {
    vec2 cell = vec2(mod(i, 8.0), 7.0 - floor(i / 8.0));
    return texture2D(uAtlas, (cell + clamp(p, 0.02, 0.98)) / 8.0).r;
  }
`;
