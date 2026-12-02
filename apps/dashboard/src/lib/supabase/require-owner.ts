import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@db/database.types";
import { createClient, getAuthedUser } from "@/lib/supabase/server";
import { isOwner } from "@/lib/supabase/owner";

export async function requireOwnerClient(): Promise<{
  supabase: SupabaseClient<Database>;
  user: User;
}> {
  const {
    data: { user },
  } = await getAuthedUser();

  if (!user || !isOwner(user)) {
    redirect("/auth/login");
  }

  const supabase = await createClient();
  return { supabase, user };
}

export async function requireOwnerApi(): Promise<
  | { ok: true; supabase: SupabaseClient<Database>; user: User }
  | { ok: false; response: NextResponse }
> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  if (!isOwner(user)) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  return { ok: true, supabase, user };
}
