"use client";

import Image from "next/image";
import { type CSSProperties, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { AnimatePresence, motion, useDragControls, type PanInfo, type Variants } from "motion/react";
import { ArrowLeft, ArrowRight, Smiley, X } from "@phosphor-icons/react";
import { formatPolaroidMeta, type AlbumPolaroid } from "@/features/album/polaroid-pages";
import { useDialogFocus } from "@/features/album/use-dialog-focus";
import { listPhotoReactions, type PhotoReactions } from "@/features/reactions/model";

type PhotoViewerProps = {
  polaroids: AlbumPolaroid[];
  index: number;
  reactionOverrides: Record<string, PhotoReactions>;
  /** The reactions are open over the photo. */
  reacting: boolean;
  onReact: (polaroid: AlbumPolaroid, point: { x: number; y: number }) => void;
  onNavigate: (index: number) => void;
  onClose: () => void;
};

type Travel = { direction: -1 | 0 | 1; origin: { x: number; y: number; scale: number } | null };

const SWIPE_DISTANCE = 70;
const SWIPE_SPEED = 450;
const CLOSE_DISTANCE = 110;
const CLOSE_SPEED = 700;

// Without a direction the photo comes from its place on the page and goes back to it.
const photoVariants: Variants = {
  enter: ({ direction, origin }: Travel) => (direction === 0 ? fromPage(origin) : fromSide(direction)),
  center: { x: 0, y: 0, scale: 1, rotate: 0, opacity: 1 },
  exit: ({ direction, origin }: Travel) => ({
    ...(direction === 0 ? fromPage(origin) : fromSide(-direction)),
    transition: { duration: 0.24, ease: [0.4, 0, 0.6, 1] },
  }),
};

export function PhotoViewer({
  polaroids,
  index,
  reactionOverrides,
  reacting,
  onReact,
  onNavigate,
  onClose,
}: PhotoViewerProps) {
  const polaroid = polaroids[index]!;
  const reactions = listPhotoReactions(reactionOverrides[polaroid.id] ?? polaroid.image.reactions);
  const viewerRef = useRef<HTMLDivElement | null>(null);
  const dragControls = useDragControls();
  const [travel, setTravel] = useState<Travel>(() => ({ direction: 0, origin: getPlaceOnPage(polaroid) }));
  useDialogFocus(viewerRef);

  function go(direction: -1 | 1) {
    if (polaroids[index + direction]) {
      setTravel({ direction, origin: null });
      onNavigate(index + direction);
    }
  }

  function close() {
    // Drawn before it starts to leave: a change while it leaves shows the photo twice.
    flushSync(() => setTravel({ direction: 0, origin: getPlaceOnPage(polaroid) }));
    onClose();
  }

  function finishDrag(_: unknown, { offset, velocity }: PanInfo) {
    if (offset.y > CLOSE_DISTANCE || velocity.y > CLOSE_SPEED) {
      close();
    } else if (offset.x < -SWIPE_DISTANCE || velocity.x < -SWIPE_SPEED) {
      go(1);
    } else if (offset.x > SWIPE_DISTANCE || velocity.x > SWIPE_SPEED) {
      go(-1);
    }
  }

  return (
    <motion.div
      className="photo-lightbox"
      ref={viewerRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={polaroid.memoryTitle}
      inert={reacting}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          close();
        } else if (event.key === "ArrowRight") {
          go(1);
        } else if (event.key === "ArrowLeft") {
          go(-1);
        }
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.16, delay: 0.1 } }}
      transition={{ duration: 0.18 }}
    >
      <button className="lightbox-backdrop" type="button" tabIndex={-1} onClick={close} aria-label="Cerrar visor" />

      <AnimatePresence propagate custom={travel} mode="popLayout">
        <motion.figure
          key={polaroid.id}
          className="lightbox-photo-card"
          style={{ "--photo-ratio": getPhotoRatio(polaroid) } as CSSProperties}
          custom={travel}
          variants={photoVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ type: "spring", stiffness: 230, damping: 26, mass: 0.85 }}
          drag
          dragControls={dragControls}
          dragListener={false}
          dragDirectionLock
          dragSnapToOrigin
          dragElastic={0.7}
          dragConstraints={{ top: 0, right: 0, bottom: 0, left: 0 }}
          onDragEnd={finishDrag}
        >
          <div className="lightbox-image-wrap" onPointerDown={(event) => dragControls.start(event)}>
            <Image
              src={polaroid.image.secureUrl}
              alt={polaroid.image.altText || polaroid.memoryTitle}
              fill
              sizes="(max-width: 796px) 100vw, 736px"
              className="lightbox-image"
              draggable={false}
              priority
            />
          </div>
          <figcaption>
            <strong>{polaroid.memoryTitle}</strong>
            <span>{formatPolaroidMeta(polaroid.memoryDate, polaroid.location)}</span>
            {polaroid.description ? <p>{polaroid.description}</p> : null}
            <div className="lightbox-reactions">
              {reactions.map(({ owner, emoji }) => (
                <span className="lightbox-reaction" key={`${owner}-${emoji}`}>
                  {emoji} <small>{owner}</small>
                </span>
              ))}
              <button
                className="lightbox-react"
                type="button"
                aria-label="Reaccionar"
                onClick={(event) => {
                  const bounds = event.currentTarget.getBoundingClientRect();
                  onReact(polaroid, { x: bounds.left + bounds.width / 2, y: bounds.top });
                }}
              >
                <Smiley aria-hidden size={20} weight="bold" />
                {reactions.length ? null : "Reaccionar"}
              </button>
            </div>
          </figcaption>
        </motion.figure>
      </AnimatePresence>

      <button
        className="icon-button lightbox-close"
        type="button"
        onClick={close}
        aria-label="Cerrar foto"
      >
        <X aria-hidden size={20} weight="bold" />
      </button>
      {polaroids[index - 1] ? (
        <button
          className="icon-button lightbox-step lightbox-step-previous"
          type="button"
          onClick={() => go(-1)}
          aria-label="Foto anterior"
        >
          <ArrowLeft aria-hidden size={20} weight="bold" />
        </button>
      ) : null}
      {polaroids[index + 1] ? (
        <button
          className="icon-button lightbox-step lightbox-step-next"
          type="button"
          onClick={() => go(1)}
          aria-label="Foto siguiente"
        >
          <ArrowRight aria-hidden size={20} weight="bold" />
        </button>
      ) : null}
    </motion.div>
  );
}

