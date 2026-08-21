"use client"

import { useState, useEffect, useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { DashboardHeader, DashboardToast } from "@/components/dashboard/dashboard-header"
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
    Building2,
} from "lucide-react"
import { useWebSocket } from "@service/websocket"

export default function AgencyDashboard() {
    const [currentUser, setCurrentUser] = useState<any>(null)
    const [agency, setAgency] = useState<any>(null)
    const [allAgencies, setAllAgencies] = useState<any[]>([])
    const [transporters, setTransporters] = useState<any[]>([])
    const [manifests, setManifests] = useState<any[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [orders, setOrders] = useState<any[]>([])
    const [searchId, setSearchId] = useState("")
    const [showNotification, setShowNotification] = useState("")
    const [selectedDestination, setSelectedDestination] = useState("")
    const [selectedTransporter, setSelectedTransporter] = useState("")

    const { sendMessage } = useWebSocket("ws://localhost:3001")

    const loadManifests = async (agencyId: number) => {
        const [outgoingRes, incomingRes] = await Promise.all([
            fetch(`/api/manifests?origin_agency_id=${agencyId}`),
            fetch(`/api/manifests?destination_agency_id=${agencyId}&status=in_transit`),
        ])
        const outgoing = outgoingRes.ok ? (await outgoingRes.json()).manifests || [] : []
        const incoming = incomingRes.ok ? (await incomingRes.json()).manifests || [] : []
        // Dédoublonne au cas où une agence serait à la fois origine et destination
        const byId = new Map<number, any>()
        ;[...outgoing, ...incoming].forEach((m) => byId.set(m.id, m))
        setManifests(Array.from(byId.values()))
    }

    useEffect(() => {
        const loadData = async () => {
            try {
                const stored = localStorage.getItem("user")
                const parsed = stored ? JSON.parse(stored) : null

                if (!parsed || parsed.user_type !== "agency") {
                    window.location.href = "/auth/signin"
                    return
                }

                setCurrentUser(parsed)

                // Fetch agencies to find the one assigned to this user
                const agencyRes = await fetch("/api/agencies")
                if (agencyRes.ok) {
                    const { agencies } = await agencyRes.json()
                    setAllAgencies(agencies)
                    const myAgency = agencies.find((a: any) => a.id === parsed.agency_id)
                    setAgency(myAgency)
                    if (myAgency) await loadManifests(myAgency.id)
                }

                // Fetch all orders
                const ordersRes = await fetch("/api/orders?status=all")
                if (ordersRes.ok) {
                    const data = await ordersRes.json()
                    setOrders(data.orders || [])
                }

                // Fetch transporters available for manifest assignment
                const transportersRes = await fetch("/api/agency/transporters")
                if (transportersRes.ok) {
                    const data = await transportersRes.json()
                    setTransporters(data.transporters || [])
                }
            } catch (err) {
                console.error("Failed to load agency data", err)
            } finally {
                setIsLoading(false)
            }
        }
        loadData()
    }, [])

    const handleCreateManifest = async () => {
        const ordersToShip = orders.filter(o => o.status === "transit_prep")
        if (ordersToShip.length === 0) {
            setShowNotification("Aucun colis prêt pour le transfert")
            return
        }
        if (!selectedDestination || !selectedTransporter) {
            setShowNotification("Choisissez une agence de destination et un transporteur")
            return
        }
        try {
            const res = await fetch("/api/manifests", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    transporter_id: Number(selectedTransporter),
                    origin_agency_id: agency.id,
                    destination_agency_id: Number(selectedDestination),
                    order_ids: ordersToShip.map(o => o.id),
                }),
            })
            if (res.ok) {
                setShowNotification(`Manifeste créé avec ${ordersToShip.length} colis`)
                setSelectedDestination("")
                setSelectedTransporter("")
                await loadManifests(agency.id)
                const ordersRes = await fetch("/api/orders?status=all")
                if (ordersRes.ok) setOrders((await ordersRes.json()).orders || [])
            } else {
                setShowNotification("Échec de la création du manifeste")
            }
        } catch (err) {
            console.error(err)
        }
    }

    const handleDepartManifest = async (manifestId: number) => {
        try {
            const res = await fetch(`/api/manifests/${manifestId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "depart" }),
            })
            if (res.ok) {
                setShowNotification("Manifeste parti — colis en transit")
                await loadManifests(agency.id)
                const ordersRes = await fetch("/api/orders?status=all")
                if (ordersRes.ok) setOrders((await ordersRes.json()).orders || [])
            } else {
                const data = await res.json()
                setShowNotification(data.error || "Échec du départ")
            }
        } catch (err) {
            console.error(err)
        }
    }

    const handleArriveManifest = async (manifestId: number) => {
        try {
            const res = await fetch(`/api/manifests/${manifestId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "arrive" }),
            })
            if (res.ok) {
                setShowNotification("Manifeste réceptionné — colis entrés en agence")
                await loadManifests(agency.id)
                const ordersRes = await fetch("/api/orders?status=all")
                if (ordersRes.ok) setOrders((await ordersRes.json()).orders || [])
            } else {
                const data = await res.json()
                setShowNotification(data.error || "Échec de la réception")
            }
        } catch (err) {
            console.error(err)
        }
    }

    // Filters
    const stockOrders = useMemo(() =>
        orders.filter(o =>
            (o.status === "agency_a_entry" && o.agency_a_id === agency?.id) ||
            (o.status === "agency_b_entry" && o.agency_b_id === agency?.id)
        ), [orders, agency])

    const incomingPickups = useMemo(() =>
        orders.filter(o => o.status === "picked_up"), [orders])

    const handleStatusUpdate = async (orderId: number, newStatus: string, additionalData: any = {}) => {
        try {
            const res = await fetch(`/api/orders/${orderId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status: newStatus, ...additionalData })
            })

            if (res.ok) {
                setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus, ...additionalData } : o))
                setShowNotification(`Statut mis à jour : ${newStatus}`)

                sendMessage({
                    type: "order_status_update",
                    order_id: orderId,
                    data: { status: newStatus }
                })
            }
        } catch (err) {
            console.error(err)
        }
    }

    const handleReception = async (id: string) => {
        const order = orders.find(o => o.id === Number(id) || o.tracking_code === id)
        if (!order) {
            setShowNotification("Colis non trouvé")
            return
        }

        if (order.status === "picked_up") {
            // Step 3: Entry at Agency A
            await handleStatusUpdate(order.id, "agency_a_entry", { agency_a_id: agency.id })
        } else if (order.status === "inter_agency_transit") {
            // Step 6: Entry at Agency B
            await handleStatusUpdate(order.id, "agency_b_entry", { agency_b_id: agency.id })
        } else {
            setShowNotification("Ce colis n'est pas en transit vers cette agence")
        }
        setSearchId("")
    }

    if (isLoading) return <div className="p-8 text-center text-slate-500 dark:text-slate-400">Chargement...</div>

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex flex-col">
            <DashboardToast message={showNotification} />

            <DashboardHeader
                icon={<Building2 className="w-6 h-6" />}
                title={agency?.name || "Agence Tizla"}
                subtitle={agency?.city}
                userName={currentUser ? `${currentUser.first_name} ${currentUser.last_name}` : undefined}
                userRole="Magasinier"
                onLogout={() => {
                    localStorage.removeItem("user")
                    window.location.href = "/auth/signin"
                }}
            />

            <main className="flex-1 container py-8">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex items-center gap-4">
                                <div className="bg-blue-100 p-3 rounded-lg"><Package className="text-blue-600" /></div>
                                <div>
                                    <p className="text-2xl font-bold">{stockOrders.length}</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">Colis en Stock</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex items-center gap-4">
                                <div className="bg-amber-100 p-3 rounded-lg"><Truck className="text-amber-600" /></div>
                                <div>
                                    <p className="text-2xl font-bold">{incomingPickups.length}</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">Ramassages en cours</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex items-center gap-4">
                                <div className="bg-green-100 p-3 rounded-lg"><ScanLine className="text-green-600" /></div>
                                <div>
                                    <p className="text-2xl font-bold">{orders.filter(o => o.status === "transit_prep").length}</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">Prêts pour transfert</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex items-center gap-4">
                                <div className="bg-purple-100 p-3 rounded-lg"><ClipboardList className="text-purple-600" /></div>
                                <div>
                                    <p className="text-2xl font-bold">{orders.filter(o => o.status === "delivery_assigned").length}</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">Affectés à la livraison</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <Tabs defaultValue="reception" className="space-y-6">
                    <TabsList className="bg-white dark:bg-slate-950 border p-1 h-12">
                        <TabsTrigger value="reception" className="data-[state=active]:bg-tizla-blue data-[state=active]:text-white gap-2">
                            <ScanLine className="w-4 h-4" /> Réception & Scan
                        </TabsTrigger>
                        <TabsTrigger value="stock" className="data-[state=active]:bg-tizla-blue data-[state=active]:text-white gap-2">
                            <Package className="w-4 h-4" /> Inventaire Agency
                        </TabsTrigger>
                        <TabsTrigger value="transfer" className="data-[state=active]:bg-tizla-blue data-[state=active]:text-white gap-2">
                            <ArrowRightLeft className="w-4 h-4" /> Transferts & Dispatch
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="reception">
                        <Card className="border-2 border-dashed border-slate-200 dark:border-slate-800">
                            <CardContent className="flex flex-col items-center py-12">
                                <div className="bg-slate-100 dark:bg-slate-800 p-6 rounded-full mb-6">
                                    <ScanLine className="w-12 h-12 text-slate-400 dark:text-slate-500" />
                                </div>
                                <h3 className="text-lg font-bold mb-2">Scanner un colis (Réception)</h3>
                                <p className="text-slate-500 dark:text-slate-400 mb-6 text-center max-w-sm">
                                    Entrez l'ID ou le code de suivi pour confirmer l'arrivée à l'agence (Étape 3 ou Étape 6)
                                </p>
                                <div className="flex w-full max-w-md gap-2">
                                    <Input
                                        placeholder="Ex: TIZ-000001"
                                        value={searchId}
                                        onChange={e => setSearchId(e.target.value)}
                                        className="h-12 text-lg"
                                    />
                                    <Button size="lg" className="bg-tizla-blue hover:bg-tizla-blue/90" onClick={() => handleReception(searchId)}>
                                        Valider
                                    </Button>
                                </div>

                                <div className="mt-12 w-full max-w-2xl">
                                    <h4 className="text-sm font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-4">Dernières réceptions</h4>
                                    <div className="bg-white dark:bg-slate-950 border rounded-lg divide-y">
                                        {stockOrders.slice(0, 5).map(o => (
                                            <div key={o.id} className="p-4 flex items-center justify-between">
                                                <div className="flex items-center gap-3">
                                                    <CheckCircle2 className="text-green-500 w-5 h-5" />
                                                    <div>
                                                        <p className="font-bold text-sm">#{o.tracking_code}</p>
                                                        <p className="text-xs text-slate-500 dark:text-slate-400">{o.package_description}</p>
                                                    </div>
                                                </div>
                                                <Badge variant="secondary">{new Date(o.updated_at).toLocaleTimeString()}</Badge>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    <TabsContent value="stock">
                        <div className="grid gap-4">
                            <div className="bg-white dark:bg-slate-950 p-4 border rounded-lg flex items-center justify-between">
                                <div className="relative flex-1 max-w-md">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
                                    <Input className="pl-10" placeholder="Filtrer par destination, ID..." />
                                </div>
                            </div>

                            {stockOrders.map(o => (
                                <Card key={o.id} className="hover:border-tizla-blue transition-colors">
                                    <CardContent className="p-4 flex items-center justify-between">
                                        <div className="flex gap-4 items-center">
                                            <div className="bg-slate-50 dark:bg-slate-900 p-3 rounded border font-mono font-bold text-tizla-blue">
                                                #{o.id}
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <p className="font-bold">{o.tracking_code}</p>
                                                    <Badge className="bg-green-100 text-green-700">{o.status === "agency_a_entry" ? "Tris en cours" : "Prêt livraison"}</Badge>
                                                </div>
                                                <p className="text-sm text-slate-500 dark:text-slate-400">{o.package_description}</p>
                                                <div className="flex items-center gap-4 mt-1 text-xs text-slate-400 dark:text-slate-500">
                                                    <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> De: {o.pickup_address}</span>
                                                    <span className="flex items-center gap-1"><ArrowRightLeft className="w-3 h-3" /> Pour: {o.delivery_address}</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex gap-2">
                                            {o.status === "agency_a_entry" && (
                                                <Button size="sm" className="bg-amber-600 hover:bg-amber-700" onClick={() => handleStatusUpdate(o.id, "transit_prep")}>
                                                    Préparer Transfert
                                                </Button>
                                            )}
                                            {o.status === "agency_b_entry" && (
                                                <Button size="sm" className="bg-tizla-blue" onClick={() => handleStatusUpdate(o.id, "delivery_assigned")}>
                                                    Affecter Livreur
                                                </Button>
                                            )}
                                            <Button size="sm" variant="outline">Détails</Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </TabsContent>

                    <TabsContent value="transfer">
                        <div className="grid md:grid-cols-2 gap-8">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Transferts en préparation</CardTitle>
                                    <CardDescription>Colis prêts à être chargés pour une autre agence (Étape 4)</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-3 mb-4">
                                        {orders.filter(o => o.status === "transit_prep").map(o => (
                                            <div key={o.id} className="p-3 border rounded-lg flex items-center justify-between">
                                                <div>
                                                    <p className="font-bold text-sm">{o.tracking_code}</p>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">Dest: {o.delivery_address}</p>
                                                </div>
                                                <Badge variant="secondary">En attente de manifeste</Badge>
                                            </div>
                                        ))}
                                        {orders.filter(o => o.status === "transit_prep").length === 0 && (
                                            <p className="text-center py-8 text-slate-400 dark:text-slate-500">Aucun colis en préparation</p>
                                        )}
                                    </div>

                                    {orders.filter(o => o.status === "transit_prep").length > 0 && (
                                        <div className="border-t pt-4 space-y-2">
                                            <p className="text-xs font-semibold uppercase text-slate-400">Créer un manifeste pour ces colis</p>
                                            <select
                                                className="w-full h-10 border rounded-md px-2 text-sm bg-white dark:bg-slate-950"
                                                value={selectedDestination}
                                                onChange={e => setSelectedDestination(e.target.value)}
                                            >
                                                <option value="">Agence de destination...</option>
                                                {allAgencies.filter(a => a.id !== agency?.id).map(a => (
                                                    <option key={a.id} value={a.id}>{a.name} ({a.city})</option>
                                                ))}
                                            </select>
                                            <select
                                                className="w-full h-10 border rounded-md px-2 text-sm bg-white dark:bg-slate-950"
                                                value={selectedTransporter}
                                                onChange={e => setSelectedTransporter(e.target.value)}
                                            >
                                                <option value="">Transporteur / navette...</option>
                                                {transporters.map(t => (
                                                    <option key={t.id} value={t.id}>{t.first_name} {t.last_name}</option>
                                                ))}
                                            </select>
                                            <Button className="w-full bg-tizla-blue" onClick={handleCreateManifest}>
                                                Créer le manifeste
                                            </Button>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle>Manifestes</CardTitle>
                                    <CardDescription>Lots scellés en préparation, en transit ou à réceptionner (Étape 5-6)</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-3">
                                        {manifests.map(m => (
                                            <div key={m.id} className="p-3 border rounded-lg flex items-center justify-between">
                                                <div>
                                                    <p className="font-bold text-sm">{m.manifest_number || `Manifeste #${m.id}`}</p>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <Clock className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                                            {m.total_orders ?? 0} colis
                                                            {m.origin_agency_id === agency?.id ? " · sortant" : " · entrant"}
                                                        </p>
                                                    </div>
                                                </div>
                                                {m.status === "pending" && m.origin_agency_id === agency?.id && (
                                                    <Button size="sm" className="bg-amber-600 hover:bg-amber-700" onClick={() => handleDepartManifest(m.id)}>
                                                        Confirmer départ
                                                    </Button>
                                                )}
                                                {m.status === "in_transit" && m.destination_agency_id === agency?.id && (
                                                    <Button size="sm" className="bg-tizla-blue" onClick={() => handleArriveManifest(m.id)}>
                                                        Confirmer arrivée
                                                    </Button>
                                                )}
                                                {m.status === "in_transit" && m.origin_agency_id === agency?.id && (
                                                    <Badge className="bg-blue-600 text-white animate-pulse">En Transit</Badge>
                                                )}
                                            </div>
                                        ))}
                                        {manifests.length === 0 && (
                                            <p className="text-center py-8 text-slate-400 dark:text-slate-500">Aucun manifeste</p>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>
                </Tabs>
            </main>
        </div>
    )
}
