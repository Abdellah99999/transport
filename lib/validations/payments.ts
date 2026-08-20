import { z } from "zod"

export const PaymentCreateSchema = z.object({
  order_id: z.number().int().positive("L'ID de la commande est requis"),
  amount: z.number().positive("Le montant doit être supérieur à 0"),
  payment_type: z.enum(["delivery_fee", "cod", "tax", "insurance", "refund"]).default("cod"),
  payment_method: z.enum(["cash", "credit_card", "bank_transfer", "monthly", "wallet"]).default("cash"),
  collected_by: z.number().int().positive().optional(),
  reference_number: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(500).optional(),
})

export const PaymentStatusUpdateSchema = z.object({
  status: z.enum(["pending", "completed", "failed", "refunded"]),
  notes: z.string().trim().max(500).optional(),
})

export type PaymentCreateInput = z.infer<typeof PaymentCreateSchema>
