"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
    Truck,
    MapPin,
    Navigation,
    Box,
    CheckCircle2,
    Scan,
} from "lucide-react"
import { useWebSocket } from "@service/websocket"
import { DashboardHeader, DashboardToast } from "@/components/dashboard/dashboard-header"

export default function TransporterDashboard() {
    const [currentUser, setCurrentUser] = useState<any>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [manifests, setManifests] = useState<any[]>([])
    const [showNotification, setShowNotification] = useState("")

    const { sendMessage } = useWebSocket("ws://localhost:3001")

    const loadManifests = async (transporterId: number) => {
        const res = await fetch(`/api/manifests?transporter_id=${transporterId}`)
        if (res.ok) {
            const data = await res.json()
            setManifests(data.manifests || [])
        }
    }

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
                await loadManifests(parsed.id)
            } catch (err) {
                console.error(err)
            } finally {
                setIsLoading(false)
            }
        }
        loadData()
    }, [])

    const handleStartTransit = async (manifestId: number) => {
        try {
            const res = await fetch(`/api/manifests/${manifestId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "depart" }),
            })
            if (res.ok) {
                setShowNotification("Transit démarré — colis mis à jour")
                await loadManifests(currentUser.id)
            } else {
                const data = await res.json()
                setShowNotification(data.error || "Échec du démarrage")
            }
        } catch (err) {
            console.error(err)
        }
        setTimeout(() => setShowNotification(""), 3000)
    }

    const handleArrive = async (manifestId: number) => {
        try {
            const res = await fetch(`/api/manifests/${manifestId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "arrive" }),
            })
            if (res.ok) {
                setShowNotification("Arrivée confirmée au hub de destination")
                await loadManifests(currentUser.id)
            } else {
                const data = await res.json()
                setShowNotification(data.error || "Échec de la confirmation d'arrivée")
            }
        } catch (err) {
            console.error(err)
        }
        setTimeout(() => setShowNotification(""), 3000)
    }

    const completedThisMonth = manifests
        .filter(m => m.status === "completed")
        .reduce((sum, m) => sum + (m.total_orders ?? 0), 0)

    if (isLoading) return <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300">Chargement...</div>

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex flex-col">
            <DashboardToast message={showNotification} />

            <DashboardHeader
                icon={<Truck className="w-6 h-6" />}
                title="Transit Inter-Agences"
                userName={currentUser?.first_name ? `${currentUser.first_name} ${currentUser?.last_name ?? ""}`.trim() : undefined}
                userRole="Chauffeur navette"
                onLogout={() => {
                    localStorage.removeItem("user")
                    window.location.href = "/auth/signin"
                }}
            />

            <main className="flex-1 p-6 space-y-6">
                <div className="bg-white dark:bg-slate-950 p-4 rounded-xl flex items-center justify-between border border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-green-500/10 rounded-lg flex items-center justify-center text-green-600">
                            <CheckCircle2 className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-slate-900 dark:text-white">{completedThisMonth}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">Colis transportés (manifestes clôturés)</p>
                        </div>
                    </div>
                </div>

                <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">Missions assignées</h2>

                <div className="space-y-4">
                    {manifests.filter(m => m.status !== "completed").map(m => (
                        <Card key={m.id} className="overflow-hidden">
                            <div className="bg-tizla-blue text-white px-4 py-1 text-[10px] font-bold uppercase tracking-tighter">
                                {m.manifest_number || `Feuille de route #${m.id}`}
                            </div>
                            <CardContent className="p-5">
                                <div className="flex items-start justify-between mb-6">
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center gap-2">
                                            <MapPin className="w-4 h-4 text-tizla-blue" />
                                            <span className="font-bold text-lg text-slate-900 dark:text-white">Agence #{m.origin_agency_id}</span>
                                        </div>
                                        <div className="h-6 w-0.5 bg-slate-200 dark:bg-slate-700 ml-2"></div>
                                        <div className="flex items-center gap-2">
                                            <MapPin className="w-4 h-4 text-red-500" />
                                            <span className="font-bold text-lg text-slate-900 dark:text-white">Agence #{m.destination_agency_id}</span>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-2xl font-black text-tizla-blue">{m.total_orders ?? 0}</p>
                                        <p className="text-[10px] text-slate-400 dark:text-slate-500">COLIS</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <Button variant="secondary" className="gap-2">
                                        <Scan className="w-4 h-4" /> Scanner colis
                                    </Button>
                                    <Button
                                        className="bg-tizla-blue hover:bg-tizla-blue/90 text-white gap-2"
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
                                <div className="bg-blue-50 dark:bg-blue-950/40 p-3 flex items-center justify-between border-t border-slate-200 dark:border-slate-800">
                                    <p className="text-xs text-tizla-blue">Trajet en cours vers agence #{m.destination_agency_id}</p>
                                    <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white text-[10px] h-7" onClick={() => handleArrive(m.id)}>
                                        Valider Arrivée Hub
                                    </Button>
                                </div>
                            )}
                        </Card>
                    ))}
                    {manifests.filter(m => m.status !== "completed").length === 0 && (
                        <div className="p-8 text-center">
                            <Box className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-2" />
                            <p className="text-slate-500 dark:text-slate-400 text-sm">Aucune mission assignée pour le moment</p>
                        </div>
                    )}
                </div>
            </main>
        </div>
    )
}
