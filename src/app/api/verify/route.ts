import { NextResponse } from "next/server";
import { profileContainsSparkdLink } from "@/lib/instagram";
import { isValidHandle, normalizeHandle } from "@/lib/matching";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const username = normalizeHandle(String(body.username ?? ""));
  const mode = body.mode === "live" ? "live" : "demo";

  if (!isValidHandle(username)) {
    return NextResponse.json({ ok: false, reason: "invalid_handle" }, { status: 400 });
  }

  if (mode === "demo") {
    return NextResponse.json({
      ok: true,
      reason: "demo_verified",
      handle: username,
      note: "Day 1 demo. Live mode fetches the public Instagram profile once.",
    });
  }

  const result = await profileContainsSparkdLink(username);
  return NextResponse.json({
    ...result,
    handle: username,
    tip:
      result.reason === "instagram_login_wall" || result.reason === "link_not_found"
        ? "Paste https://sparkd.gg/{handle} in the bio, or use demo verify while developing on localhost."
        : undefined,
  });
}
