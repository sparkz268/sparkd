import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { isValidHandle, normalizeHandle } from "@/lib/matching";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const target = normalizeHandle(String(body.targetHandle ?? ""));
  const note = String(body.body ?? "").trim().slice(0, 180);

  if (!isValidHandle(target) || !note) {
    return NextResponse.json({ ok: false, reason: "bad_input" }, { status: 400 });
  }

  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ ok: true, source: "demo" });
  }

  const { error } = await supabase.from("vibe_notes").insert({
    target_handle: target,
    body: note,
  });

  if (error) {
    return NextResponse.json({ ok: false, reason: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, source: "supabase" });
}
