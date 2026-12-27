"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Spinner } from "@/components/shared/Spinner";

export function LoginButton() {
  const [signingIn, setSigningIn] = useState(false);

  async function handleSignIn() {
    setSigningIn(true);
    try {
      const supabase = createClient();
      const baseUrl = (
        process.env.NEXT_PUBLIC_SITE_URL?.trim() || window.location.origin
      ).replace(/\/+$/, "");
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "github",
        options: {
          redirectTo: `${baseUrl}/auth/callback`,
        },
      });
      if (error) {
        setSigningIn(false);
      }
    } catch {
      setSigningIn(false);
    }
  }

  return (
    <button
      type="button"
      disabled={signingIn}
      onClick={handleSignIn}
      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-[var(--color-accent)] px-6 text-sm font-medium text-[var(--color-bg)] disabled:opacity-60"
    >
      {signingIn && <Spinner size="sm" />}
      <span>{signingIn ? "Redirecting..." : "Sign in with GitHub"}</span>
    </button>
  );
}
