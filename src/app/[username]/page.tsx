"use client";

import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/shell";
import { mapNote, mapProfile } from "@/lib/db-map";
import { normalizeHandle } from "@/lib/matching";
import { useSparkd } from "@/lib/store";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { INTENTS, type User, type VibeNote } from "@/lib/types";

const RESERVED = new Set([
  "dashboard",
  "verify",
  "radar",
  "story",
  "match",
  "api",
  "login",
  "auth",
]);

export default function PublicProfilePage() {
  const params = useParams<{ username: string }>();
  const username = normalizeHandle(params.username ?? "");
  const { users, notes, dropNote, recordSearch, ready, live } = useSparkd();
  const [body, setBody] = useState("");
  const [sent, setSent] = useState(false);
  const [remoteProfile, setRemoteProfile] = useState<User | null>(null);
  const [remoteNotes, setRemoteNotes] = useState<VibeNote[]>([]);

  useEffect(() => {
    if (!ready || !username || RESERVED.has(username)) return;
    void recordSearch(username);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, username]);

  useEffect(() => {
    if (!live || !username || RESERVED.has(username)) return;
    const supabase = createBrowserSupabase();
    if (!supabase) return;
    void (async () => {
      const [{ data: profile }, { data: noteRows }] = await Promise.all([
        supabase.from("profiles").select("*").eq("handle", username).maybeSingle(),
        supabase
          .from("vibe_notes")
          .select("*")
          .eq("target_handle", username)
          .order("created_at", { ascending: false })
          .limit(20),
      ]);
      setRemoteProfile(profile ? mapProfile(profile) : null);
      setRemoteNotes((noteRows ?? []).map((r) => mapNote(r as Record<string, unknown>)));
    })();
  }, [live, username, sent]);

  const profile = live ? remoteProfile : users[username];
  const theirNotes = useMemo(() => {
    if (live) return remoteNotes;
    return notes.filter((n) => n.targetHandle === username).slice().reverse();
  }, [live, notes, remoteNotes, username]);

  if (RESERVED.has(username)) return null;

  async function send(e: React.FormEvent) {
    e.preventDefault();
    await dropNote(username, body);
    setBody("");
    setSent(true);
  }

  return (
    <div className="space-y-5 pt-6">
      <div className="text-center">
        <p className="text-sm uppercase tracking-[0.25em] text-neon-cyan">anonymous vibe</p>
        <h1 className="mt-2 text-4xl font-semibold">@{username}</h1>
        <p className="mt-2 text-white/50">
          {profile?.verified
            ? "Verified Sparkd badge"
            : profile
              ? "Link claimed — verify in bio"
              : "Waiting for this handle to claim Sparkd"}
        </p>
      </div>

      <Card>
        <p className="text-sm text-white/70">
          Drop a positive note. No profile. No rejection. They never see who sent it.
        </p>
        <form onSubmit={send} className="mt-4 space-y-3">
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={180}
            rows={3}
            placeholder="Say something kind…"
          />
          <button className="w-full rounded-2xl bg-neon-lime py-3 font-semibold text-black">
            Send anonymous positive vibe
          </button>
          {sent && <p className="text-center text-sm text-neon-lime">Delivered. Real, not fake.</p>}
        </form>
      </Card>

      <div className="grid grid-cols-3 gap-2 text-center text-xs text-white/60">
        {INTENTS.map((i) => (
          <Card key={i.id} className="shadow-none py-4">
            <div className="text-lg">{i.emoji}</div>
            {i.label}
          </Card>
        ))}
      </div>

      <div className="space-y-3">
        {theirNotes.map((n) => (
          <Card key={n.id} className="shadow-none text-sm text-white/80">
            “{n.body}”
          </Card>
        ))}
      </div>
    </div>
  );
}
