import { type NextRequest, NextResponse } from "next/server"
import pool from "@/lib/mysql"
import bcrypt from "bcryptjs"
import { RowDataPacket } from "mysql2"

// Comptes de démonstration préconfigurés en fallback
const DEMO_USERS: Record<string, any> = {
  // Super Admin
  "superadmin@tizla.ma": {
    id: 1,
    email: "superadmin@tizla.ma",
    first_name: "Super",
    last_name: "Admin",
    user_type: "super_admin",
    role: "super_admin",
    city: "Casablanca",
    phone: "+212600000000",
    status: "active",
  },
  // Admins
  "admin@tizla.ma": {
    id: 2,
    email: "admin@tizla.ma",
    first_name: "Admin",
    last_name: "National",
    user_type: "admin",
    role: "admin",
    city: "Casablanca",
    phone: "+212600000001",
    status: "active",
  },
  "admin.north@tizla.ma": {
    id: 3,
    email: "admin.north@tizla.ma",
    first_name: "Admin",
    last_name: "Nord",
    user_type: "admin",
    role: "admin",
    city: "Tanger",
    phone: "+212600000002",
    status: "active",
  },
  "admin@tizla.com": {
    id: 2,
    email: "admin@tizla.com",
    first_name: "Admin",
    last_name: "Système",
    user_type: "admin",
    role: "admin",
    city: "Casablanca",
    status: "active",
  },
  "admin@tizla.dz": {
    id: 2,
    email: "admin@tizla.dz",
    first_name: "Admin",
    last_name: "National",
    user_type: "admin",
    role: "admin",
    city: "Casablanca",
    status: "active",
  },
  // Agents d'agence
  "agent.casa@tizla.ma": {
    id: 4,
    email: "agent.casa@tizla.ma",
    first_name: "Hamza",
    last_name: "Benali",
    user_type: "agency",
    role: "agency",
    agency_id: 1,
    agency_name: "Casablanca Centre",
    city: "Casablanca",
    phone: "+212611111111",
    status: "active",
  },
  "agent.rabat@tizla.ma": {
    id: 5,
    email: "agent.rabat@tizla.ma",
    first_name: "Farid",
    last_name: "Rbati",
    user_type: "agency",
    role: "agency",
    agency_id: 2,
    agency_name: "Rabat Hay Riad",
    city: "Rabat",
    phone: "+212622222222",
    status: "active",
  },
  "agent.fes@tizla.ma": {
    id: 6,
    email: "agent.fes@tizla.ma",
    first_name: "Yassine",
    last_name: "Fassi",
    user_type: "agency",
    role: "agency",
    agency_id: 3,
    agency_name: "Fès Ville Nouvelle",
    city: "Fès",
    phone: "+212633333333",
    status: "active",
  },
  "agent.marrakech@tizla.ma": {
    id: 7,
    email: "agent.marrakech@tizla.ma",
    first_name: "Said",
    last_name: "Bahri",
    user_type: "agency",
    role: "agency",
    agency_id: 4,
    agency_name: "Marrakech Gueliz",
    city: "Marrakech",
    phone: "+212644444444",
    status: "active",
  },
  "magasiniera@tizla.com": {
    id: 4,
    email: "magasiniera@tizla.com",
    first_name: "Magasinier",
    last_name: "Agence",
    user_type: "agency",
    role: "agency",
    agency_id: 1,
    city: "Casablanca",
    status: "active",
  },
  "agent.casa@tizla.dz": {
    id: 4,
    email: "agent.casa@tizla.dz",
    first_name: "Hamza",
    last_name: "Benali",
    user_type: "agency",
    role: "agency",
    agency_id: 2,
    city: "Casablanca",
    status: "active",
  },
  // Livreurs
  "driver.ahmed@tizla.ma": {
    id: 8,
    email: "driver.ahmed@tizla.ma",
    first_name: "Ahmed",
    last_name: "Mansouri",
    user_type: "driver",
    role: "driver",
    city: "Casablanca",
    vehicle_type: "Moto (Honda 125)",
    vehicle_plate: "12345-A-1",
    phone: "+212655555555",
    rating: 4.8,
    status: "active",
  },
  "driver.youssef@tizla.ma": {
    id: 9,
    email: "driver.youssef@tizla.ma",
    first_name: "Youssef",
    last_name: "Alaoui",
    user_type: "driver",
    role: "driver",
    city: "Casablanca",
    vehicle_type: "Moto (Yamaha)",
    phone: "+212666666666",
    rating: 4.7,
    status: "active",
  },
  "driver.karim@tizla.ma": {
    id: 10,
    email: "driver.karim@tizla.ma",
    first_name: "Karim",
    last_name: "Tazi",
    user_type: "driver",
    role: "driver",
    city: "Rabat",
    vehicle_type: "Voiture (Dacia)",
    phone: "+212677777777",
    rating: 4.6,
    status: "active",
  },
  "driver.samir@tizla.ma": {
    id: 11,
    email: "driver.samir@tizla.ma",
    first_name: "Samir",
    last_name: "Bennani",
    user_type: "driver",
    role: "driver",
    city: "Fès",
    vehicle_type: "Fourgon (Renault)",
    phone: "+212688888888",
    rating: 4.5,
    status: "active",
  },
  "livreur@tizla.com": {
    id: 8,
    email: "livreur@tizla.com",
    first_name: "Karim",
    last_name: "Livreur",
    user_type: "driver",
    role: "driver",
    city: "Casablanca",
    status: "active",
  },
  "livreur@tizla.dz": {
    id: 8,
    email: "livreur@tizla.dz",
    first_name: "Karim",
    last_name: "Mansouri",
    user_type: "driver",
    role: "driver",
    city: "Casablanca",
    status: "active",
  },
  // Transporteurs / Transitaires
  "courier.rashid@tizla.ma": {
    id: 12,
    email: "courier.rashid@tizla.ma",
    first_name: "Rashid",
    last_name: "Routier",
    user_type: "transporter",
    role: "transporter",
    city: "Casablanca",
    vehicle_type: "Fourgon 3.5T",
    capacity: "500 kg",
    phone: "+212699999999",
    rating: 4.9,
    status: "active",
  },
  "courier.hicham@tizla.ma": {
    id: 13,
    email: "courier.hicham@tizla.ma",
    first_name: "Hicham",
    last_name: "Transit",
    user_type: "transporter",
    role: "transporter",
    city: "Rabat",
    vehicle_type: "Fourgon 3.5T",
    capacity: "500 kg",
    phone: "+212610101010",
    rating: 4.8,
    status: "active",
  },
  "chauffeur@tizla.com": {
    id: 12,
    email: "chauffeur@tizla.com",
    first_name: "Youssef",
    last_name: "Chauffeur",
    user_type: "transporter",
    role: "transporter",
    city: "Casablanca",
    status: "active",
  },
  "chauffeur@tizla.dz": {
    id: 12,
    email: "chauffeur@tizla.dz",
    first_name: "Youssef",
    last_name: "Transit",
    user_type: "transporter",
    role: "transporter",
    city: "Casablanca",
    status: "active",
  },
  // Clients Individuels
  "client.ahmed@gmail.com": {
    id: 14,
    email: "client.ahmed@gmail.com",
    first_name: "Ahmed",
    last_name: "Benali",
    user_type: "client",
    role: "client",
    city: "Casablanca",
    address: "23 Rue Anfa, Casablanca",
    phone: "+212612345678",
    points: 120,
    status: "active",
  },
  "client.fatima@gmail.com": {
    id: 15,
    email: "client.fatima@gmail.com",
    first_name: "Fatima",
    last_name: "Zahra",
    user_type: "client",
    role: "client",
    city: "Rabat",
    address: "Hay Riad, Rabat",
    phone: "+212623456789",
    points: 80,
    status: "active",
  },
  "client.omar@gmail.com": {
    id: 16,
    email: "client.omar@gmail.com",
    first_name: "Omar",
    last_name: "Idrissi",
    user_type: "client",
    role: "client",
    city: "Fès",
    phone: "+212634567890",
    points: 180,
    status: "active",
  },
  "client.sara@gmail.com": {
    id: 17,
    email: "client.sara@gmail.com",
    first_name: "Sara",
    last_name: "El Amrani",
    user_type: "client",
    role: "client",
    city: "Marrakech",
    phone: "+212645678901",
    points: 60,
    status: "active",
  },
  "client@tizla.com": {
    id: 14,
    email: "client@tizla.com",
    first_name: "Hassan",
    last_name: "Client",
    user_type: "client",
    role: "client",
    city: "Casablanca",
    status: "active",
  },
  "client@tizla.dz": {
    id: 14,
    email: "client@tizla.dz",
    first_name: "Hassan",
    last_name: "Benali",
    user_type: "client",
    role: "client",
    city: "Casablanca",
    status: "active",
  },
  // Clients Professionnels B2B
  "contact@boutique-express.ma": {
    id: 18,
    email: "contact@boutique-express.ma",
    first_name: "Boutique",
    last_name: "Express",
    company_name: "Boutique Express SARL",
    user_type: "client",
    role: "account_client",
    city: "Casablanca",
    credit_limit: 5000,
    phone: "+212522000000",
    status: "active",
  },
  "admin@ecommerce-shop.ma": {
    id: 19,
    email: "admin@ecommerce-shop.ma",
    first_name: "ECommerce",
    last_name: "Shop",
    company_name: "E-Commerce Shop Morocco",
    user_type: "client",
    role: "account_client",
    city: "Rabat",
    credit_limit: 10000,
    phone: "+212537000000",
    status: "active",
  },
  "entreprise@tizla.dz": {
    id: 18,
    email: "entreprise@tizla.dz",
    first_name: "Tech",
    last_name: "SARL",
    company_name: "Tech Solutions SARL",
    user_type: "client",
    role: "account_client",
    city: "Casablanca",
    status: "active",
  },
}

