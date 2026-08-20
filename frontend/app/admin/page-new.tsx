"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
  UserCog,
  Building2,
  Package,
  DollarSign,
  BarChart3,
  AlertTriangle,
  Users,
  Truck,
  FileText,
  LogOut,
  Plus,
  Search,
  Edit,
  Trash2,
  Lock,
  Unlock,
  Download,
  CheckCircle,
  XCircle,
  MapPin,
  Weight,
} from "lucide-react"
import { PackageSelection } from "@/components/package-selection"

interface DashboardStats {
  totalOrders: number
  activeDrivers: number
  totalClients: number
  todayRevenue: number
  pendingOrders: number
  completedOrders: number
  totalAgencies: number
  pendingPayments: number
}

interface Agency {
  id: number
  name: string
  city: string
  address: string
  phone: string
  email: string
  isActive: boolean
  created_at: string
}

interface User {
  id: number
  name: string
  email: string
  phone: string
  user_type: string
  agency_id?: number
  agency_name?: string
  isActive: boolean
  created_at: string
}

interface Payment {
  id: number
  order_id: number
  amount: number
  status: string
  payment_method: string
  proof_url?: string
  client_name?: string
  created_at: string
}

interface Incident {
  id: number
  order_id: number
  type: string
  description: string
  status: string
  reported_by: string
  created_at: string
}

