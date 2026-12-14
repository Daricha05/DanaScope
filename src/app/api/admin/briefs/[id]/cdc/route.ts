import { NextResponse } from "next/server";
import { cdcFileName } from "@/lib/brief/cdc";
import { getBriefCdc } from "@/server/admin";
import { getCurrentUser } from "@/server/auth";
import { renderCdcDocx } from "@/server/cdc/docx";
import { renderCdcPdf } from "@/server/cdc/pdf";
import { apiError, noStore, withErrors } from "@/server/http";
import { contentDisposition } from "@/server/storage";

type Context = { params: Promise<{ id: string }> };

const TYPES = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
} as const;

/** Cahier des charges téléchargé : `?format=pdf` (par défaut) ou `?format=docx`. */
export const GET = withErrors(async (request: Request, { params }: Context) => {
  if (!(await getCurrentUser())) return apiError("UNAUTHORIZED");
  const found = await getBriefCdc((await params).id);
  if (!found) return apiError("NOT_FOUND");

  const format = new URL(request.url).searchParams.get("format") === "docx" ? "docx" : "pdf";
  const body = format === "pdf" ? await renderCdcPdf(found.cdc) : await renderCdcDocx(found.cdc);
  return new NextResponse(new Uint8Array(body), {
    headers: {
      ...noStore,
      "Content-Type": TYPES[format],
      "Content-Disposition": contentDisposition(cdcFileName(found.cdc, format)),
    },
  });
});
