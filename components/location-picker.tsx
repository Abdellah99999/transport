"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { MapPin, Navigation, Loader2 } from "lucide-react"
import { locationService, type LocationCoordinates } from "@service/location-service"

interface LocationPickerProps {
  onLocationSelect: (address: string, coordinates: LocationCoordinates) => void
  placeholder?: string
  label?: string
}

export default function LocationPicker({
  onLocationSelect,
  placeholder = "Entrez une adresse...",
  label = "Adresse",
}: LocationPickerProps) {
  const [address, setAddress] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [currentLocation, setCurrentLocation] = useState<LocationCoordinates | null>(null)
  const [suggestions, setSuggestions] = useState<string[]>([])

  const mockSuggestions = [
    "Centre Commercial Morocco Mall, Casablanca",
    "Avenue Mohammed V, Casablanca",
    "Marché Central, Rabat",
    "Avenue Hassan II, Rabat",
    "Place Jemaa el-Fnaa, Marrakech",
    "Médina de Fès, Fès",
    "Port de Tanger, Tanger",
    "Aéroport Mohammed V, Casablanca",
    "Gare de Rabat Ville, Rabat",
    "Université Al Akhawayn, Ifrane",
  ]

  useEffect(() => {
    if (address.length > 2) {
      const filtered = mockSuggestions.filter((suggestion) => suggestion.toLowerCase().includes(address.toLowerCase()))
      setSuggestions(filtered.slice(0, 5))
    } else {
      setSuggestions([])
    }
  }, [address])

  const handleGetCurrentLocation = async () => {
    setIsLoading(true)
    try {
      console.log("[v0] Getting current location...")
      const position = await locationService.getCurrentPosition()
      setCurrentLocation(position)

      // Reverse geocode to get address
      const response = await fetch("/api/location/reverse-geocode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          latitude: position.latitude,
          longitude: position.longitude,
        }),
      })

      const result = await response.json()
      const formattedAddress = result.formatted_address || "Position actuelle"
      setAddress(formattedAddress)
      onLocationSelect(formattedAddress, position)

      console.log("[v0] Current location set:", formattedAddress, position)
    } catch (error) {
      console.error("[v0] Error getting current location:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddressSelect = async (selectedAddress: string) => {
    setAddress(selectedAddress)
    setSuggestions([])
    setIsLoading(true)

    try {
      console.log("[v0] Geocoding selected address:", selectedAddress)
      const coordinates = await locationService.geocodeAddress(selectedAddress)
      onLocationSelect(selectedAddress, coordinates)
      console.log("[v0] Address geocoded:", selectedAddress, coordinates)
    } catch (error) {
      console.error("[v0] Error geocoding address:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleManualGeocode = async () => {
    if (!address.trim()) return

    setIsLoading(true)
    try {
      console.log("[v0] Manual geocoding:", address)
      const response = await fetch("/api/location/geocode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address }),
      })

      const result = await response.json()
      const coordinates: LocationCoordinates = {
        latitude: result.coordinates.lat,
        longitude: result.coordinates.lng,
        timestamp: Date.now(),
      }

      onLocationSelect(address, coordinates)
      console.log("[v0] Manual geocoding complete:", address, coordinates)
    } catch (error) {
      console.error("[v0] Error with manual geocoding:", error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="w-5 h-5 text-tizla-blue" />
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <Input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={placeholder}
              disabled={isLoading}
            />
            {suggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 z-10 bg-white border border-gray-200 rounded-md shadow-lg mt-1">
                {suggestions.map((suggestion, index) => (
                  <button
                    key={index}
                    className="w-full text-left px-3 py-2 hover:bg-gray-50 border-b border-gray-100 last:border-b-0"
                    onClick={() => handleAddressSelect(suggestion)}
                  >
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-gray-400" />
                      <span className="text-sm">{suggestion}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
          <Button variant="outline" onClick={handleManualGeocode} disabled={isLoading || !address.trim()}>
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
          </Button>
        </div>

        <Button
          variant="outline"
          onClick={handleGetCurrentLocation}
          disabled={isLoading}
          className="w-full bg-transparent"
        >
          {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Navigation className="w-4 h-4 mr-2" />}
          Utiliser ma position actuelle
        </Button>

        {currentLocation && (
          <div className="text-xs text-muted-foreground">
            Position: {currentLocation.latitude.toFixed(6)}, {currentLocation.longitude.toFixed(6)}
            {currentLocation.accuracy && ` (±${Math.round(currentLocation.accuracy)}m)`}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
