"use client";

import { CircleCheck, CloudUpload, FileText, Trash2 } from "lucide-react";
import { createContext, useContext, useId, useRef, useState, type DragEvent } from "react";
import { getIn } from "@/lib/brief/path";
import type { Option } from "@/lib/brief/options";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { UploadedFile } from "@/stores/briefStore";
import { useBriefStore, useBriefStoreApi } from "../BriefStoreProvider";
import { type BaseFieldProps, FieldShell, useField } from "./Field";
import { checkFile, fileProblemMessage, shouldCompress } from "@/lib/brief/files";
import { fakeUploader, formatBytes, UploadError, type Uploader } from "./uploader";

const UploaderContext = createContext<Uploader>(fakeUploader);

/** Uploader du questionnaire (envoi présigné) ; par défaut `fakeUploader` (/dev/fields). */
export const UploaderProvider = UploaderContext.Provider;

interface Pending {
  key: string;
  name: string;
  progress: number;
}

export interface FileDropFieldProps extends BaseFieldProps {
  /** Catégorie des fichiers envoyés (ex. "logo"). Ignorée si `categories` est fourni. */
  category: string;
  /** Sélecteur « Type de document » : le client choisit la catégorie avant l'envoi. */
  categories?: readonly Option[];
  /** Attribut `accept` du sélecteur de fichiers. */
  accept?: string;
  /** Un seul fichier : la valeur est un id ou null (ex. photo d'un produit). */
  single?: boolean;
  /** Affiche la jauge « N fichiers dans votre brief · X Mo sur 150 Mo ». */
  showQuota?: boolean;
}

/**
 * Zone d'envoi de fichiers (DESIGN_SYSTEM.md §6) : glisser-déposer ou « Parcourir »,
 * vérification du type et de la taille avant l'envoi, progression, aperçu, suppression.
 */
