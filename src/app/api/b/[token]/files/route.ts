import { NextResponse } from "next/server";
import { uploadRequestSchema, type UploadTicket } from "@/lib/api/brief";
import { createUpload } from "@/server/files";
import {
  apiError,
  fileError,
  limitByIp,
  limitFiles,
  noStore,
  readJson,
  withErrors,
} from "@/server/http";

type Context = { params: Promise<{ token: string }> };

/** Demande d'URL d'envoi présignée (ARCHITECTURE.md §5, étape 3). */
export const POST = withErrors(async (request: Request, { params }: Context) => {
  const { token } = await params;
  const limited = (await limitByIp(request)) ?? (await limitFiles(token));
  if (limited) return limited;

  const body = uploadRequestSchema.safeParse(await readJson(request));
  if (!body.success) return apiError("INVALID_REQUEST");

  const result = await createUpload(token, body.data);
  if (!result.ok) return fileError(result);
  return NextResponse.json<UploadTicket>(
    { fileId: result.fileId, uploadUrl: result.uploadUrl, headers: result.headers },
    { status: 201, headers: noStore },
  );
});
