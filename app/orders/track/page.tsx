"use client"

import { useState, useEffect } from "react"
import { useSearchParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MapPin, Package, Truck, Clock, CheckCircle, XCircle, AlertCircle, ArrowLeft, Phone } from "lucide-react"
import Link from "next/link"

interface Order {
  id: number
  tracking_code?: string
  pickup_address: string
  delivery_address: string
  package_description: string
  package_type?: string
  package_weight?: string
  delivery_fee: number
  status: string
  created_at: string
  driver_name?: string
  driver_phone?: string
  notes?: string
  payment_option?: string
}

export default function TrackOrderPage() {
  const searchParams = useSearchParams()
  const code = searchParams.get("code")
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    const fetchOrder = async () => {
      if (!code) {
        setError("Code de suivi manquant")
        setLoading(false)
        return
      }

      try {
        // Extraire l'ID du code de suivi (TIZ-000002 -> 2)
        const orderId = code.replace(/^TIZ-0*/, "")
        
        const response = await fetch(`/api/orders/${orderId}`)
        const data = await response.json()

        if (response.ok && data.order) {
          setOrder(data.order)
        } else {
          setError("Commande introuvable")
        }
      } catch (err) {
        console.error("Error fetching order:", err)
        setError("Erreur lors de la récupération de la commande")
      } finally {
        setLoading(false)
      }
    }

    fetchOrder()
  }, [code])

  const getStatusInfo = (status: string) => {
    switch (status) {
      case "pending":
        return { text: "En attente", color: "bg-yellow-100 text-yellow-800", icon: Clock }
      case "assigned":
        return { text: "Assigné", color: "bg-blue-100 text-blue-800", icon: Truck }
      case "picked_up":
        return { text: "Récupéré", color: "bg-purple-100 text-purple-800", icon: Package }
      case "in_transit":
        return { text: "En transit", color: "bg-orange-100 text-orange-800", icon: Truck }
      case "delivered":
        return { text: "Livré", color: "bg-green-100 text-green-800", icon: CheckCircle }
      case "cancelled":
        return { text: "Annulé", color: "bg-red-100 text-red-800", icon: XCircle }
      default:
        return { text: status, color: "bg-gray-100 dark:bg-slate-800 text-gray-800 dark:text-slate-200", icon: AlertCircle }
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white flex items-center justify-center p-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-muted-foreground">Recherche de votre commande...</p>
        </div>
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600">
              <XCircle className="h-6 w-6" />
              Commande introuvable
            </CardTitle>
            <CardDescription>
              Le code de suivi "{code}" ne correspond à aucune commande active.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Vérifiez que vous avez entré le bon code de suivi (format: TIZ-XXXXXX).
            </p>
            <Link href="/">
              <Button className="w-full" variant="outline">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Retour à l'accueil
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  const statusInfo = getStatusInfo(order.status)
  const StatusIcon = statusInfo.icon

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white p-4 py-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Retour
            </Button>
          </Link>
          <Badge variant="outline" className="text-base px-4 py-2">
            {code}
          </Badge>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-2xl">Commande #{order.id}</CardTitle>
              <Badge className={statusInfo.color}>
                <StatusIcon className="h-4 w-4 mr-1" />
                {statusInfo.text}
              </Badge>
            </div>
            <CardDescription>
              Créée le {new Date(order.created_at).toLocaleDateString("fr-FR", {
                year: "numeric",
                month: "long",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Timeline */}
            <div className="relative">
              <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200"></div>
              {[
                { key: "pending", label: "En attente" },
                { key: "assigned", label: "Assigné à un livreur" },
                { key: "picked_up", label: "Colis récupéré" },
                { key: "in_transit", label: "En cours de livraison" },
                { key: "delivered", label: "Livré" },
              ].map((step, index) => {
                const statuses = ["pending", "assigned", "picked_up", "in_transit", "delivered"]
                const currentIndex = statuses.indexOf(order.status)
                const isCompleted = index <= currentIndex
                const isCurrent = index === currentIndex

                return (
                  <div key={step.key} className="relative flex items-center gap-4 pb-6 last:pb-0">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center z-10 ${
                        isCompleted
                          ? "bg-blue-600 text-white"
                          : "bg-gray-200 text-gray-400"
                      } ${isCurrent ? "ring-4 ring-blue-200" : ""}`}
                    >
                      {isCompleted ? <CheckCircle className="h-4 w-4" /> : <div className="w-2 h-2 bg-current rounded-full"></div>}
                    </div>
                    <div className="flex-1">
                      <p className={`font-medium ${isCompleted ? "text-gray-900 dark:text-white" : "text-gray-400"}`}>
                        {step.label}
                      </p>
                      {isCurrent && (
                        <p className="text-sm text-blue-600 mt-1">En cours...</p>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Détails */}
            <div className="grid md:grid-cols-2 gap-6 pt-4 border-t">
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-gray-700 dark:text-slate-300">Récupération</p>
                    <p className="text-sm text-gray-600">{order.pickup_address}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Package className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-gray-700 dark:text-slate-300">Livraison</p>
                    <p className="text-sm text-gray-600">{order.delivery_address}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <p className="text-sm font-medium text-gray-700 dark:text-slate-300">Description</p>
                  <p className="text-sm text-gray-600">{order.package_description}</p>
                </div>
                {order.package_type && (
                  <div>
                    <p className="text-sm font-medium text-gray-700 dark:text-slate-300">Type</p>
                    <p className="text-sm text-gray-600">{order.package_type}</p>
                  </div>
                )}
                {order.package_weight && (
                  <div>
                    <p className="text-sm font-medium text-gray-700 dark:text-slate-300">Poids</p>
                    <p className="text-sm text-gray-600">{order.package_weight} kg</p>
                  </div>
                )}
                <div>
                  <p className="text-sm font-medium text-gray-700 dark:text-slate-300">Montant</p>
                  <p className="text-sm text-gray-600 font-semibold">{order.delivery_fee} DH</p>
                </div>
              </div>
            </div>

            {/* Livreur */}
            {order.driver_name && (
              <div className="border-t pt-4">
                <div className="flex items-center justify-between bg-blue-50 dark:bg-slate-800 p-4 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-600 text-white rounded-full flex items-center justify-center">
                      <Truck className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-700 dark:text-slate-300">Votre livreur</p>
                      <p className="text-base font-semibold">{order.driver_name}</p>
                    </div>
                  </div>
                  {order.driver_phone && (
                    <Button variant="outline" size="sm">
                      <Phone className="h-4 w-4 mr-2" />
                      Appeler
                    </Button>
                  )}
                </div>
              </div>
            )}

            {/* Notes */}
            {order.notes && (
              <div className="border-t pt-4">
                <p className="text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Instructions spéciales</p>
                <p className="text-sm text-gray-600 bg-gray-50 dark:bg-slate-900 p-3 rounded-lg">{order.notes}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* QR & Barcode */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Codes de suivi</CardTitle>
            <CardDescription>Présentez ces codes au livreur si nécessaire</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-6 justify-center">
              <div className="text-center">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(code || "")}`}
                  alt="QR Code"
                  className="w-40 h-40 bg-white dark:bg-slate-950 p-2 rounded border mx-auto"
                />
                <p className="text-xs text-muted-foreground mt-2">QR Code</p>
              </div>
              <div className="text-center">
                <img
                  src={`https://barcode.tec-it.com/barcode.ashx?data=${encodeURIComponent(code || "")}&code=Code128&dpi=96`}
                  alt="Code-barres"
                  className="bg-white dark:bg-slate-950 p-4 rounded border"
                />
                <p className="text-xs text-muted-foreground mt-2">Code-barres</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
