"use client";

import Link from "next/link";
import { useSparkd } from "@/lib/store";

const DEMOS = ["riya", "arjun", "meera"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { me, users, live, switchUser, resetDemo, signOut, ready } = useSparkd();

  return (
    <div className="min-h-screen">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top,_rgba(255,43,214,0.18),transparent_45%),radial-gradient(circle_at_80%_20%,rgba(47,246,255,0.12),transparent_40%)]" />
      <header className="relative z-10 mx-auto flex w-full max-w-md items-center justify-between px-4 py-4">
        <Link href="/" className="font-semibold tracking-tight">
          sparkd<span className="text-neon-pink">.</span>gg
        </Link>
        {ready && me ? (
          <Link href="/dashboard" className="text-sm text-white/70">
            @{me}
            {users[me]?.verified ? " ✓" : ""}
          </Link>
        ) : (
          <span className="text-sm text-white/40">insta + bio verify</span>
        )}
      </header>
      <main className="relative z-10 mx-auto w-full max-w-md px-4 pb-28">{children}</main>
      <div className="fixed bottom-0 left-0 right-0 z-20 border-t border-white/10 bg-ink/90 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center gap-2 overflow-x-auto px-4 py-3 text-xs">
          {live ? (
            <>
              <span className="rounded-full bg-neon-lime/20 px-2 py-1 text-neon-lime">
                supabase db
              </span>
              <span className="text-white/40">no email</span>
              {me ? (
                <button onClick={() => void signOut()} className="ml-auto shrink-0 text-white/40">
                  clear session
                </button>
              ) : (
                <span className="ml-auto text-white/30">claim @handle</span>
              )}
            </>
          ) : (
            <>
              <span className="shrink-0 text-white/40">demo</span>
              {me && !DEMOS.includes(me as (typeof DEMOS)[number]) && (
                <span className="shrink-0 rounded-full bg-neon-pink px-3 py-1 text-black">
                  @{me}
                </span>
              )}
              {DEMOS.map((h) => (
                <button
                  key={h}
                  onClick={() => switchUser(h)}
                  className={`shrink-0 rounded-full px-3 py-1 ${
                    me === h ? "bg-neon-pink text-black" : "bg-white/10 text-white"
                  }`}
                >
                  @{h}
                </button>
              ))}
              <button onClick={resetDemo} className="ml-auto shrink-0 text-white/40">
                reset
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-3xl border border-white/10 bg-white/5 p-5 shadow-glow ${className}`}>
      {children}
    </div>
  );
}
