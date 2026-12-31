import { describe, expect, it, vi } from "vitest";
import { dragPage, releasePage, turnPageWithAlbumAnimation } from "./page-turning";
import type { PageFlip, PageFlipSettings } from "page-flip";

function makePageFlip(settings: PageFlipSettings = { width: 360, height: 500, disableFlipByClick: true }) {
  return {
    flip: vi.fn(),
    flipNext: vi.fn(),
    getSettings: vi.fn(() => settings),
  } as unknown as PageFlip;
}

describe("turnPageWithAlbumAnimation", () => {
  it("temporarily bypasses the portrait click guard for animated previous turns", () => {
    const settings = { width: 360, height: 500, disableFlipByClick: true };
    const pageFlip = makePageFlip(settings);

    turnPageWithAlbumAnimation(pageFlip, "previous", 1, "portrait");

    expect(pageFlip.flip).toHaveBeenCalledWith(1, "bottom");
    expect(pageFlip.flipNext).not.toHaveBeenCalled();
    expect(settings.disableFlipByClick).toBe(true);
  });

  it("keeps the normal next animation path unchanged", () => {
    const settings = { width: 360, height: 500, disableFlipByClick: true };
    const pageFlip = makePageFlip(settings);

    turnPageWithAlbumAnimation(pageFlip, "next", 2, "portrait");

    expect(pageFlip.flipNext).toHaveBeenCalledWith("bottom");
    expect(pageFlip.flip).not.toHaveBeenCalled();
    expect(settings.disableFlipByClick).toBe(true);
  });

  it("uses the standard animated target flip for desktop previous turns", () => {
    const settings = { width: 360, height: 500, disableFlipByClick: true };
    const pageFlip = makePageFlip(settings);

    turnPageWithAlbumAnimation(pageFlip, "previous", 0, "landscape");

    expect(pageFlip.flip).toHaveBeenCalledWith(0, "bottom");
    expect(settings.disableFlipByClick).toBe(true);
  });
});

describe("page dragging", () => {
  function makeDraggedPageFlip(position: { x: number; y: number } | undefined = { x: 120, y: 480 }) {
    const controller = {
      fold: vi.fn(),
      getCalculation: vi.fn(() => ({ getPosition: () => position })),
      animateFlippingTo: vi.fn(),
    };
    const pageFlip = {
      getBoundsRect: () => ({ left: 0, top: 0, width: 700, height: 500, pageWidth: 350 }),
      getFlipController: () => controller,
    } as unknown as PageFlip;

    return { controller, pageFlip };
  }

  it("folds from the outer edge towards the finger in both directions", () => {
    const { controller, pageFlip } = makeDraggedPageFlip();

    dragPage(pageFlip, "next", -100);
    dragPage(pageFlip, "previous", 100);

    expect(controller.fold).toHaveBeenNthCalledWith(1, { x: 499, y: 470 });
    expect(controller.fold).toHaveBeenNthCalledWith(2, { x: 201, y: 470 });
  });

  it("keeps the page on its edge when the finger goes back past the start", () => {
    const { controller, pageFlip } = makeDraggedPageFlip();

    dragPage(pageFlip, "next", 40);

    expect(controller.fold).toHaveBeenCalledWith({ x: 699, y: 470 });
  });

  it("finishes the turn or returns the page from where the finger left it", () => {
    const { controller, pageFlip } = makeDraggedPageFlip();

    releasePage(pageFlip, true);
    releasePage(pageFlip, false);

    expect(controller.animateFlippingTo).toHaveBeenNthCalledWith(1, { x: 120, y: 480 }, { x: -350, y: 500 }, true);
    expect(controller.animateFlippingTo).toHaveBeenNthCalledWith(2, { x: 120, y: 480 }, { x: 350, y: 500 }, false);
  });
});
