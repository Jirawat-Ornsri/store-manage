"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type FavoriteTopping = { inventory_item_id: string; portions: number };

async function ownerClient() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("กรุณาเข้าสู่ระบบอีกครั้ง");
  return supabase;
}

function readPayload(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const raw = String(formData.get("toppings") ?? "[]");
  let toppings: FavoriteTopping[];
  try { toppings = JSON.parse(raw); } catch { throw new Error("ชุดท็อปปิ้งไม่ถูกต้อง"); }
  if (!name || name.length > 80 || !Array.isArray(toppings) || toppings.length === 0) throw new Error("กรุณาระบุชื่อและท็อปปิ้งอย่างน้อย 1 รายการ");
  if (toppings.some((item) => !item.inventory_item_id || !Number.isInteger(item.portions) || item.portions < 1)) throw new Error("ข้อมูลท็อปปิ้งไม่ถูกต้อง");
  return { name, toppings };
}

export async function saveFavoriteSet(formData: FormData) {
  const payload = readPayload(formData);
  const id = String(formData.get("id") ?? "");
  const supabase = await ownerClient();
  const result = id
    ? await supabase.from("pos_favorite_sets").update({ name: payload.name, toppings: payload.toppings }).eq("id", id)
    : await supabase.from("pos_favorite_sets").insert(payload);
  if (result.error) throw new Error(result.error.message.includes("unique") ? "มีชื่อชุดนี้แล้ว" : result.error.message);
  revalidatePath("/pos");
}

export async function deleteFavoriteSet(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) throw new Error("ไม่พบชุดท็อปปิ้ง");
  const supabase = await ownerClient();
  const { error } = await supabase.from("pos_favorite_sets").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/pos");
}
