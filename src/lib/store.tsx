"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { mapClue, mapListing, mapMatch, mapNote, mapProfile, rpcMessage } from "./db-map";
import { emptyLiveState, seedState } from "./demo-seed";
import {
  detectNewMatch,
  findMutual,
  isValidHandle,
  normalizeHandle,
  passForPair,
} from "./matching";
import { createBrowserSupabase } from "./supabase/client";
import { useLiveBackend } from "./supabase/env";
import {
  FREE_SLOTS,
  type AdmirerClue,
  type Intent,
  type SparkdState,
  type User,
} from "./types";

const KEY = "sparkd.v1";

type ListResult = { error?: string; matchId?: string };

type Store = SparkdState & {
  ready: boolean;
  claim: (handle: string) => Promise<string | null>;
  switchUser: (handle: string) => void;
  verifyMe: () => Promise<void>;
  listSomeone: (input: {
    targetHandle: string;
    intent: Intent;
    seenWhere: string;
    likeAbout: string;
  }) => Promise<ListResult>;
  dropNote: (targetHandle: string, body: string) => Promise<void>;
  recordSearch: (targetHandle: string) => Promise<void>;
  unlockRadar: () => Promise<void>;
  resetDemo: () => void;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
};

const Ctx = createContext<Store | null>(null);

function loadDemo(): SparkdState {
  if (typeof window === "undefined") return seedState();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return seedState();
    return { ...seedState(), ...JSON.parse(raw), live: false };
  } catch {
    return seedState();
  }
}

