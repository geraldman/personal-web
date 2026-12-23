"use client";

import { createClient } from "@/lib/supabase/client";

export function LoginButton() {
  async function handleSignIn() {
    const supabase = createClient();
    const baseUrl = (
      process.env.NEXT_PUBLIC_SITE_URL?.trim() || window.location.origin
    ).replace(/\/+$/, "");
    await supabase.auth.signInWithOAuth({
      provider: "github",
      options: {
        redirectTo: `${baseUrl}/auth/callback`,
      },
    });
  }

  return (
    <button
      type="button"
      onClick={handleSignIn}
      className="min-h-[44px] rounded-md bg-[var(--color-accent)] px-6 text-sm font-medium text-[var(--color-bg)]"
    >
      Sign in with GitHub
    </button>
  );
}
