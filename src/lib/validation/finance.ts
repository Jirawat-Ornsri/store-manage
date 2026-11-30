import { z } from "zod";

export const financialTransactionSchema = z.object({
  id: z.preprocess((value) => value === "" ? undefined : value, z.string().uuid("รหัสรายการไม่ถูกต้อง").optional()),
  transaction_type: z.enum(["income", "expense"]),
  transaction_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "วันที่ไม่ถูกต้อง"),
  name: z.string().trim().min(1, "กรุณาระบุชื่อรายการ").max(160),
  category_id: z.string().uuid("กรุณาเลือกหมวดหมู่"),
  amount: z.coerce.number().positive("จำนวนเงินต้องมากกว่า 0").multipleOf(0.01, "จำนวนเงินต้องมีทศนิยมไม่เกิน 2 ตำแหน่ง"),
  payment_method: z.enum(["cash", "transfer"]),
  note: z.string().trim().max(500).optional(),
});

export const financialCategorySchema = z.object({
  name: z.string().trim().min(1, "กรุณาระบุชื่อหมวดหมู่").max(80),
  transaction_type: z.enum(["income", "expense"]),
});
