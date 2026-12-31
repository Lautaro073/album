import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import type { PageDesign, PageLayout } from "@/features/album/page-designs";
import { Cat, ChocolateFrog, Dancers, FlyingKeys, Gears, HEART, Owl, Potion } from "@/features/album/page-drawings";
import { albumOwners } from "@/features/notifications/types";

/** What makes each page design come alive. The still drawings are backgrounds in globals.css. */
export function PageCharm({ design, nearby }: { design: PageDesign["name"]; nearby: boolean }) {
  switch (design) {
    case "garden":
      return <span className="page-flowers" />;
    case "hall":
      return <Scattered className="page-candle" pieces={CANDLES} />;
    case "station":
      return (
        <>
          <Scattered className="page-steam" pieces={STEAM} />
          <span className="page-sign">Andén 9¾</span>
        </>
      );
    case "sky":
      return (
        <>
          <Scattered className="page-star" pieces={STARS} />
          <span className="page-comet" />
        </>
      );
    case "owl":
      return <Owl />;
    case "potion":
      return <Potion />;
    case "pitch":
      return <span className="page-snitch" />;
    case "map":
      return null;
    default:
      return (
        <>
          {COMPANY[design]}
          <span className="page-prop">
            <Image src={`/props/${design}.webp`} alt="" width={1200} height={1200} loading={nearby ? "eager" : "lazy"} unoptimized draggable={false} />
          </span>
        </>
      );
  }
}

type Piece = { left: string; top: string; size: string; delay: string };

const CANDLES: Piece[] = [
  { left: "55%", top: "4.4%", size: "5%", delay: "-1.2s" },
  { left: "62%", top: "2.6%", size: "7.4%", delay: "-3.1s" },
  { left: "69%", top: "4.8%", size: "4.6%", delay: "-0.4s" },
  { left: "76%", top: "2.9%", size: "6.6%", delay: "-4.4s" },
  { left: "83%", top: "4.6%", size: "5.4%", delay: "-2.3s" },
  { left: "90%", top: "2.4%", size: "7.8%", delay: "-5.2s" },
  { left: "3%", top: "51%", size: "5%", delay: "-2.8s" },
  { left: "95.4%", top: "47%", size: "6%", delay: "-0.9s" },
];

const STEAM: Piece[] = [
  { left: "-6%", top: "84%", size: "30%", delay: "0s" },
  { left: "12%", top: "90%", size: "24%", delay: "-2.4s" },
  { left: "34%", top: "88%", size: "34%", delay: "-5.1s" },
  { left: "62%", top: "91%", size: "26%", delay: "-3.6s" },
  { left: "80%", top: "85%", size: "32%", delay: "-6.7s" },
];

const STARS: Piece[] = [
  { left: "51%", top: "3%", size: "2.6%", delay: "-0.3s" },
  { left: "63%", top: "7.4%", size: "1.8%", delay: "-1.7s" },
  { left: "95%", top: "8%", size: "2.4%", delay: "-2.6s" },
  { left: "2%", top: "29%", size: "2.2%", delay: "-0.9s" },
  { left: "96%", top: "42%", size: "2%", delay: "-3.3s" },
  { left: "3%", top: "57%", size: "2.6%", delay: "-2.1s" },
  { left: "95%", top: "73%", size: "2.4%", delay: "-1.2s" },
  { left: "10%", top: "95%", size: "2.2%", delay: "-2.9s" },
  { left: "72%", top: "95.6%", size: "2.8%", delay: "-0.6s" },
];

const GOLD_GLINTS: Piece[] = [
  { left: "4%", top: "91.6%", size: "2.8%", delay: "-0.4s" },
  { left: "20%", top: "96%", size: "2.2%", delay: "-1.9s" },
  { left: "27%", top: "94.2%", size: "3%", delay: "-3s" },
  { left: "71%", top: "96.6%", size: "2.4%", delay: "-1.2s" },
  { left: "82%", top: "93.4%", size: "3%", delay: "-2.4s" },
  { left: "95%", top: "91%", size: "2.6%", delay: "-0.8s" },
];

const CONFETTI: Piece[] = [
  { left: "5%", top: "0", size: "2.6%", delay: "-1s" },
  { left: "14%", top: "0", size: "1.8%", delay: "-7.4s" },
  { left: "26%", top: "0", size: "2.2%", delay: "-4.2s" },
  { left: "39%", top: "0", size: "1.7%", delay: "-9.6s" },
  { left: "49%", top: "0", size: "2.7%", delay: "-2.6s" },
  { left: "53%", top: "0", size: "1.9%", delay: "-6.3s" },
  { left: "64%", top: "0", size: "2.3%", delay: "-10.8s" },
  { left: "78%", top: "0", size: "1.8%", delay: "-3.4s" },
  { left: "91%", top: "0", size: "2.6%", delay: "-8.5s" },
  { left: "96%", top: "0", size: "2%", delay: "-5.1s" },
];

const TEA_STEAM: Piece[] = [
  { left: "15.4%", top: "89.4%", size: "5%", delay: "-0.6s" },
  { left: "16%", top: "89.6%", size: "4%", delay: "-3.4s" },
  { left: "15.2%", top: "89.2%", size: "4.6%", delay: "-6.1s" },
];

