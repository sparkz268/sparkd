import { NextResponse } from "next/server";
import { mapListing } from "@/lib/db-map";
import { createServerSupabase } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({
      ok: true,
      source: "demo",
      hint: "Add NEXT_PUBLIC_SUPABASE_URL to persist listings.",
    });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ ok: false, reason: "not_authenticated" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("secret_listings")
    .select("*")
    .eq("owner_id", user.id);

  if (error) {
    return NextResponse.json({ ok: false, reason: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    source: "supabase",
    listings: (data ?? []).map((r) => mapListing(r as Record<string, unknown>)),
  });
}
