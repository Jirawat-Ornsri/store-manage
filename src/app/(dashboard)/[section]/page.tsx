import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowLeft, CircleDashed } from "lucide-react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { CategoriesPanel, InventoryPanel, ProductsPanel } from "@/components/catalog/catalog-ui";
import { RecipeManager } from "@/components/recipes/recipe-manager";

const sections: Record<string, { title: string; description: string }> = {
  inventory: { title: "คลังวัตถุดิบ", description: "จัดการรายการวัตถุดิบ บรรจุภัณฑ์ และประวัติการเคลื่อนไหว" },
  categories: { title: "หมวดหมู่", description: "จัดกลุ่มวัตถุดิบและรายการในร้าน" },
  products: { title: "สินค้าและราคา", description: "จัดการสินค้าและราคาขายที่ยืนยันแล้ว" },
    recipes: { title: "สูตรสินค้า", description: "กำหนดวัตถุดิบและปริมาณต่อหนึ่งหน่วยสินค้า" },
  account: { title: "บัญชีเจ้าของร้าน", description: "ข้อมูลบัญชีที่ใช้เข้าสู่ระบบ" },
};

async function SectionContent({ params }: { params: Promise<{ section: string }> }) {
  // This route reads authenticated Supabase data and must run at request time.
  // Cache Components otherwise prerenders the route and rejects current-time
  // reads performed by the auth/client stack.
  await connection();
  const { section } = await params;
  const content = sections[section];
  if (!content) notFound();

  if (section === "recipes") {
    const supabase = await createClient();
    const [productsResult, categoriesResult, inventoryResult, recipeResult, settingsResult, toppingsResult, packagingResult] = await Promise.all([
      supabase.from("products").select("id,sku,name,price,is_active").order("name"),
      supabase.from("categories").select("id,name").order("name"),
      supabase.from("inventory_items").select("id,name,category_id,unit,is_active").order("name"),
      supabase.from("recipe_items").select("id,product_id,inventory_item_id,quantity,unit,is_optional,note").eq("recipe_type", "base").order("created_at"),
      supabase.from("product_recipe_settings").select("product_id,required_topping_portions"),
      supabase.from("topping_options").select("id,product_id,inventory_item_id,portion_grams,is_active").order("created_at"),
      supabase.from("packaging_recipe_items").select("id,product_id,inventory_item_id,quantity,unit,note").order("created_at"),
    ]);
    const dataError = productsResult.error?.message ?? categoriesResult.error?.message ?? inventoryResult.error?.message ?? recipeResult.error?.message ?? settingsResult.error?.message ?? toppingsResult.error?.message ?? packagingResult.error?.message ?? null;
    return <div className="mx-auto max-w-6xl"><RecipeManager products={productsResult.data ?? []} categories={categoriesResult.data ?? []} inventoryItems={inventoryResult.data ?? []} recipeItems={recipeResult.data ?? []} recipeSettings={settingsResult.data ?? []} toppingOptions={toppingsResult.data ?? []} packagingItems={packagingResult.data ?? []} dataError={dataError} /></div>;
  }

  if (["categories", "inventory", "products"].includes(section)) {
    const supabase = await createClient();
    let panel;
    let dataError: string | null = null;
    if (section === "categories") {
      const { data, error } = await supabase.from("categories").select("id,name").order("name");
      dataError = error?.message ?? null;
      panel = <CategoriesPanel categories={data ?? []} />;
    } else if (section === "products") {
      const { data, error } = await supabase.from("products").select("id,sku,name,price,is_active").order("name");
      dataError = error?.message ?? null;
      panel = <ProductsPanel products={data ?? []} />;
    } else {
      const [categoryResult, itemResult, movementResult] = await Promise.all([
        supabase.from("categories").select("id,name").order("name"),
        supabase.from("inventory_items").select("id,name,category_id,unit,current_stock,min_stock,cost_per_unit,purchase_price,purchase_quantity,is_active").order("name"),
        supabase.from("stock_movements").select("id,inventory_item_id,quantity_delta,movement_type,note,created_at").order("created_at", { ascending: false }).limit(100),
      ]);
      dataError = categoryResult.error?.message ?? itemResult.error?.message ?? movementResult.error?.message ?? null;
      panel = <InventoryPanel categories={categoryResult.data ?? []} items={itemResult.data ?? []} movements={movementResult.data ?? []} />;
    }

    return (
      <div className="mx-auto max-w-5xl space-y-7">
        <div>
          <Link href="/dashboard" className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-stone-500 transition hover:text-stone-900"><ArrowLeft className="size-4" /> กลับภาพรวม</Link>
          <h1 className="text-3xl font-semibold tracking-tight text-stone-900">{content.title}</h1>
          <p className="mt-2 text-sm text-stone-500">{content.description}</p>
        </div>
        {dataError && <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">อ่านข้อมูลไม่สำเร็จ: {dataError}. ตรวจ migration, project ref และ allowlist ผู้ใช้ใน Supabase</div>}
        {panel}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <Link href="/dashboard" className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-stone-500 transition hover:text-stone-900"><ArrowLeft className="size-4" /> กลับภาพรวม</Link>
        <h1 className="text-3xl font-semibold tracking-tight text-stone-900">{content.title}</h1>
        <p className="mt-2 text-sm text-stone-500">{content.description}</p>
      </div>
      <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white px-6 text-center">
        <span className="mb-4 grid size-12 place-items-center rounded-2xl bg-rose-50 text-rose-700"><CircleDashed className="size-6" /></span>
        <h2 className="font-semibold text-stone-800">ส่วนนี้ยังไม่ได้ตั้งค่า</h2>
        <p className="mt-2 max-w-md text-sm leading-6 text-stone-500">หน้านี้เตรียมไว้สำหรับ Phase ถัดไป ขณะนี้ยังไม่มีตารางหรือข้อมูลร้านใน Supabase</p>
      </div>
    </div>
  );
}

export default function SectionPage(props: { params: Promise<{ section: string }> }) {
  return <Suspense fallback={<div className="mx-auto max-w-5xl"><div className="h-9 w-56 animate-pulse rounded bg-stone-200" /><div className="mt-6 h-72 animate-pulse rounded-2xl bg-stone-100" /><span className="sr-only">กำลังโหลดข้อมูล...</span></div>}><SectionContent {...props} /></Suspense>;
}
