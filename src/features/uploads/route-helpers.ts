import { NextResponse } from "next/server";
import { createCloudinarySignature } from "@/features/uploads/cloudinary-signature";
import { getOptionalEnv, getRequiredEnv } from "@/lib/env";

export async function createSignedUploadResponse() {
  const cloudName = getRequiredEnv("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME");
  const apiKey = getRequiredEnv("CLOUDINARY_API_KEY");
  const apiSecret = getRequiredEnv("CLOUDINARY_API_SECRET");
  const folder = getOptionalEnv("CLOUDINARY_UPLOAD_FOLDER", "album-17-meses");
  const timestamp = Math.round(Date.now() / 1000);
  const signature = createCloudinarySignature({ folder, timestamp }, apiSecret);

  return NextResponse.json({
    cloudName,
    apiKey,
    folder,
    timestamp,
    signature,
  });
}
