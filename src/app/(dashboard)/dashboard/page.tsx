import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowDownRight, ArrowRight, Boxes, ChartNoAxesCombined, ChefHat, Clock3, PackageCheck, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "ภาพรวม" };

type InventoryItem = { id: string; name: string; category_id: string; unit: string | null; current_stock: number | string | null; min_stock: number | string | null; is_active: boolean; updated_at: string };
type Category = { id: string; name: string };
type Product = { id: string; is_active: boolean };
type Movement = { id: string; inventory_item_id: string; quantity_delta: number | string; movement_type: string; note: string | null; created_at: string };
type RecipeItem = { product_id: string; inventory_item_id: string; unit: string; quantity: number | string };
type RecipeSetting = { product_id: string; required_topping_portions: number | string };
type ToppingOption = { product_id: string; inventory_item_id: string; is_active: boolean };
type PackagingItem = { product_id: string; inventory_item_id: string; unit: string; quantity: number | string };
type Sale = { subtotal: number | string; total_cost: number | string | null; gross_profit: number | string | null; cost_status: string; payment_method: string; stock_status: string; sold_at: string };

const movementLabels: Record<string, string> = { opening_balance: "ตั้งยอดเริ่มต้น", purchase: "รับเข้า", usage: "เบิกใช้", waste: "บันทึกของเสีย", adjustment: "ปรับยอด" };

