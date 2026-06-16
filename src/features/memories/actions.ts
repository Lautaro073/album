"use server";

import { revalidatePath } from "next/cache";
import { validateMemoryDraft, type MemoryDraft } from "@/features/memories/validation";
import { sendMemoryCreatedNotification } from "@/features/notifications/web-push";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

export type CreateMemoryResult =
  | { success: true; memoryId: string }
  | { success: false; error: string };

export async function createMemoryAction(draft: MemoryDraft): Promise<CreateMemoryResult> {
  const validation = validateMemoryDraft(draft);

  if (!validation.success) {
    return { success: false, error: validation.error };
  }

  const supabase = createSupabaseServiceClient();

  const { data: lastMemory, error: sortError } = await supabase
    .from("memories")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (sortError) {
    return { success: false, error: sortError.message };
  }

  const sortOrder = (lastMemory?.sort_order ?? -1) + 1;
  const { data: memory, error: memoryError } = await supabase
    .from("memories")
    .insert({
      title: validation.data.title,
      description: validation.data.description,
      memory_date: validation.data.memoryDate || null,
      location: validation.data.location,
      sort_order: sortOrder,
    })
    .select("id")
    .single();

  if (memoryError) {
    return { success: false, error: memoryError.message };
  }

  const imageRows = validation.data.images.map((image, index) => ({
    memory_id: memory.id,
    cloudinary_public_id: image.publicId,
    secure_url: image.secureUrl,
    width: image.width,
    height: image.height,
    alt_text: validation.data.title,
    sort_order: index,
  }));

  const { error: imageError } = await supabase.from("memory_images").insert(imageRows);

  if (imageError) {
    return { success: false, error: imageError.message };
  }

  revalidatePath("/album");
  if (validation.data.actorName) {
    await sendMemoryCreatedNotification({
      actorName: validation.data.actorName,
      memoryId: memory.id,
      memoryTitle: validation.data.title,
    });
  }

  return { success: true, memoryId: memory.id };
}
