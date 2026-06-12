import { describe, expect, it, vi } from "vitest";
import { turnPageWithAlbumAnimation } from "./page-turning";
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
