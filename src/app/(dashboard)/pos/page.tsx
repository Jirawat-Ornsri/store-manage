import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { PosScreen } from "@/components/sales/pos";

async function PosContent() {
  await connection();
  const supabase = await createClient();
  const [productsResult, settingsResult, toppingsResult, inventoryResult, favoriteSetsResult] = await Promise.all([
    supabase.from("products").select("id,sku,name,price").eq("is_active", true).order("name"),
    supabase.from("product_recipe_settings").select("product_id,required_topping_portions"),
    supabase.from("topping_options").select("id,product_id,inventory_item_id,portion_grams,is_active").eq("is_active", true),
    supabase.from("inventory_items").select("id,name,unit,is_active").order("name"),
    supabase.from("pos_favorite_sets").select("id,name,toppings").order("name"),
  ]);
  const error = productsResult.error ?? settingsResult.error ?? toppingsResult.error ?? inventoryResult.error ?? (favoriteSetsResult.error?.code === "42P01" ? null : favoriteSetsResult.error);
  const settings = new Map((settingsResult.data ?? []).map((item) => [item.product_id, Number(item.required_topping_portions)]));
  const inventory = new Map((inventoryResult.data ?? []).map((item) => [item.id, item]));
  const products = (productsResult.data ?? []).map((product) => ({
    ...product,
    required_topping_portions: settings.get(product.id) ?? 0,
    topping_options: (toppingsResult.data ?? []).filter((option) => option.product_id === product.id).map((option) => ({ ...option, name: inventory.get(option.inventory_item_id)?.name ?? "ท็อปปิ้ง", unit: inventory.get(option.inventory_item_id)?.unit ?? null })),
  }));
  const favoriteSets = (favoriteSetsResult.data ?? []).map((favorite) => ({ ...favorite, toppings: Array.isArray(favorite.toppings) ? favorite.toppings.map((topping) => { const option = (toppingsResult.data ?? []).find((item) => item.inventory_item_id === topping.inventory_item_id); return option ? { ...topping, name: inventory.get(option.inventory_item_id)?.name ?? "ท็อปปิ้ง" } : null; }).filter((topping): topping is { inventory_item_id: string; name: string; portions: number } => topping !== null) : [] }));
  return <div>{error ? <div role="alert" className="mx-auto max-w-5xl rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">อ่านข้อมูล POS ไม่สำเร็จ: {error.message}<br /><span className="text-xs">ตรวจสอบ migration สูตรและตาราง topping options</span></div> : <PosScreen products={products} favoriteSets={favoriteSets} />}</div>;
}

export default function PosPage() {
  return <Suspense fallback={<div className="mx-auto max-w-7xl"><div className="h-9 w-48 animate-pulse rounded bg-stone-200" /><div className="mt-6 h-96 animate-pulse rounded-2xl bg-stone-100" /><span className="sr-only">กำลังโหลดหน้าขาย...</span></div>}><PosContent /></Suspense>;
}
