import { Router, Request, Response } from "express"

export const returnsRouter = Router()

const RETURN_REASONS = [
  { code: "refus_client", label_fr: "Refus du client (Changement d'avis)", label_ar: "رفض الزبون", category: "client" },
  { code: "injoignable", label_fr: "Client injoignable après tentatives", label_ar: "الزبون لا يجيب", category: "client" },
  { code: "adresse_incorrecte", label_fr: "Adresse erronée / Zone non couverte", label_ar: "العنوان غير صحيح", category: "address" },
  { code: "colis_endommage", label_fr: "Colis endommagé", label_ar: "طرد تالف", category: "package" },
  { code: "autre", label_fr: "Autre motif spécifique", label_ar: "سبب آخر", category: "logistics" },
]

returnsRouter.get("/reasons", (req: Request, res: Response) => {
  return res.json({ success: true, reasons: RETURN_REASONS })
})

returnsRouter.post("/process", (req: Request, res: Response) => {
  const { order_id, reason_code, decision, return_fee, charge_to, notes } = req.body

  if (!order_id || !reason_code || !decision) {
    return res.status(400).json({ error: "order_id, reason_code et decision requis" })
  }

  return res.json({
    success: true,
    order_id: Number(order_id),
    decision,
    reason_code,
    return_fee: return_fee || 0,
    charge_to: charge_to || "client",
    status: decision === "reschedule" ? "delivery_assigned" : "returned",
    message: `Traitement retour (${decision}) validé avec succès.`,
  })
})
