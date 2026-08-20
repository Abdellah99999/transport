import { Router, Request, Response } from "express"

export const analyticsRouter = Router()

analyticsRouter.get("/business", (req: Request, res: Response) => {
  return res.json({
    success: true,
    analytics: {
      total_created: 148,
      total_confirmed: 122,
      total_delivered: 108,
      total_returned: 14,
      confirmation_rate: 82,
      delivery_rate: 88,
      return_rate: 11,
      total_cod_collected: 48500.0,
      total_delivery_fees: 4200.0,
      net_cod_payable: 44300.0,
      alerts: [
        {
          client_id: 19,
          client_name: "ECommerce Shop Morocco",
          return_rate: 18.5,
          risk_level: "medium",
          warning: "Taux de retour > 15%. Vérifier la qualité de confirmation.",
        },
      ],
    },
  })
})
