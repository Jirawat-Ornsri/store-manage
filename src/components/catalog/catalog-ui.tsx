"use client";

import { useActionState, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import { Boxes, ChefHat, Cherry, PackageCheck } from "lucide-react";
import { mutateCatalog, recordStockMovement, type ActionState } from "@/app/(dashboard)/catalog-actions";

type Category = { id: string; name: string };
type InventoryItem = { id: string; name: string; category_id: string; unit: string | null; current_stock: number | null; min_stock: number | null; cost_per_unit: number | null; purchase_price: number | null; purchase_quantity: number | null; is_active: boolean };
type Product = { id: string; sku: string; name: string; price: number; is_active: boolean };
type Movement = { id: string; inventory_item_id: string; quantity_delta: number; movement_type: string; note: string | null; created_at: string };

const input = "mt-1 box-border w-full max-w-full min-w-0 rounded-md border border-[#e0e0e0] bg-[#fcfcfc] px-3 py-2 text-sm text-[#202020] outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#e0ecfc]";
const button = "rounded-full bg-[#2563eb] px-4 py-2 text-sm font-semibold text-white shadow-[0_4px_10px_rgba(0,0,0,0.05)] hover:bg-[#1d4ed8] disabled:opacity-50";

function Feedback({ state }: { state: ActionState }) {
  if (!state.error && !state.success) return null;
  return <p role={state.error ? "alert" : "status"} className={`text-sm ${state.error ? "text-red-700" : "text-emerald-700"}`}>{state.error ?? state.success}</p>;
}

function Submit({ label, pendingLabel = "กำลังบันทึก..." }: { label: string; pendingLabel?: string }) {
  const { pending } = useFormStatus();
  return <button className={button} disabled={pending}>{pending ? pendingLabel : label}</button>;
}

function FormMessage({ state }: { state: ActionState }) { return <Feedback state={state} />; }

function CatalogForm({ entity, id, children, submitLabel, onSuccess }: { entity: string; id?: string; children: ReactNode; submitLabel: string; onSuccess?: () => void }) {
  const [state, action] = useActionState(mutateCatalog, {});
  const router = useRouter();
  useEffect(() => { if (state.success) { router.refresh(); onSuccess?.(); } }, [state.success, onSuccess, router]);
  return <form action={action} className="space-y-3 rounded-xl border border-stone-100 bg-stone-50/70 p-4">
    <input type="hidden" name="entity" value={entity} /><input type="hidden" name="id" value={id ?? ""} />
    {children}
    <div className="flex items-center gap-3"><Submit label={submitLabel} /><FormMessage state={state} /></div>
  </form>;
}

function DeleteForm({ entity, id, onSuccess }: { entity: string; id: string; onSuccess?: () => void }) {
  const [state, action] = useActionState(mutateCatalog, {});
  useEffect(() => { if (state.success) onSuccess?.(); }, [state.success, onSuccess]);
  return <form action={action} className="flex items-center gap-2">
    <input type="hidden" name="entity" value={entity} /><input type="hidden" name="intent" value="delete" /><input type="hidden" name="id" value={id} />
    <Submit label="ลบ" pendingLabel="กำลังลบ..." />
    <FormMessage state={state} />
  </form>;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block text-xs font-medium text-stone-600">{label}{children}</label>;
}

function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return <div className="fixed inset-0 z-50 flex items-start justify-center overflow-x-hidden overflow-y-auto bg-stone-950/40 p-3 pb-8 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
    <button type="button" aria-label="ปิดหน้าต่าง" className="absolute inset-0 cursor-default" onClick={onClose} />
    <div className="relative z-10 mt-0 box-border min-w-0 w-full max-w-2xl overflow-visible rounded-2xl bg-white p-4 shadow-2xl sm:mt-0 sm:max-h-[calc(100vh-2rem)] sm:overflow-y-auto sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-4"><h2 className="text-lg font-semibold text-stone-900">{title}</h2><button type="button" onClick={onClose} className="rounded-lg px-2 py-1 text-xl leading-none text-stone-400 hover:bg-stone-100 hover:text-stone-700" aria-label="ปิด">×</button></div>
      {children}
    </div>
  </div>;
}

