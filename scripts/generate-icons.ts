/**
 * Generate Sellbye app icons from the brand mark (blue tile + white "S").
 * Run: bun scripts/generate-icons.ts
 */
import sharp from "sharp";
import { mkdirSync } from "fs";
import { join } from "path";

const OUT = join(process.cwd(), "public");

// Full-bleed brand background (matches --primary #0f6bdf)
const bg = `
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0b5cc9"/>
      <stop offset="1" stop-color="#1176f2"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" fill="url(#bg)"/>`;

// "S" centered — mirrors the in-app BrandMark (font-black S on primary tile)
const glyph = (fontSize: number) => `
  <text x="256" y="256"
        font-family="DejaVu Sans, Arial, sans-serif"
        font-size="${fontSize}"
        font-weight="bold"
        fill="#ffffff"
        text-anchor="middle"
        dominant-baseline="central">S</text>`;

// Maskable icons need the logo inside a ~80% safe zone
const svgFull = `<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">${bg}${glyph(300)}</svg>`;
const svgMaskable = `<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">${bg}${glyph(220)}</svg>`;

async function main() {
  mkdirSync(join(OUT, "icons"), { recursive: true });

  const full512 = Buffer.from(svgFull);
  const maskable512 = Buffer.from(svgMaskable);

  // Launcher / PWA icons
  await sharp(full512).resize(512, 512).png().toFile(join(OUT, "icons/icon-512.png"));
  await sharp(full512).resize(192, 192).png().toFile(join(OUT, "icons/icon-192.png"));

  // Maskable (Android adaptive icons crop up to 33%)
  await sharp(maskable512).resize(512, 512).png().toFile(join(OUT, "icons/icon-512-maskable.png"));

  // Apple touch icon (iOS home screen)
  await sharp(full512).resize(180, 180).png().toFile(join(OUT, "apple-touch-icon.png"));

  // Favicon 32px for crisp small tabs
  await sharp(full512).resize(32, 32).png().toFile(join(OUT, "icons/icon-32.png"));

  console.log("Icons generated in public/icons");
}

main();
