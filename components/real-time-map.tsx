"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { MapPin, Navigation, Truck, Phone, RefreshCw, Route } from "lucide-react"
import GPSNavigation from "./gps-navigation"
import { locationService, type LocationCoordinates } from "@service/location-service"

interface MapLocation {
  lat: number
  lng: number
  label: string
  type: "pickup" | "delivery" | "driver"
}

interface RealTimeMapProps {
  orderId: number
  pickupAddress: string
  deliveryAddress: string
  driverName?: string
  status: string
  onCallDriver?: () => void
  onGetDirections?: () => void
}

export default function RealTimeMap({
  orderId,
  pickupAddress,
  deliveryAddress,
  driverName,
  status,
  onCallDriver,
  onGetDirections,
}: RealTimeMapProps) {
  const [locations, setLocations] = useState<MapLocation[]>([])
  const [driverLocation, setDriverLocation] = useState<MapLocation | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [estimatedTime, setEstimatedTime] = useState("15 min")
  const [showGPS, setShowGPS] = useState(false)
  const [pickupCoords, setPickupCoords] = useState<LocationCoordinates | null>(null)
  const [deliveryCoords, setDeliveryCoords] = useState<LocationCoordinates | null>(null)
  const mapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const initializeMap = async () => {
      try {
        console.log("[v0] Initializing map with addresses...")

        // Geocode addresses to get coordinates
        const pickupLocation = await locationService.geocodeAddress(pickupAddress)
        const deliveryLocation = await locationService.geocodeAddress(deliveryAddress)

        setPickupCoords(pickupLocation)
        setDeliveryCoords(deliveryLocation)

        const mockLocations: MapLocation[] = [
          {
            lat: pickupLocation.latitude,
            lng: pickupLocation.longitude,
            label: pickupAddress,
            type: "pickup",
          },
          {
            lat: deliveryLocation.latitude,
            lng: deliveryLocation.longitude,
            label: deliveryAddress,
            type: "delivery",
          },
        ]

        // Mock driver location between pickup and delivery
        const mockDriverLocation: MapLocation = {
          lat: (pickupLocation.latitude + deliveryLocation.latitude) / 2,
          lng: (pickupLocation.longitude + deliveryLocation.longitude) / 2,
          label: driverName || "Livreur",
          type: "driver",
        }

        setLocations(mockLocations)
        setDriverLocation(mockDriverLocation)
        setIsLoading(false)

        // Calculate estimated time based on distance
        const distance = locationService.calculateDistance(pickupLocation, deliveryLocation)
        const estimatedDeliveryTime = locationService.estimateDeliveryTime(distance)
        setEstimatedTime(estimatedDeliveryTime)

        console.log("[v0] Map initialized with distance:", distance, "km, estimated time:", estimatedDeliveryTime)
      } catch (error) {
        console.error("[v0] Error initializing map:", error)
        setIsLoading(false)
      }
    }

    initializeMap()

    // Simulate real-time driver movement
    const interval = setInterval(() => {
      setDriverLocation((prev) => {
        if (!prev) return null
        return {
          ...prev,
          lat: prev.lat + (Math.random() - 0.5) * 0.001,
          lng: prev.lng + (Math.random() - 0.5) * 0.001,
        }
      })
    }, 5000)

    return () => clearInterval(interval)
  }, [pickupAddress, deliveryAddress, driverName])

  const handleRefreshLocation = () => {
    setIsLoading(true)
    // Simulate API call
    setTimeout(() => {
      setEstimatedTime(`${Math.floor(Math.random() * 20) + 5} min`)
      setIsLoading(false)
    }, 1000)
  }

  const handleOpenGPS = () => {
    console.log("[v0] Opening GPS navigation")
    setShowGPS(true)
  }

  return (
    <div className="space-y-4">
      <Card className="w-full">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-tizla-blue" />
              Suivi en Temps Réel - Commande #{orderId}
            </CardTitle>
            <Badge className={status === "in_transit" ? "bg-orange-100 text-orange-800" : "bg-tizla-blue text-white"}>
              {status === "in_transit" ? "En Transit" : "Livré"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Map Container */}
          <div
            ref={mapRef}
            className="w-full h-64 bg-gray-100 rounded-lg relative overflow-hidden border-2 border-gray-200"
          >
            {isLoading ? (
              <div className="absolute inset-0 flex items-center justify-center">
                <RefreshCw className="w-8 h-8 text-tizla-blue animate-spin" />
              </div>
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-green-50">
                {/* Mock Map Background */}
                <div className="absolute inset-0 opacity-20">
                  <svg width="100%" height="100%" viewBox="0 0 400 300">
                    {/* Streets */}
                    <path d="M0,150 L400,150" stroke="#ccc" strokeWidth="2" />
                    <path d="M200,0 L200,300" stroke="#ccc" strokeWidth="2" />
                    <path d="M0,75 L400,75" stroke="#ddd" strokeWidth="1" />
                    <path d="M0,225 L400,225" stroke="#ddd" strokeWidth="1" />
                    <path d="M100,0 L100,300" stroke="#ddd" strokeWidth="1" />
                    <path d="M300,0 L300,300" stroke="#ddd" strokeWidth="1" />
                  </svg>
                </div>

                {/* Pickup Location */}
                <div className="absolute top-16 left-20 transform -translate-x-1/2 -translate-y-1/2">
                  <div className="w-6 h-6 bg-blue-500 rounded-full border-2 border-white shadow-lg flex items-center justify-center">
                    <MapPin className="w-3 h-3 text-white" />
                  </div>
                  <div className="absolute top-8 left-1/2 transform -translate-x-1/2 bg-white px-2 py-1 rounded shadow text-xs whitespace-nowrap">
                    Récupération
                  </div>
                </div>

                {/* Delivery Location */}
                <div className="absolute top-32 right-16 transform translate-x-1/2 -translate-y-1/2">
                  <div className="w-6 h-6 bg-tizla-blue rounded-full border-2 border-white shadow-lg flex items-center justify-center">
                    <MapPin className="w-3 h-3 text-white" />
                  </div>
                  <div className="absolute top-8 left-1/2 transform -translate-x-1/2 bg-white px-2 py-1 rounded shadow text-xs whitespace-nowrap">
                    Livraison
                  </div>
                </div>

                {/* Driver Location */}
                {driverLocation && (
                  <div className="absolute top-24 left-1/2 transform -translate-x-1/2 -translate-y-1/2 animate-pulse">
                    <div className="w-8 h-8 bg-orange-500 rounded-full border-2 border-white shadow-lg flex items-center justify-center">
                      <Truck className="w-4 h-4 text-white" />
                    </div>
                    <div className="absolute top-10 left-1/2 transform -translate-x-1/2 bg-white px-2 py-1 rounded shadow text-xs whitespace-nowrap">
                      {driverName || "Livreur"}
                    </div>
                  </div>
                )}

                {/* Route Line */}
                <svg className="absolute inset-0 w-full h-full">
                  <path
                    d="M80,64 Q200,100 320,128"
                    stroke="#4ADE80"
                    strokeWidth="3"
                    fill="none"
                    strokeDasharray="5,5"
                    className="animate-pulse"
                  />
                </svg>
              </div>
            )}
          </div>

          {/* Location Details */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div className="flex items-start gap-2">
                <div className="w-4 h-4 bg-blue-500 rounded-full mt-1"></div>
                <div>
                  <p className="text-sm font-medium">Point de Récupération</p>
                  <p className="text-sm text-muted-foreground">{pickupAddress}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <div className="w-4 h-4 bg-tizla-blue rounded-full mt-1"></div>
                <div>
                  <p className="text-sm font-medium">Point de Livraison</p>
                  <p className="text-sm text-muted-foreground">{deliveryAddress}</p>
                </div>
              </div>
            </div>
            <div className="space-y-3">
              {driverName && (
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-orange-500" />
                  <span className="text-sm">Livreur: {driverName}</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Navigation className="w-4 h-4 text-tizla-blue" />
                <span className="text-sm">Temps estimé: {estimatedTime}</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2 flex-wrap">
            <Button
              size="sm"
              className="bg-tizla-blue hover:bg-tizla-blue/90"
              onClick={handleRefreshLocation}
              disabled={isLoading}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
              Actualiser Position
            </Button>
            <Button size="sm" variant="outline" onClick={handleOpenGPS}>
              <Route className="w-4 h-4 mr-2" />
              Navigation GPS
            </Button>
            {onCallDriver && driverName && (
              <Button size="sm" variant="outline" onClick={onCallDriver}>
                <Phone className="w-4 h-4 mr-2" />
                Appeler Livreur
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* GPS Navigation Component */}
      {showGPS && pickupCoords && deliveryCoords && (
        <GPSNavigation
          origin={pickupCoords}
          destination={deliveryCoords}
          originAddress={pickupAddress}
          destinationAddress={deliveryAddress}
          onNavigationStart={() => console.log("[v0] Navigation started")}
        />
      )}
    </div>
  )
}
