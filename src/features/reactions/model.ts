import { albumOwners, type AlbumOwner } from "@/features/notifications/types";

export type PhotoReactions = Partial<Record<AlbumOwner, string>>;

const usualReactions = ["❤️", "😂", "😍", "😢", "🔥", "⚡"];

// A flag, a keycap, or a picture with its skin tone and the ones joined to it (👩‍❤️‍👨).
const singleEmoji =
  /^(?:\p{RI}{2}|[0-9#*]\uFE0F?\u20E3|\p{ExtPict}[\uFE0F\p{EMod}]?(?:[\u{E0020}-\u{E007F}]{2,7}|(?:\u200D\p{ExtPict}[\uFE0F\p{EMod}]?){0,3}))$/u;

export function isReactionEmoji(value: unknown): value is string {
  return typeof value === "string" && singleEmoji.test(value);
}

/** The ones at hand: the photo's own first, so it can be taken off, then the last used and the usual ones. */
export function getQuickReactions(current: string | undefined, recent: string[]): string[] {
  return [...new Set([...(current ? [current] : []), ...recent, ...usualReactions])].slice(0, usualReactions.length);
}

export function listPhotoReactions(reactions: PhotoReactions): { owner: AlbumOwner; emoji: string }[] {
  return albumOwners.flatMap((owner) => (reactions[owner] ? [{ owner, emoji: reactions[owner] }] : []));
}

export function normalizePhotoReactions(value: unknown): PhotoReactions {
  if (!value || typeof value !== "object") {
    return {};
  }

  return Object.fromEntries(
    albumOwners.flatMap((owner) => {
      const reaction = (value as Record<string, unknown>)[owner];
      return isReactionEmoji(reaction) ? [[owner, reaction]] : [];
    }),
  );
}

export function togglePhotoReaction(reactions: PhotoReactions, owner: AlbumOwner, emoji: string): PhotoReactions {
  const next = { ...reactions };

  if (next[owner] === emoji) {
    delete next[owner];
  } else {
    next[owner] = emoji;
  }

  return next;
}
