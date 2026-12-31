export type PageLayout =
  | "grid"
  | "mixed"
  | "mixed-reverse"
  | "corridor"
  | "tickets"
  | "duet"
  | "salon"
  | "ledger"
  | "frieze";

export type PageDesign = {
  name:
    | "garden"
    | "hall"
    | "map"
    | "station"
    | "sky"
    | "owl"
    | "potion"
    | "pitch"
    | "vault"
    | "tea"
    | "tales"
    | "candy"
    | "time"
    | "snow"
    | "waltz"
    | "hat";
  /** Handwritten line at the top of the page. */
  note: string;
  layout: PageLayout;
};

// In pairs: on wide screens each two are seen side by side.
const PAGE_DESIGNS: PageDesign[] = [
  { name: "garden", note: "momentos que guardo", layout: "grid" },
  { name: "vault", note: "tenés la llave", layout: "duet" },
  { name: "map", note: "mapa de nuestros pasos", layout: "corridor" },
  { name: "time", note: "volvería a ese día", layout: "salon" },
  { name: "hall", note: "directo del pensadero", layout: "mixed" },
  { name: "tea", note: "¿otro ratito con vos?", layout: "salon" },
  { name: "station", note: "próxima parada: nosotros", layout: "tickets" },
  { name: "candy", note: "me gustás hasta sin magia", layout: "frieze" },
  { name: "sky", note: "escrito en las estrellas", layout: "mixed-reverse" },
  { name: "snow", note: "mi lugar es con vos", layout: "duet" },
  { name: "owl", note: "llegó por lechuza", layout: "grid" },
  { name: "tales", note: "te elijo en cada página", layout: "ledger" },
  { name: "hat", note: "me tenés bajo tu hechizo", layout: "ledger" },
  { name: "waltz", note: "bailá esta conmigo", layout: "frieze" },
  { name: "potion", note: "huele a vos", layout: "mixed" },
  { name: "pitch", note: "mejor que atrapar la snitch", layout: "mixed-reverse" },
];

const WIDE_PLACES: Partial<Record<PageLayout, number[]>> = {
  tickets: [0, 1, 2, 3],
  ledger: [0, 3],
  frieze: [2, 3],
};

/** Every page takes the next design, and they start over after the last one. */
export function getPageDesign(pageIndex: number): PageDesign {
  return PAGE_DESIGNS[pageIndex % PAGE_DESIGNS.length]!;
}

/** Whether the photo goes beside its text, in a frame wider than it is tall. */
export function isWidePlace(layout: PageLayout, place: number) {
  return WIDE_PLACES[layout]?.includes(place) ?? false;
}
