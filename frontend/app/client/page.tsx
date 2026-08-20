"use client"

import type React from "react"
import RealTimeMap from "@/components/real-time-map"
import QrScanner from "@/components/qr-scanner"
import { MoroccanCitySelect } from "@/components/moroccan-city-select"
import { useLocation } from "@/hooks/use-location"
import { useState, useEffect, useMemo } from "react"
import { useWebSocket } from "@/lib/websocket"
import NextImage from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Switch } from "@/components/ui/switch"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  MapPin,
  Package,
  CreditCard,
  Star,
  Plus,
  Truck,
  Phone,
  ShieldCheck,
  Wallet,
  ClipboardList,
  AlertTriangle,
  Headset,
  Lock,
  Image as ImageIcon,
  LayoutDashboard,
  FileText,
  ArrowDownToLine,
  Receipt,
  MessageSquare,
  Bell,
  Menu,
  ChevronDown,
  User,
  LogOut,
  Upload,
  Trash2,
} from "lucide-react"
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
  package_photo?: string
}

interface Payment {
  id: number
  order_id?: number
  invoice_number: string
  amount: number
  status: "pending" | "paid" | "overdue"
  due_date?: string
  month?: string
}

interface Incident {
  id: number
  order_id: number
  type: "refus" | "absence" | "endommagé" | "autre"
  status: "ouvert" | "en_cours" | "clos"
  note: string
  updated_at: string
}

interface DeliveryNote {
  id: number
  order_id: number
  note_number: string
  created_at: string
  package_description?: string
  delivery_address?: string
  status?: string
}

interface AddressBookEntry {
  id: number
  label: string
  line1: string
  city: string
  phone: string
  favorite?: boolean
}

const generateTrackingCode = (orderId: number) => `TIZ-${String(orderId).padStart(6, "0")}`

