import { type NextRequest, NextResponse } from "next/server"
import { getUserFromRequest } from "@/lib/auth/rbac"
import { DatabaseHelpers } from "@service/database"
import { confirmationQueue } from "@/lib/confirmation/workflow"

interface RawImportRow {
  recipient_name: string
  phone: string
  city: string
  address: string
  package_description: string
  cod_amount: number
  weight_kg?: number
}

export async function POST(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    const body = await request.json()
    const { rows, auto_confirm } = body

    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json({ error: "Tableau de lignes 'rows' requis et non vide" }, { status: 400 })
    }

    const importedOrders: any[] = []
    const errors: { row: number; field: string; error: string; data: any }[] = []

    const phoneRegex = /^(?:(?:\+|00)212|0)[5-7]\d{8}$/

    rows.forEach((row: RawImportRow, index: number) => {
      const rowNum = index + 1
      const normalizedPhone = (row.phone || "").trim().replace(/\s+/g, "")

      if (!row.recipient_name || row.recipient_name.trim().length < 2) {
        errors.push({ row: rowNum, field: "recipient_name", error: "Nom destinataire manquant (min 2 car)", data: row })
        return
      }

      if (!phoneRegex.test(normalizedPhone)) {
        errors.push({ row: rowNum, field: "phone", error: `Numéro marocain invalide : "${row.phone}"`, data: row })
        return
      }

      if (!row.city || row.city.trim().length < 2) {
        errors.push({ row: rowNum, field: "city", error: "Ville manquante", data: row })
        return
      }

      if (!row.address || row.address.trim().length < 3) {
        errors.push({ row: rowNum, field: "address", error: "Adresse incomplète", data: row })
        return
      }

      const cod = Number(row.cod_amount) || 0
      const weight = Number(row.weight_kg) || 1.0
      const orderId = Date.now() + index
      const trackingCode = `TIZ-IMP-${Math.floor(100000 + Math.random() * 900000)}`

      const confirmationStatus = auto_confirm ? "confirmed" : "pending_confirmation"

      confirmationQueue.set(orderId, {
        order_id: orderId,
        tracking_code: trackingCode,
        client_id: user?.id || 14,
        customer_name: row.recipient_name.trim(),
        customer_phone: normalizedPhone,
        delivery_city: row.city.trim(),
        delivery_address: row.address.trim(),
        package_description: row.package_description || "Colis Importé",
        cod_amount: cod,
        confirmation_status: confirmationStatus,
        confirmation_attempt_count: 0,
        attempts: [],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })

      importedOrders.push({
        row: rowNum,
        order_id: orderId,
        tracking_code: trackingCode,
        recipient_name: row.recipient_name,
        cod_amount: cod,
        status: confirmationStatus,
      })
    })

    return NextResponse.json({
      success: true,
      total_rows: rows.length,
      imported_count: importedOrders.length,
      failed_count: errors.length,
      imported_orders: importedOrders,
      errors,
      message: `Import terminé : ${importedOrders.length} colis créés avec succès, ${errors.length} erreurs.`,
    })
  } catch (error) {
    console.error("[Bulk Import] Error:", error)
    return NextResponse.json({ error: "Erreur lors de l'import en masse" }, { status: 500 })
  }
}
