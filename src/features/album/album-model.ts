/**
 * The 3D album made by blender/album.py. It travels compressed because not every host compresses .glb files,
 * and it does not end in .gz because download managers catch those and leave the page with an empty file.
 */
export async function fetchAlbumModel(): Promise<ArrayBuffer> {
  try {
    return await downloadModel("default");
  } catch {
    // A truncated model can otherwise keep failing from the phone's HTTP cache.
    return downloadModel("reload");
  }
}

async function downloadModel(cache: RequestCache): Promise<ArrayBuffer> {
  const response = await fetch(new URL("./album.glbz", import.meta.url), { cache });

  if (!response.ok) {
    throw new Error(`El modelo del album respondio ${response.status}.`);
  }

  const bytes = new Uint8Array(await response.arrayBuffer());
  // Some hosts already decoded the gzip stream. A binary glTF starts with "glTF".
  if (bytes[0] === 0x67 && bytes[1] === 0x6c && bytes[2] === 0x54 && bytes[3] === 0x46) {
    return bytes.buffer;
  }

  if (typeof DecompressionStream === "undefined") {
    const { gunzipSync } = await import("three/addons/libs/fflate.module.js");
    return new Uint8Array(gunzipSync(bytes)).buffer;
  }

  const file = new Blob([bytes]);
  return new Response(file.stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}
