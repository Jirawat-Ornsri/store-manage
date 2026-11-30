import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Cherry, ShieldCheck } from "lucide-react";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "เข้าสู่ระบบ" };

export default function LoginPage() {
  const configured = hasSupabaseEnv();

  return (
    <main className="grid min-h-screen bg-[#fcfcfc] lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden bg-[#202020] p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-16">
        <div className="absolute -right-28 -top-28 size-96 rounded-full border border-white/10" />
        <div className="absolute -bottom-40 -left-24 size-[28rem] rounded-full border border-white/10" />
        <Link href="/" className="relative flex items-center gap-3 text-sm font-semibold tracking-wide">
          <span className="grid size-10 place-items-center rounded-2xl bg-white/10"><Cherry className="size-5" /></span>
          STRAWBERRY YOGURT SHOP
        </Link>
        <div className="relative max-w-lg pb-10">
          <p className="mb-5 text-sm font-semibold uppercase tracking-[0.22em] text-blue-300">Owner workspace</p>
          <h1 className="text-5xl font-semibold leading-[1.12] tracking-tight xl:text-6xl">จัดการร้าน<br />ให้เป็นเรื่องง่าย</h1>
          <p className="mt-6 max-w-md text-lg leading-8 text-white/70">พื้นที่หลังบ้านสำหรับดูแลวัตถุดิบ สินค้า และการทำงานของร้านในทุกวัน</p>
        </div>
        <p className="relative text-sm text-rose-100/60">ระบบสำหรับเจ้าของร้าน · เวอร์ชันเริ่มต้น</p>
      </section>

      <section className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-md rounded-2xl border border-[#e0e0e0] bg-[#fcfcfc] p-6 sm:p-8">
          <Link href="/" className="mb-12 inline-flex items-center gap-2 text-sm text-stone-500 transition hover:text-stone-900 lg:hidden">
            <ArrowLeft className="size-4" /> กลับหน้าหลัก
          </Link>
          <div className="mb-8 flex size-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-700 lg:hidden"><Cherry className="size-7" /></div>
          <div className="mb-8">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700"><ShieldCheck className="size-3.5" /> OWNER ACCESS</div>
            <h2 className="text-3xl font-semibold tracking-tight text-stone-900">ยินดีต้อนรับกลับ</h2>
            <p className="mt-2 text-stone-500">เข้าสู่ระบบเพื่อจัดการร้านของคุณ</p>
          </div>
          {!configured ? (
            <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
              ยังไม่ได้ตั้งค่า Supabase — คัดลอก <code className="font-semibold">.env.example</code> เป็น <code className="font-semibold">.env.local</code> แล้วใส่ Project URL และ Publishable Key
            </div>
          ) : null}
          <LoginForm configured={configured} />
          <p className="mt-6 text-center text-sm text-stone-500">บัญชีเจ้าของร้านเท่านั้น · สมัครสมาชิกไม่ได้จากหน้านี้</p>
        </div>
      </section>
    </main>
  );
}
