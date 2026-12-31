"use client";

import Image from "next/image";
import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import { motion } from "motion/react";
import { Plus } from "@phosphor-icons/react";
import { fetchAlbumModel } from "@/features/album/album-model";
import type { AlbumScene } from "@/features/album/album-scene";
import { getCloudinaryCrop } from "@/features/album/cloudinary-crop";
import type { AlbumPolaroid } from "@/features/album/polaroid-pages";
import { albumOwners } from "@/features/notifications/types";

export type AlbumPhase = "closed" | "opening" | "open" | "closing";

type AlbumCoverProps = {
  coverPolaroid: AlbumPolaroid | null;
  relationshipMonths: number;
  phase: AlbumPhase;
  sceneReady: boolean;
  sceneRef: RefObject<AlbumScene | null>;
  bookRef: RefObject<HTMLDivElement | null>;
  onSceneReady: (ready: boolean) => void;
  onPhaseChange: (phase: AlbumPhase) => void;
};

const DRAG_THRESHOLD = 8;

/**
 * The physical album. The 3D scene draws it closed, opening and, once open, under the pages.
 * Until the scene loads, or without WebGL, the flat cover takes its place.
 */
export function AlbumCover({
  coverPolaroid,
  relationshipMonths,
  phase,
  sceneReady,
  sceneRef,
  bookRef,
  onSceneReady,
  onPhaseChange,
}: AlbumCoverProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const coverRef = useRef<HTMLButtonElement | null>(null);
  const phaseRef = useRef(phase);
  const dragRef = useRef({ active: false, moved: false, x: 0, y: 0 });
  const [caughtSnitch, setCaughtSnitch] = useState(false);
  const [recoveries, setRecoveries] = useState(0);
  const photoUrl = coverPolaroid ? getCloudinaryCrop(coverPolaroid.image.secureUrl, 768, 768) : null;

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas || !("WebGL2RenderingContext" in window)) {
      return;
    }

    let cancelled = false;
    let ownScene: AlbumScene | null = null;
    const resizeObserver = new ResizeObserver(() => sceneRef.current?.refresh());

    // Phones take the graphics memory back from apps in the background.
    function loseScene(event: Event) {
      event.preventDefault();
      sceneRef.current = null;
      onSceneReady(false);

      if (phaseRef.current !== "closed") {
        onPhaseChange("open");
      }
    }

    const rebuildScene = () => setRecoveries((count) => count + 1);

    // The model and the code that draws it download at the same time.
    const model = fetchAlbumModel();

    import("@/features/album/album-scene")
      .then(({ createAlbumScene }) =>
        createAlbumScene({
          canvas,
          model,
          photoUrl,
          names: albumOwners,
          months: relationshipMonths,
          getCoverFrame: () => getCoverFrame(coverRef.current),
          getPagesFrame: () => getPagesFrame(bookRef.current),
          onPagesReady: () => onPhaseChange("open"),
          onClosed: () => onPhaseChange("closed"),
        }),
      )
      .then((scene) => {
        if (cancelled) {
          scene.dispose();
          return;
        }

        ownScene = scene;
        sceneRef.current = scene;
        scene.show(phaseRef.current !== "closed");
        resizeObserver.observe(canvas);
        canvas.addEventListener("webglcontextlost", loseScene);
        canvas.addEventListener("webglcontextrestored", rebuildScene);
        onSceneReady(true);
      })
      // Without the model the album keeps working with its flat cover.
      .catch((error: unknown) => console.warn("No pudimos cargar el album 3D.", error));

    return () => {
      cancelled = true;
      resizeObserver.disconnect();
      canvas.removeEventListener("webglcontextlost", loseScene);
      canvas.removeEventListener("webglcontextrestored", rebuildScene);
      ownScene?.dispose();
      sceneRef.current = null;
    };
  }, [bookRef, onPhaseChange, onSceneReady, photoUrl, recoveries, relationshipMonths, sceneRef]);

  function openAlbum(event: ReactMouseEvent) {
    // The click that ends a drag. The keyboard also clicks, but with detail 0.
    const endsDrag = dragRef.current.moved && event.detail > 0;
    dragRef.current.moved = false;

    if (endsDrag) {
      return;
    }

    if (!sceneRef.current) {
      onPhaseChange("open");
      return;
    }

    onPhaseChange("opening");
    sceneRef.current.open();
  }

  function startDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    dragRef.current = { active: phase === "closed", moved: false, x: event.clientX, y: event.clientY };
  }

  function moveDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    const deltaX = event.clientX - drag.x;
    const deltaY = event.clientY - drag.y;

    if (!drag.active || !sceneRef.current || (!drag.moved && Math.hypot(deltaX, deltaY) < DRAG_THRESHOLD)) {
      return;
    }

    if (!drag.moved) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    dragRef.current = { active: true, moved: true, x: event.clientX, y: event.clientY };
    sceneRef.current.drag(deltaX, deltaY);
  }

  function endDrag() {
    if (dragRef.current.active && dragRef.current.moved) {
      sceneRef.current?.release();
    }

    dragRef.current.active = false;
  }

  function tryToCatchSnitch(event: ReactPointerEvent<HTMLDivElement>) {
    if (sceneRef.current?.catchSnitch(event.clientX, event.clientY)) {
      // This press was for the snitch, so it must not open or turn the album.
      event.stopPropagation();
      dragRef.current = { active: false, moved: true, x: 0, y: 0 };
      setCaughtSnitch(true);
    }
  }

  function followMouse(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse") {
      sceneRef.current?.look(
        (event.clientX / window.innerWidth) * 2 - 1,
        (event.clientY / window.innerHeight) * 2 - 1,
      );
    }
  }

  return (
    <>
      <canvas className="album-canvas" ref={canvasRef} aria-hidden />
      {phase === "open" ? null : (
        <div
          className="album-shell cover-intro-shell"
          onPointerDownCapture={tryToCatchSnitch}
          onPointerMove={followMouse}
        >
          <section className="cover-intro" aria-label="Nuestra historia">
            <motion.button
              className="story-closed-book"
              type="button"
              ref={coverRef}
              onClick={openAlbum}
              onPointerDown={startDrag}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              initial={sceneReady ? false : { rotateX: 9, rotateZ: -2.2, y: 32, scale: 0.97, opacity: 0 }}
              animate={{ rotateX: 0, rotateZ: sceneReady ? 0 : -0.7, y: 0, scale: 1, opacity: 1 }}
              whileHover={{ y: -6, scale: 1.012 }}
              whileTap={{ y: 1, scale: 0.982 }}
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
          {caughtSnitch ? (
            <p className="cover-hint cover-hint-caught" role="status" onAnimationEnd={() => setCaughtSnitch(false)}>
              <strong>¡Atrapaste la snitch!</strong>
              150 puntos para vos
            </p>
          ) : (
            <p className="cover-hint" key={phase === "closing" ? "closing" : "closed"}>
              <strong>{phase === "closing" ? "Travesura realizada" : "«Alohomora»"}</strong>
              {sceneReady ? "Tocá para abrir, arrastrá para girarlo" : "Tocá para abrir"}
            </p>
          )}
        </div>
      )}
    </>
  );
}

function getCoverFrame(cover: HTMLElement | null) {
  const bounds = cover?.getBoundingClientRect();

  return bounds ? { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2, height: bounds.height } : null;
}

function getPagesFrame(book: HTMLElement | null) {
  const pages = Array.from(book?.querySelectorAll<HTMLElement>(".real-book-page") ?? [])
    .map((page) => page.getBoundingClientRect())
    .filter((bounds) => bounds.width > 0);

  if (pages.length === 0) {
    return null;
  }

  const left = Math.min(...pages.map((bounds) => bounds.left));
  const right = Math.max(...pages.map((bounds) => bounds.right));

  return {
    x: (left + right) / 2,
    y: pages[0]!.top + pages[0]!.height / 2,
    height: pages[0]!.height,
    spread: pages.length > 1,
  };
}
