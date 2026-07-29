import { albumOwners, type AlbumOwner } from "@/features/notifications/types";

export const reactionEmojis = ["❤️", "😂", "😍", "😮", "😢", "🔥"] as const;

export type ReactionEmoji = (typeof reactionEmojis)[number];
export type PhotoReactions = Partial<Record<AlbumOwner, ReactionEmoji>>;

export function isReactionEmoji(value: unknown): value is ReactionEmoji {
  return typeof value === "string" && reactionEmojis.includes(value as ReactionEmoji);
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

export function togglePhotoReaction(reactions: PhotoReactions, owner: AlbumOwner, emoji: ReactionEmoji): PhotoReactions {
  const next = { ...reactions };

  if (next[owner] === emoji) {
    delete next[owner];
  } else {
    next[owner] = emoji;
  }

  return next;
}
