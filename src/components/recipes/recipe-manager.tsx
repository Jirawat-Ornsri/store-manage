"use client";

import { useEffect, useMemo, useState, useActionState, type FormEvent, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { ChefHat, CircleAlert, Edit3, Plus, Search, Trash2, X } from "lucide-react";
import { mutateRecipeItem, type ActionState } from "@/app/(dashboard)/catalog-actions";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

type Product = { id: string; sku: string; name: string; price: number | string; is_active: boolean };
type InventoryItem = { id: string; name: string; unit: string | null; is_active: boolean };
type RecipeItem = { id: string; product_id: string; inventory_item_id: string; quantity: number | string; unit: string; is_optional: boolean; note: string | null };
type RecipeStatus = "none" | "incomplete" | "ready";

const inputClass = "mt-1 w-full rounded-md border border-[#e0e0e0] bg-[#fcfcfc] px-3 py-2.5 text-sm text-[#202020] outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#e0ecfc]";

function number(value: number | string) { return Number(value); }
function price(value: number | string) { return number(value).toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

function getStatus(recipeItems: RecipeItem[], inventory: Map<string, InventoryItem>): { status: RecipeStatus; reasons: string[] } {
  if (recipeItems.length === 0) return { status: "none", reasons: ["ยังไม่มีวัตถุดิบในสูตร"] };
  const reasons = recipeItems.flatMap((item) => {
    const inventoryItem = inventory.get(item.inventory_item_id);
    const itemReasons: string[] = [];
    if (!inventoryItem) itemReasons.push("ไม่พบวัตถุดิบในคลัง");
    else {
      if (!inventoryItem.is_active) itemReasons.push("วัตถุดิบปิดใช้งาน");
      if (!inventoryItem.unit) itemReasons.push("วัตถุดิบยังไม่มีหน่วย");
      else if (inventoryItem.unit !== item.unit) itemReasons.push("หน่วยไม่ตรงกับคลัง");
    }
    if (!Number.isFinite(number(item.quantity)) || number(item.quantity) <= 0) itemReasons.push("ปริมาณต้องมากกว่า 0");
    return itemReasons;
  });
  return reasons.length > 0 ? { status: "incomplete", reasons: [...new Set(reasons)] } : { status: "ready", reasons: [] };
}

function StatusBadge({ status }: { status: RecipeStatus }) {
  const config = {
    none: { label: "ยังไม่มีสูตร", className: "bg-stone-100 text-stone-600" },
    incomplete: { label: "ยังไม่สมบูรณ์", className: "bg-amber-50 text-amber-700" },
    ready: { label: "พร้อมใช้งาน", className: "bg-emerald-50 text-emerald-700" },
  }[status];
  return <Badge className={config.className}>{config.label}</Badge>;
}

function Feedback({ state }: { state: ActionState }) {
  if (!state.error && !state.success) return null;
  return <p role={state.error ? "alert" : "status"} className={`text-sm leading-5 ${state.error ? "text-red-700" : "text-emerald-700"}`}>{state.error ?? state.success}</p>;
}

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#2563eb] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_4px_10px_rgba(0,0,0,0.05)] transition hover:bg-[#1d4ed8] disabled:opacity-50">{pending ? "กำลังบันทึก..." : label}</button>;
}

function RecipeItemForm({ productId, inventoryItems, usedInventoryItemIds, item, onClose }: { productId: string; inventoryItems: InventoryItem[]; usedInventoryItemIds: Set<string>; item?: RecipeItem; onClose: () => void }) {
  const [state, action] = useActionState(mutateRecipeItem, {});
  const [selectedId, setSelectedId] = useState(item?.inventory_item_id ?? "");
  const selected = inventoryItems.find((inventoryItem) => inventoryItem.id === selectedId);
  useEffect(() => { if (state.success) onClose(); }, [state.success, onClose]);
  const options = inventoryItems.filter((inventoryItem) => (inventoryItem.is_active && inventoryItem.unit && (!usedInventoryItemIds.has(inventoryItem.id) || inventoryItem.id === item?.inventory_item_id)) || inventoryItem.id === item?.inventory_item_id);

  return <form action={action} className="space-y-4"><input type="hidden" name="id" value={item?.id ?? ""} /><input type="hidden" name="product_id" value={productId} /><input type="hidden" name="unit" value={selected?.unit ?? item?.unit ?? ""} />
    <label className="block text-sm font-medium text-stone-700">วัตถุดิบ<select name="inventory_item_id" required value={selectedId} onChange={(event) => setSelectedId(event.target.value)} className={inputClass}><option value="" disabled>เลือกวัตถุดิบจากคลัง</option>{options.map((inventoryItem) => <option key={inventoryItem.id} value={inventoryItem.id}>{inventoryItem.name}{inventoryItem.unit ? ` (${inventoryItem.unit})` : " (ยังไม่มีหน่วย)"}{!inventoryItem.is_active ? " · ปิดใช้งาน" : ""}</option>)}</select></label>
    {options.length === 0 && <p className="-mt-2 text-xs leading-5 text-amber-700">ยังไม่มีวัตถุดิบที่พร้อมใช้ในสูตร วัตถุดิบต้อง active และมีหน่วยก่อน</p>}
    {selected && <p className="-mt-2 text-xs text-stone-500">หน่วยตามคลัง: <strong className="text-stone-700">{selected.unit}</strong> · ระบบจะไม่อนุญาตให้ใช้หน่วยอื่น</p>}
    <div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-medium text-stone-700">ปริมาณต่อ 1 {"หน่วยสินค้า"}<input name="quantity" type="number" min="0.0001" step="0.0001" required defaultValue={item?.quantity ?? ""} className={inputClass} /></label><label className="block text-sm font-medium text-stone-700">ประเภท<select name="is_optional" defaultValue={String(item?.is_optional ?? false)} className={inputClass}><option value="false">Required · ต้องใช้</option><option value="true">Optional · เลือกใส่ได้</option></select></label></div>
    <label className="block text-sm font-medium text-stone-700">หมายเหตุ<span className="ml-1 font-normal text-stone-400">(ถ้ามี)</span><textarea name="note" maxLength={500} defaultValue={item?.note ?? ""} rows={3} className={inputClass} placeholder="เช่น ใช้สำหรับขนาดแก้วใหญ่" /></label>
    <div className="flex flex-wrap items-center justify-end gap-3 border-t border-stone-100 pt-4"><Feedback state={state} /><button type="button" onClick={onClose} className="rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-medium text-stone-600 hover:bg-stone-50">ยกเลิก</button><SubmitButton label={item ? "บันทึกการแก้ไข" : "เพิ่มวัตถุดิบ"} /></div>
  </form>;
}

function DeleteRecipeItemForm({ productId, item, onDone }: { productId: string; item: RecipeItem; onDone: () => void }) {
  const [state, action] = useActionState(mutateRecipeItem, {});
  useEffect(() => { if (state.success) onDone(); }, [state.success, onDone]);
  const onSubmit = (event: FormEvent<HTMLFormElement>) => { if (!window.confirm("ต้องการลบวัตถุดิบนี้ออกจากสูตรใช่หรือไม่?")) event.preventDefault(); };
  return <form action={action} onSubmit={onSubmit}><input type="hidden" name="intent" value="delete" /><input type="hidden" name="id" value={item.id} /><input type="hidden" name="product_id" value={productId} /><button type="submit" aria-label="ลบวัตถุดิบจากสูตร" disabled={state.success !== undefined} className="rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"><Trash2 className="size-4" /></button>{state.error && <span role="alert" className="ml-2 text-xs text-red-700">{state.error}</span>}</form>;
}

function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return <div className="fixed inset-0 z-50 grid place-items-center bg-stone-950/40 p-4" role="dialog" aria-modal="true" aria-label={title}><button type="button" aria-label="ปิดหน้าต่าง" className="absolute inset-0 cursor-default" onClick={onClose} /><div className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"><div className="mb-5 flex items-center justify-between gap-4"><h2 className="text-lg font-semibold text-stone-900">{title}</h2><button type="button" onClick={onClose} aria-label="ปิด" className="rounded-lg p-2 text-stone-400 hover:bg-stone-100 hover:text-stone-700"><X className="size-5" /></button></div>{children}</div></div>;
}

