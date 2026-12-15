import sharp from "sharp";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const root = process.cwd();
const source = join(root, "public", "icon.svg");
const outFile = join(root, "public", "favicon.ico");
const SIZES = [16, 32, 48];

const images = await Promise.all(
  SIZES.map(async (size) => {
    const png = await sharp(source).resize(size, size).png().toBuffer();
    const meta = await sharp(png).metadata();
    if (meta.width !== size || meta.height !== size) {
      throw new Error(`gen-favicon: rendered ${meta.width}x${meta.height}, expected ${size}x${size}`);
    }
    return { size, png };
  }),
);

const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(images.length, 4);

let offset = 6 + images.length * 16;
const entries = images.map(({ size, png }) => {
  const entry = Buffer.alloc(16);
  entry.writeUInt8(size >= 256 ? 0 : size, 0);
  entry.writeUInt8(size >= 256 ? 0 : size, 1);
  entry.writeUInt8(0, 2);
  entry.writeUInt8(0, 3);
  entry.writeUInt16LE(1, 4);
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(png.length, 8);
  entry.writeUInt32LE(offset, 12);
  offset += png.length;
  return entry;
});

mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, Buffer.concat([header, ...entries, ...images.map((image) => image.png)]));

const check = readFileSync(outFile);
if (check.readUInt16LE(2) !== 1 || check.readUInt16LE(4) !== images.length) {
  throw new Error("gen-favicon: written ICO header does not match the generated entries");
}
console.log(`OK: wrote ${resolve(outFile)} (${SIZES.join(", ")} PNG entries)`);
