/**
 * The 3D album made by blender/album.py. It travels compressed because not every host compresses .glb files,
 * and it does not end in .gz because download managers catch those and leave the page with an empty file.
 */
export async function fetchAlbumModel(): Promise<ArrayBuffer> {
  const response = await fetch(new URL("./album.glbz", import.meta.url));

  if (!response.ok) {
    throw new Error(`El modelo del album respondio ${response.status}.`);
  }

  const file = await response.blob();

  return new Response(file.stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}
