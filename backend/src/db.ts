import { Pool } from "pg"
import dotenv from "dotenv"

dotenv.config()

export const pgPool = new Pool({
  host: process.env.PGHOST || "localhost",
  port: Number(process.env.PGPORT) || 5432,
  user: process.env.PGUSER || "postgres",
  password: process.env.PGPASSWORD || "0000",
  database: process.env.PGDATABASE || "delivery",
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
})

pgPool.on("connect", () => {
  // Connected
})

pgPool.on("error", (err) => {
  console.warn("[PostgreSQL Pool] Warning:", err.message)
})

export async function query(text: string, params?: any[]) {
  try {
    const res = await pgPool.query(text, params)
    return res
  } catch (err) {
    console.error("[PostgreSQL Query Error]:", err)
    throw err
  }
}
