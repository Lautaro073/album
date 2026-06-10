import { describe, expect, it } from "vitest";
import { validateMemoryDraft } from "./validation";

describe("memory draft validation", () => {
  it("requires at least one uploaded image", () => {
    const result = validateMemoryDraft({
      title: "Una tarde",
      description: "",
      memoryDate: "",
      location: "",
      images: [],
    });

    expect(result.success).toBe(false);
    if (result.success === false) {
      expect(result.error).toContain("foto");
    }
  });

  it("accepts one or more images and trims optional text fields", () => {
    const result = validateMemoryDraft({
      title: "  Cafecito  ",
      description: "  hoy guardamos esto  ",
      memoryDate: "2026-06-09",
      location: "  Casa  ",
      images: [
        {
          publicId: "album/test",
          secureUrl: "https://res.cloudinary.com/demo/image/upload/v1/album/test.jpg",
          width: 1200,
          height: 1600,
        },
      ],
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.title).toBe("Cafecito");
      expect(result.data.description).toBe("hoy guardamos esto");
      expect(result.data.location).toBe("Casa");
    }
  });
});
