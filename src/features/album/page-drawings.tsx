import type { CSSProperties } from "react";

export const HEART = "M0 3.6C-4.6 .6-4.4-3.2-1.9-3.4-.9-3.5-.2-2.8 0-2.1.2-2.8.9-3.5 1.9-3.4 4.4-3.2 4.6.6 0 3.6Z";

export function Owl() {
  return (
    <svg className="page-owl" viewBox="0 0 64 66">
      <path d="M17 60C7 52 5 31 14 19 20 10 44 10 50 19 59 31 57 52 47 60 40 65 24 65 17 60Z" fill="#fbf7ec" stroke="#b7a37e" />
      <path d="M12 26C5 38 7 53 17 59 14 47 14 36 12 26ZM52 26C59 38 57 53 47 59 50 47 50 36 52 26Z" fill="#e6dac0" stroke="#b7a37e" strokeWidth=".7" />
      <path
        d="M25 43q1.5 1.6 3 0M32 45q1.5 1.6 3 0M38 42q1.5 1.6 3 0M23 50q1.5 1.6 3 0M29.5 52q1.5 1.6 3 0M37 50q1.5 1.6 3 0M27 57q1.5 1.6 3 0M34 57q1.5 1.6 3 0"
        fill="none"
        stroke="#a48f6a"
        strokeLinecap="round"
      />
      <path d="M25 62.5v3M28 63v3M36 63v3M39 62.5v3" stroke="#d99a34" strokeLinecap="round" strokeWidth="2" />
      <g className="page-owl-head">
        <path d="M14 21C15 6 24 3 32 3S49 6 50 21C50 31 42 36 32 36S14 31 14 21Z" fill="#fffdf6" stroke="#b7a37e" />
        <circle cx="23.5" cy="20" r="8.6" fill="#f3ead6" />
        <circle cx="40.5" cy="20" r="8.6" fill="#f3ead6" />
        <circle cx="23.5" cy="20" r="6" fill="#f2b632" />
        <circle cx="40.5" cy="20" r="6" fill="#f2b632" />
        <circle cx="24.3" cy="20" r="3.3" fill="#2a1a12" />
        <circle cx="39.7" cy="20" r="3.3" fill="#2a1a12" />
        <circle cx="25.5" cy="18.7" r="1.1" fill="#fff" />
        <circle cx="40.9" cy="18.7" r="1.1" fill="#fff" />
        <ellipse className="page-owl-lid" cx="23.5" cy="20" rx="6.7" ry="6.7" fill="#efe4cc" />
        <ellipse className="page-owl-lid" cx="40.5" cy="20" rx="6.7" ry="6.7" fill="#efe4cc" />
        <path d="M32 23.5l2.7 2.7L32 31l-2.7-4.8Z" fill="#4d3b2b" />
        <g transform="translate(32 34.5) rotate(-7)">
          <path d="M-10-4.5H10V8.5H-10Z" fill="#fff6dd" stroke="#b08d57" strokeWidth=".8" />
          <path d="M-10-4.5L0 3 10-4.5" fill="none" stroke="#b08d57" strokeWidth=".8" />
          <path d={HEART} transform="translate(0 2.5) scale(.75)" fill="#a3223c" />
        </g>
      </g>
    </svg>
  );
}

export function Potion() {
  return (
    <svg className="page-potion" viewBox="0 0 52 76">
      {[0, 1, 2, 3].map((index) => (
        <path
          className="page-potion-heart"
          key={index}
          d={HEART}
          fill={index % 2 ? "#e9809b" : "#c94f74"}
          style={{ "--delay": `${index * -1.15}s`, "--sway": `${index % 2 ? 7 : -7}px` } as CSSProperties}
        />
      ))}
      <path d="M21 27h10v5H21Z" fill="#a8743f" stroke="#7a5027" strokeWidth=".8" />
      <path d="M20 32h12v3.5h-1.5V44C41 46.5 47 53 47 60.5 47 70 38 75 26 75S5 70 5 60.5C5 53 11 46.5 21.5 44V35.5H20Z" fill="#fff" fillOpacity=".55" stroke="#b56a80" />
      <path d="M7.5 57C13 54 19 60 26 57S39 54 44.5 57C46 67 37 73 26 73S6 67 7.5 57Z" fill="#e9738f" />
      <path d="M7.5 57C13 54 19 60 26 57S39 54 44.5 57C42 60 34 58 26 60S10 60 7.5 57Z" fill="#f7b3c2" />
      <path d="M12 53q3-5 8-6" fill="none" stroke="#fff" strokeLinecap="round" strokeWidth="2" />
      <path d={HEART} transform="translate(26 66) scale(1.15)" fill="#fff" />
    </svg>
  );
}

