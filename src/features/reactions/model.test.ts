import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { getQuickReactions, isReactionEmoji, normalizePhotoReactions, togglePhotoReaction } from "./model";

describe("photo reactions", () => {
  it("toggles one person's emoji without changing the other reaction", () => {
    const reactions = normalizePhotoReactions({ Lautaro: "❤️", Luana: "🦉", unknown: "😂" });

    expect(togglePhotoReaction(reactions, "Lautaro", "😂")).toEqual({ Lautaro: "😂", Luana: "🦉" });
    expect(togglePhotoReaction(reactions, "Lautaro", "❤️")).toEqual({ Luana: "🦉" });
  });

  it("accepts every emoji of the catalog and nothing else", () => {
    const catalog = JSON.parse(readFileSync("public/emojis/es-mx/data.json", "utf8")) as { emoji: string; group?: number }[];
    // Group 2 is the loose skin tones, which the catalog leaves out.
    const emojis = catalog.filter(({ group }) => group !== undefined && group !== 2).map(({ emoji }) => emoji);

    expect(emojis.length).toBeGreaterThan(1800);
    expect(emojis.filter((emoji) => !isReactionEmoji(emoji))).toEqual([]);
    expect(["", "a", "1", "❤️❤️", "😂a", " ❤️", "🇦", "<b>", null].filter(isReactionEmoji)).toEqual([]);
  });

  it("offers the photo's own reaction first, then the last used and the usual ones", () => {
    expect(getQuickReactions("🔥", ["🦉", "❤️"])).toEqual(["🔥", "🦉", "❤️", "😂", "😍", "😢"]);
    expect(getQuickReactions(undefined, [])).toEqual(["❤️", "😂", "😍", "😢", "🔥", "⚡"]);
  });
});
