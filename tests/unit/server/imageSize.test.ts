import { describe, expect, it } from "vitest";
import { readImageSize } from "@/server/imageSize";

/** En-têtes minimaux construits à la main (aucune image réelle nécessaire). */

function png(width: number, height: number) {
  const b = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0);
  b.writeUInt32BE(13, 8);
  b.write("IHDR", 12, "ascii");
  b.writeUInt32BE(width, 16);
  b.writeUInt32BE(height, 20);
  return b;
}

function gif(width: number, height: number) {
  const b = Buffer.alloc(13);
  b.write("GIF89a", 0, "ascii");
  b.writeUInt16LE(width, 6);
  b.writeUInt16LE(height, 8);
  return b;
}

function webpVp8x(width: number, height: number) {
  const b = Buffer.alloc(30);
  b.write("RIFF", 0, "ascii");
  b.write("WEBP", 8, "ascii");
  b.write("VP8X", 12, "ascii");
  b.writeUIntLE(width - 1, 24, 3);
  b.writeUIntLE(height - 1, 27, 3);
  return b;
}

function jpeg(width: number, height: number) {
  // SOI, APP0 (16 octets), SOF0.
  const app0 = Buffer.alloc(18);
  app0.writeUInt16BE(0xffe0, 0);
  app0.writeUInt16BE(16, 2);
  const sof = Buffer.alloc(19);
  sof.writeUInt16BE(0xffc0, 0);
  sof.writeUInt16BE(17, 2);
  sof[4] = 8;
  sof.writeUInt16BE(height, 5);
  sof.writeUInt16BE(width, 7);
  return Buffer.concat([Buffer.from([0xff, 0xd8]), app0, sof]);
}

describe("readImageSize", () => {
  it.each([
    ["PNG", png(2400, 1600)],
    ["GIF", gif(2400, 1600)],
    ["WebP", webpVp8x(2400, 1600)],
    ["JPEG", jpeg(2400, 1600)],
  ])("%s", (_, bytes) => {
    expect(readImageSize(bytes)).toEqual({ width: 2400, height: 1600 });
  });

  it("format inconnu ou en-tête tronqué : null", () => {
    expect(readImageSize(Buffer.from("%PDF-1.7 ..."))).toBeNull();
    expect(readImageSize(jpeg(10, 10).subarray(0, 12))).toBeNull();
    expect(readImageSize(new Uint8Array())).toBeNull();
  });
});
