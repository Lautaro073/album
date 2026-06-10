import crypto from "node:crypto";

type CloudinarySignatureValue = string | number | boolean | undefined | null;

export function createCloudinarySignature(
  params: Record<string, CloudinarySignatureValue>,
  apiSecret: string,
): string {
  const payload = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join("&");

  return crypto
    .createHash("sha1")
    .update(`${payload}${apiSecret}`)
    .digest("hex");
}