function getPhotoRatio({ image }: AlbumPolaroid): number {
  return image.width / image.height || 1;
}

/** Same width that .lightbox-photo-card gets in globals.css. */
function getCardWidth(polaroid: AlbumPolaroid): number {
  const photoHeight = Math.max(160, Math.min(window.innerHeight - 220, window.innerHeight * 0.66));
  return Math.min(window.innerWidth - 36, 760, photoHeight * getPhotoRatio(polaroid) + 24);
}

/** Where the photo is on the open page, relative to the center of the screen. */
function getPlaceOnPage(polaroid: AlbumPolaroid): Travel["origin"] {
  const bounds = document.querySelector(`[data-polaroid="${CSS.escape(polaroid.id)}"]`)?.getBoundingClientRect();

  if (!bounds?.width) {
    return null;
  }

  return {
    x: bounds.left + bounds.width / 2 - window.innerWidth / 2,
    y: bounds.top + bounds.height / 2 - window.innerHeight / 2,
    scale: bounds.width / getCardWidth(polaroid),
  };
}

function fromPage(origin: Travel["origin"]) {
  return origin ? { ...origin, rotate: -3, opacity: 1 } : { x: 0, y: 28, scale: 0.94, rotate: -1.5, opacity: 0 };
}

function fromSide(direction: number) {
  return { x: direction * window.innerWidth * 0.6, y: 0, scale: 0.9, rotate: direction * 9, opacity: 0 };
}
