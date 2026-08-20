"use client"

import { useState, useEffect, useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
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
  Package,
  Truck,
  ArrowRightLeft,
  ScanLine,
  Search,
  CheckCircle2,
  Clock,
  MapPin,
  ClipboardList,
  LogOut,
  Building2,
  Upload,
  FileText,
  DollarSign,
  Users,
  AlertTriangle,
  Plus,
  Eye,
} from "lucide-react"
import { useWebSocket } from "@service/websocket"
import QrScanner from "@/components/qr-scanner"

interface Package {
  id: number
  tracking_code: string
  client_name: string
  pickup_address: string
  delivery_address: string
  status: string
  agency_a_id?: number
  agency_b_id?: number
  created_at: string
  delivery_fee: number
}

interface Invoice {
  id: number
  invoice_number: string
  client_id: number
  client_name: string
  amount: number
  status: string
  created_at: string
  due_date?: string
}

interface AccountClient {
  id: number
  name: string
  email: string
  phone: string
  credit_limit: number
  current_balance: number
  total_orders: number
  created_at: string
}

interface Incident {
  id: number
  order_id: number
  tracking_code?: string
  type: string
  description: string
  status: string
  created_at: string
}

export default function AgencyAgentDashboard() {
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [agency, setAgency] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [packages, setPackages] = useState<Package[]>([])
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [accountClients, setAccountClients] = useState<AccountClient[]>([])
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [searchId, setSearchId] = useState("")
  const [showNotification, setShowNotification] = useState("")
  const [showScanModal, setShowScanModal] = useState(false)
  const [scanMode, setScanMode] = useState<"entry" | "exit">("entry")
  const [showInvoiceModal, setShowInvoiceModal] = useState(false)
  const [showIncidentModal, setShowIncidentModal] = useState(false)
  const [showClientModal, setShowClientModal] = useState(false)

  const [invoiceFormData, setInvoiceFormData] = useState({
    client_id: "",
    amount: "",
    description: "",
    payment_method: "",
  })

  const [incidentFormData, setIncidentFormData] = useState({
    order_id: "",
    type: "refus",
    description: "",
  })

  const [clientFormData, setClientFormData] = useState({
    name: "",
    email: "",
    phone: "",
    credit_limit: "",
  })

  const { sendMessage } = useWebSocket("ws://localhost:3001")

  useEffect(() => {
    const loadData = async () => {
      try {
        const stored = localStorage.getItem("user")
        const parsed = stored ? JSON.parse(stored) : null

        if (!parsed || parsed.user_type !== "agency_agent") {
          window.location.href = "/auth/signin"
          return
        }

        setCurrentUser(parsed)

        // Fetch agency
        const agencyRes = await fetch(`/api/agencies/${parsed.agency_id}`)
        if (agencyRes.ok) {
          const data = await agencyRes.json()
          setAgency(data.agency)
        }

        // Fetch packages
        const packagesRes = await fetch(`/api/packages?agency_id=${parsed.agency_id}`)
        if (packagesRes.ok) {
          const data = await packagesRes.json()
          setPackages(data.packages || [])
        }

        // Fetch invoices
        const invoicesRes = await fetch(`/api/invoices?agency_id=${parsed.agency_id}`)
        if (invoicesRes.ok) {
          const data = await invoicesRes.json()
          setInvoices(data.invoices || [])
        }

        // Fetch account clients
        const clientsRes = await fetch(`/api/account-clients?agency_id=${parsed.agency_id}`)
        if (clientsRes.ok) {
          const data = await clientsRes.json()
          setAccountClients(data.clients || [])
        }

        // Fetch incidents
        const incidentsRes = await fetch(`/api/incidents?agency_id=${parsed.agency_id}`)
        if (incidentsRes.ok) {
          const data = await incidentsRes.json()
          setIncidents(data.incidents || [])
        }
      } catch (err) {
        console.error("Failed to load agency data", err)
      } finally {
        setIsLoading(false)
      }
    }
    loadData()
  }, [])

  // Filters
  const incomingPackages = useMemo(() =>
    packages.filter(p => p.status === "picked_up" || p.status === "agency_a_entry"),
    [packages]
  )

  const outgoingPackages = useMemo(() =>
    packages.filter(p => p.status === "agency_b_entry" && p.agency_b_id === agency?.id),
    [packages, agency]
  )

  const stockPackages = useMemo(() =>
    packages.filter(p =>
      (p.status === "agency_a_entry" && p.agency_a_id === agency?.id) ||
      (p.status === "agency_b_entry" && p.agency_b_id === agency?.id)
    ),
    [packages, agency]
  )

  const handleScanPackage = async (trackingCode: string) => {
    try {
      const newStatus = scanMode === "entry" ? "agency_a_entry" : "batch_created"

      const res = await fetch(`/api/packages/scan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tracking_code: trackingCode,
          status: newStatus,
          agency_id: agency?.id,
          scanned_by: currentUser?.id,
        }),
      })

      if (res.ok) {
        const data = await res.json()
        setPackages(prev => prev.map(p =>
          p.tracking_code === trackingCode ? { ...p, status: newStatus } : p
        ))
        setShowNotification(`Colis scanné: ${trackingCode}`)
        setShowScanModal(false)

        sendMessage({
          type: "package_scanned",
          data: { tracking_code: trackingCode, status: newStatus },
        })
      }
    } catch (err) {
      console.error(err)
      setShowNotification("Erreur lors du scan")
    }
  }

  const handleCreateInvoice = async () => {
    try {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...invoiceFormData,
          agency_id: agency?.id,
          created_by: currentUser?.id,
        }),
      })

      if (res.ok) {
        const data = await res.json()
        setInvoices([...invoices, data.invoice])
        setShowInvoiceModal(false)
        setInvoiceFormData({ client_id: "", amount: "", description: "", payment_method: "" })
        setShowNotification("Facture créée avec succès")
      }
    } catch (err) {
      console.error(err)
    }
  }

  const handleCreateIncident = async () => {
    try {
      const res = await fetch("/api/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...incidentFormData,
          agency_id: agency?.id,
          reported_by: currentUser?.id,
        }),
      })

      if (res.ok) {
        const data = await res.json()
        setIncidents([...incidents, data.incident])
        setShowIncidentModal(false)
        setIncidentFormData({ order_id: "", type: "refus", description: "" })
        setShowNotification("Incident signalé")
      }
    } catch (err) {
      console.error(err)
    }
  }

  const handleCreateAccountClient = async () => {
    try {
      const res = await fetch("/api/account-clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...clientFormData,
          agency_id: agency?.id,
          created_by: currentUser?.id,
        }),
      })

      if (res.ok) {
        const data = await res.json()
        setAccountClients([...accountClients, data.client])
        setShowClientModal(false)
        setClientFormData({ name: "", email: "", phone: "", credit_limit: "" })
        setShowNotification("Client en compte créé")
      }
    } catch (err) {
      console.error(err)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem("user")
    window.location.href = "/auth/signin"
  }

  if (isLoading) return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center">
      <div className="text-white text-xl">Chargement...</div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {showNotification && (
        <div className="fixed top-4 right-4 z-50 bg-green-500 text-white px-6 py-3 rounded-lg shadow-xl animate-in slide-in-from-top">
          {showNotification}
        </div>
      )}

      {/* Header */}
      <header className="bg-slate-900/80 backdrop-blur-sm border-b border-slate-700 sticky top-0 z-40">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-lg flex items-center justify-center">
              <Building2 className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Agent d'Agence</h1>
              <p className="text-sm text-emerald-300">{agency?.name || "Agence"}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Badge variant="outline" className="border-emerald-500 text-emerald-300">
              {currentUser?.name || currentUser?.email}
            </Badge>
            <Button variant="ghost" onClick={handleLogout} className="text-emerald-300">
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-8">
        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="bg-slate-800/50 border-emerald-500/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-emerald-300 flex items-center gap-2">
                <Package className="w-4 h-4" />
                Colis Entrants
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{incomingPackages.length}</div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-emerald-500/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-emerald-300 flex items-center gap-2">
                <ArrowRightLeft className="w-4 h-4" />
                En Stock
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{stockPackages.length}</div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-emerald-500/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-emerald-300 flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Factures
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{invoices.length}</div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-emerald-500/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-emerald-300 flex items-center gap-2">
                <Users className="w-4 h-4" />
                Clients Compte
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{accountClients.length}</div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="incoming" className="space-y-6">
          <TabsList className="bg-slate-800/50 border border-emerald-500/20">
            <TabsTrigger value="incoming" className="data-[state=active]:bg-emerald-600">
              <Package className="w-4 h-4 mr-2" />
              Colis Entrants
            </TabsTrigger>
            <TabsTrigger value="outgoing" className="data-[state=active]:bg-emerald-600">
              <Truck className="w-4 h-4 mr-2" />
              Colis Sortants
            </TabsTrigger>
            <TabsTrigger value="invoices" className="data-[state=active]:bg-emerald-600">
              <FileText className="w-4 h-4 mr-2" />
              Factures
            </TabsTrigger>
            <TabsTrigger value="clients" className="data-[state=active]:bg-emerald-600">
              <Users className="w-4 h-4 mr-2" />
              Clients en Compte
            </TabsTrigger>
            <TabsTrigger value="incidents" className="data-[state=active]:bg-emerald-600">
              <AlertTriangle className="w-4 h-4 mr-2" />
              Incidents
            </TabsTrigger>
          </TabsList>

          {/* Incoming Packages Tab */}
          <TabsContent value="incoming">
            <Card className="bg-slate-800/50 border-emerald-500/20">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-white">Colis Entrants</CardTitle>
                    <CardDescription className="text-emerald-300">
                      Scanner les colis à l'entrée de l'agence
                    </CardDescription>
                  </div>
                  <Button
                    onClick={() => {
                      setScanMode("entry")
                      setShowScanModal(true)
                    }}
                    className="bg-emerald-600 hover:bg-emerald-700"
                  >
                    <ScanLine className="w-4 h-4 mr-2" />
                    Scanner Entrée
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow className="border-emerald-500/20">
                      <TableHead className="text-emerald-300">Code Tracking</TableHead>
                      <TableHead className="text-emerald-300">Client</TableHead>
                      <TableHead className="text-emerald-300">Destination</TableHead>
                      <TableHead className="text-emerald-300">Statut</TableHead>
                      <TableHead className="text-emerald-300">Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {incomingPackages.map((pkg) => (
                      <TableRow key={pkg.id} className="border-emerald-500/20">
                        <TableCell className="text-white font-mono">{pkg.tracking_code}</TableCell>
                        <TableCell className="text-slate-400 dark:text-slate-500">{pkg.client_name}</TableCell>
                        <TableCell className="text-slate-400 dark:text-slate-500 text-sm">{pkg.delivery_address}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="border-emerald-500/30 text-emerald-300">
                            {pkg.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-slate-400 dark:text-slate-500 text-sm">
                          {new Date(pkg.created_at).toLocaleDateString('fr-FR')}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Outgoing Packages Tab */}
          <TabsContent value="outgoing">
            <Card className="bg-slate-800/50 border-emerald-500/20">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-white">Colis Sortants</CardTitle>
                    <CardDescription className="text-emerald-300">
                      Préparer les colis pour le transport inter-agence
                    </CardDescription>
                  </div>
                  <Button
                    onClick={() => {
                      setScanMode("exit")
                      setShowScanModal(true)
                    }}
                    className="bg-emerald-600 hover:bg-emerald-700"
                  >
                    <ScanLine className="w-4 h-4 mr-2" />
                    Scanner Sortie
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {stockPackages.map((pkg) => (
                    <div key={pkg.id} className="p-4 bg-slate-900/50 rounded-lg border border-emerald-500/10">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-white font-mono font-medium">{pkg.tracking_code}</span>
                            <Badge variant="outline" className="border-emerald-500/30 text-emerald-300 text-xs">
                              {pkg.delivery_fee} DH
                            </Badge>
                          </div>
                          <div className="text-sm text-slate-400 dark:text-slate-500">
                            {pkg.client_name} → {pkg.delivery_address}
                          </div>
                        </div>
                        <Button size="sm" variant="outline" className="border-emerald-500/30 text-emerald-300">
                          <Eye className="w-4 h-4 mr-1" />
                          Détails
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Invoices Tab */}
          <TabsContent value="invoices">
            <Card className="bg-slate-800/50 border-emerald-500/20">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-white">Gestion des Factures</CardTitle>
                    <CardDescription className="text-emerald-300">
                      Créer et gérer les factures clients
                    </CardDescription>
                  </div>
                  <Button onClick={() => setShowInvoiceModal(true)} className="bg-emerald-600 hover:bg-emerald-700">
                    <Plus className="w-4 h-4 mr-2" />
                    Nouvelle Facture
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow className="border-emerald-500/20">
                      <TableHead className="text-emerald-300">N° Facture</TableHead>
                      <TableHead className="text-emerald-300">Client</TableHead>
                      <TableHead className="text-emerald-300">Montant</TableHead>
                      <TableHead className="text-emerald-300">Statut</TableHead>
                      <TableHead className="text-emerald-300">Date</TableHead>
                      <TableHead className="text-emerald-300">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoices.map((invoice) => (
                      <TableRow key={invoice.id} className="border-emerald-500/20">
                        <TableCell className="text-white font-mono">{invoice.invoice_number}</TableCell>
                        <TableCell className="text-slate-400 dark:text-slate-500">{invoice.client_name}</TableCell>
                        <TableCell className="text-white font-medium">{invoice.amount} DH</TableCell>
                        <TableCell>
                          <Badge
                            variant={invoice.status === "paid" ? "default" : "secondary"}
                            className={invoice.status === "paid" ? "bg-green-600" : ""}
                          >
                            {invoice.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-slate-400 dark:text-slate-500 text-sm">
                          {new Date(invoice.created_at).toLocaleDateString('fr-FR')}
                        </TableCell>
                        <TableCell>
                          <Button size="sm" variant="ghost" className="text-emerald-400">
                            <Eye className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Account Clients Tab */}
          <TabsContent value="clients">
            <Card className="bg-slate-800/50 border-emerald-500/20">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-white">Clients en Compte</CardTitle>
                    <CardDescription className="text-emerald-300">
                      Gestion de la facturation mensuelle
                    </CardDescription>
                  </div>
                  <Button onClick={() => setShowClientModal(true)} className="bg-emerald-600 hover:bg-emerald-700">
                    <Plus className="w-4 h-4 mr-2" />
                    Nouveau Client
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow className="border-emerald-500/20">
                      <TableHead className="text-emerald-300">Nom</TableHead>
                      <TableHead className="text-emerald-300">Contact</TableHead>
                      <TableHead className="text-emerald-300">Limite Crédit</TableHead>
                      <TableHead className="text-emerald-300">Balance</TableHead>
                      <TableHead className="text-emerald-300">Commandes</TableHead>
                      <TableHead className="text-emerald-300">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {accountClients.map((client) => (
                      <TableRow key={client.id} className="border-emerald-500/20">
                        <TableCell className="text-white font-medium">{client.name}</TableCell>
                        <TableCell className="text-slate-400 dark:text-slate-500 text-sm">
                          <div>{client.email}</div>
                          <div>{client.phone}</div>
                        </TableCell>
                        <TableCell className="text-white">{client.credit_limit.toLocaleString()} DH</TableCell>
                        <TableCell className="text-white">{client.current_balance.toLocaleString()} DH</TableCell>
                        <TableCell className="text-slate-400 dark:text-slate-500">{client.total_orders}</TableCell>
                        <TableCell>
                          <Button size="sm" variant="ghost" className="text-emerald-400">
                            <Eye className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Incidents Tab */}
          <TabsContent value="incidents">
            <Card className="bg-slate-800/50 border-emerald-500/20">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-white">Incidents Signalés</CardTitle>
                    <CardDescription className="text-emerald-300">
                      Gérer les problèmes et incidents
                    </CardDescription>
                  </div>
                  <Button onClick={() => setShowIncidentModal(true)} className="bg-orange-600 hover:bg-orange-700">
                    <Plus className="w-4 h-4 mr-2" />
                    Signaler Incident
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {incidents.map((incident) => (
                    <div key={incident.id} className="p-4 bg-slate-900/50 rounded-lg border border-orange-500/20">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant="outline" className="border-orange-500/30 text-orange-300">
                              {incident.type}
                            </Badge>
                            <span className="text-slate-400 dark:text-slate-500 text-sm">
                              Commande #{incident.order_id}
                            </span>
                          </div>
                          <p className="text-white mb-1">{incident.description}</p>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {new Date(incident.created_at).toLocaleString('fr-FR')}
                          </div>
                        </div>
                        <Badge variant={incident.status === "resolved" ? "default" : "secondary"}>
                          {incident.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Scan Modal */}
      <Dialog open={showScanModal} onOpenChange={setShowScanModal}>
        <DialogContent className="bg-slate-800 border-emerald-500/20 text-white">
          <DialogHeader>
            <DialogTitle>Scanner un Colis</DialogTitle>
            <DialogDescription className="text-emerald-300">
              {scanMode === "entry" ? "Scan à l'entrée de l'agence" : "Scan à la sortie pour transport"}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <QrScanner 
              onScan={handleScanPackage}
              onClose={() => setShowScanModal(false)}
            />
            <div className="mt-4">
              <Label>Ou saisir le code manuellement</Label>
              <Input
                placeholder="Ex: TRK-12345"
                onKeyPress={(e) => {
                  if (e.key === "Enter") {
                    handleScanPackage((e.target as HTMLInputElement).value)
                  }
                }}
                className="bg-slate-900 border-emerald-500/20 text-white mt-2"
              />
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Invoice Modal */}
      <Dialog open={showInvoiceModal} onOpenChange={setShowInvoiceModal}>
        <DialogContent className="bg-slate-800 border-emerald-500/20 text-white">
          <DialogHeader>
            <DialogTitle>Créer une Facture</DialogTitle>
            <DialogDescription className="text-emerald-300">
              Nouvelle facture client
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Client</Label>
              <Input
                value={invoiceFormData.client_id}
                onChange={(e) => setInvoiceFormData({ ...invoiceFormData, client_id: e.target.value })}
                className="bg-slate-900 border-emerald-500/20 text-white"
              />
            </div>
            <div>
              <Label>Montant (DH)</Label>
              <Input
                type="number"
                value={invoiceFormData.amount}
                onChange={(e) => setInvoiceFormData({ ...invoiceFormData, amount: e.target.value })}
                className="bg-slate-900 border-emerald-500/20 text-white"
              />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea
                value={invoiceFormData.description}
                onChange={(e) => setInvoiceFormData({ ...invoiceFormData, description: e.target.value })}
                className="bg-slate-900 border-emerald-500/20 text-white"
              />
            </div>
            <div>
              <Label>Méthode de paiement</Label>
              <Input
                value={invoiceFormData.payment_method}
                onChange={(e) => setInvoiceFormData({ ...invoiceFormData, payment_method: e.target.value })}
                placeholder="Ex: Espèces, Virement, etc."
                className="bg-slate-900 border-emerald-500/20 text-white"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowInvoiceModal(false)} className="border-emerald-500/20">
              Annuler
            </Button>
            <Button onClick={handleCreateInvoice} className="bg-emerald-600 hover:bg-emerald-700">
              Créer Facture
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Incident Modal */}
      <Dialog open={showIncidentModal} onOpenChange={setShowIncidentModal}>
        <DialogContent className="bg-slate-800 border-orange-500/20 text-white">
          <DialogHeader>
            <DialogTitle>Signaler un Incident</DialogTitle>
            <DialogDescription className="text-orange-300">
              Documenter un problème
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>ID Commande</Label>
              <Input
                value={incidentFormData.order_id}
                onChange={(e) => setIncidentFormData({ ...incidentFormData, order_id: e.target.value })}
                className="bg-slate-900 border-orange-500/20 text-white"
              />
            </div>
            <div>
              <Label>Type d'incident</Label>
              <select
                value={incidentFormData.type}
                onChange={(e) => setIncidentFormData({ ...incidentFormData, type: e.target.value })}
                className="w-full bg-slate-900 border border-orange-500/20 text-white rounded-md p-2"
              >
                <option value="refus">Refus client</option>
                <option value="absence">Client absent</option>
                <option value="endommagé">Colis endommagé</option>
                <option value="autre">Autre</option>
              </select>
            </div>
            <div>
              <Label>Description</Label>
              <Textarea
                value={incidentFormData.description}
                onChange={(e) => setIncidentFormData({ ...incidentFormData, description: e.target.value })}
                className="bg-slate-900 border-orange-500/20 text-white"
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowIncidentModal(false)} className="border-orange-500/20">
              Annuler
            </Button>
            <Button onClick={handleCreateIncident} className="bg-orange-600 hover:bg-orange-700">
              Signaler
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Client Modal */}
      <Dialog open={showClientModal} onOpenChange={setShowClientModal}>
        <DialogContent className="bg-slate-800 border-emerald-500/20 text-white">
          <DialogHeader>
            <DialogTitle>Nouveau Client en Compte</DialogTitle>
            <DialogDescription className="text-emerald-300">
              Créer un compte client professionnel
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Nom de l'entreprise</Label>
              <Input
                value={clientFormData.name}
                onChange={(e) => setClientFormData({ ...clientFormData, name: e.target.value })}
                className="bg-slate-900 border-emerald-500/20 text-white"
              />
            </div>
            <div>
              <Label>Email</Label>
              <Input
                type="email"
                value={clientFormData.email}
                onChange={(e) => setClientFormData({ ...clientFormData, email: e.target.value })}
                className="bg-slate-900 border-emerald-500/20 text-white"
              />
            </div>
            <div>
              <Label>Téléphone</Label>
              <Input
                value={clientFormData.phone}
                onChange={(e) => setClientFormData({ ...clientFormData, phone: e.target.value })}
                className="bg-slate-900 border-emerald-500/20 text-white"
              />
            </div>
            <div>
              <Label>Limite de crédit (DH)</Label>
              <Input
                type="number"
                value={clientFormData.credit_limit}
                onChange={(e) => setClientFormData({ ...clientFormData, credit_limit: e.target.value })}
                className="bg-slate-900 border-emerald-500/20 text-white"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowClientModal(false)} className="border-emerald-500/20">
              Annuler
            </Button>
            <Button onClick={handleCreateAccountClient} className="bg-emerald-600 hover:bg-emerald-700">
              Créer Client
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
