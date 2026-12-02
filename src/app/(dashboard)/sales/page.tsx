import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Search, ArrowLeft, ClipboardList } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

type SearchParams = Promise<{ receipt?: string; date?: string; payment?: "cash" | "transfer"; stock?: "deducted" | "not_deducted_recipe_not_ready" }>;
const money = (value: number | string) => Number(value).toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dateTime = (value: string) => new Date(value).toLocaleString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "medium", timeStyle: "short" });
const bangkokToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());

async function SalesContent({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const params = await searchParams;
  const selectedDate = params.date ?? bangkokToday();
  const supabase = await createClient();
  let query = supabase.from("sales").select("id,receipt_number,payment_method,subtotal,amount_received,change_amount,stock_status,sold_at").order("sold_at", { ascending: false }).limit(100);
  if (params.receipt?.trim()) query = query.ilike("receipt_number", `%${params.receipt.trim()}%`);
  const start = new Date(`${selectedDate}T00:00:00+07:00`);
  const end = new Date(start.getTime() + 86400000);
  query = query.gte("sold_at", start.toISOString()).lt("sold_at", end.toISOString());
  if (params.payment === "cash" || params.payment === "transfer") query = query.eq("payment_method", params.payment);
  if (params.stock === "deducted" || params.stock === "not_deducted_recipe_not_ready") query = query.eq("stock_status", params.stock);
  const { data: sales, error } = await query;
  const saleIds = (sales ?? []).map((sale) => sale.id);
  const { data: items } = saleIds.length ? await supabase.from("sale_items").select("sale_id,product_name,product_sku,quantity,unit_price,line_total,topping_selections").in("sale_id", saleIds) : { data: [] };
  const itemsBySale = new Map<string, typeof items>();
  for (const item of items ?? []) itemsBySale.set(item.sale_id, [...(itemsBySale.get(item.sale_id) ?? []), item]);
  return <div className="mx-auto max-w-7xl space-y-7"><div><Link href="/dashboard" className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-stone-500 hover:text-stone-900"><ArrowLeft className="size-4" />กลับภาพรวม</Link><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-[11px] font-medium tracking-[0.2em] text-[#838383]">SALES HISTORY</p><h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#202020]">ประวัติการขาย</h1><p className="mt-2 text-sm text-[#838383]">ค้นหาและตรวจสอบรายการขายย้อนหลัง</p></div><Link href="/pos" className="rounded-full bg-[#2563eb] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1d4ed8]">เปิดหน้าขาย</Link></div></div>
    <form className="grid gap-3 rounded-2xl border border-[#e0e0e0] bg-[#fcfcfc] p-4 md:grid-cols-[1.4fr_1fr_1fr_1fr_auto] md:items-end"><label className="text-xs font-medium text-stone-600">ค้นหาเลขที่ใบเสร็จ<input name="receipt" defaultValue={params.receipt} placeholder="เช่น RC-20261130" className="mt-1 w-full rounded-xl border border-[#e0e0e0] px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]" /></label><label className="text-xs font-medium text-stone-600">วันที่<input name="date" type="date" defaultValue={selectedDate} className="mt-1 w-full rounded-xl border border-[#e0e0e0] px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]" /></label><label className="text-xs font-medium text-stone-600">วิธีชำระ<select name="payment" defaultValue={params.payment ?? ""} className="mt-1 w-full rounded-xl border border-[#e0e0e0] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"><option value="">ทั้งหมด</option><option value="cash">เงินสด</option><option value="transfer">เงินโอน</option></select></label><label className="text-xs font-medium text-stone-600">สถานะสต็อก<select name="stock" defaultValue={params.stock ?? ""} className="mt-1 w-full rounded-xl border border-[#e0e0e0] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"><option value="">ทั้งหมด</option><option value="deducted">ตัดสต็อกแล้ว</option><option value="not_deducted_recipe_not_ready">ยังไม่ตัดสต็อก</option></select></label><div className="flex gap-2"><button className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#202020] px-4 py-2.5 text-sm font-semibold text-white"><Search className="size-4" />ค้นหา</button><Link href="/sales" className="inline-flex items-center justify-center rounded-full border border-[#e0e0e0] px-4 py-2.5 text-sm font-semibold text-stone-600 hover:bg-stone-50">ล้าง</Link></div></form>
    {error && <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">อ่านประวัติการขายไม่สำเร็จ: {error.message}</div>}
    <div className="space-y-3">{(sales ?? []).map((sale) => <details key={sale.id} className="rounded-2xl border border-[#e0e0e0] bg-[#fcfcfc] p-4"><summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3"><div><p className="font-semibold text-[#202020]">{sale.receipt_number}</p><p className="mt-1 text-xs text-[#838383]">{dateTime(sale.sold_at)} · {sale.payment_method === "cash" ? "เงินสด" : "เงินโอน"}</p></div><div className="text-right"><p className="font-bold text-[#202020]">{money(sale.subtotal)} บาท</p><p className={`mt-1 text-xs ${sale.stock_status === "deducted" ? "text-emerald-700" : "text-amber-700"}`}>{sale.stock_status === "deducted" ? "ตัดสต็อกแล้ว" : "ยังไม่ตัดสต็อก · สูตรไม่พร้อม"}</p></div></summary><div className="mt-4 border-t border-[#e0e0e0] pt-4"><div className="space-y-2">{(itemsBySale.get(sale.id) ?? []).map((item) => <div key={`${sale.id}-${item.product_sku}`} className="flex justify-between gap-3 text-sm"><span>{item.product_name} <span className="text-xs text-stone-500">({item.product_sku}) × {item.quantity}</span></span><span className="font-medium">{money(item.line_total)} บาท</span></div>)}</div><div className="mt-4 grid gap-2 border-t border-dashed border-[#e0e0e0] pt-3 text-sm text-stone-600 sm:grid-cols-3"><span>รับเงิน {money(sale.amount_received)} บาท</span><span>เงินทอน {money(sale.change_amount)} บาท</span><span>{sale.payment_method === "cash" ? "ชำระเงินสด" : "ชำระเงินโอน"}</span></div></div></details>)}{!error && (sales ?? []).length === 0 && <div className="grid min-h-56 place-items-center rounded-2xl border border-dashed border-[#e0e0e0] text-center text-sm text-[#838383]"><ClipboardList className="mb-2 size-8" />ยังไม่มีรายการขายที่ตรงกับการค้นหา</div>}</div>
  </div>;
}

export default function SalesPage(props: { searchParams: SearchParams }) {
  return <Suspense fallback={<div className="mx-auto max-w-7xl"><div className="h-9 w-56 animate-pulse rounded bg-stone-200" /><div className="mt-6 h-24 animate-pulse rounded-2xl bg-stone-100" /><div className="mt-4 h-72 animate-pulse rounded-2xl bg-stone-100" /><span className="sr-only">กำลังโหลดประวัติการขาย...</span></div>}><SalesContent {...props} /></Suspense>;
}
