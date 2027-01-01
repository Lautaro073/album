"use client";

import { useRef, useSyncExternalStore } from "react";
import { DownloadSimple } from "@phosphor-icons/react";
import { installState, requestInstallation, subscribeToInstall } from "./install-app";

export function InstallButton() {
  const state = useSyncExternalStore(subscribeToInstall, installState, () => "hidden");
  const help = useRef<HTMLDialogElement>(null);
  if (state === "hidden") return null;

  const apple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
  async function install() {
    if (help.current?.open) help.current.close();
    if (!(await requestInstallation())) help.current?.showModal();
  }

  return (
    <>
      <button className="album-install" type="button" onClick={install}>
        <DownloadSimple aria-hidden size={18} weight="bold" /> Instalar app
      </button>
      <dialog className="install-help" ref={help} aria-labelledby="install-title">
        <h2 id="install-title">Instalar el álbum</h2>
        {state === "native" ? (
          <button className="primary-button" type="button" onClick={install}>Instalar ahora</button>
        ) : apple ? (
          <p>En Safari, tocá <strong>Compartir</strong> y elegí <strong>Agregar a inicio</strong>.</p>
        ) : (
          <p>En Chrome, abrí el menú <strong>⋮</strong>, tocá <strong>Agregar a la pantalla principal</strong> y elegí <strong>Instalar</strong>.</p>
        )}
        <form method="dialog"><button className="secondary-button">Cerrar</button></form>
      </dialog>
    </>
  );
}
