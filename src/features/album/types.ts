export type AlbumImage = {
  id: string;
  publicId: string;
  secureUrl: string;
  width: number;
  height: number;
  altText: string;
  sortOrder: number;
};

export type AlbumMemory = {
  id: string;
  title: string;
  description: string;
  memoryDate: string | null;
  location: string;
  sortOrder: number;
  createdAt: string;
  images: AlbumImage[];
};
