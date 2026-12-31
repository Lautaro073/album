"use client";

import Image from "next/image";
import Link from "next/link";
import {
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Book, Plus } from "@phosphor-icons/react";
import { AlbumCover, type AlbumPhase, type SceneStatus } from "@/features/album/album-cover";
import type { AlbumScene } from "@/features/album/album-scene";
import { getCloudinaryCrop } from "@/features/album/cloudinary-crop";
import { PageCharm, Walkers } from "@/features/album/page-charms";
import { getPageDesign, isWidePlace, type PageDesign } from "@/features/album/page-designs";
import { PhotoViewer } from "@/features/album/photo-viewer";
import {
  buildPolaroidPages,
  formatPolaroidMeta,
  type AlbumPolaroid,
  type AlbumPolaroidPage,
} from "@/features/album/polaroid-pages";
import { getRelationshipMonths } from "@/features/album/relationship-months";
import {
  dragPage,
  releasePage,
  turnPageWithAlbumAnimation,
  type PageTurnDirection,
} from "@/features/album/page-turning";
import { PushNotificationButton } from "@/features/notifications/push-notification-button";
import { albumOwnerStorageKey, type AlbumOwner } from "@/features/notifications/types";
import {
  listPhotoReactions,
  normalizePhotoReactions,
  togglePhotoReaction,
  type PhotoReactions,
} from "@/features/reactions/model";
import { ReactionPicker } from "@/features/reactions/reaction-picker";
import type { AlbumMemory } from "@/features/album/types";
import type { PageFlip } from "page-flip";

type AlbumExperienceProps = {
  memories: AlbumMemory[];
  coverPolaroid: AlbumPolaroid | null;
  initiallyOpened?: boolean;
};

const POLAROID_IMAGE_SIZES = "(max-width: 640px) 180px, (max-width: 900px) 220px, 210px";
const LONG_PRESS_MS = 420;
const POLAROID_TILT_DEGREES = 9;
const SWIPE_START_PX = 12;
const SWIPE_TURN_SPEED = 0.4;
const SWIPE_TURN_PAGE_FRACTION = 0.3;

type ReactionTarget = {
  polaroid: AlbumPolaroid;
  x: number;
  y: number;
  placement: "above" | "below";
};

type PageSwipe = {
  startX: number;
  startY: number;
  x: number;
  time: number;
  /** Pixels per millisecond. */
  speed: number;
  direction: PageTurnDirection | null;
};

type ReactionBurst = { id: number; emoji: string; x: number; y: number };

const BURST_PATHS = [
  { x: -14, y: -150, scale: 1.5, rotate: -10 },
  { x: 62, y: -128, scale: 1.05, rotate: 24 },
  { x: -78, y: -112, scale: 1.15, rotate: -28 },
  { x: 112, y: -72, scale: 0.8, rotate: 38 },
  { x: -118, y: -52, scale: 0.85, rotate: -40 },
  { x: 34, y: -186, scale: 0.85, rotate: 14 },
  { x: -52, y: -176, scale: 0.75, rotate: -18 },
];

export function AlbumExperience({ memories, coverPolaroid, initiallyOpened = false }: AlbumExperienceProps) {
  const [phase, setPhase] = useState<AlbumPhase>(initiallyOpened ? "open" : "closed");
  const [sceneStatus, setSceneStatus] = useState<SceneStatus>("loading");
  const sceneRef = useRef<AlbumScene | null>(null);
  const bookRef = useRef<HTMLDivElement | null>(null);
  const relationshipMonths = useMemo(() => getRelationshipMonths(), []);
  const refreshScene = useCallback(() => sceneRef.current?.refresh(), []);

  useEffect(() => {
    void import("page-flip");
  }, []);

  function closeAlbum() {
    if (!sceneRef.current) {
      setPhase("closed");
      return;
    }

    setPhase("closing");
    sceneRef.current.close();
  }

  return (
    <main className="album-root" data-phase={phase} data-scene={sceneStatus}>
      <AlbumCover
        coverPolaroid={coverPolaroid}
        relationshipMonths={relationshipMonths}
        phase={phase}
        sceneStatus={sceneStatus}
        sceneRef={sceneRef}
        bookRef={bookRef}
        onSceneStatus={setSceneStatus}
        onPhaseChange={setPhase}
      />
      {/* With the 3D album ready the pages wait behind it, so opening does not stutter. */}
      {phase === "closed" && sceneStatus !== "ready" ? null : (
        <OpenAlbum
          memories={memories}
          waiting={phase !== "open"}
          bookRef={bookRef}
          onLayout={refreshScene}
          onClose={closeAlbum}
        />
      )}
    </main>
  );
}

