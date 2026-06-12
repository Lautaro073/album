import { AlbumPageContent } from "@/features/album/album-page-content";

export const dynamic = "force-dynamic";

type AlbumPageProps = {
  searchParams: Promise<{
    cover?: string | string[];
    open?: string | string[];
  }>;
};

export default async function AlbumPage({ searchParams }: AlbumPageProps) {
  return <AlbumPageContent searchParams={searchParams} />;
}
