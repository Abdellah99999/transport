import { NextResponse } from "next/server"
import { RETURN_REASONS } from "@/lib/returns/reasons"

export async function GET() {
  return NextResponse.json({
    success: true,
    reasons: RETURN_REASONS,
  })
}
