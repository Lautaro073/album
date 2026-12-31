import type { PageFlip } from "page-flip";

type AlbumBookOrientation = "portrait" | "landscape";
export type PageTurnDirection = "next" | "previous";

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

/** Bends the page under the finger, which moved `distance` pixels sideways. */
export function dragPage(pageFlip: PageFlip, direction: PageTurnDirection, distance: number): void {
  const { left, top, width, height } = pageFlip.getBoundsRect();
  // The edge of the page crosses both halves of the book: twice what the finger moves.
  const x = direction === "next" ? left + width - 1 + Math.min(0, distance * 2) : left + 1 + Math.max(0, distance * 2);

  pageFlip.getFlipController().fold({ x, y: top + height * 0.94 });
}

/** Lets go of the page, which finishes turning or falls back into place. */
export function releasePage(pageFlip: PageFlip, turns: boolean): void {
  const controller = pageFlip.getFlipController();
  const calculation = controller.getCalculation();

  if (!calculation) {
    return;
  }

  const { pageWidth, height } = pageFlip.getBoundsRect();
  const from = calculation.getPosition() ?? { x: pageWidth - 1, y: height };

  controller.animateFlippingTo(from, { x: turns ? -pageWidth : pageWidth, y: height }, turns);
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
