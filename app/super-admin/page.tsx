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
  Shield,
  Users,
  Building2,
  Package,
  DollarSign,
  BarChart3,
  Settings,
  FileText,
  LogOut,
  Plus,
  Search,
  Filter,
  Eye,
  Edit,
  Trash2,
  Lock,
  Unlock,
  Download,
  Activity,
  TrendingUp,
  AlertTriangle,
} from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { ThemeToggle } from "@/components/theme-toggle"

interface DashboardStats {
  totalAdmins: number
  totalAgencies: number
  totalPackages: number
  totalRevenue: number
  activeDrivers: number
  totalClients: number
  pendingPayments: number
  todayOrders: number
}

interface Admin {
  id: number
  name: string
  email: string
  phone: string
  region?: string
  isActive: boolean
  created_at: string
  last_login?: string
}

interface Agency {
  id: number
  name: string
  city: string
  address: string
  phone: string
  email: string
  isActive: boolean
  admin_id?: number
  admin_name?: string
  created_at: string
}

interface AuditLog {
  id: number
  timestamp: string
  userId: string
  userName: string
  userRole: string
  action: string
  resource: string
  resourceId: string
  ipAddress: string
  status: string
}

export default function SuperAdminDashboard() {
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [stats, setStats] = useState<DashboardStats>({
    totalAdmins: 0,
    totalAgencies: 0,
    totalPackages: 0,
    totalRevenue: 0,
    activeDrivers: 0,
    totalClients: 0,
    pendingPayments: 0,
    todayOrders: 0,
  })

  const [admins, setAdmins] = useState<Admin[]>([])
  const [agencies, setAgencies] = useState<Agency[]>([])
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [showAdminModal, setShowAdminModal] = useState(false)
  const [showAgencyModal, setShowAgencyModal] = useState(false)
  const [editingAdmin, setEditingAdmin] = useState<Admin | null>(null)
  const [editingAgency, setEditingAgency] = useState<Agency | null>(null)

  const [adminFormData, setAdminFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    region: "",
  })

  const [agencyFormData, setAgencyFormData] = useState({
    name: "",
    city: "",
    address: "",
    phone: "",
    email: "",
    admin_id: "",
  })

  useEffect(() => {
    const loadData = async () => {
      try {
        const stored = localStorage.getItem("user")
        const parsed = stored ? JSON.parse(stored) : null

        if (!parsed || parsed.user_type !== "super_admin") {
          window.location.href = "/auth/signin"
          return
        }

        setCurrentUser(parsed)

        // Charger les statistiques
        const statsRes = await fetch("/api/admin/stats")
        if (statsRes.ok) {
          const data = await statsRes.json()
          setStats(data.stats)
        } else {
          // Mock data for demo
          setStats({
            totalAdmins: 5,
            totalAgencies: 12,
            totalPackages: 1245,
            totalRevenue: 156780,
            activeDrivers: 48,
            totalClients: 234,
            pendingPayments: 23,
            todayOrders: 67,
          })
        }

        // Charger les admins
        const adminsRes = await fetch("/api/admin/admins")
        if (adminsRes.ok) {
          const data = await adminsRes.json()
          setAdmins(data.admins || [])
        }

        // Charger les agences
        const agenciesRes = await fetch("/api/agencies")
        if (agenciesRes.ok) {
          const data = await agenciesRes.json()
          setAgencies(data.agencies || [])
        }

        // Charger les logs d'audit
        const auditRes = await fetch("/api/admin/audit-logs")
        if (auditRes.ok) {
          const data = await auditRes.json()
          setAuditLogs(data.logs || [])
        }
      } catch (error) {
        console.error("Error loading super admin data:", error)
      }
    }

    loadData()
  }, [])

  const handleCreateAdmin = async () => {
    try {
      const res = await fetch("/api/admin/admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...adminFormData,
          user_type: "admin",
          created_by: currentUser?.id,
        }),
      })

      if (res.ok) {
        const data = await res.json()
        setAdmins([...admins, data.admin])
        setShowAdminModal(false)
        setAdminFormData({ name: "", email: "", phone: "", password: "", region: "" })
      }
    } catch (error) {
      console.error("Error creating admin:", error)
    }
  }

  const handleToggleAdminStatus = async (admin: Admin) => {
    try {
      const res = await fetch(`/api/admin/admins/${admin.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !admin.isActive }),
      })

      if (res.ok) {
        setAdmins(admins.map(a => a.id === admin.id ? { ...a, isActive: !a.isActive } : a))
      }
    } catch (error) {
      console.error("Error toggling admin status:", error)
    }
  }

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
        setAgencyFormData({ name: "", city: "", address: "", phone: "", email: "", admin_id: "" })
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

  const handleDeleteAgency = async (agencyId: number) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer cette agence ?")) return

    try {
      const res = await fetch(`/api/agencies/${agencyId}`, {
        method: "DELETE",
      })

      if (res.ok) {
        setAgencies(agencies.filter(a => a.id !== agencyId))
      }
    } catch (error) {
      console.error("Error deleting agency:", error)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem("user")
    window.location.href = "/auth/signin"
  }

  const filteredAdmins = admins.filter(admin =>
    admin.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    admin.email.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const filteredAgencies = agencies.filter(agency =>
    agency.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    agency.city.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Header */}
      <header className="bg-slate-900/50 backdrop-blur-sm border-b border-purple-500/20 sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
              <Shield className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Super Admin</h1>
              <p className="text-sm text-purple-300">Contrôle Total - Tizla Delivery</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <ThemeToggle />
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
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-slate-800/50 border-purple-500/20 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-purple-300 flex items-center gap-2">
                <Users className="w-4 h-4" />
                Total Admins
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{stats.totalAdmins}</div>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Administrateurs actifs</p>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-purple-500/20 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-purple-300 flex items-center gap-2">
                <Building2 className="w-4 h-4" />
                Agences
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{stats.totalAgencies}</div>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Points logistiques</p>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-purple-500/20 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-purple-300 flex items-center gap-2">
                <Package className="w-4 h-4" />
                Colis Total
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{stats.totalPackages.toLocaleString()}</div>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">+{stats.todayOrders} aujourd'hui</p>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-purple-500/20 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-purple-300 flex items-center gap-2">
                <DollarSign className="w-4 h-4" />
                Revenu Total
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{stats.totalRevenue.toLocaleString()} DH</div>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">{stats.pendingPayments} paiements en attente</p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="admins" className="space-y-6">
          <TabsList className="bg-slate-800/50 border border-purple-500/20">
            <TabsTrigger value="admins" className="data-[state=active]:bg-purple-600">
              <Users className="w-4 h-4 mr-2" />
              Gestion Admins
            </TabsTrigger>
            <TabsTrigger value="agencies" className="data-[state=active]:bg-purple-600">
              <Building2 className="w-4 h-4 mr-2" />
              Gestion Agences
            </TabsTrigger>
            <TabsTrigger value="reports" className="data-[state=active]:bg-purple-600">
              <BarChart3 className="w-4 h-4 mr-2" />
              Rapports
            </TabsTrigger>
            <TabsTrigger value="audit" className="data-[state=active]:bg-purple-600">
              <FileText className="w-4 h-4 mr-2" />
              Audit Logs
            </TabsTrigger>
            <TabsTrigger value="settings" className="data-[state=active]:bg-purple-600">
              <Settings className="w-4 h-4 mr-2" />
              Configuration
            </TabsTrigger>
          </TabsList>

          {/* Admins Tab */}
          <TabsContent value="admins">
            <Card className="bg-slate-800/50 border-purple-500/20">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-white">Administrateurs</CardTitle>
                    <CardDescription className="text-purple-300">
                      Gérer les administrateurs régionaux/nationaux
                    </CardDescription>
                  </div>
                  <Button onClick={() => setShowAdminModal(true)} className="bg-purple-600 hover:bg-purple-700">
                    <Plus className="w-4 h-4 mr-2" />
                    Nouvel Admin
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="mb-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400 dark:text-slate-500" />
                    <Input
                      placeholder="Rechercher un admin..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 bg-slate-900/50 border-purple-500/20 text-white"
                    />
                  </div>
                </div>

                <Table>
                  <TableHeader>
                    <TableRow className="border-purple-500/20">
                      <TableHead className="text-purple-300">Nom</TableHead>
                      <TableHead className="text-purple-300">Email</TableHead>
                      <TableHead className="text-purple-300">Téléphone</TableHead>
                      <TableHead className="text-purple-300">Région</TableHead>
                      <TableHead className="text-purple-300">Statut</TableHead>
                      <TableHead className="text-purple-300">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredAdmins.map((admin) => (
                      <TableRow key={admin.id} className="border-purple-500/20">
                        <TableCell className="text-white">{admin.name}</TableCell>
                        <TableCell className="text-slate-400 dark:text-slate-500">{admin.email}</TableCell>
                        <TableCell className="text-slate-400 dark:text-slate-500">{admin.phone}</TableCell>
                        <TableCell className="text-slate-400 dark:text-slate-500">{admin.region || "National"}</TableCell>
                        <TableCell>
                          <Badge variant={admin.isActive ? "default" : "secondary"}>
                            {admin.isActive ? "Actif" : "Inactif"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleToggleAdminStatus(admin)}
                              className="text-purple-400"
                            >
                              {admin.isActive ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                            </Button>
                            <Button size="sm" variant="ghost" className="text-purple-400">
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

          {/* Agencies Tab */}
          <TabsContent value="agencies">
            <Card className="bg-slate-800/50 border-purple-500/20">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-white">Agences</CardTitle>
                    <CardDescription className="text-purple-300">
                      Gérer les points logistiques
                    </CardDescription>
                  </div>
                  <Button onClick={() => setShowAgencyModal(true)} className="bg-purple-600 hover:bg-purple-700">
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
                      className="pl-10 bg-slate-900/50 border-purple-500/20 text-white"
                    />
                  </div>
                </div>

                <Table>
                  <TableHeader>
                    <TableRow className="border-purple-500/20">
                      <TableHead className="text-purple-300">Nom</TableHead>
                      <TableHead className="text-purple-300">Ville</TableHead>
                      <TableHead className="text-purple-300">Adresse</TableHead>
                      <TableHead className="text-purple-300">Contact</TableHead>
                      <TableHead className="text-purple-300">Admin</TableHead>
                      <TableHead className="text-purple-300">Statut</TableHead>
                      <TableHead className="text-purple-300">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredAgencies.map((agency) => (
                      <TableRow key={agency.id} className="border-purple-500/20">
                        <TableCell className="text-white font-medium">{agency.name}</TableCell>
                        <TableCell className="text-slate-400 dark:text-slate-500">{agency.city}</TableCell>
                        <TableCell className="text-slate-400 dark:text-slate-500 text-sm">{agency.address}</TableCell>
                        <TableCell className="text-slate-400 dark:text-slate-500 text-sm">
                          <div>{agency.phone}</div>
                          <div>{agency.email}</div>
                        </TableCell>
                        <TableCell className="text-slate-400 dark:text-slate-500">{agency.admin_name || "-"}</TableCell>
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
                              className="text-purple-400"
                            >
                              {agency.isActive ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                            </Button>
                            <Button size="sm" variant="ghost" className="text-purple-400">
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDeleteAgency(agency.id)}
                              className="text-red-400"
                            >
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

          {/* Reports Tab */}
          <TabsContent value="reports">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="bg-slate-800/50 border-purple-500/20">
                <CardHeader>
                  <CardTitle className="text-white">Statistiques Globales</CardTitle>
                  <CardDescription className="text-purple-300">Performance de la plateforme</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-slate-900/50 rounded-lg">
                    <div>
                      <p className="text-sm text-slate-400 dark:text-slate-500">Livreurs Actifs</p>
                      <p className="text-2xl font-bold text-white">{stats.activeDrivers}</p>
                    </div>
                    <Activity className="w-8 h-8 text-green-500" />
                  </div>
                  <div className="flex items-center justify-between p-4 bg-slate-900/50 rounded-lg">
                    <div>
                      <p className="text-sm text-slate-400 dark:text-slate-500">Total Clients</p>
                      <p className="text-2xl font-bold text-white">{stats.totalClients}</p>
                    </div>
                    <Users className="w-8 h-8 text-blue-500" />
                  </div>
                  <div className="flex items-center justify-between p-4 bg-slate-900/50 rounded-lg">
                    <div>
                      <p className="text-sm text-slate-400 dark:text-slate-500">Taux de Livraison</p>
                      <p className="text-2xl font-bold text-white">94.5%</p>
                    </div>
                    <TrendingUp className="w-8 h-8 text-purple-500" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-slate-800/50 border-purple-500/20">
                <CardHeader>
                  <CardTitle className="text-white">Actions Rapides</CardTitle>
                  <CardDescription className="text-purple-300">Exports et rapports</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button variant="outline" className="w-full justify-start border-purple-500/20 text-white">
                    <Download className="w-4 h-4 mr-2" />
                    Exporter tous les colis
                  </Button>
                  <Button variant="outline" className="w-full justify-start border-purple-500/20 text-white">
                    <Download className="w-4 h-4 mr-2" />
                    Rapport financier mensuel
                  </Button>
                  <Button variant="outline" className="w-full justify-start border-purple-500/20 text-white">
                    <Download className="w-4 h-4 mr-2" />
                    Performance des agences
                  </Button>
                  <Button variant="outline" className="w-full justify-start border-purple-500/20 text-white">
                    <Download className="w-4 h-4 mr-2" />
                    Statistiques livreurs
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Audit Logs Tab */}
          <TabsContent value="audit">
            <Card className="bg-slate-800/50 border-purple-500/20">
              <CardHeader>
                <CardTitle className="text-white">Logs d'Audit</CardTitle>
                <CardDescription className="text-purple-300">
                  Historique des actions critiques
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {auditLogs.length > 0 ? (
                    auditLogs.map((log) => (
                      <div key={log.id} className="p-4 bg-slate-900/50 rounded-lg border border-purple-500/10">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <Badge variant="outline" className="border-purple-500/30 text-purple-300">
                                {log.userRole}
                              </Badge>
                              <span className="text-white font-medium">{log.userName}</span>
                              <span className="text-slate-400 dark:text-slate-500 text-sm">→ {log.action}</span>
                            </div>
                            <div className="text-sm text-slate-400 dark:text-slate-500">
                              Resource: {log.resource} #{log.resourceId} | IP: {log.ipAddress}
                            </div>
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {new Date(log.timestamp).toLocaleString('fr-FR')}
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-slate-400 dark:text-slate-500">
                      <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>Aucun log d'audit disponible</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings">
            <Card className="bg-slate-800/50 border-purple-500/20">
              <CardHeader>
                <CardTitle className="text-white">Configuration Système</CardTitle>
                <CardDescription className="text-purple-300">
                  Paramètres globaux de la plateforme
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-slate-900/50 rounded-lg">
                    <div>
                      <Label className="text-white">Notifications Email</Label>
                      <p className="text-sm text-slate-400 dark:text-slate-500">Activer les notifications par email</p>
                    </div>
                    <Switch defaultChecked />
                  </div>

                  <div className="flex items-center justify-between p-4 bg-slate-900/50 rounded-lg">
                    <div>
                      <Label className="text-white">Notifications SMS</Label>
                      <p className="text-sm text-slate-400 dark:text-slate-500">Activer les notifications SMS</p>
                    </div>
                    <Switch defaultChecked />
                  </div>

                  <div className="flex items-center justify-between p-4 bg-slate-900/50 rounded-lg">
                    <div>
                      <Label className="text-white">Authentification 2FA</Label>
                      <p className="text-sm text-slate-400 dark:text-slate-500">Obligatoire pour tous les admins</p>
                    </div>
                    <Switch defaultChecked />
                  </div>

                  <div className="flex items-center justify-between p-4 bg-slate-900/50 rounded-lg">
                    <div>
                      <Label className="text-white">Mode Maintenance</Label>
                      <p className="text-sm text-slate-400 dark:text-slate-500">Désactiver temporairement la plateforme</p>
                    </div>
                    <Switch />
                  </div>
                </div>

                <div className="border-t border-purple-500/20 pt-6">
                  <h3 className="text-white font-medium mb-4">Méthodes de Paiement</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-slate-900/50 rounded-lg">
                      <Label className="text-white">Stripe</Label>
                      <Input
                        placeholder="sk_live_..."
                        className="mt-2 bg-slate-800 border-purple-500/20 text-white"
                      />
                    </div>
                    <div className="p-4 bg-slate-900/50 rounded-lg">
                      <Label className="text-white">PayPal</Label>
                      <Input
                        placeholder="Client ID"
                        className="mt-2 bg-slate-800 border-purple-500/20 text-white"
                      />
                    </div>
                  </div>
                </div>

                <Button className="w-full bg-purple-600 hover:bg-purple-700">
                  Enregistrer les modifications
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Create Admin Modal */}
      <Dialog open={showAdminModal} onOpenChange={setShowAdminModal}>
        <DialogContent className="bg-slate-800 border-purple-500/20 text-white">
          <DialogHeader>
            <DialogTitle>Créer un Nouvel Admin</DialogTitle>
            <DialogDescription className="text-purple-300">
              Ajouter un administrateur régional/national
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Nom complet</Label>
              <Input
                value={adminFormData.name}
                onChange={(e) => setAdminFormData({ ...adminFormData, name: e.target.value })}
                className="bg-slate-900 border-purple-500/20 text-white"
              />
            </div>
            <div>
              <Label>Email</Label>
              <Input
                type="email"
                value={adminFormData.email}
                onChange={(e) => setAdminFormData({ ...adminFormData, email: e.target.value })}
                className="bg-slate-900 border-purple-500/20 text-white"
              />
            </div>
            <div>
              <Label>Téléphone</Label>
              <Input
                value={adminFormData.phone}
                onChange={(e) => setAdminFormData({ ...adminFormData, phone: e.target.value })}
                className="bg-slate-900 border-purple-500/20 text-white"
              />
            </div>
            <div>
              <Label>Région (optionnel)</Label>
              <Input
                value={adminFormData.region}
                onChange={(e) => setAdminFormData({ ...adminFormData, region: e.target.value })}
                placeholder="Ex: Nord, Sud, Centre..."
                className="bg-slate-900 border-purple-500/20 text-white"
              />
            </div>
            <div>
              <Label>Mot de passe</Label>
              <Input
                type="password"
                value={adminFormData.password}
                onChange={(e) => setAdminFormData({ ...adminFormData, password: e.target.value })}
                className="bg-slate-900 border-purple-500/20 text-white"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAdminModal(false)} className="border-purple-500/20">
              Annuler
            </Button>
            <Button onClick={handleCreateAdmin} className="bg-purple-600 hover:bg-purple-700">
              Créer Admin
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Agency Modal */}
      <Dialog open={showAgencyModal} onOpenChange={setShowAgencyModal}>
        <DialogContent className="bg-slate-800 border-purple-500/20 text-white">
          <DialogHeader>
            <DialogTitle>Créer une Nouvelle Agence</DialogTitle>
            <DialogDescription className="text-purple-300">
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
                className="bg-slate-900 border-purple-500/20 text-white"
              />
            </div>
            <div>
              <Label>Ville</Label>
              <Input
                value={agencyFormData.city}
                onChange={(e) => setAgencyFormData({ ...agencyFormData, city: e.target.value })}
                placeholder="Ex: Casablanca"
                className="bg-slate-900 border-purple-500/20 text-white"
              />
            </div>
            <div>
              <Label>Adresse complète</Label>
              <Input
                value={agencyFormData.address}
                onChange={(e) => setAgencyFormData({ ...agencyFormData, address: e.target.value })}
                className="bg-slate-900 border-purple-500/20 text-white"
              />
            </div>
            <div>
              <Label>Téléphone</Label>
              <Input
                value={agencyFormData.phone}
                onChange={(e) => setAgencyFormData({ ...agencyFormData, phone: e.target.value })}
                className="bg-slate-900 border-purple-500/20 text-white"
              />
            </div>
            <div>
              <Label>Email</Label>
              <Input
                type="email"
                value={agencyFormData.email}
                onChange={(e) => setAgencyFormData({ ...agencyFormData, email: e.target.value })}
                className="bg-slate-900 border-purple-500/20 text-white"
              />
            </div>
            <div>
              <Label>Admin responsable</Label>
              <Select
                value={agencyFormData.admin_id}
                onValueChange={(value) => setAgencyFormData({ ...agencyFormData, admin_id: value })}
              >
                <SelectTrigger className="bg-slate-900 border-purple-500/20 text-white">
                  <SelectValue placeholder="Sélectionner un admin" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-purple-500/20">
                  {admins.map((admin) => (
                    <SelectItem key={admin.id} value={admin.id.toString()}>
                      {admin.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAgencyModal(false)} className="border-purple-500/20">
              Annuler
            </Button>
            <Button onClick={handleCreateAgency} className="bg-purple-600 hover:bg-purple-700">
              Créer Agence
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
