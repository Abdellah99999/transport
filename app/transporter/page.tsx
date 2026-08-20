"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
    Truck,
    MapPin,
    Navigation,
    Box,
    CheckCircle2,
    LogOut,
    ChevronRight,
    Scan,
} from "lucide-react"
import { useWebSocket } from "@service/websocket"
import { ThemeToggle } from "@/components/theme-toggle"

export default function TransporterDashboard() {
    const [currentUser, setCurrentUser] = useState<any>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [manifests, setManifests] = useState<any[]>([])
    const [showNotification, setShowNotification] = useState("")

    const { sendMessage } = useWebSocket("ws://localhost:3001")

    useEffect(() => {
        const loadData = async () => {
            try {
                const stored = localStorage.getItem("user")
                const parsed = stored ? JSON.parse(stored) : null

                if (!parsed || parsed.user_type !== "transporter") {
                    window.location.href = "/auth/signin"
                    return
                }
                setCurrentUser(parsed)

                // Fetch manifests for this transporter
                const res = await fetch(`/api/manifests?transporter_id=${parsed.id}`)
                if (res.ok) {
                    const data = await res.json()
                    setManifests(data.manifests || [])
                } else {
                    // If manifest endpoint doesn't exist yet, we'll simulate some for the demo
                    setManifests([
                        {
                            id: 101,
                            origin: "Casablanca",
                            destination: "Tanger",
                            order_count: 15,
                            status: "pending",
                            created_at: new Date().toISOString()
                        }
                    ])
                }
            } catch (err) {
                console.error(err)
            } finally {
                setIsLoading(false)
            }
        }
        loadData()
    }, [])

    const handleStartTransit = async (manifestId: number) => {
        // Step 5: Inter-agency transit
        setShowNotification("Transit démarré ! Statut des colis mis à jour.")
        setManifests(prev => prev.map(m => m.id === manifestId ? { ...m, status: "in_transit" } : m))

        // In a real app, this would call an API that updates all linked orders to 'inter_agency_transit'
        setTimeout(() => setShowNotification(""), 3000)
    }

    if (isLoading) return <div className="p-8 text-center">Chargement...</div>

    return (
        <div className="min-h-screen bg-slate-900 text-white flex flex-col">
            {showNotification && (
                <div className="fixed top-4 right-4 z-50 bg-blue-500 text-white px-4 py-2 rounded-lg shadow-lg">
                    {showNotification}
                </div>
            )}

            {/* Header */}
            <header className="p-6 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center">
                        <Truck className="w-7 h-7" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold">Transit Inter-Agences</h1>
                        <p className="text-sm text-slate-400 dark:text-slate-500">Chauffeur: {currentUser?.first_name}</p>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <ThemeToggle />
                    <Button variant="ghost" className="text-slate-400 dark:text-slate-500" onClick={() => {
                        localStorage.removeItem("user");
                        window.location.href = "/auth/signin";
                    }}>
                        <LogOut className="w-5 h-5" />
                    </Button>
                </div>
            </header>

            <main className="flex-1 p-6 space-y-6">
                <div className="bg-slate-800 p-4 rounded-xl flex items-center justify-between border border-slate-700">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-green-500/10 rounded-lg flex items-center justify-center text-green-500">
                            <CheckCircle2 className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold">128</p>
                            <p className="text-xs text-slate-400 dark:text-slate-500">Colis transportés ce mois</p>
                        </div>
                    </div>
                    <Button variant="outline" className="border-slate-700 text-slate-300">Stats</Button>
                </div>

                <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">Missions assignées</h2>

                <div className="space-y-4">
                    {manifests.map(m => (
                        <Card key={m.id} className="bg-slate-800 border-slate-700 text-white overflow-hidden">
                            <div className="bg-blue-600 px-4 py-1 text-[10px] font-bold uppercase tracking-tighter">
                                Feuille de route #{m.id}
                            </div>
                            <CardContent className="p-5">
                                <div className="flex items-start justify-between mb-6">
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center gap-2">
                                            <MapPin className="w-4 h-4 text-blue-500" />
                                            <span className="font-bold text-lg">{m.origin}</span>
                                        </div>
                                        <div className="h-6 w-0.5 bg-slate-700 ml-2"></div>
                                        <div className="flex items-center gap-2">
                                            <MapPin className="w-4 h-4 text-red-500" />
                                            <span className="font-bold text-lg">{m.destination}</span>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-2xl font-black text-blue-500">{m.order_count}</p>
                                        <p className="text-[10px] text-slate-400 dark:text-slate-500">COLIS SCANNEES</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <Button variant="secondary" className="bg-slate-700 hover:bg-slate-600 text-white border-0 gap-2">
                                        <Scan className="w-4 h-4" /> Scanner colis
                                    </Button>
                                    <Button
                                        className="bg-blue-600 hover:bg-blue-700 text-white gap-2"
                                        onClick={() => handleStartTransit(m.id)}
                                        disabled={m.status === "in_transit"}
                                    >
                                        {m.status === "in_transit" ? (
                                            <>En Transit...</>
                                        ) : (
                                            <><Navigation className="w-4 h-4" /> Démarrer Trajet</>
                                        )}
                                    </Button>
                                </div>
                            </CardContent>
                            {m.status === "in_transit" && (
                                <div className="bg-blue-900/40 p-3 flex items-center justify-between border-t border-slate-700">
                                    <p className="text-xs text-blue-300">Trajet en cours vers {m.destination}</p>
                                    <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white text-[10px] h-7">
                                        Valider Arrivée Hub
                                    </Button>
                                </div>
                            )}
                        </Card>
                    ))}
                </div>

                <div className="p-8 text-center">
                    <Box className="w-12 h-12 text-slate-700 dark:text-slate-300 mx-auto mb-2" />
                    <p className="text-slate-500 dark:text-slate-400 text-sm">Fin des missions pour aujourd'hui</p>
                </div>
            </main>

            {/* Bottom Nav Simulation */}
            <div className="bg-slate-900 border-t border-slate-800 p-4 flex justify-around items-center">
                <Truck className="text-blue-500" />
                <Box className="text-slate-600 dark:text-slate-400" />
                <Navigation className="text-slate-600 dark:text-slate-400" />
                <div className="w-6 h-6 bg-slate-700 rounded-full"></div>
            </div>
        </div>
    )
}
