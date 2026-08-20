"use client"

import { useState, useEffect, useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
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
} from "lucide-react"
import { useWebSocket } from "@service/websocket"
import { ThemeToggle } from "@/components/theme-toggle"

export default function AgencyDashboard() {
    const [currentUser, setCurrentUser] = useState<any>(null)
    const [agency, setAgency] = useState<any>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [orders, setOrders] = useState<any[]>([])
    const [searchId, setSearchId] = useState("")
    const [showNotification, setShowNotification] = useState("")

    const { sendMessage } = useWebSocket("ws://localhost:3001")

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
                    const myAgency = agencies.find((a: any) => a.id === parsed.agency_id)
                    setAgency(myAgency)
                }

                // Fetch all orders
                const ordersRes = await fetch("/api/orders?status=all")
                if (ordersRes.ok) {
                    const data = await ordersRes.json()
                    setOrders(data.orders || [])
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
            {showNotification && (
                <div className="fixed top-4 right-4 z-50 bg-tizla-blue text-white px-4 py-2 rounded-lg shadow-lg">
                    {showNotification}
                </div>
            )}

            {/* Header */}
            <header className="bg-white dark:bg-slate-950 border-b px-8 py-4 flex items-center justify-between sticky top-0 z-40">
                <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-tizla-blue rounded-lg flex items-center justify-center text-white">
                        <Building2 className="w-6 h-6" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-slate-900 dark:text-white">{agency?.name || "Agence Tizla"}</h1>
                        <Badge variant="outline" className="text-slate-500 dark:text-slate-400">{agency?.city}</Badge>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    <ThemeToggle />
                    <div className="text-right hidden sm:block">
                        <p className="text-sm font-semibold">{currentUser?.first_name} {currentUser?.last_name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Magasinier</p>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => {
                        localStorage.removeItem("user");
                        window.location.href = "/auth/signin";
                    }}>
                        <LogOut className="w-5 h-5 text-slate-400 dark:text-slate-500" />
                    </Button>
                </div>
            </header>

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
                                    <div className="space-y-3">
                                        {orders.filter(o => o.status === "transit_prep").map(o => (
                                            <div key={o.id} className="p-3 border rounded-lg flex items-center justify-between">
                                                <div>
                                                    <p className="font-bold text-sm">{o.tracking_code}</p>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">Dest: {o.delivery_address}</p>
                                                </div>
                                                <Button size="sm" variant="outline">Assigner chauffeur</Button>
                                            </div>
                                        ))}
                                        {orders.filter(o => o.status === "transit_prep").length === 0 && (
                                            <p className="text-center py-8 text-slate-400 dark:text-slate-500">Aucun colis en préparation</p>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle>Transferts en cours</CardTitle>
                                    <CardDescription>Colis en transit entre agences (Étape 5)</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-3">
                                        {orders.filter(o => o.status === "inter_agency_transit").map(o => (
                                            <div key={o.id} className="p-3 border rounded-lg bg-blue-50/50 flex items-center justify-between">
                                                <div>
                                                    <p className="font-bold text-sm text-blue-700 dark:text-blue-400">{o.tracking_code}</p>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <Clock className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                                                        <p className="text-xs text-slate-500 dark:text-slate-400">Parti il y a 2h</p>
                                                    </div>
                                                </div>
                                                <Badge className="bg-blue-600 text-white animate-pulse">En Transit</Badge>
                                            </div>
                                        ))}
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
