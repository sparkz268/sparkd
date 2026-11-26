import type { MatchRecord, SecretListing } from "./types";

export function normalizeHandle(raw: string): string {
  return raw.trim().replace(/^@+/, "").toLowerCase().replace(/[^a-z0-9._]/g, "");
}

export function isValidHandle(handle: string): boolean {
  return /^[a-z0-9._]{2,30}$/.test(handle);
}

export function publicPath(handle: string): string {
  return `/${normalizeHandle(handle)}`;
}

export function findMutual(
  listings: SecretListing[],
  a: string,
  b: string,
): { aToB?: SecretListing; bToA?: SecretListing } {
  const aToB = listings.find((l) => l.ownerHandle === a && l.targetHandle === b);
  const bToA = listings.find((l) => l.ownerHandle === b && l.targetHandle === a);
  return { aToB, bToA };
}

export function detectNewMatch(
  listings: SecretListing[],
  owner: string,
  target: string,
): boolean {
  const { aToB, bToA } = findMutual(listings, owner, target);
  return Boolean(aToB && bToA);
}

export function passForPair(
  handleA: string,
  handleB: string,
  now = Date.now(),
  notes?: {
    aToB?: SecretListing;
    bToA?: SecretListing;
  },
): MatchRecord {
  const [left, right] = [handleA, handleB].sort();
  const id = `${left}__${right}`;
  const leftToRight = left === handleA ? notes?.aToB : notes?.bToA;
  const rightToLeft = left === handleA ? notes?.bToA : notes?.aToB;
  return {
    id,
    handleA: left,
    handleB: right,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + 72 * 60 * 60 * 1000).toISOString(),
    passCode: `SPK-${left.slice(0, 3).toUpperCase()}${right.slice(0, 3).toUpperCase()}-${String(now).slice(-4)}`,
    intentA: leftToRight?.intent,
    seenA: leftToRight?.seenWhere,
    likeA: leftToRight?.likeAbout,
    intentB: rightToLeft?.intent,
    seenB: rightToLeft?.seenWhere,
    likeB: rightToLeft?.likeAbout,
  };
}

export function clueFor(handle: string, city: string, college: string) {
  const letter = handle[0]?.toUpperCase() ?? "?";
  return {
    firstLetter: letter,
    city,
    college,
    blurred: `${letter}${"•".repeat(Math.max(handle.length - 1, 3))}`,
  };
}