const WING =
  "M1 0C3-7 11-12 21-11.500 20-9.500 18.500-8.500 16.500-8 18-8 19-7.500 20-6.500 17.500-4 15-3.500 12.500-3.600 13.500-3 14.200-2.400 14.700-1.400 10 1.200 5 1.600 1 1.400Z";

/** The keys with wings: a small flock that crosses the page. */
export function FlyingKeys() {
  return [
    { metal: "#f0bd55", edge: "#7a4a12", size: "11%" },
    { metal: "#dfe8e6", edge: "#55625f", size: "8.5%" },
    { metal: "#ef9a86", edge: "#7d2f2a", size: "9.5%" },
  ].map(({ metal, edge, size }, index) => (
    <span className="page-key" key={metal} style={{ "--size": size, "--delay": `${index * -0.9 - 1}s` } as CSSProperties}>
      {[1, -1].map((side) => (
        <svg className="page-key-wing" key={side} viewBox="-22 -14 44 38" style={{ "--side": side } as CSSProperties}>
          <path d={WING} fill="#f4fbff" stroke="#8fb9b4" strokeWidth=".7" />
        </svg>
      ))}
      <svg viewBox="-22 -14 44 38">
        <g fill="none" stroke={edge} strokeWidth="4">
          <circle r="4.2" />
          <path d="M0 4V21M0 15.500H4.500M0 19.500H4.500" />
        </g>
        <g fill="none" stroke={metal} strokeWidth="2.6">
          <circle r="4.2" />
          <path d="M0 4V20.500M0 15.500H4M0 19.500H4" />
        </g>
        <path d={HEART} transform="scale(.62)" fill="#d8365a" />
      </svg>
    </span>
  ));
}

const TOOTH = 2.55;

// Each gear touches the one before it, in the direction given in degrees.
const GEARS = [
  { teeth: 18, towards: 0 },
  { teeth: 11, towards: -24 },
  { teeth: 15, towards: 22 },
  { teeth: 10, towards: -34 },
  { teeth: 17, towards: 20 },
].reduce<{ teeth: number; x: number; y: number; turn: number; direction: number }[]>((train, { teeth, towards }) => {
  const last = train.at(-1);
  if (!last) return [{ teeth, x: 44, y: 79, turn: 0, direction: 1 }];

  const angle = (towards * Math.PI) / 180;
  const distance = ((last.teeth + teeth) * TOOTH) / 2;
  // Its tooth goes where the last one has a gap.
  const turn = towards + 180 + 180 / teeth + ((towards - last.turn) * last.teeth) / teeth;
  return [...train, { teeth, x: last.x + distance * Math.cos(angle), y: last.y + distance * Math.sin(angle), turn: turn % 360, direction: -last.direction }];
}, []);

function gearOutline(teeth: number) {
  const points = Array.from({ length: teeth * 4 }, (_, index) => {
    const angle = ((Math.floor(index / 4) + [-0.3, -0.16, 0.16, 0.3][index % 4]!) * 2 * Math.PI) / teeth;
    const radius = (teeth * TOOTH) / 2 + (index % 4 === 1 || index % 4 === 2 ? 1.9 : -2.1);
    return `${(radius * Math.cos(angle)).toFixed(2)} ${(radius * Math.sin(angle)).toFixed(2)}`;
  });
  return `M${points.join("L")}Z`;
}

