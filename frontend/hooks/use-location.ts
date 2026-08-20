"use client"

import { useState, useEffect } from "react"

interface LocationData {
  latitude: number
  longitude: number
  accuracy: number
}

interface LocationError {
  code: number
  message: string
}

export function useLocation() {
  const [location, setLocation] = useState<LocationData | null>(null)
  const [error, setError] = useState<LocationError | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!navigator.geolocation) {
      setError({
        code: 0,
        message: "La géolocalisation n'est pas supportée par ce navigateur",
      })
      setLoading(false)
      return
    }

    const handleSuccess = (position: GeolocationPosition) => {
      setLocation({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
      })
      setError(null)
      setLoading(false)
    }

    const handleError = (error: GeolocationPositionError) => {
      setError({
        code: error.code,
        message: error.message,
      })
      setLoading(false)
    }

    // Get current position
    navigator.geolocation.getCurrentPosition(handleSuccess, handleError, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 60000,
    })

    // Watch position changes
    const watchId = navigator.geolocation.watchPosition(handleSuccess, handleError, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 30000,
    })

    return () => {
      navigator.geolocation.clearWatch(watchId)
    }
  }, [])

  return { location, error, loading }
}
