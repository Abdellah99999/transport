"use client"

import { useEffect, useRef, useState, useCallback } from "react"

export interface WebSocketMessage {
  type: string
  data: any
  timestamp: number
  user_id?: number
  order_id?: number
  driver_id?: number
  rating?: number
  comment?: string
  latitude?: number
  longitude?: number
  available?: boolean
}

export interface OrderUpdate {
  order_id: number
  status: string
  driver_location?: {
    latitude: number
    longitude: number
  }
  estimated_arrival?: string
  message?: string
}

export interface DriverLocationUpdate {
  driver_id: number
  latitude: number
  longitude: number
  available: boolean
  current_order_id?: number
}


export function useWebSocket(url: string) {
  const [isConnected, setIsConnected] = useState(false)
  const [lastMessage, setLastMessage] = useState<WebSocketMessage | null>(null)
  const [connectionError, setConnectionError] = useState<string | null>(null)
  const ws = useRef<WebSocket | null>(null)
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const messageHandlers = useRef<Map<string, Set<(data: any) => void>>>(new Map())

  const connect = useCallback(() => {
    try {
      const socket = new WebSocket(url)
      ws.current = socket

      socket.onopen = () => {
        setIsConnected(true)
        setConnectionError(null)
      }

      socket.onmessage = (event) => {
        let message: WebSocketMessage
        try {
          message = JSON.parse(event.data)
        } catch {
          return
        }
        setLastMessage(message)

        const handlers = messageHandlers.current.get(message.type)
        if (handlers) {
          for (const h of handlers) {
            try {
              h(message.data)
            } catch (err) {
              console.error("[ws] handler error", err)
            }
          }
        }
      }

      socket.onerror = () => {
        setConnectionError("Erreur de connexion WebSocket")
      }

      socket.onclose = () => {
        setIsConnected(false)
        ws.current = null
        // Reconnexion automatique après 3s (backoff simple)
        reconnectTimeoutRef.current = setTimeout(() => {
          connect()
        }, 3000)
      }

      return () => {
        socket.close()
      }
    } catch (error) {
      console.error("[ws] WebSocket connection error:", error)
      setConnectionError("Erreur de connexion WebSocket")
      setIsConnected(false)

      reconnectTimeoutRef.current = setTimeout(() => {
        connect()
      }, 3000)
    }
  }, [url])

  const registerHandler = useCallback((messageType: string, handler: (data: any) => void) => {
    console.log("[v0] Registering WebSocket handler for:", messageType)
    const set = messageHandlers.current.get(messageType) || new Set()
    set.add(handler)
    messageHandlers.current.set(messageType, set)
  }, [])

  const unregisterHandler = useCallback((messageType: string) => {
    console.log("[v0] Unregistering WebSocket handler for:", messageType)
    messageHandlers.current.delete(messageType)
  }, [])

  const sendMessage = useCallback(
    (message: Partial<WebSocketMessage>) => {
      const fullMessage: WebSocketMessage = {
        type: message.type || "unknown",
        data: message.data || {},
        timestamp: Date.now(),
        ...message,
      }

      if (ws.current && ws.current.readyState === WebSocket.OPEN) {
        ws.current.send(JSON.stringify(fullMessage))
      } else {
        console.warn("[ws] Cannot send message - WebSocket not connected")
      }
    },
    [],
  )

  useEffect(() => {
    const cleanup = connect()

    return () => {
      if (cleanup) cleanup()
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
      }
    }
  }, [connect])

  return {
    isConnected,
    lastMessage,
    connectionError,
    sendMessage,
    registerHandler,
    unregisterHandler,
  }
}

export function useOrderTracking(orderId: number) {
  const [orderStatus, setOrderStatus] = useState<string>("pending")
  const [driverLocation, setDriverLocation] = useState<{ latitude: number; longitude: number } | null>(null)
  const [estimatedArrival, setEstimatedArrival] = useState<string | null>(null)
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)

  const { isConnected, registerHandler, unregisterHandler } = useWebSocket("ws://localhost:3001")

  useEffect(() => {
    console.log("[v0] Setting up order tracking for order:", orderId)

    const handleOrderUpdate = (data: OrderUpdate) => {
      if (data.order_id === orderId) {
        console.log("[v0] Received order update:", data)
        setOrderStatus(data.status)
        if (data.driver_location) {
          setDriverLocation(data.driver_location)
        }
        if (data.estimated_arrival) {
          setEstimatedArrival(data.estimated_arrival)
        }
        setLastUpdate(new Date())
      }
    }

    registerHandler("order_status_update", handleOrderUpdate)

    return () => {
      unregisterHandler("order_status_update")
    }
  }, [orderId, registerHandler, unregisterHandler])

  return {
    orderStatus,
    driverLocation,
    estimatedArrival,
    lastUpdate,
    isConnected,
  }
}

export function useDriverLocation(driverId: number) {
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null)
  const [isAvailable, setIsAvailable] = useState(false)
  const [currentOrderId, setCurrentOrderId] = useState<number | null>(null)
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)

  const { isConnected, registerHandler, unregisterHandler } = useWebSocket("ws://localhost:3001")

  useEffect(() => {
    console.log("[v0] Setting up driver location tracking for driver:", driverId)

    const handleLocationUpdate = (data: DriverLocationUpdate) => {
      if (data.driver_id === driverId) {
        console.log("[v0] Received driver location update:", data)
        setLocation({ latitude: data.latitude, longitude: data.longitude })
        setIsAvailable(data.available)
        setCurrentOrderId(data.current_order_id || null)
        setLastUpdate(new Date())
      }
    }

    registerHandler("driver_location_update", handleLocationUpdate)

    return () => {
      unregisterHandler("driver_location_update")
    }
  }, [driverId, registerHandler, unregisterHandler])

  return {
    location,
    isAvailable,
    currentOrderId,
    lastUpdate,
    isConnected,
  }
}

export function useNotifications(userId: number) {
  const [notifications, setNotifications] = useState<WebSocketMessage[]>([])
  const [unreadCount, setUnreadCount] = useState(0)

  const { isConnected, registerHandler, unregisterHandler } = useWebSocket("ws://localhost:3001")

  useEffect(() => {
    console.log("[v0] Setting up notifications for user:", userId)

    const handleNotification = (data: any) => {
      console.log("[v0] Received notification:", data)
      const notification: WebSocketMessage = {
        type: "notification",
        data: data,
        timestamp: Date.now(),
        user_id: userId,
      }

      setNotifications((prev) => [notification, ...prev.slice(0, 49)]) // Keep last 50
      setUnreadCount((prev) => prev + 1)
    }

    registerHandler("new_order_notification", handleNotification)
    registerHandler("order_accepted_notification", handleNotification)
    registerHandler("order_delivered_notification", handleNotification)

    return () => {
      unregisterHandler("new_order_notification")
      unregisterHandler("order_accepted_notification")
      unregisterHandler("order_delivered_notification")
    }
  }, [userId, registerHandler, unregisterHandler])

  const markAsRead = useCallback(() => {
    setUnreadCount(0)
  }, [])

  const clearNotifications = useCallback(() => {
    setNotifications([])
    setUnreadCount(0)
  }, [])

  return {
    notifications,
    unreadCount,
    markAsRead,
    clearNotifications,
    isConnected,
  }
}
