import { describe, expect, it } from "vitest";
import { normalizePhotoReactions, togglePhotoReaction } from "./model";

describe("photo reactions", () => {
  it("toggles one person's emoji without changing the other reaction", () => {
    const reactions = normalizePhotoReactions({ Lautaro: "❤️", Luana: "🔥", unknown: "😂" });

    expect(togglePhotoReaction(reactions, "Lautaro", "😂")).toEqual({ Lautaro: "😂", Luana: "🔥" });
    expect(togglePhotoReaction(reactions, "Lautaro", "❤️")).toEqual({ Luana: "🔥" });
  });
});
