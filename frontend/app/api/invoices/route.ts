import { type NextRequest, NextResponse } from "next/server"
import { DatabaseHelpers } from "@service/database"

// GET /api/invoices - List all invoices for user
// GET /api/invoices?client_id=123
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const clientId = searchParams.get("client_id")

    // TODO: Filter invoices by client_id when database is set up
    // For now, return mock invoices
    const invoices = [
      {
        id: 1,
        invoice_number: "INV-2026-001",
        amount: 250,
        status: "paid",
        period: "Jan-2026",
        created_at: new Date(Date.now() - 25 * 86400000).toISOString(),
        due_date: new Date(Date.now() - 5 * 86400000).toISOString()
      },
      {
        id: 2,
        invoice_number: "INV-2026-002",
        amount: 180,
        status: "pending",
        period: "Jan-2026",
        created_at: new Date().toISOString(),
        due_date: new Date(Date.now() + 30 * 86400000).toISOString()
      }
    ]

    return NextResponse.json({ invoices })
  } catch (error) {
    console.error("[Invoices] Error fetching invoices:", error)
    return NextResponse.json({ error: "Failed to fetch invoices" }, { status: 500 })
  }
}

// POST /api/invoices - Create invoice
export async function POST(request: NextRequest) {
  try {
    const invoiceData = await request.json()

    // TODO: Implement invoice creation
    const newInvoice = {
      id: Math.floor(Math.random() * 1000),
      invoice_number: `INV-${Date.now()}`,
      ...invoiceData,
      created_at: new Date().toISOString()
    }

    return NextResponse.json({ invoice: newInvoice }, { status: 201 })
  } catch (error) {
    console.error("[Invoices] Error creating invoice:", error)
    return NextResponse.json({ error: "Failed to create invoice" }, { status: 500 })
  }
}
