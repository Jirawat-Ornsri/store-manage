"use client";

import { useEffect, useMemo, useState, useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { ChefHat, CircleAlert, Edit3, Plus, Search, Trash2, X } from "lucide-react";
import { mutatePackagingRecipeItem, mutateRecipeItem, mutateRecipeSettings, mutateToppingOption, type ActionState } from "@/app/(dashboard)/catalog-actions";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

type Product = { id: string; sku: string; name: string; price: number | string; is_active: boolean };
type Category = { id: string; name: string };
type InventoryItem = { id: string; name: string; category_id: string; unit: string | null; is_active: boolean };
type RecipeItem = { id: string; product_id: string; inventory_item_id: string; quantity: number | string; unit: string; is_optional: boolean; note: string | null };
type RecipeSetting = { product_id: string; required_topping_portions: number };
type ToppingOption = { id: string; product_id: string; inventory_item_id: string; portion_grams: number | string; is_active: boolean };
type PackagingItem = { id: string; product_id: string; inventory_item_id: string; quantity: number | string; unit: string; note: string | null };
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
  const [confirmOpen, setConfirmOpen] = useState(false);
  // Close the confirmation after the server action completes.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (state.success) { setConfirmOpen(false); onDone(); } }, [state.success, onDone]);
  return <>
    <form action={action}><input type="hidden" name="intent" value="delete" /><input type="hidden" name="id" value={item.id} /><input type="hidden" name="product_id" value={productId} /><button type="button" aria-label="ลบวัตถุดิบจากสูตร" disabled={state.success !== undefined} onClick={() => setConfirmOpen(true)} className="rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"><Trash2 className="size-4" /></button>{state.error && <span role="alert" className="ml-2 text-xs text-red-700">{state.error}</span>}</form>
    {confirmOpen && <Modal title="ยืนยันการลบ" onClose={() => setConfirmOpen(false)}><p className="text-sm leading-6 text-stone-600">ต้องการลบวัตถุดิบนี้ออกจากสูตรใช่หรือไม่?</p><div className="mt-5 flex justify-end gap-3"><button type="button" onClick={() => setConfirmOpen(false)} className="rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-medium text-stone-600 hover:bg-stone-50">ยกเลิก</button><form action={action}><input type="hidden" name="intent" value="delete" /><input type="hidden" name="id" value={item.id} /><input type="hidden" name="product_id" value={productId} /><button type="submit" className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700">ยืนยันการลบ</button></form></div></Modal>}
  </>;
}

function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return <div className="fixed inset-0 z-50 grid place-items-center bg-stone-950/40 p-4" role="dialog" aria-modal="true" aria-label={title}><button type="button" aria-label="ปิดหน้าต่าง" className="absolute inset-0 cursor-default" onClick={onClose} /><div className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"><div className="mb-5 flex items-center justify-between gap-4"><h2 className="text-lg font-semibold text-stone-900">{title}</h2><button type="button" onClick={onClose} aria-label="ปิด" className="rounded-lg p-2 text-stone-400 hover:bg-stone-100 hover:text-stone-700"><X className="size-5" /></button></div>{children}</div></div>;
}

function RecipeSettingsForm({ productId, setting }: { productId: string; setting?: RecipeSetting }) {
  const [state, action] = useActionState(mutateRecipeSettings, {});
  return <form action={action} className="rounded-xl border border-amber-100 bg-amber-50/60 p-4"><input type="hidden" name="product_id" value={productId} /><div className="flex flex-wrap items-end justify-between gap-3"><label className="text-sm font-medium text-stone-700">จำนวน topping portions ที่ต้องเลือก<input name="required_topping_portions" type="number" min="0" max="100" step="1" defaultValue={setting?.required_topping_portions ?? 0} className={`${inputClass} w-32`} /></label><button type="submit" className="rounded-full bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-800">บันทึกกติกา</button></div><p className="mt-2 text-xs leading-5 text-amber-800">กติกาปัจจุบัน: สินค้าจะต้องมีจำนวน portions ตามค่านี้ก่อนพร้อมใช้งาน</p><Feedback state={state} /></form>;
}

