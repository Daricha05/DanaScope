/**
 * Dimensions d'une image à partir de ses premiers octets (PNG, GIF, WebP, JPEG), sans
 * dépendance. Renvoie null si le format n'est pas reconnu ou si l'en-tête est incomplet.
 */

export interface ImageSize {
  width: number;
  height: number;
}

/** Octets à lire en tête de fichier : suffisant pour l'en-tête JPEG (EXIF compris, le plus souvent). */
export const IMAGE_HEADER_BYTES = 256 * 1024;

export function readImageSize(bytes: Uint8Array): ImageSize | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const ascii = (offset: number, length: number) =>
    offset + length <= bytes.length
      ? String.fromCharCode(...bytes.subarray(offset, offset + length))
      : "";

  // PNG : signature, puis chunk IHDR (largeur et hauteur sur 4 octets, gros-boutiste).
  if (bytes.length >= 24 && ascii(1, 3) === "PNG" && ascii(12, 4) === "IHDR") {
    return valid(view.getUint32(16), view.getUint32(20));
  }

  // GIF : « GIF87a » / « GIF89a », puis largeur et hauteur sur 2 octets (petit-boutiste).
  if (bytes.length >= 10 && ascii(0, 3) === "GIF") {
    return valid(view.getUint16(6, true), view.getUint16(8, true));
  }

  // WebP : conteneur RIFF, trois variantes de chunk.
  if (bytes.length >= 30 && ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP") {
    const chunk = ascii(12, 4);
    if (chunk === "VP8X") {
      const w = 1 + (bytes[24]! | (bytes[25]! << 8) | (bytes[26]! << 16));
      const h = 1 + (bytes[27]! | (bytes[28]! << 8) | (bytes[29]! << 16));
      return valid(w, h);
    }
    if (chunk === "VP8 ") {
      return valid(view.getUint16(26, true) & 0x3fff, view.getUint16(28, true) & 0x3fff);
    }
    if (chunk === "VP8L") {
      const b = view.getUint32(21, true);
      return valid((b & 0x3fff) + 1, ((b >> 14) & 0x3fff) + 1);
    }
    return null;
  }

  // JPEG : parcours des segments jusqu'au marqueur SOF (début de trame).
  if (bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    let offset = 2;
    while (offset + 9 < bytes.length) {
      if (bytes[offset] !== 0xff) return null;
      const marker = bytes[offset + 1]!;
      if (marker === 0xff) {
        offset += 1; // octet de bourrage
        continue;
      }
      const length = view.getUint16(offset + 2);
      const isSof =
        marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
      if (isSof) return valid(view.getUint16(offset + 7), view.getUint16(offset + 5));
      offset += 2 + length;
    }
  }
  return null;
}

const valid = (width: number, height: number): ImageSize | null =>
  width > 0 && height > 0 ? { width, height } : null;
