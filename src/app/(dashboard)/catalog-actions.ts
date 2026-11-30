"use server";

import { revalidatePath, refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { categorySchema, inventorySchema, productSchema, recipeItemSchema, stockMovementSchema } from "@/lib/validation/catalog";

export type ActionState = { error?: string; success?: string };
const failed = (error: string): ActionState => ({ error });
const field = (formData: FormData, key: string) => formData.get(key) ?? "";

export async function mutateCatalog(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const entity = String(field(formData, "entity"));
  const intent = String(field(formData, "intent"));
  const id = String(field(formData, "id"));
  if (!["category", "inventory", "product"].includes(entity)) return failed("ไม่รู้จักประเภทรายการ");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return failed("กรุณาเข้าสู่ระบบอีกครั้ง");

  if (intent === "delete") {
    if (!id) return failed("ไม่พบรายการที่ต้องการลบ");
    const table = entity === "category" ? "categories" : entity === "inventory" ? "inventory_items" : "products";
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) return failed(error.code === "23503" ? "รายการนี้ถูกใช้งานอยู่ จึงลบไม่ได้" : "ลบข้อมูลไม่สำเร็จ");
  } else if (entity === "category") {
    const parsed = categorySchema.safeParse({ name: field(formData, "name") });
    if (!parsed.success) return failed(parsed.error.issues[0]?.message ?? "ชื่อหมวดหมู่ไม่ถูกต้อง");
    const query = id
      ? supabase.from("categories").update(parsed.data).eq("id", id)
      : supabase.from("categories").insert(parsed.data);
    const { error } = await query;
    if (error) return failed(error.code === "23505" ? "ชื่อหมวดหมู่นี้มีแล้ว" : "บันทึกหมวดหมู่ไม่สำเร็จ");
  } else if (entity === "product") {
    const parsed = productSchema.safeParse({ sku: field(formData, "sku"), name: field(formData, "name"), price: field(formData, "price"), is_active: field(formData, "is_active") });
    if (!parsed.success) return failed(parsed.error.issues[0]?.message ?? "ข้อมูลสินค้าไม่ถูกต้อง");
    const query = id
      ? supabase.from("products").update(parsed.data).eq("id", id)
      : supabase.from("products").insert(parsed.data);
    const { error } = await query;
    if (error) return failed(error.code === "23505" ? "SKU นี้มีแล้ว" : "บันทึกสินค้าไม่สำเร็จ");
  } else if (entity === "inventory") {
    const parsed = inventorySchema.safeParse({ name: field(formData, "name"), category_id: field(formData, "category_id"), unit: field(formData, "unit") || undefined, min_stock: field(formData, "min_stock"), cost_per_unit: field(formData, "cost_per_unit"), is_active: field(formData, "is_active") });
    if (!parsed.success) return failed(parsed.error.issues[0]?.message ?? "ข้อมูลคลังไม่ถูกต้อง");
    if (id) {
      // Selecting the affected id is intentional: PostgREST can return no
      // error when RLS filters an UPDATE to zero rows.
      const { data, error } = await supabase
        .from("inventory_items")
        .update(parsed.data)
        .eq("id", id)
        .select("id");
      if (error) return failed(error.code === "42501" ? "ไม่มีสิทธิ์แก้ไขรายการนี้" : `บันทึกรายการคลังไม่สำเร็จ: ${error.message}`);
      if (!data?.length) return failed("แก้ไขไม่สำเร็จ: ไม่พบรายการ หรือบัญชีนี้ยังไม่ได้รับอนุญาต");
    } else {
      const { error } = await supabase.from("inventory_items").insert(parsed.data);
      if (error) return failed(`เพิ่มรายการคลังไม่สำเร็จ: ${error.message}`);
    }
  } else return failed("ไม่รู้จักประเภทรายการ");

  const path = entity === "category" ? "/categories" : entity === "inventory" ? "/inventory" : "/products";
  revalidatePath(path);
  revalidatePath("/inventory");
  refresh();
  return { success: intent === "delete" ? "ลบรายการแล้ว" : "บันทึกเรียบร้อย" };
}

