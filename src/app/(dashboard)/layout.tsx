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
    <div className="min-h-screen bg-[#fcfcfc] md:flex">
      <Sidebar />
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-[68px] items-center justify-between border-b border-[#e0e0e0] bg-[#fcfcfc]/90 px-5 backdrop-blur md:px-8">
          <div>
            <p className="text-[11px] font-medium tracking-[0.2em] text-[#838383]">OWNER WORKSPACE</p>
            <p className="text-sm font-semibold text-[#202020]">ระบบจัดการร้าน</p>
          </div>
          <form action={signOut}>
            <button className="flex items-center gap-2 rounded-full border border-[#e0e0e0] bg-[#fcfcfc] px-3 py-2 text-sm font-medium text-[#202020] transition hover:bg-[#f0f0f0]">
              <span className="hidden sm:inline">ออกจากระบบ</span>
              <span className="grid size-7 place-items-center rounded-full bg-[#e0ecfc] text-xs font-bold text-[#2563eb]">{String(data.claims.email ?? "O").slice(0, 1).toUpperCase()}</span>
            </button>
          </form>
        </header>
        <main className="w-full flex-1 px-5 py-7 md:px-8 md:py-9">{children}</main>
        <footer className="px-5 pb-6 text-center text-xs text-[#838383] md:px-8">Strawberry Yogurt Shop · ระบบหลังบ้านสำหรับเจ้าของร้าน</footer>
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
