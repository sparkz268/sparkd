"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Card } from "@/components/shell";
import { useSparkd } from "@/lib/store";
import { FREE_SLOTS, INTENTS, type Intent } from "@/lib/types";

export default function DashboardPage() {
  const {
    me,
    users,
    listings,
    searches,
    notes,
    listSomeone,
    matches,
    live,
    searchCount,
    listedCount,
    noteCount,
  } = useSparkd();
  const router = useRouter();
  const [target, setTarget] = useState("");
  const [intent, setIntent] = useState<Intent>("crush");
  const [seenWhere, setSeenWhere] = useState("");
  const [likeAbout, setLikeAbout] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const mine = useMemo(
    () => listings.filter((l) => l.ownerHandle === me),
    [listings, me],
  );
  const demoListed = listings.filter((l) => l.targetHandle === me).length;
  const demoSearch = searches.filter((s) => s.targetHandle === me).length;
  const demoNotes = notes.filter((n) => n.targetHandle === me).length;
  const user = me ? users[me] : null;
  const cap = FREE_SLOTS + (user?.extraSlots ?? 0);
  const myMatches = matches.filter((m) => m.handleA === me || m.handleB === me);

  async function onList(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await listSomeone({ targetHandle: target, intent, seenWhere, likeAbout });
    setBusy(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setTarget("");
    setSeenWhere("");
    setLikeAbout("");
    if (res.matchId) router.push(`/match/${res.matchId}`);
  }

  if (!me) {
    return (
      <p className="pt-10 text-white/60">
        Claim a handle first. <Link href={live ? "/login" : "/"}>Go {live ? "sign in" : "home"}</Link>
      </p>
    );
  }

  return (
    <div className="space-y-5 pt-2">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-white/50">Secret list</p>
          <h1 className="text-3xl font-semibold">@{me}</h1>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs ${
            user?.verified ? "bg-neon-lime/20 text-neon-lime" : "bg-white/10 text-white/50"
          }`}
        >
          {user?.verified ? "verified badge" : "unverified"}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        <Card className="shadow-none py-4">
          <div className="text-2xl font-semibold">{live ? searchCount : demoSearch}</div>
          <div className="text-[11px] text-white/50">searched you</div>
        </Card>
        <Card className="shadow-none py-4">
          <div className="text-2xl font-semibold">{live ? listedCount : demoListed}</div>
          <div className="text-[11px] text-white/50">listed you</div>
        </Card>
        <Card className="shadow-none py-4">
          <div className="text-2xl font-semibold">{live ? noteCount : demoNotes}</div>
          <div className="text-[11px] text-white/50">vibe notes</div>
        </Card>
      </div>
      <p className="text-xs text-white/40">100% real counters. Never fake likes.</p>

      {myMatches.map((m) => (
        <Link key={m.id} href={`/match/${m.id}`}>
          <Card className="border-neon-pink/40">
            Mutual spark with @{m.handleA === me ? m.handleB : m.handleA} — open First Date Pass
          </Card>
        </Link>
      ))}

      <div className="flex gap-2 text-sm">
        <Link href="/story" className="flex-1 rounded-2xl bg-white/10 py-3 text-center">
          Story bait card
        </Link>
        <Link href="/radar" className="flex-1 rounded-2xl bg-white/10 py-3 text-center">
          Radar Pass
        </Link>
      </div>

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">
            Slots {mine.length}/{cap}
          </h2>
          <span className="text-xs text-white/40">secret until mutual</span>
        </div>
        <form onSubmit={onList} className="space-y-3">
          <input
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="@handle to list"
            autoCapitalize="none"
          />
          <div className="flex gap-2">
            {INTENTS.map((i) => (
              <button
                type="button"
                key={i.id}
                onClick={() => setIntent(i.id)}
                className={`flex-1 rounded-2xl py-2 text-xs ${
                  intent === i.id ? "bg-neon-cyan text-black" : "bg-white/10"
                }`}
              >
                {i.emoji} {i.label.split(" ")[0]}
              </button>
            ))}
          </div>
          <input
            value={seenWhere}
            onChange={(e) => setSeenWhere(e.target.value)}
            placeholder="Where did you first see them?"
          />
          <textarea
            value={likeAbout}
            onChange={(e) => setLikeAbout(e.target.value)}
            placeholder="What do you like about them?"
            rows={3}
          />
          {error && <p className="text-sm text-red-400">{error}</p>}
          <button
            disabled={busy}
            className="w-full rounded-2xl bg-neon-pink py-3 font-semibold text-black"
          >
            {busy ? "Saving…" : "Save secret slot"}
          </button>
        </form>
      </Card>

      <div className="space-y-3">
        {mine.map((l) => (
          <Card key={l.id} className="shadow-none">
            <div className="flex items-center justify-between">
              <span className="font-medium">@{l.targetHandle}</span>
              <span className="text-xs text-white/40">{l.intent}</span>
            </div>
            <p className="mt-2 text-sm text-white/60">{l.seenWhere || "No place note"}</p>
            <p className="text-sm text-white/80">{l.likeAbout || "No memory yet"}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