function InventoryFields({ categories, item }: { categories: Category[]; item?: InventoryItem }) {
  const [purchasePrice, setPurchasePrice] = useState(item?.purchase_price !== null && item?.purchase_price !== undefined ? String(item.purchase_price) : "");
  const [purchaseQuantity, setPurchaseQuantity] = useState(item?.purchase_quantity !== null && item?.purchase_quantity !== undefined ? String(item.purchase_quantity) : "");
  const [purchaseUnit, setPurchaseUnit] = useState(item?.unit ?? "");
  const price = Number(purchasePrice);
  const quantity = Number(purchaseQuantity);
  const calculatedCost = price >= 0 && quantity > 0 ? String(Number((price / quantity).toFixed(4))) : "";
  return <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2"><Field label="ชื่อรายการ"><input className={input} name="name" defaultValue={item?.name} required maxLength={120} /></Field><Field label="หมวดหมู่"><select className={input} name="category_id" required defaultValue={item?.category_id ?? ""}><option value="" disabled>เลือกหมวดหมู่</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></Field><Field label="จุดเตือนขั้นต่ำ (ถ้าทราบ)"><input className={input} name="min_stock" type="number" min="0" step="0.001" defaultValue={item?.min_stock ?? ""} /></Field><Field label="ราคาซื้อ"><input className={input} name="purchase_price" type="number" min="0" step="0.01" value={purchasePrice} onChange={(event) => setPurchasePrice(event.target.value)} placeholder="เช่น 14.90" /></Field><Field label="จำนวนที่ซื้อ + หน่วย"><div className="flex min-w-0 gap-2"><input className={`${input} !w-auto min-w-0 flex-1`} name="purchase_quantity" type="number" min="0.001" step="0.001" value={purchaseQuantity} onChange={(event) => setPurchaseQuantity(event.target.value)} placeholder="เช่น 100" /><select className={`${input} !w-20 shrink-0 sm:!w-28`} name="unit" value={purchaseUnit} onChange={(event) => setPurchaseUnit(event.target.value)} aria-label="หน่วยของจำนวนซื้อ"><option value="">หน่วย</option>{["kg", "g", "L", "ml", "pack", "piece"].map((unit) => <option key={unit}>{unit}</option>)}</select></div></Field><Field label="ต้นทุนต่อหน่วย (คำนวณอัตโนมัติ)"><input className={`${input} bg-stone-100`} name="cost_per_unit" type="number" step="0.0001" value={calculatedCost} readOnly placeholder="ราคาซื้อ ÷ จำนวนซื้อ" /><p className="mt-1 text-xs text-stone-500">{calculatedCost ? `${purchasePrice} ÷ ${purchaseQuantity} = ${calculatedCost} บาท/${purchaseUnit || "หน่วย"}` : "กรอกราคาซื้อและจำนวนซื้อเพื่อคำนวณ"}</p></Field><Field label="สถานะ"><select className={input} name="is_active" defaultValue={String(item?.is_active ?? true)}><option value="true">ใช้งาน</option><option value="false">ปิดใช้งาน</option></select></Field></div>;
}

function InventoryEditorModal({ categories, item, onClose }: { categories: Category[]; item?: InventoryItem; onClose: () => void }) {
  return <Modal title={item ? "แก้ไขรายการคลัง" : "เพิ่มรายการคลัง"} onClose={onClose}><CatalogForm entity="inventory" id={item?.id} submitLabel={item ? "บันทึกการแก้ไข" : "เพิ่มรายการคลัง"} onSuccess={onClose}><InventoryFields categories={categories} item={item} /></CatalogForm></Modal>;
}

function InventoryDeleteConfirm({ item, onClose }: { item: InventoryItem; onClose: () => void }) {
  return <Modal title="ยืนยันการลบรายการ" onClose={onClose}><p className="text-sm leading-6 text-stone-600">ต้องการลบ <strong className="text-stone-900">{item.name}</strong> ใช่หรือไม่? การลบจะทำไม่ได้ถ้ารายการนี้มีประวัติการใช้งานหรือ movement อ้างอิงอยู่</p><div className="mt-5 flex items-center justify-end gap-3"><button type="button" className="rounded-xl border border-stone-200 px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-50" onClick={onClose}>ยกเลิก</button><DeleteForm entity="inventory" id={item.id} onSuccess={onClose} /></div></Modal>;
}

