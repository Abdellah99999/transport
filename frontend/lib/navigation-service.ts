"use client"

import type { LocationCoordinates } from "./location-service"

export interface NavigationRoute {
  distance: {
    value: number // in meters
    text: string
  }
  duration: {
    value: number // in seconds
    text: string
  }
  steps: NavigationStep[]
  overview_polyline?: string
  bounds?: {
    northeast: LocationCoordinates
    southwest: LocationCoordinates
  }
}

export interface NavigationStep {
  instruction: string
  distance: {
    value: number
    text: string
  }
  duration: {
    value: number
    text: string
  }
  start_location: LocationCoordinates
  end_location: LocationCoordinates
  maneuver?: string
}

export class NavigationService {
  private static instance: NavigationService

  static getInstance(): NavigationService {
    if (!NavigationService.instance) {
      NavigationService.instance = new NavigationService()
    }
    return NavigationService.instance
  }

  async getDirections(
    origin: LocationCoordinates,
    destination: LocationCoordinates,
    waypoints?: LocationCoordinates[],
  ): Promise<NavigationRoute> {
    console.log("[v0] Getting directions from", origin, "to", destination)

    try {
      const response = await fetch("/api/navigation/directions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          origin,
          destination,
          waypoints: waypoints || [],
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to get directions")
      }

      const route = await response.json()
      console.log("[v0] Directions received:", route)
      return route
    } catch (error) {
      console.error("[v0] Error getting directions:", error)
      throw error
    }
  }

  openExternalGPS(
    origin: LocationCoordinates,
    destination: LocationCoordinates,
    provider: "google" | "apple" | "waze" = "google",
  ): void {
    console.log("[v0] Opening external GPS:", provider)

    let url: string

    switch (provider) {
      case "google":
        url = `https://www.google.com/maps/dir/${origin.latitude},${origin.longitude}/${destination.latitude},${destination.longitude}`
        break
      case "apple":
        url = `http://maps.apple.com/?saddr=${origin.latitude},${origin.longitude}&daddr=${destination.latitude},${destination.longitude}&dirflg=d`
        break
      case "waze":
        url = `https://waze.com/ul?ll=${destination.latitude}%2C${destination.longitude}&navigate=yes&from=${origin.latitude}%2C${origin.longitude}`
        break
      default:
        url = `https://www.google.com/maps/dir/${origin.latitude},${origin.longitude}/${destination.latitude},${destination.longitude}`
    }

    window.open(url, "_blank")
  }

  generateInstructions(route: NavigationRoute): string[] {
    return route.steps.map((step, index) => {
      const stepNumber = index + 1
      const maneuver = step.maneuver ? this.getManeuverText(step.maneuver) : ""
      return `${stepNumber}. ${maneuver} ${step.instruction} (${step.distance.text})`
    })
  }

  getEstimatedArrival(route: NavigationRoute): Date {
    const now = new Date()
    const arrivalTime = new Date(now.getTime() + route.duration.value * 1000)
    return arrivalTime
  }

  isWithinDeliveryRadius(center: LocationCoordinates, location: LocationCoordinates, radiusKm = 50): boolean {
    const distance = this.calculateDistance(center, location)
    return distance <= radiusKm
  }

  private calculateDistance(point1: LocationCoordinates, point2: LocationCoordinates): number {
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
    return R * c
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180)
  }

  private getManeuverText(maneuver: string): string {
    const maneuverMap: { [key: string]: string } = {
      "turn-left": "Tournez à gauche",
      "turn-right": "Tournez à droite",
      "turn-slight-left": "Tournez légèrement à gauche",
      "turn-slight-right": "Tournez légèrement à droite",
      "turn-sharp-left": "Tournez fortement à gauche",
      "turn-sharp-right": "Tournez fortement à droite",
      "uturn-left": "Faites demi-tour à gauche",
      "uturn-right": "Faites demi-tour à droite",
      straight: "Continuez tout droit",
      "ramp-left": "Prenez la bretelle à gauche",
      "ramp-right": "Prenez la bretelle à droite",
      merge: "Rejoignez la circulation",
      "fork-left": "Prenez à gauche à l'embranchement",
      "fork-right": "Prenez à droite à l'embranchement",
      "roundabout-left": "Prenez la sortie à gauche au rond-point",
      "roundabout-right": "Prenez la sortie à droite au rond-point",
    }

    return maneuverMap[maneuver] || ""
  }
}

export const navigationService = NavigationService.getInstance()
