type InstallPrompt = Event & {
  prompt: () => Promise<unknown>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let pending: InstallPrompt | null = null;
let installed = false;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

export function listenForInstallation() {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    pending = event as InstallPrompt;
    installed = false;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    pending = null;
    installed = true;
    notify();
  });
}

export function subscribeToInstall(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function installState() {
  const standalone = window.matchMedia?.("(display-mode: standalone)").matches;
  if (installed || standalone || ("standalone" in navigator && navigator.standalone)) {
    return "hidden";
  }
  if (pending) return "native";
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || navigator.maxTouchPoints > 1 ? "manual" : "hidden";
}

export async function requestInstallation() {
  const event = pending;
  if (!event) return false;

  pending = null;
  try {
    await event.prompt();
    if ((await event.userChoice).outcome === "accepted") installed = true;
    return true;
  } catch {
    return false;
  } finally {
    notify();
  }
}