export async function recordStockMovement(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = stockMovementSchema.safeParse({
    inventory_item_id: field(formData, "inventory_item_id"), quantity: field(formData, "quantity"),
    direction: field(formData, "direction"), movement_type: field(formData, "movement_type"), note: field(formData, "note") || undefined,
  });
  if (!parsed.success) return failed(parsed.error.issues[0]?.message ?? "ข้อมูลการเปลี่ยนสต็อกไม่ถูกต้อง");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return failed("กรุณาเข้าสู่ระบบอีกครั้ง");
  const delta = parsed.data.direction === "in" ? parsed.data.quantity : -parsed.data.quantity;
  const { error } = await supabase.rpc("record_stock_movement", {
    p_inventory_item_id: parsed.data.inventory_item_id,
    p_quantity_delta: delta,
    p_movement_type: parsed.data.movement_type,
    p_note: parsed.data.note ?? null,
  });
  if (error) return failed(error.message.includes("negative") ? "สต็อกคงเหลือไม่พอสำหรับจำนวนนี้" : error.message.includes("opening balance") ? "รายการนี้มียอดตั้งต้นแล้ว หรือยังไม่ตั้งยอดตั้งต้น" : "บันทึกการเคลื่อนไหวไม่สำเร็จ");
  revalidatePath("/inventory");
  return { success: "อัปเดตยอดและบันทึกประวัติเรียบร้อย" };
}

export async function mutateRecipeItem(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const id = String(field(formData, "id"));
  const intent = String(field(formData, "intent"));
  const productId = String(field(formData, "product_id"));
  if (!productId) return failed("ไม่พบสินค้าที่ต้องการจัดการสูตร");

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return failed("กรุณาเข้าสู่ระบบอีกครั้ง");

  if (intent === "delete") {
    if (!id) return failed("ไม่พบรายการวัตถุดิบในสูตร");
    const { data, error } = await supabase
      .from("recipe_items")
      .delete()
      .eq("id", id)
      .eq("product_id", productId)
      .select("id");
    if (error) return failed("ลบวัตถุดิบจากสูตรไม่สำเร็จ");
    if (!data?.length) return failed("ลบไม่สำเร็จ: ไม่พบรายการ หรือบัญชีนี้ยังไม่ได้รับอนุญาต");
  } else {
    const parsed = recipeItemSchema.safeParse({
      product_id: productId,
      inventory_item_id: field(formData, "inventory_item_id"),
      quantity: field(formData, "quantity"),
      unit: field(formData, "unit"),
      is_optional: field(formData, "is_optional"),
      note: field(formData, "note") || undefined,
    });
    if (!parsed.success) return failed(parsed.error.issues[0]?.message ?? "ข้อมูลสูตรไม่ถูกต้อง");

    const query = id
      ? supabase.from("recipe_items").update({ inventory_item_id: parsed.data.inventory_item_id, quantity: parsed.data.quantity, unit: parsed.data.unit, is_optional: parsed.data.is_optional, note: parsed.data.note ?? null }).eq("id", id).eq("product_id", productId).select("id")
      : supabase.from("recipe_items").insert(parsed.data).select("id");
    const { data, error } = await query;
    if (error) {
      if (error.code === "23505") return failed("วัตถุดิบนี้มีอยู่ในสูตรแล้ว");
      if (error.message.includes("active") || error.message.includes("unit")) return failed("วัตถุดิบต้องยังใช้งานอยู่และมีหน่วยตรงกับคลัง");
      return failed("บันทึกรายการสูตรไม่สำเร็จ");
    }
    if (!data?.length) return failed("บันทึกไม่สำเร็จ: ไม่พบรายการสูตร หรือบัญชีนี้ยังไม่ได้รับอนุญาต");
  }

  revalidatePath("/recipes");
  refresh();
  return { success: intent === "delete" ? "ลบวัตถุดิบออกจากสูตรแล้ว" : "บันทึกรายการสูตรแล้ว" };
}
