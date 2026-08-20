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
import {
  Truck,
  MapPin,
  Navigation,
  Box,
  CheckCircle2,
  LogOut,
  Clock,
  DollarSign,
  Star,
  Phone,
  AlertTriangle,
  Camera,
  Signature,
  Plus,
  Eye,
  Home,
  Pause,
  Play,
} from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { useWebSocket } from "@service/websocket"
import RealTimeMap from "@/components/real-time-map"
import QrScanner from "@/components/qr-scanner"

interface Mission {
  id: number
  tracking_code: string
  client_name: string
  client_phone: string
  pickup_address: string
  delivery_address: string
  status: string
  delivery_fee: number
  payment_option: string
  package_description: string
  distance?: string
  estimated_time?: string
  created_at: string
  priority?: string
}

interface CompletedDelivery {
  id: number
  tracking_code: string
  client_name: string
  delivery_address: string
  delivery_fee: number
  payment_received: boolean
  payment_method?: string
  rating?: number
  rating_comment?: string
  completed_at: string
}

interface Earnings {
  today: number
  week: number
  month: number
  total: number
  pending: number
}

export default function DriverDashboard() {
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isAvailable, setIsAvailable] = useState(true)
  const [isOnTrip, setIsOnTrip] = useState(false)

  const [missions, setMissions] = useState<Mission[]>([])
  const [activeMission, setActiveMission] = useState<Mission | null>(null)
  const [completedDeliveries, setCompletedDeliveries] = useState<CompletedDelivery[]>([])
  const [earnings, setEarnings] = useState<Earnings>({
    today: 0,
    week: 0,
    month: 0,
    total: 0,
    pending: 0,
  })

  const [showNotification, setShowNotification] = useState("")
  const [showDeliveryModal, setShowDeliveryModal] = useState(false)
  const [showIncidentModal, setShowIncidentModal] = useState(false)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [showMapModal, setShowMapModal] = useState(false)

  const [deliveryFormData, setDeliveryFormData] = useState({
    proof_type: "photo", // photo, signature, qr
    photo_url: "",
    signature_url: "",
    notes: "",
  })

  const [incidentFormData, setIncidentFormData] = useState({
    type: "refus", // refus, absence, endommagé, autre
    reason: "",
    photo_url: "",
  })

  const [paymentFormData, setPaymentFormData] = useState({
    amount: "",
    method: "cash", // cash, card, transfer
    reference: "",
  })

  const { sendMessage } = useWebSocket("ws://localhost:3001")

  useEffect(() => {
    const loadData = async () => {
      try {
        const stored = localStorage.getItem("user")
        const parsed = stored ? JSON.parse(stored) : null

        if (!parsed || parsed.user_type !== "driver") {
          window.location.href = "/auth/signin"
          return
        }

        setCurrentUser(parsed)

        // Load available missions
        const missionsRes = await fetch("/api/driver/missions")
        if (missionsRes.ok) {
          const data = await missionsRes.json()
          setMissions(data.missions || [])
        } else {
          // Mock data
          setMissions([
            {
              id: 1,
              tracking_code: "TRK-00001",
              client_name: "Ahmed Ben Ali",
              client_phone: "0612345678",
              pickup_address: "Rue Mohammed V, Casablanca",
              delivery_address: "Bd Anfa, Casablanca",
              status: "available",
              delivery_fee: 25,
              payment_option: "cash",
              package_description: "Document urgent",
              distance: "3.5 km",
              estimated_time: "12 min",
              created_at: new Date().toISOString(),
              priority: "haute",
            },
          ])
        }

        // Load completed deliveries
        const completedRes = await fetch(`/api/driver/${parsed.id}/deliveries/completed`)
        if (completedRes.ok) {
          const data = await completedRes.json()
          setCompletedDeliveries(data.deliveries || [])
        }

        // Load earnings
        const earningsRes = await fetch(`/api/driver/${parsed.id}/earnings`)
        if (earningsRes.ok) {
          const data = await earningsRes.json()
          setEarnings(data.earnings || earnings)
        } else {
          // Mock data
          setEarnings({
            today: 450,
            week: 2890,
            month: 11250,
            total: 156780,
            pending: 1200,
          })
        }
      } catch (error) {
        console.error("Error loading driver data:", error)
      } finally {
        setIsLoading(false)
      }
    }

    loadData()
  }, [])

  const handleAcceptMission = async (mission: Mission) => {
    try {
      const res = await fetch(`/api/driver/missions/${mission.id}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          driver_id: currentUser?.id,
        }),
      })

      if (res.ok) {
        setActiveMission(mission)
        setMissions(missions.filter(m => m.id !== mission.id))
        setShowNotification("Mission acceptée ✓")

        sendMessage({
          type: "mission_accepted",
          data: { mission_id: mission.id, driver_id: currentUser?.id },
        })

        setTimeout(() => setShowNotification(""), 3000)
      }
    } catch (error) {
      console.error("Error accepting mission:", error)
    }
  }

  const handleStartDelivery = async () => {
    if (!activeMission) return

    try {
      const res = await fetch(`/api/driver/missions/${activeMission.id}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          driver_id: currentUser?.id,
        }),
      })

      if (res.ok) {
        setActiveMission({ ...activeMission, status: "in_transit_final" })
        setIsOnTrip(true)
        setShowNotification("Livraison en cours...")
        sendMessage({
          type: "delivery_started",
          data: { mission_id: activeMission.id },
        })
      }
    } catch (error) {
      console.error("Error starting delivery:", error)
    }
  }

  const handleCompleteDelivery = async () => {
    if (!activeMission) return

    try {
      const res = await fetch(`/api/driver/missions/${activeMission.id}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          driver_id: currentUser?.id,
          ...deliveryFormData,
        }),
      })

      if (res.ok) {
        const completed: CompletedDelivery = {
          id: activeMission.id,
          tracking_code: activeMission.tracking_code,
          client_name: activeMission.client_name,
          delivery_address: activeMission.delivery_address,
          delivery_fee: activeMission.delivery_fee,
          payment_received: activeMission.payment_option === "cash",
          payment_method: activeMission.payment_option,
          completed_at: new Date().toISOString(),
        }

        setCompletedDeliveries([completed, ...completedDeliveries])
        setActiveMission(null)
        setIsOnTrip(false)
        setShowDeliveryModal(false)
        setDeliveryFormData({ proof_type: "photo", photo_url: "", signature_url: "", notes: "" })
        setShowNotification("Livraison complétée ✓")

        sendMessage({
          type: "delivery_completed",
          data: { mission_id: activeMission.id },
        })

        setTimeout(() => setShowNotification(""), 3000)
      }
    } catch (error) {
      console.error("Error completing delivery:", error)
    }
  }

  const handleReportIncident = async () => {
    if (!activeMission) return

    try {
      const res = await fetch(`/api/driver/missions/${activeMission.id}/incident`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          driver_id: currentUser?.id,
          ...incidentFormData,
        }),
      })

      if (res.ok) {
        setShowIncidentModal(false)
        setIncidentFormData({ type: "refus", reason: "", photo_url: "" })
        setShowNotification("Incident signalé ✓")

        sendMessage({
          type: "incident_reported",
          data: { mission_id: activeMission.id, type: incidentFormData.type },
        })

        setTimeout(() => setShowNotification(""), 3000)
      }
    } catch (error) {
      console.error("Error reporting incident:", error)
    }
  }

  const handleToggleAvailability = () => {
    setIsAvailable(!isAvailable)
    setShowNotification(
      isAvailable ? "Mode indisponible activé" : "Vous êtes maintenant disponible"
    )
    setTimeout(() => setShowNotification(""), 2000)
  }

  const handleLogout = () => {
    localStorage.removeItem("user")
    window.location.href = "/auth/signin"
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Chargement...</div>
      </div>
    )
  }

  const rating = completedDeliveries.filter(d => d.rating).reduce((sum, d) => sum + (d.rating || 0), 0) / (completedDeliveries.filter(d => d.rating).length || 1)

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      {showNotification && (
        <div className="fixed top-4 right-4 z-50 bg-blue-500 text-white px-6 py-3 rounded-lg shadow-xl animate-in slide-in-from-top">
          {showNotification}
        </div>
      )}

      {/* Header */}
      <header className="bg-slate-900/80 backdrop-blur-sm border-b border-blue-500/20 sticky top-0 z-40">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center">
              <Truck className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Livreur</h1>
              <p className="text-sm text-blue-300">Dernier Kilomètre - Tizla Delivery</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${isAvailable ? "bg-green-500" : "bg-slate-500"}`}></div>
              <span className="text-sm text-slate-300">
                {isAvailable ? "Disponible" : "Indisponible"}
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleToggleAvailability}
              className="border-blue-500/30 text-blue-300"
            >
              {isAvailable ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </Button>
            <Badge variant="outline" className="border-blue-500 text-blue-300">
              {currentUser?.name || currentUser?.email}
            </Badge>
            <Button variant="ghost" onClick={handleLogout} className="text-blue-300">
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-8">
        {/* Active Mission Alert */}
        {activeMission && (
          <Card className="mb-8 bg-blue-900/30 border-blue-500/30">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Navigation className="w-5 h-5 text-blue-400" />
                    Mission Active
                  </CardTitle>
                  <CardDescription className="text-blue-300 mt-1">
                    {activeMission.client_name} - {activeMission.tracking_code}
                  </CardDescription>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-white">{activeMission.delivery_fee} DH</div>
                  <Badge className="bg-blue-600">{activeMission.status}</Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div>
                  <Label className="text-slate-400 dark:text-slate-500 text-sm">Téléphone Client</Label>
                  <div className="text-white font-mono mt-1 flex items-center gap-2">
                    <Phone className="w-4 h-4" />
                    {activeMission.client_phone}
                  </div>
                </div>
                <div>
                  <Label className="text-slate-400 dark:text-slate-500 text-sm">Distance</Label>
                  <div className="text-white font-mono mt-1 flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    {activeMission.distance || "Calcul..."}
                  </div>
                </div>
                <div>
                  <Label className="text-slate-400 dark:text-slate-500 text-sm">Temps Estimé</Label>
                  <div className="text-white font-mono mt-1 flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    {activeMission.estimated_time || "Calcul..."}
                  </div>
                </div>
                <div>
                  <Label className="text-slate-400 dark:text-slate-500 text-sm">Paiement</Label>
                  <div className="text-white font-mono mt-1">
                    {activeMission.payment_option === "cash" ? "Espèces" : "Après livraison"}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div className="p-4 bg-slate-900/50 rounded-lg">
                  <Label className="text-slate-400 dark:text-slate-500 text-sm mb-2 block">De (Ramassage)</Label>
                  <div className="text-white text-sm">{activeMission.pickup_address}</div>
                </div>
                <div className="p-4 bg-slate-900/50 rounded-lg">
                  <Label className="text-slate-400 dark:text-slate-500 text-sm mb-2 block">À (Livraison)</Label>
                  <div className="text-white text-sm">{activeMission.delivery_address}</div>
                </div>
              </div>

              <div className="flex gap-3">
                {activeMission.status === "pickup_assigned" && (
                  <>
                    <Button onClick={handleStartDelivery} className="bg-green-600 hover:bg-green-700 flex-1">
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Confirmer Ramassage
                    </Button>
                  </>
                )}
                {activeMission.status === "in_transit_final" && (
                  <>
                    <Button
                      onClick={() => setShowDeliveryModal(true)}
                      className="bg-green-600 hover:bg-green-700 flex-1"
                    >
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Confirmer Livraison
                    </Button>
                  </>
                )}
                <Button
                  onClick={() => setShowMapModal(true)}
                  variant="outline"
                  className="border-blue-500/30 text-blue-300"
                >
                  <Navigation className="w-4 h-4 mr-2" />
                  Voir Carte
                </Button>
                <Button
                  onClick={() => setShowIncidentModal(true)}
                  variant="destructive"
                >
                  <AlertTriangle className="w-4 h-4 mr-2" />
                  Incident
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          <Card className="bg-slate-800/50 border-blue-500/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-blue-300">Aujourd'hui</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{earnings.today} DH</div>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">{completedDeliveries.length} livraisons</p>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-blue-500/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-blue-300">Cette semaine</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{earnings.week} DH</div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-blue-500/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-blue-300">Ce mois</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{earnings.month} DH</div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-blue-500/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-blue-300">Total</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{earnings.total.toLocaleString()} DH</div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-blue-500/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-blue-300 flex items-center gap-2">
                <Star className="w-4 h-4" />
                Note
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-yellow-400">{rating.toFixed(1)}/5</div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="missions" className="space-y-6">
          <TabsList className="bg-slate-800/50 border border-blue-500/20">
            <TabsTrigger value="missions" className="data-[state=active]:bg-blue-600">
              <Box className="w-4 h-4 mr-2" />
              Missions Disponibles
            </TabsTrigger>
            <TabsTrigger value="completed" className="data-[state=active]:bg-blue-600">
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Livraisons Complétées
            </TabsTrigger>
          </TabsList>

          {/* Missions Tab */}
          <TabsContent value="missions">
            <Card className="bg-slate-800/50 border-blue-500/20">
              <CardHeader>
                <CardTitle className="text-white">Missions Disponibles</CardTitle>
                <CardDescription className="text-blue-300">
                  Sélectionnez une mission à effectuer
                </CardDescription>
              </CardHeader>
              <CardContent>
                {missions.length > 0 ? (
                  <div className="space-y-4">
                    {missions.map((mission) => (
                      <div
                        key={mission.id}
                        className="p-4 bg-slate-900/50 rounded-lg border border-blue-500/10 hover:border-blue-500/30 transition"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-white font-mono font-bold">{mission.tracking_code}</span>
                              {mission.priority === "haute" && (
                                <Badge className="bg-red-600 text-xs">URGENT</Badge>
                              )}
                              <Badge variant="outline" className="border-blue-500/30 text-blue-300 text-xs">
                                {mission.delivery_fee} DH
                              </Badge>
                            </div>
                            <p className="text-white mb-2">{mission.client_name}</p>
                            <div className="text-sm text-slate-400 dark:text-slate-500 space-y-1">
                              <div className="flex items-center gap-2">
                                <MapPin className="w-4 h-4" />
                                De: {mission.pickup_address}
                              </div>
                              <div className="flex items-center gap-2">
                                <MapPin className="w-4 h-4" />
                                À: {mission.delivery_address}
                              </div>
                            </div>
                          </div>
                          <div className="text-right ml-4">
                            <div className="text-sm text-slate-400 dark:text-slate-500 mb-3">
                              <div>{mission.distance}</div>
                              <div>{mission.estimated_time}</div>
                            </div>
                            <Button
                              onClick={() => handleAcceptMission(mission)}
                              className="bg-blue-600 hover:bg-blue-700"
                            >
                              Accepter
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-slate-400 dark:text-slate-500">
                    <Box className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p>Aucune mission disponible pour le moment</p>
                    <p className="text-sm mt-2">Restez disponible pour recevoir des missions</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Completed Tab */}
          <TabsContent value="completed">
            <Card className="bg-slate-800/50 border-blue-500/20">
              <CardHeader>
                <CardTitle className="text-white">Livraisons Complétées</CardTitle>
                <CardDescription className="text-blue-300">
                  Historique de vos livraisons
                </CardDescription>
              </CardHeader>
              <CardContent>
                {completedDeliveries.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow className="border-blue-500/20">
                        <TableHead className="text-blue-300">Tracking</TableHead>
                        <TableHead className="text-blue-300">Client</TableHead>
                        <TableHead className="text-blue-300">Adresse Livraison</TableHead>
                        <TableHead className="text-blue-300">Montant</TableHead>
                        <TableHead className="text-blue-300">Paiement</TableHead>
                        <TableHead className="text-blue-300">Évaluation</TableHead>
                        <TableHead className="text-blue-300">Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {completedDeliveries.map((delivery) => (
                        <TableRow key={delivery.id} className="border-blue-500/20">
                          <TableCell className="text-white font-mono">{delivery.tracking_code}</TableCell>
                          <TableCell className="text-slate-400 dark:text-slate-500">{delivery.client_name}</TableCell>
                          <TableCell className="text-slate-400 dark:text-slate-500 text-sm">{delivery.delivery_address}</TableCell>
                          <TableCell className="text-white font-medium">{delivery.delivery_fee} DH</TableCell>
                          <TableCell>
                            <Badge
                              variant={delivery.payment_received ? "default" : "secondary"}
                              className={delivery.payment_received ? "bg-green-600" : ""}
                            >
                              {delivery.payment_received ? "Reçu" : "En attente"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {delivery.rating ? (
                              <div className="flex items-center gap-1">
                                <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                                <span className="text-white">{delivery.rating}</span>
                              </div>
                            ) : (
                              <span className="text-slate-500 dark:text-slate-400">-</span>
                            )}
                          </TableCell>
                          <TableCell className="text-slate-400 dark:text-slate-500 text-sm">
                            {new Date(delivery.completed_at).toLocaleDateString('fr-FR')}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center py-12 text-slate-400 dark:text-slate-500">
                    <CheckCircle2 className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p>Aucune livraison complétée</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Delivery Proof Modal */}
      <Dialog open={showDeliveryModal} onOpenChange={setShowDeliveryModal}>
        <DialogContent className="bg-slate-800 border-blue-500/20 text-white max-w-2xl">
          <DialogHeader>
            <DialogTitle>Confirmer la Livraison</DialogTitle>
            <DialogDescription className="text-blue-300">
              Sélectionnez le type de preuve de livraison
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-3">
              <Label className="flex items-center gap-3 cursor-pointer p-3 bg-slate-900/50 rounded-lg border border-blue-500/20">
                <input
                  type="radio"
                  name="proof_type"
                  value="photo"
                  checked={deliveryFormData.proof_type === "photo"}
                  onChange={(e) => setDeliveryFormData({ ...deliveryFormData, proof_type: e.target.value })}
                  className="w-4 h-4"
                />
                <Camera className="w-5 h-5" />
                <span>Photo du colis livré</span>
              </Label>

              <Label className="flex items-center gap-3 cursor-pointer p-3 bg-slate-900/50 rounded-lg border border-blue-500/20">
                <input
                  type="radio"
                  name="proof_type"
                  value="signature"
                  checked={deliveryFormData.proof_type === "signature"}
                  onChange={(e) => setDeliveryFormData({ ...deliveryFormData, proof_type: e.target.value })}
                  className="w-4 h-4"
                />
                <Signature className="w-5 h-5" />
                <span>Signature électronique du client</span>
              </Label>

              <Label className="flex items-center gap-3 cursor-pointer p-3 bg-slate-900/50 rounded-lg border border-blue-500/20">
                <input
                  type="radio"
                  name="proof_type"
                  value="qr"
                  checked={deliveryFormData.proof_type === "qr"}
                  onChange={(e) => setDeliveryFormData({ ...deliveryFormData, proof_type: e.target.value })}
                  className="w-4 h-4"
                />
                <Box className="w-5 h-5" />
                <span>Scan QR Code du colis</span>
              </Label>
            </div>

            {deliveryFormData.proof_type === "qr" && (
              <div className="p-4 bg-slate-900/50 rounded-lg border border-blue-500/20">
                <Label className="text-slate-300 mb-2 block">Scanner le QR Code</Label>
                <QrScanner
                  onScan={(code) => setDeliveryFormData({ ...deliveryFormData, photo_url: code })}
                  onClose={() => setDeliveryFormData({ ...deliveryFormData, proof_type: "" })}
                />
              </div>
            )}

            <div>
              <Label>Notes supplémentaires (optionnel)</Label>
              <Textarea
                value={deliveryFormData.notes}
                onChange={(e) => setDeliveryFormData({ ...deliveryFormData, notes: e.target.value })}
                placeholder="Ex: Client heureux, colis intact..."
                className="bg-slate-900/50 border-blue-500/20 text-white mt-2"
              />
            </div>

            {activeMission?.payment_option === "cash" && (
              <div className="p-4 bg-amber-900/30 rounded-lg border border-amber-500/20">
                <Label className="text-amber-300 font-medium mb-3 flex items-center gap-2">
                  <DollarSign className="w-4 h-4" />
                  Paiement en Espèces
                </Label>
                <div className="text-white text-lg font-bold">
                  Montant à encaisser: {activeMission.delivery_fee} DH
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeliveryModal(false)} className="border-blue-500/20">
              Annuler
            </Button>
            <Button onClick={handleCompleteDelivery} className="bg-green-600 hover:bg-green-700">
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Confirmer Livraison
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Incident Modal */}
      <Dialog open={showIncidentModal} onOpenChange={setShowIncidentModal}>
        <DialogContent className="bg-slate-800 border-red-500/20 text-white">
          <DialogHeader>
            <DialogTitle className="text-red-400">Signaler un Incident</DialogTitle>
            <DialogDescription className="text-red-300">
              Décrire le problème rencontré
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <Label>Type d'incident</Label>
              <select
                value={incidentFormData.type}
                onChange={(e) => setIncidentFormData({ ...incidentFormData, type: e.target.value })}
                className="w-full bg-slate-900/50 border border-red-500/20 text-white rounded-md p-2 mt-2"
              >
                <option value="refus">Refus client</option>
                <option value="absence">Client absent</option>
                <option value="endommagé">Colis endommagé</option>
                <option value="autre">Autre problème</option>
              </select>
            </div>

            <div>
              <Label>Description détaillée</Label>
              <Textarea
                value={incidentFormData.reason}
                onChange={(e) => setIncidentFormData({ ...incidentFormData, reason: e.target.value })}
                placeholder="Expliquez ce qui s'est passé..."
                className="bg-slate-900/50 border-red-500/20 text-white mt-2"
                rows={4}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowIncidentModal(false)} className="border-red-500/20">
              Annuler
            </Button>
            <Button onClick={handleReportIncident} variant="destructive">
              <AlertTriangle className="w-4 h-4 mr-2" />
              Signaler Incident
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Map Modal */}
      <Dialog open={showMapModal} onOpenChange={setShowMapModal}>
        <DialogContent className="bg-slate-800 border-blue-500/20 max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-white">Naviguer vers la destination</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <RealTimeMap
              orderId={activeMission?.id || 0}
              pickupAddress={activeMission?.pickup_address || ""}
              deliveryAddress={activeMission?.delivery_address || ""}
              status={activeMission?.status || ""}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