export default function AdminDashboard() {
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [stats, setStats] = useState<DashboardStats>({
    totalOrders: 0,
    activeDrivers: 0,
    totalClients: 0,
    todayRevenue: 0,
    pendingOrders: 0,
    completedOrders: 0,
    totalAgencies: 0,
    pendingPayments: 0,
  })

  const [agencies, setAgencies] = useState<Agency[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [showUserModal, setShowUserModal] = useState(false)
  const [showAgencyModal, setShowAgencyModal] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [selectedPackage, setSelectedPackage] = useState<any>(null)

  const [userFormData, setUserFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    user_type: "agency_agent",
    agency_id: "",
  })

  const [agencyFormData, setAgencyFormData] = useState({
    name: "",
    city: "",
    address: "",
    phone: "",
    email: "",
  })

  useEffect(() => {
    const loadData = async () => {
      try {
        const stored = localStorage.getItem("user")
        const parsed = stored ? JSON.parse(stored) : null

        if (!parsed || parsed.user_type !== "admin") {
          window.location.href = "/auth/signin"
          return
        }

        setCurrentUser(parsed)

        // Load stats
        const statsRes = await fetch("/api/admin/dashboard")
        if (statsRes.ok) {
          const data = await statsRes.json()
          setStats(data.stats || {})
        } else {
          // Mock data
          setStats({
            totalOrders: 845,
            activeDrivers: 32,
            totalClients: 156,
            todayRevenue: 45600,
            pendingOrders: 23,
            completedOrders: 789,
            totalAgencies: 8,
            pendingPayments: 12,
          })
        }

        // Load agencies
        const agenciesRes = await fetch("/api/agencies")
        if (agenciesRes.ok) {
          const data = await agenciesRes.json()
          setAgencies(data.agencies || [])
        }

        // Load users
        const usersRes = await fetch("/api/admin/users")
        if (usersRes.ok) {
          const data = await usersRes.json()
          setUsers(data.users || [])
        }

        // Load pending payments
        const paymentsRes = await fetch("/api/payments?status=pending")
        if (paymentsRes.ok) {
          const data = await paymentsRes.json()
          setPayments(data.payments || [])
        }

        // Load incidents
        const incidentsRes = await fetch("/api/incidents?status=open")
        if (incidentsRes.ok) {
          const data = await incidentsRes.json()
          setIncidents(data.incidents || [])
        }
      } catch (error) {
        console.error("Error loading admin data:", error)
      }
    }

    loadData()
  }, [])

  const handleCreateAgency = async () => {
    try {
      const res = await fetch("/api/agencies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...agencyFormData,
          created_by: currentUser?.id,
        }),
      })

      if (res.ok) {
        const data = await res.json()
        setAgencies([...agencies, data.agency])
        setShowAgencyModal(false)
        setAgencyFormData({ name: "", city: "", address: "", phone: "", email: "" })
      }
    } catch (error) {
      console.error("Error creating agency:", error)
    }
  }

  const handleToggleAgencyStatus = async (agency: Agency) => {
    try {
      const res = await fetch(`/api/agencies/${agency.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !agency.isActive }),
      })

      if (res.ok) {
        setAgencies(agencies.map(a => a.id === agency.id ? { ...a, isActive: !a.isActive } : a))
      }
    } catch (error) {
      console.error("Error toggling agency status:", error)
    }
  }

  const handleCreateUser = async () => {
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...userFormData,
          created_by: currentUser?.id,
        }),
      })

      if (res.ok) {
        const data = await res.json()
        setUsers([...users, data.user])
        setShowUserModal(false)
        setUserFormData({ name: "", email: "", phone: "", password: "", user_type: "agency_agent", agency_id: "" })
      }
    } catch (error) {
      console.error("Error creating user:", error)
    }
  }

  const handleValidatePayment = async (paymentId: number, approve: boolean) => {
    try {
      const res = await fetch(`/api/payments/${paymentId}/validate`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: approve ? "approved" : "rejected",
          validated_by: currentUser?.id,
        }),
      })

      if (res.ok) {
        setPayments(payments.filter(p => p.id !== paymentId))
      }
    } catch (error) {
      console.error("Error validating payment:", error)
    }
  }

  const handleResolveIncident = async (incidentId: number) => {
    try {
      const res = await fetch(`/api/incidents/${incidentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "resolved",
          resolved_by: currentUser?.id,
        }),
      })

      if (res.ok) {
        setIncidents(incidents.map(i => i.id === incidentId ? { ...i, status: "resolved" } : i))
      }
    } catch (error) {
      console.error("Error resolving incident:", error)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem("user")
    window.location.href = "/auth/signin"
  }

  const filteredAgencies = agencies.filter(a =>
    a.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.city.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const filteredUsers = users.filter(u =>
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      {/* Header */}
      <header className="bg-slate-900/50 backdrop-blur-sm border-b border-blue-500/20 sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center">
              <UserCog className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Administrateur</h1>
              <p className="text-sm text-blue-300">Gestion Régionale - Tizla Delivery</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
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
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-slate-800/50 border-blue-500/20 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-blue-300 flex items-center gap-2">
                <Building2 className="w-4 h-4" />
                Agences
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{stats.totalAgencies}</div>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Points logistiques actifs</p>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-blue-500/20 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-blue-300 flex items-center gap-2">
                <Package className="w-4 h-4" />
                Commandes
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{stats.totalOrders}</div>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">{stats.pendingOrders} en attente</p>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-blue-500/20 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-blue-300 flex items-center gap-2">
                <Truck className="w-4 h-4" />
                Livreurs Actifs
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{stats.activeDrivers}</div>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Sur le terrain</p>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-blue-500/20 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-blue-300 flex items-center gap-2">
                <DollarSign className="w-4 h-4" />
                Revenu
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{stats.todayRevenue.toLocaleString()} DH</div>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">{stats.pendingPayments} paiements en attente</p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="agencies" className="space-y-6">
          <TabsList className="bg-slate-800/50 border border-blue-500/20">
            <TabsTrigger value="agencies" className="data-[state=active]:bg-blue-600">
              <Building2 className="w-4 h-4 mr-2" />
              Agences
            </TabsTrigger>
            <TabsTrigger value="packages" className="data-[state=active]:bg-blue-600">
              <Package className="w-4 h-4 mr-2" />
              Colis
            </TabsTrigger>
            <TabsTrigger value="users" className="data-[state=active]:bg-blue-600">
              <Users className="w-4 h-4 mr-2" />
              Utilisateurs
            </TabsTrigger>
            <TabsTrigger value="payments" className="data-[state=active]:bg-blue-600">
              <DollarSign className="w-4 h-4 mr-2" />
              Paiements
            </TabsTrigger>
            <TabsTrigger value="incidents" className="data-[state=active]:bg-blue-600">
              <AlertTriangle className="w-4 h-4 mr-2" />
              Incidents
            </TabsTrigger>
            <TabsTrigger value="reports" className="data-[state=active]:bg-blue-600">
              <BarChart3 className="w-4 h-4 mr-2" />
              Rapports
            </TabsTrigger>
          </TabsList>

          {/* Agencies Tab */}
          <TabsContent value="agencies">
            <Card className="bg-slate-800/50 border-blue-500/20">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-white">Gestion des Agences</CardTitle>
                    <CardDescription className="text-blue-300">
                      Créer, activer/désactiver les agences de votre périmètre
                    </CardDescription>
                  </div>
                  <Button onClick={() => setShowAgencyModal(true)} className="bg-blue-600 hover:bg-blue-700">
                    <Plus className="w-4 h-4 mr-2" />
                    Nouvelle Agence
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="mb-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400 dark:text-slate-500" />
                    <Input
                      placeholder="Rechercher une agence..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 bg-slate-900/50 border-blue-500/20 text-white"
                    />
                  </div>
                </div>

                <Table>
                  <TableHeader>
                    <TableRow className="border-blue-500/20">
                      <TableHead className="text-blue-300">Nom</TableHead>
                      <TableHead className="text-blue-300">Ville</TableHead>
                      <TableHead className="text-blue-300">Contact</TableHead>
                      <TableHead className="text-blue-300">Statut</TableHead>
                      <TableHead className="text-blue-300">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredAgencies.map((agency) => (
                      <TableRow key={agency.id} className="border-blue-500/20">
                        <TableCell className="text-white font-medium">{agency.name}</TableCell>
                        <TableCell className="text-slate-400 dark:text-slate-500">{agency.city}</TableCell>
                        <TableCell className="text-slate-400 dark:text-slate-500 text-sm">
                          <div>{agency.phone}</div>
                          <div>{agency.email}</div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={agency.isActive ? "default" : "secondary"}>
                            {agency.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleToggleAgencyStatus(agency)}
                              className="text-blue-400"
                            >
                              {agency.isActive ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                            </Button>
                            <Button size="sm" variant="ghost" className="text-blue-400">
                              <Edit className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Packages Tab */}
          <TabsContent value="packages">
            <div className="space-y-6">
              {!selectedPackage ? (
                <PackageSelection
                  onSelect={(shipment) => setSelectedPackage(shipment)}
                  statusFilter="all"
                />
              ) : (
                <Card className="bg-slate-800/50 border-blue-500/20">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Button
                          variant="ghost"
                          onClick={() => setSelectedPackage(null)}
                          className="text-blue-300"
                        >
                          ← Retour
                        </Button>
                        <div>
                          <CardTitle className="text-white">Détails du Colis #{selectedPackage.id}</CardTitle>
                          <CardDescription className="text-blue-300">
                            Gestion et suivi du colis sélectionné
                          </CardDescription>
                        </div>
                      </div>
                      <Badge className={`${
                        selectedPackage.status === "delivered" ? "bg-emerald-100 text-emerald-800" :
                        selectedPackage.status === "in_transit" ? "bg-orange-100 text-orange-800" :
                        selectedPackage.status === "picked_up" ? "bg-purple-100 text-purple-800" :
                        selectedPackage.status === "assigned" ? "bg-blue-100 text-blue-800" :
                        selectedPackage.status === "pending" ? "bg-amber-100 text-amber-800" :
                        "bg-rose-100 text-rose-800"
                      }`}>
                        {selectedPackage.status === "delivered" ? "Livré" :
                         selectedPackage.status === "in_transit" ? "En transit" :
                         selectedPackage.status === "picked_up" ? "Récupéré" :
                         selectedPackage.status === "assigned" ? "Assigné" :
                         selectedPackage.status === "pending" ? "En attente" :
                         "Annulé"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* Package Info Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <h3 className="font-semibold text-white">Informations Générales</h3>
                        <div className="p-4 bg-slate-900/50 rounded-lg space-y-3">
                          <div>
                            <Label className="text-slate-400 dark:text-slate-500">Client</Label>
                            <p className="text-white">{selectedPackage.client_name || "N/A"}</p>
                          </div>
                          <div>
                            <Label className="text-slate-400 dark:text-slate-500">Description</Label>
                            <p className="text-white">{selectedPackage.package_description}</p>
                          </div>
                          <div className="flex gap-4">
                            <div>
                              <Label className="text-slate-400 dark:text-slate-500">Poids</Label>
                              <p className="text-white flex items-center gap-1">
                                <Weight className="w-4 h-4" />
                                {selectedPackage.package_weight} kg
                              </p>
                            </div>
                            <div>
                              <Label className="text-slate-400 dark:text-slate-500">Frais</Label>
                              <p className="text-white">{selectedPackage.delivery_fee} DH</p>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <h3 className="font-semibold text-white">Localisation</h3>
                        <div className="p-4 bg-slate-900/50 rounded-lg space-y-3">
                          <div>
                            <Label className="text-slate-400 dark:text-slate-500 flex items-center gap-1">
                              <MapPin className="w-4 h-4" />
                              Lieu de retrait
                            </Label>
                            <p className="text-white text-sm">{selectedPackage.pickup_address}</p>
                          </div>
                          <div>
                            <Label className="text-slate-400 dark:text-slate-500 flex items-center gap-1">
                              <MapPin className="w-4 h-4" />
                              Lieu de livraison
                            </Label>
                            <p className="text-white text-sm">{selectedPackage.delivery_address}</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="border-t border-blue-500/20 pt-6">
                      <h3 className="font-semibold text-white mb-3">Actions Disponibles</h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <Button
                          variant="outline"
                          className="border-blue-500/20 text-white hover:bg-blue-600/20"
                        >
                          <Edit className="w-4 h-4 mr-2" />
                          Modifier
                        </Button>
                        <Button
                          variant="outline"
                          className="border-blue-500/20 text-white hover:bg-blue-600/20"
                        >
                          <FileText className="w-4 h-4 mr-2" />
                          Imprimer l'étiquette
                        </Button>
                        <Button
                          variant="outline"
                          className="border-blue-500/20 text-white hover:bg-blue-600/20"
                        >
                          <AlertTriangle className="w-4 h-4 mr-2" />
                          Signaler un problème
                        </Button>
                      </div>
                    </div>

                    {/* Dates */}
                    <div className="border-t border-blue-500/20 pt-6 text-sm text-slate-400 dark:text-slate-500">
                      <p>Créé le: {new Date(selectedPackage.created_at).toLocaleString('fr-FR')}</p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>
          <TabsContent value="users">
            <Card className="bg-slate-800/50 border-blue-500/20">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-white">Gestion des Utilisateurs</CardTitle>
                    <CardDescription className="text-blue-300">
                      Agents, livreurs et chauffeurs
                    </CardDescription>
                  </div>
                  <Button onClick={() => setShowUserModal(true)} className="bg-blue-600 hover:bg-blue-700">
                    <Plus className="w-4 h-4 mr-2" />
                    Nouvel Utilisateur
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="mb-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400 dark:text-slate-500" />
                    <Input
                      placeholder="Rechercher un utilisateur..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 bg-slate-900/50 border-blue-500/20 text-white"
                    />
                  </div>
                </div>

                <Table>
                  <TableHeader>
                    <TableRow className="border-blue-500/20">
                      <TableHead className="text-blue-300">Nom</TableHead>
                      <TableHead className="text-blue-300">Email</TableHead>
                      <TableHead className="text-blue-300">Téléphone</TableHead>
                      <TableHead className="text-blue-300">Type</TableHead>
                      <TableHead className="text-blue-300">Agence</TableHead>
                      <TableHead className="text-blue-300">Statut</TableHead>
                      <TableHead className="text-blue-300">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers.map((user) => (
                      <TableRow key={user.id} className="border-blue-500/20">
                        <TableCell className="text-white">{user.name}</TableCell>
                        <TableCell className="text-slate-400 dark:text-slate-500 text-sm">{user.email}</TableCell>
                        <TableCell className="text-slate-400 dark:text-slate-500">{user.phone}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="border-blue-500/30 text-blue-300">
                            {user.user_type}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-slate-400 dark:text-slate-500">{user.agency_name || "-"}</TableCell>
                        <TableCell>
                          <Badge variant={user.isActive ? "default" : "secondary"}>
                            {user.isActive ? "Actif" : "Inactif"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button size="sm" variant="ghost" className="text-blue-400">
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button size="sm" variant="ghost" className="text-red-400">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Payments Tab */}
          <TabsContent value="payments">
            <Card className="bg-slate-800/50 border-blue-500/20">
              <CardHeader>
                <CardTitle className="text-white">Validation des Paiements</CardTitle>
                <CardDescription className="text-blue-300">
                  Paiements en attente de validation
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {payments.length > 0 ? (
                    payments.map((payment) => (
                      <div key={payment.id} className="p-4 bg-slate-900/50 rounded-lg border border-blue-500/10">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge variant="outline" className="border-blue-500/30 text-blue-300">
                                Commande #{payment.order_id}
                              </Badge>
                              <span className="text-white font-medium">{payment.amount} DH</span>
                            </div>
                            <div className="text-sm text-slate-400 dark:text-slate-500">
                              Client: {payment.client_name} | Méthode: {payment.payment_method}
                            </div>
                            {payment.proof_url && (
                              <Button variant="link" className="text-blue-400 p-0 h-auto mt-1">
                                Voir le justificatif
                              </Button>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              onClick={() => handleValidatePayment(payment.id, true)}
                              className="bg-green-600 hover:bg-green-700"
                            >
                              <CheckCircle className="w-4 h-4 mr-1" />
                              Approuver
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handleValidatePayment(payment.id, false)}
                              variant="destructive"
                            >
                              <XCircle className="w-4 h-4 mr-1" />
                              Rejeter
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-12 text-slate-400 dark:text-slate-500">
                      <DollarSign className="w-16 h-16 mx-auto mb-4 opacity-50" />
                      <p>Aucun paiement en attente de validation</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Incidents Tab */}
          <TabsContent value="incidents">
            <Card className="bg-slate-800/50 border-blue-500/20">
              <CardHeader>
                <CardTitle className="text-white">Gestion des Incidents</CardTitle>
                <CardDescription className="text-blue-300">
                  Incidents ouverts nécessitant une résolution
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {incidents.length > 0 ? (
                    incidents.map((incident) => (
                      <div key={incident.id} className="p-4 bg-slate-900/50 rounded-lg border border-orange-500/20">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge variant="outline" className="border-orange-500/30 text-orange-300">
                                {incident.type}
                              </Badge>
                              <span className="text-slate-400 dark:text-slate-500 text-sm">Commande #{incident.order_id}</span>
                            </div>
                            <p className="text-white mb-2">{incident.description}</p>
                            <div className="text-sm text-slate-400 dark:text-slate-500">
                              Signalé par: {incident.reported_by} | {new Date(incident.created_at).toLocaleString('fr-FR')}
                            </div>
                          </div>
                          <Button
                            size="sm"
                            onClick={() => handleResolveIncident(incident.id)}
                            className="bg-blue-600 hover:bg-blue-700"
                          >
                            Résoudre
                          </Button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-12 text-slate-400 dark:text-slate-500">
                      <AlertTriangle className="w-16 h-16 mx-auto mb-4 opacity-50" />
                      <p>Aucun incident ouvert</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Reports Tab */}
          <TabsContent value="reports">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="bg-slate-800/50 border-blue-500/20">
                <CardHeader>
                  <CardTitle className="text-white">Rapports Disponibles</CardTitle>
                  <CardDescription className="text-blue-300">
                    Exporter les données de votre périmètre
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button variant="outline" className="w-full justify-start border-blue-500/20 text-white">
                    <Download className="w-4 h-4 mr-2" />
                    Rapport des livraisons (mensuel)
                  </Button>
                  <Button variant="outline" className="w-full justify-start border-blue-500/20 text-white">
                    <Download className="w-4 h-4 mr-2" />
                    Performance des livreurs
                  </Button>
                  <Button variant="outline" className="w-full justify-start border-blue-500/20 text-white">
                    <Download className="w-4 h-4 mr-2" />
                    Analyse des revenus
                  </Button>
                  <Button variant="outline" className="w-full justify-start border-blue-500/20 text-white">
                    <Download className="w-4 h-4 mr-2" />
                    Statistiques par agence
                  </Button>
                </CardContent>
              </Card>

              <Card className="bg-slate-800/50 border-blue-500/20">
                <CardHeader>
                  <CardTitle className="text-white">Résumé de Performance</CardTitle>
                  <CardDescription className="text-blue-300">
                    Cette semaine
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg">
                    <span className="text-slate-400 dark:text-slate-500">Livraisons réussies</span>
                    <span className="text-white font-bold">93.5%</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg">
                    <span className="text-slate-400 dark:text-slate-500">Temps moyen de livraison</span>
                    <span className="text-white font-bold">45 min</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg">
                    <span className="text-slate-400 dark:text-slate-500">Taux de satisfaction</span>
                    <span className="text-white font-bold">4.7/5</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg">
                    <span className="text-slate-400 dark:text-slate-500">Incidents résolus</span>
                    <span className="text-white font-bold">12/15</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      {/* Create Agency Modal */}
      <Dialog open={showAgencyModal} onOpenChange={setShowAgencyModal}>
        <DialogContent className="bg-slate-800 border-blue-500/20 text-white">
          <DialogHeader>
            <DialogTitle>Créer une Nouvelle Agence</DialogTitle>
            <DialogDescription className="text-blue-300">
              Ajouter un point logistique
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Nom de l'agence</Label>
              <Input
                value={agencyFormData.name}
                onChange={(e) => setAgencyFormData({ ...agencyFormData, name: e.target.value })}
                placeholder="Ex: Agence Casablanca Centre"
                className="bg-slate-900 border-blue-500/20 text-white"
              />
            </div>
            <div>
              <Label>Ville</Label>
              <Input
                value={agencyFormData.city}
                onChange={(e) => setAgencyFormData({ ...agencyFormData, city: e.target.value })}
                placeholder="Ex: Casablanca"
                className="bg-slate-900 border-blue-500/20 text-white"
              />
            </div>
            <div>
              <Label>Adresse complète</Label>
              <Input
                value={agencyFormData.address}
                onChange={(e) => setAgencyFormData({ ...agencyFormData, address: e.target.value })}
                className="bg-slate-900 border-blue-500/20 text-white"
              />
            </div>
            <div>
              <Label>Téléphone</Label>
              <Input
                value={agencyFormData.phone}
                onChange={(e) => setAgencyFormData({ ...agencyFormData, phone: e.target.value })}
                className="bg-slate-900 border-blue-500/20 text-white"
              />
            </div>
            <div>
              <Label>Email</Label>
              <Input
                type="email"
                value={agencyFormData.email}
                onChange={(e) => setAgencyFormData({ ...agencyFormData, email: e.target.value })}
                className="bg-slate-900 border-blue-500/20 text-white"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAgencyModal(false)} className="border-blue-500/20">
              Annuler
            </Button>
            <Button onClick={handleCreateAgency} className="bg-blue-600 hover:bg-blue-700">
              Créer Agence
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create User Modal */}
      <Dialog open={showUserModal} onOpenChange={setShowUserModal}>
        <DialogContent className="bg-slate-800 border-blue-500/20 text-white">
          <DialogHeader>
            <DialogTitle>Créer un Nouvel Utilisateur</DialogTitle>
            <DialogDescription className="text-blue-300">
              Agent, livreur ou chauffeur
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Nom complet</Label>
              <Input
                value={userFormData.name}
                onChange={(e) => setUserFormData({ ...userFormData, name: e.target.value })}
                className="bg-slate-900 border-blue-500/20 text-white"
              />
            </div>
            <div>
              <Label>Email</Label>
              <Input
                type="email"
                value={userFormData.email}
                onChange={(e) => setUserFormData({ ...userFormData, email: e.target.value })}
                className="bg-slate-900 border-blue-500/20 text-white"
              />
            </div>
            <div>
              <Label>Téléphone</Label>
              <Input
                value={userFormData.phone}
                onChange={(e) => setUserFormData({ ...userFormData, phone: e.target.value })}
                className="bg-slate-900 border-blue-500/20 text-white"
              />
            </div>
            <div>
              <Label>Type d'utilisateur</Label>
              <Select
                value={userFormData.user_type}
                onValueChange={(value) => setUserFormData({ ...userFormData, user_type: value })}
              >
                <SelectTrigger className="bg-slate-900 border-blue-500/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-blue-500/20">
                  <SelectItem value="agency_agent">Agent d'Agence</SelectItem>
                  <SelectItem value="driver">Livreur</SelectItem>
                  <SelectItem value="courier">Chauffeur</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Agence</Label>
              <Select
                value={userFormData.agency_id}
                onValueChange={(value) => setUserFormData({ ...userFormData, agency_id: value })}
              >
                <SelectTrigger className="bg-slate-900 border-blue-500/20 text-white">
                  <SelectValue placeholder="Sélectionner une agence" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-blue-500/20">
                  {agencies.map((agency) => (
                    <SelectItem key={agency.id} value={agency.id.toString()}>
                      {agency.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Mot de passe</Label>
              <Input
                type="password"
                value={userFormData.password}
                onChange={(e) => setUserFormData({ ...userFormData, password: e.target.value })}
                className="bg-slate-900 border-blue-500/20 text-white"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowUserModal(false)} className="border-blue-500/20">
              Annuler
            </Button>
            <Button onClick={handleCreateUser} className="bg-blue-600 hover:bg-blue-700">
              Créer Utilisateur
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
