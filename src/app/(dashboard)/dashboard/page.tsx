import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowDownRight, ArrowRight, Boxes, ChartNoAxesCombined, ChefHat, Clock3, PackageCheck, Plus, Tags } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "ภาพรวม" };

type InventoryItem = { id: string; name: string; category_id: string; unit: string | null; current_stock: number | string | null; min_stock: number | string | null; is_active: boolean; updated_at: string };
type Category = { id: string; name: string };
type Product = { id: string; is_active: boolean };
type Movement = { id: string; inventory_item_id: string; quantity_delta: number | string; movement_type: string; note: string | null; created_at: string };

const movementLabels: Record<string, string> = { opening_balance: "ตั้งยอดเริ่มต้น", purchase: "รับเข้า", usage: "เบิกใช้", waste: "บันทึกของเสีย", adjustment: "ปรับยอด" };

function asNumber(value: number | string | null) { if (value === null || value === "") return null; const number = Number(value); return Number.isFinite(number) ? number : null; }
function formatNumber(value: number | string | null) { const number = asNumber(value); return number === null ? "—" : number.toLocaleString("th-TH", { maximumFractionDigits: 3 }); }
function formatDate(value: string) { return new Date(value).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" }); }

function StatCard({ label, value, detail, icon: Icon, tone = "rose" }: { label: string; value: string; detail: string; icon: typeof Boxes; tone?: "rose" | "amber" | "emerald" | "violet" }) {
  const tones = { rose: "bg-rose-50 text-rose-700", amber: "bg-amber-50 text-amber-700", emerald: "bg-emerald-50 text-emerald-700", violet: "bg-violet-50 text-violet-700" };
  return <Card className="gap-0 rounded-2xl border-stone-200/80 bg-white py-0 shadow-[0_2px_12px_rgba(41,37,36,0.025)]"><CardContent className="p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-medium text-stone-500">{label}</p><p className="mt-3 text-3xl font-semibold tracking-tight text-stone-900">{value}</p></div><span className={`grid size-10 place-items-center rounded-xl ${tones[tone]}`}><Icon className="size-5" /></span></div><p className="mt-4 border-t border-stone-100 pt-3 text-xs leading-5 text-stone-400">{detail}</p></CardContent></Card>;
}

function QuickAction({ href, label, icon: Icon }: { href: string; label: string; icon: typeof Plus }) {
  return <Link href={href} className="group flex items-center justify-between rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm font-medium text-stone-700 transition hover:border-rose-200 hover:bg-rose-50/50 hover:text-rose-800"><span className="flex items-center gap-3"><span className="grid size-8 place-items-center rounded-lg bg-stone-100 text-stone-500 transition group-hover:bg-white group-hover:text-rose-700"><Icon className="size-4" /></span>{label}</span><ArrowRight className="size-4 text-stone-300 transition group-hover:translate-x-0.5 group-hover:text-rose-600" /></Link>;
}

export default async function DashboardPage() {
  await connection();
  const supabase = await createClient();
  const [categoriesResult, inventoryResult, productsResult, movementsResult] = await Promise.all([
    supabase.from("categories").select("id,name"),
    supabase.from("inventory_items").select("id,name,category_id,unit,current_stock,min_stock,is_active,updated_at").order("updated_at", { ascending: false }),
    supabase.from("products").select("id,is_active"),
    supabase.from("stock_movements").select("id,inventory_item_id,quantity_delta,movement_type,note,created_at").order("created_at", { ascending: false }).limit(6),
  ]);
  const errors = [categoriesResult.error, inventoryResult.error, productsResult.error, movementsResult.error].filter(Boolean);
  const categories = (categoriesResult.data ?? []) as Category[];
  const inventory = (inventoryResult.data ?? []) as InventoryItem[];
  const products = (productsResult.data ?? []) as Product[];
  const movements = (movementsResult.data ?? []) as Movement[];
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
  const itemNames = new Map(inventory.map((item) => [item.id, item.name]));
  const lowStockEligibleItems = inventory.filter((item) => item.unit?.trim() && asNumber(item.current_stock) !== null && asNumber(item.min_stock) !== null);
  const lowStockCount = lowStockEligibleItems.filter((item) => asNumber(item.current_stock)! <= asNumber(item.min_stock)!).length;
  const hasLowStockConfiguration = lowStockEligibleItems.length > 0;
  const recentInventory = inventory.slice(0, 6);

  return <div className="mx-auto max-w-7xl space-y-7">
    <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><div className="mb-3 flex items-center gap-2 text-sm font-medium text-rose-700"><span className="size-2 rounded-full bg-rose-500" /> พื้นที่จัดการร้านของคุณ</div><h1 className="text-3xl font-semibold tracking-tight text-stone-900">ภาพรวมร้าน</h1><p className="mt-2 text-sm text-stone-500">ดูข้อมูลคลัง สินค้า และสิ่งที่ควรจัดการต่อได้จากที่เดียว</p></div><Badge variant="outline" className="w-fit gap-2 rounded-full border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700"><span className="size-1.5 rounded-full bg-emerald-500" /> ข้อมูลจากฐานข้อมูลจริง</Badge></section>
    {errors.length > 0 && <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">อ่านข้อมูล Dashboard ได้บางส่วนไม่สำเร็จ: {errors[0]?.message ?? "เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ"} ตรวจสอบ migration, RLS และสิทธิ์บัญชีใน Supabase</div>}
    <section aria-label="สรุปข้อมูลร้าน" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="รายการวัตถุดิบทั้งหมด" value={inventory.length.toLocaleString("th-TH")} detail="รวมรายการที่เปิดและปิดใช้งาน" icon={Boxes} /><StatCard label="สต็อกต่ำกว่าขั้นต่ำ" value={hasLowStockConfiguration ? lowStockCount.toLocaleString("th-TH") : "—"} detail={hasLowStockConfiguration ? "เฉพาะรายการที่มีหน่วยและจุดเตือนครบ" : "ยังไม่มีรายการที่กำหนดหน่วยและจุดเตือนครบ"} icon={ArrowDownRight} tone="amber" /><StatCard label="สินค้าที่เปิดขาย" value={products.filter((product) => product.is_active).length.toLocaleString("th-TH")} detail="สินค้าที่มีสถานะใช้งาน" icon={PackageCheck} tone="emerald" /><StatCard label="สูตรที่พร้อมใช้งาน" value="—" detail="ยังไม่มีตารางสูตรในฐานข้อมูล" icon={ChefHat} tone="violet" /></section>
    <section className="grid gap-5 xl:grid-cols-[1.35fr_1fr]"><Card className="gap-0 rounded-2xl border-stone-200/80 bg-white py-0 shadow-[0_2px_12px_rgba(41,37,36,0.025)]"><CardContent className="p-0"><div className="flex items-center justify-between border-b border-stone-100 px-5 py-5 sm:px-6"><div><h2 className="font-semibold text-stone-900">วัตถุดิบล่าสุด</h2><p className="mt-1 text-xs text-stone-500">รายการที่เพิ่มหรือแก้ไขล่าสุด</p></div><Link href="/inventory" className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 hover:text-rose-800">ดูทั้งหมด <ArrowRight className="size-3.5" /></Link></div>{recentInventory.length === 0 ? <div className="flex min-h-52 flex-col items-center justify-center px-5 py-10 text-center"><Boxes className="mb-3 size-8 text-stone-300" /><p className="text-sm font-medium text-stone-700">ยังไม่มีรายการวัตถุดิบ</p><p className="mt-1 text-xs text-stone-400">เพิ่มรายการแรกเพื่อเริ่มจัดการคลัง</p></div> : <div className="divide-y divide-stone-100">{recentInventory.map((item) => <div key={item.id} className="flex items-center justify-between gap-4 px-5 py-3.5 sm:px-6"><div className="min-w-0"><p className="truncate text-sm font-medium text-stone-800">{item.name}</p><p className="mt-1 truncate text-xs text-stone-400">{categoryNames.get(item.category_id) ?? "ไม่พบหมวดหมู่"} · แก้ไข {formatDate(item.updated_at)}</p></div><div className="flex shrink-0 items-center gap-2"><Badge variant="outline" className="border-stone-200 text-xs text-stone-600">{item.unit?.trim() || "ยังไม่ได้กำหนดหน่วย"}</Badge><Badge className={item.is_active ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-50" : "bg-stone-100 text-stone-500 hover:bg-stone-100"}>{item.is_active ? "ใช้งาน" : "ปิดใช้งาน"}</Badge></div></div>)}</div>}</CardContent></Card>
      <Card className="gap-0 rounded-2xl border-stone-200/80 bg-white py-0 shadow-[0_2px_12px_rgba(41,37,36,0.025)]"><CardContent className="p-0"><div className="border-b border-stone-100 px-5 py-5 sm:px-6"><h2 className="font-semibold text-stone-900">กิจกรรมล่าสุด</h2><p className="mt-1 text-xs text-stone-500">ข้อมูลที่ตรวจสอบได้จาก stock movements</p></div>{movements.length === 0 ? <div className="flex min-h-52 flex-col items-center justify-center px-5 py-10 text-center"><Clock3 className="mb-3 size-8 text-stone-300" /><p className="text-sm font-medium text-stone-700">ยังไม่มีกิจกรรมสต็อก</p><p className="mt-1 max-w-xs text-xs leading-5 text-stone-400">เมื่อมีการตั้งยอด รับเข้า เบิกใช้ หรือปรับยอด รายการจะแสดงที่นี่</p></div> : <div className="divide-y divide-stone-100">{movements.map((movement) => { const delta = asNumber(movement.quantity_delta); return <div key={movement.id} className="px-5 py-3.5 sm:px-6"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="truncate text-sm font-medium text-stone-800">{movementLabels[movement.movement_type] ?? movement.movement_type} · {itemNames.get(movement.inventory_item_id) ?? "ไม่พบวัตถุดิบ"}</p><p className="mt-1 text-xs text-stone-400">{formatDate(movement.created_at)}{movement.note ? ` · ${movement.note}` : ""}</p></div><span className={`shrink-0 text-sm font-semibold ${delta !== null && delta >= 0 ? "text-emerald-700" : "text-rose-700"}`}>{delta !== null && delta >= 0 ? "+" : ""}{formatNumber(movement.quantity_delta)}</span></div></div>; })}</div>}</CardContent></Card></section>
    <section className="grid gap-5 lg:grid-cols-[1fr_1.2fr]"><Card className="rounded-2xl border-stone-200/80 bg-white shadow-[0_2px_12px_rgba(41,37,36,0.025)]"><CardContent className="p-5 sm:p-6"><div className="mb-4 flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-rose-50 text-rose-700"><Plus className="size-5" /></span><div><h2 className="font-semibold text-stone-900">ทางลัดการทำงาน</h2><p className="mt-1 text-xs text-stone-500">ไปยังงานที่ใช้บ่อย</p></div></div><div className="grid gap-2"><QuickAction href="/inventory" label="เพิ่มวัตถุดิบ" icon={Plus} /><QuickAction href="/products" label="เพิ่มสินค้า" icon={PackageCheck} /><QuickAction href="/categories" label="จัดการหมวดหมู่" icon={Tags} /><QuickAction href="/inventory" label="ดูคลังวัตถุดิบ" icon={Boxes} /></div></CardContent></Card><Card className="rounded-2xl border-0 bg-[#7d243a] text-white shadow-[0_8px_24px_rgba(125,36,58,0.14)]"><CardContent className="flex h-full min-h-[260px] flex-col p-6"><div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-rose-200"><ChartNoAxesCombined className="size-4" /> ข้อมูลที่ควรรู้</div><h2 className="mt-5 max-w-lg text-2xl font-semibold leading-snug">ยังไม่แสดงยอดขาย รายรับ กำไร หรือต้นทุน</h2><p className="mt-2 max-w-xl text-sm leading-6 text-rose-100/75">ระบบจะแสดงเฉพาะข้อมูลที่มีอยู่จริงในฐานข้อมูล ขณะนี้ Dashboard จึงเน้นคลังวัตถุดิบ สินค้า และประวัติ stock movement</p><div className="mt-auto border-t border-white/10 pt-4 text-xs leading-5 text-rose-100/70">ยังไม่มี activity log สำหรับการเพิ่ม แก้ไข หรือลบหมวดหมู่ วัตถุดิบ และสินค้า หากต้องการ audit ครบถ้วน ควรเพิ่มตาราง audit_logs และบันทึกจาก Server Actions ในลำดับถัดไป</div></CardContent></Card></section>
  </div>;
}