function ToppingOptionForm({ productId, inventoryItems, toppingCategoryId, usedIds, item, onClose }: { productId: string; inventoryItems: InventoryItem[]; toppingCategoryId?: string; usedIds: Set<string>; item?: ToppingOption; onClose: () => void }) {
  const [state, action] = useActionState(mutateToppingOption, {});
  const [selectedId, setSelectedId] = useState(item?.inventory_item_id ?? "");
  useEffect(() => { if (state.success) onClose(); }, [state.success, onClose]);
  const options = inventoryItems.filter((inventoryItem) => inventoryItem.category_id === toppingCategoryId && inventoryItem.is_active && (!usedIds.has(inventoryItem.id) || inventoryItem.id === item?.inventory_item_id));
  const selected = inventoryItems.find((inventoryItem) => inventoryItem.id === selectedId);
  return <form action={action} className="space-y-4"><input type="hidden" name="id" value={item?.id ?? ""} /><input type="hidden" name="product_id" value={productId} /><label className="block text-sm font-medium text-stone-700">ท็อปปิ้ง<select name="inventory_item_id" required value={selectedId} onChange={(event) => setSelectedId(event.target.value)} className={inputClass}><option value="" disabled>เลือกจาก Inventory</option>{options.map((option) => <option key={option.id} value={option.id}>{option.name} ({option.unit})</option>)}</select></label>{options.length === 0 && <p className="text-xs text-amber-700">ยังไม่มีท็อปปิ้งที่ active และยืนยันหน่วยเป็น g หรือ kg</p>}<label className="block text-sm font-medium text-stone-700">ปริมาณต่อ 1 portion (กรัม)<input name="portion_grams" type="number" min="0.0001" step="0.0001" required defaultValue={item?.portion_grams ?? 10} className={inputClass} /><span className="mt-1 block text-xs font-normal text-stone-500">ค่าเริ่มต้น 10 g และแก้ไขได้</span></label>{selected && <p className="text-xs text-stone-500">จัดเก็บเป็น {selected.unit === "kg" ? `${(Number(item?.portion_grams ?? 10) / 1000).toFixed(4)} kg` : `${Number(item?.portion_grams ?? 10)} g`} ตามหน่วย Inventory</p>}<label className="block text-sm font-medium text-stone-700">สถานะ<select name="is_active" defaultValue={String(item?.is_active ?? true)} className={inputClass}><option value="true">ใช้งาน</option><option value="false">ปิดใช้งาน</option></select></label><div className="flex flex-wrap items-center justify-end gap-3 border-t border-stone-100 pt-4"><Feedback state={state} /><button type="button" onClick={onClose} className="rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-medium text-stone-600">ยกเลิก</button><SubmitButton label={item ? "บันทึกการแก้ไข" : "เพิ่มท็อปปิ้ง"} /></div></form>;
}

