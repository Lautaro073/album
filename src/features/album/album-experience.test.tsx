import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AlbumExperience } from "./album-experience";
import { fetchAlbumModel } from "./album-model";
import type { AlbumMemory } from "./types";

vi.mock("./album-model", () => ({ fetchAlbumModel: vi.fn() }));
vi.mock("./album-scene", () => ({
  createAlbumScene: async () => ({ show: vi.fn(), dispose: vi.fn(), refresh: vi.fn() }),
}));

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
  it("waits for the 3D book without showing a flat cover or accepting early clicks", async () => {
    vi.stubGlobal("WebGL2RenderingContext", class {});
    vi.stubGlobal("ResizeObserver", class {
      observe() {}
      disconnect() {}
    });
    vi.mocked(fetchAlbumModel).mockResolvedValueOnce(new ArrayBuffer(0));

    try {
      const { container } = render(<AlbumExperience memories={[]} coverPolaroid={null} />);
      const button = screen.getByRole("button", { name: /abrir album/i });
      expect(button).toBeDisabled();
      expect(container.querySelector(".light-book")).toBeNull();
      fireEvent.click(button);
      expect(screen.queryByLabelText("Album abierto")).not.toBeInTheDocument();

      await waitFor(() => expect(button).toBeEnabled());
      expect(screen.getByRole("main")).toHaveAttribute("data-scene", "ready");
      expect(container.querySelector(".light-book")).toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });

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
    expect(screen.getAllByRole("figure")).toHaveLength(1);

    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Recuerdo 1" })).not.toBeInTheDocument();
    });
  });

  it("reacts from the open photo and remembers the emoji", async () => {
    window.localStorage.setItem("album:push-owner", "Luana");
    window.localStorage.setItem("album:recent-reactions", "🦉 texto");
    const fetchMock = vi.fn<typeof fetch>(async () => Response.json({ reactions: { Luana: "🦉" } }));
    vi.stubGlobal("fetch", fetchMock);
    render(<AlbumExperience memories={[makeMemory(1)]} coverPolaroid={null} initiallyOpened />);

    fireEvent.click(screen.getByRole("button", { name: /ver foto recuerdo 1/i }));
    fireEvent.click(screen.getByRole("button", { name: "Reaccionar" }));
    const picker = screen.getByRole("dialog", { name: /reaccionar a recuerdo 1/i });
    fireEvent.click(within(picker).getAllByRole("button", { name: /reaccionar con/i })[0]!);

    await waitFor(() => expect(picker).not.toBeInTheDocument());
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toMatchObject({ ownerName: "Luana", emoji: "🦉" });
    expect(screen.getByRole("dialog", { name: "Recuerdo 1" })).toHaveTextContent("🦉 Luana");
    expect(window.localStorage.getItem("album:recent-reactions")).toBe("🦉");
    vi.unstubAllGlobals();
    window.localStorage.clear();
  });

  it("puts the photo back as it was when the reaction cannot be saved", async () => {
    window.localStorage.setItem("album:push-owner", "Luana");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    render(<AlbumExperience memories={[makeMemory(1)]} coverPolaroid={null} initiallyOpened />);

    fireEvent.click(screen.getByRole("button", { name: /ver foto recuerdo 1/i }));
    fireEvent.click(screen.getByRole("button", { name: "Reaccionar" }));
    fireEvent.click(screen.getByRole("button", { name: "Reaccionar con 🔥" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("No pudimos guardar la reacción");
    expect(screen.getByRole("dialog", { name: "Recuerdo 1" })).not.toHaveTextContent("🔥");
    vi.unstubAllGlobals();
    window.localStorage.clear();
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

  it("keeps the reactions open when the finger lifts and closes them with a new press", async () => {
    vi.useFakeTimers();
    render(<AlbumExperience memories={[makeMemory(1)]} coverPolaroid={null} initiallyOpened />);

    fireEvent.pointerDown(screen.getByRole("button", { name: /ver foto recuerdo 1/i }), { button: 0 });
    act(() => vi.advanceTimersByTime(420));
    vi.useRealTimers();

    const backdrop = screen.getByRole("button", { name: /cerrar reacciones/i });
    fireEvent.click(backdrop, { detail: 1 });
    expect(screen.getByRole("dialog", { name: /reaccionar a recuerdo 1/i })).toBeInTheDocument();

    fireEvent.pointerDown(backdrop);
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: /reaccionar a recuerdo 1/i })).not.toBeInTheDocument();
    });
  });

  it("goes from photo to photo with the arrow keys and closes with escape", async () => {
    render(<AlbumExperience memories={[makeMemory(1), makeMemory(2)]} coverPolaroid={null} initiallyOpened />);
    fireEvent.click(screen.getByRole("button", { name: /ver foto recuerdo 1/i }));

    fireEvent.keyDown(screen.getByRole("dialog", { name: "Recuerdo 1" }), { key: "ArrowRight" });
    const next = screen.getByRole("dialog", { name: "Recuerdo 2" });
    fireEvent.keyDown(next, { key: "ArrowRight" });
    expect(next).toHaveAccessibleName("Recuerdo 2");

    fireEvent.keyDown(next, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("closes the album and shows the cover again", () => {
    render(<AlbumExperience memories={[makeMemory(1)]} coverPolaroid={null} initiallyOpened />);

    fireEvent.click(screen.getByRole("button", { name: /cerrar album/i }));

    expect(screen.queryByLabelText("Album abierto")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /abrir album/i })).toBeInTheDocument();
  });

  it("shows memory comments on polaroids and in the photo viewer", () => {
    const description = "La primera foto que guardamos de esa tarde.";

    render(<AlbumExperience memories={[makeMemory(1, description)]} coverPolaroid={null} />);

    fireEvent.click(screen.getByRole("button", { name: /abrir album/i }));

    expect(screen.getByText(description)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /ver foto recuerdo 1/i }));

    expect(within(screen.getByRole("dialog", { name: "Recuerdo 1" })).getByText(description)).toBeInTheDocument();
  });

  it("uses the lightweight book with the provided photo when WebGL is unavailable", () => {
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

    expect(screen.getByRole("img", { name: "Foto 1" }).closest(".light-book")).toBeInTheDocument();
    expect(screen.getByText(/arrastrá para girarlo/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Atrapar la snitch" }));
    expect(screen.getByText("¡Atrapaste la snitch!")).toBeInTheDocument();
    expect(screen.queryByLabelText("Album abierto")).not.toBeInTheDocument();
  });
});
