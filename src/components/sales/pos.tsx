"use client";

import { useEffect, useMemo, useState } from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import {
  ArrowRightLeft,
  Banknote,
  Check,
  Minus,
  Pencil,
  Plus,
  Receipt,
  Trash2,
} from "lucide-react";
import { recordSale } from "@/app/(dashboard)/sales-actions";
import {
  deleteFavoriteSet,
  saveFavoriteSet,
} from "@/app/(dashboard)/favorite-set-actions";
import {
  addTopping,
  lineSignature,
  selectedPortions,
  type ToppingSelection,
} from "./pos-model";
import type { SaleActionState } from "@/lib/validation/sales";

type ToppingOption = {
  id: string;
  inventory_item_id: string;
  name: string;
  unit: string | null;
  portion_grams: number | string;
};
type FavoriteSet = { id: string; name: string; toppings: ToppingSelection[] };
type Product = {
  id: string;
  sku: string;
  name: string;
  price: number | string;
  required_topping_portions: number;
  topping_options: ToppingOption[];
};
type CartItem = Product & {
  line_id: string;
  quantity: number;
  toppings: ToppingSelection[];
};
const money = (value: number | string) =>
  Number(value).toLocaleString("th-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

function SubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      className="min-h-14 w-full rounded-2xl bg-[#202020] px-5 text-lg font-bold text-white shadow-sm transition hover:bg-[#2563eb] disabled:cursor-not-allowed disabled:opacity-40"
      disabled={disabled || pending}
    >
      {pending ? "กำลังบันทึก..." : "รับชำระเงินและจบการขาย"}
    </button>
  );
}
function FavoriteEditor({
  selected,
  toppings,
  onClose,
}: {
  selected: FavoriteSet | null;
  toppings: ToppingSelection[];
  onClose: () => void;
}) {
  return (
    <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-blue-950">
            {selected ? "แก้ไขชุดโปรด" : "บันทึกชุดโปรด"}
          </p>
          <p className="mt-1 text-xs text-blue-800">
            บันทึก topping ที่เลือกอยู่เพื่อใช้ครั้งถัดไป
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full px-3 py-1 text-xs font-semibold text-blue-800 hover:bg-blue-100"
        >
          ปิด
        </button>
      </div>
      <form action={saveFavoriteSet} className="mt-3 flex gap-2">
        <input type="hidden" name="id" value={selected?.id ?? ""} />
        <input
          type="hidden"
          name="toppings"
          value={JSON.stringify(
            toppings.map(({ inventory_item_id, portions }) => ({
              inventory_item_id,
              portions,
            })),
          )}
        />
        <input
          name="name"
          defaultValue={selected?.name ?? "ชุดโปรดใหม่"}
          className="min-w-0 flex-1 rounded-xl border border-blue-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
        />
        <button className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">
          บันทึก
        </button>
      </form>
    </div>
  );
}

