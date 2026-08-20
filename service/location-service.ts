"use client"

export interface LocationCoordinates {
  latitude: number
  longitude: number
  accuracy?: number
  timestamp?: number
}

export interface LocationAddress {
  street?: string
  city?: string
  country?: string
  postal_code?: string
  formatted_address?: string
}

export class LocationService {
  private static instance: LocationService
  private watchId: number | null = null

  static getInstance(): LocationService {
    if (!LocationService.instance) {
      LocationService.instance = new LocationService()
    }
    return LocationService.instance
  }

  async getCurrentPosition(): Promise<LocationCoordinates> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("La géolocalisation n'est pas supportée"))
        return
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          console.log("[v0] Current position obtained:", position.coords)
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: Date.now(),
          })
        },
        (error) => {
          console.error("[v0] Geolocation error:", error)
          reject(new Error(`Erreur de géolocalisation: ${error.message}`))
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000,
        },
      )
    })
  }

  watchPosition(onSuccess: (position: LocationCoordinates) => void, onError?: (error: string) => void): number | null {
    if (!navigator.geolocation) {
      onError?.("La géolocalisation n'est pas supportée")
      return null
    }

    this.watchId = navigator.geolocation.watchPosition(
      (position) => {
        console.log("[v0] Position update:", position.coords)
        onSuccess({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: Date.now(),
        })
      },
      (error) => {
        console.error("[v0] Watch position error:", error)
        onError?.(error.message)
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 30000,
      },
    )

    return this.watchId
  }

  stopWatching(): void {
    if (this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId)
      this.watchId = null
      console.log("[v0] Stopped watching position")
    }
  }

  calculateDistance(point1: LocationCoordinates, point2: LocationCoordinates): number {
    const R = 6371 // Earth's radius in kilometers
    const dLat = this.toRadians(point2.latitude - point1.latitude)
    const dLon = this.toRadians(point2.longitude - point1.longitude)

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(point1.latitude)) *
        Math.cos(this.toRadians(point2.latitude)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2)

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    const distance = R * c

    console.log("[v0] Calculated distance:", distance, "km")
    return distance
  }

  estimateDeliveryTime(distanceKm: number): string {
    // Average speed in urban areas: 25 km/h
    const averageSpeed = 25
    const timeHours = distanceKm / averageSpeed
    const timeMinutes = Math.ceil(timeHours * 60)

    if (timeMinutes < 60) {
      return `${timeMinutes} min`
    } else {
      const hours = Math.floor(timeMinutes / 60)
      const minutes = timeMinutes % 60
      return `${hours}h ${minutes}min`
    }
  }

  async geocodeAddress(address: string): Promise<LocationCoordinates> {
    console.log("[v0] Geocoding address:", address)

    // Mock coordinates for common Moroccan cities
    const mockCoordinates: { [key: string]: LocationCoordinates } = {
      casablanca: { latitude: 33.5731, longitude: -7.5898 },
      rabat: { latitude: 34.0209, longitude: -6.8416 },
      marrakech: { latitude: 31.6295, longitude: -7.9811 },
      fes: { latitude: 34.0181, longitude: -5.0078 },
      tangier: { latitude: 35.7595, longitude: -5.834 },
    }

    // Simple matching based on city names in address
    const lowerAddress = address.toLowerCase()
    for (const [city, coords] of Object.entries(mockCoordinates)) {
      if (lowerAddress.includes(city)) {
        console.log("[v0] Found coordinates for", city, coords)
        return {
          ...coords,
          timestamp: Date.now(),
        }
      }
    }

    // Default to Casablanca with some randomization
    const defaultCoords = mockCoordinates.casablanca
    return {
      latitude: defaultCoords.latitude + (Math.random() - 0.5) * 0.1,
      longitude: defaultCoords.longitude + (Math.random() - 0.5) * 0.1,
      timestamp: Date.now(),
    }
  }

  async reverseGeocode(coordinates: LocationCoordinates): Promise<LocationAddress> {
    console.log("[v0] Reverse geocoding coordinates:", coordinates)

    // Mock address based on coordinates
    const mockAddress: LocationAddress = {
      street: `${Math.floor(Math.random() * 999) + 1} Rue Mohammed V`,
      city: "Casablanca",
      country: "Maroc",
      postal_code: "20000",
      formatted_address: `${Math.floor(Math.random() * 999) + 1} Rue Mohammed V, Casablanca, Maroc`,
    }

    return mockAddress
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180)
  }
}

export const locationService = LocationService.getInstance()
