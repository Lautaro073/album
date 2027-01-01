"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import { preload } from "react-dom";
import { motion } from "motion/react";
import { InstallButton } from "./install-button";
import { fetchAlbumModel } from "@/features/album/album-model";
import type { AlbumScene } from "@/features/album/album-scene";
import { getCloudinaryCrop } from "@/features/album/cloudinary-crop";
import type { AlbumPolaroid } from "@/features/album/polaroid-pages";
import { albumOwners } from "@/features/notifications/types";

export type AlbumPhase = "closed" | "opening" | "open" | "closing";
export type SceneStatus = "loading" | "ready" | "fallback";

type AlbumCoverProps = {
  coverPolaroid: AlbumPolaroid | null;
  relationshipMonths: number;
  phase: AlbumPhase;
  sceneStatus: SceneStatus;
  sceneRef: RefObject<AlbumScene | null>;
  bookRef: RefObject<HTMLDivElement | null>;
  onSceneStatus: (status: SceneStatus) => void;
  onPhaseChange: (phase: AlbumPhase) => void;
};

const DRAG_THRESHOLD = 8;

/**
 * The physical album. The 3D scene draws it closed, opening and, once open, under the pages.
 * The button frames the model while loading, and hosts a CSS 3D book without WebGL.
 */
export function AlbumCover({
  coverPolaroid,
  relationshipMonths,
  phase,
  sceneStatus,
  sceneRef,
  bookRef,
  onSceneStatus,
  onPhaseChange,
}: AlbumCoverProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const coverRef = useRef<HTMLButtonElement | null>(null);
  const phaseRef = useRef(phase);
  const dragRef = useRef({ active: false, moved: false, x: 0, y: 0 });
  const [caughtSnitch, setCaughtSnitch] = useState(false);
  const [recoveries, setRecoveries] = useState(0);
  const photoUrl = coverPolaroid ? getCloudinaryCrop(coverPolaroid.image.secureUrl, 768, 768) : null;

  if (photoUrl && sceneStatus === "loading") {
    preload(photoUrl, { as: "image", crossOrigin: "anonymous" });
  }

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const retryScene = useCallback(() => {
    onSceneStatus("loading");
    setRecoveries((count) => count + 1);
  }, [onSceneStatus]);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas || !("WebGL2RenderingContext" in window)) {
      onSceneStatus("fallback");
      return;
    }

    let cancelled = false;
    let rendering = false;
    let ownScene: AlbumScene | null = null;
    const resizeObserver = new ResizeObserver(() => sceneRef.current?.refresh());

    // Phones take the graphics memory back from apps in the background.
    function loseScene(event: Event) {
      event.preventDefault();
      sceneRef.current = null;
      onSceneStatus("fallback");

      if (phaseRef.current !== "closed") {
        onPhaseChange("open");
      }
    }

    // The model and the code that draws it download at the same time.
    Promise.all([import("@/features/album/album-scene"), fetchAlbumModel()])
      .then(async ([{ createAlbumScene }, model]) => {
        if (cancelled) return;
        rendering = true;
        const scene = await createAlbumScene({
          canvas,
          recovering: recoveries > 0,
          model,
          photoUrl,
          names: albumOwners,
          months: relationshipMonths,
          getCoverFrame: () => getCoverFrame(coverRef.current),
          getPagesFrame: () => getPagesFrame(bookRef.current),
          onPagesReady: () => onPhaseChange("open"),
          onClosed: () => onPhaseChange("closed"),
        });
        if (cancelled) {
          scene.dispose();
          return;
        }

        ownScene = scene;
        canvas.addEventListener("webglcontextlost", loseScene);
        canvas.addEventListener("webglcontextrestored", retryScene);
        scene.show(phaseRef.current !== "closed");
        sceneRef.current = scene;
        resizeObserver.observe(canvas);
        onSceneStatus("ready");
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          console.warn("No pudimos cargar el album 3D.", error);
          if (rendering && recoveries === 0) {
            retryScene();
          } else {
            onSceneStatus("fallback");
          }
        }
      });

    return () => {
      cancelled = true;
      resizeObserver.disconnect();
      canvas.removeEventListener("webglcontextlost", loseScene);
      canvas.removeEventListener("webglcontextrestored", retryScene);
      ownScene?.dispose();
      sceneRef.current = null;
    };
  }, [bookRef, onPhaseChange, onSceneStatus, photoUrl, recoveries, relationshipMonths, retryScene, sceneRef]);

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

    if (!drag.active || (!drag.moved && Math.hypot(deltaX, deltaY) < DRAG_THRESHOLD)) {
      return;
    }

    if (!drag.moved) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    drag.moved = true;
    if (sceneRef.current) {
      drag.x = event.clientX;
      drag.y = event.clientY;
      sceneRef.current.drag(deltaX, deltaY);
    } else {
      const yaw = Math.max(-62, Math.min(62, -21 + deltaX * 0.45));
      event.currentTarget.style.setProperty("--book-yaw", yaw + "deg");
    }
  }

  function endDrag() {
    if (dragRef.current.active && dragRef.current.moved) {
      sceneRef.current?.release();
      coverRef.current?.style.removeProperty("--book-yaw");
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
      <canvas key={recoveries} className="album-canvas" ref={canvasRef} aria-hidden />
      {phase === "open" ? null : (
        <div
          className="album-shell cover-intro-shell"
          onPointerDownCapture={tryToCatchSnitch}
          onPointerMove={followMouse}
        >
          {phase === "closed" ? <InstallButton /> : null}
          {sceneStatus === "fallback" ? (
            <button className="retry-scene" type="button" onClick={retryScene}>Reintentar 3D</button>
          ) : null}
          <section className="cover-intro" aria-label="Nuestra historia">
            {sceneStatus === "loading" ? (
              <p className="cover-loading" role="status">
                Cargando el álbum…
              </p>
            ) : null}
            <motion.button
              className="story-closed-book"
              type="button"
              disabled={sceneStatus === "loading"}
              ref={coverRef}
              onClick={openAlbum}
              onPointerDown={startDrag}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              initial={false}
              whileHover={{ y: -6, scale: 1.012 }}
              whileTap={{ y: 1, scale: 0.982 }}
              transition={{ type: "spring", stiffness: 120, damping: 18, mass: 0.9 }}
              aria-label="Abrir album"
            >
              {sceneStatus === "fallback" ? (
                <LightweightCover coverPolaroid={coverPolaroid} relationshipMonths={relationshipMonths} />
              ) : null}
            </motion.button>
            {sceneStatus === "fallback" ? (
              <button
                type="button"
                className="light-snitch"
                aria-label="Atrapar la snitch"
                onClick={() => setCaughtSnitch(true)}
              />
            ) : null}
          </section>
          {sceneStatus === "loading" ? null : caughtSnitch ? (
            <p className="cover-hint cover-hint-caught" role="status" onAnimationEnd={() => setCaughtSnitch(false)}>
              <strong>¡Atrapaste la snitch!</strong>
              150 puntos para vos
            </p>
          ) : (
            <p className="cover-hint" key={phase === "closing" ? "closing" : "closed"}>
              <strong>{phase === "closing" ? "Travesura realizada" : "«Alohomora»"}</strong>
              Tocá para abrir, arrastrá para girarlo
            </p>
          )}
        </div>
      )}
    </>
  );
}

/** The front texture is an orthographic render of album.glbz, without the photo or month labels. */
function LightweightCover({
  coverPolaroid,
  relationshipMonths,
}: Pick<AlbumCoverProps, "coverPolaroid" | "relationshipMonths">) {
  return (
    <span className="light-book">
      <span className="light-book-back" aria-hidden />
      <span className="light-book-edge" aria-hidden />
      <span className="light-book-spine" aria-hidden />
      <span className="light-book-front">
        {coverPolaroid ? (
          <span className="light-book-photo">
            <Image
              src={coverPolaroid.image.secureUrl}
              alt={coverPolaroid.image.altText || coverPolaroid.memoryTitle}
              fill
              sizes="210px"
              priority
            />
          </span>
        ) : null}
        <span className="light-book-heart">{relationshipMonths}</span>
        <span className="light-book-date">{relationshipMonths === 1 ? "1 mes" : relationshipMonths + " meses"} juntos</span>
      </span>
    </span>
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
