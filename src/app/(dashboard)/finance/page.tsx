import { connection } from "next/server";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import FinanceUI from "@/components/finance/finance-ui";

export const metadata = { title: "การเงิน" };

async function FinanceContent() {
  await connection();
  const supabase = await createClient();
  const [transactions, categories, sales] = await Promise.all([
    supabase.from("financial_transactions").select("id,transaction_type,transaction_date,name,category_id,amount,payment_method,note,source_type,source_id,created_at").order("transaction_date", { ascending: false }).order("created_at", { ascending: false }).limit(2000),
    supabase.from("financial_categories").select("id,name,transaction_type,slug,is_system").order("transaction_type").order("name"),
    supabase.from("sales").select("id,subtotal,total_cost,gross_profit,sold_at,payment_method").order("sold_at", { ascending: false }).limit(2000),
  ]);
  const error = transactions.error?.message ?? categories.error?.message ?? sales.error?.message ?? null;
  return <FinanceUI transactions={transactions.data ?? []} categories={categories.data ?? []} sales={sales.data ?? []} dataError={error} />;
}

export default function FinancePage() {
  return <Suspense fallback={<div className="mx-auto max-w-7xl space-y-6"><div className="h-10 w-48 animate-pulse rounded-xl bg-stone-200" /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">{Array.from({ length: 6 }, (_, index) => <div key={index} className="h-32 animate-pulse rounded-2xl bg-stone-100" />)}</div><div className="h-96 animate-pulse rounded-2xl bg-stone-100" /><span className="sr-only">กำลังโหลดข้อมูลการเงิน...</span></div>}><FinanceContent /></Suspense>;
}
