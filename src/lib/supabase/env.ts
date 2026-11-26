export function isSupabaseConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function forceDemoMode() {
  return process.env.NEXT_PUBLIC_DEMO_MODE === "true";
}

export function useLiveBackend() {
  return isSupabaseConfigured() && !forceDemoMode();
}