const LIBRARY_CANDLE: Piece[] = [{ left: "21.8%", top: "95.2%", size: "4.2%", delay: "-0.5s" }];

const LIVELY_BOOKS: Piece[] = [
  { left: "34%", top: "10.6%", size: "2.9%", delay: "-1.2s" },
  { left: "58%", top: "11%", size: "2.5%", delay: "-4.6s" },
];

const DUST: Piece[] = [
  { left: "20%", top: "14%", size: "1.6%", delay: "-0.5s" },
  { left: "47%", top: "11%", size: "2%", delay: "-2.2s" },
  { left: "68%", top: "13.6%", size: "1.6%", delay: "-1.4s" },
  { left: "49%", top: "37%", size: "2%", delay: "-2.9s" },
  { left: "95%", top: "52%", size: "1.8%", delay: "-0.9s" },
  { left: "50%", top: "72.6%", size: "1.7%", delay: "-1.8s" },
];

const LIGHTS: Piece[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((index) => {
  const along = (index + 0.5) / 11;
  const y = 55 + 14 * along + 44 * along * (1 - along);
  return { left: `${(65 * along).toFixed(2)}%`, top: `${(y / 5).toFixed(2)}%`, size: "7%", delay: `${(index * -0.7).toFixed(1)}s` };
});

const SNOW: Piece[] = CONFETTI.concat(
  { left: "9%", top: "0", size: "1.6%", delay: "-11.4s" },
  { left: "33%", top: "0", size: "2.4%", delay: "-0.2s" },
  { left: "58%", top: "0", size: "1.6%", delay: "-8s" },
  { left: "71%", top: "0", size: "2.6%", delay: "-5.8s" },
);

const CANDLE_GLINTS: Piece[] = [
  { left: "53.4%", top: "8.4%", size: "2.4%", delay: "-0.3s" },
  { left: "57.2%", top: "9.6%", size: "2%", delay: "-1.6s" },
  { left: "61.6%", top: "11%", size: "2.6%", delay: "-2.3s" },
  { left: "66.6%", top: "9.4%", size: "2%", delay: "-0.9s" },
  { left: "70.4%", top: "8.2%", size: "2.4%", delay: "-3s" },
  { left: "49%", top: "51%", size: "2.2%", delay: "-2s" },
];

const SPELL_SPARKS: Piece[] = [
  { left: "51.4%", top: "11.4%", size: "4.6%", delay: "-0.4s" },
  { left: "37%", top: "9.8%", size: "2.8%", delay: "-1.3s" },
  { left: "24%", top: "14%", size: "2.8%", delay: "-2.1s" },
  { left: "11%", top: "9.8%", size: "2.6%", delay: "-2.8s" },
  { left: "82.6%", top: "95%", size: "2.4%", delay: "-1.7s" },
];

const BUBBLES: Piece[] = [
  { left: "88%", top: "93%", size: "2.2%", delay: "-0.4s" },
  { left: "92%", top: "93%", size: "3%", delay: "-1.5s" },
  { left: "95%", top: "93%", size: "1.8%", delay: "-2.6s" },
];

// What moves around the 3D piece of each page.
const COMPANY: Partial<Record<PageDesign["name"], ReactNode>> = {
  vault: (
    <>
      <Scattered className="page-star" pieces={GOLD_GLINTS} />
      <FlyingKeys />
    </>
  ),
  tea: (
    <>
      <Scattered className="page-confetti" pieces={CONFETTI} />
      <Scattered className="page-steam" pieces={TEA_STEAM} />
    </>
  ),
  tales: (
    <>
      <Scattered className="page-lively-book" pieces={LIVELY_BOOKS} />
      <Scattered className="page-star" pieces={DUST} />
      <Scattered className="page-candle" pieces={LIBRARY_CANDLE} />
    </>
  ),
  candy: <ChocolateFrog />,
  time: <Gears />,
  snow: (
    <>
      <Scattered className="page-light" pieces={LIGHTS} />
      <Scattered className="page-snowflake" pieces={SNOW} />
    </>
  ),
  waltz: (
    <>
      <Scattered className="page-star" pieces={CANDLE_GLINTS} />
      <Dancers />
    </>
  ),
  hat: (
    <>
      <Scattered className="page-star" pieces={SPELL_SPARKS} />
      <Scattered className="page-bubble" pieces={BUBBLES} />
      <Cat />
    </>
  ),
};

function Scattered({ className, pieces }: { className: string; pieces: Piece[] }) {
  return pieces.map(({ left, top, size, delay }) => (
    <span
      className={className}
      key={`${left}-${top}`}
      style={{ left, top, "--size": size, "--delay": delay } as CSSProperties}
    />
  ));
}

type Spot = { x: number; y: number };

// The page is 72 x 100, and these are the centers of its four places in each layout.
const PLACES: Record<PageLayout, Spot[]> = {
  grid: [{ x: 20, y: 32 }, { x: 52, y: 32 }, { x: 20, y: 72 }, { x: 52, y: 72 }],
  corridor: [{ x: 18, y: 32 }, { x: 54, y: 32 }, { x: 18, y: 72 }, { x: 54, y: 72 }],
  mixed: [{ x: 23, y: 33 }, { x: 55, y: 32 }, { x: 17, y: 74 }, { x: 48, y: 74 }],
  "mixed-reverse": [{ x: 17, y: 32 }, { x: 48, y: 33 }, { x: 23, y: 74 }, { x: 55, y: 74 }],
  tickets: [{ x: 48, y: 22 }, { x: 48, y: 42 }, { x: 48, y: 62 }, { x: 48, y: 82 }],
  duet: [{ x: 20, y: 33 }, { x: 52, y: 36 }, { x: 19, y: 72 }, { x: 53, y: 75 }],
  salon: [{ x: 22, y: 34 }, { x: 53, y: 35 }, { x: 18, y: 73 }, { x: 52, y: 74 }],
  ledger: [{ x: 36, y: 25 }, { x: 19, y: 55 }, { x: 52, y: 54 }, { x: 36, y: 83 }],
  frieze: [{ x: 20, y: 33 }, { x: 52, y: 34 }, { x: 36, y: 62 }, { x: 36, y: 83 }],
};

const FOOTPRINT =
  "M0-1.5C.7-1.5 1-.8.9 0 .8.6.6 1 .6 1.4H-.6C-.6.9-.9.6-.95 0-1-.8-.7-1.5 0-1.5ZM-.55 1.7H.55C.65 2.4.4 2.8 0 2.8S-.65 2.4-.55 1.7Z";
const STRIDE = 4.4;
const STEP_SECONDS = 0.42;
const STEPS_PER_NAME = 6;

/** Two pairs of footprints that appear one by one, with the names of who is walking. */
export function Walkers({ layout, firstEmptyPlace }: { layout: PageLayout; firstEmptyPlace: number | null }) {
  // On the map they go through the corridor; elsewhere, to the place of the next photo.
  const goal = firstEmptyPlace === null ? null : PLACES[layout][firstEmptyPlace]!;
  const from = goal ? { x: 80, y: 99 } : { x: 36, y: 91 };
  const to = goal ?? { x: 36, y: -6 };
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const forward = { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
  const steps = Math.round(length / STRIDE);

  // A straight line with a gentle bend. Rounded, so server and browser draw the same.
  function walk(step: number, side: number) {
    const advance = step / steps;
    const bend = goal ? 5 * Math.sin(Math.PI * advance) : 1.5 * Math.sin(3 * Math.PI * advance);
    const slope = goal ? 5 * Math.PI * Math.cos(Math.PI * advance) : 4.5 * Math.PI * Math.cos(3 * Math.PI * advance);
    const turn = Math.atan2(forward.y, forward.x) + Math.atan2(slope, length);
    const across = bend + side;

    return {
      x: (from.x + forward.x * length * advance - forward.y * across).toFixed(2),
      y: (from.y + forward.y * length * advance + forward.x * across).toFixed(2),
      turn: ((turn * 180) / Math.PI + 90).toFixed(1),
    };
  }

  return (
    <svg className="page-walkers" viewBox="0 0 72 100" aria-hidden>
      {Array.from({ length: steps }, (_, step) =>
        albumOwners.map((owner, person) => {
          const foot = step % 2 === 0 ? -1 : 1;
          const { x, y, turn } = walk(step, (person === 0 ? -2.7 : 2.7) + foot);

          return (
            <path
              className="page-footprint"
              key={`${owner}-${step}`}
              d={FOOTPRINT}
              transform={`translate(${x} ${y}) rotate(${turn}) scale(${foot} 1)`}
              style={{ animationDelay: `${((step + person * 0.5) * STEP_SECONDS).toFixed(2)}s` }}
            />
          );
        }),
      )}
      {Array.from({ length: Math.ceil((steps - 2) / STEPS_PER_NAME) }, (_, index) => {
        const step = 2 + index * STEPS_PER_NAME;
        const { x, y } = walk(Math.min(steps, step + 2.6), 0);

        return (
          <g
            className="page-walker-names"
            key={step}
            transform={`translate(${Math.min(63, Math.max(9, Number(x)))} ${Math.min(93, Math.max(8, Number(y)))})`}
          >
            {albumOwners.map((owner, person) => (
              <g key={owner} style={{ animationDelay: `${((step + person * 0.5) * STEP_SECONDS).toFixed(2)}s` }}>
                <path d="M-6.5-2H6.5L5.3 0 6.5 2H-6.5L-5.3 0Z" transform={`translate(0 ${person * 4.4 - 2.2})`} />
                <text y={person * 4.4 - 2.2} dy="1" textAnchor="middle">
                  {owner}
                </text>
              </g>
            ))}
          </g>
        );
      })}
      {goal ? (
        <path
          className="page-walkers-heart"
          d={HEART}
          transform={`translate(${goal.x} ${goal.y - 9})`}
          style={{ animationDelay: `${(steps * STEP_SECONDS).toFixed(2)}s` }}
        />
      ) : null}
    </svg>
  );
}
