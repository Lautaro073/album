import { randomInt } from "node:crypto";

export function getRandomCoverIndex(count: number): number {
  if (count <= 0) {
    return 0;
  }

  return randomInt(count);
}

export function parseCoverIndex(value: string | string[] | undefined, count: number): number | null {
  const rawValue = Array.isArray(value) ? value[0] : value;
  const index = Number(rawValue);

  if (!Number.isInteger(index) || index < 0 || index >= count) {
    return null;
  }

  return index;
}
