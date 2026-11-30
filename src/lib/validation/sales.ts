import { z } from "zod";

export const saleInputSchema = z.object({
  payment_method: z.enum(["cash", "transfer"]),
  amount_received: z.coerce.number().finite().nonnegative().max(999999999999.99),
  items: z.array(z.object({ product_id: z.string().uuid(), quantity: z.coerce.number().finite().positive().max(999999999), toppings: z.array(z.object({ inventory_item_id: z.string().uuid(), portions: z.coerce.number().int().positive().max(100) })).max(100).default([]) })).min(1).max(100),
  client_token: z.string().uuid(),
});

export type SaleActionState = {
  error?: string;
  success?: string;
  receipt_number?: string;
  subtotal?: string | number;
  change_amount?: string | number;
  stock_status?: "deducted" | "not_deducted_recipe_not_ready";
};
