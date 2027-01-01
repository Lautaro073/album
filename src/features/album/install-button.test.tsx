import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { listenForInstallation } from "./install-app";
import { InstallButton } from "./install-button";

it("keeps Chrome's early install offer until a tap and hides the button after installation", async () => {
  const prompt = vi.fn().mockResolvedValue(undefined);
  const offer = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
    prompt,
    userChoice: Promise.resolve({ outcome: "accepted" }),
  });
  listenForInstallation();
  window.dispatchEvent(offer);
  render(<InstallButton />);
  expect(prompt).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Instalar app" }));
  expect(prompt).toHaveBeenCalledOnce();
  await waitFor(() => expect(screen.queryByRole("button")).not.toBeInTheDocument());
  act(() => { window.dispatchEvent(new Event("appinstalled")); });
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});
