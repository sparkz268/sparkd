"use client";

import { Card } from "@/components/shell";
import { clueFor } from "@/lib/matching";
import { useSparkd } from "@/lib/store";

export default function RadarPage() {
  const { me, users, listings, clues, live, unlockRadar } = useSparkd();
  const user = me ? users[me] : null;
  const demoAdmirers = listings.filter((l) => l.targetHandle === me);

  return (
    <div className="space-y-5 pt-4">
      <h1 className="text-3xl font-semibold">Sparkd Radar Pass</h1>
      <p className="text-white/60">
        Free matching stays free. ₹99–₹199/mo for blurred clues, instant “you got listed”
        alerts, and extra crush slots.
      </p>

      {!user?.radarPass ? (
        <Card>
          <p className="text-2xl font-semibold">₹99 / month</p>
          <p className="mt-1 text-sm text-white/50">
            {live ? "Demo unlock via RPC — Razorpay later" : "Demo unlock — no Razorpay yet"}
          </p>
          <button
            onClick={() => void unlockRadar()}
            className="mt-4 w-full rounded-2xl bg-neon-cyan py-3 font-semibold text-black"
          >
            Unlock Radar Pass
          </button>
        </Card>
      ) : (
        <p className="text-neon-lime">Radar Pass active. Extra slots unlocked.</p>
      )}

      <div className="space-y-3">
        {live ? (
          clues.length === 0 ? (
            <p className="text-sm text-white/40">Nobody has listed you yet. Share your bio link.</p>
          ) : (
            clues.map((c) => (
              <Card key={c.id} className="shadow-none">
                <p className="text-xs uppercase tracking-widest text-white/40">{c.intent}</p>
                {user?.radarPass ? (
                  <>
                    <p className="mt-2 text-xl font-semibold">{c.blurred}</p>
                    <p className="text-sm text-white/60">
                      {c.city} · {c.college} · first letter {c.firstLetter}
                    </p>
                  </>
                ) : (
                  <p className="mt-2 blur-sm select-none text-xl">someone nearby listed you</p>
                )}
              </Card>
            ))
          )
        ) : demoAdmirers.length === 0 ? (
          <p className="text-sm text-white/40">Nobody has listed you yet. Share your bio link.</p>
        ) : (
          demoAdmirers.map((l) => {
            const owner = users[l.ownerHandle];
            const clue = clueFor(
              l.ownerHandle,
              owner?.city ?? "Bengaluru",
              owner?.college ?? "Campus",
            );
            return (
              <Card key={l.id} className="shadow-none">
                <p className="text-xs uppercase tracking-widest text-white/40">{l.intent}</p>
                {user?.radarPass ? (
                  <>
                    <p className="mt-2 text-xl font-semibold">{clue.blurred}</p>
                    <p className="text-sm text-white/60">
                      {clue.city} · {clue.college} · first letter {clue.firstLetter}
                    </p>
                  </>
                ) : (
                  <p className="mt-2 blur-sm select-none text-xl">someone nearby listed you</p>
                )}
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
