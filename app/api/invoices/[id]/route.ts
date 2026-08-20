import { type NextRequest, NextResponse } from "next/server"

// GET /api/invoices/[id] - Get invoice details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: invoiceId } = await params

    // TODO: Fetch actual invoice from database
    const invoice = {
      id: Number.parseInt(invoiceId as string),
      invoice_number: `INV-2026-${invoiceId}`,
      amount: 250,
      status: "paid",
      period: "Jan-2026",
      created_at: new Date().toISOString()
    }

    return NextResponse.json({ invoice })
  } catch (error) {
    console.error("[Invoice] Error fetching invoice:", error)
    return NextResponse.json({ error: "Failed to fetch invoice" }, { status: 500 })
  }
}

// GET /api/invoices/[id]/download - Download invoice as PDF
export async function GET_DOWNLOAD(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: invoiceId } = await params

    // TODO: Generate PDF and return as blob
    // For now, return a placeholder response
    return new Response("PDF Invoice Content", {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="invoice-${invoiceId}.pdf"`
      }
    })
  } catch (error) {
    console.error("[Invoice] Error downloading invoice:", error)
    return NextResponse.json({ error: "Failed to download invoice" }, { status: 500 })
  }
}
