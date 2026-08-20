import { NextResponse, type NextRequest } from "next/server"
import bcrypt from "bcryptjs"
import { DatabaseHelpers, getAllUsers } from "@service/database"

export async function GET() {
  try {
    const users = await getAllUsers()
    return NextResponse.json({ users })
  } catch (error) {
    console.error("[v0] Admin list users error:", error)
    return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { name, email, phone, password, user_type } = await request.json()

    if (!name || !email || !password || !user_type) {
      return NextResponse.json({ error: "Champs requis manquants" }, { status: 400 })
    }

    const password_hash = await bcrypt.hash(password, 10)
    const [firstName, ...lastNameParts] = name.split(" ")

    const result = await DatabaseHelpers.createUser({
      email: email.toLowerCase(),
      password_hash,
      first_name: firstName,
      last_name: lastNameParts.join(" "),
      phone,
      user_type,
    })

    const user = {
      id: result.id,
      name,
      email: email.toLowerCase(),
      phone,
      user_type,
      status: "active",
      total_orders: 0,
    }

    return NextResponse.json({ user, success: true })
  } catch (error) {
    console.error("[v0] Admin create user error:", error)
    return NextResponse.json({ error: "Failed to create user" }, { status: 500 })
  }
}
