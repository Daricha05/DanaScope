import { describe, expect, it } from "vitest";
import {
  checkFile,
  DEFAULT_UPLOAD_LIMITS,
  fileProblemMessage,
  limitsFromEnv,
  resolveMimeType,
  shouldCompress,
  storageFileName,
} from "@/lib/brief/files";

const MB = 1024 * 1024;
const limits = DEFAULT_UPLOAD_LIMITS;

describe("limites", () => {
  it("lues dans l'environnement, valeurs par défaut sinon", () => {
    expect(limitsFromEnv({})).toEqual({ fileBytes: 10 * MB, videoBytes: 50 * MB, totalBytes: 150 * MB });
    expect(limitsFromEnv({ UPLOAD_MAX_FILE_MB: "5", UPLOAD_MAX_TOTAL_MB: "abc" })).toEqual({
      fileBytes: 5 * MB,
      videoBytes: 50 * MB,
      totalBytes: 150 * MB,
    });
  });
});

describe("types acceptés", () => {
  it("types MIME de ARCHITECTURE.md §5, .ai/.eps sans type", () => {
    expect(resolveMimeType({ type: "image/png", name: "a.png" })).toBe("image/png");
    expect(resolveMimeType({ type: "", name: "logo.AI" })).toBe("application/postscript");
    expect(resolveMimeType({ type: "", name: "logo.eps" })).toBe("application/postscript");
    expect(resolveMimeType({ type: "application/zip", name: "a.zip" })).toBeNull();
    expect(resolveMimeType({ type: "text/html", name: "a.html" })).toBeNull();
  });
});

describe("checkFile", () => {
  it("un PDF de 12 Mo est refusé avec un message clair", () => {
    const problem = checkFile({ type: "application/pdf", name: "plaquette.pdf", size: 12 * MB }, 0, limits);
    expect(problem).toEqual({ code: "SIZE", name: "plaquette.pdf", max: 10 * MB, video: false });
    expect(fileProblemMessage(problem!)).toBe(
      "« plaquette.pdf » dépasse 10 Mo. Réduisez sa taille puis réessayez.",
    );
  });

  it("vidéo : 50 Mo ; total du brief : 150 Mo", () => {
    expect(checkFile({ type: "video/mp4", name: "v.mp4", size: 40 * MB }, 0, limits)).toBeNull();
    expect(checkFile({ type: "video/mp4", name: "v.mp4", size: 60 * MB }, 0, limits)).toMatchObject({
      code: "SIZE",
      video: true,
    });
    expect(
      checkFile({ type: "application/pdf", name: "a.pdf", size: 2 * MB }, 149 * MB, limits),
    ).toEqual({ code: "TOTAL", max: 150 * MB });
  });

  it("type refusé ; skipSize ne vérifie que le type", () => {
    expect(checkFile({ type: "application/zip", name: "a.zip", size: 1 }, 0, limits)).toMatchObject({
      code: "TYPE",
    });
    expect(
      checkFile({ type: "image/jpeg", name: "p.jpg", size: 30 * MB }, 0, limits, { skipSize: true }),
    ).toBeNull();
  });
});

describe("shouldCompress", () => {
  it("JPEG, PNG, WebP de plus de 1 Mo, jamais SVG, PDF ni logo", () => {
    expect(shouldCompress({ type: "image/jpeg", size: 8 * MB }, "photos_products")).toBe(true);
    expect(shouldCompress({ type: "image/webp", size: 2 * MB }, "product_photo")).toBe(true);
    expect(shouldCompress({ type: "image/jpeg", size: 500 * 1024 }, "other")).toBe(false);
    expect(shouldCompress({ type: "image/svg+xml", size: 8 * MB }, "other")).toBe(false);
    expect(shouldCompress({ type: "application/pdf", size: 8 * MB }, "other")).toBe(false);
    expect(shouldCompress({ type: "image/png", size: 8 * MB }, "logo")).toBe(false);
  });
});

describe("storageFileName", () => {
  it("nom sûr, extension conservée ou déduite du type", () => {
    expect(storageFileName("Mon Logo (Été) 1.PNG", "image/png")).toBe("mon-logo-ete-1.png");
    expect(storageFileName("../../etc/passwd", "application/pdf")).toBe("passwd.pdf");
    expect(storageFileName("C:\\Users\\a\\Photo.JPG", "image/jpeg")).toBe("photo.jpg");
    expect(storageFileName("photo", "image/jpeg")).toBe("photo.jpg");
    expect(storageFileName("★★★.weird-ext!", "image/gif")).toBe("fichier.gif");
  });
});
