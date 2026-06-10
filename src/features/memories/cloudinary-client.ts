import type { UploadedImage } from "@/features/memories/validation";

type SignedUpload = {
  cloudName: string;
  apiKey: string;
  folder: string;
  timestamp: number;
  signature: string;
};

type CloudinaryUploadResult = {
  public_id: string;
  secure_url: string;
  width: number;
  height: number;
};

export async function uploadImagesToCloudinary(files: File[]): Promise<UploadedImage[]> {
  const signatureResponse = await fetch("/api/cloudinary/signature", {
    method: "POST",
  });

  if (!signatureResponse.ok) {
    throw new Error("No pudimos preparar la subida de fotos.");
  }

  const signedUpload = (await signatureResponse.json()) as SignedUpload;

  const uploads = files.map(async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("api_key", signedUpload.apiKey);
    formData.append("timestamp", String(signedUpload.timestamp));
    formData.append("signature", signedUpload.signature);
    formData.append("folder", signedUpload.folder);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${signedUpload.cloudName}/image/upload`,
      {
        method: "POST",
        body: formData,
      },
    );

    if (!response.ok) {
      throw new Error(`No pudimos subir ${file.name}.`);
    }

    const result = (await response.json()) as CloudinaryUploadResult;

    return {
      publicId: result.public_id,
      secureUrl: result.secure_url,
      width: result.width,
      height: result.height,
    };
  });

  return Promise.all(uploads);
}
