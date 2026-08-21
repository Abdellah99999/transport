"use client"

import { useEffect, useMemo, useState } from "react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  BarChart3,
  ClipboardList,
  CreditCard,
  TrendingUp,
  FileText,
  Headset,
  LayoutDashboard,
  List,
  MapPin,
  Menu,
  Package,
  Plus,
  Search,
  Truck,
  ShieldCheck,
  Users,
  LucideIcon,
  User,
  LogOut,
  Download,
} from "lucide-react"
import { ThemeToggle } from "@/components/theme-toggle"


interface DashboardStats {
  totalOrders: number
  activeDrivers: number
  totalClients: number
  todayRevenue: number
  pendingOrders: number
  completedOrders: number
}

interface Order {
  id: number
  client_name: string
  client_phone?: string
  driver_name?: string
  driver_phone?: string
  pickup_address: string
  delivery_address: string
  package_description?: string
  status: string
  delivery_fee: number
  tracking_code?: string
  notes?: string
  created_at: string
}

interface SidebarItem {
  label: string
  icon: LucideIcon
  badge?: number
  children?: string[]
}

interface SidebarSection {
  title: string
  items: SidebarItem[]
}

const statusLabels: Record<string, string> = {
  pending: "En attente",
  assigned: "Assigné",
  picked_up: "Récupéré",
  in_transit: "En transit",
  delivered: "Livré",
  cancelled: "Annulé",
}

const statusTone: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  assigned: "bg-blue-100 text-blue-800",
  picked_up: "bg-purple-100 text-purple-800",
  in_transit: "bg-orange-100 text-orange-800",
  delivered: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-rose-100 text-rose-800",
}

