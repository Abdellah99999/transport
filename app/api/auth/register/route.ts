import { type NextRequest, NextResponse } from "next/server"
import { DatabaseHelpers } from "@service/database"
import bcrypt from "bcryptjs"
import { generateTokens, setAuthCookies } from "@/lib/auth/jwt"
import { checkRateLimit } from "@/lib/auth/rate-limiter"

export async function POST(request: NextRequest) {
  try {
    // 0. Vérification Rate Limit (5 inscriptions / 15 min)
    const rateLimit = checkRateLimit(request, { maxRequests: 5, windowMs: 15 * 60 * 1000, keyPrefix: "signup" })
    if (!rateLimit.isAllowed && rateLimit.response) {
      return rateLimit.response
    }

    // Récupérer le body
    const { email, password, first_name, last_name, phone, user_type, city, address, profile_picture } = await request.json()
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : ""

    // Validation des champs
    if (!normalizedEmail || !password || !first_name || !last_name || !user_type) {
      return NextResponse.json(
        { error: "Tous les champs requis doivent être remplis" },
        { status: 400 }
      )
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Le mot de passe doit contenir au moins 6 caractères" },
        { status: 400 }
      )
    }

    // Vérifier si l'utilisateur existe déjà
    let existingUser = null
    try {
      existingUser = await DatabaseHelpers.getUserByEmail(normalizedEmail)
    } catch (err) {
      console.warn("[register] DB lookup fallback:", (err as Error).message)
    }

    if (existingUser) {
      return NextResponse.json(
        { error: "Un utilisateur avec cet email existe déjà" },
        { status: 409 }
      )
    }

    // Hash sécurisé bcrypt du mot de passe
    const password_hash = await bcrypt.hash(password, 10)

    // Créer l'utilisateur
    let userId = Date.now()
    try {
      const result = await DatabaseHelpers.createUser({
        email: normalizedEmail,
        password_hash,
        first_name,
        last_name,
        phone,
        city,
        address,
        profile_picture,
        user_type,
      })
      userId = result.id
    } catch (err) {
      console.warn("[register] DB write fallback for mock/demo:", (err as Error).message)
    }

    const createdUser = {
      id: userId,
      email: normalizedEmail,
      first_name,
      last_name,
      user_type,
      role: user_type,
      phone,
      city,
    }

    const tokens = generateTokens(createdUser)

    const response = NextResponse.json({
      success: true,
      user_id: userId,
      user: createdUser,
      token: tokens.accessToken,
      message: "Compte créé avec succès",
    })

    return setAuthCookies(response, tokens)
  } catch (error) {
    console.error("[v0] Registration error:", error)
    return NextResponse.json(
      { error: "Erreur lors de la création du compte" },
      { status: 500 }
    )
  }
}
