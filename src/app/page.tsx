import { AlbumPageContent } from "@/features/album/album-page-content";

export const dynamic = "force-dynamic";

type HomePageProps = {
  searchParams: Promise<{
    cover?: string | string[];
    open?: string | string[];
  }>;
};

export default async function HomePage({ searchParams }: HomePageProps) {
  return <AlbumPageContent searchParams={searchParams} />;
}
