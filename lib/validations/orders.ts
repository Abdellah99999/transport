import { z } from "zod"

export const VALID_ORDER_STATUSES = [
  "pending",
  "assigned",
  "picked_up",
  "agency_a_entry",
  "transit_prep",
  "inter_agency_transit",
  "agency_b_entry",
  "delivery_assigned",
  "delivering",
  "delivered",
  "cancelled",
  "returned",
] as const

export const OrderCreateSchema = z.object({
  client_id: z.number().int().positive().optional(),
  recipient_name: z.string().trim().min(2, "Le nom du destinataire est requis (min 2 car)").max(100),
  recipient_phone: z.string().trim().regex(/^(\+212|0)([5-7])\d{8}$/, "Numéro de téléphone marocain invalide").optional(),
  pickup_address: z.string().trim().min(3, "Adresse de ramassage requise"),
  pickup_city: z.string().trim().min(2, "Ville de ramassage requise"),
  delivery_address: z.string().trim().min(3, "Adresse de livraison requise"),
  delivery_city: z.string().trim().min(2, "Ville de livraison requise"),
  package_description: z.string().trim().min(2, "Description du colis requise").max(500),
  package_weight: z.number().positive("Le poids doit être supérieur à 0").max(1000).default(1),
  package_type: z.enum(["standard", "fragile", "document", "valeur", "lourd"]).default("standard"),
  delivery_fee: z.number().nonnegative("Les frais de livraison doivent être positifs").default(35),
  cod_amount: z.number().nonnegative("Le montant COD ne peut pas être négatif").default(0),
  payment_method: z.enum(["cash", "cod", "prepaid", "monthly"]).default("cod"),
  notes: z.string().trim().max(1000).optional(),
})

export const OrderStatusUpdateSchema = z.object({
  status: z.enum(VALID_ORDER_STATUSES),
  driver_id: z.number().int().positive().optional(),
  courier_id: z.number().int().positive().optional(),
  agency_id: z.number().int().positive().optional(),
  notes: z.string().trim().max(500).optional(),
})

export type OrderCreateInput = z.infer<typeof OrderCreateSchema>
export type OrderStatusUpdateInput = z.infer<typeof OrderStatusUpdateSchema>
