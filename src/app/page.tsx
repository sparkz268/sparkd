"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Card } from "@/components/shell";
import { useSparkd } from "@/lib/store";
import { SITE_HOST } from "@/lib/types";

export default function HomePage() {
  const { claim, me, live, ready } = useSparkd();
  const [handle, setHandle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function onClaim(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const err = await claim(handle);
    setBusy(false);
    if (err) {
      setError(err);
      return;
    }
    router.push("/verify");
  }

  return (
    <div className="space-y-6">
      <div className="pt-6">
        <p className="text-sm uppercase tracking-[0.2em] text-neon-cyan">3rd lane of the bio</p>
        <h1 className="mt-3 text-4xl font-semibold leading-tight">
          Secret list.
          <br />
          Mutual spark.
          <br />
          Real hangout.
        </h1>
        <p className="mt-4 text-white/60">
          No email. No password. Enter your Instagram @handle, paste sparkd.gg in your bio, verify
          once — then secretly list up to 3 people.
        </p>
      </div>

      <Card>
        {!ready ? (
          <p className="text-sm text-white/50">Loading…</p>
        ) : me ? (
          <div className="space-y-3">
            <p className="text-sm text-white/50">
              Your link: {SITE_HOST}/{me}
            </p>
            <Link
              href="/dashboard"
              className="block w-full rounded-2xl bg-neon-pink py-3 text-center font-semibold text-black"
            >
              Open dashboard
            </Link>
          </div>
        ) : (
          <form onSubmit={onClaim} className="space-y-3">
            <label className="text-sm text-white/50">Your Instagram handle</label>
            <div className="flex gap-2">
              <input
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                placeholder="@username"
                autoCapitalize="none"
              />
              <button
                type="submit"
                disabled={busy}
                className="shrink-0 rounded-2xl bg-neon-pink px-4 font-semibold text-black"
              >
                {busy ? "…" : "Claim"}
              </button>
            </div>
            {error && <p className="text-sm text-red-400">{error}</p>}
          </form>
        )}
      </Card>

      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        {[
          ["👀", "Crush"],
          ["🍻", "Hangout"],
          ["🤝", "Collab"],
        ].map(([emoji, label]) => (
          <Card key={label} className="shadow-none">
            <div className="text-lg">{emoji}</div>
            <div className="mt-1 text-white/70">{label}</div>
          </Card>
        ))}
      </div>

      <Card className="shadow-cyan text-sm text-white/70">
        {live ? (
          <>
            Flow: <b className="text-white">@handle → bio verify → secret list</b>. Enable{" "}
            <b className="text-white">Anonymous</b> in Supabase Auth providers, run{" "}
            <code className="text-white">schema.sql</code>.
          </>
        ) : (
          <>
            Click <b className="text-white">@riya</b> below, list <b className="text-white">@arjun</b>{" "}
            — First Date Pass unlocks.
          </>
        )}
      </Card>
    </div>
  );
}
