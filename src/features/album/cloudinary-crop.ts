const UPLOAD_PATH = "/image/upload/";

export function getCloudinaryCrop(src: string, width: number, height: number): string {
  return src.replace(UPLOAD_PATH, `${UPLOAD_PATH}f_auto,q_auto:eco,c_fill,w_${width},h_${height}/`);
}
