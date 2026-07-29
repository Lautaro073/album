import { NextResponse } from "next/server";
import { isAlbumOwner } from "@/features/notifications/types";
import { sendReactionNotification } from "@/features/notifications/web-push";
import {
  isReactionEmoji,
  normalizePhotoReactions,
  togglePhotoReaction,
  type PhotoReactions,
} from "@/features/reactions/model";
import { getFirebaseDb } from "@/lib/firebase/admin";

type ReactionRequest = {
  memoryId?: unknown;
  imageId?: unknown;
  ownerName?: unknown;
  emoji?: unknown;
};

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as ReactionRequest | null;

  if (
    !body ||
    typeof body.memoryId !== "string" ||
    typeof body.imageId !== "string" ||
    !isAlbumOwner(body.ownerName) ||
    !isReactionEmoji(body.emoji)
  ) {
    return NextResponse.json({ error: "La reaccion no es valida." }, { status: 400 });
  }

  const memoryId = body.memoryId;
  const imageId = body.imageId;
  const ownerName = body.ownerName;
  const emoji = body.emoji;
  const memoryRef = getFirebaseDb().collection("memories").doc(memoryId);

  try {
    const result = await getFirebaseDb().runTransaction(async (transaction) => {
      const memory = await transaction.get(memoryRef);

      if (!memory.exists) {
        throw new ReactionNotFoundError("No encontramos ese recuerdo.");
      }

      let imageFound = false;
      let nextReactions: PhotoReactions = {};
      const images = Array.isArray(memory.data()?.images)
        ? memory.data()!.images.map((image: Record<string, unknown>) => {
            if (image.id !== imageId) {
              return image;
            }

            imageFound = true;
            nextReactions = togglePhotoReaction(normalizePhotoReactions(image.reactions), ownerName, emoji);
            return { ...image, reactions: nextReactions };
          })
        : [];

      if (!imageFound) {
        throw new ReactionNotFoundError("No encontramos esa foto.");
      }

      transaction.update(memoryRef, { images });
      return {
        reactions: nextReactions,
        memoryTitle: typeof memory.data()?.title === "string" ? memory.data()!.title : "una foto",
      };
    });

    if (result.reactions[ownerName]) {
      await sendReactionNotification({
        actorName: ownerName,
        emoji,
        memoryId,
        memoryTitle: result.memoryTitle,
      }).catch(() => undefined);
    }

    return NextResponse.json({ reactions: result.reactions });
  } catch (error) {
    const status = error instanceof ReactionNotFoundError ? 404 : 500;
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No pudimos guardar la reaccion." },
      { status },
    );
  }
}

class ReactionNotFoundError extends Error {}
