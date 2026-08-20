"use client"

import { useState } from "react"
import { PackageSelection } from "@/components/package-selection"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { MapPin, Weight, Package as PackageIcon } from "lucide-react"

export default function PackageSelectionDemo() {
  const [selectedPackage, setSelectedPackage] = useState<any>(null)

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-12">
      <div className="container mx-auto px-6 space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">
            Sélection de Colis
          </h1>
          <p className="text-lg text-slate-600 dark:text-slate-400">
            Démonstration du composant de sélection des colis déjà créés
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Selection Component */}
          <div className="lg:col-span-2">
            <PackageSelection
              onSelect={(shipment) => setSelectedPackage(shipment)}
              statusFilter="all"
            />
          </div>

          {/* Selected Package Details */}
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Informations Sélectionnées</h2>
            
            {selectedPackage ? (
              <Card className="sticky top-20">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <PackageIcon className="w-5 h-5" />
                    Colis #{selectedPackage.id}
                  </CardTitle>
                  <CardDescription>Détails complets du colis</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Status Badge */}
                  <div>
                    <label className="text-sm font-medium text-slate-600 dark:text-slate-400">Statut</label>
                    <div className="mt-1">
                      <Badge className={
                        selectedPackage.status === "delivered" ? "bg-emerald-100 text-emerald-800" :
                        selectedPackage.status === "in_transit" ? "bg-orange-100 text-orange-800" :
                        selectedPackage.status === "picked_up" ? "bg-purple-100 text-purple-800" :
                        selectedPackage.status === "assigned" ? "bg-blue-100 text-blue-800" :
                        selectedPackage.status === "pending" ? "bg-amber-100 text-amber-800" :
                        "bg-rose-100 text-rose-800"
                      }>
                        {selectedPackage.status === "delivered" ? "Livré" :
                         selectedPackage.status === "in_transit" ? "En transit" :
                         selectedPackage.status === "picked_up" ? "Récupéré" :
                         selectedPackage.status === "assigned" ? "Assigné" :
                         selectedPackage.status === "pending" ? "En attente" :
                         "Annulé"}
                      </Badge>
                    </div>
                  </div>

                  {/* Client */}
                  <div>
                    <label className="text-sm font-medium text-slate-600 dark:text-slate-400">Client</label>
                    <p className="text-slate-900 dark:text-white font-semibold">{selectedPackage.client_name || "N/A"}</p>
                  </div>

                  {/* Description */}
                  <div>
                    <label className="text-sm font-medium text-slate-600 dark:text-slate-400">Description</label>
                    <p className="text-slate-700 dark:text-slate-300 text-sm">{selectedPackage.package_description}</p>
                  </div>

                  {/* Weight */}
                  <div>
                    <label className="text-sm font-medium text-slate-600 dark:text-slate-400 flex items-center gap-1">
                      <Weight className="w-4 h-4" />
                      Poids
                    </label>
                    <p className="text-slate-900 dark:text-white font-semibold">{selectedPackage.package_weight} kg</p>
                  </div>

                  {/* Delivery Fee */}
                  <div>
                    <label className="text-sm font-medium text-slate-600 dark:text-slate-400">Frais de livraison</label>
                    <p className="text-slate-900 dark:text-white font-semibold text-lg">{selectedPackage.delivery_fee} DH</p>
                  </div>

                  {/* Pickup Address */}
                  <div className="border-t pt-4">
                    <label className="text-sm font-medium text-slate-600 dark:text-slate-400 flex items-center gap-1">
                      <MapPin className="w-4 h-4" />
                      Lieu de retrait
                    </label>
                    <p className="text-slate-700 dark:text-slate-300 text-sm mt-1">{selectedPackage.pickup_address}</p>
                  </div>

                  {/* Delivery Address */}
                  <div>
                    <label className="text-sm font-medium text-slate-600 dark:text-slate-400 flex items-center gap-1">
                      <MapPin className="w-4 h-4" />
                      Lieu de livraison
                    </label>
                    <p className="text-slate-700 dark:text-slate-300 text-sm mt-1">{selectedPackage.delivery_address}</p>
                  </div>

                  {/* Created Date */}
                  <div className="border-t pt-4 text-xs text-slate-500 dark:text-slate-400">
                    Créé: {new Date(selectedPackage.created_at).toLocaleString('fr-FR')}
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center py-12">
                    <PackageIcon className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                    <p className="text-slate-500 dark:text-slate-400">Sélectionnez un colis pour voir ses détails</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Usage Instructions */}
        <Card className="bg-blue-50 dark:bg-slate-800 border-blue-200">
          <CardHeader>
            <CardTitle className="text-blue-900">Comment utiliser ce composant ?</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-blue-800">
            <p>
              <strong>1. Recherche et Filtrage:</strong> Utilisez la barre de recherche pour trouver un colis par nom de client, adresse ou description. Utilisez le filtre de statut pour voir uniquement les colis avec un statut spécifique.
            </p>
            <p>
              <strong>2. Sélection:</strong> Cliquez sur le bouton "Sélectionner" dans la ligne du colis que vous souhaitez gérer.
            </p>
            <p>
              <strong>3. Détails:</strong> Une fois sélectionné, vous pouvez voir tous les détails du colis (adresse, poids, frais, etc.).
            </p>
            <p>
              <strong>4. Actions:</strong> Dans l'espace admin, vous pouvez alors effectuer des actions comme modifier le colis, imprimer l'étiquette, ou signaler un problème.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
