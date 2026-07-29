"use server";

import { revalidatePath } from "next/cache";
import { validateMemoryDraft, type MemoryDraft } from "@/features/memories/validation";
import { sendMemoryCreatedNotification } from "@/features/notifications/web-push";
import { getFirebaseDb } from "@/lib/firebase/admin";

export type CreateMemoryResult =
  | { success: true; memoryId: string }
  | { success: false; error: string };

export async function createMemoryAction(draft: MemoryDraft): Promise<CreateMemoryResult> {
  const validation = validateMemoryDraft(draft);

  if (!validation.success) {
    return { success: false, error: validation.error };
  }

  const db = getFirebaseDb();
  const memoryRef = db.collection("memories").doc();

  try {
    const lastMemory = await db.collection("memories").orderBy("sortOrder", "desc").limit(1).get();
    const sortOrder = (lastMemory.docs[0]?.data().sortOrder ?? -1) + 1;
    await memoryRef.set({
      title: validation.data.title,
      description: validation.data.description,
      memoryDate: validation.data.memoryDate || null,
      location: validation.data.location,
      sortOrder,
      createdAt: new Date().toISOString(),
      // ponytail: embedded images are fine for this album; split to a subcollection if Firestore doc size ever matters.
      images: validation.data.images.map((image, index) => ({
        id: `${memoryRef.id}-${index}`,
        publicId: image.publicId,
        secureUrl: image.secureUrl,
        width: image.width,
        height: image.height,
        altText: validation.data.title,
        sortOrder: index,
        reactions: {},
      })),
    });
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "No pudimos guardar el recuerdo." };
  }

  revalidatePath("/album");
  if (validation.data.actorName) {
    await sendMemoryCreatedNotification({
      actorName: validation.data.actorName,
      memoryId: memoryRef.id,
      memoryTitle: validation.data.title,
    }).catch(() => undefined);
  }

  return { success: true, memoryId: memoryRef.id };
}
