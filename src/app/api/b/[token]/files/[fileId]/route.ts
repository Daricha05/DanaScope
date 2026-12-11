import { NextResponse } from "next/server";
import type { FileResponse } from "@/lib/api/brief";
import { confirmUpload, deleteFile } from "@/server/files";
import { fileError, limitByIp, limitFiles, noStore, withErrors } from "@/server/http";

type Context = { params: Promise<{ token: string; fileId: string }> };

/** Confirmation après l'envoi direct vers le stockage (étape 5). */
export const PATCH = withErrors(async (request: Request, { params }: Context) => {
  const { token, fileId } = await params;
  const limited = (await limitByIp(request)) ?? (await limitFiles(token));
  if (limited) return limited;

  const result = await confirmUpload(token, fileId);
  if (!result.ok) return fileError(result);
  return NextResponse.json<FileResponse>({ file: result.file }, { headers: noStore });
});

/** Suppression logique (étape 6) ; le client retire l'id de ses réponses. */
export const DELETE = withErrors(async (request: Request, { params }: Context) => {
  const { token, fileId } = await params;
  const limited = (await limitByIp(request)) ?? (await limitFiles(token));
  if (limited) return limited;

  const result = await deleteFile(token, fileId);
  if (!result.ok) return fileError(result);
  return new NextResponse(null, { status: 204, headers: noStore });
});