export function PosScreen({
  products,
  favoriteSets,
}: {
  products: Product[];
  favoriteSets: FavoriteSet[];
}) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [active, setActive] = useState<Product | null>(null);
  const [draftToppings, setDraftToppings] = useState<ToppingSelection[]>([]);
  const [editingFavorite, setEditingFavorite] = useState<FavoriteSet | null>(
    null,
  );
  const [showFavoriteEditor, setShowFavoriteEditor] = useState(false);
  const [payment, setPayment] = useState<"cash" | "transfer">("cash");
  const [received, setReceived] = useState("");
  const [clientToken, setClientToken] = useState(() => crypto.randomUUID());
  const [state, action] = useActionState<SaleActionState, FormData>(
    recordSale,
    {},
  );
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const total = useMemo(
    () =>
      cart.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0),
    [cart],
  );
  const receivedAmount = payment === "transfer" ? total : Number(received || 0);
  const change = Math.max(0, receivedAmount - total);
  const canSubmit = cart.length > 0 && receivedAmount >= total && total > 0;
  function addLine(product: Product, toppings: ToppingSelection[]) {
    const signature = lineSignature(product.id, toppings);
    setCart((items) =>
      items.some((item) => item.line_id === signature)
        ? items.map((item) =>
            item.line_id === signature
              ? { ...item, quantity: item.quantity + 1 }
              : item,
          )
        : [...items, { ...product, line_id: signature, quantity: 1, toppings }],
    );
  }
  function choose(product: Product) {
    setActive(product);
    setDraftToppings([]);
    if (product.required_topping_portions === 0) {
      addLine(product, []);
      setActive(null);
    }
  }
  function confirmToppings() {
    if (
      active &&
      selectedPortions(draftToppings) === active.required_topping_portions
    ) {
      addLine(active, draftToppings);
      setActive(null);
      setDraftToppings([]);
    }
  }
  function update(lineId: string, delta: number) {
    setCart((items) =>
      items.flatMap((item) =>
        item.line_id !== lineId
          ? [item]
          : item.quantity + delta <= 0
            ? []
            : [{ ...item, quantity: item.quantity + delta }],
      ),
    );
  }
  function editLine(item: CartItem) {
    setActive(item);
    setDraftToppings(item.toppings);
    setCart((items) =>
      items.filter((current) => current.line_id !== item.line_id),
    );
  }
  function reset() {
    setCart([]);
    setReceived("");
    setPayment("cash");
    setActive(null);
    setDraftToppings([]);
    setClientToken(crypto.randomUUID());
  }
  useEffect(() => {
    if (!state.success) return;
    const timer = window.setTimeout(reset, 0);
    return () => window.clearTimeout(timer);
  }, [state.success]);
  return (
    <div className="mx-auto max-w-7xl space-y-5 pb-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#838383]">
            QUICK POS
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#202020]">
            ขายด่วน
          </h1>
          <p className="mt-1 text-sm text-[#838383]">
            แตะสินค้า เลือก topping แล้วรับเงินได้ทันที
          </p>
        </div>
        <div className="rounded-full bg-blue-50 px-4 py-2 text-sm font-bold text-blue-700">
          {totalItems} แก้ว · {money(total)} บาท
        </div>
      </div>
      {state.success && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
        >
          <p className="font-bold">
            {state.success} · {state.receipt_number}
          </p>
          <p className="mt-1">
            ยอด {money(state.subtotal ?? total)} บาท · เงินทอน{" "}
            {money(state.change_amount ?? 0)} บาท
            {state.stock_status === "not_deducted_recipe_not_ready" &&
              " · สูตร/สต็อกยังไม่พร้อม จึงยังไม่ตัดสต็อก"}
          </p>
        </div>
      )}
      {state.error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          {state.error}
        </div>
      )}
      <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        <section className="space-y-5">
          <div className="rounded-2xl border border-[#e0e0e0] bg-white p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">เลือกขนาดแก้ว</h2>
                <p className="mt-1 text-xs text-[#838383]">
                  แตะแล้วเริ่มจัดแก้วทันที
                </p>
              </div>
              <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-bold">
                {products.length} รายการ
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {products.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => choose(product)}
                  className={`min-h-28 rounded-2xl border-2 p-4 text-left transition active:scale-[.98] ${active?.id === product.id ? "border-blue-600 bg-blue-50" : "border-stone-200 bg-stone-50 hover:border-blue-400"}`}
                >
                  <div className="flex items-start justify-between">
                    <span className="font-mono text-xs text-stone-500">
                      {product.sku}
                    </span>
                    <Plus className="size-5 text-blue-600" />
                  </div>
                  <p className="mt-3 text-lg font-bold">{product.name}</p>
                  <p className="mt-1 text-xl font-bold text-blue-700">
                    {money(product.price)} บาท
                  </p>
                </button>
              ))}
            </div>
          </div>
          <div className="rounded-2xl border border-[#e0e0e0] bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">ชุดท็อปปิ้งยอดนิยม</h2>
                <p className="mt-1 text-xs text-[#838383]">
                  เลือกใช้กับแก้วที่กำลังจัด หรือแก้ไขชุดได้
                </p>
              </div>
              <button
                type="button"
                disabled={!active}
                onClick={() => {
                  setEditingFavorite(null);
                  setShowFavoriteEditor(true);
                }}
                className="rounded-xl border border-blue-200 px-3 py-2 text-xs font-bold text-blue-700 disabled:opacity-40"
              >
                บันทึกชุดนี้
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {favoriteSets.map((favorite) => (
                <div
                  key={favorite.id}
                  className="flex items-center gap-1 rounded-xl bg-blue-50 p-1"
                >
                  <button
                    type="button"
                    disabled={!active}
                    onClick={() =>
                      active &&
                      setDraftToppings(
                        favorite.toppings
                          .filter((item) =>
                            active.topping_options.some(
                              (option) =>
                                option.inventory_item_id ===
                                item.inventory_item_id,
                            ),
                          )
                          .map((item) => ({ ...item })),
                      )
                    }
                    className="rounded-lg px-3 py-2 text-sm font-semibold text-blue-900 disabled:opacity-40"
                  >
                    {favorite.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingFavorite(favorite);
                      setShowFavoriteEditor(true);
                    }}
                    aria-label={`แก้ไข ${favorite.name}`}
                    className="rounded-lg p-2 text-blue-700 hover:bg-blue-100"
                  >
                    <Pencil className="size-4" />
                  </button>
                  <form action={deleteFavoriteSet}>
                    <input type="hidden" name="id" value={favorite.id} />
                    <button
                      aria-label={`ลบ ${favorite.name}`}
                      className="rounded-lg p-2 text-red-600 hover:bg-red-100"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </form>
                </div>
              ))}
              {favoriteSets.length === 0 && (
                <p className="text-sm text-stone-500">
                  ยังไม่มีชุดโปรด บันทึกชุดแรกจากแก้วที่กำลังจัดได้เลย
                </p>
              )}
            </div>
            {showFavoriteEditor && active && (
              <div className="mt-3">
                <FavoriteEditor
                  selected={editingFavorite}
                  toppings={draftToppings}
                  onClose={() => setShowFavoriteEditor(false)}
                />
              </div>
            )}
          </div>
          {active && (
            <div className="rounded-2xl border-2 border-blue-200 bg-white p-4 sm:p-5">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-blue-700">
                    กำลังจัดแก้ว
                  </p>
                  <h2 className="mt-1 text-xl font-bold">{active.name}</h2>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-sm font-bold ${selectedPortions(draftToppings) === active.required_topping_portions ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-800"}`}
                >
                  {selectedPortions(draftToppings)}/
                  {active.required_topping_portions}
                </span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {active.topping_options.map((option) => {
                  const count =
                    draftToppings.find(
                      (item) =>
                        item.inventory_item_id === option.inventory_item_id,
                    )?.portions ?? 0;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      disabled={
                        selectedPortions(draftToppings) >=
                          active.required_topping_portions && count === 0
                      }
                      onClick={() =>
                        setDraftToppings((current) =>
                          addTopping(
                            current,
                            {
                              inventory_item_id: option.inventory_item_id,
                              name: option.name,
                              portions: 1,
                            },
                            active.required_topping_portions,
                          ),
                        )
                      }
                      className={`min-h-16 rounded-xl border px-3 py-2 text-left text-sm font-semibold transition disabled:opacity-35 ${count ? "border-blue-600 bg-blue-50 text-blue-900" : "border-stone-200 bg-stone-50 hover:border-blue-400"}`}
                    >
                      <span className="block truncate">{option.name}</span>
                      <span className="mt-1 block text-xs font-normal text-stone-500">
                        {count ? `${count} ส่วน` : "แตะเพื่อเพิ่ม"}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={confirmToppings}
                  disabled={
                    selectedPortions(draftToppings) !==
                    active.required_topping_portions
                  }
                  className="min-h-12 flex-1 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white disabled:opacity-40"
                >
                  <Check className="mr-2 inline size-4" />
                  เพิ่มแก้วนี้
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActive(null);
                    setDraftToppings([]);
                  }}
                  className="rounded-xl border border-stone-200 px-4 text-sm font-semibold"
                >
                  ยกเลิก
                </button>
              </div>
            </div>
          )}
        </section>
        <section className="rounded-2xl border border-[#e0e0e0] bg-white p-4 sm:sticky sm:top-4 sm:h-fit sm:p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold">รายการขาย</h2>
              <p className="mt-1 text-xs text-stone-500">
                {totalItems} แก้ว · แก้ไขหรือลบได้
              </p>
            </div>
            <Receipt className="size-5 text-stone-400" />
          </div>
          {cart.length === 0 ? (
            <div className="grid min-h-40 place-items-center rounded-xl border border-dashed border-stone-200 text-center text-sm text-stone-500">
              ยังไม่มีสินค้า
              <br />
              แตะขนาดแก้วเพื่อเริ่มขาย
            </div>
          ) : (
            <div className="space-y-2">
              {cart.map((item) => (
                <div key={item.line_id} className="rounded-xl bg-stone-50 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold">
                        {item.name} × {item.quantity}
                      </p>
                      <p className="mt-1 text-xs text-stone-500">
                        {item.toppings
                          .map(
                            (topping) => `${topping.name} ×${topping.portions}`,
                          )
                          .join(", ")}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        aria-label={`แก้ไข ${item.name}`}
                        onClick={() => editLine(item)}
                        className="rounded-lg p-2 text-blue-600 hover:bg-blue-100"
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`ลบ ${item.name}`}
                        onClick={() => update(item.line_id, -item.quantity)}
                        className="rounded-lg p-2 text-red-600 hover:bg-red-100"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="ลดจำนวน"
                        onClick={() => update(item.line_id, -1)}
                        className="grid size-9 place-items-center rounded-full border border-stone-200 bg-white"
                      >
                        <Minus className="size-4" />
                      </button>
                      <b>{item.quantity}</b>
                      <button
                        type="button"
                        aria-label="เพิ่มจำนวน"
                        onClick={() => update(item.line_id, 1)}
                        className="grid size-9 place-items-center rounded-full border border-stone-200 bg-white"
                      >
                        <Plus className="size-4" />
                      </button>
                    </div>
                    <b>{money(Number(item.price) * item.quantity)} บาท</b>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="mt-5 border-t border-stone-200 pt-4">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-stone-600">ยอดรวม</span>
              <strong className="text-3xl">
                {money(total)} <span className="text-base">บาท</span>
              </strong>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPayment("cash")}
                className={`min-h-12 rounded-xl border-2 text-sm font-bold ${payment === "cash" ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-stone-200 text-stone-500"}`}
              >
                <Banknote className="mr-1 inline size-4" />
                เงินสด
              </button>
              <button
                type="button"
                onClick={() => setPayment("transfer")}
                className={`min-h-12 rounded-xl border-2 text-sm font-bold ${payment === "transfer" ? "border-blue-500 bg-blue-50 text-blue-700" : "border-stone-200 text-stone-500"}`}
              >
                <ArrowRightLeft className="mr-1 inline size-4" />
                เงินโอน
              </button>
            </div>
            {payment === "cash" && (
              <label className="mt-3 block text-sm font-semibold text-stone-600">
                รับเงิน
                <input
                  className="mt-1 min-h-12 w-full rounded-xl border border-stone-200 px-3 text-lg outline-none focus:border-blue-500"
                  type="number"
                  min="0"
                  step="0.01"
                  value={received}
                  onChange={(event) => setReceived(event.target.value)}
                  placeholder="0.00"
                />
                <span
                  className={`mt-1 block text-xs ${receivedAmount >= total ? "text-emerald-700" : "text-red-700"}`}
                >
                  {receivedAmount >= total
                    ? `เงินทอน ${money(change)} บาท`
                    : `ขาดอีก ${money(total - receivedAmount)} บาท`}
                </span>
              </label>
            )}
            {payment === "transfer" && (
              <p className="mt-3 rounded-xl bg-blue-50 p-3 text-sm text-blue-800">
                บันทึกเงินโอน {money(total)} บาท
              </p>
            )}
            <form action={action} className="mt-4">
              <input
                type="hidden"
                name="payload"
                value={JSON.stringify({
                  client_token: clientToken,
                  payment_method: payment,
                  amount_received: receivedAmount,
                  items: cart.map((item) => ({
                    product_id: item.id,
                    quantity: item.quantity,
                    toppings: item.toppings.map(
                      ({ inventory_item_id, portions }) => ({
                        inventory_item_id,
                        portions,
                      }),
                    ),
                  })),
                })}
              />
              <SubmitButton disabled={!canSubmit} />
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
