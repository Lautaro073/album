"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Camera, Check, ImageSquare, SpinnerGap, X } from "@phosphor-icons/react";
import { createMemoryAction } from "@/features/memories/actions";
import { uploadImagesToCloudinary } from "@/features/memories/cloudinary-client";
import { albumOwnerStorageKey } from "@/features/notifications/push-notification-button";
import type { AlbumOwner } from "@/features/notifications/types";
import type { UploadedImage } from "@/features/memories/validation";

type Step = "draft" | "confirm";

export function NewMemoryForm() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("draft");
  const [files, setFiles] = useState<File[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [memoryDate, setMemoryDate] = useState("");
  const [location, setLocation] = useState("");
  const [error, setError] = useState("");
  const [actorName] = useState<AlbumOwner | undefined>(() => {
    if (typeof window === "undefined") {
      return undefined;
    }

    const storedOwner = window.localStorage.getItem(albumOwnerStorageKey);
    return storedOwner === "Lautaro" || storedOwner === "Luana" ? storedOwner : undefined;
  });
  const [isPending, startTransition] = useTransition();

  const previews = useMemo(
    () =>
      files.map((file) => ({
        file,
        url: URL.createObjectURL(file),
      })),
    [files],
  );

  useEffect(() => {
    return () => {
      previews.forEach((preview) => URL.revokeObjectURL(preview.url));
    };
  }, [previews]);

  function updateFiles(nextFiles: FileList | null) {
    if (!nextFiles) {
      return;
    }

    setError("");
    setFiles(Array.from(nextFiles).filter((file) => file.type.startsWith("image/")));
  }

  function continueToConfirm() {
    if (files.length === 0) {
      setError("Sube al menos una foto antes de confirmar.");
      return;
    }

    if (!title.trim()) {
      setError("Ponle un titulo al recuerdo.");
      return;
    }

    setError("");
    setStep("confirm");
  }

  function createMemory() {
    setError("");
    startTransition(async () => {
      try {
        const images: UploadedImage[] = await uploadImagesToCloudinary(files);
        const result = await createMemoryAction({
          title,
          description,
          memoryDate,
          location,
          actorName,
          images,
        });

        if (!result.success) {
          setError(result.error);
          setStep("draft");
          return;
        }

        router.push("/album?open=1");
      } catch (unknownError) {
        setError(unknownError instanceof Error ? unknownError.message : "No pudimos guardar el recuerdo.");
        setStep("draft");
      }
    });
  }

  return (
    <main className="new-memory-page">
      <header className="album-topbar">
        <Link className="icon-button" href="/album" aria-label="Volver al album">
          <ArrowLeft aria-hidden size={20} weight="bold" />
        </Link>
        <div>
          <p className="small-caps">Nuevo recuerdo</p>
          <strong>{step === "draft" ? "Preparar" : "Confirmar"}</strong>
        </div>
        <span className="topbar-spacer" aria-hidden />
      </header>

      {step === "draft" ? (
        <section className="memory-form-panel" aria-labelledby="new-memory-title">
          <div>
            <h1 id="new-memory-title">Hoy guardamos esto</h1>
            <p>Primero eliges las fotos. Antes de guardar, veras una revision final.</p>
          </div>

          <label className="upload-dropzone">
            <input type="file" accept="image/*" multiple onChange={(event) => updateFiles(event.target.files)} />
            <Camera aria-hidden size={28} weight="duotone" />
            <span>{files.length > 0 ? `${files.length} foto(s) seleccionada(s)` : "Subir desde galeria o camara"}</span>
          </label>

          {previews.length > 0 ? (
            <div className="preview-grid" aria-label="Fotos seleccionadas">
              {previews.map((preview) => (
                <div className="preview-tile" key={`${preview.file.name}-${preview.file.lastModified}`}>
                  <Image
                    src={preview.url}
                    alt={preview.file.name}
                    fill
                    sizes="33vw"
                    className="preview-image"
                    unoptimized
                  />
                </div>
              ))}
            </div>
          ) : null}

          <div className="field-stack">
            <label>
              Titulo
              <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Una tarde juntos" />
            </label>
            <label>
              Nota
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Una descripcion breve para recordar el momento"
              />
            </label>
            <div className="field-grid">
              <label>
                Fecha
                <input type="date" value={memoryDate} onChange={(event) => setMemoryDate(event.target.value)} />
              </label>
              <label>
                Lugar
                <input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Casa, plaza..." />
              </label>
            </div>
          </div>

          {error ? <p className="form-message error">{error}</p> : null}

          <div className="bottom-actions">
            <button className="primary-button" type="button" onClick={continueToConfirm}>
              Revisar antes de guardar
              <Check aria-hidden size={18} weight="bold" />
            </button>
          </div>
        </section>
      ) : (
        <section className="confirm-panel" aria-labelledby="confirm-title">
          <div className="confirm-preview">
            {previews[0] ? (
              <Image src={previews[0].url} alt="" fill sizes="100vw" className="memory-photo" unoptimized />
            ) : (
              <ImageSquare aria-hidden size={42} weight="duotone" />
            )}
          </div>
          <div className="memory-copy">
            <div className="memory-meta">
              {memoryDate ? <span>{memoryDate}</span> : null}
              {location ? <span>{location}</span> : null}
            </div>
            <h1 id="confirm-title">{title}</h1>
            {description ? <p>{description}</p> : null}
            <p className="confirm-note">
              Esto todavia no se guardo. Si algo no te convence, vuelve y cambialo.
            </p>
          </div>

          {error ? <p className="form-message error">{error}</p> : null}

          <div className="bottom-actions split-actions">
            <button className="secondary-button" type="button" onClick={() => setStep("draft")} disabled={isPending}>
              <X aria-hidden size={18} weight="bold" />
              Cambiar
            </button>
            <button className="primary-button" type="button" onClick={createMemory} disabled={isPending}>
              {isPending ? (
                <>
                  <SpinnerGap aria-hidden size={18} weight="bold" className="spin" />
                  Guardando...
                </>
              ) : (
                <>
                  Guardar recuerdo
                  <Check aria-hidden size={18} weight="bold" />
                </>
              )}
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