/** A train of gears that really mesh: the fewer teeth, the faster it turns. */
export function Gears() {
  return GEARS.map(({ teeth, x, y, turn, direction }, index) => {
    const radius = (teeth * TOOTH) / 2;
    const half = Math.ceil(radius + 3);

    return (
      <svg
        className="page-gear"
        key={index}
        viewBox={`${-half} ${-half} ${half * 2} ${half * 2}`}
        style={
          {
            left: `${(((x - half) / 360) * 100).toFixed(2)}%`,
            top: `${(((y - half) / 500) * 100).toFixed(2)}%`,
            width: `${((half / 180) * 100).toFixed(2)}%`,
            "--turn": `${turn.toFixed(2)}deg`,
            "--full": `${(turn + 360 * direction).toFixed(2)}deg`,
            animationDuration: `${teeth * 1.2}s`,
          } as CSSProperties
        }
      >
        <path d={gearOutline(teeth)} fill={index % 2 ? "#a9693a" : "#d29a55"} stroke="#4a2c18" strokeWidth=".8" />
        <circle r={radius * 0.68} fill="#2a1f1d" stroke="#4a2c18" strokeWidth=".8" />
        {[0, 60, 120].map((angle) => (
          <path d={`M${-radius * 0.7} 0H${radius * 0.7}`} key={angle} stroke={index % 2 ? "#a9693a" : "#d29a55"} strokeWidth={radius * 0.17} transform={`rotate(${angle})`} />
        ))}
        <circle r={radius * 0.28} fill="#f0c67d" stroke="#4a2c18" strokeWidth=".8" />
        <circle r={radius * 0.1} fill="#4a2c18" />
      </svg>
    );
  });
}

export function ChocolateFrog() {
  return (
    <span className="page-frog">
      <svg viewBox="0 0 34 25">
        <path d="M5 21C2.500 13 8 7.500 16 7.500 17.500 3 24 1.800 26 5.800 30.500 6.600 32.500 10.500 29.500 13.500 26.500 16.500 23 16.500 21.500 21Z" fill="#7d4527" stroke="#46220f" strokeWidth=".9" />
        <path d="M2.500 22.500C1 15.500 7.500 12.500 12 15 16 17.500 14.500 22.500 10 22.500ZM21 15.500L23.500 21.500H28" fill="#8f5230" stroke="#46220f" strokeLinejoin="round" strokeWidth=".9" />
        <path d="M2 23H14M21.500 22.500H29" stroke="#46220f" strokeLinecap="round" strokeWidth="1.8" />
        <path d="M9 11.500C11 9.500 13.500 9 16 9" fill="none" stroke="#c98a5b" strokeLinecap="round" strokeWidth="1.5" />
        <path d="M25 13q3 .4 5-2" fill="none" stroke="#46220f" strokeLinecap="round" strokeWidth=".9" />
        <circle cx="22.800" cy="6.500" r="2.900" fill="#fff6de" stroke="#46220f" strokeWidth=".8" />
        <circle cx="23.600" cy="6.500" r="1.400" fill="#2a1208" />
      </svg>
    </span>
  );
}

export function Dancers() {
  return (
    <span className="page-dancers">
      <svg viewBox="0 0 46 58">
        <path d="M11 34L10 54.500H15L16.500 40 18.500 54.500H23.500L22 32Z" fill="#17111f" />
        <path d="M9 21C10 17 13 15.500 16.500 15.500S22 17 23 20L23.500 36 17 34 8.500 45C7.500 36 8 27 9 21Z" fill="#241b30" stroke="#0e0915" strokeWidth=".5" />
        <path d="M15.500 15.800L18 22 20 16.200Z" fill="#fff8ec" />
        <path d="M16.600 17.500L18 18.600 19.500 17.300V19.800L18 18.600 16.600 19.900Z" fill="#c0284c" />
        <path d="M27 24C24 34 18 44 15.500 55 24 58.500 37 58.500 44 55 41 44 35 34 32.500 24Z" fill="#f4a9bd" stroke="#b3506f" strokeWidth=".6" />
        <path d="M26 34C24 42 22 49 21.500 56.500M30 34C30 42 30 50 30 57.500M33.500 34C36 42 38 49 39 56" fill="none" stroke="#d9778f" strokeWidth=".8" />
        <path d="M26 16.500C28 15.500 32 15.500 33.500 17L32.500 25H27Z" fill="#e9809b" stroke="#b3506f" strokeWidth=".5" />
        <path d="M27 24.500H32.700" stroke="#ffe3a0" strokeWidth="1.400" />
        <path d="M12 20C16 25.500 22 26 28 23.500" fill="none" stroke="#241b30" strokeLinecap="round" strokeWidth="3.400" />
        <path d="M31.500 18.500C27 20.500 23 19 19.500 17.500" fill="none" stroke="#eebf9c" strokeLinecap="round" strokeWidth="2.200" />
        <path d="M22 19C28 13.500 34 12 41 11.500" fill="none" stroke="#241b30" strokeLinecap="round" strokeWidth="3" />
        <path d="M33 18.500C36 17 39 14.500 41.500 11.500" fill="none" stroke="#eebf9c" strokeLinecap="round" strokeWidth="2.200" />
        <circle cx="42" cy="11" r="1.700" fill="#eebf9c" />
        <circle cx="17.500" cy="10" r="4.400" fill="#eebf9c" />
        <path d="M13 11C11.500 5 15 3 18.500 3.800 21.500 4 22.500 6.500 21.800 8.600 19 8.800 17 8 16 7 15.500 9 14.500 10.500 13 11Z" fill="#3b2418" />
        <circle cx="28.500" cy="11.500" r="4.100" fill="#eebf9c" />
        <path d="M25 9.800C25.500 6 31 5 33 8.600 34.500 11 33.500 14 32 15.500 32 12.500 31 10 28.800 8.800 27.500 9.600 26 9.900 25 9.800Z" fill="#6b3b22" />
        <circle cx="33.600" cy="7.400" r="2.600" fill="#6b3b22" />
        <circle cx="31.800" cy="8" r="1" fill="#ffe3a0" />
      </svg>
    </span>
  );
}

