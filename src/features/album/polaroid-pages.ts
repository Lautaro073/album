import type { AlbumImage, AlbumMemory } from "@/features/album/types";

export type AlbumPolaroid = {
  id: string;
  image: AlbumImage;
  memoryId: string;
  memoryTitle: string;
  memoryDate: string | null;
  location: string;
  description: string;
};

export type AlbumPolaroidPage = {
  id: string;
  pageNumber: number;
  polaroids: AlbumPolaroid[];
};

export type AlbumSpread = {
  id: string;
  spreadNumber: number;
  leftPage: AlbumPolaroidPage;
  rightPage: AlbumPolaroidPage | null;
};

const POLAROIDS_PER_PAGE = 4;

export function buildPolaroidPages(memories: AlbumMemory[]): AlbumPolaroidPage[] {
  const polaroids = memories.flatMap((memory) =>
    memory.images.map((image) => ({
      id: `${memory.id}-${image.id}`,
      image,
      memoryId: memory.id,
      memoryTitle: memory.title,
      memoryDate: memory.memoryDate,
      location: memory.location,
      description: memory.description,
    })),
  );

  return Array.from({ length: Math.ceil(polaroids.length / POLAROIDS_PER_PAGE) }, (_, index) => ({
    id: `album-page-${index + 1}`,
    pageNumber: index + 1,
    polaroids: polaroids.slice(index * POLAROIDS_PER_PAGE, index * POLAROIDS_PER_PAGE + POLAROIDS_PER_PAGE),
  }));
}

export function buildAlbumSpreads(memories: AlbumMemory[]): AlbumSpread[] {
  const pages = buildPolaroidPages(memories);

  return Array.from({ length: Math.ceil(pages.length / 2) }, (_, index) => ({
    id: `album-spread-${index + 1}`,
    spreadNumber: index + 1,
    leftPage: pages[index * 2]!,
    rightPage: pages[index * 2 + 1] ?? null,
  }));
}

export function formatPolaroidMeta(memoryDate: string | null, location: string): string {
  const pieces = [];

  if (memoryDate) {
    pieces.push(
      new Intl.DateTimeFormat("es", {
        day: "numeric",
        month: "short",
      }).format(new Date(`${memoryDate}T00:00:00`)),
    );
  }

  if (location) {
    pieces.push(location);
  }

  return pieces.join(" - ");
}
