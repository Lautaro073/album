import { AlbumExperience } from "@/features/album/album-experience";
import { getRandomCoverIndex, parseCoverIndex } from "@/features/album/cover-selection";
import { getAlbumMemories } from "@/features/album/data";
import { buildPolaroidPages } from "@/features/album/polaroid-pages";

type SearchParams = Promise<{
  cover?: string | string[];
}>;

export async function AlbumPageContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const memories = await getAlbumMemories();
  const polaroids = buildPolaroidPages(memories).flatMap((page) => page.polaroids);
  const params = await searchParams;
  const parsedCoverIndex = parseCoverIndex(params.cover, polaroids.length);
  const coverIndex = parsedCoverIndex ?? (polaroids.length > 0 ? getRandomCoverIndex(polaroids.length) : null);
  const coverPolaroid = coverIndex === null ? null : polaroids[coverIndex];

  return <AlbumExperience memories={memories} coverPolaroid={coverPolaroid} />;
}