export function Cat() {
  return (
    <span className="page-cat">
      <svg className="page-cat-tail" viewBox="0 0 56 50">
        <path d="M37 45C49 47 55 38 49 27 47.500 24 44.500 23.500 43.500 26 42.800 28 45 29 45.500 32 46.200 36 42 39.500 36 38Z" fill="#d9813a" stroke="#8a451a" strokeWidth=".8" />
      </svg>
      <svg viewBox="0 0 56 50">
        <path d="M14 48C10 37 13 27 20 23H31C38 27 42 37 38.500 48Z" fill="#e8924a" stroke="#8a451a" strokeWidth=".8" />
        <path d="M21 26C19 32 19.500 38 22 42 25 44.500 28.500 44 30.500 41.500 32.500 37 32.500 31 30.500 26Z" fill="#fbe3c4" />
        <path d="M14 48C13.500 43 17 41 20 42.500 22.500 44 22.500 47 21.500 48.500ZM38.500 48C39 43 35.500 41 32.500 42.500 30 44 30 47 31 48.500Z" fill="#f2a963" stroke="#8a451a" strokeWidth=".7" />
        <path d="M12.500 10.500L11 .8 19 4.500C23.500 3 28.500 3 33 4.500L41 .8 39.500 10.500C43 16 41 22 36.500 25 30 28.500 22 28.500 15.500 25 11 22 9 16 12.500 10.500Z" fill="#e8924a" stroke="#8a451a" strokeWidth=".8" />
        <path d="M13.500 8L13 3.500 17 5.500ZM38.500 8L39 3.500 35 5.500Z" fill="#f7b7a6" />
        <path d="M22 5V9M26 4.500V10M30 5V9M10.500 15.500L15 16.500M41.500 15.500L37 16.500M11 20L15 19.500M41 20L37 19.500" stroke="#b8622a" strokeLinecap="round" strokeWidth="1.300" />
        <path d="M26 17.500C22 17.500 19.500 20 20.500 23 22 26 30 26 31.500 23 32.500 20 30 17.500 26 17.500Z" fill="#fbe3c4" />
        <g fill="#ffe27a" stroke="#8a451a" strokeWidth=".6">
          <circle cx="19.500" cy="14.500" r="3.300" />
          <circle cx="32.500" cy="14.500" r="3.300" />
        </g>
        <ellipse cx="19.800" cy="14.500" rx="1.200" ry="2.500" fill="#241208" />
        <ellipse cx="32.200" cy="14.500" rx="1.200" ry="2.500" fill="#241208" />
        <path d="M24.500 18.500H27.500L26 20.300Z" fill="#c9506a" />
        <path d="M26 20.300V21.500M26 21.500q-1.600 1.800-3.200.4M26 21.500q1.600 1.800 3.200.4" fill="none" stroke="#8a451a" strokeLinecap="round" strokeWidth=".8" />
        <path d="M16 26C22 30 30 30 36 26" fill="none" stroke="#6b3fa0" strokeLinecap="round" strokeWidth="2.200" />
        <circle cx="26" cy="30" r="2.200" fill="#ffd978" stroke="#a86c20" strokeWidth=".6" />
      </svg>
      <svg className="page-cat-lid" viewBox="0 0 56 50" fill="#e8924a">
        <circle cx="19.500" cy="14.500" r="3.700" />
        <circle cx="32.500" cy="14.500" r="3.700" />
      </svg>
    </span>
  );
}
