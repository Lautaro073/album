"use client";

import { useEffect, useRef, useState } from "react";
import { defaultEmojiDataResolver, EmojiPicker, type EmojiDataResolver } from "frimousse";
import { motion } from "motion/react";

export type EmojiCatalogProps = {
  saving: boolean;
  error: string;
  onPick: (emoji: string) => void;
};

export function EmojiCatalog({ saving, error, onPick }: EmojiCatalogProps) {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    // On a phone this would open the keyboard over the emojis.
    if (window.matchMedia("(hover: hover)").matches) {
      searchRef.current?.focus({ preventScroll: true });
    }
  }, []);

  useEffect(() => {
    const viewport = window.visualViewport;

    if (!viewport) {
      return;
    }

    // The on-screen keyboard covers the page without resizing it.
    const stayAboveKeyboard = () => {
      const covered = window.innerHeight - viewport.height - viewport.offsetTop;
      sheetRef.current?.style.setProperty("--keyboard", `${Math.max(0, covered)}px`);
    };

    viewport.addEventListener("resize", stayAboveKeyboard);
    viewport.addEventListener("scroll", stayAboveKeyboard);
    return () => {
      viewport.removeEventListener("resize", stayAboveKeyboard);
      viewport.removeEventListener("scroll", stayAboveKeyboard);
    };
  }, []);

  const loadEmojis: EmojiDataResolver = async (locale, options) => {
    try {
      const data = await defaultEmojiDataResolver(locale, options);

      return {
        ...data,
        // «corazon» finds «corazón» too.
        emojis: data.emojis.map((emoji) => ({
          ...emoji,
          tags: [...emoji.tags, ...[emoji.label, ...emoji.tags].map(withoutAccents)],
        })),
      };
    } catch (loadError) {
      if (!options.signal?.aborted) {
        setFailed(true);
      }

      throw loadError;
    }
  };

  return (
    <motion.div
      className="emoji-catalog"
      ref={sheetRef}
      aria-busy={saving}
      initial={{ opacity: 0, y: 70 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 70 }}
      transition={{ type: "spring", stiffness: 380, damping: 34, mass: 0.8 }}
    >
      <EmojiPicker.Root
        className="emoji-catalog-body"
        locale="es-mx"
        columns={8}
        emojibaseUrl="/emojis"
        resolveEmojiData={loadEmojis}
        onEmojiSelect={({ emoji }) => onPick(emoji)}
      >
        <EmojiPicker.Search
          className="emoji-catalog-search"
          ref={searchRef}
          placeholder="Buscar: corazón, búho, mate…"
          aria-label="Buscar emoji"
        />
        <EmojiPicker.Viewport className="emoji-catalog-list">
          <EmojiPicker.Loading className="emoji-catalog-note">
            {failed ? "No pudimos cargar los emojis. Cerrá y probá de nuevo." : "Accio emojis…"}
          </EmojiPicker.Loading>
          <EmojiPicker.Empty className="emoji-catalog-note">
            {({ search }) => <>No encontramos «{search}»</>}
          </EmojiPicker.Empty>
          <EmojiPicker.List aria-label="Emojis" />
        </EmojiPicker.Viewport>
      </EmojiPicker.Root>
      {error ? (
        <span className="reaction-picker-error" role="alert">
          {error}
        </span>
      ) : null}
    </motion.div>
  );
}

function withoutAccents(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "");
}
