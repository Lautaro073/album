"use client";

import Image from "next/image";
import Link from "next/link";
import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, Plus, X } from "@phosphor-icons/react";
import { buildPolaroidPages, type AlbumPolaroid, type AlbumPolaroidPage } from "@/features/album/polaroid-pages";
import { getRelationshipMonths } from "@/features/album/relationship-months";
import { turnPageWithAlbumAnimation } from "@/features/album/page-turning";
import { PushNotificationButton } from "@/features/notifications/push-notification-button";
import type { AlbumMemory } from "@/features/album/types";
import type { PageFlip } from "page-flip";

type AlbumExperienceProps = {
  memories: AlbumMemory[];
  coverPolaroid: AlbumPolaroid | null;
  initiallyOpened?: boolean;
};

const POLAROID_IMAGE_SIZES = "(max-width: 640px) 180px, (max-width: 900px) 220px, 210px";
const CLOUDINARY_UPLOAD_PATH = "/image/upload/";

export function AlbumExperience({ memories, coverPolaroid, initiallyOpened = false }: AlbumExperienceProps) {
  const [opened, setOpened] = useState(initiallyOpened);
  const [currentPage, setCurrentPage] = useState(0);
  const [bookOrientation, setBookOrientation] = useState<"portrait" | "landscape">("landscape");
  const [selectedPolaroid, setSelectedPolaroid] = useState<AlbumPolaroid | null>(null);
  const bookRef = useRef<HTMLDivElement | null>(null);
  const pageFlipRef = useRef<PageFlip | null>(null);
  const flipFallbackRef = useRef<number | null>(null);
  const reduceMotion = useReducedMotion();
  const shouldReduceMotion = Boolean(reduceMotion);
  const relationshipMonths = useMemo(() => getRelationshipMonths(), []);
  const pages = useMemo(() => buildPolaroidPages(memories), [memories]);
  const displayedPages = useMemo<Array<AlbumPolaroidPage | null>>(() => {
    if (pages.length === 0) {
      return [null, null];
    }

    return pages.length % 2 === 0 ? pages : [...pages, null];
  }, [pages]);
  const hasPages = displayedPages.length > 0;
  const canGoPrevious = currentPage > 0;
  const canGoNext =
    bookOrientation === "portrait" ? currentPage < displayedPages.length - 1 : currentPage < displayedPages.length - 2;

  useEffect(() => {
    if (!opened && !shouldReduceMotion) {
      void import("page-flip");
    }
  }, [opened, shouldReduceMotion]);

  useEffect(() => {
    if (!opened || shouldReduceMotion || !bookRef.current || pageFlipRef.current) {
      return;
    }

    let cancelled = false;

    void import("page-flip").then(({ PageFlip }) => {
      if (cancelled || !bookRef.current || pageFlipRef.current) {
        return;
      }

      const tuneForTouchDevice = shouldTuneFlipForTouchDevice();
      const pageFlip = new PageFlip(bookRef.current, {
        width: 360,
        height: 500,
        size: "stretch",
        minWidth: 230,
        maxWidth: 560,
        minHeight: 230,
        maxHeight: 660,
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

      pageFlip.loadFromHTML(bookRef.current.querySelectorAll(".real-book-page"));
      pageFlip.on<number>("flip", (event) => setCurrentPage(event.data));
      pageFlip.on<{ mode: "portrait" | "landscape"; page: number }>("init", (event) => {
        setBookOrientation(event.data.mode);
        setCurrentPage(event.data.page);
      });
      pageFlip.on<"portrait" | "landscape">("changeOrientation", (event) => setBookOrientation(event.data));
      pageFlipRef.current = pageFlip;
    });

    return () => {
      cancelled = true;
    };
  }, [displayedPages.length, opened, shouldReduceMotion]);

  useEffect(() => {
    return () => {
      if (flipFallbackRef.current) {
        window.clearTimeout(flipFallbackRef.current);
      }
    };
  }, []);

  function turnPage(direction: "next" | "previous") {
    if (!hasPages) {
      return;
    }

    const pageStep = bookOrientation === "portrait" ? 1 : 2;
    const targetPage =
      direction === "next"
        ? Math.min(displayedPages.length - 1, currentPage + pageStep)
        : Math.max(0, currentPage - pageStep);

    if (!pageFlipRef.current || shouldReduceMotion) {
      setCurrentPage((page) => {
        const nextPage = direction === "next" ? page + pageStep : page - pageStep;
        return Math.max(0, Math.min(displayedPages.length - 1, nextPage));
      });
      return;
    }

    if (flipFallbackRef.current) {
      window.clearTimeout(flipFallbackRef.current);
    }

    const pageFlip = pageFlipRef.current;
    const startingPage = pageFlip.getCurrentPageIndex();

    turnPageWithAlbumAnimation(pageFlip, direction, targetPage, bookOrientation);

    flipFallbackRef.current = window.setTimeout(() => {
      if (pageFlip.getCurrentPageIndex() === startingPage) {
        pageFlip.turnToPage(targetPage);
        setCurrentPage(targetPage);
      }

      flipFallbackRef.current = null;
    }, 840);
  }

  if (!opened) {
    return (
      <main className="album-shell cover-intro-shell">
        <section className="cover-intro" aria-label="Nuestra historia">
          <motion.button
            className="story-closed-book"
            type="button"
            onClick={() => setOpened(true)}
            initial={reduceMotion ? false : { rotateX: 9, rotateZ: -2.2, y: 32, scale: 0.97, opacity: 0 }}
            animate={{ rotateX: 0, rotateZ: -0.7, y: 0, scale: 1, opacity: 1 }}
            whileHover={reduceMotion ? undefined : { y: -6, rotateZ: -0.25, scale: 1.012 }}
            whileTap={reduceMotion ? undefined : { y: 1, scale: 0.982, rotateZ: -0.15 }}
            transition={{ type: "spring", stiffness: 120, damping: 18, mass: 0.9 }}
            aria-label="Abrir album"
          >
            <span className="cover-page-stack" aria-hidden />
            <span className="cover-page-stack-top" aria-hidden />
            <span className="cover-page-stack-bottom" aria-hidden />
            <span className="cover-ribbon" aria-hidden />
            <span className="cover-book-shadow" aria-hidden />
            <span className="cover-board">
              <span className="cover-corner cover-corner-tl" aria-hidden />
              <span className="cover-corner cover-corner-tr" aria-hidden />
              <span className="cover-corner cover-corner-bl" aria-hidden />
              <span className="cover-corner cover-corner-br" aria-hidden />
              <span className="cover-sparkle cover-sparkle-1" aria-hidden />
              <span className="cover-sparkle cover-sparkle-2" aria-hidden />
              <span className="cover-sparkle cover-sparkle-3" aria-hidden />
              <span className="cover-sparkle cover-sparkle-4" aria-hidden />
              <span className="cover-sparkle cover-sparkle-5" aria-hidden />
              <span className="cover-memory-label">nuestro album</span>
              <span className="cover-names-row">
                <span className="cover-names cover-name-top">Lautaro</span>
                <span className="cover-heart-wrap">
                  <span className="cover-sticker cover-sticker-heart" aria-hidden>
                    {relationshipMonths}
                  </span>
                  <span className="cover-sticker cover-sticker-note" aria-hidden>
                    meses
                  </span>
                </span>
                <span className="cover-names cover-name-bottom">Luana</span>
              </span>
              <span className="cover-feature-photo">
                {coverPolaroid ? (
                  <span className="cover-feature-image-wrap">
                    <Image
                      src={coverPolaroid.image.secureUrl}
                      alt={coverPolaroid.image.altText || coverPolaroid.memoryTitle}
                      fill
                      sizes="194px"
                      className="cover-feature-image"
                      priority
                    />
                  </span>
                ) : (
                  <span className="cover-feature-image-wrap">
                    <span className="cover-feature-empty" aria-hidden>
                      <Plus size={30} weight="bold" />
                    </span>
                  </span>
                )}
              </span>
              <span className="cover-washi" aria-hidden />
              <span className="cover-date">{relationshipMonths} meses juntos</span>
            </span>
          </motion.button>
        </section>
      </main>
    );
  }

  return (
    <main className="album-shell story-shell">
      <header className="story-header">
        <span className="topbar-spacer" aria-hidden />
        <h1></h1>
        <div className="story-header-actions">
          <PushNotificationButton />
          <Link className="icon-button" href="/album/new" aria-label="Nuevo recuerdo">
            <Plus aria-hidden size={20} weight="bold" />
          </Link>
        </div>
      </header>

      <motion.section
        className="book-stage"
        initial={reduceMotion ? false : { opacity: 0, y: 26, rotateX: 4, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 150, damping: 21, mass: 0.9 }}
        onTouchEnd={(event) => {
          const touch = event.changedTouches[0];
          const start = Number((event.currentTarget as HTMLElement).dataset.startX ?? touch.clientX);
          const delta = touch.clientX - start;

          if (Math.abs(delta) < 42) {
            return;
          }

          if (delta > 0) {
            turnPage("previous");
          } else {
            turnPage("next");
          }
        }}
        onTouchStart={(event) => {
          event.currentTarget.dataset.startX = String(event.touches[0]?.clientX ?? 0);
        }}
      >
        <article className={`real-book real-book-enhanced book-orientation-${bookOrientation}`} aria-label="Album abierto">
          <div className="book-board book-board-left" aria-hidden />
          <div className="book-board book-board-right" aria-hidden />
          <div className="book-leather-lip" aria-hidden />
          <div className="page-flip-book" ref={bookRef}>
            {displayedPages.map((page, pageIndex) => (
              <BookPage
                key={page?.id ?? `blank-page-${pageIndex}`}
                page={page}
                pageIndex={pageIndex}
                priority={isPageInCurrentView(pageIndex, currentPage, bookOrientation)}
                activeWithoutFlip={shouldReduceMotion && pageIndex === currentPage}
                onSelectPolaroid={setSelectedPolaroid}
              />
            ))}
          </div>
          <div className="real-book-gutter" aria-hidden />
        </article>
      </motion.section>

      <nav className="album-nav" aria-label="Navegacion del album">
        <button
          className="secondary-button"
          type="button"
          onClick={() => turnPage("previous")}
          disabled={!canGoPrevious || !hasPages}
        >
          <ArrowLeft aria-hidden size={18} weight="bold" />
          Anterior
        </button>
        <button
          className="secondary-button"
          type="button"
          onClick={() => turnPage("next")}
          disabled={!canGoNext || !hasPages}
        >
          Siguiente
          <ArrowRight aria-hidden size={18} weight="bold" />
        </button>
      </nav>

      <AnimatePresence>
        {selectedPolaroid ? (
          <motion.div
            className="photo-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={selectedPolaroid.memoryTitle}
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
          >
            <motion.button
              className="lightbox-backdrop"
              type="button"
              onClick={() => setSelectedPolaroid(null)}
              aria-label="Cerrar visor"
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduceMotion ? undefined : { opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            />
            <motion.figure
              className="lightbox-photo-card"
              initial={reduceMotion ? false : { opacity: 0, scale: 0.94, y: 28, rotateZ: -1.5 }}
              animate={{ opacity: 1, scale: 1, y: 0, rotateZ: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, scale: 0.98, y: 12, rotateZ: 0.6 }}
              transition={{ type: "spring", stiffness: 190, damping: 22, mass: 0.82 }}
            >
              <button className="icon-button lightbox-close" type="button" onClick={() => setSelectedPolaroid(null)} aria-label="Cerrar foto">
                <X aria-hidden size={20} weight="bold" />
              </button>
              <div className="lightbox-image-wrap">
                <Image
                  src={selectedPolaroid.image.secureUrl}
                  alt={selectedPolaroid.image.altText || selectedPolaroid.memoryTitle}
                  fill
                  sizes="100vw"
                  className="lightbox-image"
                  priority
                />
              </div>
              <figcaption>
                <strong>{selectedPolaroid.memoryTitle}</strong>
                <span>{formatPolaroidMeta(selectedPolaroid.memoryDate, selectedPolaroid.location)}</span>
                {selectedPolaroid.description ? <p>{selectedPolaroid.description}</p> : null}
              </figcaption>
            </motion.figure>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </main>
  );
}

function BookPage({
  page,
  pageIndex,
  priority,
  activeWithoutFlip,
  onSelectPolaroid,
}: {
  page: AlbumPolaroidPage | null;
  pageIndex: number;
  priority: boolean;
  activeWithoutFlip: boolean;
  onSelectPolaroid: (polaroid: AlbumPolaroid) => void;
}) {
  return (
    <div
      className={`real-book-page real-book-page-${pageIndex % 2 === 0 ? "left" : "right"} scrapbook-theme-${(pageIndex % 3) + 1} ${activeWithoutFlip ? "real-book-page-active" : ""}`}
    >
      <PageInner page={page} priority={priority} onSelectPolaroid={onSelectPolaroid} />
    </div>
  );
}

function PageInner({
  page,
  priority,
  onSelectPolaroid,
}: {
  page: AlbumPolaroidPage | null | undefined;
  priority: boolean;
  onSelectPolaroid?: (polaroid: AlbumPolaroid) => void;
}) {
  const emptySlots = 4 - (page?.polaroids.length ?? 0);

  return (
    <div className="page-inner">
      <div className="scrapbook-layer" aria-hidden>
        <span className="scrapbook-doodle scrapbook-doodle-stars" />
        <span className="scrapbook-doodle scrapbook-doodle-heart" />
        <span className="scrapbook-doodle scrapbook-doodle-line" />
        <span className="scrapbook-washi scrapbook-washi-left" />
        <span className="scrapbook-washi scrapbook-washi-right" />
      </div>
      <div className="page-header">
        <span>{page ? `Hoja ${page.pageNumber}` : "Nueva hoja"}</span>
      </div>
      <p className="page-hand-note">{page ? getPageNote(page.pageNumber) : "aca va el proximo recuerdo"}</p>
      <div className="polaroid-grid">
        {page?.polaroids.map((polaroid, polaroidIndex) => (
          <button
            className={`polaroid polaroid-button polaroid-${polaroidIndex + 1}`}
            type="button"
            key={polaroid.id}
            onClick={() => onSelectPolaroid?.(polaroid)}
            aria-label={`Ver foto ${polaroid.memoryTitle}`}
            style={{ "--slot-index": polaroidIndex } as CSSProperties}
          >
            <span className="polaroid-image-wrap">
              <Image
                src={getPolaroidImageSrc(polaroid.image.secureUrl)}
                alt={polaroid.image.altText || polaroid.memoryTitle}
                fill
                sizes={POLAROID_IMAGE_SIZES}
                className="polaroid-image"
                priority={priority && polaroidIndex < 2}
                unoptimized
              />
            </span>
            <span className="polaroid-caption">
              <strong>{polaroid.memoryTitle}</strong>
              <span className="polaroid-caption-meta">{formatPolaroidMeta(polaroid.memoryDate, polaroid.location)}</span>
              {polaroid.description ? <span className="polaroid-caption-note">{polaroid.description}</span> : null}
            </span>
          </button>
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
    </div>
  );
}

function isPageInCurrentView(pageIndex: number, currentPage: number, bookOrientation: "portrait" | "landscape"): boolean {
  if (bookOrientation === "portrait") {
    return pageIndex === currentPage;
  }

  const spreadStart = currentPage % 2 === 0 ? currentPage : currentPage - 1;
  return pageIndex === spreadStart || pageIndex === spreadStart + 1;
}

function shouldTuneFlipForTouchDevice(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia("(max-width: 700px), (pointer: coarse)").matches;
}

function getPolaroidImageSrc(src: string): string {
  if (!src.includes(CLOUDINARY_UPLOAD_PATH)) {
    return src;
  }

  return src.replace(CLOUDINARY_UPLOAD_PATH, `${CLOUDINARY_UPLOAD_PATH}f_auto,q_auto:eco,c_fill,w_420,h_520/`);
}

function getPageNote(pageNumber: number): string {
  const notes = ["momentos que guardo", "un pedacito nuestro", "fotos con historia"];
  return notes[(pageNumber - 1) % notes.length]!;
}

function formatPolaroidMeta(memoryDate: string | null, location: string): string {
  const pieces = [];

  if (memoryDate) {
    pieces.push(
      new Intl.DateTimeFormat("es", {
        day: "numeric",
        month: "short",
      }).format(new Date(`${memoryDate}T00:00:00`)),
    );
  }

  if (location) {
    pieces.push(location);
  }

  return pieces.join(" - ");
}
