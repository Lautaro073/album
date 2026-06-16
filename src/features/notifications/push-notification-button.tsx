"use client";

import { useEffect, useMemo, useState } from "react";
import { Bell, BellRinging, X } from "@phosphor-icons/react";
import { albumOwners, type AlbumOwner } from "@/features/notifications/types";

export const albumOwnerStorageKey = "album:push-owner";

type PushStatus = "unsupported" | "idle" | "subscribed" | "denied" | "missing-config" | "error";

const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

export function PushNotificationButton() {
  const [status, setStatus] = useState<PushStatus>(() => {
    if (typeof window === "undefined") {
      return "idle";
    }

    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      return "unsupported";
    }

    return vapidPublicKey ? "idle" : "missing-config";
  });
  const [ownerName, setOwnerName] = useState<AlbumOwner | "">(() => {
    if (typeof window === "undefined") {
      return "";
    }

    const storedOwner = window.localStorage.getItem(albumOwnerStorageKey);
    return storedOwner === "Lautaro" || storedOwner === "Luana" ? storedOwner : "";
  });
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [isSubscribing, setIsSubscribing] = useState(false);

  const statusLabel = useMemo(() => {
    if (status === "subscribed" && ownerName) {
      return `Notificaciones activas para ${ownerName}`;
    }

    if (status === "denied") {
      return "El navegador bloqueo las notificaciones";
    }

    if (status === "missing-config") {
      return "Faltan las VAPID keys";
    }

    return "Activar notificaciones";
  }, [ownerName, status]);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      return;
    }

    if (!vapidPublicKey) {
      return;
    }

    void navigator.serviceWorker.ready
      .then((registration) => registration.pushManager.getSubscription())
      .then((subscription) => {
        if (subscription) {
          setStatus("subscribed");
        }
      })
      .catch(() => setStatus("error"));
  }, []);

  function openDialog() {
    setMessage(getIosInstallMessage() ?? "");
    setIsDialogOpen(true);
  }

  function subscribe(nextOwnerName: AlbumOwner) {
    setOwnerName(nextOwnerName);
    setIsSubscribing(true);
    setMessage("Activando notificaciones...");

    void activatePushNotifications(nextOwnerName)
      .then(() => {
        window.localStorage.setItem(albumOwnerStorageKey, nextOwnerName);
        setStatus("subscribed");
        setMessage(`Listo. Este celular recibe notificaciones como ${nextOwnerName}.`);
        setIsDialogOpen(false);
      })
      .catch((error) => {
        setStatus(error instanceof PermissionDeniedError ? "denied" : "error");
        setMessage(error instanceof Error ? error.message : "No pudimos activar las notificaciones.");
      })
      .finally(() => setIsSubscribing(false));
  }

  return (
    <>
      <button
        className={`icon-button notification-button notification-button-${status}`}
        type="button"
        onClick={openDialog}
        aria-label={statusLabel}
        title={statusLabel}
      >
        {status === "subscribed" ? <BellRinging aria-hidden size={20} weight="bold" /> : <Bell aria-hidden size={20} weight="bold" />}
      </button>

      {isDialogOpen ? (
        <div className="notification-dialog-backdrop" role="dialog" aria-modal="true" aria-labelledby="push-dialog-title">
          <div className="notification-dialog">
            <button className="icon-button notification-dialog-close" type="button" onClick={() => setIsDialogOpen(false)} aria-label="Cerrar">
              <X aria-hidden size={18} weight="bold" />
            </button>
            <div>
              <p className="small-caps">Notificaciones</p>
              <h2 id="push-dialog-title">¿De quien es este celular?</h2>
              <p>Asi el album puede avisarle al otro cuando se guarde un recuerdo nuevo.</p>
            </div>

            <div className="notification-owner-grid">
              {albumOwners.map((name) => (
                <button className="secondary-button" type="button" key={name} onClick={() => subscribe(name)} disabled={isSubscribing}>
                  {name}
                </button>
              ))}
            </div>

            {message ? <p className="form-message error">{message}</p> : null}
          </div>
        </div>
      ) : null}
    </>
  );
}

async function activatePushNotifications(ownerName: AlbumOwner) {
  const iosInstallMessage = getIosInstallMessage();
  if (iosInstallMessage) {
    throw new Error(iosInstallMessage);
  }

  if (!vapidPublicKey) {
    throw new Error("Faltan las VAPID keys en Vercel.");
  }

  const permission = await withTimeout(Notification.requestPermission(), "El permiso de notificaciones no respondio. Proba cerrando y abriendo la app.");
  if (permission !== "granted") {
    throw new PermissionDeniedError(getDeniedPermissionMessage());
  }

  await navigator.serviceWorker.register("/sw.js");
  const registration = await withTimeout(navigator.serviceWorker.ready, "El service worker no termino de activarse. Proba recargar la app.");
  const subscription =
    (await registration.pushManager.getSubscription()) ??
    (await withTimeout(
      registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      }),
      "El navegador no completo la suscripcion push. Proba desde Chrome o instalando la app.",
    ));

  const response = await withTimeout(
    fetch("/api/push/subscribe", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ownerName,
        subscription: subscription.toJSON(),
      }),
    }),
    "No pudimos guardar la suscripcion. Revisa la conexion e intenta de nuevo.",
  );

  const result = (await response.json()) as { error?: string };

  if (!response.ok) {
    throw new Error(result.error ?? "No pudimos guardar la suscripcion.");
  }
}

function urlBase64ToUint8Array(value: string): ArrayBuffer {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = `${value}${padding}`.replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const output = new Uint8Array(rawData.length);

  for (let index = 0; index < rawData.length; index += 1) {
    output[index] = rawData.charCodeAt(index);
  }

  return output.buffer as ArrayBuffer;
}

function withTimeout<T>(promise: Promise<T>, errorMessage: string, timeoutMs = 20000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => reject(new Error(errorMessage)), timeoutMs);

    promise
      .then(resolve)
      .catch(reject)
      .finally(() => window.clearTimeout(timeout));
  });
}

class PermissionDeniedError extends Error {}

function getDeniedPermissionMessage() {
  if (isIos()) {
    return "iOS dejo las notificaciones bloqueadas para esta app. Borra el icono de inicio, agregalo de nuevo desde Safari y volve a intentar.";
  }

  return "No se pudo activar porque el permiso quedo bloqueado.";
}

function getIosInstallMessage() {
  if (!isIos() || isStandaloneWebApp()) {
    return null;
  }

  return "En iPhone tenes que abrir el album desde el icono agregado a Inicio. Desde Safari normal iOS bloquea las notificaciones.";
}

function isStandaloneWebApp() {
  const standaloneNavigator = window.navigator as Navigator & { standalone?: boolean };

  return window.matchMedia("(display-mode: standalone)").matches || Boolean(standaloneNavigator.standalone);
}

function isIos() {
  return /iPad|iPhone|iPod/.test(window.navigator.userAgent) || (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);
}
