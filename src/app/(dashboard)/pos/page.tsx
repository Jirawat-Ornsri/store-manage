import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { PosScreen } from "@/components/sales/pos";

async function PosContent() {
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase.from("products").select("id,sku,name,price").eq("is_active", true).order("name");
  return <div>{error ? <div role="alert" className="mx-auto max-w-5xl rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">อ่านสินค้าไม่สำเร็จ: {error.message}</div> : <PosScreen products={data ?? []} />}</div>;
}

export default function PosPage() {
  return <Suspense fallback={<div className="mx-auto max-w-7xl"><div className="h-9 w-48 animate-pulse rounded bg-stone-200" /><div className="mt-6 h-96 animate-pulse rounded-2xl bg-stone-100" /><span className="sr-only">กำลังโหลดหน้าขาย...</span></div>}><PosContent /></Suspense>;
}