function OpenAlbum({
  memories,
  waiting,
  bookRef,
  onLayout,
  onClose,
}: {
  memories: AlbumMemory[];
  /** The 3D album is still opening or closing, so the pages are laid out but not shown. */
  waiting: boolean;
  bookRef: RefObject<HTMLDivElement | null>;
  onLayout: () => void;
  onClose: () => void;
}) {
  const [currentPage, setCurrentPage] = useState(0);
  // Unknown until page-flip measures the screen.
  const [bookOrientation, setBookOrientation] = useState<"portrait" | "landscape" | null>(null);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [reactionTarget, setReactionTarget] = useState<ReactionTarget | null>(null);
  const [reactionOwner, setReactionOwner] = useState<AlbumOwner | null>(getStoredAlbumOwner);
  const [reactionOverrides, setReactionOverrides] = useState<Record<string, PhotoReactions>>({});
  const [reactionBurst, setReactionBurst] = useState<ReactionBurst | null>(null);
  const [reactionError, setReactionError] = useState("");
  const [isSavingReaction, setIsSavingReaction] = useState(false);
  const pageFlipRef = useRef<PageFlip | null>(null);
  const flipFallbackRef = useRef<number | null>(null);
  const swipeRef = useRef<PageSwipe | null>(null);
  const pages = useMemo(() => buildPolaroidPages(memories), [memories]);
  const polaroids = useMemo(() => pages.flatMap((page) => page.polaroids), [pages]);
  const displayedPages = useMemo<Array<AlbumPolaroidPage | null>>(() => {
    if (pages.length === 0) {
      return [null, null];
    }

    return pages.length % 2 === 0 ? pages : [...pages, null];
  }, [pages]);
  const canGoPrevious = currentPage > 0;
  const canGoNext =
    bookOrientation === "portrait" ? currentPage < displayedPages.length - 1 : currentPage < displayedPages.length - 2;
  const visiblePages =
    bookOrientation === "landscape" ? `${currentPage + 1} y ${currentPage + 2}` : `${currentPage + 1}`;

  useEffect(() => {
    let cancelled = false;
    // Touches turn pages with the swipe handlers below; page-flip only keeps the mouse.
    const keepTouch = (event: TouchEvent) => event.stopPropagation();
    bookRef.current?.addEventListener("touchstart", keepTouch, { capture: true, passive: true });

    void import("page-flip").then(({ PageFlip }) => {
      const book = bookRef.current;

      if (cancelled || !book) {
        return;
      }

      const tuneForTouchDevice = shouldTuneFlipForTouchDevice();
      const pageFlip = new PageFlip(book, {
        width: 360,
        height: 500,
        size: "stretch",
        minWidth: 230,
        maxWidth: 560,
        minHeight: 230,
        maxHeight: 778,
        drawShadow: !tuneForTouchDevice,
        flippingTime: tuneForTouchDevice ? 620 : 760,
        usePortrait: true,
        startZIndex: 30,
        autoSize: true,
        maxShadowOpacity: tuneForTouchDevice ? 0.16 : 0.34,
        showCover: false,
        mobileScrollSupport: true,
        swipeDistance: 24,
        clickEventForward: true,
        useMouseEvents: true,
        showPageCorners: !tuneForTouchDevice,
        disableFlipByClick: true,
      });

      pageFlip.loadFromHTML(book.querySelectorAll<HTMLElement>(".real-book-page"));
      pageFlip.on<number>("flip", (event) => setCurrentPage(event.data));
      pageFlip.on<{ mode: "portrait" | "landscape"; page: number }>("init", (event) => {
        setBookOrientation(event.data.mode);
        setCurrentPage(event.data.page);
      });
      pageFlip.on<"portrait" | "landscape">("changeOrientation", (event) => setBookOrientation(event.data));
      pageFlipRef.current = pageFlip;
      onLayout();
    });

    return () => {
      cancelled = true;
      pageFlipRef.current?.destroy();
      pageFlipRef.current = null;
    };
  }, [bookRef, onLayout]);

  useEffect(() => {
    return () => {
      if (flipFallbackRef.current) {
        window.clearTimeout(flipFallbackRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (waiting || viewerIndex !== null || reactionTarget) {
      return;
    }

    function turnWithArrows(event: KeyboardEvent) {
      if (event.key === "ArrowRight") {
        turnPage("next");
      } else if (event.key === "ArrowLeft") {
        turnPage("previous");
      }
    }

    window.addEventListener("keydown", turnWithArrows);
    return () => window.removeEventListener("keydown", turnWithArrows);
  });

  function startSwipe(event: ReactPointerEvent<HTMLElement>) {
    if (event.pointerType === "mouse" || !event.isPrimary) {
      return;
    }

    pageFlipRef.current?.getRender().finishAnimation();
    swipeRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      time: event.timeStamp,
      speed: 0,
      direction: null,
    };
  }

  function moveSwipe(event: ReactPointerEvent<HTMLElement>) {
    const swipe = swipeRef.current;

    if (!swipe || !pageFlipRef.current) {
      return;
    }

    const distance = event.clientX - swipe.startX;

    if (!swipe.direction) {
      if (Math.abs(distance) < SWIPE_START_PX || Math.abs(distance) < Math.abs(event.clientY - swipe.startY)) {
        return;
      }

      const direction = distance < 0 ? "next" : "previous";

      if (direction === "next" ? !canGoNext : !canGoPrevious) {
        swipeRef.current = null;
        return;
      }

      swipe.direction = direction;
      // Without this the photo under the finger would open when it lifts.
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    swipe.speed = (event.clientX - swipe.x) / Math.max(1, event.timeStamp - swipe.time);
    swipe.x = event.clientX;
    swipe.time = event.timeStamp;
    dragPage(pageFlipRef.current, swipe.direction, distance);
  }

  function endSwipe(event: ReactPointerEvent<HTMLElement>) {
    const swipe = swipeRef.current;
    const pageFlip = pageFlipRef.current;
    swipeRef.current = null;

    if (!swipe?.direction || !pageFlip) {
      return;
    }

    const towards = swipe.direction === "next" ? -1 : 1;
    const distance = (swipe.x - swipe.startX) * towards;
    const farEnough = distance > pageFlip.getBoundsRect().pageWidth * SWIPE_TURN_PAGE_FRACTION;
    const turns = event.type !== "pointercancel" && (farEnough || swipe.speed * towards > SWIPE_TURN_SPEED);

    releasePage(pageFlip, turns);
  }

  function turnPage(direction: PageTurnDirection) {
    if (direction === "next" ? !canGoNext : !canGoPrevious) {
      return;
    }

    const pageStep = bookOrientation === "portrait" ? 1 : 2;
    const targetPage =
      direction === "next"
        ? Math.min(displayedPages.length - 1, currentPage + pageStep)
        : Math.max(0, currentPage - pageStep);

    if (!pageFlipRef.current) {
      setCurrentPage(targetPage);
      return;
    }

    if (flipFallbackRef.current) {
      window.clearTimeout(flipFallbackRef.current);
    }

    const pageFlip = pageFlipRef.current;
    const startingPage = pageFlip.getCurrentPageIndex();

    turnPageWithAlbumAnimation(pageFlip, direction, targetPage, bookOrientation ?? "landscape");

    flipFallbackRef.current = window.setTimeout(() => {
      // On a slow phone the page may still be turning; without this it would turn two.
      pageFlip.getRender().finishAnimation();

      if (pageFlip.getCurrentPageIndex() === startingPage) {
        pageFlip.turnToPage(targetPage);
        setCurrentPage(targetPage);
      }

      flipFallbackRef.current = null;
    }, 840);
  }

  const selectPolaroid = useCallback((polaroid: AlbumPolaroid) => setViewerIndex(polaroids.indexOf(polaroid)), [polaroids]);

  const openReactionPicker = useCallback((polaroid: AlbumPolaroid, point: { x: number; y: number }) => {
    const pickerHalfWidth = Math.min(170, (window.innerWidth - 24) / 2);

    setReactionError("");
    setReactionTarget({
      polaroid,
      x: Math.max(pickerHalfWidth + 12, Math.min(window.innerWidth - pickerHalfWidth - 12, point.x)),
      y: point.y,
      placement: point.y > 170 ? "above" : "below",
    });
  }, []);

  function chooseReactionOwner(owner: AlbumOwner) {
    window.localStorage.setItem(albumOwnerStorageKey, owner);
    setReactionOwner(owner);
  }

  async function saveReaction(emoji: string) {
    if (!reactionTarget || !reactionOwner || isSavingReaction) {
      return;
    }

    const polaroid = reactionTarget.polaroid;
    const previous = reactionOverrides[polaroid.id] ?? polaroid.image.reactions;
    const optimistic = togglePhotoReaction(previous, reactionOwner, emoji);

    setReactionOverrides((current) => ({ ...current, [polaroid.id]: optimistic }));
    setReactionError("");
    setIsSavingReaction(true);

    try {
      const response = await fetch("/api/reactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memoryId: polaroid.memoryId,
          imageId: polaroid.image.id,
          ownerName: reactionOwner,
          emoji,
        }),
      });
      const result = (await response.json()) as { reactions?: unknown; error?: string };

      if (!response.ok) {
        throw new Error(result.error);
      }

      setReactionOverrides((current) => ({
        ...current,
        [polaroid.id]: normalizePhotoReactions(result.reactions),
      }));
      setReactionTarget(null);

      if (optimistic[reactionOwner]) {
        setReactionBurst({ id: Date.now(), emoji, x: reactionTarget.x, y: reactionTarget.y });
      }
    } catch (error) {
      setReactionOverrides((current) => ({ ...current, [polaroid.id]: previous }));
      // Its own text is technical and often in English.
      console.error(error);
      setReactionError("No pudimos guardar la reacción. Probá de nuevo.");
    } finally {
      setIsSavingReaction(false);
    }
  }

  return (
    <div className="album-shell story-shell" data-waiting={waiting} inert={waiting}>
      <header className="story-header" inert={viewerIndex !== null}>
        <button className="icon-button" type="button" onClick={onClose} aria-label="Cerrar album">
          <Book aria-hidden size={20} weight="bold" />
        </button>
        <h1 className="visually-hidden">Nuestro album</h1>
        <div className="story-header-actions">
          <PushNotificationButton />
          <Link className="icon-button" href="/album/new" aria-label="Nuevo recuerdo">
            <Plus aria-hidden size={20} weight="bold" />
          </Link>
        </div>
      </header>

      <motion.section
        className="book-stage"
        initial={waiting ? false : { opacity: 0, y: 26, rotateX: 4, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 150, damping: 21, mass: 0.9 }}
        onAnimationComplete={onLayout}
        onPointerDown={startSwipe}
        onPointerMove={moveSwipe}
        onPointerUp={endSwipe}
        onPointerCancel={endSwipe}
        inert={viewerIndex !== null}
      >
        <article className={`real-book real-book-enhanced book-orientation-${bookOrientation ?? "landscape"}`} aria-label="Album abierto">
          <div className="book-board book-board-left" aria-hidden />
          <div className="book-board book-board-right" aria-hidden />
          <div className="page-flip-book" ref={bookRef}>
            {displayedPages.map((page, pageIndex) => (
              <BookPage
                key={page?.id ?? `blank-page-${pageIndex}`}
                page={page}
                pageIndex={pageIndex}
                priority={isPageInCurrentView(pageIndex, currentPage, bookOrientation)}
                nearby={Math.abs(pageIndex - currentPage) <= 3}
                active={pageIndex === currentPage}
                onSelectPolaroid={selectPolaroid}
                onReactToPolaroid={openReactionPicker}
                reactionOverrides={reactionOverrides}
              />
            ))}
          </div>
        </article>
      </motion.section>

      <nav className="album-nav" aria-label="Navegacion del album" inert={viewerIndex !== null}>
        <button className="secondary-button" type="button" onClick={() => turnPage("previous")} disabled={!canGoPrevious}>
          <ArrowLeft aria-hidden size={18} weight="bold" />
          Anterior
        </button>
        <span className="album-nav-count" aria-live="polite">
          {bookOrientation ? (
            <>
              {visiblePages} <small>de {displayedPages.length}</small>
            </>
          ) : null}
        </span>
        <button className="secondary-button" type="button" onClick={() => turnPage("next")} disabled={!canGoNext}>
          Siguiente
          <ArrowRight aria-hidden size={18} weight="bold" />
        </button>
      </nav>

      <AnimatePresence>
        {reactionTarget ? (
          <ReactionPicker
            key="reactions"
            photoTitle={reactionTarget.polaroid.memoryTitle}
            x={reactionTarget.x}
            y={reactionTarget.y}
            placement={reactionTarget.placement}
            owner={reactionOwner}
            current={
              reactionOwner
                ? (reactionOverrides[reactionTarget.polaroid.id] ?? reactionTarget.polaroid.image.reactions)[reactionOwner]
                : undefined
            }
            saving={isSavingReaction}
            error={reactionError}
            onChooseOwner={chooseReactionOwner}
            onPick={(emoji) => void saveReaction(emoji)}
            onClose={() => setReactionTarget(null)}
          />
        ) : null}
      </AnimatePresence>

      {reactionBurst ? (
        <div
          className="reaction-burst"
          key={reactionBurst.id}
          style={{ left: reactionBurst.x, top: reactionBurst.y }}
          aria-hidden
        >
          {BURST_PATHS.map(({ x, y, scale, rotate }, index) => (
            <motion.span
              key={index}
              initial={{ x: 0, y: 0, scale: 0.3, rotate: 0, opacity: 1 }}
              animate={{ x, y, scale, rotate, opacity: 0 }}
              transition={{
                duration: 1.15,
                delay: index * 0.035,
                ease: [0.16, 1, 0.3, 1],
                opacity: { duration: 0.5, delay: 0.6 + index * 0.035 },
              }}
            >
              {reactionBurst.emoji}
            </motion.span>
          ))}
        </div>
      ) : null}

      <AnimatePresence>
        {viewerIndex === null ? null : (
          <PhotoViewer
            key="viewer"
            polaroids={polaroids}
            index={viewerIndex}
            reactionOverrides={reactionOverrides}
            reacting={reactionTarget !== null}
            onReact={openReactionPicker}
            onNavigate={setViewerIndex}
            onClose={() => setViewerIndex(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/** Memoized: turning a page only draws again the ones that come in and out of view. */
const BookPage = memo(function BookPage({
  page,
  pageIndex,
  priority,
  nearby,
  active,
  onSelectPolaroid,
  onReactToPolaroid,
  reactionOverrides,
}: {
  page: AlbumPolaroidPage | null;
  pageIndex: number;
  priority: boolean;
  /** Close enough to download its photos before it is turned to. */
  nearby: boolean;
  active: boolean;
  onSelectPolaroid: (polaroid: AlbumPolaroid) => void;
  onReactToPolaroid: (polaroid: AlbumPolaroid, point: { x: number; y: number }) => void;
  reactionOverrides: Record<string, PhotoReactions>;
}) {
  const design = getPageDesign(pageIndex);

  return (
    <div
      className={`real-book-page real-book-page-${pageIndex % 2 === 0 ? "left" : "right"} design-${design.name}`}
      // page-flip adds its own classes here, so what changes goes in an attribute.
      data-active={active}
    >
      <PageInner
        page={page}
        design={design}
        priority={priority}
        nearby={nearby}
        onSelectPolaroid={onSelectPolaroid}
        onReactToPolaroid={onReactToPolaroid}
        reactionOverrides={reactionOverrides}
      />
    </div>
  );
});

function PageInner({
  page,
  design,
  priority,
  nearby,
  onSelectPolaroid,
  onReactToPolaroid,
  reactionOverrides,
}: {
  page: AlbumPolaroidPage | null | undefined;
  design: PageDesign;
  priority: boolean;
  nearby: boolean;
  onSelectPolaroid?: (polaroid: AlbumPolaroid) => void;
  onReactToPolaroid?: (polaroid: AlbumPolaroid, point: { x: number; y: number }) => void;
  reactionOverrides: Record<string, PhotoReactions>;
}) {
  const emptySlots = 4 - (page?.polaroids.length ?? 0);

  return (
    <div className="page-inner">
      <div className="page-charms" aria-hidden>
        <PageCharm design={design.name} nearby={nearby} />
      </div>
      <div className="page-header">
        <span>{page ? `Hoja ${page.pageNumber === 9 ? "9 ¾" : page.pageNumber}` : "Nueva hoja"}</span>
      </div>
      <p className="page-hand-note">{page ? design.note : "aca va el proximo recuerdo"}</p>
      <div className={`polaroid-grid photos-${design.layout}`}>
        {page?.polaroids.map((polaroid, polaroidIndex) => (
          <PolaroidCard
            key={polaroid.id}
            polaroid={polaroid}
            polaroidIndex={polaroidIndex}
            wide={isWidePlace(design.layout, polaroidIndex)}
            priority={priority}
            nearby={nearby}
            reactions={reactionOverrides[polaroid.id] ?? polaroid.image.reactions}
            onSelect={() => onSelectPolaroid?.(polaroid)}
            onReact={(point) => onReactToPolaroid?.(polaroid, point)}
          />
        ))}
        {Array.from({ length: emptySlots }).map((_, emptyIndex) => (
          <Link
            className={`polaroid polaroid-empty-card polaroid-${(page?.polaroids.length ?? 0) + emptyIndex + 1}`}
            href="/album/new"
            key={`empty-${page?.id ?? "blank"}-${emptyIndex}`}
            aria-label="Agregar recuerdo"
            style={{ "--slot-index": (page?.polaroids.length ?? 0) + emptyIndex } as CSSProperties}
          >
            <span className="polaroid-image-wrap polaroid-image-empty">
              <Plus aria-hidden size={28} weight="bold" />
            </span>
            <span className="polaroid-caption polaroid-caption-empty">
              <span />
              <span />
            </span>
          </Link>
        ))}
      </div>
      {design.name === "map" || emptySlots > 0 ? (
        <Walkers layout={design.layout} firstEmptyPlace={design.name === "map" ? null : 4 - emptySlots} />
      ) : null}
    </div>
  );
}

function PolaroidCard({
  polaroid,
  polaroidIndex,
  wide,
  priority,
  nearby,
  reactions,
  onSelect,
  onReact,
}: {
  polaroid: AlbumPolaroid;
  polaroidIndex: number;
  wide: boolean;
  priority: boolean;
  nearby: boolean;
  reactions: PhotoReactions;
  onSelect: () => void;
  onReact: (point: { x: number; y: number }) => void;
}) {
  const longPressTimer = useRef<number | null>(null);
  const pointerStart = useRef({ x: 0, y: 0 });
  const suppressClickUntil = useRef(0);
  const visibleReactions = listPhotoReactions(reactions);

  useEffect(
    () => () => {
      if (longPressTimer.current) {
        window.clearTimeout(longPressTimer.current);
      }
    },
    [],
  );

  function cancelLongPress() {
    if (longPressTimer.current) {
      window.clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  }

  function startLongPress(event: ReactPointerEvent<HTMLButtonElement>) {
    if (event.button !== 0) {
      return;
    }

    cancelLongPress();
    pointerStart.current = { x: event.clientX, y: event.clientY };
    const point = { x: event.clientX, y: event.clientY };

    longPressTimer.current = window.setTimeout(() => {
      suppressClickUntil.current = Date.now() + 700;
      window.navigator.vibrate?.(12);
      onReact(point);
      longPressTimer.current = null;
    }, LONG_PRESS_MS);
  }

  function movePointer(event: ReactPointerEvent<HTMLButtonElement>) {
    if (event.pointerType === "mouse") {
      const bounds = event.currentTarget.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - 0.5;
      const y = (event.clientY - bounds.top) / bounds.height - 0.5;
      event.currentTarget.style.setProperty("--tilt-x", `${-y * POLAROID_TILT_DEGREES}deg`);
      event.currentTarget.style.setProperty("--tilt-y", `${x * POLAROID_TILT_DEGREES}deg`);
    }

    if (
      Math.hypot(event.clientX - pointerStart.current.x, event.clientY - pointerStart.current.y) > 10
    ) {
      cancelLongPress();
    }
  }

  function openFromKeyboard(event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (event.key.toLowerCase() !== "r") {
      return;
    }

    event.preventDefault();
    const bounds = event.currentTarget.getBoundingClientRect();
    onReact({ x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 });
  }

  return (
    <button
      className={`polaroid polaroid-button polaroid-${polaroidIndex + 1}`}
      type="button"
      data-polaroid={polaroid.id}
      onPointerDown={startLongPress}
      onPointerMove={movePointer}
      onPointerUp={cancelLongPress}
      onPointerCancel={cancelLongPress}
      onPointerLeave={cancelLongPress}
      onContextMenu={(event) => {
        event.preventDefault();
        suppressClickUntil.current = Date.now() + 700;
        onReact({ x: event.clientX, y: event.clientY });
      }}
      onKeyDown={openFromKeyboard}
      onClick={(event) => {
        if (Date.now() < suppressClickUntil.current) {
          event.preventDefault();
          return;
        }

        onSelect();
      }}
      onDragStart={(event) => event.preventDefault()}
      aria-label={`Ver foto ${polaroid.memoryTitle}. Mantener presionada para reaccionar`}
      aria-keyshortcuts="R"
      style={{ "--slot-index": polaroidIndex } as CSSProperties}
    >
      <span className="polaroid-image-wrap">
        <Image
          src={wide ? getCloudinaryCrop(polaroid.image.secureUrl, 520, 340) : getCloudinaryCrop(polaroid.image.secureUrl, 420, 520)}
          alt={polaroid.image.altText || polaroid.memoryTitle}
          fill
          sizes={POLAROID_IMAGE_SIZES}
          className="polaroid-image"
          loading={priority || nearby ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          unoptimized
          draggable={false}
        />
        {visibleReactions.length ? (
          <span
            className="polaroid-reactions"
            aria-label={visibleReactions.map(({ owner, emoji }) => `${owner}: ${emoji}`).join(", ")}
          >
            {visibleReactions.map(({ owner, emoji }) => (
              <span className="polaroid-reaction" key={owner} title={`${owner}: ${emoji}`} aria-hidden>
                {emoji}
              </span>
            ))}
          </span>
        ) : null}
      </span>
      <span className="polaroid-caption">
        <strong>{polaroid.memoryTitle}</strong>
        <span className="polaroid-caption-meta">{formatPolaroidMeta(polaroid.memoryDate, polaroid.location)}</span>
        {polaroid.description ? <span className="polaroid-caption-note">{polaroid.description}</span> : null}
      </span>
    </button>
  );
}

function isPageInCurrentView(pageIndex: number, currentPage: number, bookOrientation: "portrait" | "landscape" | null): boolean {
  if (bookOrientation === "portrait") {
    return pageIndex === currentPage;
  }

  const spreadStart = currentPage % 2 === 0 ? currentPage : currentPage - 1;
  return pageIndex === spreadStart || pageIndex === spreadStart + 1;
}

function getStoredAlbumOwner(): AlbumOwner | null {
  if (typeof window === "undefined") {
    return null;
  }

  const owner = window.localStorage.getItem(albumOwnerStorageKey);
  return owner === "Lautaro" || owner === "Luana" ? owner : null;
}

function shouldTuneFlipForTouchDevice(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia("(max-width: 700px), (pointer: coarse)").matches;
}

