import { NextResponse, type NextRequest } from "next/server"
import { getUserById } from "@service/database"

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const userId = Number(params.id)
    if (isNaN(userId)) {
      return NextResponse.json({ error: "Invalid user ID" }, { status: 400 })
    }

    const user = await getUserById(userId)
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    return NextResponse.json({ user })
  } catch (error) {
    console.error("GET user error:", error)
    return NextResponse.json({ error: "Failed to fetch user" }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const userId = Number(params.id)
    const body = await request.json()

    // TODO: Implement updateUser in database
    console.log("Updating user", userId, "with data", body)
    return NextResponse.json({
      success: true,
      message: "User update not yet implemented",
    })
  } catch (error) {
    console.error("PUT user error:", error)
    return NextResponse.json({ error: "Failed to update user" }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const userId = Number(params.id)
    // TODO: Implement deleteUser in database
    console.log("Deleting user", userId)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("DELETE user error:", error)
    return NextResponse.json({ error: "Failed to delete user" }, { status: 500 })
  }
}
