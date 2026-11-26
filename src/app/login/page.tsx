import Link from "next/link";

/** Email login removed — Sparkd is Instagram handle + bio verify only. */
export default function LoginPage() {
  return (
    <div className="space-y-4 pt-10">
      <h1 className="text-3xl font-semibold">No email login</h1>
      <p className="text-white/60">
        Sparkd uses your Instagram @handle and bio-link verification only. No college. No password.
      </p>
      <Link
        href="/"
        className="inline-block rounded-2xl bg-neon-pink px-5 py-3 font-semibold text-black"
      >
        Claim @handle
      </Link>
    </div>
  );
}
