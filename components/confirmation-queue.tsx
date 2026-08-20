"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Phone, MessageSquare, Check, X, Clock, Search, RefreshCw, AlertCircle, UserCheck } from "lucide-react"

interface QueueItem {
  order_id: number
  tracking_code: string
  customer_name: string
  customer_phone: string
  delivery_city: string
  delivery_address: string
  package_description: string
  cod_amount: number
  confirmation_status: string
  attempts_count: number
  last_call_at?: string
  next_recall_at?: string
  notes?: string
}

const statusBadgeTone: Record<string, { label: string; className: string }> = {
  pending_confirmation: { label: "À confirmer", className: "bg-blue-100 text-blue-800 border-blue-200" },
  awaiting_confirmation: { label: "WhatsApp envoyé", className: "bg-purple-100 text-purple-800 border-purple-200" },
  to_recall: { label: "À rappeler", className: "bg-amber-100 text-amber-800 border-amber-200" },
  unreachable_1: { label: "Injoignable (1/5)", className: "bg-orange-100 text-orange-800 border-orange-200" },
  unreachable_2: { label: "Injoignable (2/5)", className: "bg-orange-100 text-orange-800 border-orange-200" },
  unreachable_3: { label: "Injoignable (3/5)", className: "bg-orange-100 text-orange-800 border-orange-200" },
  unreachable_4: { label: "Injoignable (4/5)", className: "bg-rose-100 text-rose-800 border-rose-200" },
  unreachable_5: { label: "Injoignable (5/5)", className: "bg-rose-200 text-rose-900 border-rose-300" },
  confirmed: { label: "Confirmé ✅", className: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  cancelled_by_customer: { label: "Annulé ❌", className: "bg-slate-100 text-slate-800 border-slate-200" },
}

export function ConfirmationQueue() {
  const [queue, setQueue] = useState<QueueItem[]>([])
  const [stats, setStats] = useState<any>({})
  const [filterStatus, setFilterStatus] = useState("all")
  const [searchTerm, setSearchTerm] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [actionSuccessMsg, setActionSuccessMsg] = useState("")

  const loadQueue = async () => {
    setIsLoading(true)
    try {
      const res = await fetch(`/api/confirmation/queue?status=${filterStatus}&search=${encodeURIComponent(searchTerm)}`)
      if (res.ok) {
        const data = await res.json()
        setQueue(data.queue || [])
        setStats(data.stats || {})
      }
    } catch (err) {
      console.error("[ConfirmationQueue] Load error:", err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadQueue()
  }, [filterStatus, searchTerm])

  const handleAction = async (orderId: number, action: string, extraData: any = {}) => {
    try {
      const res = await fetch("/api/confirmation/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_id: orderId, action, ...extraData }),
      })

      if (res.ok) {
        const data = await res.json()
        setActionSuccessMsg(data.message)
        setTimeout(() => setActionSuccessMsg(""), 4000)
        loadQueue()
      }
    } catch (err) {
      console.error("[ConfirmationQueue] Action error:", err)
    }
  }

  return (
    <div className="space-y-6">
      {/* En-tête & Stats */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        <div
          onClick={() => setFilterStatus("all")}
          className={`p-3.5 rounded-xl border cursor-pointer transition ${
            filterStatus === "all" ? "bg-blue-600 text-white shadow-md shadow-blue-600/20" : "bg-white border-slate-200 text-slate-800 hover:bg-slate-50"
          }`}
        >
          <p className="text-xs opacity-80">Total File</p>
          <p className="text-2xl font-bold">{stats.total || 0}</p>
        </div>

        <div
          onClick={() => setFilterStatus("pending_confirmation")}
          className={`p-3.5 rounded-xl border cursor-pointer transition ${
            filterStatus === "pending_confirmation" ? "bg-blue-600 text-white shadow-md shadow-blue-600/20" : "bg-white border-slate-200 text-slate-800 hover:bg-slate-50"
          }`}
        >
          <p className="text-xs opacity-80">À contacter</p>
          <p className="text-2xl font-bold text-blue-600">{stats.pending || 0}</p>
        </div>

        <div
          onClick={() => setFilterStatus("awaiting_confirmation")}
          className={`p-3.5 rounded-xl border cursor-pointer transition ${
            filterStatus === "awaiting_confirmation" ? "bg-purple-600 text-white shadow-md shadow-purple-600/20" : "bg-white border-slate-200 text-slate-800 hover:bg-slate-50"
          }`}
        >
          <p className="text-xs opacity-80">WhatsApp envoyé</p>
          <p className="text-2xl font-bold text-purple-600">{stats.awaiting_whatsapp || 0}</p>
        </div>

        <div
          onClick={() => setFilterStatus("to_recall")}
          className={`p-3.5 rounded-xl border cursor-pointer transition ${
            filterStatus === "to_recall" ? "bg-amber-600 text-white shadow-md shadow-amber-600/20" : "bg-white border-slate-200 text-slate-800 hover:bg-slate-50"
          }`}
        >
          <p className="text-xs opacity-80">À rappeler</p>
          <p className="text-2xl font-bold text-amber-600">{stats.to_recall || 0}</p>
        </div>

        <div
          onClick={() => setFilterStatus("unreachable_1")}
          className={`p-3.5 rounded-xl border cursor-pointer transition ${
            filterStatus === "unreachable_1" ? "bg-orange-600 text-white shadow-md shadow-orange-600/20" : "bg-white border-slate-200 text-slate-800 hover:bg-slate-50"
          }`}
        >
          <p className="text-xs opacity-80">Injoignables</p>
          <p className="text-2xl font-bold text-orange-600">{stats.unreachable || 0}</p>
        </div>

        <div
          onClick={() => setFilterStatus("confirmed")}
          className={`p-3.5 rounded-xl border cursor-pointer transition ${
            filterStatus === "confirmed" ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20" : "bg-white border-slate-200 text-slate-800 hover:bg-slate-50"
          }`}
        >
          <p className="text-xs opacity-80">Confirmés ✅</p>
          <p className="text-2xl font-bold text-emerald-600">{stats.confirmed || 0}</p>
        </div>
      </div>

      {actionSuccessMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-sm flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>{actionSuccessMsg}</span>
        </div>
      )}

      {/* Barre de filtre & Recherche */}
      <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Rechercher par nom, tél, code..."
            className="pl-9 bg-white"
          />
        </div>
        <Button variant="outline" size="sm" onClick={loadQueue} className="bg-white">
          <RefreshCw className={`w-3.5 h-3.5 mr-2 ${isLoading ? "animate-spin" : ""}`} />
          Actualiser
        </Button>
      </div>

      {/* Tableau des commandes en attente */}
      <Card className="bg-white border-slate-200 shadow-sm overflow-hidden">
        <Table>
          <TableHeader className="bg-slate-50">
            <TableRow>
              <TableHead className="font-semibold">Code / Client</TableHead>
              <TableHead className="font-semibold">Téléphone / Ville</TableHead>
              <TableHead className="font-semibold">Colis & Montant COD</TableHead>
              <TableHead className="font-semibold">Statut Confirmation</TableHead>
              <TableHead className="font-semibold text-right">Actions Call Center</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {queue.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-slate-500">
                  Aucune commande dans cette file de confirmation.
                </TableCell>
              </TableRow>
            ) : (
              queue.map((item) => {
                const badge = statusBadgeTone[item.confirmation_status] || {
                  label: item.confirmation_status,
                  className: "bg-slate-100 text-slate-800",
                }

                return (
                  <TableRow key={item.order_id} className="hover:bg-slate-50/70">
                    <TableCell>
                      <p className="font-bold text-slate-900">#{item.tracking_code}</p>
                      <p className="text-xs text-slate-600">{item.customer_name}</p>
                    </TableCell>

                    <TableCell>
                      <a
                        href={`tel:${item.customer_phone}`}
                        className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        {item.customer_phone}
                      </a>
                      <p className="text-xs text-slate-500">{item.delivery_city} - {item.delivery_address}</p>
                    </TableCell>

                    <TableCell>
                      <p className="text-xs font-medium text-slate-800">{item.package_description}</p>
                      <p className="text-xs font-bold text-emerald-700">{item.cod_amount} DH (COD)</p>
                    </TableCell>

                    <TableCell>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${badge.className}`}>
                        {badge.label}
                      </span>
                      {item.attempts_count > 0 && (
                        <p className="text-[10px] text-slate-500 mt-1">Tentatives : {item.attempts_count}/5</p>
                      )}
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                        {/* 1. Bouton Appeler */}
                        <Button
                          asChild
                          size="sm"
                          variant="outline"
                          className="h-8 px-2 text-xs bg-slate-50 text-slate-700"
                        >
                          <a href={`tel:${item.customer_phone}`} title="Appeler le client">
                            <Phone className="w-3.5 h-3.5 text-blue-600" />
                          </a>
                        </Button>

                        {/* 2. Bouton WhatsApp */}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleAction(item.order_id, "send_whatsapp")}
                          className="h-8 px-2 text-xs bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200"
                          title="Envoyer message WhatsApp"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                        </Button>

                        {/* 3. Bouton Injoignable */}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleAction(item.order_id, "call_unreachable")}
                          className="h-8 px-2 text-xs bg-orange-50 hover:bg-orange-100 text-orange-800 border-orange-200"
                          title="Marquer injoignable (+1 tentative)"
                        >
                          <Clock className="w-3.5 h-3.5" />
                        </Button>

                        {/* 4. Bouton Valider / Confirmer */}
                        <Button
                          size="sm"
                          onClick={() => handleAction(item.order_id, "confirm")}
                          className="h-8 px-2.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-medium shadow-sm"
                          title="Confirmer la commande"
                        >
                          <Check className="w-3.5 h-3.5 mr-1" />
                          Confirmer
                        </Button>

                        {/* 5. Bouton Annuler */}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleAction(item.order_id, "cancel")}
                          className="h-8 px-2 text-xs text-rose-600 hover:bg-rose-50"
                          title="Annuler"
                        >
                          <X className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  )
}
