import { createSignedUploadResponse } from "@/features/uploads/route-helpers";

export const dynamic = "force-dynamic";

export async function POST() {
  return createSignedUploadResponse();
}
