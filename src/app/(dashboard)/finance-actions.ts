"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { financialCategorySchema, financialTransactionSchema } from "@/lib/validation/finance";

async function authorizedClient() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("กรุณาเข้าสู่ระบบอีกครั้ง");
  return supabase;
}

export async function saveFinancialTransaction(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const parsed = financialTransactionSchema.safeParse({ ...raw, id: String(raw.id ?? "") || undefined, amount: Number(raw.amount), note: String(raw.note ?? "") || undefined });
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "ข้อมูลรายการไม่ถูกต้อง");
  const supabase = await authorizedClient();
  const payload = { ...parsed.data, amount: parsed.data.amount.toFixed(2), note: parsed.data.note || null };
  const result = parsed.data.id
    ? await supabase.from("financial_transactions").update(payload).eq("id", parsed.data.id).eq("source_type", "manual")
    : await supabase.from("financial_transactions").insert({ ...payload, source_type: "manual" });
  if (result.error) throw new Error(result.error.message);
  revalidatePath("/finance");
}

export async function deleteFinancialTransaction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) throw new Error("ไม่พบรายการ");
  const supabase = await authorizedClient();
  const { error } = await supabase.from("financial_transactions").delete().eq("id", id).eq("source_type", "manual");
  if (error) throw new Error(error.message);
  revalidatePath("/finance");
}

export async function createFinancialCategory(formData: FormData) {
  const parsed = financialCategorySchema.safeParse({ name: String(formData.get("name") ?? ""), transaction_type: String(formData.get("transaction_type") ?? "expense") });
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "ข้อมูลหมวดหมู่ไม่ถูกต้อง");
  const supabase = await authorizedClient();
  const slug = `${parsed.data.transaction_type}-${crypto.randomUUID()}`;
  const { error } = await supabase.from("financial_categories").insert({ ...parsed.data, slug });
  if (error) throw new Error(error.message);
  revalidatePath("/finance");
}
