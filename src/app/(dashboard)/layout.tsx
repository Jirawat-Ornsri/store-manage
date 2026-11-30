import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Sidebar } from "@/components/layout/sidebar";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "./actions";

async function ProtectedWorkspace({ children }: Readonly<{ children: ReactNode }>) {
  await connection();

  if (!hasSupabaseEnv()) redirect("/login");

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  return (
    <div className="min-h-screen bg-[#faf9f7] md:flex">
      <Sidebar />
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-[68px] items-center justify-between border-b border-stone-200/80 bg-white/90 px-5 backdrop-blur md:px-8">
          <div>
            <p className="text-xs font-medium text-stone-400">OWNER WORKSPACE</p>
            <p className="text-sm font-semibold text-stone-800">ระบบจัดการร้าน</p>
          </div>
          <form action={signOut}>
            <button className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm font-medium text-stone-600 transition hover:bg-stone-50 hover:text-stone-900">
              <span className="hidden sm:inline">ออกจากระบบ</span>
              <span className="grid size-7 place-items-center rounded-full bg-rose-100 text-xs font-bold text-rose-700">{String(data.claims.email ?? "O").slice(0, 1).toUpperCase()}</span>
            </button>
          </form>
        </header>
        <main className="w-full flex-1 px-5 py-7 md:px-8 md:py-9">{children}</main>
        <footer className="px-5 pb-6 text-center text-xs text-stone-400 md:px-8">Strawberry Yogurt Shop · ระบบหลังบ้านสำหรับเจ้าของร้าน</footer>
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center text-sm text-stone-500">กำลังตรวจสอบบัญชี...</div>}>
      <ProtectedWorkspace>{children}</ProtectedWorkspace>
    </Suspense>
  );
}
