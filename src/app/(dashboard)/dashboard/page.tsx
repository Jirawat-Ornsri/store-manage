import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowRight,
  Boxes,
  ChartNoAxesCombined,
  CircleHelp,
  Clock3,
  PackageCheck,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "ภาพรวม" };

const metrics = [
  { label: "รายการวัตถุดิบ", detail: "จำนวนรายการในคลัง", icon: Boxes },
  { label: "สต็อกต่ำกว่าขั้นต่ำ", detail: "รายการที่ควรตรวจสอบ", icon: ArrowDownRight },
  { label: "สินค้าที่เปิดขาย", detail: "สินค้าที่พร้อมจำหน่าย", icon: PackageCheck },
];

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <div className="mb-3 flex items-center gap-2 text-sm font-medium text-rose-700"><Sparkles className="size-4" /> พื้นที่จัดการร้านของคุณ</div>
          <h1 className="text-3xl font-semibold tracking-tight text-stone-900">ภาพรวมร้าน</h1>
          <p className="mt-2 text-sm text-stone-500">เริ่มจัดการวัตถุดิบและสินค้าของร้านได้จากที่นี่</p>
        </div>
        <Badge variant="outline" className="w-fit gap-2 rounded-full border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-500">
          <span className="size-1.5 rounded-full bg-amber-400" /> ยังไม่ได้เชื่อมต่อข้อมูลร้าน
        </Badge>
      </section>

      <section aria-label="สรุปข้อมูลร้าน" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {metrics.map(({ label, detail, icon: Icon }) => (
          <Card key={label} className="gap-0 rounded-2xl border-stone-200/80 bg-white py-0 shadow-[0_2px_12px_rgba(41,37,36,0.025)]">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-stone-500">{label}</p>
                  <p className="mt-4 text-3xl font-semibold tracking-tight text-stone-300">—</p>
                </div>
                <span className="grid size-10 place-items-center rounded-xl bg-[#fff3ef] text-rose-700"><Icon className="size-5" /></span>
              </div>
              <p className="mt-4 border-t border-stone-100 pt-3 text-xs text-stone-400">{detail} · ยังไม่มีข้อมูลในระบบ</p>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <Card className="gap-0 rounded-2xl border-stone-200/80 bg-white py-0 shadow-[0_2px_12px_rgba(41,37,36,0.025)]">
          <CardContent className="p-0">
            <div className="flex items-center justify-between border-b border-stone-100 px-5 py-5 sm:px-6">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-stone-100 text-stone-600"><Clock3 className="size-5" /></span>
                <div><h2 className="font-semibold text-stone-900">ความเคลื่อนไหวสต็อก</h2><p className="mt-0.5 text-xs text-stone-500">รายการล่าสุดจากคลังวัตถุดิบ</p></div>
              </div>
              <Link href="/inventory" className="hidden items-center gap-1 text-xs font-semibold text-rose-700 hover:text-rose-800 sm:flex">ดูคลังวัตถุดิบ <ArrowRight className="size-3.5" /></Link>
            </div>
            <div className="flex min-h-52 flex-col items-center justify-center px-5 py-10 text-center">
              <span className="mb-3 grid size-12 place-items-center rounded-2xl bg-stone-50 text-stone-400"><ChartNoAxesCombined className="size-5" /></span>
              <p className="text-sm font-medium text-stone-700">ยังไม่มีความเคลื่อนไหว</p>
              <p className="mt-1 max-w-sm text-xs leading-5 text-stone-400">เมื่อเชื่อมฐานข้อมูลและมีการบันทึกรับเข้า เบิกใช้ หรือปรับยอด รายการจะแสดงที่นี่</p>
            </div>
          </CardContent>
        </Card>

        <Card className="gap-0 overflow-hidden rounded-2xl border-0 bg-[#7d243a] py-0 text-white shadow-[0_8px_24px_rgba(125,36,58,0.14)]">
          <CardContent className="relative flex h-full min-h-[285px] flex-col p-6">
            <div className="absolute -right-12 -top-16 size-52 rounded-full border border-white/10" />
            <div className="relative flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-rose-200"><CircleHelp className="size-4" /> เริ่มต้นใช้งาน</div>
            <h2 className="relative mt-5 max-w-xs text-2xl font-semibold leading-snug">เตรียมพื้นที่ร้านให้พร้อม</h2>
            <p className="relative mt-2 text-sm leading-6 text-rose-100/75">เพิ่มข้อมูลจริงของร้านก่อนเริ่มติดตามสต็อกและต้นทุน</p>
            <div className="relative mt-auto pt-7">
              <Link href="/inventory" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#7d243a] transition hover:bg-rose-50">ดูรายการที่ต้องเตรียม <ArrowRight className="size-4" /></Link>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="rounded-2xl border border-dashed border-stone-300 bg-white/70 px-5 py-4 text-sm leading-6 text-stone-500">
        หน้านี้ยังไม่แสดงยอดขาย กำไร ต้นทุน หรือยอดสต็อก เพราะยังไม่มีข้อมูลจริงในฐานข้อมูล
      </section>
    </div>
  );
}
