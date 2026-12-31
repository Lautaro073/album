import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Walkers } from "./page-charms";
import { getPageDesign } from "./page-designs";

describe("page designs", () => {
  it("gives sixteen different designs before starting over", () => {
    const names = Array.from({ length: 16 }, (_, pageIndex) => getPageDesign(pageIndex).name);

    expect(new Set(names).size).toBe(16);
    expect(getPageDesign(16)).toBe(getPageDesign(0));
  });
});

describe("Walkers", () => {
  it("draws the footprints one after another, with the names of who is walking", () => {
    const { container } = render(<Walkers layout="corridor" firstEmptyPlace={null} />);
    const delays = Array.from(container.querySelectorAll<SVGPathElement>(".page-footprint"), (footprint) =>
      Number.parseFloat(footprint.style.animationDelay),
    );

    expect(delays.length).toBeGreaterThan(20);
    expect(delays).toEqual([...delays].sort((left, right) => left - right));
    expect(new Set(delays).size).toBe(delays.length);
    expect(screen.getAllByText("Lautaro").length).toBeGreaterThan(1);
    expect(screen.getAllByText("Luana").length).toBeGreaterThan(1);
  });

  it("stops at the place of the next photo", () => {
    const { container } = render(<Walkers layout="grid" firstEmptyPlace={3} />);
    const heart = container.querySelector(".page-walkers-heart");

    expect(heart).toHaveAttribute("transform", "translate(52 63)");
  });
});
