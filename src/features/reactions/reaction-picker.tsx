"use client";

import { type ComponentType, useRef, useState } from "react";
import { motion } from "motion/react";
import { Plus } from "@phosphor-icons/react";
import { useDialogFocus } from "@/features/album/use-dialog-focus";
import { albumOwners, type AlbumOwner } from "@/features/notifications/types";
import type { EmojiCatalogProps } from "@/features/reactions/emoji-catalog";
import { getQuickReactions, isReactionEmoji } from "@/features/reactions/model";

type ReactionPickerProps = {
  photoTitle: string;
  x: number;
  y: number;
  placement: "above" | "below";
  owner: AlbumOwner | null;
  /** What this person already has on the photo. */
  current: string | undefined;
  saving: boolean;
  error: string;
  onChooseOwner: (owner: AlbumOwner) => void;
  onPick: (emoji: string) => void;
  onClose: () => void;
};

const recentReactionsStorageKey = "album:recent-reactions";

export function ReactionPicker({
  photoTitle,
  x,
  y,
  placement,
  owner,
  current,
  saving,
  error,
  onChooseOwner,
  onPick,
  onClose,
}: ReactionPickerProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [Catalog, setCatalog] = useState<ComponentType<EmojiCatalogProps> | null>(null);
  const [catalogFailed, setCatalogFailed] = useState(false);
  const message = error || (catalogFailed ? "No pudimos abrir los emojis. Recargá la página." : "");
  useDialogFocus(dialogRef);

  function openCatalog() {
    setCatalogFailed(false);
    import("@/features/reactions/emoji-catalog").then(
      ({ EmojiCatalog }) => {
        // The «+» that has the focus goes away.
        dialogRef.current?.focus({ preventScroll: true });
        setCatalog(() => EmojiCatalog);
      },
      // A failed download stays failed until the page is loaded again.
      () => setCatalogFailed(true),
    );
  }

  function pick(emoji: string) {
    if (saving) {
      return;
    }

    const recent = [emoji, ...getRecentReactions().filter((used) => used !== emoji)].slice(0, 6);
    window.localStorage.setItem(recentReactionsStorageKey, recent.join(" "));
    onPick(emoji);
  }

  return (
    <div
      className="reaction-dialog"
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={`Reaccionar a ${photoTitle}`}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          onClose();
        }
      }}
    >
      <motion.button
        className="reaction-picker-backdrop"
        type="button"
        aria-label="Cerrar reacciones"
        // Lifting the finger of the long press clicks here, so only a new press closes it.
        onPointerDown={onClose}
        onClick={(event) => {
          if (event.detail === 0) {
            onClose();
          }
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      />
      {Catalog ? (
        <Catalog saving={saving} error={error} onPick={pick} />
      ) : (
        <motion.div
          className={`reaction-picker-position reaction-picker-position-${placement}`}
          style={{ left: x, top: y }}
          initial={false}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="reaction-picker"
            initial={{ opacity: 0, scale: 0.82, y: placement === "above" ? 8 : -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 430, damping: 27, mass: 0.62 }}
          >
            {owner ? (
              <>
                <span className="reaction-picker-owner">Reacción de {owner}</span>
                <QuickReactions current={current} saving={saving} onPick={pick} onMore={openCatalog} />
              </>
            ) : (
              <>
                <span className="reaction-picker-owner">¿Quién sos?</span>
                <div className="reaction-owner-row">
                  {albumOwners.map((albumOwner) => (
                    <button
                      className="reaction-owner-button"
                      type="button"
                      key={albumOwner}
                      onClick={() => onChooseOwner(albumOwner)}
                    >
                      {albumOwner}
                    </button>
                  ))}
                </div>
              </>
            )}
            {message ? (
              <span className="reaction-picker-error" role="alert">
                {message}
              </span>
            ) : null}
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}

function QuickReactions({
  current,
  saving,
  onPick,
  onMore,
}: {
  current: string | undefined;
  saving: boolean;
  onPick: (emoji: string) => void;
  onMore: () => void;
}) {
  // The order stays as it opened, so nothing moves under the finger while it saves.
  const [emojis] = useState(() => getQuickReactions(current, getRecentReactions()));

  return (
    <div className="reaction-emoji-row">
      {emojis.map((emoji) => (
        <button
          className={emoji === current ? "reaction-emoji reaction-emoji-selected" : "reaction-emoji"}
          type="button"
          key={emoji}
          onClick={() => onPick(emoji)}
          disabled={saving}
          aria-label={`Reaccionar con ${emoji}`}
          aria-pressed={emoji === current}
        >
          {emoji}
        </button>
      ))}
      <button
        className="reaction-emoji reaction-emoji-more"
        type="button"
        onClick={onMore}
        disabled={saving}
        aria-label="Ver todos los emojis"
      >
        <Plus aria-hidden size={18} weight="bold" />
      </button>
    </div>
  );
}

function getRecentReactions(): string[] {
  return (window.localStorage.getItem(recentReactionsStorageKey) ?? "").split(" ").filter(isReactionEmoji);
}
