import { type RefObject, useEffect } from "react";

/** Takes the focus while the dialog is open and gives it back when it closes. */
export function useDialogFocus(dialogRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const opener = document.activeElement;
    dialogRef.current?.focus({ preventScroll: true });

    return () => {
      if (opener instanceof HTMLElement) {
        opener.focus({ preventScroll: true });
      }
    };
  }, [dialogRef]);
}
