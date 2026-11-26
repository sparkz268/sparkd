import type { AdmirerClue, Intent, MatchRecord, SecretListing, User, VibeNote } from "./types";

export function mapProfile(row: Record<string, unknown>): User {
  return {
    id: String(row.id ?? ""),
    handle: String(row.handle),
    verified: Boolean(row.verified),
    verifiedAt: (row.verified_at as string | null) ?? null,
    city: String(row.city ?? "Bengaluru"),
    college: String(row.college ?? "Campus"),
    radarPass: Boolean(row.radar_pass),
    extraSlots: Number(row.extra_slots ?? 0),
  };
}

export function mapListing(row: Record<string, unknown>): SecretListing {
  return {
    id: String(row.id),
    ownerHandle: String(row.owner_handle),
    targetHandle: String(row.target_handle),
    intent: row.intent as Intent,
    seenWhere: String(row.seen_where ?? ""),
    likeAbout: String(row.like_about ?? ""),
    createdAt: String(row.created_at),
  };
}

export function mapNote(row: Record<string, unknown>): VibeNote {
  return {
    id: String(row.id),
    targetHandle: String(row.target_handle),
    body: String(row.body),
    createdAt: String(row.created_at),
  };
}

export function mapMatch(row: Record<string, unknown>): MatchRecord {
  return {
    id: String(row.id),
    handleA: String(row.handle_a),
    handleB: String(row.handle_b),
    createdAt: String(row.created_at),
    expiresAt: String(row.expires_at),
    passCode: String(row.pass_code),
    intentA: (row.intent_a as string | undefined) ?? undefined,
    seenA: (row.seen_a as string | undefined) ?? undefined,
    likeA: (row.like_a as string | undefined) ?? undefined,
    intentB: (row.intent_b as string | undefined) ?? undefined,
    seenB: (row.seen_b as string | undefined) ?? undefined,
    likeB: (row.like_b as string | undefined) ?? undefined,
  };
}

export function mapClue(row: Record<string, unknown>): AdmirerClue {
  return {
    id: String(row.listing_id),
    intent: row.intent as Intent,
    firstLetter: (row.first_letter as string | null) ?? null,
    city: (row.city as string | null) ?? null,
    college: (row.college as string | null) ?? null,
    blurred: String(row.blurred ?? "••••••"),
  };
}

export function rpcMessage(err: { message?: string } | null): string {
  const m = err?.message ?? "Something broke";
  if (m.includes("handle_taken")) return "That @handle is already claimed.";
  if (m.includes("invalid_handle")) return "Use 2–30 letters, numbers, dots, or underscores.";
  if (m.includes("claim_handle_first")) return "Claim your handle first.";
  if (m.includes("not_authenticated")) return "Sign in to continue.";
  if (m.includes("cannot_list_self")) return "You already know you.";
  if (m.includes("slot_limit")) return "Free list is 3. Unlock Radar Pass for extra slots.";
  return m;
}
