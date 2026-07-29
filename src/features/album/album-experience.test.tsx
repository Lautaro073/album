import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AlbumExperience } from "./album-experience";
import type { AlbumMemory } from "./types";

vi.mock("next/image", () => ({
  default: (props: { src: string; alt: string; className?: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={props.src} alt={props.alt} className={props.className} />
  ),
}));

function makeMemory(id: number, description = ""): AlbumMemory {
  return {
    id: String(id),
    title: `Recuerdo ${id}`,
    description,
    memoryDate: "2026-06-09",
    location: "Casa",
    sortOrder: id,
    createdAt: "2026-06-09T00:00:00.000Z",
    images: [
      {
        id: `${id}-image`,
        publicId: `album/${id}`,
        secureUrl: `https://res.cloudinary.com/demo/image/upload/v1/${id}.jpg`,
        width: 1000,
        height: 1000,
        altText: `Foto ${id}`,
        sortOrder: 0,
        reactions: {},
      },
    ],
  };
}

describe("AlbumExperience", () => {
  it("opens the cover and turns one spread without repeatedly updating", async () => {
    const memories = Array.from({ length: 9 }, (_, index) => makeMemory(index + 1));
    render(<AlbumExperience memories={memories} coverPolaroid={null} />);

    expect(screen.getByRole("region", { name: /nuestra historia/i })).toBeInTheDocument();
    expect(screen.queryByLabelText("Album abierto")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /abrir album/i }));
    expect(screen.getByLabelText("Album abierto")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /siguiente/i }));

    await waitFor(
      () => {
        expect(screen.getByText(/Hoja 3/i)).toBeInTheDocument();
      },
      { timeout: 900 },
    );
  });

  it("opens a full-screen photo viewer from a polaroid", async () => {
    render(<AlbumExperience memories={[makeMemory(1)]} coverPolaroid={null} />);

    fireEvent.click(screen.getByRole("button", { name: /abrir album/i }));
    fireEvent.click(screen.getByRole("button", { name: /ver foto recuerdo 1/i }));

    expect(screen.getByRole("dialog", { name: "Recuerdo 1" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /cerrar foto/i }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Recuerdo 1" })).not.toBeInTheDocument();
    });
  });

  it("opens emoji reactions on long press without opening the photo", () => {
    vi.useFakeTimers();
    render(<AlbumExperience memories={[makeMemory(1)]} coverPolaroid={null} initiallyOpened />);

    const polaroid = screen.getByRole("button", { name: /ver foto recuerdo 1/i });
    fireEvent.pointerDown(polaroid, { button: 0, clientX: 120, clientY: 280 });
    act(() => vi.advanceTimersByTime(420));

    expect(screen.getByRole("dialog", { name: /reaccionar a recuerdo 1/i })).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Recuerdo 1" })).not.toBeInTheDocument();
    vi.useRealTimers();
  });

  it("shows memory comments on polaroids and in the photo viewer", () => {
    const description = "La primera foto que guardamos de esa tarde.";

    render(<AlbumExperience memories={[makeMemory(1, description)]} coverPolaroid={null} />);

    fireEvent.click(screen.getByRole("button", { name: /abrir album/i }));

    expect(screen.getByText(description)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /ver foto recuerdo 1/i }));

    expect(within(screen.getByRole("dialog", { name: "Recuerdo 1" })).getByText(description)).toBeInTheDocument();
  });

  it("renders a provided cover photo without client-side cover updates", () => {
    const memory = makeMemory(1);

    render(
      <AlbumExperience
        memories={[memory]}
        coverPolaroid={{
          id: "cover",
          image: memory.images[0]!,
          memoryId: memory.id,
          memoryTitle: memory.title,
          memoryDate: memory.memoryDate,
          location: memory.location,
          description: memory.description,
        }}
      />,
    );

    expect(screen.getByRole("img", { name: "Foto 1" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Album abierto")).not.toBeInTheDocument();
  });
});