export default function ClientDashboard() {
  const [currentUser, setCurrentUser] = useState<any | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [profileForm, setProfileForm] = useState({
    name: "",
    email: "",
    phone: "",
    city: "",
    address: "",
    profilePicture: "",
  })
  const [clientType, setClientType] = useState<"normal" | "account">("normal")
  const [accountForm, setAccountForm] = useState({
    companyName: "",
    companyAddress: "",
    companyPhone: "",
    companyEmail: "",
    bankName: "",
    rib: "",
    managerName: "",
    managerPhone: "",
    managerEmail: "",
    taxId: "",
    city: "",
    activity: "",
  })
  const [accountStatus, setAccountStatus] = useState<"draft" | "pending" | "approved" | "blocked">("pending")
  const [userStats, setUserStats] = useState<{ total_orders: number; points: number; total_amount: number; rating: number } | null>(null)
  const [orders, setOrders] = useState<Order[]>([])
  const [newOrder, setNewOrder] = useState({
    pickup_address: "",
    delivery_address: "",
    package_description: "",
    package_weight: "",
    package_type: "",
    declared_value: "",
    notes: "",
    package_photo: "",
  })
  const [paymentOption, setPaymentOption] = useState<"cash_before" | "cash_after">("cash_after")
  const [payments, setPayments] = useState<Payment[]>([])
  const [addressBook, setAddressBook] = useState<AddressBookEntry[]>([])
  const [addressForm, setAddressForm] = useState({
    label: "",
    line1: "",
    city: "",
    phone: "",
  })
  const [notificationsPrefs, setNotificationsPrefs] = useState({
    pickup: true,
    payment: true,
    delivery: true,
    incident: true,
  })
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [searchTerm, setSearchTerm] = useState("")
  const [dateFilter, setDateFilter] = useState("")
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false)
  const [exchangeFilter, setExchangeFilter] = useState(false)
  const [refundFilter, setRefundFilter] = useState(false)
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all")
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [deliveryNotes, setDeliveryNotes] = useState<DeliveryNote[]>([])
  const [supportForm, setSupportForm] = useState({ subject: "", message: "" })
  const [showNotification, setShowNotification] = useState("")
  const [trackingOrderId, setTrackingOrderId] = useState<number | null>(null)
  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null)
  const [activeTab, setActiveTab] = useState("dashboard")
  const [showScanner, setShowScanner] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [showRatingModal, setShowRatingModal] = useState(false)
  const [ratingOrderId, setRatingOrderId] = useState<number | null>(null)
  const [ratingValue, setRatingValue] = useState<number>(5)
  const [ratingComment, setRatingComment] = useState<string>("")
  const { location } = useLocation()
  const { sendMessage, registerHandler, unregisterHandler } = useWebSocket("ws://localhost:3001")

  useEffect(() => {
    if (!currentUser || !registerHandler) return

    const fetchDeliveryNotes = async () => {
      try {
        const dnRes = await fetch(`/api/delivery-notes?client_id=${currentUser.id}`)
        if (dnRes.ok) {
          const dnData = await dnRes.json()
          setDeliveryNotes(dnData.delivery_notes || [])
        }
      } catch (err) {
        console.error("Failed to load delivery notes via websocket trigger:", err)
      }
    }

    const onOrderPickedUp = (msg: any) => {
      console.log("[v0] Order picked up notification received", msg)
      fetchDeliveryNotes()
      setShowNotification("Un nouveau bon de livraison a été généré !")
      setTimeout(() => setShowNotification(""), 3000)
    }

    registerHandler("order_picked_up", onOrderPickedUp)
    return () => unregisterHandler && unregisterHandler("order_picked_up")
  }, [currentUser, registerHandler, unregisterHandler])

  const navSections = [
    {
      title: "Dashboard",
      items: [{ label: "Dashboard", tab: "dashboard", icon: LayoutDashboard }],
    },
    {
      title: "Gestion des colis",
      items: [
        { label: "Nouveau colis", tab: "new-order", icon: Plus },
        { label: "Liste colis", tab: "orders", icon: ClipboardList },
        { label: "Colis pour ramassage", tab: "pickup-queue", icon: Truck },
        { label: "Colis en stock", tab: "stock", icon: Package },
      ],
    },
    {
      title: "Bons et factures",
      items: [
        { label: "Bon de livraison", tab: "bon-livraison", icon: FileText },
        { label: "Bon de retour", tab: "bon-retour", icon: ArrowDownToLine },
        { label: "Facture", tab: "factures", icon: Receipt },
      ],
    },
    {
      title: "Autre",
      items: [
        { label: "Réclamations", tab: "incidents", icon: MessageSquare },
        { label: "Support", tab: "support", icon: Headset },
        { label: "Notifications", tab: "notifications", icon: Bell },
      ],
    },
  ] as const

  useEffect(() => {
    const loadUserAndOrders = async () => {
      try {
        const stored = typeof window !== "undefined" ? localStorage.getItem("user") : null
        const parsed = stored ? JSON.parse(stored) : null

        if (!parsed || (parsed.user_type && parsed.user_type !== "client")) {
          window.location.href = "/auth/signin"
          return
        }

        setCurrentUser(parsed)
        // initialize profile form from stored user
        setProfileForm({
          name: `${parsed.first_name || ""} ${parsed.last_name || ""}`.trim(),
          email: parsed.email || "",
          phone: parsed.phone || "",
          city: (parsed as any).city || "",
          address: (parsed as any).address || "",
          profilePicture: (parsed as any).profile_picture || "",
        })
        setClientType(parsed.account_type === "account" || parsed.client_type === "account" ? "account" : "normal")
        setAccountForm((prev) => ({
          ...prev,
          companyName: (parsed as any).company_name || "",
          companyAddress: (parsed as any).company_address || "",
          companyPhone: (parsed as any).company_phone || "",
          companyEmail: (parsed as any).company_email || "",
          managerName: (parsed as any).manager_name || "",
          managerPhone: (parsed as any).manager_phone || "",
          managerEmail: (parsed as any).manager_email || "",
          taxId: (parsed as any).tax_id || "",
          city: (parsed as any).city || "",
          activity: (parsed as any).activity || "",
        }))
        if ((parsed as any).account_status) {
          setAccountStatus((parsed as any).account_status)
        }

        // fetch latest user stats (total_orders, points, total_amount, rating)
        try {
          const statsRes = await fetch(`/api/admin/users/${parsed.id}`)
          if (statsRes.ok) {
            const { user } = await statsRes.json()
            setUserStats({
              total_orders: user.total_orders || 0,
              points: user.points || 0,
              total_amount: user.total_amount || 0,
              rating: user.rating || 0,
            })
            // update local currentUser points if present
            setCurrentUser((prev: any) => ({ ...(prev || parsed), points: user.points || 0 }))
          }
        } catch (err) {
          console.error("Failed to load user stats:", err)
        }

        const res = await fetch(`/api/orders?client_id=${parsed.id}`)
        if (res.ok) {
          const data = await res.json()
          const loadedOrders: Order[] = data.orders || []
          const normalizedOrders = loadedOrders.map((o) => ({
            ...o,
            tracking_code: o.tracking_code || generateTrackingCode(o.id),
          }))
          setOrders(normalizedOrders)
          setAddressBook([
            {
              id: 1,
              label: "Bureau principal",
              line1: (parsed as any).address || "Rue principale, Casablanca",
              city: (parsed as any).city || "Casablanca",
              phone: parsed.phone || "",
              favorite: true,
            },
          ])
          setPayments(
            loadedOrders.map((o, idx) => ({
              id: idx + 1,
              order_id: o.id,
              invoice_number: `INV-${o.id}`,
              amount: o.delivery_fee ?? 20,
              status: idx % 3 === 0 ? "pending" : idx % 2 === 0 ? "paid" : "overdue",
              due_date: new Date(o.created_at).toISOString(),
              month: new Date(o.created_at).toLocaleString("fr-FR", { month: "long", year: "numeric" }),
            }))
          )
          setIncidents(
            loadedOrders
              .filter((o) => o.status === "in_transit" || o.status === "assigned")
              .slice(0, 2)
              .map((o, idx) => ({
                id: idx + 1,
                order_id: o.id,
                type: idx % 2 === 0 ? "absence" : "endommagé",
                status: "en_cours",
                note: "Suivi rapproché avec le livreur",
                updated_at: new Date(o.created_at).toISOString(),
              }))
          )

          try {
            const dnRes = await fetch(`/api/delivery-notes?client_id=${parsed.id}`)
            if (dnRes.ok) {
              const dnData = await dnRes.json()
              setDeliveryNotes(dnData.delivery_notes || [])
            }
          } catch (err) {
            console.error("Failed to load delivery notes:", err)
          }
        }
      } catch (error) {
        console.error("[v0] Failed to load client orders", error)
      } finally {
        setIsLoading(false)
      }
    }

    loadUserAndOrders()
  }, [])

  const handleTrackOrder = async (orderId: number) => {
    console.log("[v0] Tracking order:", orderId)
    setTrackingOrderId(orderId)

    try {
      const response = await fetch(`/api/orders/${orderId}/track`)
      const trackingData = await response.json()
      console.log("[v0] Tracking data:", trackingData)
      setShowNotification("Suivi en temps réel activé")
      setTimeout(() => setShowNotification(""), 3000)
    } catch (error) {
      console.error("[v0] Error tracking order:", error)
      setShowNotification("Erreur lors du suivi")
      setTimeout(() => setShowNotification(""), 3000)
    }
  }

  const handleCallDriver = async (orderId: number) => {
    console.log("[v0] Calling driver for order:", orderId)

    try {
      const response = await fetch(`/api/orders/${orderId}/call-driver`, {
        method: "POST",
      })
      const result = await response.json()
      console.log("[v0] Call result:", result)
      setShowNotification("Appel en cours vers le livreur...")
      setTimeout(() => setShowNotification(""), 3000)
    } catch (error) {
      console.error("[v0] Error calling driver:", error)
      setShowNotification("Erreur lors de l'appel")
      setTimeout(() => setShowNotification(""), 3000)
    }
  }

  const handleRateDelivery = (orderId: number) => {
    console.log("[v0] Rating delivery for order:", orderId)
    setRatingOrderId(orderId)
    setShowRatingModal(true)
  }

  const priceEstimate = useMemo(() => {
    const weight = parseFloat(newOrder.package_weight) || 0
    const base = 20
    const weightComponent = weight * 4
    const declaredValue = parseFloat(newOrder.declared_value) || 0
    const insurance = declaredValue > 0 ? Math.min(Math.max(Math.round(declaredValue * 0.002), 2), 80) : 0
    return Math.max(base, base + weightComponent + insurance)
  }, [newOrder.package_weight, newOrder.declared_value])

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      // Filtre par statut
      const matchesStatus = statusFilter === "all" || order.status === statusFilter

      // Filtre par recherche globale
      const matchesSearch = searchTerm
        ? [order.pickup_address, order.delivery_address, order.package_description, order.tracking_code]
          .join(" ")
          .toLowerCase()
          .includes(searchTerm.toLowerCase())
        : true

      // Filtre par date
      const matchesDate = dateFilter
        ? new Date(order.created_at).toLocaleDateString('fr-FR') === new Date(dateFilter).toLocaleDateString('fr-FR')
        : true

      // Filtre par échange et remboursement (basé sur les notes)
      const matchesFilters = true // À personnaliser selon la logique métier

      return matchesStatus && matchesSearch && matchesDate && matchesFilters
    })
  }, [orders, statusFilter, searchTerm, dateFilter, exchangeFilter, refundFilter])

  const pickupOrders = useMemo(() => {
    return orders.filter((order) =>
      [
        "pending",
        "awaiting_pricing",
        "pricing_set",
        "assigned",
        "pickup_scheduled",
      ].includes(order.status),
    )
  }, [orders])

  const stockOrders = useMemo(() => {
    return orders.filter((order) =>
      [
        "agency_a_entry",
        "agency_b_entry",
        "warehouse_stock",
      ].includes(order.status),
    )
  }, [orders])

  const dashboardStats = useMemo(() => {
    const delivered = orders.filter((o) => o.status === "delivered").length
    const inTransit = orders.filter((o) => ["assigned", "picked_up", "in_transit"].includes(o.status)).length
    const incidentsCount = incidents.length
    const pendingPayments = payments.filter((p) => p.status !== "paid").length
    return { delivered, inTransit, incidents: incidentsCount, pendingPayments }
  }, [orders, incidents, payments])

  const submitRating = async () => {
    if (!ratingOrderId) return
    try {
      const res = await fetch(`/api/orders/${ratingOrderId}/rate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating: ratingValue, comment: ratingComment }),
      })

      if (res.ok) {
        setShowNotification("Merci pour votre évaluation !")
        setTimeout(() => setShowNotification(""), 3000)
        setShowRatingModal(false)
        setRatingOrderId(null)
        // refresh orders list so UI reflects any changes
        const parsed = typeof window !== "undefined" ? JSON.parse(localStorage.getItem("user") || "null") : null
        if (parsed) {
          const r = await fetch(`/api/orders?client_id=${parsed.id}`)
          if (r.ok) {
            const data = await r.json()
            setOrders(data.orders || [])
          }
        }
        try {
          // notify drivers via websocket so they see the rating in real-time
          const order = orders.find((o) => o.id === ratingOrderId)
          sendMessage({
            type: "order_rated",
            order_id: ratingOrderId,
            rating: ratingValue,
            comment: ratingComment,
            driver_id: order?.driver_id,
          })
        } catch (err) {
          console.warn("Failed to send websocket order_rated", err)
        }
      } else {
        const err = await res.json()
        alert(err.error || "Erreur lors de l'envoi de l'évaluation")
      }
    } catch (err) {
      console.error("Error submitting rating:", err)
      alert("Erreur lors de l'envoi de l'évaluation")
    }
  }

  const handleGetDirections = async (pickupAddress: string, deliveryAddress: string) => {
    console.log("[v0] Getting directions from", pickupAddress, "to", deliveryAddress)

    try {
      const response = await fetch("/api/navigation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pickup_address: pickupAddress, delivery_address: deliveryAddress }),
      })
      const directions = await response.json()
      console.log("[v0] Directions:", directions)

      window.open(directions.route_url, "_blank")
      setShowNotification("Itinéraire ouvert dans un nouvel onglet")
      setTimeout(() => setShowNotification(""), 3000)
    } catch (error) {
      console.error("[v0] Error getting directions:", error)
      setShowNotification("Erreur lors de la récupération de l'itinéraire")
      setTimeout(() => setShowNotification(""), 3000)
    }
  }

  const handlePhotoUpload = (file: File | null) => {
    if (!file) return

    const maxSize = 5 * 1024 * 1024 // 5 Mo
    if (file.size > maxSize) {
      setShowNotification("La photo doit faire moins de 5 Mo")
      setTimeout(() => setShowNotification(""), 3000)
      return
    }

    const reader = new FileReader()
    reader.onloadend = () => {
      setNewOrder((prev) => ({ ...prev, package_photo: reader.result as string }))
    }
    reader.readAsDataURL(file)
  }

  const handleDownloadPdf = async (order: Order) => {
    const trackingCode = order.tracking_code || generateTrackingCode(order.id)
    const trackingUrl = `${window.location.origin}/tracking/${trackingCode}`

    try {
      // Fetch QR + barcode in PARALLEL (2x faster)
      const [qrRes, barcodeRes] = await Promise.all([
        fetch(`/api/generate-codes?code=${encodeURIComponent(trackingCode)}&type=qr&url=${encodeURIComponent(trackingUrl)}`),
        fetch(`/api/generate-codes?code=${encodeURIComponent(trackingCode)}&type=barcode`),
      ])

      if (!qrRes.ok || !barcodeRes.ok) throw new Error('Erreur génération codes')

      const [qrData, barcodeData] = await Promise.all([qrRes.json(), barcodeRes.json()])
      const qrUrl = qrData.dataUrl || ''
      const barcodeUrl = barcodeData.dataUrl || ''

      const blNumber = `BL-${new Date().getFullYear()}-${String(order.id).padStart(5, '0')}`
      const dateStr = new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })

      const html = `<!DOCTYPE html><html lang="fr">
<head>
  <meta charset="UTF-8" />
  <title>BON DE LIVRAISON — ${blNumber}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, sans-serif; color: #0f172a; background: #fff; }
    .page { max-width: 800px; margin: 0 auto; padding: 32px 28px; }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #1e3a8a; padding-bottom: 16px; margin-bottom: 20px; }
    .logo { font-size: 26px; font-weight: 800; color: #1e3a8a; letter-spacing: -1px; }
    .logo span { color: #dc2626; }
    .bl-number { text-align: right; }
    .bl-number h2 { font-size: 18px; color: #1e3a8a; font-weight: 700; }
    .bl-number p { font-size: 12px; color: #64748b; margin-top: 2px; }
    .section { border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; margin-bottom: 14px; background: #f8fafc; }
    .section-title { font-size: 11px; font-weight: 700; color: #1e3a8a; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 10px; }
    .row { display: flex; justify-content: space-between; padding: 4px 0; border-bottom: 1px solid #f1f5f9; }
    .row:last-child { border-bottom: none; }
    .label { font-size: 12px; color: #64748b; }
    .value { font-size: 13px; font-weight: 600; text-align: right; max-width: 60%; }
    .codes { display: flex; gap: 24px; align-items: center; justify-content: center; margin-top: 8px; }
    .code-block { text-align: center; }
    .code-label { font-size: 11px; color: #64748b; margin-top: 6px; }
    .footer { text-align: center; margin-top: 18px; font-size: 11px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 12px; }
    .status-badge { display: inline-block; padding: 2px 10px; border-radius: 20px; font-size: 12px; font-weight: 600; background: #dbeafe; color: #1e40af; }
    @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } .no-print { display: none; } }
    .print-btn { display: block; margin: 0 auto 20px; padding: 10px 28px; background: #1e3a8a; color: white; border: none; border-radius: 8px; font-size: 15px; cursor: pointer; font-weight: 600; }
  </style>
</head>
<body>
<div class="page">
  <button class="print-btn no-print" onclick="window.print()">🖨️ Imprimer / Enregistrer PDF</button>
  <div class="header">
    <div class="logo">Tizla<span>.</span></div>
    <div class="bl-number">
      <h2>${blNumber}</h2>
      <p>Bon de Livraison — ${dateStr}</p>
    </div>
  </div>
  <div class="section">
    <div class="section-title">📦 Informations Colis</div>
    <div class="row"><span class="label">N° Commande</span><span class="value">#${order.id}</span></div>
    <div class="row"><span class="label">Code de suivi</span><span class="value">${trackingCode}</span></div>
    <div class="row"><span class="label">Statut</span><span class="value"><span class="status-badge">${getStatusText(order.status)}</span></span></div>
    <div class="row"><span class="label">Description</span><span class="value">${order.package_description || '—'}</span></div>
    <div class="row"><span class="label">Poids estimé</span><span class="value">${(order as any).package_weight ? (order as any).package_weight + ' kg' : '—'}</span></div>
    <div class="row"><span class="label">Frais de livraison</span><span class="value">${order.delivery_fee} DH</span></div>
    <div class="row"><span class="label">Paiement</span><span class="value">${(order as any).payment_option || 'Espèces'}</span></div>
    <div class="row"><span class="label">Date création</span><span class="value">${new Date(order.created_at).toLocaleString('fr-FR')}</span></div>
  </div>
  <div class="section">
    <div class="section-title">📍 Adresses</div>
    <div class="row"><span class="label">Ramassage</span><span class="value">${order.pickup_address}</span></div>
    <div class="row"><span class="label">Livraison</span><span class="value">${order.delivery_address}</span></div>
    ${order.notes ? `<div class="row"><span class="label">Notes</span><span class="value">${order.notes}</span></div>` : ''}
  </div>
  <div class="section">
    <div class="section-title">🔲 Codes d'Identification</div>
    <div class="codes">
      <div class="code-block">
        <img src="${qrUrl}" width="160" height="160" alt="QR Code" />
        <div class="code-label">QR Code • Scan pour suivi</div>
      </div>
      <div class="code-block">
        <img src="${barcodeUrl}" height="80" alt="Code-barres" style="max-width:240px" />
        <div class="code-label">Code-barres • ${trackingCode}</div>
      </div>
    </div>
  </div>
  <div class="footer">Tizla Delivery © ${new Date().getFullYear()} — Ce document fait foi pour la prise en charge du colis</div>
</div>
</body></html>`

      // Open in new tab (not popup — won't be blocked)
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.target = '_blank'
      a.rel = 'noopener'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      setTimeout(() => URL.revokeObjectURL(url), 10000)

      setShowNotification('Bon de livraison ouvert — cliquez Imprimer pour enregistrer en PDF')
      setTimeout(() => setShowNotification(''), 4000)
    } catch {
      setShowNotification('Erreur lors de la génération du bon de livraison')
      setTimeout(() => setShowNotification(''), 3000)
    }
  }

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentUser) {
      setShowNotification("Veuillez vous reconnecter")
      setTimeout(() => setShowNotification(""), 3000)
      return
    }

    console.log("[v0] Creating order:", newOrder)

    try {
      const orderData = {
        client_id: currentUser.id,
        ...newOrder,
        delivery_fee: priceEstimate,
        payment_option: paymentOption,
        pickup_latitude: location?.latitude,
        pickup_longitude: location?.longitude,
      }

      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderData),
      })

      const result = await response.json()
      console.log("[v0] Order created:", result)

      if (result.success) {
        const trackingCode = generateTrackingCode(result.order_id)
        const order: Order = {
          id: result.order_id,
          pickup_address: newOrder.pickup_address,
          delivery_address: newOrder.delivery_address,
          package_description: newOrder.package_description,
          package_type: newOrder.package_type,
          package_weight: newOrder.package_weight,
          notes: newOrder.notes,
          delivery_fee: priceEstimate,
          status: "awaiting_pricing",
          created_at: new Date().toISOString(),
          tracking_code: trackingCode,
          payment_option: paymentOption,
          package_photo: newOrder.package_photo,
        }
        setOrders([order, ...orders])
        setNewOrder({
          pickup_address: "",
          delivery_address: "",
          package_description: "",
          package_weight: "",
          package_type: "",
          declared_value: "",
          notes: "",
          package_photo: "",
        })
        setExpandedOrderId(order.id)
        setShowNotification("Commande créée avec succès!")
        setTimeout(() => setShowNotification(""), 3000)
      }
    } catch (error) {
      console.error("[v0] Error creating order:", error)
      setShowNotification("Erreur lors de la création de la commande")
      setTimeout(() => setShowNotification(""), 3000)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800"
      case "awaiting_pricing":
        return "bg-amber-100 text-amber-800"
      case "pricing_set":
        return "bg-green-100 text-green-800"
      case "assigned":
        return "bg-blue-100 text-blue-800"
      case "pickup_scheduled":
        return "bg-sky-100 text-sky-800"
      case "picked_up":
        return "bg-purple-100 text-purple-800"
      case "in_transit":
        return "bg-orange-100 text-orange-800"
      case "in_transit_to_b":
        return "bg-orange-100 text-orange-800"
      case "agency_a_entry":
      case "agency_b_entry":
      case "warehouse_stock":
        return "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
      case "delivery_assigned":
        return "bg-blue-100 text-blue-800"
      case "delivered":
        return "bg-green-100 text-green-800"
      case "cancelled":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 dark:bg-slate-800 text-gray-800 dark:text-slate-200"
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case "pending":
        return "En attente"
      case "awaiting_pricing":
        return "Tarification en attente"
      case "pricing_set":
        return "Prix confirmé par livreur"
      case "assigned":
        return "Assigné"
      case "pickup_scheduled":
        return "Ramassage planifié"
      case "picked_up":
        return "Récupéré"
      case "in_transit":
        return "En Transit"
      case "in_transit_to_b":
        return "En transit vers agence B"
      case "agency_a_entry":
        return "Entré agence A"
      case "agency_b_entry":
        return "Entré agence B"
      case "warehouse_stock":
        return "En stock agence"
      case "delivery_assigned":
        return "Livreur final assigné"
      case "delivered":
        return "Livré"
      case "cancelled":
        return "Annulé"
      default:
        return status
    }
  }

  const handleContactSupport = () => {
    // Open support chat or phone call
    window.open("tel:+212522000000", "_self")
  }

  const handleSubmitAccountRequest = (type: "normal" | "account") => {
    setClientType(type)
    if (type === "normal") {
      setAccountStatus("approved")
      setShowNotification("Compte particulier créé (paiement espèces uniquement)")
    } else {
      setAccountStatus("pending")
      setShowNotification("Demande de compte B2B envoyée pour validation")
    }
    setTimeout(() => setShowNotification(""), 3000)
  }

  const handleAddAddress = () => {
    if (!addressForm.label || !addressForm.line1) return
    const entry: AddressBookEntry = {
      id: Date.now(),
      ...addressForm,
      favorite: addressBook.length === 0,
    }
    setAddressBook([entry, ...addressBook])
    setAddressForm({ label: "", line1: "", city: "", phone: "" })
  }

  const handleRemoveAddress = (id: number) => {
    setAddressBook(addressBook.filter((a) => a.id !== id))
  }

  const handleToggleFavorite = (id: number) => {
    setAddressBook(addressBook.map((a) => ({ ...a, favorite: a.id === id })))
  }

  const handleSupportSubmit = () => {
    if (!supportForm.subject || !supportForm.message) return
    setShowNotification("Ticket de support créé")
    setSupportForm({ subject: "", message: "" })
    setTimeout(() => setShowNotification(""), 3000)
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-900 text-gray-700 dark:text-slate-300">
        Chargement...
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-900 flex flex-col">
      {showNotification && (
        <div className="fixed top-4 right-4 z-50 bg-gradient-to-r from-tizla-blue to-tizla-red text-white px-4 py-2 rounded-lg shadow-lg">
          {showNotification}
        </div>
      )}

      <header className="bg-white dark:bg-slate-950 border-b sticky top-0 z-40">
        <div className="px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            >
              <Menu className="w-5 h-5" />
            </Button>
            <Link
              href="/client"
              aria-label="Tableau de bord"
              onClick={() => setActiveTab("dashboard")}
            >
              <NextImage src="/images/tizla-logo.png" alt="Tizla Delivery" width={40} height={40} className="rounded-full" />
            </Link>
          </div>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <Badge variant="secondary" className="bg-tizla-blue text-white hidden md:inline-flex">
              {(currentUser?.points ?? orders.filter((o) => o.status === "delivered").length * 10) || 0} Points
            </Badge>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center gap-2 px-2 hover:bg-gray-100">
                  <div className="flex items-center gap-2 text-left">
                    <Avatar className="h-9 w-9 border border-gray-200 dark:border-slate-800">
                      <AvatarImage src={(currentUser as any)?.profile_picture} alt="Profile" />
                      <AvatarFallback className="bg-tizla-blue/10 text-tizla-blue font-semibold">
                        {currentUser?.first_name?.charAt(0) || "U"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="hidden md:block">
                      <p className="text-sm font-semibold text-tizla-dark leading-none">
                        {currentUser?.first_name || currentUser?.last_name
                          ? `${currentUser.first_name ?? ""} ${currentUser.last_name ?? ""}`.trim()
                          : "Utilisateur"}
                      </p>
                    </div>
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">
                      {currentUser?.first_name || currentUser?.last_name
                        ? `${currentUser.first_name ?? ""} ${currentUser.last_name ?? ""}`.trim()
                        : "Utilisateur"}
                    </p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {(currentUser as any)?.email}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setActiveTab("profile")}>
                  <User className="mr-2 h-4 w-4" />
                  <span>Mon Compte</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => {
                  localStorage.removeItem("token")
                  localStorage.removeItem("user")
                  window.location.href = "/auth/signin"
                }}>
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Déconnexion</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Sidebar */}
        <aside className={`bg-white dark:bg-slate-950 border-r border-gray-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 transition-all duration-200 overflow-y-auto ${sidebarCollapsed ? "w-20" : "w-64"
          }`}>
          <nav className="space-y-4 p-2">
            {navSections.map((section) => (
              <div key={section.title}>
                {!sidebarCollapsed && (
                  <div className="text-[11px] font-semibold tracking-[0.08em] text-slate-500 dark:text-slate-400 px-4 py-2 uppercase">
                    {section.title}
                  </div>
                )}
                <div className="space-y-1">
                  {section.items.map((item) => {
                    const isActive = activeTab === item.tab
                    const Icon = item.icon
                    return (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => setActiveTab(item.tab)}
                        className={`flex items-center w-full gap-3 px-4 py-3 rounded-lg transition ${isActive
                          ? "bg-blue-600 text-white"
                          : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900"
                          } ${sidebarCollapsed ? "justify-center" : ""}`}
                        title={sidebarCollapsed ? item.label : undefined}
                      >
                        <Icon className="h-5 w-5 flex-shrink-0" />
                        {!sidebarCollapsed && <span className="text-sm font-medium">{item.label}</span>}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </nav>
        </aside>

        {/* Main Content */}
        <div className="flex-1 overflow-auto">
          <div className="container py-8">
            {trackingOrderId && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                <div className="bg-white dark:bg-slate-950 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-auto">
                  <div className="p-4 border-b flex items-center justify-between">
                    <h2 className="text-lg font-bold">Suivi en Temps Réel</h2>
                    <Button variant="outline" size="sm" onClick={() => setTrackingOrderId(null)}>
                      Fermer
                    </Button>
                  </div>
                  <div className="p-4">
                    {(() => {
                      const order = orders.find((o) => o.id === trackingOrderId)
                      return order ? (
                        <RealTimeMap
                          orderId={order.id}
                          pickupAddress={order.pickup_address}
                          deliveryAddress={order.delivery_address}
                          driverName={order.driver_name}
                          status={order.status}
                          onCallDriver={() => handleCallDriver(order.id)}
                          onGetDirections={() => handleGetDirections(order.pickup_address, order.delivery_address)}
                        />
                      ) : null
                    })()}
                  </div>
                </div>
              </div>
            )}

            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
              <TabsList className="hidden">
                <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
                <TabsTrigger value="orders">Mes Colis</TabsTrigger>
                <TabsTrigger value="new-order">Nouveau Colis</TabsTrigger>
                <TabsTrigger value="pickup-queue">Colis pour ramassage</TabsTrigger>
                <TabsTrigger value="stock">Colis en stock</TabsTrigger>
                <TabsTrigger value="billing">Facturation</TabsTrigger>
                <TabsTrigger value="bon-livraison">Bon de Livraison</TabsTrigger>
                <TabsTrigger value="bon-retour">Bon de Retour</TabsTrigger>
                <TabsTrigger value="factures">Factures</TabsTrigger>
                <TabsTrigger value="addresses">Adresses</TabsTrigger>
                <TabsTrigger value="notifications">Notifications</TabsTrigger>
                <TabsTrigger value="incidents">Incidents</TabsTrigger>
                <TabsTrigger value="support">Support</TabsTrigger>
                <TabsTrigger value="profile">Mon Profil</TabsTrigger>
              </TabsList>

              <TabsContent value="dashboard" className="space-y-6">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-tizla-dark">Tableau de bord</h2>
                    <p className="text-muted-foreground">Vue d'ensemble de vos expéditions et facturation</p>
                  </div>
                  <Badge variant="outline" className="gap-2">
                    <ShieldCheck className="w-4 h-4" /> {clientType === "account" ? "Client en Compte" : "Client Normal"}
                  </Badge>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Colis en cours</CardTitle>
                      <Package className="h-4 w-4 text-tizla-blue" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{dashboardStats.inTransit}</div>
                      <p className="text-xs text-muted-foreground">Assignés / en transit</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Livrés</CardTitle>
                      <ClipboardList className="h-4 w-4 text-tizla-blue" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{dashboardStats.delivered}</div>
                      <p className="text-xs text-muted-foreground">Derniers 30 jours</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Paiements en attente</CardTitle>
                      <Wallet className="h-4 w-4 text-tizla-blue" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{dashboardStats.pendingPayments}</div>
                      <p className="text-xs text-muted-foreground">Espèces ou factures</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Incidents</CardTitle>
                      <AlertTriangle className="h-4 w-4 text-amber-500" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{dashboardStats.incidents}</div>
                      <p className="text-xs text-muted-foreground">En cours de traitement</p>
                    </CardContent>
                  </Card>
                </div>


              </TabsContent>

              <TabsContent value="new-order" className="space-y-6">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-tizla-dark">Créer un Nouveau Colis</h2>
                    <p className="text-muted-foreground">Remplissez tous les détails de votre colis</p>
                  </div>
                </div>

                <div className="grid lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2">
                    <Card>
                      <CardHeader>
                        <CardTitle>Détails du Colis</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-6">
                        <div className="space-y-2">
                          <Label>Adresse de collecte</Label>
                          <div className="space-y-2">
                            <select className="w-full h-10 rounded-md border px-3 text-sm">
                              {addressBook.map((addr) => (
                                <option key={addr.id} value={addr.line1}>
                                  {addr.label} - {addr.line1}, {addr.city}
                                </option>
                              ))}
                            </select>
                            <Button size="sm" variant="outline" className="w-full">
                              <Plus className="w-4 h-4 mr-2" />
                              Ajouter une nouvelle adresse
                            </Button>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label>Adresse de livraison</Label>
                          <Textarea placeholder="Rue, Numéro, Ville, Code Postal" className="resize-none" rows={3} />
                        </div>

                        <div className="space-y-2">
                          <Label>Description du colis</Label>
                          <Textarea
                            placeholder="Décrivez le contenu (ex: Électronique, Documents, Vêtements...)"
                            className="resize-none"
                            rows={3}
                          />
                          <p className="text-xs text-muted-foreground">Soyez précis pour aider le chauffeur</p>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>Poids (kg)</Label>
                            <Input type="number" placeholder="0.5" min="0.1" step="0.1" />
                          </div>
                          <div className="space-y-2">
                            <Label>Frais de livraison (DH)</Label>
                            <Input type="number" placeholder="25.00" min="0" step="0.01" />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label>Notes additionnelles</Label>
                          <Textarea
                            placeholder="Instructions spéciales, précautions..."
                            className="resize-none"
                            rows={2}
                          />
                        </div>

                        <div className="space-y-3 pt-4 border-t">
                          <Button className="w-full bg-tizla-blue hover:bg-tizla-blue/90" size="lg">
                            <Package className="w-4 h-4 mr-2" />
                            Créer le Colis
                          </Button>
                          <p className="text-xs text-center text-muted-foreground">
                            En créant un colis, vous acceptez nos conditions d'utilisation
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  <div className="space-y-4">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Besoin d'aide?</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <Button variant="outline" className="w-full justify-start" size="sm">
                          <Headset className="w-4 h-4 mr-2" />
                          Contacter le support
                        </Button>
                        <Button variant="outline" className="w-full justify-start" size="sm">
                          <FileText className="w-4 h-4 mr-2" />
                          Guide d'utilisation
                        </Button>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="orders" className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold text-tizla-dark">Mes Colis</h2>
                  <div className="flex items-center gap-3">
                    <Input
                      placeholder="Rechercher"
                      className="w-[180px]"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <select
                      className="h-10 rounded-md border px-3 text-sm"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                    >
                      <option value="all">Tous les statuts</option>
                      <option value="awaiting_pricing">Tarification en attente</option>
                      <option value="pricing_set">Prix confirmé</option>
                      <option value="pending">En attente</option>
                      <option value="assigned">Assigné</option>
                      <option value="pickup_scheduled">Ramassage planifié</option>
                      <option value="picked_up">Récupéré</option>
                      <option value="in_transit">En transit</option>
                      <option value="in_transit_to_b">En transit vers agence B</option>
                      <option value="agency_a_entry">Entré agence A</option>
                      <option value="agency_b_entry">Entré agence B</option>
                      <option value="warehouse_stock">En stock</option>
                      <option value="delivery_assigned">Livreur final</option>
                      <option value="delivered">Livré</option>
                      <option value="cancelled">Annulé</option>
                    </select>
                    <Badge variant="outline">{filteredOrders.length} colis</Badge>
                  </div>
                </div>

                <div className="grid gap-4">
                  {filteredOrders.length === 0 ? (
                    <Card>
                      <CardContent className="pt-12 pb-12 text-center">
                        <Package className="h-12 w-12 mx-auto mb-4 text-slate-300" />
                        <p className="text-slate-500 dark:text-slate-400 font-medium">Aucun colis trouvé</p>
                        <p className="text-sm text-slate-400 dark:text-slate-500 mt-2">Essayez de modifier vos filtres</p>
                      </CardContent>
                    </Card>
                  ) : (
                    filteredOrders.map((order) => {
                      const trackingCode = order.tracking_code || generateTrackingCode(order.id)
                      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(trackingCode)}`
                      const barcodeUrl = `https://barcode.tec-it.com/barcode.ashx?data=${encodeURIComponent(trackingCode)}&code=Code128&dpi=96`

                      return (
                        <Card key={order.id} className="hover:shadow-lg transition-all border-l-4 border-l-blue-600">
                          <CardHeader className="pb-3">
                            <div className="flex items-center justify-between gap-4">
                              <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                  <CardTitle className="text-lg">Colis #{order.id}</CardTitle>
                                  <Badge className={getStatusColor(order.status)}>{getStatusText(order.status)}</Badge>
                                  {order.tracking_code && (
                                    <Badge variant="outline" className="font-mono text-xs">{order.tracking_code}</Badge>
                                  )}
                                </div>
                                <CardDescription>
                                  📅 {new Date(order.created_at).toLocaleDateString("fr-FR", {
                                    year: "numeric",
                                    month: "long",
                                    day: "numeric",
                                  })} à {new Date(order.created_at).toLocaleTimeString("fr-FR", {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </CardDescription>
                              </div>
                              <div className="text-right">
                                <p className="text-lg font-bold text-green-600">{order.delivery_fee} DH</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">Frais de livraison</p>
                              </div>
                            </div>
                          </CardHeader>
                          <CardContent className="space-y-4">
                            {/* Adresses */}
                            <div className="grid md:grid-cols-2 gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                              <div className="space-y-2">
                                <div className="flex items-start gap-2">
                                  <MapPin className="w-4 h-4 text-green-600 mt-1 flex-shrink-0" />
                                  <div>
                                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">📍 Ramassage</p>
                                    <p className="text-sm text-slate-900 dark:text-white mt-1">{order.pickup_address}</p>
                                  </div>
                                </div>
                              </div>
                              <div className="space-y-2">
                                <div className="flex items-start gap-2">
                                  <Package className="w-4 h-4 text-blue-600 mt-1 flex-shrink-0" />
                                  <div>
                                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">🎯 Livraison</p>
                                    <p className="text-sm text-slate-900 dark:text-white mt-1">{order.delivery_address}</p>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Détails du colis */}
                            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-3">
                              <div className="bg-slate-50 dark:bg-slate-900 p-3 rounded-lg">
                                <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">📦 Description</p>
                                <p className="text-sm text-slate-900 dark:text-white mt-1">{order.package_description}</p>
                              </div>

                              {order.driver_name && (
                                <div className="bg-slate-50 dark:bg-slate-900 p-3 rounded-lg">
                                  <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">🚗 Livreur</p>
                                  <p className="text-sm text-slate-900 dark:text-white mt-1">{order.driver_name}</p>
                                </div>
                              )}

                              {order.package_type && (
                                <div className="bg-slate-50 dark:bg-slate-900 p-3 rounded-lg">
                                  <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">📋 Type</p>
                                  <p className="text-sm text-slate-900 dark:text-white mt-1 capitalize">{order.package_type}</p>
                                </div>
                              )}

                              {order.payment_option && (
                                <div className="bg-slate-50 dark:bg-slate-900 p-3 rounded-lg">
                                  <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">💳 Paiement</p>
                                  <p className="text-sm text-slate-900 dark:text-white mt-1 capitalize">{order.payment_option}</p>
                                </div>
                              )}
                            </div>

                            <div className="flex flex-wrap gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  setExpandedOrderId((prev) => (prev === order.id ? null : order.id))
                                }
                              >
                                {expandedOrderId === order.id ? "Masquer les détails" : "Voir les détails"}
                              </Button>
                              <Button
                                size="sm"
                                className="bg-tizla-blue hover:bg-tizla-blue/90"
                                onClick={() => handleDownloadPdf(order)}
                              >
                                Télécharger PDF
                              </Button>
                              {order.status === "in_transit" && (
                                <>
                                  <Button
                                    size="sm"
                                    className="bg-tizla-blue hover:bg-tizla-blue/90"
                                    onClick={() => handleTrackOrder(order.id)}
                                  >
                                    <MapPin className="w-4 h-4 mr-2" />
                                    Suivre en Temps Réel
                                  </Button>
                                  <Button size="sm" variant="outline" onClick={() => handleCallDriver(order.id)}>
                                    <Phone className="w-4 h-4 mr-2" />
                                    Contacter le Livreur
                                  </Button>
                                </>
                              )}
                              {order.status === "delivered" && (
                                <Button size="sm" variant="outline" onClick={() => handleRateDelivery(order.id)}>
                                  <Star className="w-4 h-4 mr-2" />
                                  Évaluer la Livraison
                                </Button>
                              )}
                            </div>

                            {expandedOrderId === order.id && (
                              <div className="border rounded-lg p-3 grid md:grid-cols-2 gap-3 bg-slate-50 dark:bg-slate-900">
                                <div className="space-y-1">
                                  <p className="text-xs text-muted-foreground">Code de suivi</p>
                                  <p className="font-semibold">{trackingCode}</p>
                                  <p className="text-xs text-muted-foreground">Paiement</p>
                                  <p className="font-medium">{order.payment_option || "Espèces"}</p>
                                  <p className="text-xs text-muted-foreground">Type / Poids</p>
                                  <p className="text-sm">{order.package_type || "-"} / {order.package_weight || "-"} kg</p>
                                  {order.notes && (
                                    <p className="text-xs text-muted-foreground">Notes: {order.notes}</p>
                                  )}
                                  {order.package_photo && (
                                    <div className="pt-2">
                                      <p className="text-xs text-muted-foreground mb-1">Photo du colis</p>
                                      <img
                                        src={order.package_photo}
                                        alt="Photo du colis"
                                        className="max-h-32 rounded border"
                                      />
                                    </div>
                                  )}
                                </div>
                                <div className="flex flex-col sm:flex-row md:flex-col gap-3 items-start md:items-end">
                                  <div className="text-center">
                                    <img src={qrUrl} alt="QR Code" className="w-32 h-32 rounded border bg-white dark:bg-slate-950" />
                                    <p className="text-xs text-muted-foreground mt-1">QR Code</p>
                                  </div>
                                  <div className="text-center">
                                    <img src={barcodeUrl} alt="Code-barres" className="bg-white dark:bg-slate-950 p-2 rounded border" />
                                    <p className="text-xs text-muted-foreground mt-1">Code-barres</p>
                                  </div>
                                </div>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      )
                    })
                  )}
                </div>
              </TabsContent>
              <TabsContent value="pickup-queue" className="space-y-6">

                <Card>
                  <CardHeader>
                    <CardTitle>Colis pour ramassage</CardTitle>
                    <CardDescription>Liste des colis en attente de récupération par un livreur (Tizla Express).</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {pickupOrders.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-8 text-center">
                        <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4">
                          <Truck className="w-8 h-8 text-slate-400 dark:text-slate-500" />
                        </div>
                        <h3 className="text-lg font-medium text-slate-900 dark:text-white">Aucun colis prévu</h3>
                        <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                          Créez un nouveau colis pour planifier un ramassage. Les colis apparaîtront ici une fois validés.
                        </p>
                        <Button variant="outline" className="mt-4" onClick={() => setActiveTab("new-order")}>
                          <Plus className="w-4 h-4 mr-2" />
                          Nouveau colis
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {pickupOrders.map((order) => (
                          <div key={order.id} className="flex items-center justify-between p-4 border rounded-lg bg-white dark:bg-slate-950 shadow-sm">
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 bg-blue-50 dark:bg-slate-800 rounded-full flex items-center justify-center text-blue-600 font-bold">
                                #{order.id}
                              </div>
                              <div>
                                <p className="font-medium">{order.pickup_address}</p>
                                <p className="text-sm text-muted-foreground">
                                  {order.package_description} • {getStatusText(order.status)}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-medium text-tizla-blue">{order.delivery_fee} DH</p>
                              <p className="text-xs text-muted-foreground">{new Date(order.created_at).toLocaleDateString()}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="stock" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Colis en stock</CardTitle>
                    <CardDescription>Colis présents dans nos agences ou entrepôts.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {stockOrders.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-8 text-center">
                        <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4">
                          <Package className="w-8 h-8 text-slate-400 dark:text-slate-500" />
                        </div>
                        <h3 className="text-lg font-medium text-slate-900 dark:text-white">Aucun colis en stock</h3>
                        <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                          Vos colis sont soit en cours de ramassage, en transit, ou déjà livrés.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {stockOrders.map((order) => (
                          <div key={order.id} className="flex items-center justify-between p-4 border rounded-lg bg-white dark:bg-slate-950 shadow-sm">
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 bg-amber-50 rounded-full flex items-center justify-center text-amber-600 font-bold">
                                #{order.id}
                              </div>
                              <div>
                                <p className="font-medium">{order.package_description}</p>
                                <p className="text-sm text-muted-foreground">
                                  {getStatusText(order.status)} • {order.delivery_address}
                                </p>
                              </div>
                            </div>
                            <Button size="sm" variant="ghost" onClick={() => {
                              setTrackingOrderId(order.id)
                            }}>
                              Voir localisation
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="bon-livraison" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Bon de Livraison</CardTitle>
                    <CardDescription>Consultez et gérez vos bons de livraison (générés automatiquement lors du ramassage)</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {deliveryNotes.length === 0 ? (
                      <p className="text-muted-foreground">Aucun bon de livraison disponible pour le moment</p>
                    ) : (
                      <div className="space-y-4">
                        {deliveryNotes.map((note) => (
                          <div key={note.id} className="flex items-center justify-between p-4 border rounded-lg bg-white dark:bg-slate-950 shadow-sm hover:border-tizla-blue transition-colors">
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 bg-tizla-blue/10 rounded-full flex items-center justify-center text-tizla-blue">
                                <FileText className="w-6 h-6" />
                              </div>
                              <div>
                                <p className="font-bold text-tizla-dark">{note.note_number}</p>
                                <p className="text-xs text-muted-foreground">Colis #{note.order_id} • {note.package_description}</p>
                                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Vers: {note.delivery_address}</p>
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-2">
                              <Badge className={getStatusColor(note.status || "picked_up")}>
                                {getStatusText(note.status || "picked_up")}
                              </Badge>
                              <p className="text-xs text-muted-foreground">{new Date(note.created_at).toLocaleDateString("fr-FR")}</p>
                              <Button size="sm" variant="outline" className="h-8" onClick={() => {
                                const order = orders.find(o => o.id === note.order_id);
                                if (order) handleDownloadPdf(order);
                              }}>
                                <ArrowDownToLine className="w-3 h-3 mr-1" /> PDF
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="bon-retour" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Bon de Retour</CardTitle>
                    <CardDescription>Consultez et gérez vos bons de retour</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground">Aucun bon de retour disponible pour le moment</p>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="factures" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Factures</CardTitle>
                    <CardDescription>Consultez et gérez vos factures</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground">Aucune facture disponible pour le moment</p>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="billing" className="space-y-6">
                <div className="flex flex-col gap-2">
                  <h2 className="text-2xl font-bold text-tizla-dark">Paiement & Facturation</h2>
                  <p className="text-muted-foreground">Suivi des paiements et factures ({clientType === "account" ? "mensuelles" : "à l'unité"}).</p>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  <Card>
                    <CardHeader>
                      <CardTitle>Statut compte</CardTitle>
                      <CardDescription>Validation & blocage</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <Badge className={accountStatus === "blocked" ? "bg-red-100 text-red-700" : accountStatus === "pending" ? "bg-amber-100 text-amber-700" : "bg-green-100 text-green-700"}>
                        {accountStatus === "blocked" ? "Bloqué" : accountStatus === "pending" ? "En attente validation" : "Actif"}
                      </Badge>
                      <p className="text-xs text-muted-foreground">Blocage automatique possible en cas d'impayé.</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader>
                      <CardTitle>Factures en attente</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-3xl font-bold">{payments.filter((p) => p.status !== "paid").length}</div>
                      <p className="text-xs text-muted-foreground">Inclut les paiements espèces non marqués payés</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader>
                      <CardTitle>Mode de paiement</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="font-medium">{clientType === "normal" ? "Espèces uniquement" : "Espèces + Facturation mensuelle"}</p>
                      <p className="text-xs text-muted-foreground">Avant ou après livraison selon votre choix.</p>
                    </CardContent>
                  </Card>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle>{clientType === "account" ? "Factures mensuelles" : "Paiements individuels"}</CardTitle>
                    <CardDescription>Suivi du statut (en attente, payé, en retard).</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-5 text-xs font-medium text-muted-foreground">
                      <span>Facture</span>
                      <span>Montant</span>
                      <span>Statut</span>
                      <span>Échéance</span>
                      <span>Action</span>
                    </div>
                    {payments.slice(0, 6).map((p) => (
                      <div key={p.id} className="grid grid-cols-5 items-center text-sm border rounded-md px-3 py-2">
                        <span className="font-medium">{p.invoice_number}</span>
                        <span>{p.amount} DH</span>
                        <Badge className={p.status === "paid" ? "bg-green-100 text-green-700" : p.status === "overdue" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"}>
                          {p.status === "paid" ? "Payée" : p.status === "overdue" ? "En retard" : "En attente"}
                        </Badge>
                        <span className="text-xs text-muted-foreground">{p.due_date ? new Date(p.due_date).toLocaleDateString("fr-FR") : "-"}</span>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline">PDF</Button>
                          {p.status !== "paid" && <Button size="sm" className="bg-tizla-blue hover:bg-tizla-blue/90">Marquer payé</Button>}
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="addresses" className="space-y-6">
                <div className="flex flex-col gap-2">
                  <h2 className="text-2xl font-bold text-tizla-dark">Gestion des adresses</h2>
                  <p className="text-muted-foreground">Ajoutez, modifiez, définissez des favoris pour réutiliser rapidement.</p>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle>Nouvelle adresse</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid md:grid-cols-2 gap-3">
                      <Input placeholder="Label (Maison, Bureau...)" value={addressForm.label} onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value })} />
                      <Input placeholder="Téléphone" value={addressForm.phone} onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })} />
                      <Input placeholder="Adresse complète" value={addressForm.line1} onChange={(e) => setAddressForm({ ...addressForm, line1: e.target.value })} className="md:col-span-2" />
                      <Input placeholder="Ville / Région" value={addressForm.city} onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })} />
                    </div>
                    <Button type="button" className="bg-tizla-blue hover:bg-tizla-blue/90" onClick={handleAddAddress}>
                      Ajouter
                    </Button>
                  </CardContent>
                </Card>

                <div className="grid gap-3 md:grid-cols-2">
                  {addressBook.map((addr) => (
                    <Card key={addr.id} className={addr.favorite ? "border-tizla-blue" : ""}>
                      <CardHeader className="flex flex-row items-start justify-between">
                        <div>
                          <CardTitle className="text-base">{addr.label}</CardTitle>
                          <CardDescription>{addr.line1}</CardDescription>
                        </div>
                        {addr.favorite && <Badge className="bg-tizla-blue text-white">Favori</Badge>}
                      </CardHeader>
                      <CardContent className="space-y-2 text-sm">
                        <p>{addr.city}</p>
                        <p>{addr.phone}</p>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" onClick={() => handleToggleFavorite(addr.id)}>Favori</Button>
                          <Button size="sm" variant="outline" onClick={() => handleRemoveAddress(addr.id)}>Supprimer</Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="notifications" className="space-y-6">
                <h2 className="text-2xl font-bold text-tizla-dark">Notifications</h2>
                <Card>
                  <CardHeader>
                    <CardTitle>Canaux</CardTitle>
                    <CardDescription>Emails / SMS / Push selon votre préférence.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {[
                      { key: "pickup", label: "Ramassage" },
                      { key: "payment", label: "Paiement reçu" },
                      { key: "delivery", label: "Livraison" },
                      { key: "incident", label: "Incident" },
                    ].map((item) => (
                      <div key={item.key} className="flex items-center justify-between rounded-lg border p-3">
                        <div>
                          <p className="font-medium text-sm">{item.label}</p>
                          <p className="text-xs text-muted-foreground">Notification email/SMS + push</p>
                        </div>
                        <Switch
                          checked={(notificationsPrefs as any)[item.key]}
                          onCheckedChange={(checked) =>
                            setNotificationsPrefs((prev) => ({ ...prev, [item.key]: checked }))
                          }
                          aria-label={`Activer notification ${item.label}`}
                        />
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="incidents" className="space-y-6">
                <div className="flex flex-col gap-1">
                  <h2 className="text-2xl font-bold text-tizla-dark">Gestion des incidents</h2>
                  <p className="text-muted-foreground">Refus, absence, colis endommagé. Historique des tentatives.</p>
                </div>
                <div className="grid gap-3">
                  {incidents.length === 0 && <p className="text-sm text-muted-foreground">Aucun incident déclaré.</p>}
                  {incidents.map((incident) => (
                    <Card key={incident.id}>
                      <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                          <CardTitle className="text-base">Incident #{incident.id} • Colis #{incident.order_id}</CardTitle>
                          <CardDescription>{incident.note}</CardDescription>
                        </div>
                        <Badge className={incident.status === "clos" ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}>
                          {incident.status === "clos" ? "Clos" : "En cours"}
                        </Badge>
                      </CardHeader>
                      <CardContent className="flex flex-col gap-2 text-sm">
                        <div className="flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-amber-500" /> Motif: {incident.type}</div>
                        <div className="text-xs text-muted-foreground">Dernière mise à jour {new Date(incident.updated_at).toLocaleString("fr-FR")}</div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="support" className="space-y-6">
                <div className="flex items-center gap-2">
                  <Headset className="w-5 h-5 text-tizla-blue" />
                  <div>
                    <h2 className="text-2xl font-bold text-tizla-dark">Support client</h2>
                    <p className="text-muted-foreground">Créez un ticket ou appelez directement.</p>
                  </div>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle>Nouveau ticket</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Input placeholder="Sujet" value={supportForm.subject} onChange={(e) => setSupportForm({ ...supportForm, subject: e.target.value })} />
                    <Textarea placeholder="Décrivez votre problème" rows={4} value={supportForm.message} onChange={(e) => setSupportForm({ ...supportForm, message: e.target.value })} />
                    <div className="flex gap-2">
                      <Button className="bg-tizla-blue hover:bg-tizla-blue/90" type="button" onClick={handleSupportSubmit}>Envoyer</Button>
                      <Button variant="outline" type="button" onClick={handleContactSupport}>Appeler le support</Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="profile" className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold text-tizla-dark mb-2">Mon Profil</h2>
                  <p className="text-muted-foreground">Gérez vos informations personnelles</p>
                </div>

                <div className="max-w-xl mx-auto">
                  <Card>
                    <CardHeader>
                      <CardTitle>Informations Personnelles</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="flex flex-col items-center justify-center mb-6">
                        <div className="relative group">
                          <Avatar className="w-24 h-24 border-2 border-gray-200 dark:border-slate-800">
                            <AvatarImage src={profileForm.profilePicture} alt="Profile" />
                            <AvatarFallback className="bg-gray-100 dark:bg-slate-800">
                              <User className="w-12 h-12 text-gray-400" />
                            </AvatarFallback>
                          </Avatar>
                          <label
                            htmlFor="dashboard-profile-upload"
                            className="absolute inset-0 flex items-center justify-center bg-black/40 text-white opacity-0 group-hover:opacity-100 transition-opacity rounded-full cursor-pointer"
                          >
                            <Upload className="w-6 h-6" />
                          </label>
                          <input
                            id="dashboard-profile-upload"
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0]
                              if (file) {
                                if (file.size > 2 * 1024 * 1024) {
                                  alert("La photo de profil ne doit pas dépasser 2 Mo")
                                  return
                                }
                                const reader = new FileReader()
                                reader.onloadend = () => {
                                  setProfileForm(prev => ({ ...prev, profilePicture: reader.result as string }))
                                }
                                reader.readAsDataURL(file)
                              }
                            }}
                          />
                          {profileForm.profilePicture && (
                            <button
                              type="button"
                              onClick={() => setProfileForm(prev => ({ ...prev, profilePicture: "" }))}
                              className="absolute -top-1 -right-1 bg-red-500 text-white p-1 rounded-full shadow-sm hover:bg-red-600 transition-colors"
                              title="Supprimer la photo"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mt-2">
                          Modifier votre photo
                        </p>
                      </div>

                      <div className="space-y-2">
                        <Label>Nom Complet</Label>
                        <Input
                          value={profileForm.name}
                          onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Email</Label>
                        <Input
                          type="email"
                          value={profileForm.email}
                          onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Téléphone</Label>
                        <Input
                          value={profileForm.phone}
                          onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                          placeholder="+212XXXXXXXXX"
                        />
                        <p className="text-[10px] text-muted-foreground">Format requis: +212 suivi de 9 chiffres</p>
                      </div>
                      <div className="space-y-2">
                        <Label>Ville</Label>
                        <MoroccanCitySelect
                          value={profileForm.city}
                          onChange={(val: string) => setProfileForm({ ...profileForm, city: val })}
                          className="w-full"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Adresse par Défaut</Label>
                        <Textarea
                          value={profileForm.address}
                          onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                          rows={2}
                        />
                      </div>
                      <Button className="w-full bg-gradient-to-r from-tizla-blue to-tizla-red hover:opacity-90" onClick={async () => {
                        try {
                          if (!currentUser) return

                          // Strict Validation
                          if (!profileForm.name || !profileForm.email || !profileForm.phone || !profileForm.city || !profileForm.address) {
                            alert("Tous les champs sont obligatoires")
                            return
                          }

                          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
                          if (!emailRegex.test(profileForm.email)) {
                            alert("Format d'email invalide (doit contenir @ et .)")
                            return
                          }

                          const phoneRegex = /^\+212[0-9]{9}$/
                          if (!phoneRegex.test(profileForm.phone)) {
                            alert("Le numéro de téléphone doit être le format +212 suivi de 9 chiffres (ex: +212612345678)")
                            return
                          }

                          // split name into first/last
                          const [firstName, ...lastParts] = profileForm.name.split(" ")
                          const lastName = lastParts.join(" ")

                          const res = await fetch(`/api/admin/users/${currentUser.id}`, {
                            method: "PUT",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              name: `${firstName} ${lastName}`.trim(),
                              email: profileForm.email,
                              phone: profileForm.phone,
                              city: profileForm.city,
                              address: profileForm.address,
                              profile_picture: profileForm.profilePicture
                            }),
                          })

                          if (res.ok) {
                            const data = await res.json()
                            // update localStorage user
                            const updatedUser = {
                              ...(JSON.parse(localStorage.getItem("user") || "{}")),
                              first_name: firstName,
                              last_name: lastName,
                              email: profileForm.email,
                              phone: profileForm.phone,
                              city: profileForm.city,
                              address: profileForm.address,
                              profile_picture: profileForm.profilePicture
                            }
                            localStorage.setItem("user", JSON.stringify(updatedUser))
                            setCurrentUser(updatedUser)
                            alert("Profil mis à jour avec succès")
                          } else {
                            const err = await res.json()
                            alert(err.error || "Erreur lors de la mise à jour")
                          }
                        } catch (err) {
                          console.error("Error updating profile:", err)
                          alert("Erreur lors de la mise à jour du profil")
                        }
                      }}>Mettre à Jour</Button>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>


      {/* Rating modal */}
      {
        showRatingModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-slate-950 rounded-lg w-full max-w-md p-6">
              <h3 className="text-lg font-semibold mb-4">Évaluer la livraison</h3>
              <div className="mb-3">
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      aria-label={`${n} stars`}
                      onClick={() => setRatingValue(n)}
                      className={`text-2xl ${n <= ratingValue ? "text-yellow-400" : "text-gray-300"}`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>
              <div className="mb-4">
                <Label>Commentaire (optionnel)</Label>
                <Textarea value={ratingComment} onChange={(e) => setRatingComment(e.target.value)} rows={3} />
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => { setShowRatingModal(false); setRatingOrderId(null); setRatingComment(""); setRatingValue(5); }}>
                  Annuler
                </Button>
                <Button className="bg-tizla-blue hover:bg-tizla-blue/90" onClick={submitRating}>
                  Envoyer
                </Button>
              </div>
            </div>
          </div>
        )
      }
      {
        showScanner && (
          <QrScanner
            onScan={(decodedText) => {
              setShowScanner(false)
              // Navigate to order if tracking code matches
              const orderId = decodedText.replace('TIZ-', '')
              const order = orders.find(o => o.id === parseInt(orderId))
              if (order) {
                setTrackingOrderId(order.id)
                setShowNotification(`Commande #${order.id} trouvée`)
                setTimeout(() => setShowNotification(""), 3000)
              } else {
                setShowNotification(`Code ${decodedText} non trouvé`)
                setTimeout(() => setShowNotification(""), 3000)
              }
            }}
            onClose={() => setShowScanner(false)}
          />
        )
      }

    </div >
  )
}
