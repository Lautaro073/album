import { describe, expect, it } from "vitest";
import { createCloudinarySignature } from "./cloudinary-signature";

describe("cloudinary signature", () => {
  it("creates a stable sha1 signature from sorted params", () => {
    const signature = createCloudinarySignature(
      {
        timestamp: 1710000000,
        folder: "album-17-meses",
        upload_preset: "private_album",
      },
      "secret",
    );

    expect(signature).toBe("f66a8b502033522d92bc41cada9a2a24e61e2754");
  });
});
