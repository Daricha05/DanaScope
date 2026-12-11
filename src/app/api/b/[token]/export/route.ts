import { NextResponse } from "next/server";
import { buildExport, exportFileName } from "@/lib/brief/export";
import { getBriefForExport } from "@/server/briefs";
import { apiError, limitByIp, noStore, withErrors } from "@/server/http";

type Context = { params: Promise<{ token: string }> };

/**
 * Brief au format JSON (DATA_MODEL.md §4). `?download=1` : fichier joint
 * `brief-<entreprise>-<référence>.json` ; sinon affichage (fenêtre « Voir »).
 */
export const GET = withErrors(async (request: Request, { params }: Context) => {
  const limited = await limitByIp(request);
  if (limited) return limited;
  const found = await getBriefForExport((await params).token);
  if (!found) return apiError("NOT_FOUND");

  const body = JSON.stringify(buildExport(found.brief, found.files), null, 2);
  const download = new URL(request.url).searchParams.has("download");
  const name = exportFileName(found.brief.reference, found.brief.data);
  return new NextResponse(body, {
    headers: {
      ...noStore,
      "Content-Type": "application/json; charset=utf-8",
      ...(download && {
        "Content-Disposition": `attachment; filename="${name}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      }),
    },
  });
});