function asNumber(value: number | string | null) { if (value === null || value === "") return null; const number = Number(value); return Number.isFinite(number) ? number : null; }
function formatNumber(value: number | string | null) { const number = asNumber(value); return number === null ? "—" : number.toLocaleString("th-TH", { maximumFractionDigits: 3 }); }
function formatDate(value: string) { return new Date(value).toLocaleString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "medium", timeStyle: "short" }); }
function startOfBangkokDay() { const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date()); return new Date(`${day}T00:00:00+07:00`).toISOString(); }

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
  const [categoriesResult, inventoryResult, productsResult, movementsResult, recipeResult, settingsResult, toppingsResult, packagingResult, salesResult] = await Promise.all([
    supabase.from("categories").select("id,name"),
    supabase.from("inventory_items").select("id,name,category_id,unit,current_stock,min_stock,is_active,updated_at").order("updated_at", { ascending: false }),
    supabase.from("products").select("id,is_active"),
    supabase.from("stock_movements").select("id,inventory_item_id,quantity_delta,movement_type,note,created_at").order("created_at", { ascending: false }).limit(6),
    supabase.from("recipe_items").select("product_id,inventory_item_id,unit,quantity"),
    supabase.from("product_recipe_settings").select("product_id,required_topping_portions"),
    supabase.from("topping_options").select("product_id,inventory_item_id,is_active"),
    supabase.from("packaging_recipe_items").select("product_id,inventory_item_id,unit,quantity"),
    supabase.from("sales").select("subtotal,total_cost,gross_profit,cost_status,payment_method,stock_status,sold_at").gte("sold_at", startOfBangkokDay()).order("sold_at", { ascending: false }).limit(1000),
  ]);
  const errors = [categoriesResult.error, inventoryResult.error, productsResult.error, movementsResult.error, recipeResult.error, settingsResult.error, toppingsResult.error, packagingResult.error, salesResult.error].filter(Boolean);
  const categories = (categoriesResult.data ?? []) as Category[];
  const inventory = (inventoryResult.data ?? []) as InventoryItem[];
  const products = (productsResult.data ?? []) as Product[];
  const movements = (movementsResult.data ?? []) as Movement[];
  const recipeItems = (recipeResult.data ?? []) as RecipeItem[];
  const recipeSettings = (settingsResult.data ?? []) as RecipeSetting[];
  const toppingOptions = (toppingsResult.data ?? []) as ToppingOption[];
  const packagingItems = (packagingResult.data ?? []) as PackagingItem[];
  const sales = (salesResult.data ?? []) as Sale[];
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
  const itemNames = new Map(inventory.map((item) => [item.id, item.name]));
  const itemUnits = new Map(inventory.map((item) => [item.id, item.unit]));
  const lowStockEligibleItems = inventory.filter((item) => item.unit?.trim() && asNumber(item.current_stock) !== null && asNumber(item.min_stock) !== null);
  const lowStockCount = lowStockEligibleItems.filter((item) => asNumber(item.current_stock)! <= asNumber(item.min_stock)!).length;
  const hasLowStockConfiguration = lowStockEligibleItems.length > 0;
  const inventoryMap = new Map(inventory.map((item) => [item.id, item]));
  const settingsMap = new Map(recipeSettings.map((setting) => [setting.product_id, Number(setting.required_topping_portions)]));
  const readyProducts = products.filter((product) => {
    const base = recipeItems.filter((item) => item.product_id === product.id);
    const baseReady = base.length > 0 && base.every((item) => { const inventoryItem = inventoryMap.get(item.inventory_item_id); return Boolean(inventoryItem?.is_active && inventoryItem.unit && inventoryItem.unit === item.unit && Number(item.quantity) > 0); });
    const requiredToppings = settingsMap.get(product.id) ?? 0;
    const toppingsReady = requiredToppings === 0 || toppingOptions.some((item) => item.product_id === product.id && item.is_active && inventoryMap.get(item.inventory_item_id)?.is_active);
    const packaging = packagingItems.filter((item) => item.product_id === product.id);
    const packagingReady = packaging.length > 0 && packaging.every((item) => { const inventoryItem = inventoryMap.get(item.inventory_item_id); return Boolean(inventoryItem?.is_active && inventoryItem.unit && inventoryItem.unit === item.unit && Number(item.quantity) > 0); });
    return product.is_active && baseReady && toppingsReady && packagingReady;
  });
  const salesTotal = sales.reduce((sum, sale) => sum + Number(sale.subtotal), 0);
  const cashTotal = sales.filter((sale) => sale.payment_method === "cash").reduce((sum, sale) => sum + Number(sale.subtotal), 0);
  const transferTotal = sales.filter((sale) => sale.payment_method === "transfer").reduce((sum, sale) => sum + Number(sale.subtotal), 0);
  const notDeductedSales = sales.filter((sale) => sale.stock_status !== "deducted").length;
  const costReadySales = sales.filter((sale) => sale.cost_status === "calculated" && sale.total_cost !== null && sale.gross_profit !== null);
  const costTotal = costReadySales.reduce((sum, sale) => sum + Number(sale.total_cost), 0);
  const profitTotal = costReadySales.reduce((sum, sale) => sum + Number(sale.gross_profit), 0);
  const missingCostSales = sales.length - costReadySales.length;
  const recipeTablesAvailable = !recipeResult.error && !settingsResult.error && !toppingsResult.error && !packagingResult.error;
  const salesTableAvailable = !salesResult.error;

  return <div className="mx-auto max-w-7xl space-y-7">
    <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><div className="mb-3 flex items-center gap-2 text-sm font-medium text-rose-700"><span className="size-2 rounded-full bg-rose-500" /> พื้นที่จัดการร้านของคุณ</div><h1 className="text-3xl font-semibold tracking-tight text-stone-900">ภาพรวมร้าน</h1><p className="mt-2 text-sm text-stone-500">ดูข้อมูลคลัง สินค้า และสิ่งที่ควรจัดการต่อได้จากที่เดียว</p></div><Badge variant="outline" className="w-fit gap-2 rounded-full border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700"><span className="size-1.5 rounded-full bg-emerald-500" /> ข้อมูลจากฐานข้อมูลจริง</Badge></section>
    {errors.length > 0 && <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">อ่านข้อมูล Dashboard ได้บางส่วนไม่สำเร็จ: {errors[0]?.message ?? "เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ"} ตรวจสอบ migration, RLS และสิทธิ์บัญชีใน Supabase</div>}
    <section aria-label="สรุปข้อมูลร้าน" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="รายการวัตถุดิบทั้งหมด" value={inventory.length.toLocaleString("th-TH")} detail="รวมรายการที่เปิดและปิดใช้งาน" icon={Boxes} /><StatCard label="สต็อกต่ำกว่าขั้นต่ำ" value={hasLowStockConfiguration ? lowStockCount.toLocaleString("th-TH") : "—"} detail={hasLowStockConfiguration ? "เฉพาะรายการที่มีหน่วยและจุดเตือนครบ" : "ยังไม่มีรายการที่กำหนดหน่วยและจุดเตือนครบ"} icon={ArrowDownRight} tone="amber" /><StatCard label="สินค้าที่เปิดขาย" value={products.filter((product) => product.is_active).length.toLocaleString("th-TH")} detail="สินค้าที่มีสถานะใช้งาน" icon={PackageCheck} tone="emerald" /><StatCard label="สูตรที่พร้อมใช้งาน" value={recipeTablesAvailable ? readyProducts.length.toLocaleString("th-TH") : "—"} detail={recipeTablesAvailable ? `จากสินค้าที่เปิดขาย ${products.filter((product) => product.is_active).length} รายการ · ตรวจ Base/Toppings/Packaging` : "ยังไม่มีตารางสูตรครบในฐานข้อมูล"} icon={ChefHat} tone="violet" /></section>
    <section className="grid gap-5 xl:grid-cols-[1.35fr_1fr]"><Card className="gap-0 rounded-2xl border-stone-200/80 bg-white py-0 shadow-[0_2px_12px_rgba(41,37,36,0.025)]"><CardContent className="p-0"><div className="flex items-center justify-between border-b border-stone-100 px-5 py-5 sm:px-6"><div><h2 className="font-semibold text-stone-900">สต็อกคงเหลือ</h2><p className="mt-1 text-xs text-stone-500">วัตถุดิบและบรรจุภัณฑ์ทั้งหมด</p></div><Link href="/inventory" className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 hover:text-rose-800">จัดการคลัง <ArrowRight className="size-3.5" /></Link></div>{inventory.length === 0 ? <div className="flex min-h-52 flex-col items-center justify-center px-5 py-10 text-center"><Boxes className="mb-3 size-8 text-stone-300" /><p className="text-sm font-medium text-stone-700">ยังไม่มีรายการวัตถุดิบ</p><p className="mt-1 text-xs text-stone-400">เพิ่มรายการแรกเพื่อเริ่มจัดการคลัง</p></div> : <div className="max-h-[430px] divide-y divide-stone-100 overflow-y-auto">{inventory.map((item) => { const current = asNumber(item.current_stock); const minimum = asNumber(item.min_stock); const isLow = current !== null && minimum !== null && current <= minimum; return <div key={item.id} className="flex items-center justify-between gap-4 px-5 py-3.5 sm:px-6"><div className="min-w-0"><p className="truncate text-sm font-medium text-stone-800">{item.name}</p><p className="mt-1 truncate text-xs text-stone-400">{categoryNames.get(item.category_id) ?? "ไม่พบหมวดหมู่"} · {item.is_active ? "ใช้งาน" : "ปิดใช้งาน"}</p></div><div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className={`text-sm font-semibold ${isLow ? "text-amber-700" : "text-stone-800"}`}>{formatNumber(item.current_stock)} <span className="text-xs font-normal text-stone-500">{item.unit ?? "หน่วย"}</span></p>{isLow && <p className="text-[11px] text-amber-700">ต่ำกว่าขั้นต่ำ {formatNumber(item.min_stock)}</p>}</div><Badge className={isLow ? "bg-amber-50 text-amber-700 hover:bg-amber-50" : "bg-emerald-50 text-emerald-700 hover:bg-emerald-50"}>{isLow ? "ใกล้หมด" : current === null ? "ยังไม่ตั้งยอด" : "ปกติ"}</Badge></div></div>; })}</div>}</CardContent></Card>
      <Card className="gap-0 rounded-2xl border-stone-200/80 bg-white py-0 shadow-[0_2px_12px_rgba(41,37,36,0.025)]"><CardContent className="p-0"><div className="border-b border-stone-100 px-5 py-5 sm:px-6"><h2 className="font-semibold text-stone-900">กิจกรรมล่าสุด</h2><p className="mt-1 text-xs text-stone-500">ข้อมูลที่ตรวจสอบได้จาก stock movements</p></div>{movements.length === 0 ? <div className="flex min-h-52 flex-col items-center justify-center px-5 py-10 text-center"><Clock3 className="mb-3 size-8 text-stone-300" /><p className="text-sm font-medium text-stone-700">ยังไม่มีกิจกรรมสต็อก</p><p className="mt-1 max-w-xs text-xs leading-5 text-stone-400">เมื่อมีการตั้งยอด รับเข้า เบิกใช้ หรือปรับยอด รายการจะแสดงที่นี่</p></div> : <div className="divide-y divide-stone-100">{movements.map((movement) => { const delta = asNumber(movement.quantity_delta); const unit = itemUnits.get(movement.inventory_item_id) ?? "หน่วย"; return <div key={movement.id} className="px-5 py-3.5 sm:px-6"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="truncate text-sm font-medium text-stone-800">{movementLabels[movement.movement_type] ?? movement.movement_type} · {itemNames.get(movement.inventory_item_id) ?? "ไม่พบวัตถุดิบ"}</p><p className="mt-1 text-xs text-stone-400">{formatDate(movement.created_at)}{movement.note ? ` · ${movement.note}` : ""}</p></div><span className={`shrink-0 text-sm font-semibold ${delta !== null && delta >= 0 ? "text-emerald-700" : "text-rose-700"}`}>{delta !== null && delta >= 0 ? "+" : ""}{formatNumber(movement.quantity_delta)} <span className="text-xs font-normal text-stone-500">{unit}</span></span></div></div>; })}</div>}</CardContent></Card></section>
    <section className="grid gap-5 lg:grid-cols-[1fr_1.2fr]"><Card className="rounded-2xl border-stone-200/80 bg-white shadow-none"><CardContent className="p-5 sm:p-6"><div className="mb-4 flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-rose-50 text-rose-700"><Plus className="size-5" /></span><div><h2 className="font-semibold text-stone-900">ทางลัดการทำงาน</h2><p className="mt-1 text-xs text-stone-500">ไปยังงานที่ใช้บ่อย</p></div></div><div className="grid gap-2"><QuickAction href="/pos" label="เปิดหน้าขาย" icon={ChartNoAxesCombined} /><QuickAction href="/recipes" label="จัดการสูตรสินค้า" icon={ChefHat} /><QuickAction href="/inventory" label="เพิ่มวัตถุดิบ" icon={Plus} /><QuickAction href="/sales" label="ดูประวัติการขาย" icon={Clock3} /></div></CardContent></Card><Card className="rounded-2xl border-0 bg-[#202020] text-white shadow-none"><CardContent className="flex h-full min-h-[260px] flex-col p-6"><div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-blue-300"><ChartNoAxesCombined className="size-4" /> ยอดขายวันนี้</div>{salesTableAvailable ? <><div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4"><div><p className="text-xs text-white/60">จำนวนบิล</p><p className="mt-1 text-2xl font-semibold">{sales.length}</p></div><div><p className="text-xs text-white/60">ยอดขาย</p><p className="mt-1 text-2xl font-semibold">{salesTotal.toLocaleString("th-TH", { minimumFractionDigits: 2 })}</p></div><div><p className="text-xs text-white/60">เงินสด</p><p className="mt-1 text-lg font-semibold">{cashTotal.toLocaleString("th-TH", { minimumFractionDigits: 2 })}</p></div><div><p className="text-xs text-white/60">เงินโอน</p><p className="mt-1 text-lg font-semibold">{transferTotal.toLocaleString("th-TH", { minimumFractionDigits: 2 })}</p></div></div><div className="mt-5 grid gap-2 text-sm text-white/75 sm:grid-cols-2"><p>ต้นทุนขาย: <span className="font-semibold text-amber-300">{costReadySales.length > 0 ? `${costTotal.toLocaleString("th-TH", { minimumFractionDigits: 2 })} บาท` : "ยังไม่คำนวณ"}</span></p><p>กำไรขั้นต้น: <span className="font-semibold text-emerald-300">{costReadySales.length > 0 ? `${profitTotal.toLocaleString("th-TH", { minimumFractionDigits: 2 })} บาท` : "ยังไม่คำนวณ"}</span></p></div>{missingCostSales > 0 && <p className="mt-2 text-xs text-amber-300">มี {missingCostSales} บิลที่ยังไม่มีต้นทุน snapshot จึงยังไม่รวมในต้นทุน/กำไร</p>}{notDeductedSales > 0 && <p className="mt-2 text-xs text-amber-300">มี {notDeductedSales} รายการที่บันทึกขายแล้วแต่ยังไม่ตัดสต็อก เพราะสูตรหรือสต็อกยังไม่พร้อม</p>}</> : <p className="mt-5 text-sm leading-6 text-white/70">ยังไม่สามารถอ่านตาราง sales ได้ กรุณาตรวจ migration POS และสิทธิ์ RLS</p>}<div className="mt-auto border-t border-white/10 pt-4 text-xs leading-5 text-white/55">ยอดขายนี้คำนวณจากรายการในฐานข้อมูลจริงของวันนี้ ไม่สร้างยอดจำลอง</div></CardContent></Card></section>
  </div>;
}
