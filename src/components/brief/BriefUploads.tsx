"use client";

import { useMemo, type ReactNode } from "react";
import type { UploadLimits } from "@/lib/brief/files";
import { UploaderProvider } from "./fields/FileDropField";
import { createS3Uploader } from "./fields/uploader";

/** Branche l'envoi réel des fichiers (URL présignées) avec les limites du serveur. */
export function BriefUploads({
  token,
  limits,
  children,
}: {
  token: string;
  limits: UploadLimits;
  children: ReactNode;
}) {
  const uploader = useMemo(() => createS3Uploader(token, limits), [token, limits]);
  return <UploaderProvider value={uploader}>{children}</UploaderProvider>;
}
