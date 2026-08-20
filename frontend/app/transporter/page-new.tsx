"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
  ChevronRight,
  Scan,
  Package,
  Clock,
  Building2,
  FileText,
  AlertTriangle,
  Plus,
  Play,
  Pause,
  Eye,
} from "lucide-react"
import { useWebSocket } from "@service/websocket"
import RealTimeMap from "@/components/real-time-map"
import QrScanner from "@/components/qr-scanner"

interface Route {
  id: number
  origin_agency: string
  destination_agency: string
  origin_agency_id: number
  destination_agency_id: number
  status: string
  assigned_at: string
  started_at?: string
  completed_at?: string
  manifests: Manifest[]
  total_packages: number
  total_distance?: string
  estimated_time?: string
  actual_time?: string
}

interface Manifest {
  id: number
  manifest_number: string
  package_count: number
  status: string
  packages: Package[]
}

interface Package {
  id: number
  tracking_code: string
  client_name: string
  delivery_address: string
  status: string
}

export default function CourierDashboard() {
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isAvailable, setIsAvailable] = useState(true)
  const [routes, setRoutes] = useState<Route[]>([])
  const [activeRoute, setActiveRoute] = useState<Route | null>(null)
  const [showNotification, setShowNotification] = useState("")
  const [showLoadingModal, setShowLoadingModal] = useState(false)
  const [showDeliveryModal, setShowDeliveryModal] = useState(false)
  const [showMapModal, setShowMapModal] = useState(false)
  const [showIncidentModal, setShowIncidentModal] = useState(false)

  const [loadingFormData, setLoadingFormData] = useState({
    manifest_id: "",
    scanned_packages: 0,
  })

  const [incidentFormData, setIncidentFormData] = useState({
    manifest_id: "",
    type: "missing", // missing, damaged, delayed
    description: "",
  })

  const { sendMessage } = useWebSocket("ws://localhost:3001")

  useEffect(() => {
    const loadData = async () => {
      try {
        const stored = localStorage.getItem("user")
        const parsed = stored ? JSON.parse(stored) : null

        if (!parsed || parsed.user_type !== "courier") {
          window.location.href = "/auth/signin"
          return
        }

        setCurrentUser(parsed)

        // Load assigned routes
        const routesRes = await fetch("/api/courier/routes")
        if (routesRes.ok) {
          const data = await routesRes.json()
          setRoutes(data.routes || [])
        } else {
          // Mock data
          setRoutes([
            {
              id: 1,
              origin_agency: "Agence Casablanca",
              destination_agency: "Agence Fès",
              origin_agency_id: 1,
              destination_agency_id: 2,
              status: "assigned",
              assigned_at: new Date().toISOString(),
              total_packages: 45,
              total_distance: "450 km",
              estimated_time: "5h 30min",
              manifests: [
                {
                  id: 1,
                  manifest_number: "MNF-001",
                  package_count: 15,
                  status: "pending",
                  packages: [],
                },
              ],
            },
          ])
        }
      } catch (error) {
        console.error("Error loading courier data:", error)
      } finally {
        setIsLoading(false)
      }
    }

    loadData()
  }, [])

  const handleAcceptRoute = async (route: Route) => {
    try {
      const res = await fetch(`/api/courier/routes/${route.id}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courier_id: currentUser?.id,
        }),
      })

      if (res.ok) {
        setActiveRoute(route)
        setRoutes(routes.filter(r => r.id !== route.id))
        setShowNotification("Route acceptée ✓")

        sendMessage({
          type: "route_accepted",
          data: { route_id: route.id, courier_id: currentUser?.id },
        })

        setTimeout(() => setShowNotification(""), 3000)
      }
    } catch (error) {
      console.error("Error accepting route:", error)
    }
  }

  const handleStartLoading = async (manifest: Manifest) => {
    try {
      const res = await fetch(`/api/courier/manifests/${manifest.id}/start-loading`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courier_id: currentUser?.id,
        }),
      })

      if (res.ok) {
        setShowNotification(`Chargement du manifeste ${manifest.manifest_number}...`)
        sendMessage({
          type: "loading_started",
          data: { manifest_id: manifest.id },
        })
      }
    } catch (error) {
      console.error("Error starting loading:", error)
    }
  }

  const handleConfirmLoading = async () => {
    try {
      const res = await fetch(`/api/courier/manifests/${loadingFormData.manifest_id}/confirm-loading`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courier_id: currentUser?.id,
          scanned_packages: loadingFormData.scanned_packages,
        }),
      })

      if (res.ok) {
        setShowLoadingModal(false)
        setLoadingFormData({ manifest_id: "", scanned_packages: 0 })
        setShowNotification("Chargement confirmé ✓")

        sendMessage({
          type: "loading_confirmed",
          data: { manifest_id: loadingFormData.manifest_id },
        })

        setTimeout(() => setShowNotification(""), 3000)
      }
    } catch (error) {
      console.error("Error confirming loading:", error)
    }
  }

  const handleStartTransit = async () => {
    if (!activeRoute) return

    try {
      const res = await fetch(`/api/courier/routes/${activeRoute.id}/start-transit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courier_id: currentUser?.id,
        }),
      })

      if (res.ok) {
        setActiveRoute({ ...activeRoute, status: "in_transit" })
        setShowNotification("Transit démarré - Suivi GPS actif")

        sendMessage({
          type: "transit_started",
          data: { route_id: activeRoute.id },
        })

        setTimeout(() => setShowNotification(""), 3000)
      }
    } catch (error) {
      console.error("Error starting transit:", error)
    }
  }

  const handleCompleteTransit = async () => {
    if (!activeRoute) return

    try {
      const res = await fetch(`/api/courier/routes/${activeRoute.id}/complete-transit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courier_id: currentUser?.id,
        }),
      })

      if (res.ok) {
        setActiveRoute(null)
        setShowNotification("Transit complété - Arrivée à destination ✓")

        sendMessage({
          type: "transit_completed",
          data: { route_id: activeRoute.id },
        })

        setTimeout(() => setShowNotification(""), 3000)
      }
    } catch (error) {
      console.error("Error completing transit:", error)
    }
  }

  const handleReportIncident = async () => {
    try {
      const res = await fetch(`/api/courier/manifests/${incidentFormData.manifest_id}/incident`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courier_id: currentUser?.id,
          ...incidentFormData,
        }),
      })

      if (res.ok) {
        setShowIncidentModal(false)
        setIncidentFormData({ manifest_id: "", type: "missing", description: "" })
        setShowNotification("Incident signalé ✓")

        sendMessage({
          type: "incident_reported",
          data: { manifest_id: incidentFormData.manifest_id },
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {showNotification && (
        <div className="fixed top-4 right-4 z-50 bg-purple-500 text-white px-6 py-3 rounded-lg shadow-xl animate-in slide-in-from-top">
          {showNotification}
        </div>
      )}

      {/* Header */}
      <header className="bg-slate-900/80 backdrop-blur-sm border-b border-purple-500/20 sticky top-0 z-40">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
              <Truck className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Chauffeur</h1>
              <p className="text-sm text-purple-300">Transport Inter-Agences - Tizla Delivery</p>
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
              className="border-purple-500/30 text-purple-300"
            >
              {isAvailable ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </Button>
            <Badge variant="outline" className="border-purple-500 text-purple-300">
              {currentUser?.name || currentUser?.email}
            </Badge>
            <Button variant="ghost" onClick={handleLogout} className="text-purple-300">
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-8">
        {/* Active Route Alert */}
        {activeRoute && (
          <Card className="mb-8 bg-purple-900/30 border-purple-500/30">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Navigation className="w-5 h-5 text-purple-400" />
                    Route Active
                  </CardTitle>
                  <CardDescription className="text-purple-300 mt-1">
                    {activeRoute.origin_agency} → {activeRoute.destination_agency}
                  </CardDescription>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-white">{activeRoute.total_packages}</div>
                  <Badge className="bg-purple-600">{activeRoute.status}</Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div>
                  <Label className="text-slate-400 dark:text-slate-500 text-sm">Distance</Label>
                  <div className="text-white font-mono mt-1 flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    {activeRoute.total_distance || "Calcul..."}
                  </div>
                </div>
                <div>
                  <Label className="text-slate-400 dark:text-slate-500 text-sm">Temps Estimé</Label>
                  <div className="text-white font-mono mt-1 flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    {activeRoute.estimated_time || "Calcul..."}
                  </div>
                </div>
                <div>
                  <Label className="text-slate-400 dark:text-slate-500 text-sm">Manifestes</Label>
                  <div className="text-white font-mono mt-1">
                    {activeRoute.manifests.length} manifeste(s)
                  </div>
                </div>
              </div>

              <div className="mb-6">
                <h3 className="text-white font-medium mb-3">Manifestes à transporter</h3>
                <div className="space-y-2">
                  {activeRoute.manifests.map((manifest) => (
                    <div key={manifest.id} className="p-3 bg-slate-900/50 rounded-lg border border-purple-500/10 flex items-center justify-between">
                      <div>
                        <div className="text-white font-mono font-medium">{manifest.manifest_number}</div>
                        <div className="text-sm text-slate-400 dark:text-slate-500">{manifest.package_count} colis</div>
                      </div>
                      <Badge variant="outline" className="border-purple-500/30 text-purple-300">
                        {manifest.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-3">
                {activeRoute.status === "assigned" && (
                  <>
                    <Button onClick={() => {
                      if (activeRoute?.manifests?.[0]) {
                        handleStartLoading(activeRoute.manifests[0])
                      }
                    }} className="bg-purple-600 hover:bg-purple-700 flex-1">
                      <Box className="w-4 h-4 mr-2" />
                      Démarrer Chargement
                    </Button>
                  </>
                )}
                {activeRoute.status === "loaded" && (
                  <>
                    <Button onClick={handleStartTransit} className="bg-purple-600 hover:bg-purple-700 flex-1">
                      <Navigation className="w-4 h-4 mr-2" />
                      Démarrer Transit
                    </Button>
                  </>
                )}
                {activeRoute.status === "in_transit" && (
                  <>
                    <Button onClick={handleCompleteTransit} className="bg-green-600 hover:bg-green-700 flex-1">
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Terminer Transit
                    </Button>
                  </>
                )}
                <Button
                  onClick={() => setShowMapModal(true)}
                  variant="outline"
                  className="border-purple-500/30 text-purple-300"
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

        {/* Routes List */}
        {!activeRoute && (
          <Card className="bg-slate-800/50 border-purple-500/20">
            <CardHeader>
              <CardTitle className="text-white">Routes Disponibles</CardTitle>
              <CardDescription className="text-purple-300">
                Sélectionnez une route inter-agence
              </CardDescription>
            </CardHeader>
            <CardContent>
              {routes.length > 0 ? (
                <div className="space-y-4">
                  {routes.map((route) => (
                    <div
                      key={route.id}
                      className="p-4 bg-slate-900/50 rounded-lg border border-purple-500/10 hover:border-purple-500/30 transition"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Building2 className="w-5 h-5 text-purple-400" />
                            <span className="text-white font-medium">{route.origin_agency}</span>
                            <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                            <span className="text-white font-medium">{route.destination_agency}</span>
                          </div>
                          <div className="text-sm text-slate-400 dark:text-slate-500 space-y-1">
                            <div className="flex items-center gap-2">
                              <Package className="w-4 h-4" />
                              {route.total_packages} colis - {route.manifests.length} manifeste(s)
                            </div>
                            <div className="flex items-center gap-2">
                              <MapPin className="w-4 h-4" />
                              {route.total_distance}
                            </div>
                            <div className="flex items-center gap-2">
                              <Clock className="w-4 h-4" />
                              Estimé: {route.estimated_time}
                            </div>
                          </div>
                        </div>
                        <Button
                          onClick={() => handleAcceptRoute(route)}
                          className="bg-purple-600 hover:bg-purple-700"
                        >
                          Accepter
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-400 dark:text-slate-500">
                  <Truck className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <p>Aucune route disponible pour le moment</p>
                  <p className="text-sm mt-2">Restez disponible pour recevoir des routes</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* History Tab */}
        {!activeRoute && routes.length === 0 && (
          <Card className="bg-slate-800/50 border-purple-500/20 mt-8">
            <CardHeader>
              <CardTitle className="text-white">Historique des Routes</CardTitle>
              <CardDescription className="text-purple-300">
                Routes complétées
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 text-slate-400 dark:text-slate-500">
                <FileText className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p>Aucune route complétée</p>
              </div>
            </CardContent>
          </Card>
        )}
      </main>

      {/* Loading Confirmation Modal */}
      <Dialog open={showLoadingModal} onOpenChange={setShowLoadingModal}>
        <DialogContent className="bg-slate-800 border-purple-500/20 text-white">
          <DialogHeader>
            <DialogTitle>Confirmer Chargement</DialogTitle>
            <DialogDescription className="text-purple-300">
              Scanner les colis en cours de chargement
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <Label>Scanner QR Code des colis</Label>
              <QrScanner
                onScan={(code) => setLoadingFormData({
                  ...loadingFormData,
                  scanned_packages: loadingFormData.scanned_packages + 1,
                })}
                onClose={() => setShowLoadingModal(false)}
              />
            </div>

            <div className="p-4 bg-slate-900/50 rounded-lg">
              <Label className="text-slate-300 mb-2 block">Colis scannés</Label>
              <div className="text-3xl font-bold text-purple-400">
                {loadingFormData.scanned_packages}
              </div>
            </div>

            <div>
              <Label>Ou saisir le nombre manuellement</Label>
              <Input
                type="number"
                value={loadingFormData.scanned_packages}
                onChange={(e) => setLoadingFormData({
                  ...loadingFormData,
                  scanned_packages: parseInt(e.target.value) || 0,
                })}
                className="bg-slate-900 border-purple-500/20 text-white mt-2"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowLoadingModal(false)} className="border-purple-500/20">
              Annuler
            </Button>
            <Button onClick={handleConfirmLoading} className="bg-purple-600 hover:bg-purple-700">
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Confirmer Chargement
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
              Problème durant le transport
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <Label>Manifeste concerné</Label>
              <Input
                value={incidentFormData.manifest_id}
                onChange={(e) => setIncidentFormData({
                  ...incidentFormData,
                  manifest_id: e.target.value,
                })}
                placeholder="Ex: MNF-001"
                className="bg-slate-900/50 border-red-500/20 text-white mt-2"
              />
            </div>

            <div>
              <Label>Type d'incident</Label>
              <select
                value={incidentFormData.type}
                onChange={(e) => setIncidentFormData({
                  ...incidentFormData,
                  type: e.target.value,
                })}
                className="w-full bg-slate-900/50 border border-red-500/20 text-white rounded-md p-2 mt-2"
              >
                <option value="missing">Colis manquant</option>
                <option value="damaged">Colis endommagé</option>
                <option value="delayed">Retard</option>
                <option value="other">Autre</option>
              </select>
            </div>

            <div>
              <Label>Description détaillée</Label>
              <textarea
                value={incidentFormData.description}
                onChange={(e) => setIncidentFormData({
                  ...incidentFormData,
                  description: e.target.value,
                })}
                placeholder="Décrivez le problème..."
                className="w-full bg-slate-900/50 border border-red-500/20 text-white rounded-md p-2 mt-2 resize-none"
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
        <DialogContent className="bg-slate-800 border-purple-500/20 max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-white">Route de Navigation</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <RealTimeMap
              orderId={activeRoute?.id || 0}
              pickupAddress={`Agence de départ`}
              deliveryAddress={`Agence de destination`}
              status={activeRoute?.status || ""}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
