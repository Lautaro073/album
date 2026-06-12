import type { PageFlip } from "page-flip";

type AlbumBookOrientation = "portrait" | "landscape";
type PageTurnDirection = "next" | "previous";

export function turnPageWithAlbumAnimation(
  pageFlip: PageFlip,
  direction: PageTurnDirection,
  targetPage: number,
  orientation: AlbumBookOrientation,
): void {
  if (direction === "next") {
    pageFlip.flipNext("bottom");
    return;
  }

  if (orientation === "portrait") {
    withProgrammaticCornerFlip(pageFlip, () => pageFlip.flip(targetPage, "bottom"));
    return;
  }

  pageFlip.flip(targetPage, "bottom");
}

function withProgrammaticCornerFlip(pageFlip: PageFlip, flip: () => void): void {
  const settings = pageFlip.getSettings();
  const previousClickGuard = settings.disableFlipByClick;

  // page-flip's portrait rect keeps the hidden left half offscreen, so its
  // built-in previous shortcut can fail the corner guard before animating.
  settings.disableFlipByClick = false;

  try {
    flip();
  } finally {
    if (previousClickGuard === undefined) {
      delete settings.disableFlipByClick;
    } else {
      settings.disableFlipByClick = previousClickGuard;
    }
  }
}
