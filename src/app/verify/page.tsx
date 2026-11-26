"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Card } from "@/components/shell";
import { useSparkd } from "@/lib/store";
import { SITE_HOST } from "@/lib/types";

export default function VerifyPage() {
  const { me, users, verifyMe, ready } = useSparkd();
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const verified = Boolean(me && users[me]?.verified);
  const canonical = me ? `${SITE_HOST}/${me}` : `${SITE_HOST}/username`;

  useEffect(() => {
    if (ready && !me) router.replace("/");
  }, [ready, me, router]);

  async function copyLink() {
    if (!me) return;
    await navigator.clipboard.writeText(`https://${SITE_HOST}/${me}`);
    setStatus(`Copied https://${SITE_HOST}/${me}. Paste that into your Instagram bio.`);
  }

  async function verify(liveCheck: boolean) {
    if (!me) {
      router.push("/");
      return;
    }
    setBusy(true);
    setStatus(null);
    const res = await fetch("/api/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: me, mode: liveCheck ? "live" : "demo" }),
    });
    const data = await res.json();
    if (data.ok) {
      try {
        await verifyMe();
        router.push("/dashboard");
        return;
      } catch (e) {
        setBusy(false);
        setStatus(e instanceof Error ? e.message : "Verify RPC failed");
        return;
      }
    }
    setBusy(false);
    if (data.reason === "instagram_login_wall") {
      setStatus(
        "Instagram blocked the server from reading bios. Tap demo verify for now.",
      );
      return;
    }
    if (data.reason === "link_not_found") {
      setStatus(
        data.detail ??
          `No sparkd.gg/${me} found. Paste https://${SITE_HOST}/${me} in your bio, or use demo verify.`,
      );
      return;
    }
    setStatus(`Live check failed: ${data.reason}. Use demo verify for now.`);
  }

  if (!ready || !me) {
    return (
      <p className="pt-10 text-white/60">
        No handle yet — sending you home to claim one…{" "}
        <Link href="/" className="text-neon-pink">
          Go home
        </Link>
      </p>
    );
  }

  return (
    <div className="space-y-5 pt-4">
      <h1 className="text-3xl font-semibold">10-second bio verify</h1>
      <p className="text-white/60">
        Paste your Sparkd link into Instagram. We check the public profile once. Keep the link
        forever as a badge.
      </p>

      <Card>
        <p className="text-xs uppercase tracking-widest text-white/40">Your link</p>
        <p className="mt-2 font-mono text-lg text-neon-cyan">{canonical}</p>
        <div className="mt-4 flex gap-2">
          <button onClick={copyLink} className="flex-1 rounded-2xl bg-white/10 py-3 font-medium">
            Copy link
          </button>
          <a
            href={`/${me}`}
            className="flex-1 rounded-2xl bg-white/10 py-3 text-center font-medium"
          >
            Preview page
          </a>
        </div>
      </Card>

      <ol className="space-y-2 text-sm text-white/70">
        <li>1. Copy https://{canonical}</li>
        <li>2. Paste it in your Instagram bio</li>
        <li>3. Come back and verify</li>
      </ol>

      {verified && (
        <Card className="border-neon-lime/30 shadow-none">
          <p className="text-neon-lime">@{me} is verified.</p>
          <Link
            href="/dashboard"
            className="mt-3 block w-full rounded-2xl bg-neon-pink py-3 text-center font-semibold text-black"
          >
            Go to dashboard
          </Link>
        </Card>
      )}

      {status && <p className="text-sm text-amber-300">{status}</p>}

      {!verified && (
        <button
          disabled={busy}
          onClick={() => void verify(false)}
          className="w-full rounded-2xl bg-neon-pink py-4 font-semibold text-black"
        >
          {busy ? "Checking…" : "I added it — demo verify"}
        </button>
      )}
      <button
        disabled={busy}
        onClick={() => void verify(true)}
        className="w-full rounded-2xl border border-white/15 py-3 text-sm text-white/70"
      >
        {busy ? "Talking to Instagram…" : "Try live Instagram check"}
      </button>
    </div>
  );
}
