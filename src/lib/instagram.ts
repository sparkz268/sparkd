import { normalizeHandle } from "./matching";

/**
 * Fetches the public Instagram profile once and looks for a Sparkd bio link.
 * Instagram often serves a login wall to servers — we detect that and ask for demo verify.
 */
export async function profileContainsSparkdLink(handle: string): Promise<{
  ok: boolean;
  reason: string;
  detail?: string;
}> {
  const h = normalizeHandle(handle);
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const needles = [
    `sparkd.gg/${h}`,
    `sparkd.link/${h}`,
    `localhost:3000/${h}`,
    `127.0.0.1:3000/${h}`,
    `${site.replace(/^https?:\/\//, "")}/${h}`,
  ].map((n) => n.toLowerCase());

  const url = `https://www.instagram.com/${h}/`;

  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9",
      },
      cache: "no-store",
      redirect: "follow",
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      return { ok: false, reason: `instagram_http_${res.status}` };
    }

    const html = (await res.text()).toLowerCase();

    // Login / challenge walls: page loaded but bio is not in the HTML.
    if (
      html.includes("loginform") ||
      html.includes('"loginpage"') ||
      html.includes("auth_platform") ||
      html.includes("challenge") ||
      (html.includes("log in") && !html.includes('"biography"') && !html.includes("external_url"))
    ) {
      return {
        ok: false,
        reason: "instagram_login_wall",
        detail: "Instagram hid the bio from our server. Use demo verify for local/dev.",
      };
    }

    const found = needles.some((n) => html.includes(n) || html.includes(encodeURIComponent(n)));
    if (found) {
      return { ok: true, reason: "link_found_on_public_profile" };
    }

    return {
      ok: false,
      reason: "link_not_found",
      detail: `We loaded @${h} but did not see sparkd.gg/${h} (or your local preview URL) in the public HTML.`,
    };
  } catch {
    return { ok: false, reason: "instagram_unreachable" };
  }
}