export function FileDropField({
  path,
  label,
  optional = true,
  hint,
  className,
  category,
  categories,
  accept,
  single = false,
  showQuota = false,
}: FileDropFieldProps) {
  const uploader = useContext(UploaderContext);
  const limits = uploader.limits;
  const storeApi = useBriefStoreApi();
  const { value, error, ids } = useField<string[] | string | null>(path);
  const filesById = useBriefStore((s) => s.files);
  const inputRef = useRef<HTMLInputElement>(null);
  const statusId = useId();
  const [pending, setPending] = useState<Pending[]>([]);
  const [problems, setProblems] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const [pickedCategory, setChosenCategory] = useState(categories?.[0]?.code ?? category);
  // La liste peut changer (types cochés à l'étape 7) : le choix doit en faire partie.
  const chosenCategory =
    categories && !categories.some((c) => c.code === pickedCategory)
      ? (categories[0]?.code ?? category)
      : pickedCategory;

  const fileIds = single ? (value ? [value as string] : []) : ((value as string[] | null) ?? []);
  const allFiles = Object.values(filesById);
  const totalBytes = allFiles.reduce((sum, f) => sum + f.size, 0);
  const categoryLabel = (code: string) => categories?.find((c) => c.code === code)?.label ?? code;

  const isDisabled = () => inputRef.current?.matches(":disabled") ?? false;

  /** Valeur courante lue dans le store (et non dans la closure) : les envois sont asynchrones. */
  const currentIds = (): string[] => {
    const current = getIn(storeApi.getState().data, path) as string[] | string | null;
    return single ? (current ? [current as string] : []) : ((current as string[] | null) ?? []);
  };

  const remove = async (id: string) => {
    const { set, removeFile } = storeApi.getState();
    set(path, single ? null : currentIds().filter((x) => x !== id));
    removeFile(id);
    try {
      await uploader.remove(id);
    } catch {
      // Déjà retiré des réponses : le nettoyage du stockage s'en chargera.
    }
  };

  const addFiles = (list: FileList | File[]) => {
    const files = Array.from(list).slice(0, single ? 1 : undefined);
    const errors: string[] = [];
    const fileCategory = categories ? chosenCategory : category;
    let total = totalBytes;
    for (const file of files) {
      // Une photo compressible est revérifiée après compression (par l'uploader).
      const compressible = shouldCompress(file, fileCategory);
      const problem = checkFile(file, total, limits, { skipSize: compressible });
      if (problem) {
        errors.push(fileProblemMessage(problem));
        continue;
      }
      if (!compressible) total += file.size;
      void send(file, fileCategory);
    }
    setProblems(errors);
  };

  const send = async (file: File, fileCategory: string) => {
    const key = `${file.name}-${file.size}-${Math.random()}`;
    setPending((p) => [...p, { key, name: file.name, progress: 0 }]);
    try {
      const result = await uploader.upload({
        file,
        field: path,
        category: fileCategory,
        usedBytes: Object.values(storeApi.getState().files).reduce((sum, f) => sum + f.size, 0),
        onProgress: (progress) =>
          setPending((p) => p.map((x) => (x.key === key ? { ...x, progress } : x))),
      });
      const uploaded: UploadedFile = {
        id: result.id,
        name: result.name,
        size: result.size,
        mimeType: result.mimeType,
        category: fileCategory,
        previewUrl: result.previewUrl,
      };
      const { set, addFile } = storeApi.getState();
      const previous = currentIds();
      addFile(uploaded);
      set(path, single ? uploaded.id : [...previous, uploaded.id]);
      if (single) for (const old of previous) void remove(old);
    } catch (error) {
      const message =
        error instanceof UploadError && error.message
          ? error.message
          : `L'envoi de « ${file.name} » a échoué. Vérifiez votre connexion et réessayez.`;
      setProblems((p) => [...p, message]);
    } finally {
      setPending((p) => p.filter((x) => x.key !== key));
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (!isDisabled() && e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
  };

  const hideZone = single && (fileIds.length > 0 || pending.length > 0);

  return (
    <FieldShell {...{ path, ids, label, optional, hint, error, className }}>
      <div className="grid grid-cols-1 gap-2.5">
        {categories ? (
          <label className="grid gap-1.5 text-sm text-ink-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
            Type de document
            <select
              value={chosenCategory}
              onChange={(e) => setChosenCategory(e.target.value)}
              className="h-11 w-full min-w-0 rounded-md border border-input bg-card px-3 text-base text-ink sm:w-auto sm:max-w-full"
            >
              {categories.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        {hideZone ? null : (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (!isDisabled()) setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={cn(
              "grid justify-items-center gap-1.5 rounded-lg border-2 border-dashed px-4 py-6 text-center transition-colors",
              dragging ? "border-primary bg-primary-soft" : "border-line-strong bg-soft/50",
              error && "border-err",
            )}
          >
            <CloudUpload className="size-8 text-primary" aria-hidden />
            <p className="text-[15px] text-ink">
              Glissez {single ? "votre fichier" : "vos fichiers"} ici ou{" "}
              <Button
                id={ids.id}
                variant="link"
                className="min-h-11 align-baseline text-[15px]"
                aria-describedby={statusId}
                onClick={() => inputRef.current?.click()}
              >
                Parcourir
              </Button>
            </p>
            <p id={statusId} className="text-[13px] text-ink-2">
              {formatBytes(limits.fileBytes)} par fichier (
              {formatBytes(limits.videoBytes)} pour une vidéo)
            </p>
            <input
              ref={inputRef}
              type="file"
              tabIndex={-1}
              aria-hidden
              className="hidden"
              accept={accept}
              multiple={!single}
              onChange={(e) => {
                if (e.target.files?.length) addFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </div>
        )}

        <div aria-live="polite" className="grid gap-1.5">
          {problems.map((p) => (
            <p key={p} className="text-sm font-medium text-err">
              {p}
            </p>
          ))}
        </div>

        {fileIds.length > 0 || pending.length > 0 ? (
          <ul className="grid grid-cols-1 gap-2">
            {fileIds.map((id) => {
              const f = filesById[id];
              const name = f?.name ?? "Fichier";
              return (
                <li
                  key={id}
                  className="flex items-center gap-3 rounded-lg border border-line bg-card p-2"
                >
                  <FileThumb file={f} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-medium text-ink" title={name}>
                      {name}
                    </p>
                    <p className="flex flex-wrap items-center gap-x-2 text-[13px] text-ink-2">
                      {f ? <span>{formatBytes(f.size)}</span> : null}
                      {f && categories ? <span>· {categoryLabel(f.category)}</span> : null}
                      <span className="inline-flex items-center gap-1 font-medium text-ok">
                        <CircleCheck className="size-3.5" aria-hidden /> Ajouté
                      </span>
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Supprimer ${name}`}
                    onClick={() => void remove(id)}
                  >
                    <Trash2 />
                  </Button>
                </li>
              );
            })}
            {pending.map((p) => (
              <li key={p.key} className="grid gap-2 rounded-lg border border-line bg-card p-3">
                <p className="flex justify-between gap-3 text-[15px]">
                  <span className="truncate">{p.name}</span>
                  <span className="text-ink-2">{p.progress} %</span>
                </p>
                <div
                  role="progressbar"
                  aria-label={`Envoi de ${p.name}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={p.progress}
                  className="h-1.5 overflow-hidden rounded-full bg-soft"
                >
                  <div
                    className="h-full rounded-full bg-primary transition-[width] duration-200"
                    style={{ width: `${p.progress}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        ) : null}

        {showQuota && allFiles.length > 0 ? (
          <div className="grid gap-1.5 text-[13px] text-ink-2">
            <span>
              {allFiles.length} fichier{allFiles.length > 1 ? "s" : ""} dans votre brief ·{" "}
              {formatBytes(totalBytes)} sur {formatBytes(limits.totalBytes)}
            </span>
            <span className="h-1.5 overflow-hidden rounded-full bg-soft" aria-hidden>
              <span
                className="block h-full rounded-full bg-primary"
                style={{
                  width: `${Math.min(100, (totalBytes / limits.totalBytes) * 100)}%`,
                }}
              />
            </span>
          </div>
        ) : null}
      </div>
    </FieldShell>
  );
}

function FileThumb({ file }: { file?: UploadedFile }) {
  // Un SVG dans <img> ne peut pas exécuter de script (ARCHITECTURE.md §5).
  if (file?.previewUrl && file.mimeType.startsWith("image/")) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- aperçu local (URL d'objet), hors optimiseur Next
      <img src={file.previewUrl} alt="" className="size-10 shrink-0 rounded-md object-cover" />
    );
  }
  return (
    <span
      className="grid size-10 shrink-0 place-items-center rounded-md bg-soft text-ink-2"
      aria-hidden
    >
      <FileText className="size-5" />
    </span>
  );
}
