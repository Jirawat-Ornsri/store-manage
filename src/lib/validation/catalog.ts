import { z } from "zod";

const optionalNumber = (schema: z.ZodNumber) => z.preprocess(
  (value) => value === "" || value === null ? undefined : Number(value),
  schema.optional(),
);

export const categorySchema = z.object({ name: z.string().trim().min(1).max(80) });
export const productSchema = z.object({
  sku: z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9_-]{0,39}$/),
  name: z.string().trim().min(1).max(120),
  price: z.preprocess((value) => Number(value), z.number().finite().nonnegative().max(9999999999.99)),
  is_active: z.enum(["true", "false"]).transform((value) => value === "true"),
});
export const inventorySchema = z.object({
  name: z.string().trim().min(1).max(120),
  category_id: z.string().uuid(),
  unit: z.enum(["kg", "g", "L", "ml", "pack", "piece"]).optional(),
  min_stock: optionalNumber(z.number().finite().nonnegative().max(99999999999.999)),
  cost_per_unit: optionalNumber(z.number().finite().nonnegative().max(9999999999.9999)),
  is_active: z.enum(["true", "false"]).transform((value) => value === "true"),
});
export const stockMovementSchema = z.object({
  inventory_item_id: z.string().uuid(),
  quantity: z.preprocess((value) => Number(value), z.number().finite().positive().max(99999999999.999)),
  direction: z.enum(["in", "out"]),
  movement_type: z.enum(["opening_balance", "purchase", "usage", "waste", "adjustment"]),
  note: z.string().trim().max(500).optional(),
}).superRefine((data, ctx) => {
  if ((data.movement_type === "opening_balance" || data.movement_type === "purchase") && data.direction !== "in") {
    ctx.addIssue({ code: "custom", message: "ยอดตั้งต้นและรับเข้าต้องเป็นจำนวนบวก", path: ["direction"] });
  }
  if ((data.movement_type === "usage" || data.movement_type === "waste") && data.direction !== "out") {
    ctx.addIssue({ code: "custom", message: "เบิกใช้และของเสียต้องเป็นจำนวนลบ", path: ["direction"] });
  }
});

export const recipeItemSchema = z.object({
  product_id: z.string().uuid("ไม่พบสินค้า"),
  inventory_item_id: z.string().uuid("ไม่พบวัตถุดิบ"),
  quantity: z.coerce.number().positive("ปริมาณต้องมากกว่า 0").max(999999999, "ปริมาณมากเกินไป"),
  unit: z.enum(["kg", "g", "L", "ml", "pack", "piece"], { message: "หน่วยไม่ถูกต้อง" }),
  is_optional: z.preprocess((value) => value === true || value === "true", z.boolean()),
  note: z.string().trim().max(500, "หมายเหตุต้องไม่เกิน 500 ตัวอักษร").optional(),
});

export const recipeSettingsSchema = z.object({
  product_id: z.string().uuid("ไม่พบสินค้า"),
  required_topping_portions: z.coerce.number().int("จำนวน portions ต้องเป็นจำนวนเต็ม").min(0).max(100),
});

export const toppingOptionSchema = z.object({
  product_id: z.string().uuid("ไม่พบสินค้า"),
  inventory_item_id: z.string().uuid("ไม่พบท็อปปิ้งในคลัง"),
  portion_grams: z.coerce.number().finite().positive("ปริมาณต่อ portion ต้องมากกว่า 0").max(999999),
  is_active: z.enum(["true", "false"]).transform((value) => value === "true"),
});

export const packagingRecipeSchema = z.object({
  product_id: z.string().uuid("ไม่พบสินค้า"),
  inventory_item_id: z.string().uuid("ไม่พบบรรจุภัณฑ์ในคลัง"),
  quantity: z.coerce.number().finite().positive("จำนวนใช้ต้องมากกว่า 0").max(999999999),
  unit: z.enum(["kg", "g", "L", "ml", "pack", "piece"], { message: "หน่วยไม่ถูกต้อง" }),
  note: z.string().trim().max(500, "หมายเหตุต้องไม่เกิน 500 ตัวอักษร").optional(),
});
