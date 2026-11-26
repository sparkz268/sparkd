import { NextResponse } from "next/server";
import { mapMatch } from "@/lib/db-map";
import { createServerSupabase } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({
      ok: true,
      source: "demo",
      hint: "Matches persist via upsert_secret_listing when Supabase is live.",
    });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ ok: false, reason: "not_authenticated" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("handle")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.handle) {
    return NextResponse.json({ ok: true, matches: [] });
  }

  const { data, error } = await supabase
    .from("matches")
    .select("*")
    .or(`handle_a.eq.${profile.handle},handle_b.eq.${profile.handle}`);

  if (error) {
    return NextResponse.json({ ok: false, reason: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    source: "supabase",
    matches: (data ?? []).map((r) => mapMatch(r as Record<string, unknown>)),
  });
}