const VALID_DEMO_PASSWORDS = ["demo123456", "123456", "password"]

import { generateTokens, setAuthCookies } from "@/lib/auth/jwt"
import { checkRateLimit } from "@/lib/auth/rate-limiter"

export async function POST(request: NextRequest) {
  try {
    // 0. Vérification du Rate Limit (5 tentatives par 15 min)
    const rateLimit = checkRateLimit(request, { maxRequests: 5, windowMs: 15 * 60 * 1000 })
    if (!rateLimit.isAllowed && rateLimit.response) {
      return rateLimit.response
    }

    const { email, password } = await request.json()
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : ""

    if (!normalizedEmail || !password) {
      return NextResponse.json({ error: "Email et mot de passe requis" }, { status: 400 })
    }

    // 1. Vérification dans MySQL si disponible
    let userFromDb: any = null
    try {
      const [rows] = await pool.execute<RowDataPacket[]>(
        "SELECT * FROM users WHERE email = ? LIMIT 1",
        [normalizedEmail]
      )
      if (rows && rows.length > 0) {
        userFromDb = rows[0]
      }
    } catch (dbErr) {
      console.warn("[v0] MySQL non disponible ou erreur DB, bascule sur les données démo:", (dbErr as Error).message)
    }

    if (userFromDb) {
      const isBcrypt = userFromDb.password_hash?.startsWith("$2a$") || userFromDb.password_hash?.startsWith("$2b$")
      // SÉCURITÉ : les mots de passe démo ("demo123456", "123456", "password") ne doivent
      // JAMAIS authentifier un compte réel de la base de données — sinon n'importe quel
      // compte non encore migré vers bcrypt est accessible à tous. Seul un vrai match
      // (bcrypt ou exact) est accepté ici. Le fallback démo est réservé aux comptes
      // DEMO_USERS explicitement listés plus bas, et seulement si activé.
      const isValidPassword = isBcrypt
        ? await bcrypt.compare(password, userFromDb.password_hash)
        : password === userFromDb.password_hash

      if (!isValidPassword) {
        return NextResponse.json({ error: "Mot de passe incorrect" }, { status: 401 })
      }

      const { password_hash, ...userWithoutPassword } = userFromDb
      const tokens = generateTokens(userWithoutPassword)

      const response = NextResponse.json({
        success: true,
        user: userWithoutPassword,
        token: tokens.accessToken,
        message: "Connexion réussie",
      })

      return setAuthCookies(response, tokens)
    }

    // 2. Fallback sur les comptes de démonstration préconfigurés
    // SÉCURITÉ : désactivé par défaut. À n'activer (ALLOW_DEMO_LOGIN=true) qu'en
    // environnement de démo/dev, jamais en production avec de vraies données clients.
    if (process.env.ALLOW_DEMO_LOGIN !== "true") {
      return NextResponse.json({ error: "Utilisateur non trouvé" }, { status: 401 })
    }
    const demoUser = DEMO_USERS[normalizedEmail]
    if (demoUser) {
      if (VALID_DEMO_PASSWORDS.includes(password)) {
        const tokens = generateTokens(demoUser)
        const response = NextResponse.json({
          success: true,
          user: demoUser,
          token: tokens.accessToken,
          message: "Connexion démo réussie",
        })
        return setAuthCookies(response, tokens)
      } else {
        return NextResponse.json({ error: "Mot de passe démo incorrect (utilisez 'demo123456' ou 'password')" }, { status: 401 })
      }
    }

    return NextResponse.json({ error: "Utilisateur non trouvé" }, { status: 401 })
  } catch (error) {
    console.error("[v0] Login error:", error)
    return NextResponse.json(
      {
        error: "Erreur de connexion",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
