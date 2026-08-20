"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { MoroccanCitySelect } from "@/components/moroccan-city-select"
import RealTimeMap from "@/components/real-time-map"
import {
  MapPin,
  Package,
  Truck,
  CreditCard,
  FileText,
  Bell,
  User,
  LogOut,
  Settings,
  Plus,
  Eye,
  Trash2,
  Download,
  Star,
  Clock,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  Search,
} from "lucide-react"
import { useWebSocket } from "@service/websocket"

interface Shipment {
  id: number
  tracking_code: string
  pickup_address: string
  delivery_address: string
  package_description: string
  status: string
  delivery_fee: number
  payment_option: string
  created_at: string
  driver_name?: string
  driver_phone?: string
  rating?: number
}

interface Invoice {
  id: number
  invoice_number: string
  amount: number
  status: string
  period?: string
  created_at: string
  due_date?: string
}

interface Notification {
  id: number
  type: string
  message: string
  read: boolean
  created_at: string
}

export default function ClientDashboard() {
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [shipments, setShipments] = useState<Shipment[]>([])
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [showShipmentModal, setShowShipmentModal] = useState(false)
  const [showTrackingModal, setShowTrackingModal] = useState(false)
  const [showRatingModal, setShowRatingModal] = useState(false)
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null)
  const [showNotification, setShowNotification] = useState("")

  const [shipmentFormData, setShipmentFormData] = useState({
    pickup_address: "",
    delivery_address: "",
    package_description: "",
    package_weight: "",
    notes: "",
    payment_option: "cash", // cash, card, account
  })

  const [ratingFormData, setRatingFormData] = useState({
    rating: 5,
    comment: "",
  })

  const { sendMessage } = useWebSocket("ws://localhost:3001")

  useEffect(() => {
    const loadData = async () => {
      try {
        const stored = localStorage.getItem("user")
        const parsed = stored ? JSON.parse(stored) : null

        if (!parsed || (parsed.user_type && !["normal_client", "account_client"].includes(parsed.user_type))) {
          window.location.href = "/auth/signin"
          return
        }

        setCurrentUser(parsed)

        // Load shipments
        const shipmentsRes = await fetch("/api/shipments?status=all")
        if (shipmentsRes.ok) {
          const data = await shipmentsRes.json()
          setShipments(data.shipments || [])
        } else {
          setShipments([
            {
              id: 1,
              tracking_code: "TRK-00001",
              pickup_address: "Rue de la Liberté, Casablanca",
              delivery_address: "Bd Anfa, Casablanca",
              package_description: "Documents importants",
              status: "in_transit_final",
              delivery_fee: 25,
              payment_option: "cash",
              created_at: new Date(Date.now() - 86400000).toISOString(),
              driver_name: "Ahmed",
              driver_phone: "0612345678",
            },
          ])
        }

        // Load invoices
        const invoicesRes = await fetch("/api/invoices")
        if (invoicesRes.ok) {
          const data = await invoicesRes.json()
          setInvoices(data.invoices || [])
        }

        // Load notifications
        const notificationsRes = await fetch("/api/notifications")
        if (notificationsRes.ok) {
          const data = await notificationsRes.json()
          setNotifications(data.notifications || [])
        }
      } catch (error) {
        console.error("Error loading client data:", error)
      }
    }

    loadData()
  }, [])

  const handleCreateShipment = async () => {
    try {
      const res = await fetch("/api/shipments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...shipmentFormData,
          client_id: currentUser?.id,
        }),
      })

      if (res.ok) {
        const data = await res.json()
        setShipments([data.shipment, ...shipments])
        setShowShipmentModal(false)
        setShipmentFormData({
          pickup_address: "",
          delivery_address: "",
          package_description: "",
          package_weight: "",
          notes: "",
          payment_option: "cash",
        })
        setShowNotification("Expédition créée ✓")

        sendMessage({
          type: "shipment_created",
          data: { shipment_id: data.shipment.id },
        })

        setTimeout(() => setShowNotification(""), 3000)
      }
    } catch (error) {
      console.error("Error creating shipment:", error)
    }
  }

  const handleCancelShipment = async (shipmentId: number) => {
    if (!confirm("Êtes-vous sûr de vouloir annuler cette expédition ?")) return

    try {
      const res = await fetch(`/api/shipments/${shipmentId}`, {
        method: "DELETE",
      })

      if (res.ok) {
        setShipments(shipments.filter(s => s.id !== shipmentId))
        setShowNotification("Expédition annulée")

        sendMessage({
          type: "shipment_cancelled",
          data: { shipment_id: shipmentId },
        })

        setTimeout(() => setShowNotification(""), 3000)
      }
    } catch (error) {
      console.error("Error cancelling shipment:", error)
    }
  }

  const handleRateShipment = async () => {
    if (!selectedShipment) return

    try {
      const res = await fetch(`/api/shipments/${selectedShipment.id}/rate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(ratingFormData),
      })

      if (res.ok) {
        setShipments(shipments.map(s =>
          s.id === selectedShipment.id
            ? { ...s, rating: ratingFormData.rating }
            : s
        ))
        setShowRatingModal(false)
        setRatingFormData({ rating: 5, comment: "" })
        setShowNotification("Évaluation enregistrée ✓")

        setTimeout(() => setShowNotification(""), 3000)
      }
    } catch (error) {
      console.error("Error rating shipment:", error)
    }
  }

  const handleDownloadInvoice = async (invoice: Invoice) => {
    try {
      const res = await fetch(`/api/invoices/${invoice.id}/download`)
      if (res.ok) {
        const blob = await res.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `${invoice.invoice_number}.pdf`
        a.click()
      }
    } catch (error) {
      console.error("Error downloading invoice:", error)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem("user")
    window.location.href = "/auth/signin"
  }

  const activeShipments = shipments.filter(s => !["delivered", "cancelled"].includes(s.status))
  const completedShipments = shipments.filter(s => s.status === "delivered")
  const filteredShipments = shipments.filter(s =>
    s.tracking_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.package_description.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const totalSpent = shipments
    .filter(s => s.status === "delivered")
    .reduce((sum, s) => sum + s.delivery_fee, 0)

  const unreadNotifications = notifications.filter(n => !n.read).length

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-green-900 to-slate-900">
      {showNotification && (
        <div className="fixed top-4 right-4 z-50 bg-green-500 text-white px-6 py-3 rounded-lg shadow-xl animate-in slide-in-from-top">
          {showNotification}
        </div>
      )}

      {/* Header */}
      <header className="bg-slate-900/80 backdrop-blur-sm border-b border-green-500/20 sticky top-0 z-40">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-lg flex items-center justify-center">
              <Package className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Mes Expéditions</h1>
              <p className="text-sm text-green-300">Tizla Delivery</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="outline" size="sm" className="border-green-500/30 text-green-300 relative">
              <Bell className="w-5 h-5" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                  {unreadNotifications}
                </span>
              )}
            </Button>
            <Button variant="ghost" size="sm" className="text-green-300">
              <Settings className="w-5 h-5" />
            </Button>
            <Button variant="ghost" size="sm" onClick={handleLogout} className="text-green-300">
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-8">
        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="bg-slate-800/50 border-green-500/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-green-300">Expéditions Actives</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{activeShipments.length}</div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-green-500/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-green-300">Complétées</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{completedShipments.length}</div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-green-500/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-green-300">Total Dépensé</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{totalSpent.toLocaleString()} DH</div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-green-500/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-green-300">Factures</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{invoices.length}</div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="shipments" className="space-y-6">
          <TabsList className="bg-slate-800/50 border border-green-500/20">
            <TabsTrigger value="shipments" className="data-[state=active]:bg-green-600">
              <Package className="w-4 h-4 mr-2" />
              Mes Expéditions
            </TabsTrigger>
            <TabsTrigger value="invoices" className="data-[state=active]:bg-green-600">
              <FileText className="w-4 h-4 mr-2" />
              Factures
            </TabsTrigger>
            <TabsTrigger value="notifications" className="data-[state=active]:bg-green-600">
              <Bell className="w-4 h-4 mr-2" />
              Notifications
            </TabsTrigger>
          </TabsList>

          {/* Shipments Tab */}
          <TabsContent value="shipments">
            <Card className="bg-slate-800/50 border-green-500/20 mb-6">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-white">Créer une Expédition</CardTitle>
                    <CardDescription className="text-green-300">
                      Demander un ramassage et une livraison
                    </CardDescription>
                  </div>
                  <Button onClick={() => setShowShipmentModal(true)} className="bg-green-600 hover:bg-green-700">
                    <Plus className="w-4 h-4 mr-2" />
                    Nouvelle Expédition
                  </Button>
                </div>
              </CardHeader>
            </Card>

            <div className="space-y-4">
              <div className="mb-4">
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400 dark:text-slate-500" />
                  <Input
                    placeholder="Rechercher par code ou description..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 bg-slate-900/50 border-green-500/20 text-white"
                  />
                </div>
              </div>

              {filteredShipments.map((shipment) => (
                <Card key={shipment.id} className="bg-slate-800/50 border-green-500/20">
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-white font-mono font-bold">{shipment.tracking_code}</span>
                          <Badge
                            variant={
                              shipment.status === "delivered"
                                ? "default"
                                : shipment.status === "cancelled"
                                  ? "destructive"
                                  : "outline"
                            }
                            className={
                              shipment.status === "delivered"
                                ? "bg-green-600"
                                : shipment.status === "cancelled"
                                  ? "bg-red-600"
                                  : "border-green-500/30 text-green-300"
                            }
                          >
                            {shipment.status === "picked_up"
                              ? "Ramassé"
                              : shipment.status === "in_transit_final"
                                ? "En cours de livraison"
                                : shipment.status === "delivered"
                                  ? "Livré"
                                  : shipment.status === "cancelled"
                                    ? "Annulé"
                                    : shipment.status}
                          </Badge>
                          <Badge variant="outline" className="border-green-500/30 text-green-300">
                            {shipment.delivery_fee} DH
                          </Badge>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                          <div>
                            <Label className="text-slate-400 dark:text-slate-500 text-xs">De (Ramassage)</Label>
                            <div className="text-white text-sm flex items-start gap-2 mt-1">
                              <MapPin className="w-4 h-4 mt-1 flex-shrink-0" />
                              {shipment.pickup_address}
                            </div>
                          </div>
                          <div>
                            <Label className="text-slate-400 dark:text-slate-500 text-xs">À (Livraison)</Label>
                            <div className="text-white text-sm flex items-start gap-2 mt-1">
                              <MapPin className="w-4 h-4 mt-1 flex-shrink-0" />
                              {shipment.delivery_address}
                            </div>
                          </div>
                        </div>

                        {shipment.driver_name && shipment.status === "in_transit_final" && (
                          <div className="mt-3 p-2 bg-green-900/20 rounded border border-green-500/20">
                            <div className="text-sm text-green-300">
                              Livreur: <span className="text-white font-medium">{shipment.driver_name}</span>
                              {shipment.driver_phone && (
                                <>
                                  {" "}
                                  {shipment.driver_phone}
                                </>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col gap-2 ml-4">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedShipment(shipment)
                            setShowTrackingModal(true)
                          }}
                          className="border-green-500/30 text-green-300"
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          Tracker
                        </Button>

                        {shipment.status === "delivered" && !shipment.rating && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedShipment(shipment)
                              setShowRatingModal(true)
                            }}
                            className="border-green-500/30 text-green-300"
                          >
                            <Star className="w-4 h-4 mr-1" />
                            Évaluer
                          </Button>
                        )}

                        {shipment.status !== "delivered" && shipment.status !== "cancelled" && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleCancelShipment(shipment.id)}
                            className="text-red-400"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>

                    {shipment.rating && (
                      <div className="flex items-center gap-2 text-sm text-yellow-400 mt-3">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-4 h-4 ${i < (shipment.rating || 0) ? "fill-yellow-400" : "text-slate-600 dark:text-slate-400"}`}
                          />
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Invoices Tab */}
          <TabsContent value="invoices">
            <Card className="bg-slate-800/50 border-green-500/20">
              <CardHeader>
                <CardTitle className="text-white">Mes Factures</CardTitle>
                <CardDescription className="text-green-300">
                  Historique de vos factures et paiements
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow className="border-green-500/20">
                      <TableHead className="text-green-300">N° Facture</TableHead>
                      <TableHead className="text-green-300">Montant</TableHead>
                      <TableHead className="text-green-300">Statut</TableHead>
                      <TableHead className="text-green-300">Période</TableHead>
                      <TableHead className="text-green-300">Date</TableHead>
                      <TableHead className="text-green-300">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoices.map((invoice) => (
                      <TableRow key={invoice.id} className="border-green-500/20">
                        <TableCell className="text-white font-mono">{invoice.invoice_number}</TableCell>
                        <TableCell className="text-white font-medium">{invoice.amount} DH</TableCell>
                        <TableCell>
                          <Badge
                            variant={invoice.status === "paid" ? "default" : "secondary"}
                            className={invoice.status === "paid" ? "bg-green-600" : ""}
                          >
                            {invoice.status === "paid" ? "Payée" : "En attente"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-slate-400 dark:text-slate-500">{invoice.period || "-"}</TableCell>
                        <TableCell className="text-slate-400 dark:text-slate-500 text-sm">
                          {new Date(invoice.created_at).toLocaleDateString('fr-FR')}
                        </TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDownloadInvoice(invoice)}
                            className="text-green-400"
                          >
                            <Download className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications">
            <Card className="bg-slate-800/50 border-green-500/20">
              <CardHeader>
                <CardTitle className="text-white">Notifications</CardTitle>
                <CardDescription className="text-green-300">
                  Mises à jour sur vos expéditions
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {notifications.length > 0 ? (
                    notifications.map((notification) => (
                      <div
                        key={notification.id}
                        className={`p-4 rounded-lg border ${
                          notification.read
                            ? "bg-slate-900/50 border-slate-700"
                            : "bg-green-900/20 border-green-500/30"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="flex-1">
                            <p className={notification.read ? "text-slate-300" : "text-white font-medium"}>
                              {notification.message}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                              {new Date(notification.created_at).toLocaleString('fr-FR')}
                            </p>
                          </div>
                          {!notification.read && (
                            <div className="w-2 h-2 bg-green-500 rounded-full flex-shrink-0 mt-2"></div>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-12 text-slate-400 dark:text-slate-500">
                      <Bell className="w-16 h-16 mx-auto mb-4 opacity-50" />
                      <p>Aucune notification</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Create Shipment Modal */}
      <Dialog open={showShipmentModal} onOpenChange={setShowShipmentModal}>
        <DialogContent className="bg-slate-800 border-green-500/20 text-white max-w-2xl">
          <DialogHeader>
            <DialogTitle>Créer une Expédition</DialogTitle>
            <DialogDescription className="text-green-300">
              Remplissez les détails de votre ramassage et livraison
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <Label>Adresse de Ramassage</Label>
              <Textarea
                value={shipmentFormData.pickup_address}
                onChange={(e) => setShipmentFormData({ ...shipmentFormData, pickup_address: e.target.value })}
                placeholder="Ex: Rue de la Liberté, Casablanca"
                className="bg-slate-900 border-green-500/20 text-white mt-2"
              />
            </div>

            <div>
              <Label>Adresse de Livraison</Label>
              <Textarea
                value={shipmentFormData.delivery_address}
                onChange={(e) => setShipmentFormData({ ...shipmentFormData, delivery_address: e.target.value })}
                placeholder="Ex: Bd Anfa, Casablanca"
                className="bg-slate-900 border-green-500/20 text-white mt-2"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Description du Colis</Label>
                <Input
                  value={shipmentFormData.package_description}
                  onChange={(e) => setShipmentFormData({ ...shipmentFormData, package_description: e.target.value })}
                  placeholder="Ex: Documents"
                  className="bg-slate-900 border-green-500/20 text-white mt-2"
                />
              </div>

              <div>
                <Label>Poids (kg)</Label>
                <Input
                  type="number"
                  value={shipmentFormData.package_weight}
                  onChange={(e) => setShipmentFormData({ ...shipmentFormData, package_weight: e.target.value })}
                  placeholder="Ex: 2"
                  className="bg-slate-900 border-green-500/20 text-white mt-2"
                />
              </div>
            </div>

            <div>
              <Label>Notes Supplémentaires</Label>
              <Textarea
                value={shipmentFormData.notes}
                onChange={(e) => setShipmentFormData({ ...shipmentFormData, notes: e.target.value })}
                placeholder="Ex: Fragile, appeler avant..."
                className="bg-slate-900 border-green-500/20 text-white mt-2"
              />
            </div>

            <div>
              <Label>Paiement</Label>
              <select
                value={shipmentFormData.payment_option}
                onChange={(e) => setShipmentFormData({ ...shipmentFormData, payment_option: e.target.value })}
                className="w-full bg-slate-900 border border-green-500/20 text-white rounded-md p-2 mt-2"
              >
                <option value="cash">Espèces à la livraison</option>
                <option value="card">Carte après livraison</option>
                <option value="account">Facturation mensuelle (si compte)</option>
              </select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowShipmentModal(false)} className="border-green-500/20">
              Annuler
            </Button>
            <Button onClick={handleCreateShipment} className="bg-green-600 hover:bg-green-700">
              Créer Expédition
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Tracking Modal */}
      <Dialog open={showTrackingModal} onOpenChange={setShowTrackingModal}>
        <DialogContent className="bg-slate-800 border-green-500/20 text-white max-w-2xl">
          <DialogHeader>
            <DialogTitle>Suivi en Temps Réel</DialogTitle>
            <DialogDescription className="text-green-300">
              {selectedShipment?.tracking_code}
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            {selectedShipment && (
              <RealTimeMap
                orderId={selectedShipment.id}
                pickupAddress={selectedShipment.pickup_address}
                deliveryAddress={selectedShipment.delivery_address}
                status={selectedShipment.status}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Rating Modal */}
      <Dialog open={showRatingModal} onOpenChange={setShowRatingModal}>
        <DialogContent className="bg-slate-800 border-green-500/20 text-white">
          <DialogHeader>
            <DialogTitle>Évaluer la Livraison</DialogTitle>
            <DialogDescription className="text-green-300">
              Comment avez-vous trouvé le service ?
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <Label>Note</Label>
              <div className="flex items-center gap-2 mt-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => setRatingFormData({ ...ratingFormData, rating: star })}
                    className="focus:outline-none"
                  >
                    <Star
                      className={`w-8 h-8 cursor-pointer ${
                        star <= ratingFormData.rating
                          ? "fill-yellow-400 text-yellow-400"
                          : "text-slate-600 dark:text-slate-400"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label>Commentaire (optionnel)</Label>
              <Textarea
                value={ratingFormData.comment}
                onChange={(e) => setRatingFormData({ ...ratingFormData, comment: e.target.value })}
                placeholder="Partagez votre expérience..."
                className="bg-slate-900 border-green-500/20 text-white mt-2"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRatingModal(false)} className="border-green-500/20">
              Annuler
            </Button>
            <Button onClick={handleRateShipment} className="bg-green-600 hover:bg-green-700">
              <Star className="w-4 h-4 mr-2" />
              Envoyer Évaluation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