export default function AdminDashboard() {
  const [currentUser, setCurrentUser] = useState<{
    id: number
    first_name?: string
    last_name?: string
    email: string
    user_type: string
  } | null>(null)
  const [stats, setStats] = useState<DashboardStats>({
    totalOrders: 0,
    activeDrivers: 0,
    totalClients: 0,
    todayRevenue: 0,
    pendingOrders: 0,
    completedOrders: 0,
  })
  const [orders, setOrders] = useState<Order[]>([])
  const [pendingPayments, setPendingPayments] = useState(0)
  const [openIncidents, setOpenIncidents] = useState(0)
  const [searchTerm, setSearchTerm] = useState("")
  const [activeNav, setActiveNav] = useState("Dashboard")
  const [expandedItems, setExpandedItems] = useState<string[]>([])
  const [editFormData, setEditFormData] = useState<any>(null)
  const [showFilters, setShowFilters] = useState(false)
  const [trackingNumber, setTrackingNumber] = useState("")
  const [selectedStatus, setSelectedStatus] = useState<string[]>([])
  const [selectedState, setSelectedState] = useState<string[]>([])
  const [selectedClient, setSelectedClient] = useState<string[]>([])
  const [selectedType, setSelectedType] = useState<string[]>([])
  const [showExchange, setShowExchange] = useState(false)
  const [showRefund, setShowRefund] = useState(false)
  const [rowsPerPage, setRowsPerPage] = useState("10")
  const [selectedDeliveryNote, setSelectedDeliveryNote] = useState<any>(null)

  // Dashboard Interactive Filters
  const [clientFilter, setClientFilter] = useState("Tous les clients")
  const [zoneFilter, setZoneFilter] = useState("Toutes les zones")

  useEffect(() => {
    // Le middleware protège déjà l'accès à /admin côté serveur, mais on
    // récupère ici l'identité réelle (jamais depuis localStorage, falsifiable)
    // pour l'affichage, et on redirige en secours si le cookie a expiré.
    const loadUser = async () => {
      try {
        const res = await fetch("/api/auth/me")
        if (!res.ok) {
          window.location.href = "/auth/signin"
          return
        }
        const data = await res.json()
        setCurrentUser(data.user)
      } catch {
        window.location.href = "/auth/signin"
      }
    }
    loadUser()
  }, [])

  useEffect(() => {
    const load = async () => {
      try {
        const [statsRes, ordersRes, paymentsRes, incidentsRes] = await Promise.all([
          fetch("/api/admin/dashboard"),
          fetch("/api/orders?scope=admin"),
          fetch("/api/payments?status=pending"),
          fetch("/api/incidents?status=open"),
        ])

        if (statsRes.ok) {
          const data = await statsRes.json()
          setStats({
            totalOrders: data.totalOrders ?? 0,
            activeDrivers: data.activeDrivers ?? 0,
            totalClients: data.totalClients ?? 0,
            todayRevenue: data.todayRevenue ?? 0,
            pendingOrders: data.pendingOrders ?? 0,
            completedOrders: data.completedOrders ?? 0,
          })
        }

        if (ordersRes.ok) {
          const data = await ordersRes.json()
          setOrders(data.orders ?? [])
        }

        if (paymentsRes.ok) {
          const data = await paymentsRes.json()
          setPendingPayments(Array.isArray(data.payments) ? data.payments.length : 0)
        }

        if (incidentsRes.ok) {
          const data = await incidentsRes.json()
          setOpenIncidents(Array.isArray(data.incidents) ? data.incidents.length : 0)
        }
      } catch (error) {
        console.error("[admin] Failed to load dashboard", error)
      }
    }

    load()
  }, [])

  // Initialiser le formulaire d'édition quand on change de tab
  useEffect(() => {
    if (activeNav.startsWith("Éditer Colis #")) {
      const coliId = parseInt(activeNav.split("#")[1])
      const selectedOrder = orders.find(o => o.id === coliId)

      if (selectedOrder) {
        setEditFormData({
          client_name: selectedOrder.client_name,
          pickup_address: selectedOrder.pickup_address,
          delivery_address: selectedOrder.delivery_address,
          package_description: selectedOrder.package_description,
          delivery_fee: selectedOrder.delivery_fee,
          status: selectedOrder.status,
        })
      }
    }
  }, [activeNav, orders])

  const ongoingCount = useMemo(
    () => orders.filter((o) => !["delivered", "cancelled"].includes(o.status)).length,
    [orders],
  )

  const deliveredCount = useMemo(() => orders.filter((o) => o.status === "delivered").length, [orders])

  const filteredOrdersForDashboard = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    if (!query) return orders.slice(0, 6)
    return orders
      .filter(
        (o) =>
          String(o.id).includes(query) ||
          (o.client_name || "").toLowerCase().includes(query) ||
          (o.driver_name || "").toLowerCase().includes(query) ||
          (o.status || "").toLowerCase().includes(query),
      )
      .slice(0, 6)
  }, [orders, searchTerm])

  const filteredOrders = useMemo(() => {
    let result = orders

    // Filtres basés sur la section (activeNav)
    if (activeNav === "Colis à retourné" || activeNav === "Retourné agence" || activeNav === "Gestion de retour") {
      result = result.filter(o => o.status.includes('returned') || o.status.includes('fail'));
    } else if (activeNav === "Colis besoin d'attention") {
      result = result.filter(o => o.status === 'cancelled' || o.status === 'pending');
    } else if (activeNav === "Livraisons partielles") {
      result = result.filter(o => o.status === 'partial');
    } else if (activeNav === "Modifications Colis" || activeNav === "Change status") {
      // Pour les modifications, on affiche tout pour l'instant
    } else if (activeNav === "Bon de livraison" || activeNav === "Bon de livraison (stock)" || activeNav === "Gestion de stock") {
      result = result.filter(o => o.status === 'picked_up' || o.status === 'agency_a_entry');
    } else if (activeNav === "Bon d'envoi" || activeNav === "Bon de distribution") {
      result = result.filter(o => o.status === 'transit_prep' || o.status === 'inter_agency_transit');
    } else if (activeNav === "Bon de ramassage") {
      result = result.filter(o => o.status === 'assigned');
    } else if (activeNav === "Factures" || activeNav === "Trésorerie" || activeNav === "Bon de paiement" || activeNav === "Portefeuille client" || activeNav === "Les dépenses") {
      result = result.filter(o => o.status === 'paid' || o.status === 'delivered');
    }

    const query = searchTerm.trim().toLowerCase()
    if (!query) return result

    return result.filter(
      (o) =>
        String(o.id).includes(query) ||
        (o.client_name || "").toLowerCase().includes(query) ||
        (o.driver_name || "").toLowerCase().includes(query) ||
        (o.driver_phone || "").toLowerCase().includes(query) ||
        (o.pickup_address || "").toLowerCase().includes(query) ||
        (o.delivery_address || "").toLowerCase().includes(query) ||
        (o.tracking_code || "").toLowerCase().includes(query) ||
        (o.status || "").toLowerCase().includes(query),
    )
  }, [orders, searchTerm, activeNav])

  const statusCounts = useMemo(() => {
    const base = {
      pending: 0,
      assigned: 0,
      picked_up: 0,
      in_transit: 0,
      delivered: 0,
      cancelled: 0,
    }

    orders.forEach((o) => {
      if (o.status in base) {
        // @ts-expect-error narrow keys
        base[o.status] += 1
      }
    })

    return base
  }, [orders])

  const completionRate = stats.totalOrders ? Math.round((stats.completedOrders / stats.totalOrders) * 100) : 0
  const attentionCount =
    statusCounts.pending + statusCounts.assigned + statusCounts.picked_up + statusCounts.in_transit || 0
  const slaRate = stats.totalOrders
    ? Math.max(0, Math.min(100, Math.round(((stats.completedOrders - statusCounts.cancelled) / stats.totalOrders) * 100)))
    : 0

  const summaryCards = [
    {
      title: "Colis en cours",
      value: ongoingCount,
      note: "Assignés / en transit",
      icon: Package,
      accent: "text-blue-700 dark:text-blue-400",
    },
    {
      title: "Livrés",
      value: deliveredCount,
      note: "Derniers 30 jours",
      icon: Truck,
      accent: "text-emerald-700",
    },
    {
      title: "Paiements en attente",
      value: pendingPayments,
      note: "Espèces ou factures",
      icon: CreditCard,
      accent: "text-indigo-700",
    },
    {
      title: "Incidents",
      value: openIncidents,
      note: "En cours de traitement",
      icon: AlertTriangle,
      accent: "text-amber-700",
    },
  ]

  const renderContent = () => {
    if (activeNav === "Dashboard") {
      const kpiGrid = [
        {
          title: "Nombre total de colis",
          value: stats.totalOrders,
          sub: "Total créé",
          bg: "bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900",
          icon: Package,
          iconColor: "text-blue-100",
        },
        {
          title: "Colis livrés",
          value: stats.completedOrders,
          sub: `${completionRate}% taux de complétion`,
          bg: "bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-900",
          icon: ShieldCheck,
          iconColor: "text-emerald-100",
        },
        {
          title: "Colis en cours",
          value: ongoingCount,
          sub: "Assignés / en transit",
          bg: "bg-gradient-to-br from-indigo-900 via-indigo-800 to-indigo-900",
          icon: Truck,
          iconColor: "text-indigo-100",
        },
        {
          title: "En attente de ramassage",
          value: statusCounts.pending,
          sub: "A planifier",
          bg: "bg-gradient-to-br from-amber-900 via-amber-800 to-amber-900",
          icon: ClipboardList,
          iconColor: "text-amber-100",
        },
        {
          title: "Colis ramassés",
          value: statusCounts.picked_up,
          sub: "En agence",
          bg: "bg-gradient-to-br from-blue-900 via-blue-800 to-blue-900",
          icon: MapPin,
          iconColor: "text-blue-100",
        },
        {
          title: "Colis en transit",
          value: statusCounts.in_transit,
          sub: "Inter-agence / livraison",
          bg: "bg-gradient-to-br from-cyan-900 via-cyan-800 to-cyan-900",
          icon: Truck,
          iconColor: "text-cyan-100",
        },
        {
          title: "Colis annulés / refusés",
          value: statusCounts.cancelled,
          sub: "A investiguer",
          bg: "bg-gradient-to-br from-rose-900 via-rose-800 to-rose-900",
          icon: AlertTriangle,
          iconColor: "text-rose-100",
        },
        {
          title: "Incidents ouverts",
          value: openIncidents,
          sub: "Support & escalade",
          bg: "bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900",
          icon: Headset,
          iconColor: "text-slate-100",
        },
      ] as const

      const opsHighlights = [
        {
          label: "SLA estimé",
          value: `${slaRate}%`,
          note: "Livraisons dans le périmètre temps",
          icon: Clock,
          tone: "text-emerald-700",
        },
        {
          label: "Tickets / incidents",
          value: openIncidents,
          note: "A traiter rapidement",
          icon: AlertTriangle,
          tone: "text-amber-700",
        },
        {
          label: "Demandes prioritaires",
          value: attentionCount,
          note: "Assignations / en transit",
          icon: TrendingUp,
          tone: "text-indigo-700",
        },
        {
          label: "Paiements en attente",
          value: pendingPayments,
          note: "Valider encaisses / factures",
          icon: CreditCard,
          tone: "text-purple-700",
        },
      ] as const

      return (
        <main className="px-4 lg:px-8 py-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Tableau de bord</h1>
              <p className="text-sm text-slate-600 dark:text-slate-400">Vue d'ensemble de vos expéditions et facturation</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                <Input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Rechercher un colis"
                  className="pl-9 w-64 bg-white dark:bg-slate-950"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {kpiGrid.map((card) => {
              const Icon = card.icon
              const accentColor = card.iconColor.replace("-100", "-700")
              return (
                <Card key={card.title} className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">{card.title}</p>
                        <p className="text-3xl font-bold text-slate-900 dark:text-white mt-2">{card.value}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{card.sub}</p>
                      </div>
                      <div className="h-10 w-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                        <Icon className={`h-5 w-5 ${accentColor}`} />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {summaryCards.map((card) => {
              const Icon = card.icon
              return (
                <Card key={card.title} className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">{card.title}</p>
                        <p className="text-3xl font-bold text-slate-900 dark:text-white mt-2">{card.value}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{card.note}</p>
                      </div>
                      <div className="h-10 w-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                        <Icon className={`h-5 w-5 ${card.accent}`} />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm lg:col-span-2">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold text-slate-800 dark:text-slate-200">Santé opérationnelle</CardTitle>
                <p className="text-sm text-slate-600 dark:text-slate-400">Synthèse qualité, incidents et finances.</p>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {opsHighlights.map((item) => {
                  const Icon = item.icon
                  return (
                    <div
                      key={item.label}
                      className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 py-3"
                    >
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{item.label}</p>
                        <p className="text-xl font-semibold text-slate-900 dark:text-white">{item.value}</p>
                        <p className="text-xs text-slate-600 dark:text-slate-400">{item.note}</p>
                      </div>
                      <div className="h-10 w-10 rounded-lg bg-white dark:bg-slate-950 flex items-center justify-center border border-slate-200 dark:border-slate-800">
                        <Icon className={`h-5 w-5 ${item.tone}`} />
                      </div>
                    </div>
                  )
                })}
              </CardContent>
            </Card>

            <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold text-slate-800 dark:text-slate-200">Actions prioritaires</CardTitle>
                <p className="text-sm text-slate-600 dark:text-slate-400">Ce qui mérite votre attention maintenant.</p>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
                <div className="flex items-center justify-between">
                  <span>Validation paiements</span>
                  <Badge variant="secondary" className="bg-indigo-50 text-indigo-700 border border-indigo-100">
                    {pendingPayments} en attente
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span>Colis à suivre de près</span>
                  <Badge variant="secondary" className="bg-amber-50 text-amber-700 border border-amber-100">
                    {attentionCount} à traiter
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span>Incidents</span>
                  <Badge variant="secondary" className="bg-rose-50 text-rose-700 border border-rose-100">
                    {openIncidents} ouverts
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span>Clients actifs</span>
                  <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 border border-emerald-100">
                    {stats.totalClients}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="lg:col-span-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold text-slate-800 dark:text-slate-200">Activité récente</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="text-xs text-slate-500 dark:text-slate-400">
                      <TableHead className="w-24">Colis</TableHead>
                      <TableHead>Client</TableHead>
                      <TableHead>Livreur</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Montant</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredOrdersForDashboard.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-sm text-slate-500 dark:text-slate-400 py-6">
                          Aucun colis trouvé.
                        </TableCell>
                      </TableRow>
                    )}
                    {filteredOrdersForDashboard.map((order) => (
                      <TableRow key={order.id} className="text-sm">
                        <TableCell className="font-semibold text-slate-900 dark:text-white">#{order.id}</TableCell>
                        <TableCell className="text-slate-700 dark:text-slate-300">{order.client_name}</TableCell>
                        <TableCell className="text-slate-700 dark:text-slate-300">{order.driver_name || "Non assigné"}</TableCell>
                        <TableCell>
                          <Badge className={statusTone[order.status] || "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"}>
                            {statusLabels[order.status] || order.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right text-slate-800 dark:text-slate-200">{order.delivery_fee} DH</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold text-slate-800 dark:text-slate-200">Aperçu réseau</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Clients actifs</p>
                    <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.totalClients}</p>
                  </div>
                  <div className="h-10 w-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                    <Users className="h-5 w-5 text-blue-700 dark:text-blue-400" />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Livreurs actifs</p>
                    <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.activeDrivers}</p>
                  </div>
                  <div className="h-10 w-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                    <Truck className="h-5 w-5 text-emerald-700" />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Revenus du jour</p>
                    <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.todayRevenue} DH</p>
                  </div>
                  <div className="h-10 w-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                    <CreditCard className="h-5 w-5 text-indigo-700" />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Livraisons terminées</p>
                    <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.completedOrders}</p>
                  </div>
                  <div className="h-10 w-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                    <ClipboardList className="h-5 w-5 text-slate-700 dark:text-slate-300" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      )
    }

    const packageNavs = [
      "Colis", "Colis besoin d'attention", "Change status",
      "Retourné agence", "Livraisons partielles", "Modifications Colis"
    ];

    if (packageNavs.includes(activeNav)) {
      const handleResetFilters = () => {
        setSearchTerm("")
        setTrackingNumber("")
        setSelectedStatus([])
        setSelectedState([])
        setSelectedClient([])
        setSelectedType([])
        setShowExchange(false)
        setShowRefund(false)
        setRowsPerPage("10")
      }

      return (
        <main className="px-4 lg:px-8 py-6 space-y-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              {activeNav === "Colis" ? "Suivi des Colis" : activeNav}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">Recherchez et suivez les colis pour la section {activeNav}</p>
          </div>

          {/* Barre de recherche principale */}
          <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
            <CardContent className="p-4">
              <div className="flex flex-col md:flex-row gap-3 items-center">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500" />
                  <Input
                    placeholder="Recherche Globale (Nom, Tél...)"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                  />
                </div>
                <div className="relative w-full md:w-64">
                  <Input
                    placeholder="Numéro de suivi..."
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    className="bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-slate-600 dark:text-slate-400 whitespace-nowrap">Lignes:</span>
                  <select
                    value={rowsPerPage}
                    onChange={(e) => setRowsPerPage(e.target.value)}
                    className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm"
                  >
                    <option>10</option>
                    <option>25</option>
                    <option>50</option>
                    <option>100</option>
                  </select>
                </div>
                <Button
                  variant="outline"
                  className="border-slate-200 dark:border-slate-800"
                  onClick={() => setShowFilters(!showFilters)}
                >
                  <span className="flex items-center gap-2">
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                    </svg>
                    Filtres
                  </span>
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Filtres avancés */}
          {showFilters && (
            <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
              <CardContent className="p-4">
                <div className="space-y-4">
                  {/* Première ligne de filtres */}
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                    {/* Filtre Statuts */}
                    <div>
                      <Label className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2 block">Tous les statuts</Label>
                      <select
                        multiple
                        value={selectedStatus}
                        onChange={(e) => {
                          const selected = Array.from(e.target.selectedOptions, option => option.value)
                          setSelectedStatus(selected)
                        }}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm"
                      >
                        <option value="pending">En attente</option>
                        <option value="assigned">Assigné</option>
                        <option value="picked_up">Récupéré</option>
                        <option value="in_transit">En transit</option>
                        <option value="delivered">Livré</option>
                        <option value="cancelled">Annulé</option>
                      </select>
                    </div>

                    {/* Filtre États */}
                    <div>
                      <Label className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2 block">Tous les États</Label>
                      <select
                        multiple
                        value={selectedState}
                        onChange={(e) => {
                          const selected = Array.from(e.target.selectedOptions, option => option.value)
                          setSelectedState(selected)
                        }}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm"
                      >
                        <option value="casablanca">Casablanca</option>
                        <option value="fes">Fès</option>
                        <option value="marrakech">Marrakech</option>
                        <option value="rabat">Rabat</option>
                        <option value="tangier">Tanger</option>
                      </select>
                    </div>

                    {/* Filtre Clients */}
                    <div>
                      <Label className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2 block">Tous les clients</Label>
                      <select
                        multiple
                        value={selectedClient}
                        onChange={(e) => {
                          const selected = Array.from(e.target.selectedOptions, option => option.value)
                          setSelectedClient(selected)
                        }}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm"
                      >
                        {Array.from(new Set(orders.map(o => o.client_name))).map(client => (
                          <option key={client} value={client}>{client}</option>
                        ))}
                      </select>
                    </div>

                    {/* Filtre Types */}
                    <div>
                      <Label className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2 block">Tous les types</Label>
                      <select
                        multiple
                        value={selectedType}
                        onChange={(e) => {
                          const selected = Array.from(e.target.selectedOptions, option => option.value)
                          setSelectedType(selected)
                        }}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm"
                      >
                        <option value="standard">Standard</option>
                        <option value="fragile">Fragile</option>
                        <option value="urgent">Urgent</option>
                        <option value="other">Autre</option>
                      </select>
                    </div>

                    {/* Filtre Validation */}
                    <div>
                      <Label className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2 block">Validation</Label>
                      <select className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm">
                        <option>Non validé</option>
                        <option>Validé</option>
                        <option>Tous</option>
                      </select>
                    </div>
                  </div>

                  {/* Toggles et Bouton Reset */}
                  <div className="flex flex-col md:flex-row gap-4 items-end pt-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="exchange"
                        checked={showExchange}
                        onChange={(e) => setShowExchange(e.target.checked)}
                        className="rounded border-slate-300 dark:border-slate-700"
                      />
                      <label htmlFor="exchange" className="text-sm text-slate-600 dark:text-slate-400 cursor-pointer">
                        <svg className="h-4 w-4 inline mr-1" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4" />
                        </svg>
                        Échange
                      </label>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="refund"
                        checked={showRefund}
                        onChange={(e) => setShowRefund(e.target.checked)}
                        className="rounded border-slate-300 dark:border-slate-700"
                      />
                      <label htmlFor="refund" className="text-sm text-slate-600 dark:text-slate-400 cursor-pointer">
                        <svg className="h-4 w-4 inline mr-1" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M12 8c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0-6C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8z" />
                        </svg>
                        Remboursement
                      </label>
                    </div>

                    <div className="ml-auto">
                      <Button
                        onClick={handleResetFilters}
                        className="bg-blue-600 hover:bg-blue-700 text-white gap-2"
                      >
                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                        Reset
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Tableau des colis */}
          <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
            <CardHeader className="border-b border-slate-200 dark:border-slate-800">
              <CardTitle className="text-lg font-semibold text-slate-900 dark:text-white">
                Liste des Colis ({orders.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {orders.length === 0 ? (
                <div className="text-center py-12">
                  <Package className="h-16 w-16 mx-auto mb-4 text-slate-300" />
                  <p className="text-slate-500 dark:text-slate-400 text-lg font-medium">Aucun colis trouvé</p>
                  <p className="text-slate-400 dark:text-slate-500 text-sm mt-2">Les colis créés par les clients apparaîtront ici</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800">
                        <TableHead className="text-slate-600 dark:text-slate-400 font-semibold">ID</TableHead>
                        <TableHead className="text-slate-600 dark:text-slate-400 font-semibold">Client</TableHead>
                        <TableHead className="text-slate-600 dark:text-slate-400 font-semibold">Livreur</TableHead>
                        <TableHead className="text-slate-600 dark:text-slate-400 font-semibold">Adresse Ramassage</TableHead>
                        <TableHead className="text-slate-600 dark:text-slate-400 font-semibold">Adresse Livraison</TableHead>
                        <TableHead className="text-slate-600 dark:text-slate-400 font-semibold">Statut</TableHead>
                        <TableHead className="text-slate-600 dark:text-slate-400 font-semibold text-right">Frais</TableHead>
                        <TableHead className="text-slate-600 dark:text-slate-400 font-semibold">Date</TableHead>
                        <TableHead className="text-slate-600 dark:text-slate-400 font-semibold">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredOrders.map((order) => (
                        <TableRow key={order.id} className="border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800">
                          <TableCell className="font-medium text-slate-900 dark:text-white">
                            #{order.id}
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium text-slate-900 dark:text-white">{order.client_name}</p>
                              {order.client_phone && (
                                <p className="text-xs text-slate-500 dark:text-slate-400">{order.client_phone}</p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            {order.driver_name ? (
                              <div>
                                <p className="font-medium text-slate-900 dark:text-white">{order.driver_name}</p>
                                {order.driver_phone && (
                                  <p className="text-xs text-slate-500 dark:text-slate-400">{order.driver_phone}</p>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-400 dark:text-slate-500 text-sm">Non assigné</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <p className="text-sm text-slate-700 dark:text-slate-300 max-w-xs truncate">
                              {order.pickup_address}
                            </p>
                          </TableCell>
                          <TableCell>
                            <p className="text-sm text-slate-700 dark:text-slate-300 max-w-xs truncate">
                              {order.delivery_address}
                            </p>
                          </TableCell>
                          <TableCell>
                            <Badge className={statusTone[order.status] || "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200"}>
                              {statusLabels[order.status] || order.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right font-semibold text-slate-900 dark:text-white">
                            {order.delivery_fee} MAD
                          </TableCell>
                          <TableCell className="text-sm text-slate-600 dark:text-slate-400">
                            {new Date(order.created_at).toLocaleDateString('fr-FR', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric'
                            })}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0 text-blue-600 hover:bg-blue-50"
                                onClick={() => setActiveNav(`Détails Colis #${order.id}`)}
                                title="Voir les détails"
                              >
                                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                                onClick={() => setActiveNav(`Éditer Colis #${order.id}`)}
                                title="Éditer le colis"
                              >
                                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </main>
      )
    }
    if (activeNav.startsWith("Détails Colis #")) {
      const coliId = parseInt(activeNav.split("#")[1])
      const selectedOrder = orders.find(o => o.id === coliId)

      if (!selectedOrder) {
        return (
          <main className="px-4 lg:px-8 py-6 space-y-6">
            <div className="flex items-center gap-3">
              <Button variant="outline" size="sm" onClick={() => setActiveNav("Colis")}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Retour
              </Button>
            </div>
            <Card>
              <CardContent className="pt-6">
                <p className="text-center text-slate-500 dark:text-slate-400">Colis non trouvé</p>
              </CardContent>
            </Card>
          </main>
        )
      }

      return (
        <main className="px-4 lg:px-8 py-6 space-y-6">
          <div className="flex items-center gap-3 mb-6">
            <Button variant="outline" size="sm" onClick={() => setActiveNav("Colis")}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Retour
            </Button>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Détails du Colis #{selectedOrder.id}</h1>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Colonne gauche - Infos principales */}
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Informations Générales</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm text-slate-600 dark:text-slate-400">Numéro de colis</Label>
                      <p className="font-semibold text-slate-900 dark:text-white">#{selectedOrder.id}</p>
                    </div>
                    <div>
                      <Label className="text-sm text-slate-600 dark:text-slate-400">Statut</Label>
                      <Badge className={`mt-1 ${statusTone[selectedOrder.status] || "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200"}`}>
                        {statusLabels[selectedOrder.status] || selectedOrder.status}
                      </Badge>
                    </div>
                    <div>
                      <Label className="text-sm text-slate-600 dark:text-slate-400">Frais de livraison</Label>
                      <p className="font-semibold text-slate-900 dark:text-white">{selectedOrder.delivery_fee} MAD</p>
                    </div>
                    <div>
                      <Label className="text-sm text-slate-600 dark:text-slate-400">Date de création</Label>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {new Date(selectedOrder.created_at).toLocaleDateString('fr-FR', {
                          day: '2-digit',
                          month: 'long',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Adresses</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label className="text-sm text-slate-600 dark:text-slate-400">Adresse de ramassage</Label>
                    <p className="font-medium text-slate-900 dark:text-white mt-2">{selectedOrder.pickup_address}</p>
                  </div>
                  <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
                    <Label className="text-sm text-slate-600 dark:text-slate-400">Adresse de livraison</Label>
                    <p className="font-medium text-slate-900 dark:text-white mt-2">{selectedOrder.delivery_address}</p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Description du colis</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-slate-700 dark:text-slate-300">{selectedOrder.package_description}</p>
                </CardContent>
              </Card>
            </div>

            {/* Colonne droite - Infos client et livreur */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Client</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <Label className="text-sm text-slate-600 dark:text-slate-400">Nom</Label>
                    <p className="font-semibold text-slate-900 dark:text-white">{selectedOrder.client_name}</p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Livreur</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <Label className="text-sm text-slate-600 dark:text-slate-400">Nom</Label>
                    <p className="font-semibold text-slate-900 dark:text-white">{selectedOrder.driver_name || "Non assigné"}</p>
                  </div>
                  {selectedOrder.driver_phone && (
                    <div>
                      <Label className="text-sm text-slate-600 dark:text-slate-400">Téléphone</Label>
                      <p className="font-semibold text-slate-900 dark:text-white">{selectedOrder.driver_phone}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {selectedOrder.tracking_code && (
                <Card>
                  <CardHeader>
                    <CardTitle>Suivi</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Label className="text-sm text-slate-600 dark:text-slate-400">Code de suivi</Label>
                    <p className="font-semibold text-slate-900 dark:text-white">{selectedOrder.tracking_code}</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>

          <div className="flex gap-2">
            <Button onClick={() => setActiveNav(`Éditer Colis #${selectedOrder.id}`)} className="bg-blue-600 hover:bg-blue-700">
              Éditer
            </Button>
            <Button variant="outline" onClick={() => setActiveNav("Colis")}>
              Fermer
            </Button>
          </div>
        </main>
      )
    }

    // Section Éditer le Colis
    if (activeNav.startsWith("Éditer Colis #")) {
      const coliId = parseInt(activeNav.split("#")[1])
      const selectedOrder = orders.find(o => o.id === coliId)

      if (!selectedOrder) {
        return (
          <main className="px-4 lg:px-8 py-6 space-y-6">
            <div className="flex items-center gap-3">
              <Button variant="outline" size="sm" onClick={() => setActiveNav("Colis")}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Retour
              </Button>
            </div>
            <Card>
              <CardContent className="pt-6">
                <p className="text-center text-slate-500 dark:text-slate-400">Colis non trouvé</p>
              </CardContent>
            </Card>
          </main>
        )
      }

      const handleEditChange = (field: string, value: string | number) => {
        setEditFormData((prev: Record<string, unknown>) => ({
          ...prev,
          [field]: value
        }))
      }

      const handleSaveChanges = async () => {
        try {
          const response = await fetch(`/api/orders/${selectedOrder.id}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(editFormData)
          })

          if (response.ok) {
            // Mettre à jour la liste des commandes
            const updatedOrders = orders.map(order =>
              order.id === selectedOrder.id
                ? { ...order, ...editFormData }
                : order
            )
            setOrders(updatedOrders)
            setActiveNav("Colis")
          } else {
            alert("Erreur lors de l'enregistrement")
          }
        } catch (error) {
          console.error("Erreur:", error)
          alert("Erreur lors de l'enregistrement")
        }
      }

      if (!editFormData) {
        return (
          <main className="px-4 lg:px-8 py-6 space-y-6">
            <div className="flex items-center gap-3">
              <Button variant="outline" size="sm" onClick={() => setActiveNav("Colis")}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Retour
              </Button>
            </div>
            <Card>
              <CardContent className="pt-6">
                <p className="text-center text-slate-500 dark:text-slate-400">Chargement du formulaire...</p>
              </CardContent>
            </Card>
          </main>
        )
      }

      return (
        <main className="px-4 lg:px-8 py-6 space-y-6">
          <div className="flex items-center gap-3 mb-6">
            <Button variant="outline" size="sm" onClick={() => setActiveNav("Colis")}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Retour
            </Button>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Éditer le Colis #{selectedOrder.id}</h1>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Modifier les informations</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="client_name">Nom du client</Label>
                  <Input
                    id="client_name"
                    value={editFormData.client_name}
                    onChange={(e) => handleEditChange('client_name', e.target.value)}
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label htmlFor="delivery_fee">Frais de livraison (MAD)</Label>
                  <Input
                    id="delivery_fee"
                    type="number"
                    value={editFormData.delivery_fee}
                    onChange={(e) => handleEditChange('delivery_fee', parseFloat(e.target.value))}
                    className="mt-2"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="pickup_address">Adresse de ramassage</Label>
                <Input
                  id="pickup_address"
                  value={editFormData.pickup_address}
                  onChange={(e) => handleEditChange('pickup_address', e.target.value)}
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="delivery_address">Adresse de livraison</Label>
                <Input
                  id="delivery_address"
                  value={editFormData.delivery_address}
                  onChange={(e) => handleEditChange('delivery_address', e.target.value)}
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="package_description">Description du colis</Label>
                <Textarea
                  id="package_description"
                  value={editFormData.package_description}
                  onChange={(e) => handleEditChange('package_description', e.target.value)}
                  className="mt-2"
                  rows={4}
                />
              </div>

              <div>
                <Label htmlFor="status">Statut</Label>
                <select
                  id="status"
                  value={editFormData.status}
                  onChange={(e) => handleEditChange('status', e.target.value)}
                  className="w-full mt-2 px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950"
                >
                  <option value="pending">En attente</option>
                  <option value="assigned">Assigné</option>
                  <option value="picked_up">Récupéré</option>
                  <option value="in_transit">En transit</option>
                  <option value="delivered">Livré</option>
                  <option value="cancelled">Annulé</option>
                </select>
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-2">
            <Button className="bg-blue-600 hover:bg-blue-700" onClick={handleSaveChanges}>
              Enregistrer les modifications
            </Button>
            <Button variant="outline" onClick={() => setActiveNav("Colis")}>
              Annuler
            </Button>
          </div>
        </main>
      )
    }

    // Section Clients
    if (activeNav === "Clients") {
      return (
        <main className="px-4 lg:px-8 py-6 space-y-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Statistiques Clients</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">Analysez en détail les performances par clients.</p>
          </div>

          <div className="space-y-6">
            <div className="flex items-center justify-between gap-3">
              <select
                className="px-4 py-2 bg-slate-800 text-white border border-slate-700 rounded-lg text-sm"
                value={clientFilter}
                onChange={(e) => setClientFilter(e.target.value)}
              >
                <option>Tous les clients</option>
                <option>Clients actifs</option>
                <option>Clients inactifs</option>
                <option>Nouveaux clients</option>
              </select>
              <div className="flex items-center gap-2 px-3 py-2 bg-slate-800 text-white border border-slate-700 rounded-lg text-sm">
                <input type="date" className="bg-transparent border-none text-white text-sm" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-slate-950 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">Total clients</p>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white">
                      {clientFilter === "Tous les clients" ? stats.totalClients :
                        clientFilter === "Clients actifs" ? Math.round(stats.totalClients * 0.75) :
                          clientFilter === "Clients inactifs" ? Math.round(stats.totalClients * 0.25) :
                            Math.round(stats.totalClients * 0.10)}
                    </p>
                    <div className="flex items-center gap-1 text-xs text-blue-600">
                      <Users className="h-3 w-3" />
                      <span>{clientFilter === "Tous les clients" ? "Clients enregistrés" : `Filtre: ${clientFilter}`}</span>
                    </div>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-blue-50 dark:bg-slate-800 flex items-center justify-center">
                    <Users className="h-5 w-5 text-blue-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-950 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">Colis envoyés</p>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white">
                      {clientFilter === "Tous les clients" ? stats.totalOrders :
                        clientFilter === "Clients actifs" ? Math.round(stats.totalOrders * 0.85) :
                          clientFilter === "Clients inactifs" ? 0 :
                            Math.round(stats.totalOrders * 0.05)}
                    </p>
                    <div className="flex items-center gap-1 text-xs text-emerald-600">
                      <Package className="h-3 w-3" />
                      <span>Total commandes</span>
                    </div>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-emerald-50 flex items-center justify-center">
                    <Package className="h-5 w-5 text-emerald-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-950 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">Revenu total</p>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white">
                      {clientFilter === "Tous les clients" ? stats.todayRevenue :
                        clientFilter === "Clients actifs" ? Math.round(stats.todayRevenue * 0.9) :
                          0} MAD
                    </p>
                    <div className="flex items-center gap-1 text-xs text-purple-600">
                      <CreditCard className="h-3 w-3" />
                      <span>Chiffre d'affaires</span>
                    </div>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-purple-50 flex items-center justify-center">
                    <CreditCard className="h-5 w-5 text-purple-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-950 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">Pourcentage</p>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white">
                      {clientFilter === "Tous les clients" ? "100%" :
                        clientFilter === "Clients actifs" ? "75%" :
                          clientFilter === "Clients inactifs" ? "25%" :
                            "10%"}
                    </p>
                    <div className="flex items-center gap-1 text-xs text-amber-600">
                      <TrendingUp className="h-3 w-3" />
                      <span>Du total</span>
                    </div>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-amber-50 flex items-center justify-center">
                    <TrendingUp className="h-5 w-5 text-amber-600" />
                  </div>
                </div>
              </div>
            </div>

            <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
              <CardHeader className="pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                      <Users className="h-5 w-5 text-blue-600" />
                      Top Clients - Classement par volume
                    </CardTitle>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Clients avec le plus grand nombre de colis</p>
                  </div>
                  <select className="px-3 py-1.5 bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800 rounded-lg text-sm shadow-sm">
                    <option>Ce mois</option>
                    <option>Dernier mois</option>
                    <option>Cette année</option>
                  </select>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800">
                      <TableHead className="text-slate-600 dark:text-slate-400">#</TableHead>
                      <TableHead className="text-slate-600 dark:text-slate-400">CLIENT</TableHead>
                      <TableHead className="text-slate-600 dark:text-slate-400">COLIS ENVOYÉS</TableHead>
                      <TableHead className="text-slate-600 dark:text-slate-400">COLIS LIVRÉS</TableHead>
                      <TableHead className="text-slate-600 dark:text-slate-400 text-right">REVENU (MAD)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[
                      { name: "Mohammed Alami", sent: 245, delivered: 235, revenue: 24500 },
                      { name: "Fatima Zahra", sent: 198, delivered: 190, revenue: 19800 },
                      { name: "Omar Bennani", sent: 167, delivered: 158, revenue: 16700 },
                      { name: "Aisha Idrissi", sent: 134, delivered: 128, revenue: 13400 },
                      { name: "Youssef Tazi", sent: 112, delivered: 105, revenue: 11200 },
                    ].map((client, idx) => (
                      <TableRow key={client.name} className="border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800">
                        <TableCell className="text-slate-500 dark:text-slate-400">{idx + 1}</TableCell>
                        <TableCell className="text-slate-900 dark:text-white font-medium">{client.name}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Package className="h-4 w-4 text-blue-600" />
                            <span className="text-slate-900 dark:text-white">{client.sent}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <ShieldCheck className="h-4 w-4 text-emerald-600" />
                            <span className="text-emerald-600">{client.delivered}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right text-slate-900 dark:text-white font-semibold">
                          {client.revenue.toLocaleString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </main>
      )
    }

    if (activeNav === "Zones") {
      return (
        <main className="px-4 lg:px-8 py-6 space-y-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Statistiques Zones</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">Analysez en détail les performances par zones.</p>
          </div>

          <div className="space-y-6">
            <div className="flex items-center justify-between gap-3">
              <select className="px-4 py-2 bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800 rounded-lg text-sm shadow-sm">
                <option>Toutes les zones</option>
                <option>Casablanca</option>
                <option>Rabat</option>
                <option>Marrakech</option>
                <option>Fès</option>
              </select>
              <div className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800 rounded-lg text-sm shadow-sm">
                <input type="date" className="bg-transparent border-none text-slate-900 dark:text-white text-sm" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-slate-950 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">Nombre total de colis</p>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white">{Math.round(stats.totalOrders * 0.4)}</p>
                    <div className="flex items-center gap-1 text-xs text-blue-600">
                      <MapPin className="h-3 w-3" />
                      <span>Zone Casablanca</span>
                    </div>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-blue-50 dark:bg-slate-800 flex items-center justify-center">
                    <MapPin className="h-5 w-5 text-blue-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-950 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">Colis livrés</p>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white">{Math.round(stats.completedOrders * 0.4)}</p>
                    <div className="flex items-center gap-1 text-xs text-emerald-600">
                      <ShieldCheck className="h-3 w-3" />
                      <span>Taux de succès 92%</span>
                    </div>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-emerald-50 flex items-center justify-center">
                    <ShieldCheck className="h-5 w-5 text-emerald-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-950 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">Colis ramassés</p>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white">{Math.round(statusCounts.picked_up * 0.4)}</p>
                    <div className="flex items-center gap-1 text-xs text-purple-600">
                      <Package className="h-3 w-3" />
                      <span>En cours de traitement</span>
                    </div>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-purple-50 flex items-center justify-center">
                    <Package className="h-5 w-5 text-purple-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-950 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">Colis refusés</p>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white">{Math.round(statusCounts.cancelled * 0.4)}</p>
                    <div className="flex items-center gap-1 text-xs text-rose-600">
                      <AlertTriangle className="h-3 w-3" />
                      <span>Nécessite attention</span>
                    </div>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-rose-50 flex items-center justify-center">
                    <AlertTriangle className="h-5 w-5 text-rose-600" />
                  </div>
                </div>
              </div>
            </div>

            <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold text-slate-900 dark:text-white">Dépenses par Catégorie</CardTitle>
                <p className="text-sm text-slate-600 dark:text-slate-400">Répartition des coûts par zone</p>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                  <MapPin className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>Aucune dépense trouvée pour cette période</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      )
    }

    if (activeNav === "Livreurs") {
      return (
        <main className="px-4 lg:px-8 py-6 space-y-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Statistiques Livreurs</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">Analysez en détail les performances des livreurs.</p>
          </div>

          <div className="space-y-6">
            <div className="flex items-center justify-between gap-3">
              <select className="px-4 py-2 bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800 rounded-lg text-sm shadow-sm">
                <option>Tous les livreurs</option>
                <option>Livreurs actifs</option>
                <option>Livreurs inactifs</option>
              </select>
              <div className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800 rounded-lg text-sm shadow-sm">
                <input type="date" className="bg-transparent border-none text-slate-900 dark:text-white text-sm" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-slate-950 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">Nombre total de colis</p>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white">{stats.totalOrders}</p>
                    <div className="flex items-center gap-1 text-xs text-blue-600">
                      <Package className="h-3 w-3" />
                      <span>Tous les livreurs</span>
                    </div>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-blue-50 dark:bg-slate-800 flex items-center justify-center">
                    <Package className="h-5 w-5 text-blue-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-950 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">Colis livrés</p>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white">{stats.completedOrders}</p>
                    <div className="flex items-center gap-1 text-xs text-emerald-600">
                      <ShieldCheck className="h-3 w-3" />
                      <span>Succès de livraison</span>
                    </div>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-emerald-50 flex items-center justify-center">
                    <ShieldCheck className="h-5 w-5 text-emerald-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-950 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">Colis refusés</p>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white">{statusCounts.cancelled}</p>
                    <div className="flex items-center gap-1 text-xs text-rose-600">
                      <AlertTriangle className="h-3 w-3" />
                      <span>Retours clients</span>
                    </div>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-rose-50 flex items-center justify-center">
                    <AlertTriangle className="h-5 w-5 text-rose-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-950 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">Colis ramassés</p>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white">{statusCounts.picked_up}</p>
                    <div className="flex items-center gap-1 text-xs text-purple-600">
                      <Package className="h-3 w-3" />
                      <span>En cours</span>
                    </div>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-purple-50 flex items-center justify-center">
                    <Package className="h-5 w-5 text-purple-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-950 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">Colis en cours</p>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white">{statusCounts.in_transit}</p>
                    <div className="flex items-center gap-1 text-xs text-pink-600">
                      <Truck className="h-3 w-3" />
                      <span>En livraison</span>
                    </div>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-pink-50 flex items-center justify-center">
                    <Truck className="h-5 w-5 text-pink-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-950 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">Colis retournés</p>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white">{Math.round(statusCounts.cancelled * 0.6)}</p>
                    <div className="flex items-center gap-1 text-xs text-indigo-600">
                      <ArrowLeft className="h-3 w-3" />
                      <span>Retour agence</span>
                    </div>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-indigo-50 flex items-center justify-center">
                    <ArrowLeft className="h-5 w-5 text-indigo-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-950 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">Total payé</p>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white">{stats.todayRevenue} MAD</p>
                    <div className="flex items-center gap-1 text-xs text-amber-600">
                      <CreditCard className="h-3 w-3" />
                      <span>Commission livreurs</span>
                    </div>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-amber-50 flex items-center justify-center">
                    <CreditCard className="h-5 w-5 text-amber-600" />
                  </div>
                </div>
              </div>
            </div>

            <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
              <CardHeader className="pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                      <Truck className="h-5 w-5 text-emerald-600" />
                      Livreurs - Performance des livreurs
                    </CardTitle>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Classement par taux de livraison et retours</p>
                  </div>
                  <select className="px-3 py-1.5 bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800 rounded-lg text-sm shadow-sm">
                    <option>Tous les livreurs</option>
                    <option>Top performers</option>
                    <option>Nécessite amélioration</option>
                  </select>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800">
                      <TableHead className="text-slate-600 dark:text-slate-400">#</TableHead>
                      <TableHead className="text-slate-600 dark:text-slate-400">LIVREUR</TableHead>
                      <TableHead className="text-slate-600 dark:text-slate-400">TAUX DE LIVRAISON</TableHead>
                      <TableHead className="text-slate-600 dark:text-slate-400">TAUX DE RETOUR</TableHead>
                      <TableHead className="text-slate-600 dark:text-slate-400 text-right">COMMISSION (MAD)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[
                      { name: "Mohammed Alami", delivery: 96, return: 4, commission: 2450 },
                      { name: "Youssef Bennani", delivery: 93, return: 7, commission: 2120 },
                      { name: "Rachid Tazi", delivery: 91, return: 9, commission: 1980 },
                      { name: "Hassan Idrissi", delivery: 88, return: 12, commission: 1750 },
                      { name: "Karim Fassi", delivery: 85, return: 15, commission: 1540 },
                    ].map((driver, idx) => (
                      <TableRow key={driver.name} className="border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800">
                        <TableCell className="text-slate-500 dark:text-slate-400">{idx + 1}</TableCell>
                        <TableCell className="text-slate-900 dark:text-white font-medium">{driver.name}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-32 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                              <div className="h-full bg-emerald-500" style={{ width: `${driver.delivery}%` }} />
                            </div>
                            <span className="text-emerald-600 text-sm font-medium">{driver.delivery}%</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-24 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                              <div className="h-full bg-rose-500" style={{ width: `${driver.return}%` }} />
                            </div>
                            <span className="text-rose-600 text-sm font-medium">{driver.return}%</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right text-slate-900 dark:text-white font-semibold">
                          {driver.commission.toLocaleString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </main>
      )
    }

    if (activeNav === "Villes") {
      return (
        <main className="px-4 lg:px-8 py-6 space-y-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Statistiques Villes</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">Analysez en détail les performances par villes.</p>
          </div>

          <div className="space-y-6">
            <div className="flex items-center justify-between gap-3">
              <select className="px-4 py-2 bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800 rounded-lg text-sm shadow-sm">
                <option>Toutes les villes</option>
                <option>Casablanca</option>
                <option>Rabat</option>
                <option>Tanger</option>
                <option>Marrakech</option>
                <option>Fès</option>
              </select>
              <div className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800 rounded-lg text-sm shadow-sm">
                <input type="date" className="bg-transparent border-none text-slate-900 dark:text-white text-sm" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {[
                { label: "Nombre total de colis", value: stats.totalOrders, icon: Package, color: "blue" },
                { label: "Colis livrés", value: stats.completedOrders, icon: ShieldCheck, color: "emerald" },
                {
                  label: "Colis en attente de ramassage",
                  value: statusCounts.pending,
                  icon: Clock,
                  color: "amber",
                },
                { label: "Colis refusés", value: statusCounts.cancelled, icon: AlertTriangle, color: "rose" },
                { label: "Nouveaux colis", value: statusCounts.assigned, icon: Plus, color: "purple" },
                { label: "Colis ramassés", value: statusCounts.picked_up, icon: Package, color: "blue" },
                { label: "Colis expédiés", value: statusCounts.in_transit, icon: Truck, color: "cyan" },
                { label: "Colis reçus par hub", value: Math.round(stats.completedOrders * 0.3), icon: MapPin, color: "indigo" },
                { label: "Colis en cours", value: ongoingCount, icon: Truck, color: "pink" },
                { label: "Colis retournés", value: Math.round(statusCounts.cancelled * 0.7), icon: ArrowLeft, color: "orange" },
                { label: "Produit en stock", value: Math.round(stats.totalOrders * 0.1), icon: Package, color: "teal" },
                { label: "Colis de stock", value: Math.round(stats.totalOrders * 0.05), icon: Package, color: "cyan" },
              ].map((item) => {
                const Icon = item.icon
                const colorMap: Record<string, { bg: string; text: string; icon: string }> = {
                  blue: { bg: "bg-blue-50 dark:bg-slate-800", text: "text-blue-600", icon: "text-blue-600" },
                  emerald: { bg: "bg-emerald-50", text: "text-emerald-600", icon: "text-emerald-600" },
                  amber: { bg: "bg-amber-50", text: "text-amber-600", icon: "text-amber-600" },
                  rose: { bg: "bg-rose-50", text: "text-rose-600", icon: "text-rose-600" },
                  purple: { bg: "bg-purple-50", text: "text-purple-600", icon: "text-purple-600" },
                  cyan: { bg: "bg-cyan-50", text: "text-cyan-600", icon: "text-cyan-600" },
                  indigo: { bg: "bg-indigo-50", text: "text-indigo-600", icon: "text-indigo-600" },
                  pink: { bg: "bg-pink-50", text: "text-pink-600", icon: "text-pink-600" },
                  orange: { bg: "bg-orange-50", text: "text-orange-600", icon: "text-orange-600" },
                  teal: { bg: "bg-teal-50", text: "text-teal-600", icon: "text-teal-600" },
                }
                const colors = colorMap[item.color] || colorMap.blue
                return (
                  <div
                    key={item.label}
                    className="bg-white dark:bg-slate-950 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm"
                  >
                    <div className="flex items-start justify-between">
                      <div className="space-y-2">
                        <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">{item.label}</p>
                        <p className="text-3xl font-bold text-slate-900 dark:text-white">{item.value}</p>
                        <div className={`flex items-center gap-1 text-xs ${colors.text}`}>
                          <TrendingUp className="h-3 w-3" />
                          <span>+{Math.round(Math.random() * 20)}% variation</span>
                        </div>
                      </div>
                      <div className={`h-10 w-10 rounded-xl ${colors.bg} flex items-center justify-center`}>
                        <Icon className={`h-5 w-5 ${colors.icon}`} />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold text-slate-900 dark:text-white">Profit Net Global</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-slate-900 dark:text-white">
                  <p className="text-4xl font-bold">{stats.todayRevenue} MAD</p>
                  <div className="flex items-center gap-1 text-emerald-600 text-sm mt-1">
                    <TrendingUp className="h-4 w-4" />
                    <span>+10% Vs période précédente</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
              <CardHeader className="pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-blue-600" />
                    Meilleures Villes
                  </CardTitle>
                  <select className="px-3 py-1.5 bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800 rounded-lg text-sm shadow-sm">
                    <option>Filtrer par Client</option>
                    <option>Tous les clients</option>
                    <option>Top performers</option>
                  </select>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800">
                      <TableHead className="text-slate-600 dark:text-slate-400">#</TableHead>
                      <TableHead className="text-slate-600 dark:text-slate-400">VILLE</TableHead>
                      <TableHead className="text-slate-600 dark:text-slate-400">TAUX DE LIVRAISON</TableHead>
                      <TableHead className="text-slate-600 dark:text-slate-400">LIVRAISONS</TableHead>
                      <TableHead className="text-slate-600 dark:text-slate-400 text-right">REVENU (MAD)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[
                      { name: "Casablanca", rate: 94, deliveries: 1240, revenue: 186000 },
                      { name: "Rabat", rate: 92, deliveries: 980, revenue: 147000 },
                      { name: "Marrakech", rate: 89, deliveries: 756, revenue: 113400 },
                      { name: "Tanger", rate: 87, deliveries: 643, revenue: 96450 },
                      { name: "Fès", rate: 85, deliveries: 521, revenue: 78150 },
                    ].map((city, idx) => (
                      <TableRow key={city.name} className="border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800">
                        <TableCell className="text-slate-500 dark:text-slate-400">{idx + 1}</TableCell>
                        <TableCell className="text-slate-900 dark:text-white font-medium">{city.name}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-32 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                              <div className="h-full bg-emerald-500" style={{ width: `${city.rate}%` }} />
                            </div>
                            <span className="text-emerald-600 text-sm font-medium">{city.rate}%</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-slate-700 dark:text-slate-300">{city.deliveries}</TableCell>
                        <TableCell className="text-right text-slate-900 dark:text-white font-semibold">
                          {city.revenue.toLocaleString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </main>
      )
    }

    if (activeNav === "Agences") {
      return (
        <main className="px-4 lg:px-8 py-6 space-y-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Statistiques Agences</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">Analysez en détail les performances des agences.</p>
          </div>

          <div className="space-y-6">
            <div className="flex items-center justify-between gap-3">
              <select className="px-4 py-2 bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800 rounded-lg text-sm shadow-sm">
                <option>Toutes les agences</option>
                <option>Agence Casablanca</option>
                <option>Agence Rabat</option>
                <option>Agence Marrakech</option>
              </select>
              <div className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800 rounded-lg text-sm shadow-sm">
                <input type="date" className="bg-transparent border-none text-slate-900 dark:text-white text-sm" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-slate-950 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">Colis traités</p>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white">{stats.totalOrders}</p>
                    <div className="flex items-center gap-1 text-xs text-blue-600">
                      <Package className="h-3 w-3" />
                      <span>Total processé</span>
                    </div>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-blue-50 dark:bg-slate-800 flex items-center justify-center">
                    <Package className="h-5 w-5 text-blue-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-950 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">Colis expédiés</p>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white">{stats.completedOrders}</p>
                    <div className="flex items-center gap-1 text-xs text-emerald-600">
                      <Truck className="h-3 w-3" />
                      <span>Envoyés aux clients</span>
                    </div>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-emerald-50 flex items-center justify-center">
                    <Truck className="h-5 w-5 text-emerald-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-950 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">Agents actifs</p>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white">{Math.round(stats.activeDrivers * 0.4)}</p>
                    <div className="flex items-center gap-1 text-xs text-purple-600">
                      <Users className="h-3 w-3" />
                      <span>Personnel agence</span>
                    </div>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-purple-50 flex items-center justify-center">
                    <Users className="h-5 w-5 text-purple-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-950 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">Revenus agence</p>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white">{Math.round(stats.todayRevenue * 0.6)} MAD</p>
                    <div className="flex items-center gap-1 text-xs text-amber-600">
                      <CreditCard className="h-3 w-3" />
                      <span>Ce mois</span>
                    </div>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-amber-50 flex items-center justify-center">
                    <CreditCard className="h-5 w-5 text-amber-600" />
                  </div>
                </div>
              </div>
            </div>

            <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
              <CardHeader className="pb-3 border-b border-slate-200 dark:border-slate-800">
                <CardTitle className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-blue-600" />
                  Performance des Agences
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800">
                      <TableHead className="text-slate-600 dark:text-slate-400">#</TableHead>
                      <TableHead className="text-slate-600 dark:text-slate-400">AGENCE</TableHead>
                      <TableHead className="text-slate-600 dark:text-slate-400">COLIS TRAITÉS</TableHead>
                      <TableHead className="text-slate-600 dark:text-slate-400">AGENTS</TableHead>
                      <TableHead className="text-slate-600 dark:text-slate-400 text-right">REVENUS (MAD)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[
                      { name: "Agence Casablanca", packages: 1456, agents: 12, revenue: 218400 },
                      { name: "Agence Rabat", packages: 1124, agents: 9, revenue: 168600 },
                      { name: "Agence Marrakech", packages: 892, agents: 7, revenue: 133800 },
                      { name: "Agence Tanger", packages: 723, agents: 6, revenue: 108450 },
                    ].map((agency, idx) => (
                      <TableRow key={agency.name} className="border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800">
                        <TableCell className="text-slate-500 dark:text-slate-400">{idx + 1}</TableCell>
                        <TableCell className="text-slate-900 dark:text-white font-medium">{agency.name}</TableCell>
                        <TableCell className="text-slate-700 dark:text-slate-300">{agency.packages}</TableCell>
                        <TableCell className="text-slate-700 dark:text-slate-300">{agency.agents}</TableCell>
                        <TableCell className="text-right text-slate-900 dark:text-white font-semibold">
                          {agency.revenue.toLocaleString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </main>
      )
    }

    if (activeNav === "Agents") {
      return (
        <main className="px-4 lg:px-8 py-6 space-y-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Statistiques Agents</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">Analysez en détail les performances des agents.</p>
          </div>

          <div className="space-y-6">
            <div className="flex items-center justify-between gap-3">
              <select className="px-4 py-2 bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800 rounded-lg text-sm shadow-sm">
                <option>Tous les agents</option>
                <option>Agents actifs</option>
                <option>Agents inactifs</option>
              </select>
              <div className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800 rounded-lg text-sm shadow-sm">
                <input type="date" className="bg-transparent border-none text-slate-900 dark:text-white text-sm" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-slate-950 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">Agents actifs</p>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white">{Math.round(stats.activeDrivers * 0.3)}</p>
                    <div className="flex items-center gap-1 text-xs text-blue-600">
                      <Users className="h-3 w-3" />
                      <span>Personnel opérationnel</span>
                    </div>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-blue-50 dark:bg-slate-800 flex items-center justify-center">
                    <Users className="h-5 w-5 text-blue-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-950 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">Colis scannés</p>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white">{stats.totalOrders}</p>
                    <div className="flex items-center gap-1 text-xs text-emerald-600">
                      <Package className="h-3 w-3" />
                      <span>Entrées/sorties agences</span>
                    </div>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-emerald-50 flex items-center justify-center">
                    <Package className="h-5 w-5 text-emerald-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-950 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">Factures créées</p>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white">{Math.round(stats.totalOrders * 0.8)}</p>
                    <div className="flex items-center gap-1 text-xs text-purple-600">
                      <FileText className="h-3 w-3" />
                      <span>Facturation clients</span>
                    </div>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-purple-50 flex items-center justify-center">
                    <FileText className="h-5 w-5 text-purple-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-950 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">Paiements validés</p>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white">{Math.round(stats.todayRevenue * 0.75)} MAD</p>
                    <div className="flex items-center gap-1 text-xs text-amber-600">
                      <CreditCard className="h-3 w-3" />
                      <span>Encaissements</span>
                    </div>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-amber-50 flex items-center justify-center">
                    <CreditCard className="h-5 w-5 text-amber-600" />
                  </div>
                </div>
              </div>
            </div>

            <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
              <CardHeader className="pb-3 border-b border-slate-200 dark:border-slate-800">
                <CardTitle className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Users className="h-5 w-5 text-blue-600" />
                  Performance des Agents
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800">
                      <TableHead className="text-slate-600 dark:text-slate-400">#</TableHead>
                      <TableHead className="text-slate-600 dark:text-slate-400">AGENT</TableHead>
                      <TableHead className="text-slate-600 dark:text-slate-400">AGENCE</TableHead>
                      <TableHead className="text-slate-600 dark:text-slate-400">COLIS TRAITÉS</TableHead>
                      <TableHead className="text-slate-600 dark:text-slate-400">FACTURES</TableHead>
                      <TableHead className="text-slate-600 dark:text-slate-400 text-right">PAIEMENTS (MAD)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[
                      { name: "Fatima Zahra", agency: "Casa", packages: 342, invoices: 289, payments: 43350 },
                      { name: "Aziz Amrani", agency: "Rabat", packages: 298, invoices: 256, payments: 38400 },
                      { name: "Salma Benjelloun", agency: "Marrakech", packages: 267, invoices: 234, payments: 35100 },
                      { name: "Omar Filali", agency: "Tanger", packages: 223, invoices: 198, payments: 29700 },
                      { name: "Nadia Squalli", agency: "Fès", packages: 189, invoices: 167, payments: 25050 },
                    ].map((agent, idx) => (
                      <TableRow key={agent.name} className="border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800">
                        <TableCell className="text-slate-500 dark:text-slate-400">{idx + 1}</TableCell>
                        <TableCell className="text-slate-900 dark:text-white font-medium">{agent.name}</TableCell>
                        <TableCell className="text-slate-700 dark:text-slate-300">{agent.agency}</TableCell>
                        <TableCell className="text-slate-700 dark:text-slate-300">{agent.packages}</TableCell>
                        <TableCell className="text-slate-700 dark:text-slate-300">{agent.invoices}</TableCell>
                        <TableCell className="text-right text-slate-900 dark:text-white font-semibold">
                          {agent.payments.toLocaleString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </main>
      )
    }

    if (activeNav === "Colis à retourné") {
      return (
        <main className="px-4 lg:px-8 py-6 space-y-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Colis à retourné</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">Gérez les colis devant être retournés</p>
          </div>

          {/* Barre de filtres */}
          <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
            <CardContent className="p-4">
              <div className="flex flex-col gap-4">
                {/* Première ligne - Recherche et filtres */}
                <div className="flex flex-col lg:flex-row gap-3 items-start lg:items-center">
                  <div className="flex-1 relative w-full">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500" />
                    <Input
                      placeholder="Recherche Globale (Nom, Tél...)"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                    />
                  </div>
                  <div className="relative w-full lg:w-64">
                    <Input
                      placeholder="Numéro de suivi..."
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value)}
                      className="bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-slate-600 dark:text-slate-400 whitespace-nowrap">Lignes:</span>
                    <select
                      value={rowsPerPage}
                      onChange={(e) => setRowsPerPage(e.target.value)}
                      className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm min-w-[70px]"
                    >
                      <option>10</option>
                      <option>25</option>
                      <option>50</option>
                      <option>100</option>
                    </select>
                  </div>
                </div>

                {/* Deuxième ligne - Dropdowns de filtres */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <select className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-slate-700 dark:text-slate-300">
                    <option>Tous les statuts</option>
                    <option>En attente</option>
                    <option>En cours</option>
                    <option>Retourné</option>
                  </select>
                  <select className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-slate-700 dark:text-slate-300">
                    <option>Tous les Etats</option>
                    <option>Nouveau</option>
                    <option>En transit</option>
                    <option>Livré</option>
                  </select>
                  <select className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-slate-700 dark:text-slate-300">
                    <option>Tous les clients</option>
                    <option>Client A</option>
                    <option>Client B</option>
                    <option>Client C</option>
                  </select>
                  <select className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-slate-700 dark:text-slate-300">
                    <option>Tous les types</option>
                    <option>Standard</option>
                    <option>Express</option>
                    <option>Fragile</option>
                  </select>
                </div>

                {/* Troisième ligne - Date, toggles et reset */}
                <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
                  <div className="flex flex-wrap items-center gap-3">
                    <Button variant="outline" className="gap-2 bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300">
                      <Clock className="h-4 w-4" />
                      Sélectionner une date
                    </Button>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-2 px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-slate-50 dark:bg-slate-900">
                        <ArrowLeft className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                        <span className="text-sm text-slate-600 dark:text-slate-400">Échange</span>
                        <input type="checkbox" className="ml-1 h-4 w-4" />
                      </div>

                      <div className="flex items-center gap-2 px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-slate-50 dark:bg-slate-900">
                        <CreditCard className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                        <span className="text-sm text-slate-600 dark:text-slate-400">Remboursement</span>
                        <input type="checkbox" className="ml-1 h-4 w-4" />
                      </div>
                    </div>
                  </div>

                  <Button className="bg-blue-600 hover:bg-blue-700 text-white gap-2">
                    <ArrowLeft className="h-4 w-4" />
                    Reset
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Table des colis */}
          <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800">
                    <TableHead className="text-slate-600 dark:text-slate-400">CODE</TableHead>
                    <TableHead className="text-slate-600 dark:text-slate-400">CLIENT</TableHead>
                    <TableHead className="text-slate-600 dark:text-slate-400">DESTINATAIRE</TableHead>
                    <TableHead className="text-slate-600 dark:text-slate-400">TÉLÉPHONE</TableHead>
                    <TableHead className="text-slate-600 dark:text-slate-400">VILLE</TableHead>
                    <TableHead className="text-slate-600 dark:text-slate-400">STATUT</TableHead>
                    <TableHead className="text-slate-600 dark:text-slate-400">TYPE</TableHead>
                    <TableHead className="text-slate-600 dark:text-slate-400">DATE</TableHead>
                    <TableHead className="text-slate-600 dark:text-slate-400 text-right">ACTIONS</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredOrders.slice(0, Number(rowsPerPage)).map((order) => (
                    <TableRow key={order.id} className="border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800">
                      <TableCell className="font-mono text-sm text-slate-900 dark:text-white">
                        TRK-{String(order.id).padStart(5, "0")}
                      </TableCell>
                      <TableCell className="text-slate-700 dark:text-slate-300">{order.client_name}</TableCell>
                      <TableCell className="text-slate-700 dark:text-slate-300">{order.client_name}</TableCell>
                      <TableCell className="text-slate-700 dark:text-slate-300">{order.driver_phone || "N/A"}</TableCell>
                      <TableCell className="text-slate-700 dark:text-slate-300">
                        {order.delivery_address.split(",").pop()?.trim() || "N/A"}
                      </TableCell>
                      <TableCell>
                        <Badge className={statusTone[order.status] || "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200"}>
                          {statusLabels[order.status] || order.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-slate-700 dark:text-slate-300">À retourner</TableCell>
                      <TableCell className="text-slate-600 dark:text-slate-400 text-sm">
                        {new Date(order.created_at).toLocaleDateString("fr-FR")}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" className="text-blue-600 hover:text-blue-700 hover:bg-blue-50">
                          Détails
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </main>
      )
    }

    // Bon de livraison
    if (activeNav === "Bon de livraison") {
      const deliveryNotes = [
        {
          id: "BL-2026-001",
          orderId: 1001,
          clientName: "Hassan Ahmad",
          pickupAddress: "123 Rue Mohammed V, Casablanca",
          deliveryAddress: "456 Avenue Hassan II, Rabat",
          driverName: "Mohamed Said",
          driverPhone: "+212612345678",
          weight: "2.5 kg",
          status: "picked_up",
          createdAt: new Date("2026-02-13 09:00:00"),
          signature: "H.Ahmad"
        },
        {
          id: "BL-2026-002",
          orderId: 1002,
          clientName: "Fatima El Mansouri",
          pickupAddress: "789 Boulevard Anfa, Casablanca",
          deliveryAddress: "321 Rue de l'Indépendance, Fez",
          driverName: "Ahmed Bennani",
          driverPhone: "+212698765432",
          weight: "1.2 kg",
          status: "in_transit",
          createdAt: new Date("2026-02-13 10:30:00"),
          signature: null
        },
        {
          id: "BL-2026-003",
          orderId: 1003,
          clientName: "Karim Brahim",
          pickupAddress: "654 Avenue Yacoub Mansour, Rabat",
          deliveryAddress: "987 Rue de la Paix, Tangier",
          driverName: "Mustafa Hassan",
          driverPhone: "+212722334455",
          weight: "3.8 kg",
          status: "delivered",
          createdAt: new Date("2026-02-12 14:15:00"),
          signature: "K.Brahim"
        }
      ]

      return (
        <main className="px-4 lg:px-8 py-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Bons de Livraison</h1>
              <p className="text-sm text-slate-600 dark:text-slate-400">Gérez les bons de livraison créés automatiquement</p>
            </div>
            <Button className="bg-blue-600 hover:bg-blue-700 flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Créer un nouveau bon
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-blue-600 text-sm font-semibold">Bons créés aujourd'hui</p>
                    <p className="text-3xl font-bold text-blue-900 mt-2">{deliveryNotes.filter(d => new Date(d.createdAt).toDateString() === new Date().toDateString()).length}</p>
                  </div>
                  <FileText className="h-8 w-8 text-blue-600 opacity-50" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-amber-50 to-amber-100 border-amber-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-amber-600 text-sm font-semibold">En transit</p>
                    <p className="text-3xl font-bold text-amber-900 mt-2">{deliveryNotes.filter(d => d.status === "in_transit").length}</p>
                  </div>
                  <Truck className="h-8 w-8 text-amber-600 opacity-50" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100 border-emerald-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-emerald-600 text-sm font-semibold">Livrés</p>
                    <p className="text-3xl font-bold text-emerald-900 mt-2">{deliveryNotes.filter(d => d.status === "delivered").length}</p>
                  </div>
                  <ShieldCheck className="h-8 w-8 text-emerald-600 opacity-50" />
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-semibold">Liste des bons de livraison</CardTitle>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Créés automatiquement lors du ramassage du colis</p>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
                    <TableHead className="font-semibold text-slate-700 dark:text-slate-300">Numéro</TableHead>
                    <TableHead className="font-semibold text-slate-700 dark:text-slate-300">Client</TableHead>
                    <TableHead className="font-semibold text-slate-700 dark:text-slate-300">Livreur</TableHead>
                    <TableHead className="font-semibold text-slate-700 dark:text-slate-300">Statut</TableHead>
                    <TableHead className="font-semibold text-slate-700 dark:text-slate-300">Date de création</TableHead>
                    <TableHead className="text-right font-semibold text-slate-700 dark:text-slate-300">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {deliveryNotes.map((note) => (
                    <TableRow key={note.id} className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800">
                      <TableCell className="font-semibold text-slate-900 dark:text-white">{note.id}</TableCell>
                      <TableCell className="text-slate-700 dark:text-slate-300">{note.clientName}</TableCell>
                      <TableCell className="text-slate-700 dark:text-slate-300">{note.driverName}</TableCell>
                      <TableCell>
                        <Badge className={statusTone[note.status] || "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"}>
                          {statusLabels[note.status] || note.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-slate-600 dark:text-slate-400 text-sm">
                        {new Date(note.createdAt).toLocaleDateString("fr-FR", {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                              </svg>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem className="cursor-pointer gap-2" onClick={() => setSelectedDeliveryNote(note)}>
                              <FileText className="h-4 w-4" />
                              Voir détails
                            </DropdownMenuItem>
                            <DropdownMenuItem className="cursor-pointer gap-2">
                              <Download className="h-4 w-4" />
                              Télécharger PDF
                            </DropdownMenuItem>
                            <DropdownMenuItem className="cursor-pointer gap-2">
                              <Plus className="h-4 w-4" />
                              Imprimer
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {selectedDeliveryNote && (
            <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div>
                  <CardTitle className="text-lg">Détails du bon {selectedDeliveryNote.id}</CardTitle>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setSelectedDeliveryNote(null)}>
                  ✕
                </Button>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <Label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase">Numéro de bon</Label>
                      <p className="font-semibold text-slate-900 dark:text-white mt-1">{selectedDeliveryNote.id}</p>
                    </div>
                    <div>
                      <Label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase">Commande</Label>
                      <p className="font-semibold text-slate-900 dark:text-white mt-1">#{selectedDeliveryNote.orderId}</p>
                    </div>
                    <div>
                      <Label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase">Client</Label>
                      <p className="font-semibold text-slate-900 dark:text-white mt-1">{selectedDeliveryNote.clientName}</p>
                    </div>
                    <div>
                      <Label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase">Poids</Label>
                      <p className="font-semibold text-slate-900 dark:text-white mt-1">{selectedDeliveryNote.weight}</p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <Label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase">Livreur</Label>
                      <p className="font-semibold text-slate-900 dark:text-white mt-1">{selectedDeliveryNote.driverName}</p>
                    </div>
                    <div>
                      <Label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase">Téléphone livreur</Label>
                      <p className="font-semibold text-slate-900 dark:text-white mt-1">{selectedDeliveryNote.driverPhone}</p>
                    </div>
                    <div>
                      <Label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase">Statut</Label>
                      <Badge className={statusTone[selectedDeliveryNote.status] + " mt-1"}>
                        {statusLabels[selectedDeliveryNote.status]}
                      </Badge>
                    </div>
                    <div>
                      <Label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase">Date création</Label>
                      <p className="font-semibold text-slate-900 dark:text-white mt-1">
                        {new Date(selectedDeliveryNote.createdAt).toLocaleDateString("fr-FR", {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-200 dark:border-slate-800 pt-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <Label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase block mb-2">Adresse de ramassage</Label>
                      <p className="text-slate-900 dark:text-white">{selectedDeliveryNote.pickupAddress}</p>
                    </div>
                    <div>
                      <Label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase block mb-2">Adresse de livraison</Label>
                      <p className="text-slate-900 dark:text-white">{selectedDeliveryNote.deliveryAddress}</p>
                    </div>
                  </div>
                </div>

                {selectedDeliveryNote.signature && (
                  <div className="border-t border-slate-200 dark:border-slate-800 pt-6">
                    <Label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase block mb-2">Signature du client</Label>
                    <p className="font-semibold text-slate-900 dark:text-white">{selectedDeliveryNote.signature}</p>
                    <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 mt-2">
                      ✓ Signé
                    </Badge>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </main>
      )
    }

    // Bon d'envoi
    if (activeNav === "Bon d'envoi") {
      return (
        <main className="px-4 lg:px-8 py-6 space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Bons d'envoi</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">Documents d'expédition pour les colis en transit</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-purple-600 text-sm font-semibold">Total en attente</p>
                    <p className="text-3xl font-bold text-purple-900 mt-2">12</p>
                  </div>
                  <Package className="h-8 w-8 text-purple-600 opacity-50" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-indigo-50 to-indigo-100 border-indigo-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-indigo-600 text-sm font-semibold">Validés ce mois</p>
                    <p className="text-3xl font-bold text-indigo-900 mt-2">45</p>
                  </div>
                  <ShieldCheck className="h-8 w-8 text-indigo-600 opacity-50" />
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
            <CardHeader>
              <CardTitle>Liste des bons d'envoi</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-slate-600 dark:text-slate-400">Les documents d'envoi seront affichés ici.</p>
            </CardContent>
          </Card>
        </main>
      )
    }

    // Bon de distribution
    if (activeNav === "Bon de distribution") {
      return (
        <main className="px-4 lg:px-8 py-6 space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Bons de distribution</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">Suivi des distributions par zone et agence</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="bg-gradient-to-br from-cyan-50 to-cyan-100 border-cyan-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-cyan-600 text-sm font-semibold">En cours</p>
                    <p className="text-3xl font-bold text-cyan-900 mt-2">8</p>
                  </div>
                  <ClipboardList className="h-8 w-8 text-cyan-600 opacity-50" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100 border-emerald-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-emerald-600 text-sm font-semibold">Complétés</p>
                    <p className="text-3xl font-bold text-emerald-900 mt-2">34</p>
                  </div>
                  <ShieldCheck className="h-8 w-8 text-emerald-600 opacity-50" />
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
            <CardHeader>
              <CardTitle>Distribution par zone</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-slate-600 dark:text-slate-400">Détails des distributions à afficher ici.</p>
            </CardContent>
          </Card>
        </main>
      )
    }

    // Bon de ramassage
    if (activeNav === "Bon de ramassage") {
      return (
        <main className="px-4 lg:px-8 py-6 space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Bons de ramassage</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">Documents de ramassage chez les clients</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="bg-gradient-to-br from-pink-50 to-pink-100 border-pink-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-pink-600 text-sm font-semibold">Planifiés</p>
                    <p className="text-3xl font-bold text-pink-900 mt-2">16</p>
                  </div>
                  <Truck className="h-8 w-8 text-pink-600 opacity-50" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-orange-600 text-sm font-semibold">En cours</p>
                    <p className="text-3xl font-bold text-orange-900 mt-2">5</p>
                  </div>
                  <Truck className="h-8 w-8 text-orange-600 opacity-50" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-lime-50 to-lime-100 border-lime-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-lime-600 text-sm font-semibold">Complétés</p>
                    <p className="text-3xl font-bold text-lime-900 mt-2">127</p>
                  </div>
                  <ShieldCheck className="h-8 w-8 text-lime-600 opacity-50" />
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
            <CardHeader>
              <CardTitle>Récents bons de ramassage</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-slate-600 dark:text-slate-400">Liste des ramassages à afficher ici.</p>
            </CardContent>
          </Card>
        </main>
      )
    }

    // Factures
    if (activeNav === "Factures") {
      return (
        <main className="px-4 lg:px-8 py-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Factures</h1>
              <p className="text-sm text-slate-600 dark:text-slate-400">Gestion des factures clients et agences</p>
            </div>
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Plus className="h-4 w-4 mr-2" />
              Créer une facture
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-6">
                <p className="text-sm text-slate-600 dark:text-slate-400">Total facturé</p>
                <p className="text-3xl font-bold text-slate-900 dark:text-white mt-2">45,230 DH</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Ce mois</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <p className="text-sm text-slate-600 dark:text-slate-400">Payés</p>
                <p className="text-3xl font-bold text-emerald-700 mt-2">32,450 DH</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">71% du total</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <p className="text-sm text-slate-600 dark:text-slate-400">En attente</p>
                <p className="text-3xl font-bold text-amber-700 mt-2">12,780 DH</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">29% du total</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <p className="text-sm text-slate-600 dark:text-slate-400">Nombre</p>
                <p className="text-3xl font-bold text-slate-900 dark:text-white mt-2">23</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Factures ce mois</p>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
            <CardHeader>
              <CardTitle>Liste des factures</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-slate-600 dark:text-slate-400">Les factures seront affichées ici.</p>
            </CardContent>
          </Card>
        </main>
      )
    }

    // Réclamations
    if (activeNav === "Réclamations") {
      return (
        <main className="px-4 lg:px-8 py-6 space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Réclamations</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">Suivi et résolution des incidents</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="bg-rose-50 border-rose-200">
              <CardContent className="p-6">
                <p className="text-sm text-rose-600 font-semibold">Ouvertes</p>
                <p className="text-3xl font-bold text-rose-900 mt-2">5</p>
              </CardContent>
            </Card>
            <Card className="bg-amber-50 border-amber-200">
              <CardContent className="p-6">
                <p className="text-sm text-amber-600 font-semibold">En cours</p>
                <p className="text-3xl font-bold text-amber-900 mt-2">8</p>
              </CardContent>
            </Card>
            <Card className="bg-blue-50 dark:bg-slate-800 border-blue-200">
              <CardContent className="p-6">
                <p className="text-sm text-blue-600 font-semibold">En attente</p>
                <p className="text-3xl font-bold text-blue-900 mt-2">3</p>
              </CardContent>
            </Card>
            <Card className="bg-emerald-50 border-emerald-200">
              <CardContent className="p-6">
                <p className="text-sm text-emerald-600 font-semibold">Résolues</p>
                <p className="text-3xl font-bold text-emerald-900 mt-2">21</p>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
            <CardHeader>
              <CardTitle>Réclamations récentes</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-slate-600 dark:text-slate-400">La liste des réclamations sera affichée ici.</p>
            </CardContent>
          </Card>
        </main>
      )
    }

    const financeViews = ["Trésorerie", "Bon de paiement", "Demandes de retrait", "Portefeuille client", "Les dépenses"];
    if (financeViews.includes(activeNav)) {
      return (
        <main className="px-4 lg:px-8 py-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{activeNav}</h1>
              <p className="text-sm text-slate-600 dark:text-slate-400">Section de gestion financière indépendante</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="gap-2">
                <Download className="h-4 w-4" />
                Exporter
              </Button>
              <Button className="bg-blue-600 hover:bg-blue-700 gap-2">
                <Plus className="h-4 w-4" />
                Nouveau
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
              <CardContent className="p-6">
                <p className="text-sm font-semibold text-green-700">Entrées (Ce mois)</p>
                <p className="text-3xl font-bold text-green-900 mt-2">124,500 MAD</p>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-red-50 to-red-100 border-red-200">
              <CardContent className="p-6">
                <p className="text-sm font-semibold text-red-700">Sorties (Ce mois)</p>
                <p className="text-3xl font-bold text-red-900 mt-2">32,100 MAD</p>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
              <CardContent className="p-6">
                <p className="text-sm font-semibold text-blue-700">Solde global</p>
                <p className="text-3xl font-bold text-blue-900 mt-2">92,400 MAD</p>
              </CardContent>
            </Card>
          </div>

          <Card className="border-slate-200 dark:border-slate-800 shadow-sm">
            <CardHeader>
              <CardTitle>Transactions - {activeNav}</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Numéro</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Montant</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[1, 2, 3, 4, 5].map((item) => (
                    <TableRow key={item}>
                      <TableCell className="font-medium">TRX-{202600 + item}</TableCell>
                      <TableCell>Paiement reçu</TableCell>
                      <TableCell className="font-mono">{1500 * item} MAD</TableCell>
                      <TableCell>14/08/2026</TableCell>
                      <TableCell><Badge className="bg-green-100 text-green-800">Validé</Badge></TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm">Détails</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </main>
      )
    }

    const stockViews = ["Gestion de stock", "Stock", "Bon de livraison (stock)"];
    if (stockViews.includes(activeNav)) {
      return (
        <main className="px-4 lg:px-8 py-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{activeNav}</h1>
              <p className="text-sm text-slate-600 dark:text-slate-400">Inventaire et gestion physique des colis en entrepôt</p>
            </div>
            <div className="flex items-center gap-3">
              <Input placeholder="Scanner Code-barre..." className="w-64" />
              <Button className="bg-slate-800 hover:bg-slate-900 text-white gap-2">Scanner</Button>
            </div>
          </div>
          <Card className="bg-white dark:bg-slate-950 border border-slate-200 border-slate-800 shadow-sm">
            <CardHeader>
              <CardTitle>Inventaire actuel (Magasin Local)</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Emplacement</TableHead>
                    <TableHead>Code-barre</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Poids</TableHead>
                    <TableHead>Date d'entrée</TableHead>
                    <TableHead className="text-right">Durée en stock</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[1, 2, 3].map((item) => (
                    <TableRow key={item}>
                      <TableCell className="font-semibold text-blue-600">RAYON A-{item}</TableCell>
                      <TableCell className="font-mono">TRK-9900{item}</TableCell>
                      <TableCell>Client Pro {item}</TableCell>
                      <TableCell>{item * 2} kg</TableCell>
                      <TableCell>10/08/2026</TableCell>
                      <TableCell className="text-right text-rose-600 font-medium">{item + 1} jours</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </main>
      )
    }

    const retourViews = ["Gestion de retour", "Pour livreur", "Pour zone", "Pour client"];
    if (retourViews.includes(activeNav)) {
      return (
        <main className="px-4 lg:px-8 py-6 space-y-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-bold text-rose-600">{activeNav}</h1>
            <p className="text-sm text-slate-600">Tableau de bord dédié aux retours clients et réclamations</p>
          </div>
          <Card className="bg-rose-50 border-rose-200 shadow-sm p-8 text-center">
            <h3 className="text-xl font-bold text-rose-800 mb-2">Centre de validation des retours</h3>
            <p className="text-rose-600 mb-6">Scanner les colis échoués pour valider leur entrée de retour en dépôt.</p>
            <Button className="bg-rose-600 hover:bg-rose-700 text-white gap-2">
              <Package className="h-4 w-4" /> Lancer l'opération de retour
            </Button>
          </Card>
        </main>
      )
    }

    return (
      <main className="px-4 lg:px-8 py-6">
        <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-semibold text-slate-800 dark:text-slate-200">{activeNav}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-slate-600 dark:text-slate-400">
            Cette section est en développement. Contenus et formulaires à venir d'ici la version 3.2.
          </CardContent>
        </Card>
      </main>
    )
  }

  const sidebarSections: SidebarSection[] = [
    {
      title: "DASHBOARD",
      items: [
        { label: "Dashboard", icon: LayoutDashboard },
        {
          label: "Statistiques",
          icon: BarChart3,
          children: ["Clients", "Zones", "Livreurs", "Villes", "Agences", "Agents"],
        },
      ],
    },
    {
      title: "COLIS",
      items: [
        { label: "Colis", icon: Package },
        { label: "Colis à retourné", icon: ArrowLeft },
        { label: "Colis besoin d'attention", icon: AlertTriangle },
        { label: "Change status", icon: List },
        { label: "Retourné agence", icon: MapPin },
        { label: "Livraisons partielles", icon: ClipboardList },
        { label: "Modifications Colis", icon: FileText },
      ],
    },
    {
      title: "BONS",
      items: [
        { label: "Bon de livraison", icon: FileText, badge: 2 },
        { label: "Bon d'envoi", icon: Package },
        { label: "Bon de distribution", icon: ClipboardList },
        { label: "Bon de ramassage", icon: Truck },
      ],
    },
    {
      title: "GESTION STOCK",
      items: [
        { label: "Gestion de stock", icon: Package, children: ["Bon de livraison (stock)", "Stock"] },
      ],
    },
    {
      title: "RETOURS",
      items: [
        { label: "Gestion de retour", icon: ArrowLeft, children: ["Pour livreur", "Pour zone", "Pour client"] },
      ],
    },
    {
      title: "FINANCE",
      items: [
        { label: "Factures", icon: FileText },
        { label: "Demandes de retrait", icon: CreditCard },
        { label: "Portefeuille client", icon: CreditCard },
        { label: "Les dépenses", icon: CreditCard },
        { label: "Bon de paiement", icon: CreditCard },
        { label: "Trésorerie", icon: CreditCard },
      ],
    },
    {
      title: "CONFIGURATION",
      items: [
        { label: "Utilisateurs", icon: Users },
        { label: "Nouveau client", icon: Plus },
        { label: "Client", icon: Users },
      ],
    },
    {
      title: "PARAMÈTRES",
      items: [
        { label: "Paramètres", icon: LayoutDashboard, children: ["Villes", "Banques", "Zones", "Statuts"] },
      ],
    },
    {
      title: "CONNECTIVITÉ",
      items: [{ label: "API", icon: Headset }],
    },
    {
      title: "SUPPORT",
      items: [{ label: "Réclamations", icon: AlertTriangle }],
    },
  ] as const

  return (
    <div className="min-h-screen bg-[#f6f8fb] dark:bg-slate-900 text-slate-900 dark:text-white">
      <div className="flex min-h-screen">
        <aside className="hidden lg:flex w-64 bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800 flex-col">
          <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-blue-50 dark:bg-slate-800 flex items-center justify-center text-blue-700 dark:text-blue-400 font-semibold">
              TD
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wide">Tizla Delivery</p>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">Espace admin</p>
            </div>
          </div>
          <nav className="flex-1 px-3 py-4 space-y-6 overflow-y-auto">
            {sidebarSections.map((section) => (
              <div key={section.title} className="space-y-2">
                <p className="text-[10px] font-semibold tracking-[0.08em] text-slate-400 dark:text-slate-500 px-3">
                  {section.title}
                </p>
                <div className="space-y-1">
                  {section.items.map((item) => {
                    const Icon = item.icon
                    const isActive = activeNav === item.label
                    const isExpanded = expandedItems.includes(item.label)
                    const handleClick = () => {
                      if (item.children) {
                        setExpandedItems(prev =>
                          prev.includes(item.label)
                            ? prev.filter(label => label !== item.label)
                            : [...prev, item.label]
                        )
                      } else {
                        setActiveNav(item.label)
                      }
                    }
                    return (
                      <div key={item.label} className="space-y-1">
                        <button
                          onClick={handleClick}
                          className={`w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition border ${isActive || isExpanded
                            ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                            : "text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
                            }`}
                        >
                          <Icon className="h-4 w-4" />
                          <span className="flex-1 text-left">{item.label}</span>
                          {item.badge && (
                            <span className="ml-auto bg-red-500 text-white text-[11px] px-2 py-[2px] rounded-full">
                              {item.badge}
                            </span>
                          )}
                        </button>
                        {item.children && isExpanded && (
                          <div className="pl-4 border-l border-slate-200 dark:border-slate-800 space-y-1">
                            {item.children.map((child: string) => (
                              <button
                                key={child}
                                onClick={() => setActiveNav(child)}
                                className={`w-full text-left text-xs px-3 py-1 rounded-md transition ${activeNav === child
                                  ? "bg-blue-50 dark:bg-slate-800 text-blue-700 dark:text-blue-400"
                                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
                                  }`}
                              >
                                {child}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </nav>
          <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400">Version 1.0.0</div>
        </aside>

        <div className="flex-1 flex flex-col">
          <header className="h-16 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 px-4 lg:px-8 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setExpandedItems(prev => prev.length > 0 ? [] : ['sidebar'])}>
                <Menu className="h-5 w-5" />
              </Button>
              <span className="text-lg font-semibold text-slate-800 dark:text-slate-200">{activeNav}</span>
            </div>
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <Badge variant="secondary" className="bg-purple-100 text-purple-700 border border-purple-200">
                Admin
              </Badge>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 py-1 h-auto hover:bg-slate-100 dark:hover:bg-slate-800">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-purple-100 text-purple-700">
                        {(currentUser?.first_name?.[0] || "A").toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200 hidden sm:inline">
                      {currentUser ? `${currentUser.first_name ?? ""} ${currentUser.last_name ?? ""}`.trim() || currentUser.email : "..."}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-2 py-2 flex items-center gap-3 border-b border-slate-200 dark:border-slate-800">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-purple-100 text-purple-700 font-semibold">
                        {(currentUser?.first_name?.[0] || "A").toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {currentUser ? `${currentUser.first_name ?? ""} ${currentUser.last_name ?? ""}`.trim() || "Admin" : "Admin"}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{currentUser?.email ?? ""}</p>
                    </div>
                  </div>
                  <DropdownMenuItem className="gap-2 cursor-pointer my-1" onClick={() => setActiveNav("Mon Compte")}>
                    <User className="h-4 w-4" />
                    <span>Mon Compte</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="gap-2 cursor-pointer text-red-600 focus:text-red-600 focus:bg-red-50" onClick={async () => {
                    await fetch("/api/auth/logout", { method: "POST" })
                    localStorage.removeItem("token")
                    localStorage.removeItem("user")
                    window.location.href = "/auth/signin"
                  }}>
                    <LogOut className="h-4 w-4" />
                    <span>Déconnexion</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>
          {renderContent()}
        </div>
      </div>
    </div>
  )
}