function CategoryEditorModal({ category, onClose }: { category?: Category; onClose: () => void }) {
  return <Modal title={category ? "แก้ไขหมวดหมู่" : "เพิ่มหมวดหมู่"} onClose={onClose}><CatalogForm entity="category" id={category?.id} submitLabel={category ? "บันทึกการแก้ไข" : "เพิ่มหมวดหมู่"} onSuccess={onClose}><Field label="ชื่อหมวดหมู่"><input className={input} name="name" defaultValue={category?.name} required maxLength={80} /></Field></CatalogForm></Modal>;
}

function CategoryDeleteConfirm({ category, onClose }: { category: Category; onClose: () => void }) {
  return <Modal title="ยืนยันการลบหมวดหมู่" onClose={onClose}><p className="text-sm leading-6 text-stone-600">ต้องการลบ <strong className="text-stone-900">{category.name}</strong> ใช่หรือไม่? ถ้ามีรายการคลังใช้หมวดหมู่นี้อยู่ ระบบจะไม่อนุญาตให้ลบ</p><div className="mt-5 flex justify-end gap-3"><button type="button" className="rounded-xl border border-stone-200 px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-50" onClick={onClose}>ยกเลิก</button><DeleteForm entity="category" id={category.id} onSuccess={onClose} /></div></Modal>;
}

function ProductFields({ product }: { product?: Product }) {
  return <div className="grid gap-3 sm:grid-cols-2"><Field label="SKU"><input className={input} name="sku" defaultValue={product?.sku} required maxLength={40} placeholder="เช่น SY-S" /></Field><Field label="ชื่อสินค้า"><input className={input} name="name" defaultValue={product?.name} required maxLength={120} /></Field><Field label="ราคาขาย (บาท)"><input className={input} name="price" type="number" min="0" step="0.01" defaultValue={product?.price} required /></Field><Field label="สถานะ"><select className={input} name="is_active" defaultValue={String(product?.is_active ?? true)}><option value="true">เปิดขาย</option><option value="false">ปิดใช้งาน</option></select></Field></div>;
}

function ProductEditorModal({ product, onClose }: { product?: Product; onClose: () => void }) {
  return <Modal title={product ? "แก้ไขสินค้า" : "เพิ่มสินค้า"} onClose={onClose}><CatalogForm entity="product" id={product?.id} submitLabel={product ? "บันทึกการแก้ไข" : "เพิ่มสินค้า"} onSuccess={onClose}><ProductFields product={product} /></CatalogForm></Modal>;
}

function ProductDeleteConfirm({ product, onClose }: { product: Product; onClose: () => void }) {
  return <Modal title="ยืนยันการลบสินค้า" onClose={onClose}><p className="text-sm leading-6 text-stone-600">ต้องการลบ <strong className="text-stone-900">{product.name}</strong> ({product.sku}) ใช่หรือไม่?</p><div className="mt-5 flex justify-end gap-3"><button type="button" className="rounded-xl border border-stone-200 px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-50" onClick={onClose}>ยกเลิก</button><DeleteForm entity="product" id={product.id} onSuccess={onClose} /></div></Modal>;
}

