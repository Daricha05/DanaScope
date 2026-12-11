import { NextResponse } from "next/server";
import {
  contentDisposition,
  isSafeKey,
  localSecret,
  readLocalObject,
  storageDriver,
  verifyLocalGrant,
  writeLocalObject,
  type LocalGrant,
} from "@/server/storage";

/**
 * Pilote de stockage `local` (développement) : imite les URL présignées de S3.
 * PUT écrit l'objet, GET le lit ; chaque URL est signée (HMAC) et expire.
 * Avec le pilote `s3`, cette route n'existe pas (404).
 */

type Context = { params: Promise<{ key: string[] }> };

const deny = (status: number, message: string) =>
  new NextResponse(message, { status, headers: { "Cache-Control": "no-store" } });

async function grantFrom(request: Request, context: Context, op: LocalGrant["op"]) {
  if (storageDriver() !== "local") return null;
  const key = (await context.params).key.join("/");
  if (!isSafeKey(key)) return null;
  const q = new URL(request.url).searchParams;
  if (q.get("op") !== op) return null;
  const size = q.get("size");
  const grant: LocalGrant = {
    op,
    key,
    exp: Number(q.get("exp")),
    type: q.get("type") ?? undefined,
    size: size === null ? undefined : Number(size),
    name: q.get("name") ?? undefined,
  };
  return verifyLocalGrant(grant, q.get("sig") ?? "", localSecret()) ? grant : null;
}

export async function PUT(request: Request, context: Context) {
  const grant = await grantFrom(request, context, "put");
  if (!grant) return deny(403, "Signature invalide ou expirée.");
  const contentType = request.headers.get("content-type")?.split(";")[0]?.trim();
  if (!contentType || contentType !== grant.type) return deny(400, "Type de contenu inattendu.");
  const declared = Number(request.headers.get("content-length"));
  if (grant.size !== undefined && declared > grant.size) return deny(413, "Fichier trop volumineux.");

  const body = new Uint8Array(await request.arrayBuffer());
  if (grant.size !== undefined && body.byteLength > grant.size) {
    return deny(413, "Fichier trop volumineux.");
  }
  await writeLocalObject(grant.key, body, contentType);
  return new NextResponse(null, { status: 200 });
}

export async function GET(request: Request, context: Context) {
  const grant = await grantFrom(request, context, "get");
  if (!grant) return deny(403, "Signature invalide ou expirée.");
  const object = await readLocalObject(grant.key);
  if (!object) return deny(404, "Fichier introuvable.");
  return new NextResponse(new Uint8Array(object.body), {
    headers: {
      "Content-Type": object.contentType,
      "Content-Length": String(object.body.byteLength),
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
      // Un SVG ouvert directement ne doit pas pouvoir exécuter de script (ARCHITECTURE.md §5).
      "Content-Security-Policy": "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox",
      ...(grant.name && { "Content-Disposition": contentDisposition(grant.name) }),
    },
  });
}
