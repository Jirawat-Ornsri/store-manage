"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { saleInputSchema, type SaleActionState } from "@/lib/validation/sales";

export async function recordSale(_previous: SaleActionState, formData: FormData): Promise<SaleActionState> {
  const raw = String(formData.get("payload") ?? "");
  let input: unknown;
  try { input = JSON.parse(raw); } catch { return { error: "ข้อมูลการขายไม่ถูกต้อง" }; }
  const parsed = saleInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "ข้อมูลการขายไม่ถูกต้อง" };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "กรุณาเข้าสู่ระบบอีกครั้ง" };

  const { data, error } = await supabase.rpc("record_sale_with_cost", {
    p_client_token: parsed.data.client_token,
    p_payment_method: parsed.data.payment_method,
    p_amount_received: parsed.data.amount_received,
    p_items: parsed.data.items,
  });
  if (error) {
    const message = error.message.toLowerCase();
    console.error("record_sale RPC failed", { code: error.code, message: error.message, details: error.details, hint: error.hint });
    if ((message.includes("record_sale") || message.includes("record_sale_with_cost")) && (message.includes("does not exist") || message.includes("not found"))) {
      return { error: "ยังไม่ได้ติดตั้ง migration POS ล่าสุด: กรุณารัน 202611300006_sales_cost_snapshot.sql ใน Supabase ก่อน" };
    }
    if (message.includes("not authorized") || error.code === "42501") {
      return { error: "บัญชีนี้ยังไม่มีสิทธิ์เจ้าของร้านใน Supabase: เพิ่ม UUID ในตาราง authorized_users ก่อน" };
    }
    if (message.includes("relation") && (message.includes("sales") || message.includes("sale_items"))) {
      return { error: "ยังไม่มีตารางระบบขายใน Supabase: กรุณารัน migration POS ก่อน" };
    }
    if (message.includes("insufficient stock") || message.includes("recipe not ready")) return { error: "สต็อกหรือสูตรไม่พร้อม จึงยังไม่บันทึกรายการขาย" };
    if (message.includes("cash received is insufficient")) return { error: "จำนวนเงินสดที่รับมาไม่พอชำระยอดขาย" };
    if (message.includes("transfer amount")) return { error: "ยอดเงินโอนต้องเท่ากับยอดที่ต้องชำระ" };
    if (message.includes("active product")) return { error: "มีสินค้าบางรายการปิดขายหรือไม่พบข้อมูลล่าสุด กรุณาเริ่มรายการใหม่" };
    return { error: process.env.NODE_ENV === "production" ? "บันทึกการขายไม่สำเร็จ กรุณาตรวจสอบการตั้งค่า Supabase แล้วลองใหม่อีกครั้ง" : `บันทึกการขายไม่สำเร็จ: ${error.message}` };
  }
  const result = Array.isArray(data) ? data[0] : data;
  if (!result) return { error: "ระบบไม่ส่งผลการบันทึกกลับมา" };
  revalidatePath("/pos");
  revalidatePath("/sales");
  revalidatePath("/dashboard");
  return {
    success: result.already_recorded ? "รายการนี้ถูกบันทึกไว้แล้ว" : "บันทึกการขายเรียบร้อย",
    receipt_number: result.receipt_number,
    subtotal: result.subtotal,
    change_amount: result.change_amount,
    stock_status: result.stock_status,
  };
}
