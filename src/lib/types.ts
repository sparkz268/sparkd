export type Intent = "crush" | "hangout" | "collab";

export type User = {
  id?: string;
  handle: string;
  verified: boolean;
  verifiedAt: string | null;
  city: string;
  college: string;
  radarPass: boolean;
  extraSlots: number;
};

export type SecretListing = {
  id: string;
  ownerHandle: string;
  targetHandle: string;
  intent: Intent;
  seenWhere: string;
  likeAbout: string;
  createdAt: string;
};

export type VibeNote = {
  id: string;
  targetHandle: string;
  body: string;
  createdAt: string;
};

export type SearchEvent = {
  id: string;
  targetHandle: string;
  createdAt: string;
};

export type MatchRecord = {
  id: string;
  handleA: string;
  handleB: string;
  createdAt: string;
  expiresAt: string;
  passCode: string;
  intentA?: string;
  seenA?: string;
  likeA?: string;
  intentB?: string;
  seenB?: string;
  likeB?: string;
};

export type AdmirerClue = {
  id: string;
  intent: Intent;
  firstLetter: string | null;
  city: string | null;
  college: string | null;
  blurred: string;
};

export type SparkdState = {
  live: boolean;
  email: string | null;
  me: string | null;
  users: Record<string, User>;
  listings: SecretListing[];
  notes: VibeNote[];
  searches: SearchEvent[];
  matches: MatchRecord[];
  clues: AdmirerClue[];
  searchCount: number;
  listedCount: number;
  noteCount: number;
};

export const INTENTS: { id: Intent; label: string; emoji: string }[] = [
  { id: "crush", label: "Lowkey Crush", emoji: "👀" },
  { id: "hangout", label: "Down to Hang Out", emoji: "🍻" },
  { id: "collab", label: "Collab / Buddy", emoji: "🤝" },
];

export const FREE_SLOTS = 3;
export const SITE_HOST = "sparkd.gg";