function PackagingForm({ productId, inventoryItems, packagingCategoryId, usedIds, item, onClose }: { productId: string; inventoryItems: InventoryItem[]; packagingCategoryId?: string; usedIds: Set<string>; item?: PackagingItem; onClose: () => void }) {
  const [state, action] = useActionState(mutatePackagingRecipeItem, {});
  const [selectedId, setSelectedId] = useState(item?.inventory_item_id ?? "");
  useEffect(() => { if (state.success) onClose(); }, [state.success, onClose]);
  const options = inventoryItems.filter((inventoryItem) => inventoryItem.category_id === packagingCategoryId && inventoryItem.is_active && inventoryItem.unit && (!usedIds.has(inventoryItem.id) || inventoryItem.id === item?.inventory_item_id));
  const selected = inventoryItems.find((inventoryItem) => inventoryItem.id === selectedId);
  return <form action={action} className="space-y-4"><input type="hidden" name="id" value={item?.id ?? ""} /><input type="hidden" name="product_id" value={productId} /><input type="hidden" name="unit" value={selected?.unit ?? item?.unit ?? ""} /><label className="block text-sm font-medium text-stone-700">บรรจุภัณฑ์<select name="inventory_item_id" required value={selectedId} onChange={(event) => setSelectedId(event.target.value)} className={inputClass}><option value="" disabled>เลือกจาก Inventory</option>{options.map((option) => <option key={option.id} value={option.id}>{option.name} ({option.unit})</option>)}</select></label>{options.length === 0 && <p className="text-xs text-amber-700">ยังไม่มีบรรจุภัณฑ์ที่ active และมีหน่วยใน Inventory</p>}<label className="block text-sm font-medium text-stone-700">จำนวนใช้ต่อ 1 แก้ว<input name="quantity" type="number" min="0.0001" step="0.0001" required defaultValue={item?.quantity ?? 1} className={inputClass} /></label>{selected && <p className="text-xs text-stone-500">หน่วยตาม Inventory: {selected.unit}</p>}<label className="block text-sm font-medium text-stone-700">หมายเหตุ<textarea name="note" maxLength={500} rows={2} defaultValue={item?.note ?? ""} className={inputClass} /></label><div className="flex flex-wrap items-center justify-end gap-3 border-t border-stone-100 pt-4"><Feedback state={state} /><button type="button" onClick={onClose} className="rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-medium text-stone-600">ยกเลิก</button><SubmitButton label={item ? "บันทึกการแก้ไข" : "เพิ่มบรรจุภัณฑ์"} /></div></form>;
}

