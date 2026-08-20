"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Navigation, MapPin, Clock, Route, ExternalLink, Smartphone } from "lucide-react"
import { navigationService, type NavigationRoute } from "@service/navigation-service"
import type { LocationCoordinates } from "@service/location-service"

interface GPSNavigationProps {
  origin: LocationCoordinates
  destination: LocationCoordinates
  originAddress: string
  destinationAddress: string
  onNavigationStart?: () => void
}

export default function GPSNavigation({
  origin,
  destination,
  originAddress,
  destinationAddress,
  onNavigationStart,
}: GPSNavigationProps) {
  const [route, setRoute] = useState<NavigationRoute | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showInstructions, setShowInstructions] = useState(false)

  useEffect(() => {
    loadRoute()
  }, [origin, destination])

  const loadRoute = async () => {
    setIsLoading(true)
    setError(null)

    try {
      console.log("[v0] Loading GPS route...")
      const routeData = await navigationService.getDirections(origin, destination)
      setRoute(routeData)
      console.log("[v0] GPS route loaded successfully")
    } catch (err) {
      console.error("[v0] Error loading GPS route:", err)
      setError("Impossible de calculer l'itinéraire")
    } finally {
      setIsLoading(false)
    }
  }

  const handleOpenGoogleMaps = () => {
    console.log("[v0] Opening Google Maps")
    navigationService.openExternalGPS(origin, destination, "google")
    onNavigationStart?.()
  }

  const handleOpenAppleMaps = () => {
    console.log("[v0] Opening Apple Maps")
    navigationService.openExternalGPS(origin, destination, "apple")
    onNavigationStart?.()
  }

  const handleOpenWaze = () => {
    console.log("[v0] Opening Waze")
    navigationService.openExternalGPS(origin, destination, "waze")
    onNavigationStart?.()
  }

  const getEstimatedArrival = () => {
    if (!route) return null
    return navigationService.getEstimatedArrival(route)
  }

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <Navigation className="w-8 h-8 text-tizla-blue mx-auto mb-4 animate-spin" />
          <p className="text-muted-foreground">Calcul de l'itinéraire...</p>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card className="border-red-200">
        <CardContent className="p-6 text-center">
          <MapPin className="w-8 h-8 text-red-500 mx-auto mb-4" />
          <p className="text-red-600 mb-4">{error}</p>
          <Button onClick={loadRoute} variant="outline" size="sm">
            Réessayer
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Navigation className="w-5 h-5 text-tizla-blue" />
            Navigation GPS
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Route Summary */}
          {route && (
            <div className="grid md:grid-cols-3 gap-4">
              <div className="flex items-center gap-2">
                <Route className="w-4 h-4 text-tizla-blue" />
                <div>
                  <p className="text-sm font-medium">Distance</p>
                  <p className="text-sm text-muted-foreground">{route.distance.text}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-tizla-blue" />
                <div>
                  <p className="text-sm font-medium">Durée</p>
                  <p className="text-sm text-muted-foreground">{route.duration.text}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-tizla-blue" />
                <div>
                  <p className="text-sm font-medium">Arrivée</p>
                  <p className="text-sm text-muted-foreground">
                    {getEstimatedArrival()?.toLocaleTimeString("fr-FR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Addresses */}
          <div className="space-y-2">
            <div className="flex items-start gap-2">
              <div className="w-3 h-3 bg-blue-500 rounded-full mt-2"></div>
              <div>
                <p className="text-sm font-medium">Départ</p>
                <p className="text-sm text-muted-foreground">{originAddress}</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-3 h-3 bg-tizla-blue rounded-full mt-2"></div>
              <div>
                <p className="text-sm font-medium">Destination</p>
                <p className="text-sm text-muted-foreground">{destinationAddress}</p>
              </div>
            </div>
          </div>

          {/* GPS App Buttons */}
          <div className="grid grid-cols-3 gap-2">
            <Button
              onClick={handleOpenGoogleMaps}
              variant="outline"
              size="sm"
              className="flex items-center gap-2 bg-transparent"
            >
              <ExternalLink className="w-4 h-4" />
              Google Maps
            </Button>
            <Button
              onClick={handleOpenAppleMaps}
              variant="outline"
              size="sm"
              className="flex items-center gap-2 bg-transparent"
            >
              <Smartphone className="w-4 h-4" />
              Apple Maps
            </Button>
            <Button
              onClick={handleOpenWaze}
              variant="outline"
              size="sm"
              className="flex items-center gap-2 bg-transparent"
            >
              <Navigation className="w-4 h-4" />
              Waze
            </Button>
          </div>

          {/* Instructions Toggle */}
          {route && (
            <Button onClick={() => setShowInstructions(!showInstructions)} variant="ghost" size="sm" className="w-full">
              {showInstructions ? "Masquer" : "Afficher"} les instructions détaillées
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Detailed Instructions */}
      {showInstructions && route && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Instructions de Navigation</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {route.steps.map((step, index) => (
                <div key={index} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                  <Badge variant="outline" className="min-w-[24px] h-6 flex items-center justify-center text-xs">
                    {index + 1}
                  </Badge>
                  <div className="flex-1">
                    <p className="text-sm font-medium">{step.instruction}</p>
                    <div className="flex items-center gap-4 mt-1">
                      <span className="text-xs text-muted-foreground">{step.distance.text}</span>
                      <span className="text-xs text-muted-foreground">{step.duration.text}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
