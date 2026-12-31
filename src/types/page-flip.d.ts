declare module "page-flip" {
  export type FlipCorner = "top" | "bottom";

  export type PageFlipPoint = { x: number; y: number };

  export type PageFlipBounds = { left: number; top: number; width: number; height: number; pageWidth: number };

  export type FlipController = {
    fold(point: PageFlipPoint): void;
    getCalculation(): { getPosition(): PageFlipPoint | undefined } | null;
    animateFlippingTo(from: PageFlipPoint, to: PageFlipPoint, isTurned: boolean): void;
  };

  export type PageFlipEvent<TData = unknown> = {
    data: TData;
    object: PageFlip;
  };

  export type PageFlipSettings = {
    width: number;
    height: number;
    size?: "fixed" | "stretch";
    minWidth?: number;
    maxWidth?: number;
    minHeight?: number;
    maxHeight?: number;
    drawShadow?: boolean;
    flippingTime?: number;
    usePortrait?: boolean;
    startZIndex?: number;
    startPage?: number;
    autoSize?: boolean;
    maxShadowOpacity?: number;
    showCover?: boolean;
    mobileScrollSupport?: boolean;
    swipeDistance?: number;
    clickEventForward?: boolean;
    useMouseEvents?: boolean;
    showPageCorners?: boolean;
    disableFlipByClick?: boolean;
  };

  export class PageFlip {
    constructor(inBlock: HTMLElement, setting: PageFlipSettings);
    loadFromHTML(items: NodeListOf<HTMLElement> | HTMLElement[]): void;
    updateFromHtml(items: NodeListOf<HTMLElement> | HTMLElement[]): void;
    flipNext(corner?: FlipCorner): void;
    flipPrev(corner?: FlipCorner): void;
    flip(page: number, corner?: FlipCorner): void;
    turnToPage(page: number): void;
    destroy(): void;
    getBoundsRect(): PageFlipBounds;
    getFlipController(): FlipController;
    getRender(): { finishAnimation(): void };
    getCurrentPageIndex(): number;
    getPageCount(): number;
    getSettings(): PageFlipSettings;
    on<TData = unknown>(eventName: string, callback: (event: PageFlipEvent<TData>) => void): void;
  }
}
