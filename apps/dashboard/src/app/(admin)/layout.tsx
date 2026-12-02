import { redirect } from "next/navigation";
import { getAuthedUser } from "@/lib/supabase/server";
import { isOwner } from "@/lib/supabase/owner";
import { Sidebar } from "@/components/layout/Sidebar";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Re-verify session + GitHub owner identity server-side (proxy.ts only refreshes cookies).
  const {
    data: { user },
  } = await getAuthedUser();

  if (!user || !isOwner(user)) {
    redirect("/auth/login");
  }

  const liveSiteUrl = process.env.WEB_SITE_URL ?? "https://geraldmanurung.site";

  return (
    <div className="flex min-h-full flex-col md:flex-row">
      <Sidebar liveSiteUrl={liveSiteUrl} />
      <main className="min-w-0 flex-1 p-6">{children}</main>
    </div>
  );
}
