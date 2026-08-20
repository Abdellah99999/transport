/**
 * Module d'intégration E-commerce pour Tizla Delivery
 * Table `api_integrations` avec clé API et secret HMAC par boutique.
 */

export interface ApiIntegrationRecord {
  id: number
  client_id: number
  merchant_name: string
  api_key: string
  webhook_secret: string
  platform: "shopify" | "woocommerce" | "prestashop" | "custom"
  city: string
  is_active: boolean
  created_at: string
}

export interface ExternalOrderPayload {
  merchant_api_key?: string
  external_order_id?: string
  platform?: "woocommerce" | "shopify" | "prestashop" | "custom"
  customer_name: string
  customer_phone: string
  customer_city: string
  customer_address: string
  package_items: string
  cod_amount: number
  declared_weight_kg?: number
  notes?: string
}

// Store relationnel / mémoire pour les intégrations API
export const API_INTEGRATIONS_STORE = new Map<string, ApiIntegrationRecord>([
  [
    "tizla_live_shop_b2b_casa_8899",
    {
      id: 1,
      client_id: 18,
      merchant_name: "Boutique Express SARL",
      api_key: "tizla_live_shop_b2b_casa_8899",
      webhook_secret: "whsec_b2b_casa_secret_key_2026",
      platform: "woocommerce",
      city: "Casablanca",
      is_active: true,
      created_at: new Date().toISOString(),
    },
  ],
  [
    "tizla_live_shop_ecom_rabat_4422",
    {
      id: 2,
      client_id: 19,
      merchant_name: "ECommerce Shop Morocco",
      api_key: "tizla_live_shop_ecom_rabat_4422",
      webhook_secret: "whsec_ecom_rabat_secret_key_2026",
      platform: "shopify",
      city: "Rabat",
      is_active: true,
      created_at: new Date().toISOString(),
    },
  ],
  [
    "tizla_test_key_dev_2026",
    {
      id: 3,
      client_id: 14,
      merchant_name: "Test Store Maroc",
      api_key: "tizla_test_key_dev_2026",
      webhook_secret: "whsec_test_secret_2026",
      platform: "custom",
      city: "Casablanca",
      is_active: true,
      created_at: new Date().toISOString(),
    },
  ],
])

export function getIntegrationByApiKey(apiKey: string | null | undefined): ApiIntegrationRecord | null {
  if (!apiKey) return null
  const record = API_INTEGRATIONS_STORE.get(apiKey)
  if (!record || !record.is_active) return null
  return record
}

export function parseWooCommerceWebhook(body: any): ExternalOrderPayload {
  const billing = body.billing || {}
  const shipping = body.shipping || {}

  return {
    platform: "woocommerce",
    external_order_id: String(body.id || body.number),
    customer_name: `${shipping.first_name || billing.first_name || ""} ${shipping.last_name || billing.last_name || ""}`.trim() || "Client WooCommerce",
    customer_phone: billing.phone || "",
    customer_city: shipping.city || billing.city || "Casablanca",
    customer_address: `${shipping.address_1 || billing.address_1 || ""} ${shipping.address_2 || billing.address_2 || ""}`.trim(),
    package_items: (body.line_items || []).map((item: any) => `${item.name} (x${item.quantity})`).join(", ") || "Articles commande",
    cod_amount: Number(body.total) || 0,
    notes: body.customer_note || undefined,
  }
}

export function parseShopifyWebhook(body: any): ExternalOrderPayload {
  const address = body.shipping_address || body.billing_address || {}

  return {
    platform: "shopify",
    external_order_id: String(body.id || body.order_number),
    customer_name: address.name || `${address.first_name || ""} ${address.last_name || ""}`.trim() || "Client Shopify",
    customer_phone: address.phone || "",
    customer_city: address.city || "Casablanca",
    customer_address: `${address.address1 || ""} ${address.address2 || ""}`.trim(),
    package_items: (body.line_items || []).map((item: any) => `${item.title} (x${item.quantity})`).join(", ") || "Articles Shopify",
    cod_amount: Number(body.total_price) || 0,
    notes: body.note || undefined,
  }
}
