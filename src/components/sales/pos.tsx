"use client";

import { useActionState, useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import { Minus, Plus, Trash2, Receipt, Banknote, ArrowRightLeft } from "lucide-react";
import { recordSale } from "@/app/(dashboard)/sales-actions";
import type { SaleActionState } from "@/lib/validation/sales";

type Product = { id: string; sku: string; name: string; price: number | string };
type CartItem = Product & { quantity: number };
const input = "mt-1 w-full rounded-xl border border-[#e0e0e0] bg-[#fcfcfc] px-3 py-2.5 text-sm text-[#202020] outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#e0ecfc]";
const button = "inline-flex items-center justify-center gap-2 rounded-full bg-[#2563eb] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-50";
const money = (value: number | string) => Number(value).toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function SubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return <button className={`${button} w-full py-3 text-base`} disabled={disabled || pending}>{pending ? "กำลังบันทึก..." : "บันทึกการขาย"}</button>;
}

export function PosScreen({ products }: { products: Product[] }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [payment, setPayment] = useState<"cash" | "transfer">("cash");
  const [received, setReceived] = useState("");
  const [clientToken, setClientToken] = useState(() => crypto.randomUUID());
  const [state, action] = useActionState<SaleActionState, FormData>(recordSale, {});
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const total = useMemo(() => cart.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0), [cart]);
  const receivedAmount = payment === "transfer" ? total : Number(received || 0);
  const change = Math.max(0, receivedAmount - total);
  const canSubmit = cart.length > 0 && receivedAmount >= total && total > 0;

  function add(product: Product) { setCart((items) => items.some((item) => item.id === product.id) ? items.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item) : [...items, { ...product, quantity: 1 }]); }
  function update(id: string, delta: number) { setCart((items) => items.flatMap((item) => item.id !== id ? [item] : item.quantity + delta <= 0 ? [] : [{ ...item, quantity: item.quantity + delta }])); }
  function startNewSale() { setCart([]); setReceived(""); setClientToken(crypto.randomUUID()); }

  return <div className="mx-auto max-w-7xl space-y-7">
    <div><p className="text-[11px] font-medium tracking-[0.2em] text-[#838383]">POINT OF SALE</p><h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#202020]">ขายหน้าร้าน</h1><p className="mt-2 text-sm text-[#838383]">แตะสินค้า เพิ่มจำนวน แล้วรับชำระเงินจากลูกค้า</p></div>
    {state.success && <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"><div><p className="font-semibold">{state.success} · ใบเสร็จ {state.receipt_number}</p><p className="mt-1">ยอด {money(state.subtotal ?? total)} บาท · เงินทอน {money(state.change_amount ?? 0)} บาท{state.stock_status === "not_deducted_recipe_not_ready" && " · สูตรยังไม่พร้อม จึงยังไม่ตัดสต็อก"}</p></div><button type="button" onClick={startNewSale} className="rounded-full border border-emerald-300 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100">เริ่มรายการใหม่</button></div>}
    {state.error && <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{state.error}</div>}
    <div className="grid gap-6 xl:grid-cols-[1.35fr_0.85fr]">
      <section className="rounded-2xl border border-[#e0e0e0] bg-[#fcfcfc] p-5 md:p-6"><div className="mb-5 flex items-center justify-between"><div><h2 className="text-lg font-semibold text-[#202020]">สินค้าเปิดขาย</h2><p className="mt-1 text-sm text-[#838383]">เลือกสินค้าเพื่อเพิ่มลงรายการ</p></div><span className="rounded-full bg-[#e0ecfc] px-3 py-1 text-xs font-semibold text-[#2563eb]">{products.length} รายการ</span></div><div className="grid gap-3 sm:grid-cols-2">{products.map((product) => <button key={product.id} type="button" onClick={() => add(product)} className="group rounded-2xl border border-[#e0e0e0] p-4 text-left transition hover:border-[#2563eb] hover:bg-[#f8fbff]"><div className="flex items-start justify-between gap-3"><span className="rounded-md bg-[#f0f0f0] px-2 py-1 font-mono text-xs text-[#646464]">{product.sku}</span><Plus className="size-5 text-[#2563eb] transition group-hover:scale-110" /></div><p className="mt-5 font-semibold text-[#202020]">{product.name}</p><p className="mt-2 text-lg font-bold text-[#2563eb]">{money(product.price)} บาท</p></button>)}</div>{products.length === 0 && <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">ยังไม่มีสินค้าเปิดขาย</p>}</section>
      <section className="rounded-2xl border border-[#e0e0e0] bg-[#fcfcfc] p-5 md:p-6"><div className="mb-5 flex items-center justify-between"><div><h2 className="text-lg font-semibold text-[#202020]">รายการขาย</h2><p className="mt-1 text-sm text-[#838383]">{totalItems} รายการสินค้า</p></div><Receipt className="size-5 text-[#838383]" /></div>{cart.length === 0 ? <div className="grid min-h-52 place-items-center rounded-xl border border-dashed border-[#e0e0e0] text-center text-sm text-[#838383]">ยังไม่มีสินค้า<br />แตะสินค้าด้านซ้ายเพื่อเริ่มขาย</div> : <div className="space-y-3">{cart.map((item) => <div key={item.id} className="rounded-xl bg-[#f7f7f7] p-3"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="truncate text-sm font-semibold text-[#202020]">{item.name}</p><p className="mt-1 text-xs text-[#838383]">{item.sku} · {money(item.price)} บาท</p></div><button type="button" aria-label={`ลบ ${item.name}`} onClick={() => update(item.id, -item.quantity)} className="rounded-lg p-1.5 text-[#838383] hover:bg-red-50 hover:text-red-600"><Trash2 className="size-4" /></button></div><div className="mt-3 flex items-center justify-between"><div className="flex items-center gap-2"><button type="button" aria-label="ลดจำนวน" onClick={() => update(item.id, -1)} className="grid size-8 place-items-center rounded-full border border-[#e0e0e0] bg-white hover:border-[#2563eb]"><Minus className="size-4" /></button><span className="w-7 text-center text-sm font-semibold">{item.quantity}</span><button type="button" aria-label="เพิ่มจำนวน" onClick={() => update(item.id, 1)} className="grid size-8 place-items-center rounded-full border border-[#e0e0e0] bg-white hover:border-[#2563eb]"><Plus className="size-4" /></button></div><p className="font-semibold text-[#202020]">{money(Number(item.price) * item.quantity)} บาท</p></div></div>)}</div>}
        <div className="mt-5 border-t border-[#e0e0e0] pt-4"><div className="flex items-center justify-between text-sm text-[#646464]"><span>รวม {totalItems} ชิ้น</span><span className="text-2xl font-bold text-[#202020]">{money(total)} บาท</span></div><div className="mt-5 grid grid-cols-2 gap-2"><button type="button" onClick={() => setPayment("cash")} className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold ${payment === "cash" ? "border-[#2563eb] bg-[#e0ecfc] text-[#2563eb]" : "border-[#e0e0e0] text-[#646464]"}`}><Banknote className="size-4" />เงินสด</button><button type="button" onClick={() => setPayment("transfer")} className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold ${payment === "transfer" ? "border-[#2563eb] bg-[#e0ecfc] text-[#2563eb]" : "border-[#e0e0e0] text-[#646464]"}`}><ArrowRightLeft className="size-4" />เงินโอน</button></div>{payment === "cash" && <label className="mt-4 block text-sm font-medium text-[#646464]">ลูกค้าจ่ายเงิน<input className={input} type="number" min="0" step="0.01" value={received} onChange={(event) => setReceived(event.target.value)} placeholder="0.00" /><span className={`mt-2 block text-sm ${receivedAmount >= total ? "text-emerald-700" : "text-red-700"}`}>{receivedAmount >= total ? `เงินทอน ${money(change)} บาท` : `ขาดอีก ${money(total - receivedAmount)} บาท`}</span></label>}{payment === "transfer" && <p className="mt-4 rounded-xl bg-[#f0f0f0] p-3 text-sm text-[#646464]">ระบบจะบันทึกยอดโอนเท่ากับยอดขาย {money(total)} บาท</p>}
          <form action={action} className="mt-5"><input type="hidden" name="payload" value={JSON.stringify({ client_token: clientToken, payment_method: payment, amount_received: receivedAmount, items: cart.map((item) => ({ product_id: item.id, quantity: item.quantity })) })} /><SubmitButton disabled={!canSubmit} /></form><p className="mt-3 text-center text-xs text-[#838383]">เมื่อบันทึกแล้วจะไม่สามารถแก้ไขยอดขายย้อนหลังจากหน้านี้</p></div>
      </section>
    </div>
  </div>;
}
