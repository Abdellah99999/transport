"use client"

import { useState, useEffect } from "react"
import NextImage from "next/image"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Switch } from "@/components/ui/switch"
import { MapPin, Package, Clock, Phone, Navigation, Star, Truck, Home, DollarSign } from "lucide-react"
import { useLocation } from "@/hooks/use-location"
import { useWebSocket } from "@service/websocket"
import Link from "next/link"
import { ThemeToggle } from "@/components/theme-toggle"


interface DeliveryOrder {
  id: number
  client_id?: number
  driver_id?: number
  client_name: string
  pickup_address: string
  delivery_address: string
  package_description: string
  delivery_fee: number
  distance?: string
  estimated_time?: string
  status: string
  client_phone?: string
  driver_name?: string
  driver_phone?: string
  rating?: number
  rating_comment?: string
}

export default function DriverDashboard() {
  const [currentUser, setCurrentUser] = useState<{ id: number; user_type: string; first_name?: string; last_name?: string } | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isAvailable, setIsAvailable] = useState(true)
  const [availableOrders, setAvailableOrders] = useState<DeliveryOrder[]>([])
  const [activeOrders, setActiveOrders] = useState<DeliveryOrder[]>([])
  const [completedOrders, setCompletedOrders] = useState<DeliveryOrder[]>([])
  const [showNotification, setShowNotification] = useState("")
  const { location } = useLocation()
  const { isConnected, sendMessage, registerHandler, unregisterHandler } = useWebSocket("ws://localhost:3001")

  useEffect(() => {
    const loadUserAndOrders = async () => {
      try {
        const stored = typeof window !== "undefined" ? localStorage.getItem("user") : null
        const parsed = stored ? JSON.parse(stored) : null

        if (!parsed || (parsed.user_type && parsed.user_type !== "driver")) {
          window.location.href = "/auth/signin"
          return
        }

        setCurrentUser(parsed)

        const res = await fetch("/api/orders?status=all")
        if (res.ok) {
          const data = await res.json()
          const orders: DeliveryOrder[] = data.orders || []

          setAvailableOrders(orders.filter((o) => o.status === "pending"))
          setActiveOrders(orders.filter((o) => o.driver_id === parsed.id && o.status !== "delivered"))
          setCompletedOrders(orders.filter((o) => o.driver_id === parsed.id && o.status === "delivered"))
        }
      } catch (error) {
        console.error("[v0] Failed to load driver orders", error)
      } finally {
        setIsLoading(false)
      }
    }

    loadUserAndOrders()
  }, [])

  useEffect(() => {
    if (!currentUser || !registerHandler) return

    const onOrderRated = (msg: any) => {
      try {
        if (!msg) return
        const { order_id, rating, comment, driver_id } = msg
        if (driver_id !== currentUser.id) return
        setCompletedOrders((prev) => {
          const copy = prev.map((o) => {
            if (o.id === order_id) {
              return { ...o, rating: rating ?? o.rating, rating_comment: comment ?? o.rating_comment }
            }
            return o
          })
          return copy
        })
      } catch (e) {
        console.warn("error handling order_rated", e)
      }
    }

    registerHandler("order_rated", onOrderRated)
    return () => unregisterHandler && unregisterHandler("order_rated")
  }, [currentUser, registerHandler, unregisterHandler])

  const handleAcceptOrder = async (orderId: number) => {
    if (!currentUser) {
      setShowNotification("Veuillez vous reconnecter")
      setTimeout(() => setShowNotification(""), 3000)
      return
    }

    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "assigned",
          driver_id: currentUser.id,
        }),
      })

      const result = await response.json()

      if (result.success) {
        const order = availableOrders.find((o) => o.id === orderId)
        if (order) {
          setAvailableOrders(availableOrders.filter((o) => o.id !== orderId))
          setActiveOrders([...activeOrders, { ...order, status: "assigned", driver_id: currentUser.id }])
          setShowNotification("Colis accepté avec succès!")

          sendMessage({
            type: "order_accepted",
            order_id: orderId,
            driver_id: currentUser.id,
          })
        }
      }
    } catch (error) {
      console.error("[driver] Error accepting order:", error)
      setShowNotification("Erreur lors de l'acceptation de la commande")
    }

    setTimeout(() => setShowNotification(""), 3000)
  }

  const handlePickUpOrder = async (orderId: number) => {
    if (!currentUser) {
      setShowNotification("Veuillez vous reconnecter")
      setTimeout(() => setShowNotification(""), 3000)
      return
    }

    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "picked_up" }),
      })

      const result = await response.json()

      if (result.success) {
        setActiveOrders(activeOrders.map((o) => o.id === orderId ? { ...o, status: "picked_up" } : o))
        setShowNotification("Colis récupéré ! Bon de livraison créé.")

        sendMessage({
          type: "order_picked_up",
          order_id: orderId,
          driver_id: currentUser.id,
        })
      }
    } catch (error) {
      console.error("[driver] Error picking up order:", error)
      setShowNotification("Erreur lors de la récupération du colis")
    }

    setTimeout(() => setShowNotification(""), 3000)
  }

  const handleCompleteOrder = async (orderId: number) => {
    if (!currentUser) {
      setShowNotification("Veuillez vous reconnecter")
      setTimeout(() => setShowNotification(""), 3000)
      return
    }

    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "delivered" }),
      })

      const result = await response.json()

      if (result.success) {
        const order = activeOrders.find((o) => o.id === orderId)
        if (order) {
          setActiveOrders(activeOrders.filter((o) => o.id !== orderId))
          setCompletedOrders([{ ...order, status: "delivered", driver_id: currentUser.id }, ...completedOrders])
          setShowNotification("Livraison marquée comme terminée!")

          sendMessage({
            type: "order_delivered",
            order_id: orderId,
            driver_id: currentUser.id,
          })
        }
      }
    } catch (error) {
      console.error("[driver] Error completing order:", error)
      setShowNotification("Erreur lors de la finalisation du colis")
    }

    setTimeout(() => setShowNotification(""), 3000)
  }

  const handleCallClient = (phone: string) => {
    if (!phone) {
      setShowNotification("Numéro de client indisponible")
      setTimeout(() => setShowNotification(""), 3000)
      return
    }

    try {
      if (typeof window !== "undefined") {
        window.open(`tel:${phone}`, "_self")
      }
      setShowNotification(`Appel en cours vers ${phone}`)
    } catch (err) {
      console.error("Failed to initiate call:", err)
      setShowNotification(`Impossible d'initier l'appel vers ${phone}`)
    }
  }

  const handleGetDirections = async (pickupAddress: string, deliveryAddress: string) => {
    try {
      const response = await fetch("/api/navigation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pickup_address: pickupAddress, delivery_address: deliveryAddress }),
      })
      const directions = await response.json()
      window.open(directions.route_url, "_blank")
      setShowNotification("GPS ouvert dans un nouvel onglet")
      setTimeout(() => setShowNotification(""), 3000)
    } catch (error) {
      console.error("[driver] Error getting directions:", error)
      setShowNotification("Erreur lors de l'ouverture du GPS")
      setTimeout(() => setShowNotification(""), 3000)
    }
  }

  const handleToggleAvailability = async (available: boolean) => {
    setIsAvailable(available)
    if (currentUser) {
      try {
        await fetch("/api/drivers/availability", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            driver_id: currentUser.id,
            is_available: available,
            latitude: location?.latitude,
            longitude: location?.longitude,
          }),
        })
      } catch (error) {
        console.error("[driver] Availability update failed", error)
      }
      if (available && location) {
        sendMessage({
          type: "driver_location_update",
          driver_id: currentUser.id,
          latitude: location.latitude,
          longitude: location.longitude,
          available: true,
        })
      }
    }
    setShowNotification(available ? "Vous êtes maintenant en ligne" : "Vous êtes maintenant hors ligne")
    setTimeout(() => setShowNotification(""), 3000)
  }

  const totalEarnings = completedOrders.reduce((sum, order) => sum + order.delivery_fee, 0)
  const todayEarnings = totalEarnings

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-900 text-gray-700 dark:text-slate-300">Chargement...</div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-900">
      {showNotification && (
        <div className="fixed top-4 right-4 z-50 bg-gradient-to-r from-tizla-blue to-tizla-red text-white px-4 py-2 rounded-lg shadow-lg">
          {showNotification}
        </div>
      )}

      <header className="bg-white dark:bg-slate-950 border-b sticky top-0 z-50">
        <div className="container py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <NextImage src="/images/tizla-logo.png" alt="Tizla Delivery" width={40} height={40} className="rounded-full" />
            <div>
              <h1 className="text-lg font-bold text-tizla-dark">Espace Livreur</h1>
              <p className="text-sm text-muted-foreground">
                Bienvenue{currentUser?.first_name ? `, ${currentUser.first_name}` : ""}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">Disponible</span>
              <Switch
                checked={isAvailable}
                onCheckedChange={(checked) => handleToggleAvailability(checked)}
                className="data-[state=checked]:bg-tizla-blue"
              />
            </div>
            <Badge variant={isAvailable ? "default" : "secondary"} className={isAvailable ? "bg-tizla-blue" : ""}>
              {isAvailable ? "En Ligne" : "Hors Ligne"}
            </Badge>
            <Badge variant={isConnected ? "default" : "destructive"} className={isConnected ? "bg-blue-500" : ""}>
              {isConnected ? "Connecté" : "Déconnecté"}
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                localStorage.removeItem("token")
                localStorage.removeItem("user")
                window.location.href = "/auth/signin"
              }}
            >
              Déconnexion
            </Button>
            <Link href="/">
              <Button variant="outline" size="sm" className="bg-white/80 backdrop-blur-sm">
                <Home className="w-4 h-4 mr-2" />
                Accueil
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <div className="container py-8">
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-tizla-blue/10 rounded-full flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-tizla-blue" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-tizla-dark">{totalEarnings} DH</p>
                  <p className="text-sm text-muted-foreground">Gains Total</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                  <Clock className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-tizla-dark">{todayEarnings} DH</p>
                  <p className="text-sm text-muted-foreground">Aujourd'hui</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                  <Package className="w-6 h-6 text-purple-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-tizla-dark">{completedOrders.length}</p>
                  <p className="text-sm text-muted-foreground">Livraisons</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
                  <Star className="w-6 h-6 text-yellow-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-tizla-dark">4.8</p>
                  <p className="text-sm text-muted-foreground">Note Moyenne</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="available" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="available">Colis Disponibles ({availableOrders.length})</TabsTrigger>
            <TabsTrigger value="active">En Cours ({activeOrders.length})</TabsTrigger>
            <TabsTrigger value="completed">Terminées ({completedOrders.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="available" className="space-y-4">
            {!isAvailable && (
              <Card className="border-orange-200 bg-orange-50">
                <CardContent className="p-4">
                  <p className="text-orange-800 text-center">
                    Vous êtes actuellement hors ligne. Activez votre disponibilité pour recevoir de nouveaux colis.
                  </p>
                </CardContent>
              </Card>
            )}

            {availableOrders.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <Package className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">Aucun colis disponible pour le moment</p>
                </CardContent>
              </Card>
            ) : (
              availableOrders.map((order) => (
                <Card key={order.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">Colis #{order.id}</CardTitle>
                      <Badge className="bg-tizla-blue text-white">{order.delivery_fee} DH</Badge>
                    </div>
                    <CardDescription>Client: {order.client_name}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-3">
                        <div className="flex items-start gap-2">
                          <MapPin className="w-4 h-4 text-tizla-blue mt-1 flex-shrink-0" />
                          <div>
                            <p className="text-sm font-medium">Récupération</p>
                            <p className="text-sm text-muted-foreground">{order.pickup_address}</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-2">
                          <Package className="w-4 h-4 text-tizla-blue mt-1 flex-shrink-0" />
                          <div>
                            <p className="text-sm font-medium">Livraison</p>
                            <p className="text-sm text-muted-foreground">{order.delivery_address}</p>
                          </div>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Truck className="w-4 h-4 text-tizla-blue" />
                          <span className="text-sm">{order.package_description}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Navigation className="w-4 h-4 text-tizla-blue" />
                          <span className="text-sm">
                            {order.distance} • {order.estimated_time}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Phone className="w-4 h-4 text-tizla-blue" />
                          <span className="text-sm">{order.client_phone}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        className="flex-1 bg-tizla-blue hover:bg-tizla-blue/90"
                        onClick={() => handleAcceptOrder(order.id)}
                        disabled={!isAvailable}
                      >
                        Accepter le Colis
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleGetDirections(order.pickup_address, order.delivery_address)}
                      >
                        <Navigation className="w-4 h-4 mr-2" />
                        Itinéraire
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="active" className="space-y-4">
            {activeOrders.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">Aucun colis en cours</p>
                </CardContent>
              </Card>
            ) : (
              activeOrders.map((order) => (
                <Card key={order.id} className="border-tizla-blue/20 bg-tizla-blue/5">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">Colis #{order.id}</CardTitle>
                      <Badge className="bg-orange-100 text-orange-800">En Transit</Badge>
                    </div>
                    <CardDescription>Client: {order.client_name}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-3">
                        <div className="flex items-start gap-2">
                          <MapPin className="w-4 h-4 text-tizla-blue mt-1 flex-shrink-0" />
                          <div>
                            <p className="text-sm font-medium">Récupération</p>
                            <p className="text-sm text-muted-foreground">{order.pickup_address}</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-2">
                          <Package className="w-4 h-4 text-tizla-blue mt-1 flex-shrink-0" />
                          <div>
                            <p className="text-sm font-medium">Livraison</p>
                            <p className="text-sm text-muted-foreground">{order.delivery_address}</p>
                          </div>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Truck className="w-4 h-4 text-tizla-blue" />
                          <span className="text-sm">{order.package_description}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <DollarSign className="w-4 h-4 text-tizla-blue" />
                          <span className="text-sm font-medium">{order.delivery_fee} DH</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      {order.status !== "picked_up" && (
                        <Button
                          className="flex-1 bg-purple-600 hover:bg-purple-700"
                          onClick={() => handlePickUpOrder(order.id)}
                        >
                          Marquer comme Récupéré
                        </Button>
                      )}
                      <Button
                        className="flex-1 bg-tizla-blue hover:bg-tizla-blue/90"
                        onClick={() => handleCompleteOrder(order.id)}
                      >
                        Marquer comme Livré
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={!order.client_phone}
                        onClick={() => handleCallClient(order.client_phone || "")}
                      >
                        <Phone className="w-4 h-4 mr-2" />
                        Appeler Client
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleGetDirections(order.pickup_address, order.delivery_address)}
                      >
                        <Navigation className="w-4 h-4 mr-2" />
                        GPS
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="completed" className="space-y-4">
            {completedOrders.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <Star className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">Aucune livraison terminée</p>
                </CardContent>
              </Card>
            ) : (
              completedOrders.map((order) => (
                <Card key={order.id} className="opacity-75">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">Colis #{order.id}</CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge className="bg-green-100 text-green-800">Livré</Badge>
                        <Badge variant="outline">{order.delivery_fee} DH</Badge>
                      </div>
                    </div>
                    <CardDescription>Client: {order.client_name}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Package className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">{order.package_description}</span>
                      </div>
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-1">
                          <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                          <span className="text-sm">{(order as any).rating ? (order as any).rating : "—"}</span>
                        </div>
                        {(order as any).rating_comment && (
                          <p className="text-sm text-muted-foreground">{(order as any).rating_comment}</p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
