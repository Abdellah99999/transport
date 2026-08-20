import { type NextRequest, NextResponse } from "next/server"

// GET /api/agency/invoices - List invoices for agency
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const agencyId = searchParams.get("agency_id")

    // TODO: Fetch invoices from database
    const invoices = [
      {
        id: 1,
        invoice_number: "INV-AG-2026-001",
        amount: 1250,
        status: "pending",
        client: "Boutique Express",
        created_at: new Date().toISOString()
      }
    ]

    return NextResponse.json({ invoices })
  } catch (error) {
    console.error("[Agency Invoices] Error fetching invoices:", error)
    return NextResponse.json({ error: "Failed to fetch invoices" }, { status: 500 })
  }
}

// POST /api/agency/invoices - Create invoice
export async function POST(request: NextRequest) {
  try {
    const invoiceData = await request.json()

    // TODO: Create invoice in database
    const newInvoice = {
      id: Math.floor(Math.random() * 1000),
      invoice_number: `INV-AG-${Date.now()}`,
      ...invoiceData,
      status: "pending",
      created_at: new Date().toISOString()
    }

    return NextResponse.json({ invoice: newInvoice }, { status: 201 })
  } catch (error) {
    console.error("[Agency Invoices] Error creating invoice:", error)
    return NextResponse.json({ error: "Failed to create invoice" }, { status: 500 })
  }
}
