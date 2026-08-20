import { type NextRequest } from "next/server"
import { verifyAccessToken, type UserJwtPayload } from "@/lib/auth/jwt"

export type RoleName = "super_admin" | "admin" | "agency" | "driver" | "transporter" | "courier" | "client" | "agency_agent"

export type PermissionAction = "create" | "read" | "update" | "delete" | "list" | "validate" | "export"

export type PermissionResource =
  | "orders"
  | "manifests"
  | "delivery_notes"
  | "payments"
  | "invoices"
  | "incidents"
  | "users"
  | "agencies"
  | "pricing_rules"
  | "system_config"
  | "reports"

// Matrice RBAC des permissions par rôle
const ROLE_PERMISSIONS: Record<string, Partial<Record<PermissionResource, PermissionAction[]>>> = {
  super_admin: {
    orders: ["create", "read", "update", "delete", "list", "validate", "export"],
    manifests: ["create", "read", "update", "delete", "list", "validate", "export"],
    delivery_notes: ["create", "read", "update", "delete", "list", "export"],
    payments: ["create", "read", "update", "delete", "list", "validate", "export"],
    invoices: ["create", "read", "update", "delete", "list", "export"],
    incidents: ["create", "read", "update", "delete", "list", "validate"],
    users: ["create", "read", "update", "delete", "list", "export"],
    agencies: ["create", "read", "update", "delete", "list", "export"],
    pricing_rules: ["create", "read", "update", "delete", "list"],
    system_config: ["read", "update"],
    reports: ["read", "export"],
  },
  admin: {
    orders: ["create", "read", "update", "list", "validate", "export"],
    manifests: ["create", "read", "update", "list", "validate"],
    delivery_notes: ["create", "read", "update", "list", "export"],
    payments: ["create", "read", "update", "list", "validate", "export"],
    invoices: ["create", "read", "update", "list", "export"],
    incidents: ["create", "read", "update", "list", "validate"],
    users: ["create", "read", "update", "list"],
    agencies: ["read", "update", "list"],
    pricing_rules: ["read"],
    reports: ["read", "export"],
  },
  agency: {
    orders: ["create", "read", "update", "list"],
    manifests: ["create", "read", "update", "list", "validate"],
    delivery_notes: ["create", "read", "update", "list"],
    payments: ["read", "list"],
    incidents: ["create", "read", "update", "list"],
    reports: ["read"],
  },
  agency_agent: {
    orders: ["create", "read", "update", "list"],
    manifests: ["create", "read", "update", "list", "validate"],
    delivery_notes: ["create", "read", "list"],
    incidents: ["create", "read", "list"],
  },
  driver: {
    orders: ["read", "update", "list"],
    delivery_notes: ["create", "read", "update"],
    payments: ["create", "read"],
    incidents: ["create", "read"],
  },
  transporter: {
    orders: ["read", "list"],
    manifests: ["read", "update", "list", "validate"],
    incidents: ["create", "read"],
  },
  courier: {
    orders: ["read", "list"],
    manifests: ["read", "update", "list", "validate"],
    incidents: ["create", "read"],
  },
  client: {
    orders: ["create", "read", "list"],
    delivery_notes: ["read"],
    invoices: ["read", "list"],
    payments: ["create", "read"],
    incidents: ["create", "read"],
  },
}

export function getUserFromRequest(request: NextRequest): UserJwtPayload | null {
  // 1. Depuis Cookie httpOnly
  const tokenFromCookie = request.cookies.get("access_token")?.value
  if (tokenFromCookie) {
    const user = verifyAccessToken(tokenFromCookie)
    if (user) return user
  }

  // 2. Depuis Header Authorization: Bearer <token>
  const authHeader = request.headers.get("authorization")
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const tokenFromHeader = authHeader.substring(7)
    const user = verifyAccessToken(tokenFromHeader)
    if (user) return user
  }

  return null
}

export function hasPermission(
  user: UserJwtPayload | null,
  resource: PermissionResource,
  action: PermissionAction
): boolean {
  if (!user) return false

  const userType = user.user_type || user.role || "client"
  if (userType === "super_admin") return true

  const permissions = ROLE_PERMISSIONS[userType]
  if (!permissions) return false

  const resourceActions = permissions[resource]
  if (!resourceActions) return false

  return resourceActions.includes(action)
}
