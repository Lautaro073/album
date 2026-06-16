import { z } from "zod";
import { albumOwners } from "@/features/notifications/types";

export const uploadedImageSchema = z.object({
  publicId: z.string().min(1),
  secureUrl: z.string().url(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

export const memoryDraftSchema = z.object({
  title: z.string().trim().min(1, "Ponle un titulo al recuerdo."),
  description: z.string().trim().optional().default(""),
  memoryDate: z.string().trim().optional().default(""),
  location: z.string().trim().optional().default(""),
  actorName: z.enum(albumOwners).optional(),
  images: z.array(uploadedImageSchema).min(1, "Sube al menos una foto para guardar el recuerdo."),
});

export type UploadedImage = z.infer<typeof uploadedImageSchema>;
export type MemoryDraft = z.input<typeof memoryDraftSchema>;
export type ValidMemoryDraft = z.output<typeof memoryDraftSchema>;

export type MemoryDraftValidation =
  | { success: true; data: ValidMemoryDraft }
  | { success: false; error: string };

export function validateMemoryDraft(draft: MemoryDraft): MemoryDraftValidation {
  const result = memoryDraftSchema.safeParse(draft);

  if (!result.success) {
    return {
      success: false,
      error: result.error.issues[0]?.message ?? "No pudimos validar el recuerdo.",
    };
  }

  return { success: true, data: result.data };
}