export function CategoriesPanel({ categories }: { categories: Category[] }) {
  const [editorCategory, setEditorCategory] = useState<Category | "new" | null>(null);
  const [deleteCategory, setDeleteCategory] = useState<Category | null>(null);
  return <div className="space-y-5">
    <div className="flex justify-end"><button type="button" className={button} onClick={() => setEditorCategory("new")}>+ เพิ่มหมวดหมู่</button></div>
    <div className="space-y-3">{categories.map((category) => <div key={category.id} className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white p-4"><div className="font-medium text-stone-800">{category.name}</div><div className="flex gap-2"><button type="button" className="rounded-xl border border-stone-200 px-3 py-2 text-sm font-medium text-stone-600 hover:bg-stone-50" onClick={() => setEditorCategory(category)}>แก้ไข</button><button type="button" className="rounded-xl border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50" onClick={() => setDeleteCategory(category)}>ลบ</button></div></div>)}{categories.length === 0 && <Empty />}</div>
    {editorCategory && <CategoryEditorModal category={editorCategory === "new" ? undefined : editorCategory} onClose={() => setEditorCategory(null)} />}
    {deleteCategory && <CategoryDeleteConfirm category={deleteCategory} onClose={() => setDeleteCategory(null)} />}
  </div>;
}

export function ProductsPanel({ products }: { products: Product[] }) {
  const [editorProduct, setEditorProduct] = useState<Product | "new" | null>(null);
  const [deleteProduct, setDeleteProduct] = useState<Product | null>(null);
  return <div className="space-y-5">
    <div className="flex justify-end"><button type="button" className={button} onClick={() => setEditorProduct("new")}>+ เพิ่มสินค้า</button></div>
    <div className="space-y-3">{products.map((product) => <div key={product.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white p-4"><div><p className="font-semibold text-stone-800">{product.name}</p><p className="mt-1 text-xs text-stone-500">{product.sku} · {product.price} บาท · {product.is_active ? "เปิดขาย" : "ปิดใช้งาน"}</p></div><div className="flex gap-2"><button type="button" className="rounded-xl border border-stone-200 px-3 py-2 text-sm font-medium text-stone-600 hover:bg-stone-50" onClick={() => setEditorProduct(product)}>แก้ไข</button><button type="button" className="rounded-xl border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50" onClick={() => setDeleteProduct(product)}>ลบ</button></div></div>)}{products.length === 0 && <Empty />}</div>
    {editorProduct && <ProductEditorModal product={editorProduct === "new" ? undefined : editorProduct} onClose={() => setEditorProduct(null)} />}
    {deleteProduct && <ProductDeleteConfirm product={deleteProduct} onClose={() => setDeleteProduct(null)} />}
  </div>;
}

function MovementForm({ item }: { item: InventoryItem }) {
  const [state, action] = useActionState(recordStockMovement, {});
  if (!item.unit) return <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">เลือกและยืนยันหน่วยของรายการนี้ก่อนบันทึกสต็อก เพื่อป้องกันยอดคนละหน่วย</p>;
  return <form action={action} className="mt-3 grid gap-2 rounded-xl bg-stone-50 p-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
    <input type="hidden" name="inventory_item_id" value={item.id} />
    <Field label="ประเภท"><select className={input} name="movement_type" defaultValue={item.current_stock === null ? "opening_balance" : "purchase"}><option value="opening_balance">ตั้งยอดเริ่มต้น</option><option value="purchase">รับเข้า</option><option value="usage">เบิกใช้</option><option value="waste">ของเสีย</option><option value="adjustment">ปรับยอด</option></select></Field>
    <Field label="ทิศทาง"><select className={input} name="direction" defaultValue="in"><option value="in">เพิ่ม</option><option value="out">ลด</option></select></Field>
    <Field label={`จำนวน${item.unit ? ` (${item.unit})` : " (ยืนยันหน่วยก่อน)"}`}><input className={input} name="quantity" type="number" min="0.001" step="0.001" required /></Field>
    <Field label="หมายเหตุ"><input className={input} name="note" maxLength={500} /></Field>
    <Submit label="บันทึกสต็อก" />
    <div className="sm:col-span-2 lg:col-span-5"><FormMessage state={state} /></div>
  </form>;
}

export function InventoryPanel({ categories, items, movements }: { categories: Category[]; items: InventoryItem[]; movements: Movement[] }) {
  const [editorItem, setEditorItem] = useState<InventoryItem | "new" | null>(null);
  const [deleteItem, setDeleteItem] = useState<InventoryItem | null>(null);
  const [movementItem, setMovementItem] = useState<InventoryItem | null>(null);
  const [activeCategoryId, setActiveCategoryId] = useState("all");
  const iconForCategory = (name: string) => name.includes("ท็อปปิ้ง") ? Cherry : name.includes("บรรจุภัณฑ์") ? PackageCheck : name.includes("วัตถุดิบ") ? ChefHat : Boxes;
  const grouped = categories.map((category) => ({ category, items: items.filter((item) => item.category_id === category.id) })).filter((group) => group.items.length > 0);
  const uncategorized = items.filter((item) => !categories.some((category) => category.id === item.category_id));
  const visibleGroups = activeCategoryId === "all" ? grouped : grouped.filter((group) => group.category.id === activeCategoryId);
  const visibleUncategorized = activeCategoryId === "all" ? uncategorized : [];
  return <div className="space-y-5">
    <div className="flex items-center justify-end"><button type="button" className={button} onClick={() => setEditorItem("new")}>+ เพิ่มรายการคลัง</button></div>
    {items.length === 0 ? <Empty /> : <><div role="tablist" aria-label="หมวดหมู่คลังวัตถุดิบ" className="flex gap-2 overflow-x-auto rounded-2xl border border-stone-200 bg-white p-2"><button type="button" role="tab" aria-selected={activeCategoryId === "all"} onClick={() => setActiveCategoryId("all")} className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${activeCategoryId === "all" ? "bg-[#e0ecfc] text-[#2563eb]" : "text-stone-500 hover:bg-stone-50 hover:text-stone-800"}`}><Boxes className="size-4" />ทั้งหมด<span className="rounded-full bg-white/80 px-2 py-0.5 text-xs">{items.length}</span></button>{categories.map((category) => { const Icon = iconForCategory(category.name); const count = items.filter((item) => item.category_id === category.id).length; return <button key={category.id} type="button" role="tab" aria-selected={activeCategoryId === category.id} onClick={() => setActiveCategoryId(category.id)} className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${activeCategoryId === category.id ? "bg-[#e0ecfc] text-[#2563eb]" : "text-stone-500 hover:bg-stone-50 hover:text-stone-800"}`}><Icon className="size-4" />{category.name}<span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs">{count}</span></button>; })}</div><div className="space-y-6">{visibleGroups.map(({ category, items: categoryItems }) => { const Icon = iconForCategory(category.name); return <section key={category.id} className="overflow-hidden rounded-2xl border border-stone-200 bg-white"><div className="flex items-center justify-between border-b border-stone-100 bg-stone-50/70 px-5 py-4"><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-[#e0ecfc] text-[#2563eb]"><Icon className="size-5" /></span><div><h2 className="font-semibold text-stone-900">{category.name}</h2><p className="mt-1 text-xs text-stone-500">{categoryItems.length} รายการ · ใช้จัดการสต็อกและต้นทุน</p></div></div><span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-stone-600 ring-1 ring-stone-200">{categoryItems.filter((item) => item.is_active).length} ใช้งาน</span></div><div className="divide-y divide-stone-100">{categoryItems.map((item) => <InventoryItemCard key={item.id} item={item} onStock={() => setMovementItem(item)} onEdit={() => setEditorItem(item)} onDelete={() => setDeleteItem(item)} />)}</div></section>; })}{visibleUncategorized.length > 0 && <section className="overflow-hidden rounded-2xl border border-amber-200 bg-white"><div className="flex items-center gap-3 border-b border-amber-100 bg-amber-50 px-5 py-4"><Boxes className="size-5 text-amber-700" /><div><h2 className="font-semibold text-amber-900">ยังไม่จัดหมวดหมู่</h2><p className="mt-1 text-xs text-amber-700">{visibleUncategorized.length} รายการ</p></div></div><div className="divide-y divide-stone-100">{visibleUncategorized.map((item) => <InventoryItemCard key={item.id} item={item} onStock={() => setMovementItem(item)} onEdit={() => setEditorItem(item)} onDelete={() => setDeleteItem(item)} />)}</div></section>}{visibleGroups.length === 0 && visibleUncategorized.length === 0 && <Empty />}</div></>}
    {editorItem && <InventoryEditorModal categories={categories} item={editorItem === "new" ? undefined : editorItem} onClose={() => setEditorItem(null)} />}
    {movementItem && <Modal title={`ข้อมูลรายการคลัง · ${movementItem.name}`} onClose={() => setMovementItem(null)}><div className="mb-4 grid gap-3 rounded-xl bg-stone-50 p-4 text-sm sm:grid-cols-3"><div><p className="text-xs text-stone-500">คงเหลือ</p><p className="mt-1 font-semibold text-stone-900">{movementItem.current_stock === null ? "ยังไม่ตั้งยอด" : `${movementItem.current_stock} ${movementItem.unit ?? ""}`}</p></div><div><p className="text-xs text-stone-500">หน่วย</p><p className="mt-1 font-semibold text-stone-900">{movementItem.unit ?? "ยังไม่ระบุ"}</p></div><div><p className="text-xs text-stone-500">ต้นทุนต่อหน่วย</p><p className="mt-1 font-semibold text-stone-900">{movementItem.cost_per_unit === null ? "ยังไม่ระบุ" : `${movementItem.cost_per_unit} บาท`}</p></div></div><MovementForm item={movementItem} /><div className="mt-5 border-t border-stone-100 pt-4"><h3 className="mb-3 text-sm font-semibold text-stone-800">ประวัติล่าสุด</h3>{movements.filter((movement) => movement.inventory_item_id === movementItem.id).slice(0, 10).length === 0 ? <p className="rounded-xl bg-stone-50 p-4 text-center text-xs text-stone-500">ยังไม่มีประวัติการเคลื่อนไหว</p> : <div className="space-y-2">{movements.filter((movement) => movement.inventory_item_id === movementItem.id).slice(0, 10).map((movement) => <div key={movement.id} className="flex items-start justify-between gap-3 rounded-xl bg-stone-50 px-3 py-2 text-xs"><div><p className="font-medium text-stone-700">{movement.movement_type}</p><p className="mt-1 text-stone-500">{new Date(movement.created_at).toLocaleString("th-TH", { timeZone: "Asia/Bangkok" })} · {movement.note ?? "ไม่มีหมายเหตุ"}</p></div><span className={`shrink-0 font-semibold ${movement.quantity_delta >= 0 ? "text-emerald-700" : "text-rose-700"}`}>{movement.quantity_delta > 0 ? "+" : ""}{movement.quantity_delta} {movementItem.unit ?? ""}</span></div>)}</div>}</div></Modal>}
    {deleteItem && <InventoryDeleteConfirm item={deleteItem} onClose={() => setDeleteItem(null)} />}
  </div>;
}

function InventoryItemCard({ item, onStock, onEdit, onDelete }: { item: InventoryItem; onStock: () => void; onEdit: () => void; onDelete: () => void }) {
  return <div className="p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-4"><div className="min-w-0"><h3 className="font-semibold text-stone-800">{item.name}</h3><div className="mt-2 flex flex-wrap items-center gap-2 text-xs"><span className="rounded-full bg-stone-100 px-2.5 py-1 text-stone-600">คงเหลือ {item.current_stock === null ? "ยังไม่ตั้งยอด" : `${item.current_stock} ${item.unit ?? ""}`}</span><span className="rounded-full bg-stone-100 px-2.5 py-1 text-stone-600">ต้นทุน {item.cost_per_unit === null ? "ยังไม่ระบุ" : `${item.cost_per_unit} บาท/${item.unit ?? "หน่วย"}`}</span><span className={`rounded-full px-2.5 py-1 ${item.is_active ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-500"}`}>{item.is_active ? "ใช้งาน" : "ปิดใช้งาน"}</span></div></div><div className="flex shrink-0 gap-2"><button type="button" className="rounded-xl bg-[#2563eb] px-3 py-2 text-sm font-semibold text-white hover:bg-[#1d4ed8]" onClick={onStock}>ข้อมูลรายการคลัง</button><button type="button" className="rounded-xl border border-stone-200 px-3 py-2 text-sm font-medium text-stone-600 hover:bg-stone-50" onClick={onEdit}>แก้ไข</button><button type="button" className="rounded-xl border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50" onClick={onDelete}>ลบ</button></div></div></div>;
}

function Empty() { return <div className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500">ยังไม่มีข้อมูล</div>; }
