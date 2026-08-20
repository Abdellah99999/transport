"use client"

import { useEffect, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Search, Package, MapPin, Weight } from "lucide-react"

interface ShipmentData {
  id: number
  client_name?: string
  client_id?: number
  pickup_address: string
  delivery_address: string
  package_description: string
  package_weight: number
  delivery_fee: number
  status: string
  created_at: string
}

interface PackageSelectionProps {
  onSelect?: (shipment: ShipmentData) => void
  statusFilter?: string
  hideHeader?: boolean
}

const statusLabels: Record<string, string> = {
  pending: "En attente",
  assigned: "Assigné",
  picked_up: "Récupéré",
  in_transit: "En transit",
  delivered: "Livré",
  cancelled: "Annulé",
}

const statusColors: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  assigned: "bg-blue-100 text-blue-800",
  picked_up: "bg-purple-100 text-purple-800",
  in_transit: "bg-orange-100 text-orange-800",
  delivered: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-rose-100 text-rose-800",
}

export function PackageSelection({
  onSelect,
  statusFilter = "all",
  hideHeader = false,
}: PackageSelectionProps) {
  const [shipments, setShipments] = useState<ShipmentData[]>([])
  const [filteredShipments, setFilteredShipments] = useState<ShipmentData[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedStatus, setSelectedStatus] = useState(statusFilter)

  useEffect(() => {
    const loadShipments = async () => {
      try {
        setLoading(true)
        const url = new URL("/api/shipments", window.location.origin)
        if (statusFilter !== "all") {
          url.searchParams.append("status", statusFilter)
        } else {
          url.searchParams.append("status", "all")
        }

        const response = await fetch(url.toString())
        if (response.ok) {
          const data = await response.json()
          setShipments(data.shipments || [])
        }
      } catch (error) {
        console.error("[PackageSelection] Failed to load shipments:", error)
      } finally {
        setLoading(false)
      }
    }

    loadShipments()
  }, [statusFilter])

  useEffect(() => {
    let filtered = shipments

    // Filter by status
    if (selectedStatus !== "all") {
      filtered = filtered.filter((s) => s.status === selectedStatus)
    }

    // Filter by search term
    if (searchTerm.trim()) {
      const query = searchTerm.toLowerCase()
      filtered = filtered.filter(
        (s) =>
          String(s.id).includes(query) ||
          (s.client_name || "").toLowerCase().includes(query) ||
          (s.pickup_address || "").toLowerCase().includes(query) ||
          (s.delivery_address || "").toLowerCase().includes(query) ||
          (s.package_description || "").toLowerCase().includes(query)
      )
    }

    setFilteredShipments(filtered)
  }, [shipments, searchTerm, selectedStatus])

  return (
    <div className="w-full space-y-4">
      {!hideHeader && (
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Sélection de Colis</h2>
          <p className="text-sm text-muted-foreground">
            Sélectionnez un colis déjà créé pour effectuer une action
          </p>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Colis Disponibles
          </CardTitle>
          <CardDescription>
            {filteredShipments.length} colis trouvé(s) sur {shipments.length}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Filters */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="search">Rechercher</Label>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="Nom client, adresse, description..."
                  className="pl-10"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">Statut</Label>
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger id="status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les statuts</SelectItem>
                  <SelectItem value="pending">En attente</SelectItem>
                  <SelectItem value="assigned">Assigné</SelectItem>
                  <SelectItem value="picked_up">Récupéré</SelectItem>
                  <SelectItem value="in_transit">En transit</SelectItem>
                  <SelectItem value="delivered">Livré</SelectItem>
                  <SelectItem value="cancelled">Annulé</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Table */}
          {loading ? (
            <div className="py-8 text-center text-muted-foreground">
              Chargement des colis...
            </div>
          ) : filteredShipments.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              {shipments.length === 0
                ? "Aucun colis créé pour le moment"
                : "Aucun colis ne correspond à votre recherche"}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">ID</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Localisation</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Poids</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredShipments.map((shipment) => (
                    <TableRow key={shipment.id}>
                      <TableCell className="font-semibold">#{shipment.id}</TableCell>
                      <TableCell>{shipment.client_name || "N/A"}</TableCell>
                      <TableCell>
                        <div className="space-y-1 text-sm">
                          <div className="flex items-start gap-2">
                            <MapPin className="h-3 w-3 mt-1 flex-shrink-0 text-muted-foreground" />
                            <span className="truncate">{shipment.pickup_address}</span>
                          </div>
                          <div className="flex items-start gap-2 text-xs text-muted-foreground">
                            <MapPin className="h-3 w-3 mt-1 flex-shrink-0" />
                            <span className="truncate">{shipment.delivery_address}</span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="truncate text-sm">{shipment.package_description}</span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Weight className="h-4 w-4 text-muted-foreground" />
                          <span>{shipment.package_weight} kg</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={statusColors[shipment.status] || ""}>
                          {statusLabels[shipment.status] || shipment.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {onSelect && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => onSelect(shipment)}
                          >
                            Sélectionner
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
