import type { AlbumMemory } from "@/features/album/types";
import { normalizePhotoReactions } from "@/features/reactions/model";
import { getFirebaseDb } from "@/lib/firebase/admin";

type MemoryRow = {
  id: string;
  title: string;
  description: string;
  memoryDate: string | null;
  location: string;
  sortOrder: number;
  createdAt: string;
  images: {
    id: string;
    publicId: string;
    secureUrl: string;
    width: number;
    height: number;
    altText: string;
    sortOrder: number;
    reactions?: unknown;
  }[];
};

export async function getAlbumMemories(): Promise<AlbumMemory[]> {
  const snapshot = await getFirebaseDb().collection("memories").orderBy("sortOrder").get();
  const memories = snapshot.docs
    .map((document) => ({ id: document.id, ...document.data() }) as MemoryRow)
    .sort((left, right) => left.sortOrder - right.sortOrder || left.createdAt.localeCompare(right.createdAt));

  return memories.map((memory) => ({
    id: memory.id,
    title: memory.title,
    description: memory.description,
    memoryDate: memory.memoryDate,
    location: memory.location,
    sortOrder: memory.sortOrder,
    createdAt: memory.createdAt,
    images: memory.images
      .map((image) => ({
        id: image.id,
        publicId: image.publicId,
        secureUrl: image.secureUrl,
        width: image.width,
        height: image.height,
        altText: image.altText,
        sortOrder: image.sortOrder,
        reactions: normalizePhotoReactions(image.reactions),
      }))
      .sort((left, right) => left.sortOrder - right.sortOrder),
  }));
}
