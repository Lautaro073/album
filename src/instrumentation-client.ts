// Chrome may offer installation before React hydrates the cover.
import { listenForInstallation } from "@/features/album/install-app";

listenForInstallation();

if ("serviceWorker" in navigator) {
  void navigator.serviceWorker.register("/sw.js").catch((error) => {
    console.warn("No se pudo registrar el servicio del álbum.", error);
  });
}
