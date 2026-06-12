const RELATIONSHIP_START_YEAR = 2025;
const RELATIONSHIP_START_MONTH_INDEX = 0;
const ANNIVERSARY_DAY = 13;
const ARGENTINA_TIME_ZONE = "America/Argentina/Buenos_Aires";

function getArgentinaDateParts(now: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: ARGENTINA_TIME_ZONE,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(now);

  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));

  return {
    year: Number(values.year),
    monthIndex: Number(values.month) - 1,
    day: Number(values.day),
  };
}

export function getRelationshipMonths(now = new Date()) {
  const argentinaDate = getArgentinaDateParts(now);
  let months =
    (argentinaDate.year - RELATIONSHIP_START_YEAR) * 12 +
    (argentinaDate.monthIndex - RELATIONSHIP_START_MONTH_INDEX);

  if (argentinaDate.day < ANNIVERSARY_DAY) {
    months -= 1;
  }

  return Math.max(0, months);
}
