import type { AlbumMemory } from "@/features/album/types";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

type MemoryRow = {
  id: string;
  title: string;
  description: string;
  memory_date: string | null;
  location: string;
  sort_order: number;
  created_at: string;
  memory_images: {
    id: string;
    cloudinary_public_id: string;
    secure_url: string;
    width: number;
    height: number;
    alt_text: string;
    sort_order: number;
  }[];
};

export async function getAlbumMemories(): Promise<AlbumMemory[]> {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from("memories")
    .select(
      "id,title,description,memory_date,location,sort_order,created_at,memory_images(id,cloudinary_public_id,secure_url,width,height,alt_text,sort_order)",
    )
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true })
    .returns<MemoryRow[]>();

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map((memory) => ({
    id: memory.id,
    title: memory.title,
    description: memory.description,
    memoryDate: memory.memory_date,
    location: memory.location,
    sortOrder: memory.sort_order,
    createdAt: memory.created_at,
    images: memory.memory_images
      .map((image) => ({
        id: image.id,
        publicId: image.cloudinary_public_id,
        secureUrl: image.secure_url,
        width: image.width,
        height: image.height,
        altText: image.alt_text,
        sortOrder: image.sort_order,
      }))
      .sort((left, right) => left.sortOrder - right.sortOrder),
  }));
}