function ToppingDeleteForm({ productId, item }: { productId: string; item: ToppingOption }) {
  const [deleteState, deleteAction] = useActionState(mutateToppingOption, {});
  const [editState, editAction] = useActionState(mutateToppingOption, {});
  const [editing, setEditing] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  // Close after a successful save, while allowing the same row to be edited again.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (editState.success) setEditing(false); }, [editState]);
  if (editing) return <form action={editAction} className="flex items-center gap-2"><input type="hidden" name="id" value={item.id} /><input type="hidden" name="product_id" value={productId} /><input type="hidden" name="inventory_item_id" value={item.inventory_item_id} /><input type="hidden" name="is_active" value={String(item.is_active)} /><input name="portion_grams" defaultValue={item.portion_grams} type="number" min="0.0001" step="0.0001" className="w-24 rounded-lg border border-stone-200 px-2 py-1 text-xs" aria-label="ปริมาณต่อ portion" /><button className="rounded-lg bg-emerald-700 px-2 py-1 text-xs font-semibold text-white">บันทึก</button><button type="button" onClick={() => setEditing(false)} className="rounded-lg border border-stone-200 px-2 py-1 text-xs">ยกเลิก</button>{editState.error && <span role="alert" className="text-xs text-red-700">{editState.error}</span>}</form>;
  return <><div className="flex items-center gap-1"><button type="button" onClick={() => setEditing(true)} aria-label="แก้ไขท็อปปิ้ง" className="rounded-lg p-2 text-stone-400 hover:bg-stone-100 hover:text-stone-700"><Edit3 className="size-4" /></button><form action={deleteAction}><input type="hidden" name="intent" value="delete" /><input type="hidden" name="id" value={item.id} /><input type="hidden" name="product_id" value={productId} /><button type="button" aria-label="ลบท็อปปิ้ง" onClick={() => setConfirmOpen(true)} className="rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-red-700"><Trash2 className="size-4" /></button>{deleteState.error && <span role="alert" className="ml-2 text-xs text-red-700">{deleteState.error}</span>}</form></div>{confirmOpen && <Modal title="ยืนยันการลบ" onClose={() => setConfirmOpen(false)}><p className="text-sm leading-6 text-stone-600">ต้องการลบท็อปปิ้งนี้ออกจากสูตรใช่หรือไม่?</p><div className="mt-5 flex justify-end gap-3"><button type="button" onClick={() => setConfirmOpen(false)} className="rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-medium text-stone-600 hover:bg-stone-50">ยกเลิก</button><form action={deleteAction}><input type="hidden" name="intent" value="delete" /><input type="hidden" name="id" value={item.id} /><input type="hidden" name="product_id" value={productId} /><button type="submit" className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700">ยืนยันการลบ</button></form></div></Modal>}</>;
}

function PackagingDeleteForm({ productId, item }: { productId: string; item: PackagingItem }) {
  const [deleteState, deleteAction] = useActionState(mutatePackagingRecipeItem, {});
  const [editState, editAction] = useActionState(mutatePackagingRecipeItem, {});
  const [editing, setEditing] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  // Close after a successful save, while allowing the same row to be edited again.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (editState.success) setEditing(false); }, [editState]);
  if (editing) return <form action={editAction} className="flex items-center gap-2"><input type="hidden" name="id" value={item.id} /><input type="hidden" name="product_id" value={productId} /><input type="hidden" name="inventory_item_id" value={item.inventory_item_id} /><input type="hidden" name="unit" value={item.unit} /><input name="quantity" defaultValue={item.quantity} type="number" min="0.0001" step="0.0001" className="w-20 rounded-lg border border-stone-200 px-2 py-1 text-xs" aria-label="จำนวนบรรจุภัณฑ์" /><button className="rounded-lg bg-emerald-700 px-2 py-1 text-xs font-semibold text-white">บันทึก</button><button type="button" onClick={() => setEditing(false)} className="rounded-lg border border-stone-200 px-2 py-1 text-xs">ยกเลิก</button>{editState.error && <span role="alert" className="text-xs text-red-700">{editState.error}</span>}</form>;
  return <><div className="flex items-center gap-1"><button type="button" onClick={() => setEditing(true)} aria-label="แก้ไขบรรจุภัณฑ์" className="rounded-lg p-2 text-stone-400 hover:bg-stone-100 hover:text-stone-700"><Edit3 className="size-4" /></button><form action={deleteAction}><input type="hidden" name="intent" value="delete" /><input type="hidden" name="id" value={item.id} /><input type="hidden" name="product_id" value={productId} /><button type="button" aria-label="ลบบรรจุภัณฑ์" onClick={() => setConfirmOpen(true)} className="rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-red-700"><Trash2 className="size-4" /></button>{deleteState.error && <span role="alert" className="ml-2 text-xs text-red-700">{deleteState.error}</span>}</form></div>{confirmOpen && <Modal title="ยืนยันการลบ" onClose={() => setConfirmOpen(false)}><p className="text-sm leading-6 text-stone-600">ต้องการลบบรรจุภัณฑ์นี้ออกจากสูตรใช่หรือไม่?</p><div className="mt-5 flex justify-end gap-3"><button type="button" onClick={() => setConfirmOpen(false)} className="rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-medium text-stone-600 hover:bg-stone-50">ยกเลิก</button><form action={deleteAction}><input type="hidden" name="intent" value="delete" /><input type="hidden" name="id" value={item.id} /><input type="hidden" name="product_id" value={productId} /><button type="submit" className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700">ยืนยันการลบ</button></form></div></Modal>}</>;
}

export function RecipeManager({ products, categories, inventoryItems, recipeItems, recipeSettings, toppingOptions, packagingItems, dataError }: { products: Product[]; categories: Category[]; inventoryItems: InventoryItem[]; recipeItems: RecipeItem[]; recipeSettings: RecipeSetting[]; toppingOptions: ToppingOption[]; packagingItems: PackagingItem[]; dataError?: string | null }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | RecipeStatus>("all");
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<RecipeItem | undefined>();
  const [formOpen, setFormOpen] = useState(false);
  const [toppingFormOpen, setToppingFormOpen] = useState(false);
  const [editingTopping, setEditingTopping] = useState<ToppingOption | undefined>();
  const [packagingFormOpen, setPackagingFormOpen] = useState(false);
  const [editingPackaging, setEditingPackaging] = useState<PackagingItem | undefined>();
  const inventoryMap = useMemo(() => new Map(inventoryItems.map((item) => [item.id, item])), [inventoryItems]);
  const toppingCategoryId = categories.find((category) => category.name.trim() === "ท็อปปิ้ง")?.id;
  const packagingCategoryId = categories.find((category) => category.name.trim() === "บรรจุภัณฑ์")?.id;
  const recipeByProduct = useMemo(() => new Map(products.map((product) => [product.id, recipeItems.filter((item) => item.product_id === product.id)])), [products, recipeItems]);
  const selectedProduct = products.find((product) => product.id === selectedProductId);
  const selectedRecipe = selectedProductId ? recipeByProduct.get(selectedProductId) ?? [] : [];
  const selectedSetting = selectedProductId ? recipeSettings.find((setting) => setting.product_id === selectedProductId) : undefined;
  const selectedToppings = selectedProductId ? toppingOptions.filter((item) => item.product_id === selectedProductId) : [];
  const selectedPackaging = selectedProductId ? packagingItems.filter((item) => item.product_id === selectedProductId) : [];
  const filteredProducts = products.filter((product) => {
    const status = getStatus(recipeByProduct.get(product.id) ?? [], inventoryMap).status;
    const matchesQuery = `${product.name} ${product.sku}`.toLowerCase().includes(query.trim().toLowerCase());
    return matchesQuery && (statusFilter === "all" || status === statusFilter);
  });

  const openAdd = () => { setEditingItem(undefined); setFormOpen(true); };
  const closeForm = () => { setFormOpen(false); setEditingItem(undefined); };
  const closeDetails = () => { setSelectedProductId(null); closeForm(); setToppingFormOpen(false); setPackagingFormOpen(false); };

  return <div className="space-y-6">{dataError && <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">อ่านข้อมูลสูตรไม่สำเร็จ: {dataError}</div>}
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><h1 className="text-3xl font-semibold tracking-tight text-stone-900">สูตรสินค้า</h1><p className="mt-2 text-sm text-stone-500">กำหนดวัตถุดิบและปริมาณต่อหนึ่งหน่วยสินค้า โดยไม่กระทบสต็อก</p></div><div className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-800">ยังไม่มีการสร้างสูตรตัวอย่าง</div></div>
    <div className="flex flex-col gap-3 rounded-2xl border border-stone-200/80 bg-white p-4 shadow-[0_2px_12px_rgba(41,37,36,0.025)] sm:flex-row"><label className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-stone-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} className="w-full rounded-xl border border-stone-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100" placeholder="ค้นหาชื่อสินค้าหรือ SKU" aria-label="ค้นหาสูตรสินค้า" /></label><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as "all" | RecipeStatus)} className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm text-stone-700 outline-none focus:border-rose-400" aria-label="กรองสถานะสูตร"><option value="all">ทุกสถานะ</option><option value="none">ยังไม่มีสูตร</option><option value="incomplete">ยังไม่สมบูรณ์</option><option value="ready">พร้อมใช้งาน</option></select></div>
    {filteredProducts.length === 0 ? <Card className="rounded-2xl border-dashed border-stone-300 bg-white"><CardContent className="flex min-h-64 flex-col items-center justify-center px-5 text-center"><ChefHat className="mb-3 size-9 text-stone-300" /><p className="text-sm font-medium text-stone-700">{products.length === 0 ? "ยังไม่มีสินค้าในระบบ" : "ไม่พบสินค้าที่ตรงกับตัวกรอง"}</p><p className="mt-1 text-xs text-stone-400">{products.length === 0 ? "เพิ่มสินค้าก่อนจึงจะกำหนดสูตรได้" : "ลองเปลี่ยนคำค้นหาหรือสถานะ"}</p></CardContent></Card> : <div className="grid gap-4 lg:grid-cols-2">{filteredProducts.map((product) => { const items = recipeByProduct.get(product.id) ?? []; const result = getStatus(items, inventoryMap); return <Card key={product.id} className="rounded-2xl border-stone-200/80 bg-white shadow-[0_2px_12px_rgba(41,37,36,0.025)]"><CardContent className="p-5"><div className="flex items-start justify-between gap-4"><div className="min-w-0"><p className="truncate text-base font-semibold text-stone-900">{product.name}</p><p className="mt-1 text-xs text-stone-500">SKU: {product.sku} · ราคาขาย {price(product.price)} บาท</p></div><StatusBadge status={result.status} /></div><div className="mt-5 flex items-center justify-between border-t border-stone-100 pt-4"><span className="text-sm text-stone-500">วัตถุดิบในสูตร <strong className="text-stone-800">{items.length}</strong> รายการ</span><button type="button" onClick={() => setSelectedProductId(product.id)} className="inline-flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100">จัดการสูตร <Edit3 className="size-4" /></button></div>{result.status === "incomplete" && <p className="mt-3 flex items-start gap-1.5 text-xs leading-5 text-amber-700"><CircleAlert className="mt-0.5 size-3.5 shrink-0" />{result.reasons.join(" · ")}</p>}</CardContent></Card>; })}</div>}
    {selectedProduct && <Modal title={`จัดการสูตร · ${selectedProduct.name}`} onClose={closeDetails}><div className="mb-5 rounded-xl bg-stone-50 p-3 text-sm text-stone-600"><span className="font-medium text-stone-800">{selectedProduct.sku}</span> · ราคาขาย {price(selectedProduct.price)} บาท</div><div className="space-y-6"><section><h3 className="mb-3 text-base font-semibold text-stone-800">Base Recipe</h3><div className="space-y-3">{selectedRecipe.length === 0 ? <div className="rounded-xl border border-dashed border-stone-300 px-4 py-8 text-center"><ChefHat className="mx-auto mb-2 size-7 text-stone-300" /><p className="text-sm font-medium text-stone-700">ยังไม่ได้กำหนดสูตรพื้นฐาน</p><p className="mt-1 text-xs text-stone-400">ยังไม่สร้างปริมาณเองจนกว่าจะได้รับข้อมูลจริง</p></div> : selectedRecipe.map((item) => <div key={item.id} className="flex items-start justify-between gap-3 rounded-xl border border-stone-200 p-3"><div className="min-w-0"><p className="truncate text-sm font-medium text-stone-800">{inventoryMap.get(item.inventory_item_id)?.name ?? "ไม่พบวัตถุดิบ"}</p><p className="mt-1 text-xs text-stone-500">{item.quantity} {item.unit} · {item.is_optional ? "Optional" : "Required"}{item.note ? ` · ${item.note}` : ""}</p></div><div className="flex shrink-0 items-center gap-1"><button type="button" onClick={() => { setEditingItem(item); setFormOpen(true); }} aria-label="แก้ไขวัตถุดิบในสูตร" className="rounded-lg p-2 text-stone-400 hover:bg-stone-100 hover:text-stone-700"><Edit3 className="size-4" /></button><DeleteRecipeItemForm productId={selectedProduct.id} item={item} onDone={() => undefined} /></div></div>)}</div><div className="mt-4 flex items-center justify-between"><span className="text-xs text-stone-500">สถานะ: <StatusBadge status={getStatus(selectedRecipe, inventoryMap).status} /></span><button type="button" onClick={openAdd} className="inline-flex items-center gap-2 rounded-xl bg-rose-700 px-3 py-2.5 text-sm font-semibold text-white hover:bg-rose-800"><Plus className="size-4" /> เพิ่มวัตถุดิบ</button></div></section><section><h3 className="mb-3 text-base font-semibold text-stone-800">Selectable Toppings</h3><RecipeSettingsForm productId={selectedProduct.id} setting={selectedSetting} /><div className="mt-3 space-y-2">{selectedToppings.map((item) => <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 p-3"><div><p className="text-sm font-medium text-stone-800">{inventoryMap.get(item.inventory_item_id)?.name ?? "ไม่พบท็อปปิ้ง"}</p><p className="text-xs text-stone-500">1 portion = {item.portion_grams} g{inventoryMap.get(item.inventory_item_id)?.unit === "kg" ? ` = ${(Number(item.portion_grams) / 1000).toFixed(4)} kg` : ""} · {item.is_active ? "ใช้งาน" : "ปิดใช้งาน"}</p></div><div className="flex items-center gap-1"><button type="button" onClick={() => { setEditingItem(undefined); setFormOpen(false); }} className="rounded-lg px-2 py-1 text-xs text-stone-500">แก้ไขผ่านปุ่มเพิ่ม</button><ToppingDeleteForm productId={selectedProduct.id} item={item} /></div></div>)}{selectedToppings.length === 0 && <p className="rounded-xl border border-dashed border-stone-300 p-4 text-center text-xs text-stone-500">ยังไม่ได้เพิ่ม topping option</p>}</div><button type="button" onClick={() => setToppingFormOpen(true)} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-rose-700 px-3 py-2.5 text-sm font-semibold text-white"><Plus className="size-4" /> เพิ่ม topping option</button></section><section><h3 className="mb-3 text-base font-semibold text-stone-800">Packaging Recipe</h3><div className="space-y-2">{selectedPackaging.map((item) => <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 p-3"><div><p className="text-sm font-medium text-stone-800">{inventoryMap.get(item.inventory_item_id)?.name ?? "ไม่พบบรรจุภัณฑ์"}</p><p className="text-xs text-stone-500">{item.quantity} {item.unit}{item.note ? ` · ${item.note}` : ""}</p></div><PackagingDeleteForm productId={selectedProduct.id} item={item} /></div>)}{selectedPackaging.length === 0 && <p className="rounded-xl border border-dashed border-stone-300 p-4 text-center text-xs text-amber-700">ยังไม่ได้กำหนดบรรจุภัณฑ์ จึงยังไม่พร้อมสำหรับการตัดสต็อก</p>}</div><button type="button" onClick={() => setPackagingFormOpen(true)} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-rose-700 px-3 py-2.5 text-sm font-semibold text-white"><Plus className="size-4" /> เพิ่มบรรจุภัณฑ์</button></section></div></Modal>}
    {selectedProduct && formOpen && <Modal title={editingItem ? "แก้ไขวัตถุดิบในสูตร" : "เพิ่มวัตถุดิบในสูตร"} onClose={closeForm}><RecipeItemForm productId={selectedProduct.id} inventoryItems={inventoryItems} usedInventoryItemIds={new Set(selectedRecipe.map((item) => item.inventory_item_id))} item={editingItem} onClose={closeForm} /></Modal>}
    {selectedProduct && toppingFormOpen && <Modal title={editingTopping ? "แก้ไข topping option" : "เพิ่ม topping option"} onClose={() => { setToppingFormOpen(false); setEditingTopping(undefined); }}><ToppingOptionForm productId={selectedProduct.id} inventoryItems={inventoryItems} toppingCategoryId={toppingCategoryId} usedIds={new Set(selectedToppings.map((item) => item.inventory_item_id))} item={editingTopping} onClose={() => { setToppingFormOpen(false); setEditingTopping(undefined); }} /></Modal>}
    {selectedProduct && packagingFormOpen && <Modal title={editingPackaging ? "แก้ไขบรรจุภัณฑ์ในสูตร" : "เพิ่มบรรจุภัณฑ์ในสูตร"} onClose={() => { setPackagingFormOpen(false); setEditingPackaging(undefined); }}><PackagingForm productId={selectedProduct.id} inventoryItems={inventoryItems} packagingCategoryId={packagingCategoryId} usedIds={new Set(selectedPackaging.map((item) => item.inventory_item_id))} item={editingPackaging} onClose={() => { setPackagingFormOpen(false); setEditingPackaging(undefined); }} /></Modal>}
  </div>;
}
