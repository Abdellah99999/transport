"use client"

import { Badge } from "@/components/ui/badge"
import { Wifi, WifiOff } from "lucide-react"
import { useWebSocket } from "@service/websocket"

interface RealTimeStatusProps {
  className?: string
}

export default function RealTimeStatus({ className }: RealTimeStatusProps) {
  const { isConnected, connectionError } = useWebSocket("ws://localhost:3001")

  return (
    <Badge
      variant={isConnected ? "default" : "destructive"}
      className={`${className} ${isConnected ? "bg-green-500" : "bg-red-500"} text-white`}
    >
      {isConnected ? (
        <>
          <Wifi className="w-3 h-3 mr-1" />
          Temps Réel
        </>
      ) : (
        <>
          <WifiOff className="w-3 h-3 mr-1" />
          Déconnecté
        </>
      )}
    </Badge>
  )
}
