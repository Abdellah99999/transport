import { z } from "zod"

export const IncidentCreateSchema = z.object({
  order_id: z.number().int().positive("L'ID du colis est requis"),
  reported_by: z.number().int().positive().optional(),
  agency_id: z.number().int().positive().optional(),
  incident_type: z.enum([
    "damaged_package",
    "lost_package",
    "delivery_delayed",
    "recipient_absent",
    "wrong_address",
    "customer_refused",
    "payment_dispute",
    "other",
  ]),
  description: z.string().trim().min(5, "La description de l'incident doit comporter au moins 5 caractères").max(1000),
  priority: z.enum(["low", "medium", "high", "critical"]).default("medium"),
  photo_proof_url: z.string().url().optional().or(z.literal("")),
})

export const IncidentResolveSchema = z.object({
  resolution_notes: z.string().trim().min(5, "Les notes de résolution sont requises"),
  action_taken: z.enum(["retry_delivery", "return_to_sender", "refund_client", "closed_no_action"]),
  resolved_by: z.number().int().positive().optional(),
})

export type IncidentCreateInput = z.infer<typeof IncidentCreateSchema>
