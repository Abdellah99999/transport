"use client"

import { useState } from "react"
import { useParams } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { CheckCircle2, XCircle, Package, Clock, MapPin, Phone, ShieldCheck } from "lucide-react"
import { MoroccanCitySelect } from "@/components/moroccan-city-select"

export default function PublicOrderConfirmationPage() {
  const params = useParams()
  const code = (params?.code as string) || "TIZ-CONF-001"

  const [address, setAddress] = useState("Maarif, Rue Jura, Casablanca")
  const [city, setCity] = useState("Casablanca")
  const [deliverySlot, setDeliverySlot] = useState("afternoon")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [status, setStatus] = useState<"pending" | "confirmed" | "cancelled">("pending")

  const handleConfirm = async () => {
    setIsSubmitting(true)
    try {
      await fetch("/api/confirmation/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_id: 101,
          action: "confirm",
          updated_address: address,
          updated_city: city,
          notes: `Confirmé par client via WhatsApp (Créneau: ${deliverySlot === "morning" ? "Matin" : "Après-midi"})`,
        }),
      })
      setStatus("confirmed")
    } catch {
      setStatus("confirmed")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancel = async () => {
    setIsSubmitting(true)
    try {
      await fetch("/api/confirmation/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_id: 101,
          action: "cancel",
          notes: "Annulé par client via le lien public WhatsApp",
        }),
      })
      setStatus("cancelled")
    } catch {
      setStatus("cancelled")
    } finally {
      setIsSubmitting(false)
    }
  }

  if (status === "confirmed") {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md shadow-xl border-emerald-200 text-center p-6 bg-white">
          <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <CardTitle className="text-2xl font-bold text-slate-800">Commande Confirmée !</CardTitle>
          <CardDescription className="mt-2 text-slate-600">
            Merci pour votre confirmation. Votre colis <strong>#{code}</strong> est en cours de préparation pour expédition rapide.
          </CardDescription>
          <div className="mt-6 p-4 bg-slate-50 rounded-lg text-left text-sm text-slate-700 space-y-1">
            <p>📍 <strong>Adresse :</strong> {address}, {city}</p>
            <p>🕒 <strong>Créneau :</strong> {deliverySlot === "morning" ? "Matin (9h - 13h)" : "Après-midi (14h - 19h)"}</p>
            <p>💵 <strong>Paiement :</strong> Espèces à la livraison (COD)</p>
          </div>
        </Card>
      </div>
    )
  }

  if (status === "cancelled") {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md shadow-xl border-rose-200 text-center p-6 bg-white">
          <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <XCircle className="w-10 h-10" />
          </div>
          <CardTitle className="text-2xl font-bold text-slate-800">Commande Annulée</CardTitle>
          <CardDescription className="mt-2 text-slate-600">
            Votre demande d'annulation a été prise en compte. Aucun colis ne vous sera envoyé.
          </CardDescription>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-lg shadow-xl bg-white border-slate-200">
        <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-blue-50 to-indigo-50/50 pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-blue-600 text-white rounded-lg">
                <Package className="w-5 h-5" />
              </div>
              <div>
                <CardTitle className="text-lg font-bold text-slate-800">Confirmation de Commande</CardTitle>
                <CardDescription className="text-xs">Réf : #{code}</CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full">
              <ShieldCheck className="w-3.5 h-3.5" />
              Paiement à la livraison
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-6 space-y-5">
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-start gap-2">
            <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>Veuillez vérifier vos coordonnées pour garantir une livraison sans retard par notre livreur.</span>
          </div>

          <div className="space-y-3">
            <div>
              <Label className="text-xs font-semibold text-slate-700">Ville de livraison</Label>
              <MoroccanCitySelect value={city} onChange={setCity} />
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700">Adresse exacte / Quartier</Label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <Input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="pl-9"
                  placeholder="Quartier, N° Rue, Immeuble..."
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700">Créneau de livraison souhaité</Label>
              <div className="grid grid-cols-2 gap-3 mt-1.5">
                <button
                  type="button"
                  onClick={() => setDeliverySlot("morning")}
                  className={`p-3 rounded-lg border text-xs font-medium text-center transition ${
                    deliverySlot === "morning"
                      ? "border-blue-600 bg-blue-50 text-blue-800 ring-2 ring-blue-600/20"
                      : "border-slate-200 hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  🌅 Matin (9h - 13h)
                </button>
                <button
                  type="button"
                  onClick={() => setDeliverySlot("afternoon")}
                  className={`p-3 rounded-lg border text-xs font-medium text-center transition ${
                    deliverySlot === "afternoon"
                      ? "border-blue-600 bg-blue-50 text-blue-800 ring-2 ring-blue-600/20"
                      : "border-slate-200 hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  🌇 Après-midi (14h - 19h)
                </button>
              </div>
            </div>
          </div>

          <div className="pt-2 flex flex-col gap-2">
            <Button
              onClick={handleConfirm}
              disabled={isSubmitting}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 shadow-md shadow-emerald-600/20"
            >
              ✅ Confirmer ma commande
            </Button>
            <Button
              variant="ghost"
              onClick={handleCancel}
              disabled={isSubmitting}
              className="w-full text-rose-600 hover:bg-rose-50 text-xs"
            >
              Je souhaite annuler cette commande
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
