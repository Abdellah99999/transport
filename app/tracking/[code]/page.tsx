"use client"

import { useState, useEffect } from "react"
import NextImage from "next/image"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MapPin, Package, Truck, Clock, Phone, Home } from "lucide-react"
import { ThemeToggle } from "@/components/theme-toggle"

interface Order {
  id: number
  pickup_address: string
  delivery_address: string
  package_description: string
  package_type?: string
  package_weight?: string
  notes?: string
  delivery_fee: number
  status: string
  created_at: string
  driver_name?: string
  driver_id?: number
  tracking_code?: string
  payment_option?: string
  driver_phone?: string
}

const getStatusText = (status: string) => {
  switch (status) {
    case "pending":
      return "En Attente"
    case "assigned":
      return "Assigné"
    case "picked_up":
      return "Récupéré"
    case "in_transit":
      return "En Transit"
    case "delivered":
      return "Livré"
    case "cancelled":
      return "Annulé"
    default:
      return status
  }
}

const getStatusColor = (status: string) => {
  switch (status) {
    case "pending":
      return "bg-yellow-100 text-yellow-800"
    case "assigned":
      return "bg-blue-100 text-blue-800"
    case "picked_up":
      return "bg-purple-100 text-purple-800"
    case "in_transit":
      return "bg-orange-100 text-orange-800"
    case "delivered":
      return "bg-green-100 text-green-800"
    case "cancelled":
      return "bg-red-100 text-red-800"
    default:
      return "bg-gray-100 dark:bg-slate-800 text-gray-800 dark:text-slate-200"
  }
}

export default function TrackingPage({ params }: { params: { code: string } }) {
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        // Décoder le code (au cas où il y aurait de l'URL encoding)
        const decodedCode = decodeURIComponent(params.code)

        // Chercher la commande par tracking code
        const res = await fetch(`/api/orders?tracking_code=${encodeURIComponent(decodedCode)}`)
        if (!res.ok) throw new Error("Commande non trouvée")

        const data = await res.json()

        if (data.orders && data.orders.length > 0) {
          setOrder(data.orders[0])
        } else {
          setError("Aucune commande trouvée avec ce code de suivi")
        }
      } catch (err: any) {
        setError(err.message || "Erreur lors du chargement de la commande")
      } finally {
        setLoading(false)
      }
    }

    fetchOrder()
  }, [params.code])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-tizla-blue mx-auto mb-4"></div>
          <p className="text-muted-foreground">Chargement de la commande...</p>
        </div>
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-slate-900 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-red-600">Erreur</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">{error || "Commande non trouvée"}</p>
            <Button className="w-full mt-4 bg-tizla-blue hover:bg-tizla-blue/90" onClick={() => window.history.back()}>
              Retour
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-900">
      <header className="bg-white dark:bg-slate-950 border-b sticky top-0 z-50">
        <div className="container py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <NextImage src="/images/tizla-logo.png" alt="Tizla Delivery" width={40} height={40} className="rounded-full" />
            <div>
              <h1 className="text-lg font-bold text-tizla-dark">Suivi de Livraison</h1>
              <p className="text-sm text-muted-foreground">Commande #{order.id}</p>
            </div>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <div className="container py-8">
        <div className="grid gap-6 max-w-2xl mx-auto">
          {/* Status Card */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Statut de votre commande</CardTitle>
                  <CardDescription>Code de suivi: {order.tracking_code || `TIZ-${String(order.id).padStart(6, "0")}`}</CardDescription>
                </div>
                <Badge className={getStatusColor(order.status)}>
                  {getStatusText(order.status)}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Montant:</span>
                  <span className="font-medium">{order.delivery_fee} DH</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Paiement:</span>
                  <span className="font-medium">{order.payment_option || "Espèces"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Date:</span>
                  <span className="font-medium">{new Date(order.created_at).toLocaleDateString("fr-FR")}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Pickup & Delivery */}
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-tizla-blue" />
                  Point de Ramassage
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p className="font-medium">{order.pickup_address}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Truck className="w-4 h-4 text-tizla-blue" />
                  Point de Livraison
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p className="font-medium">{order.delivery_address}</p>
              </CardContent>
            </Card>
          </div>

          {/* Package Details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Package className="w-4 h-4 text-tizla-blue" />
                Détails du Colis
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Description:</span>
                <span className="font-medium">{order.package_description || "-"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Type:</span>
                <span className="font-medium">{order.package_type || "-"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Poids:</span>
                <span className="font-medium">{order.package_weight || "-"} kg</span>
              </div>
              {order.notes && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Notes:</span>
                  <span className="font-medium">{order.notes}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Driver Info */}
          {order.driver_name && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Truck className="w-4 h-4 text-tizla-blue" />
                  Informations du Livreur
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Nom:</span>
                  <span className="font-medium">{order.driver_name}</span>
                </div>
                {order.driver_phone && (
                  <div>
                    <a href={`tel:${order.driver_phone}`} className="flex items-center gap-2 text-tizla-blue hover:underline">
                      <Phone className="w-4 h-4" />
                      {order.driver_phone}
                    </a>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Timeline */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Clock className="w-4 h-4 text-tizla-blue" />
                Historique
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className="h-3 w-3 rounded-full bg-tizla-blue"></div>
                    <div className="w-0.5 h-8 bg-gray-200"></div>
                  </div>
                  <div>
                    <p className="font-medium">Commande créée</p>
                    <p className="text-xs text-muted-foreground">{new Date(order.created_at).toLocaleString("fr-FR")}</p>
                  </div>
                </div>

                {order.status !== "pending" && (
                  <div className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="h-3 w-3 rounded-full bg-tizla-blue"></div>
                      <div className="w-0.5 h-8 bg-gray-200"></div>
                    </div>
                    <div>
                      <p className="font-medium">Assignée à un livreur</p>
                    </div>
                  </div>
                )}

                <div className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className={`h-3 w-3 rounded-full ${["pending", "assigned"].includes(order.status) ? "bg-gray-300" : "bg-tizla-blue"}`}></div>
                  </div>
                  <div>
                    <p className="font-medium">En cours de livraison</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