export function RecipeManager({ products, inventoryItems, recipeItems, dataError }: { products: Product[]; inventoryItems: InventoryItem[]; recipeItems: RecipeItem[]; dataError?: string | null }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | RecipeStatus>("all");
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<RecipeItem | undefined>();
  const [formOpen, setFormOpen] = useState(false);
  const inventoryMap = useMemo(() => new Map(inventoryItems.map((item) => [item.id, item])), [inventoryItems]);
  const recipeByProduct = useMemo(() => new Map(products.map((product) => [product.id, recipeItems.filter((item) => item.product_id === product.id)])), [products, recipeItems]);
  const selectedProduct = products.find((product) => product.id === selectedProductId);
  const selectedRecipe = selectedProductId ? recipeByProduct.get(selectedProductId) ?? [] : [];
  const filteredProducts = products.filter((product) => {
    const status = getStatus(recipeByProduct.get(product.id) ?? [], inventoryMap).status;
    const matchesQuery = `${product.name} ${product.sku}`.toLowerCase().includes(query.trim().toLowerCase());
    return matchesQuery && (statusFilter === "all" || status === statusFilter);
  });

  const openAdd = () => { setEditingItem(undefined); setFormOpen(true); };
  const closeForm = () => { setFormOpen(false); setEditingItem(undefined); };
  const closeDetails = () => { setSelectedProductId(null); closeForm(); };

  return <div className="space-y-6">{dataError && <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">อ่านข้อมูลสูตรไม่สำเร็จ: {dataError}</div>}
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><h1 className="text-3xl font-semibold tracking-tight text-stone-900">สูตรสินค้า</h1><p className="mt-2 text-sm text-stone-500">กำหนดวัตถุดิบและปริมาณต่อหนึ่งหน่วยสินค้า โดยไม่กระทบสต็อก</p></div><div className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-800">ยังไม่มีการสร้างสูตรตัวอย่าง</div></div>
    <div className="flex flex-col gap-3 rounded-2xl border border-stone-200/80 bg-white p-4 shadow-[0_2px_12px_rgba(41,37,36,0.025)] sm:flex-row"><label className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-stone-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} className="w-full rounded-xl border border-stone-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100" placeholder="ค้นหาชื่อสินค้าหรือ SKU" aria-label="ค้นหาสูตรสินค้า" /></label><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as "all" | RecipeStatus)} className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm text-stone-700 outline-none focus:border-rose-400" aria-label="กรองสถานะสูตร"><option value="all">ทุกสถานะ</option><option value="none">ยังไม่มีสูตร</option><option value="incomplete">ยังไม่สมบูรณ์</option><option value="ready">พร้อมใช้งาน</option></select></div>
    {filteredProducts.length === 0 ? <Card className="rounded-2xl border-dashed border-stone-300 bg-white"><CardContent className="flex min-h-64 flex-col items-center justify-center px-5 text-center"><ChefHat className="mb-3 size-9 text-stone-300" /><p className="text-sm font-medium text-stone-700">{products.length === 0 ? "ยังไม่มีสินค้าในระบบ" : "ไม่พบสินค้าที่ตรงกับตัวกรอง"}</p><p className="mt-1 text-xs text-stone-400">{products.length === 0 ? "เพิ่มสินค้าก่อนจึงจะกำหนดสูตรได้" : "ลองเปลี่ยนคำค้นหาหรือสถานะ"}</p></CardContent></Card> : <div className="grid gap-4 lg:grid-cols-2">{filteredProducts.map((product) => { const items = recipeByProduct.get(product.id) ?? []; const result = getStatus(items, inventoryMap); return <Card key={product.id} className="rounded-2xl border-stone-200/80 bg-white shadow-[0_2px_12px_rgba(41,37,36,0.025)]"><CardContent className="p-5"><div className="flex items-start justify-between gap-4"><div className="min-w-0"><p className="truncate text-base font-semibold text-stone-900">{product.name}</p><p className="mt-1 text-xs text-stone-500">SKU: {product.sku} · ราคาขาย {price(product.price)} บาท</p></div><StatusBadge status={result.status} /></div><div className="mt-5 flex items-center justify-between border-t border-stone-100 pt-4"><span className="text-sm text-stone-500">วัตถุดิบในสูตร <strong className="text-stone-800">{items.length}</strong> รายการ</span><button type="button" onClick={() => setSelectedProductId(product.id)} className="inline-flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100">จัดการสูตร <Edit3 className="size-4" /></button></div>{result.status === "incomplete" && <p className="mt-3 flex items-start gap-1.5 text-xs leading-5 text-amber-700"><CircleAlert className="mt-0.5 size-3.5 shrink-0" />{result.reasons.join(" · ")}</p>}</CardContent></Card>; })}</div>}
    {selectedProduct && <Modal title={`จัดการสูตร · ${selectedProduct.name}`} onClose={closeDetails}><div className="mb-5 rounded-xl bg-stone-50 p-3 text-sm text-stone-600"><span className="font-medium text-stone-800">{selectedProduct.sku}</span> · ราคาขาย {price(selectedProduct.price)} บาท</div><div className="space-y-3">{selectedRecipe.length === 0 ? <div className="rounded-xl border border-dashed border-stone-300 px-4 py-8 text-center"><ChefHat className="mx-auto mb-2 size-7 text-stone-300" /><p className="text-sm font-medium text-stone-700">ยังไม่มีวัตถุดิบในสูตร</p><p className="mt-1 text-xs text-stone-400">เพิ่มวัตถุดิบจากคลังที่มีหน่วยและยัง active</p></div> : selectedRecipe.map((item) => <div key={item.id} className="flex items-start justify-between gap-3 rounded-xl border border-stone-200 p-3"><div className="min-w-0"><p className="truncate text-sm font-medium text-stone-800">{inventoryMap.get(item.inventory_item_id)?.name ?? "ไม่พบวัตถุดิบ"}</p><p className="mt-1 text-xs text-stone-500">{item.quantity} {item.unit} · {item.is_optional ? "Optional" : "Required"}{item.note ? ` · ${item.note}` : ""}</p></div><div className="flex shrink-0 items-center gap-1"><button type="button" onClick={() => { setEditingItem(item); setFormOpen(true); }} aria-label="แก้ไขวัตถุดิบในสูตร" className="rounded-lg p-2 text-stone-400 hover:bg-stone-100 hover:text-stone-700"><Edit3 className="size-4" /></button><DeleteRecipeItemForm productId={selectedProduct.id} item={item} onDone={() => undefined} /></div></div>)}</div><div className="mt-5 flex items-center justify-between border-t border-stone-100 pt-4"><div className="text-xs text-stone-500">สถานะ: <StatusBadge status={getStatus(selectedRecipe, inventoryMap).status} /></div><button type="button" onClick={openAdd} className="inline-flex items-center gap-2 rounded-xl bg-rose-700 px-3 py-2.5 text-sm font-semibold text-white hover:bg-rose-800"><Plus className="size-4" /> เพิ่มวัตถุดิบ</button></div></Modal>}
    {selectedProduct && formOpen && <Modal title={editingItem ? "แก้ไขวัตถุดิบในสูตร" : "เพิ่มวัตถุดิบในสูตร"} onClose={closeForm}><RecipeItemForm productId={selectedProduct.id} inventoryItems={inventoryItems} usedInventoryItemIds={new Set(selectedRecipe.map((item) => item.inventory_item_id))} item={editingItem} onClose={closeForm} /></Modal>}
  </div>;
}