function persistDemo(state: SparkdState) {
  if (state.live) return;
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function SparkdProvider({ children }: { children: React.ReactNode }) {
  const live = useLiveBackend();
  const [state, setState] = useState<SparkdState>(() =>
    live ? emptyLiveState() : seedState(),
  );
  const [ready, setReady] = useState(false);

  const refreshLive = useCallback(async () => {
    const supabase = createBrowserSupabase();
    if (!supabase) {
      setState(emptyLiveState());
      setReady(true);
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setState({ ...emptyLiveState(), email: null, me: null });
      setReady(true);
      return;
    }

    const { data: profileRow } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    const profile = profileRow ? mapProfile(profileRow) : null;
    const handle = profile?.handle ?? null;

    const [{ data: listingRows }, { data: matchRows }, { data: stats }, { data: clueRows }] =
      await Promise.all([
        handle
          ? supabase.from("secret_listings").select("*").eq("owner_id", user.id)
          : Promise.resolve({ data: [] as Record<string, unknown>[] }),
        handle
          ? supabase
              .from("matches")
              .select("*")
              .or(`handle_a.eq.${handle},handle_b.eq.${handle}`)
          : Promise.resolve({ data: [] as Record<string, unknown>[] }),
        handle
          ? supabase.rpc("my_stats")
          : Promise.resolve({ data: { search_count: 0, listed_count: 0, note_count: 0 } }),
        handle
          ? supabase.rpc("my_admirer_clues")
          : Promise.resolve({ data: [] as Record<string, unknown>[] }),
      ]);

    const users: Record<string, User> = {};
    if (profile) users[profile.handle] = profile;

    const statsObj = (stats ?? {}) as Record<string, number>;
    setState({
      live: true,
      email: user.email ?? null,
      me: handle,
      users,
      listings: ((listingRows ?? []) as Record<string, unknown>[]).map(mapListing),
      notes: [],
      searches: [],
      matches: ((matchRows ?? []) as Record<string, unknown>[]).map(mapMatch),
      clues: ((clueRows ?? []) as Record<string, unknown>[]).map(mapClue),
      searchCount: Number(statsObj.search_count ?? 0),
      listedCount: Number(statsObj.listed_count ?? 0),
      noteCount: Number(statsObj.note_count ?? 0),
    });
    setReady(true);
  }, []);

  useEffect(() => {
    if (!live) {
      setState(loadDemo());
      setReady(true);
      return;
    }
    void refreshLive();
    const supabase = createBrowserSupabase();
    if (!supabase) return;
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      void refreshLive();
    });
    return () => sub.subscription.unsubscribe();
  }, [live, refreshLive]);

  useEffect(() => {
    if (!ready || live) return;
    persistDemo(state);
  }, [ready, live, state]);

  const updateDemo = useCallback((fn: (prev: SparkdState) => SparkdState) => {
    setState(fn);
  }, []);

  const claim = useCallback(
    async (raw: string) => {
      const handle = normalizeHandle(raw);
      if (!isValidHandle(handle)) return "Use 2–30 letters, numbers, dots, or underscores.";

      if (live) {
        const supabase = createBrowserSupabase();
        if (!supabase) return "Supabase is not configured.";

        // Instagram-only UX: anonymous session under the hood (no email/password).
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) {
          const { error: anonErr } = await supabase.auth.signInAnonymously();
          if (anonErr) {
            return anonErr.message.includes("Anonymous")
              ? "Enable Anonymous sign-ins in Supabase → Authentication → Providers."
              : anonErr.message;
          }
        }

        const { data, error } = await supabase.rpc("claim_handle", { p_handle: handle });
        if (error) return rpcMessage(error);
        const profile = mapProfile(data as Record<string, unknown>);
        setState((prev) => ({
          ...prev,
          me: profile.handle,
          users: { ...prev.users, [profile.handle]: profile },
        }));
        await refreshLive();
        return null;
      }

      updateDemo((prev) => {
        const existing = prev.users[handle];
        const user: User =
          existing ?? {
            handle,
            verified: false,
            verifiedAt: null,
            city: "Bengaluru",
            college: "Campus",
            radarPass: false,
            extraSlots: 0,
          };
        return {
          ...prev,
          me: handle,
          users: { ...prev.users, [handle]: user },
        };
      });
      return null;
    },
    [live, refreshLive, updateDemo],
  );

  const switchUser = useCallback(
    (handle: string) => {
      if (live) return;
      updateDemo((prev) => ({ ...prev, me: normalizeHandle(handle) }));
    },
    [live, updateDemo],
  );

  const verifyMe = useCallback(async () => {
    if (live) {
      const supabase = createBrowserSupabase();
      if (!supabase) return;
      const { error } = await supabase.rpc("verify_me");
      if (error) throw new Error(rpcMessage(error));
      await refreshLive();
      return;
    }
    updateDemo((prev) => {
      if (!prev.me) return prev;
      const me = prev.users[prev.me];
      if (!me) return prev;
      return {
        ...prev,
        users: {
          ...prev.users,
          [prev.me]: {
            ...me,
            verified: true,
            verifiedAt: new Date().toISOString(),
          },
        },
      };
    });
  }, [live, refreshLive, updateDemo]);

  const listSomeone = useCallback(
    async ({
      targetHandle,
      intent,
      seenWhere,
      likeAbout,
    }: {
      targetHandle: string;
      intent: Intent;
      seenWhere: string;
      likeAbout: string;
    }): Promise<ListResult> => {
      const target = normalizeHandle(targetHandle);
      if (!isValidHandle(target)) return { error: "That handle looks off." };

      if (live) {
        const supabase = createBrowserSupabase();
        if (!supabase) return { error: "Supabase is not configured." };
        const { data, error } = await supabase.rpc("upsert_secret_listing", {
          p_target: target,
          p_intent: intent,
          p_seen: seenWhere,
          p_like: likeAbout,
        });
        if (error) return { error: rpcMessage(error) };
        const payload = data as { ok?: boolean; match_id?: string | null };
        await refreshLive();
        return { matchId: payload?.match_id ?? undefined };
      }

      let result: ListResult = {};
      updateDemo((prev) => {
        const owner = prev.me;
        if (!owner) {
          result = { error: "Claim your handle first." };
          return prev;
        }
        if (target === owner) {
          result = { error: "You already know you." };
          return prev;
        }
        const me = prev.users[owner];
        const cap = FREE_SLOTS + (me?.extraSlots ?? 0);
        const mine = prev.listings.filter((l) => l.ownerHandle === owner);
        const existing = mine.find((l) => l.targetHandle === target);
        if (!existing && mine.length >= cap) {
          result = { error: `Free list is ${FREE_SLOTS}. Unlock Radar Pass for extra slots.` };
          return prev;
        }
        const listing = {
          id: existing?.id ?? `${owner}__${target}`,
          ownerHandle: owner,
          targetHandle: target,
          intent,
          seenWhere,
          likeAbout,
          createdAt: existing?.createdAt ?? new Date().toISOString(),
        };
        const listings = existing
          ? prev.listings.map((l) => (l.id === existing.id ? listing : l))
          : [...prev.listings, listing];
        let matches = prev.matches;
        if (detectNewMatch(listings, owner, target)) {
          const notes = findMutual(listings, owner, target);
          const rec = passForPair(owner, target, Date.now(), notes);
          if (!matches.some((m) => m.id === rec.id)) {
            matches = [...matches, rec];
            result = { matchId: rec.id };
          }
        }
        return { ...prev, listings, matches };
      });
      return result;
    },
    [live, refreshLive, updateDemo],
  );

  const dropNote = useCallback(
    async (targetHandle: string, body: string) => {
      const trimmed = body.trim();
      if (!trimmed) return;
      const target = normalizeHandle(targetHandle);

      if (live) {
        const supabase = createBrowserSupabase();
        if (!supabase) return;
        await supabase.from("vibe_notes").insert({
          target_handle: target,
          body: trimmed.slice(0, 180),
        });
        return;
      }

      updateDemo((prev) => ({
        ...prev,
        notes: [
          ...prev.notes,
          {
            id: crypto.randomUUID(),
            targetHandle: target,
            body: trimmed.slice(0, 180),
            createdAt: new Date().toISOString(),
          },
        ],
      }));
    },
    [live, updateDemo],
  );

  const recordSearch = useCallback(
    async (targetHandle: string) => {
      const target = normalizeHandle(targetHandle);
      if (live) {
        const supabase = createBrowserSupabase();
        if (!supabase) return;
        await supabase.from("search_events").insert({ target_handle: target });
        return;
      }
      updateDemo((prev) => ({
        ...prev,
        searches: [
          ...prev.searches,
          {
            id: crypto.randomUUID(),
            targetHandle: target,
            createdAt: new Date().toISOString(),
          },
        ],
      }));
    },
    [live, updateDemo],
  );

  const unlockRadar = useCallback(async () => {
    if (live) {
      const supabase = createBrowserSupabase();
      if (!supabase) return;
      const { error } = await supabase.rpc("unlock_radar");
      if (error) throw new Error(rpcMessage(error));
      await refreshLive();
      return;
    }
    updateDemo((prev) => {
      if (!prev.me) return prev;
      const me = prev.users[prev.me];
      if (!me) return prev;
      return {
        ...prev,
        users: {
          ...prev.users,
          [prev.me]: { ...me, radarPass: true, extraSlots: 2 },
        },
      };
    });
  }, [live, refreshLive, updateDemo]);

  const resetDemo = useCallback(() => {
    if (live) return;
    const next = seedState();
    persistDemo(next);
    setState(next);
  }, [live]);

  const signOut = useCallback(async () => {
    if (!live) {
      resetDemo();
      return;
    }
    const supabase = createBrowserSupabase();
    await supabase?.auth.signOut();
    setState(emptyLiveState());
  }, [live, resetDemo]);

  const value = useMemo(
    () => ({
      ...state,
      ready,
      claim,
      switchUser,
      verifyMe,
      listSomeone,
      dropNote,
      recordSearch,
      unlockRadar,
      resetDemo,
      signOut,
      refresh: refreshLive,
    }),
    [
      state,
      ready,
      claim,
      switchUser,
      verifyMe,
      listSomeone,
      dropNote,
      recordSearch,
      unlockRadar,
      resetDemo,
      signOut,
      refreshLive,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSparkd() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useSparkd must be used inside SparkdProvider");
  return ctx;
}

export type { AdmirerClue };
