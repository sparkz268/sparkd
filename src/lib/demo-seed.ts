import type { SparkdState } from "./types";

export const DEMO_HANDLES = ["riya", "arjun", "meera"] as const;

export function emptyLiveState(): SparkdState {
  return {
    live: true,
    email: null,
    me: null,
    users: {},
    listings: [],
    notes: [],
    searches: [],
    matches: [],
    clues: [],
    searchCount: 0,
    listedCount: 0,
    noteCount: 0,
  };
}

export function seedState(): SparkdState {
  const now = Date.now();
  return {
    live: false,
    email: null,
    me: null,
    users: {
      riya: {
        handle: "riya",
        verified: true,
        verifiedAt: new Date(now - 86400000).toISOString(),
        city: "Bengaluru",
        college: "Christ University",
        radarPass: false,
        extraSlots: 0,
      },
      arjun: {
        handle: "arjun",
        verified: true,
        verifiedAt: new Date(now - 43200000).toISOString(),
        city: "Bengaluru",
        college: "RVCE",
        radarPass: true,
        extraSlots: 2,
      },
      meera: {
        handle: "meera",
        verified: true,
        verifiedAt: new Date(now - 7200000).toISOString(),
        city: "Bengaluru",
        college: "St. Joseph's",
        radarPass: false,
        extraSlots: 0,
      },
    },
    listings: [
      {
        id: "seed-arjun-riya",
        ownerHandle: "arjun",
        targetHandle: "riya",
        intent: "crush",
        seenWhere: "Christ fest afterparty, near the neon stall",
        likeAbout: "You laughed at the worst joke of the night and still looked kind",
        createdAt: new Date(now - 3600000).toISOString(),
      },
      {
        id: "seed-meera-riya",
        ownerHandle: "meera",
        targetHandle: "riya",
        intent: "hangout",
        seenWhere: "Third Wave, Church Street",
        likeAbout: "Your playlist recs actually slap",
        createdAt: new Date(now - 1800000).toISOString(),
      },
    ],
    notes: [
      {
        id: "note-1",
        targetHandle: "riya",
        body: "Your stories make hostel nights feel less long.",
        createdAt: new Date(now - 5400000).toISOString(),
      },
    ],
    searches: [
      { id: "s1", targetHandle: "riya", createdAt: new Date(now - 900000).toISOString() },
      { id: "s2", targetHandle: "riya", createdAt: new Date(now - 600000).toISOString() },
      { id: "s3", targetHandle: "arjun", createdAt: new Date(now - 300000).toISOString() },
    ],
    matches: [],
    clues: [],
    searchCount: 0,
    listedCount: 0,
    noteCount: 0,
  };
}
