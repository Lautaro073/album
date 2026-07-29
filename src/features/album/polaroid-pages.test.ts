import { describe, expect, it } from "vitest";
import { buildAlbumSpreads, buildPolaroidPages } from "./polaroid-pages";
import type { AlbumMemory } from "./types";

function memory(id: string, imageCount: number): AlbumMemory {
  return {
    id,
    title: `Recuerdo ${id}`,
    description: `Nota ${id}`,
    memoryDate: "2026-06-09",
    location: "Casa",
    sortOrder: Number(id),
    createdAt: "2026-06-09T00:00:00.000Z",
    images: Array.from({ length: imageCount }, (_, index) => ({
      id: `${id}-${index}`,
      publicId: `album/${id}-${index}`,
      secureUrl: `https://res.cloudinary.com/demo/image/upload/${id}-${index}.jpg`,
      width: 1000,
      height: 1200,
      altText: `Foto ${index}`,
      sortOrder: index,
      reactions: {},
    })),
  };
}

describe("buildPolaroidPages", () => {
  it("flattens memory images into pages of four polaroids", () => {
    const pages = buildPolaroidPages([memory("1", 3), memory("2", 2)]);

    expect(pages).toHaveLength(2);
    expect(pages[0]?.polaroids).toHaveLength(4);
    expect(pages[1]?.polaroids).toHaveLength(1);
    expect(pages[0]?.polaroids.map((polaroid) => polaroid.memoryTitle)).toEqual([
      "Recuerdo 1",
      "Recuerdo 1",
      "Recuerdo 1",
      "Recuerdo 2",
    ]);
  });

  it("keeps page numbers stable and one-based", () => {
    const pages = buildPolaroidPages([memory("1", 1)]);

    expect(pages[0]?.pageNumber).toBe(1);
    expect(pages[0]?.id).toBe("album-page-1");
  });

  it("groups two physical pages into one open book spread", () => {
    const spreads = buildAlbumSpreads([memory("1", 8), memory("2", 1)]);

    expect(spreads).toHaveLength(2);
    expect(spreads[0]?.leftPage.pageNumber).toBe(1);
    expect(spreads[0]?.rightPage?.pageNumber).toBe(2);
    expect(spreads[1]?.leftPage.pageNumber).toBe(3);
    expect(spreads[1]?.rightPage).toBeNull();
  });
});
