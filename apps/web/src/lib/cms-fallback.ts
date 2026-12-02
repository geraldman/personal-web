export function hasSupabaseEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim(),
  );
}

export async function resolveWithFallback<T>(
  fetcher: () => Promise<T>,
  fallbackData: T,
  envPresent: boolean = hasSupabaseEnv(),
): Promise<T> {
  if (!envPresent) {
    return fallbackData;
  }

  try {
    return await fetcher();
  } catch (error) {
    console.warn("CMS query failed, falling back to static defaults:", error);
    return fallbackData;
  }
}
