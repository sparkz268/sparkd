"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Card } from "@/components/shell";
import { findMutual } from "@/lib/matching";
import { useSparkd } from "@/lib/store";

const VENUES = [
  { name: "Starbucks", deal: "BOGO tall coffee" },
  { name: "Third Wave Coffee", deal: "20% off two drinks" },
  { name: "BookMyShow", deal: "20% off a pair of tickets" },
];

export default function MatchPage() {
  const { id } = useParams<{ id: string }>();
  const { me, matches, listings, live } = useSparkd();
  const [venue, setVenue] = useState(VENUES[0].name);
  const [claimed, setClaimed] = useState(false);

  const match = matches.find((m) => m.id === id);
  const other = match ? (match.handleA === me ? match.handleB : match.handleA) : null;

  const notes = useMemo(() => {
    if (!me || !other || !match) return { mineLike: "—", mineSeen: "—", theirsLike: "—", theirsSeen: "—" };

    if (live || match.likeA || match.likeB) {
      const iAmA = me === match.handleA;
      return {
        mineLike: (iAmA ? match.likeA : match.likeB) || "—",
        mineSeen: (iAmA ? match.seenA : match.seenB) || "—",
        theirsLike: (iAmA ? match.likeB : match.likeA) || "—",
        theirsSeen: (iAmA ? match.seenB : match.seenA) || "—",
      };
    }

    const mutual = findMutual(listings, me, other);
    return {
      mineLike: mutual.aToB?.likeAbout || "—",
      mineSeen: mutual.aToB?.seenWhere || "—",
      theirsLike: mutual.bToA?.likeAbout || "—",
      theirsSeen: mutual.bToA?.seenWhere || "—",
    };
  }, [live, listings, match, me, other]);

  if (!match || !other) {
    return (
      <p className="pt-10 text-white/60">
        No spark here yet. List them, then have them list you.{" "}
        <Link href="/dashboard">Dashboard</Link>
      </p>
    );
  }

  const remaining = Math.max(0, new Date(match.expiresAt).getTime() - Date.now());
  const hours = Math.floor(remaining / 3600000);

  return (
    <div className="space-y-5 pt-4">
      <p className="text-sm uppercase tracking-[0.2em] text-neon-pink">mutual spark</p>
      <h1 className="text-3xl font-semibold">You and @{other} listed each other.</h1>
      <p className="text-white/60">
        Notes unlock so you skip the “hey”. First Date Pass dies in {hours}h.
      </p>

      <Card>
        <p className="text-xs text-white/40">Your note about them</p>
        <p className="mt-1">{notes.mineLike}</p>
        <p className="mt-3 text-xs text-white/40">Where you saw them</p>
        <p className="mt-1">{notes.mineSeen}</p>
      </Card>
      <Card className="border-neon-cyan/30">
        <p className="text-xs text-white/40">Their note about you</p>
        <p className="mt-1">{notes.theirsLike}</p>
        <p className="mt-3 text-xs text-white/40">Where they saw you</p>
        <p className="mt-1">{notes.theirsSeen}</p>
      </Card>

      <Card>
        <h2 className="font-semibold">72-hour First Date Pass</h2>
        <p className="mt-1 font-mono text-neon-lime">{match.passCode}</p>
        <div className="mt-3 space-y-2">
          {VENUES.map((v) => (
            <button
              key={v.name}
              type="button"
              onClick={() => setVenue(v.name)}
              className={`w-full rounded-2xl px-4 py-3 text-left ${
                venue === v.name ? "bg-neon-pink text-black" : "bg-white/10"
              }`}
            >
              <div className="font-medium">{v.name}</div>
              <div className="text-sm opacity-80">{v.deal}</div>
            </button>
          ))}
        </div>
        <button
          onClick={() => setClaimed(true)}
          className="mt-4 w-full rounded-2xl bg-white py-3 font-semibold text-black"
        >
          {claimed ? `Claimed at ${venue}` : "Claim pass"}
        </button>
        <a
          href={`https://instagram.com/${other}`}
          target="_blank"
          rel="noreferrer"
          className="mt-3 block w-full rounded-2xl border border-white/15 py-3 text-center"
        >
          Open Instagram DM
        </a>
      </Card>
    </div>
  );
}
