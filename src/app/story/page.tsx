"use client";

import { useSparkd } from "@/lib/store";

export default function StoryPage() {
  const { me } = useSparkd();

  return (
    <div className="space-y-5 pt-4">
      <h1 className="text-3xl font-semibold">Story bait card</h1>
      <p className="text-white/60">
        One tap. Post to Instagram Story. Mystery, not spam. Link sticker → sparkd.gg/{me ?? "you"}
      </p>
      <div className="mx-auto aspect-[9/16] w-full max-w-[280px] rounded-[2rem] bg-gradient-to-b from-fuchsia-600 via-black to-cyan-700 p-6 shadow-glow">
        <p className="text-xs uppercase tracking-[0.3em] text-white/70">sparkd</p>
        <p className="mt-16 text-3xl font-semibold leading-snug">
          Someone just added a secret crush 👀
        </p>
        <p className="mt-6 text-white/70">It might be you. It might not. Check your link.</p>
        <div className="mt-20 rounded-full bg-white/15 px-4 py-3 text-center text-sm">
          sparkd.gg/{me ?? "username"}
        </div>
      </div>
      <p className="text-center text-xs text-white/40">
        Screenshot this and add a link sticker. Zero fake notifications.
      </p>
    </div>
  );
}
