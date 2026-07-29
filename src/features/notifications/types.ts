export const albumOwners = ["Lautaro", "Luana"] as const;
export const albumOwnerStorageKey = "album:push-owner";

export type AlbumOwner = (typeof albumOwners)[number];

export function isAlbumOwner(value: unknown): value is AlbumOwner {
  return typeof value === "string" && albumOwners.includes(value as AlbumOwner);
}

export function getNotificationRecipient(actorName: AlbumOwner): AlbumOwner {
  return actorName === "Lautaro" ? "Luana" : "Lautaro";
}
