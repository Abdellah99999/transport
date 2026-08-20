"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Bell, X, Package, Truck, CheckCircle } from "lucide-react"
import { useNotifications } from "@service/websocket"

interface RealTimeNotificationsProps {
  userId: number
}

export default function RealTimeNotifications({ userId }: RealTimeNotificationsProps) {
  const [isOpen, setIsOpen] = useState(false)
  const { notifications, unreadCount, markAsRead, clearNotifications, isConnected } = useNotifications(userId)

  const handleToggle = () => {
    setIsOpen(!isOpen)
    if (!isOpen && unreadCount > 0) {
      markAsRead()
    }
  }

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "new_order_notification":
        return <Package className="w-4 h-4 text-blue-500" />
      case "order_accepted_notification":
        return <Truck className="w-4 h-4 text-orange-500" />
      case "order_delivered_notification":
        return <CheckCircle className="w-4 h-4 text-green-500" />
      default:
        return <Bell className="w-4 h-4 text-gray-500" />
    }
  }

  const getNotificationTitle = (type: string) => {
    switch (type) {
      case "new_order_notification":
        return "Nouvelle Commande"
      case "order_accepted_notification":
        return "Commande Acceptée"
      case "order_delivered_notification":
        return "Commande Livrée"
      default:
        return "Notification"
    }
  }

  return (
    <div className="relative">
      <Button variant="outline" size="sm" onClick={handleToggle} className="relative bg-transparent">
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <Badge className="absolute -top-2 -right-2 bg-red-500 text-white text-xs min-w-[20px] h-5 flex items-center justify-center rounded-full">
            {unreadCount > 99 ? "99+" : unreadCount}
          </Badge>
        )}
      </Button>

      {isOpen && (
        <div className="absolute top-full right-0 z-50 mt-2 w-80">
          <Card className="shadow-lg border-2">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Bell className="w-4 h-4" />
                  Notifications
                  <Badge variant={isConnected ? "default" : "destructive"} className="text-xs">
                    {isConnected ? "En ligne" : "Hors ligne"}
                  </Badge>
                </CardTitle>
                <div className="flex items-center gap-2">
                  {notifications.length > 0 && (
                    <Button variant="ghost" size="sm" onClick={clearNotifications} className="text-xs">
                      Effacer
                    </Button>
                  )}
                  <Button variant="ghost" size="sm" onClick={() => setIsOpen(false)}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {notifications.length === 0 ? (
                <div className="p-4 text-center text-muted-foreground text-sm">Aucune notification</div>
              ) : (
                <div className="max-h-64 overflow-y-auto">
                  {notifications.slice(0, 10).map((notification, index) => (
                    <div key={index} className="p-3 border-b border-gray-100 hover:bg-gray-50 transition-colors">
                      <div className="flex items-start gap-3">
                        {getNotificationIcon(notification.type)}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900">{getNotificationTitle(notification.type)}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {notification.data.message ||
                              `Commande #${notification.data.order_id || notification.data.id}`}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {new Date(notification.timestamp).toLocaleTimeString("fr-FR", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
