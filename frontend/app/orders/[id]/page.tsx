import React from "react"
import { DatabaseHelpers } from "@service/database"

export default async function OrderPage({ params }: { params: { id: string } }) {
  const id = Number(params.id)
  const orders = await DatabaseHelpers.getAllOrders()
  const order = orders.find((o: any) => Number(o.id) === id)

  if (!order) {
    return <div className="p-6">Order not found</div>
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Order #{order.id}</h1>
      <p className="mb-1"><strong>Status:</strong> {order.status}</p>
      <p className="mb-1"><strong>Client:</strong> {(order as any).client_name || '-'}</p>
      <p className="mb-1"><strong>Pickup:</strong> {order.pickup_address || '-'}</p>
      <p className="mb-1"><strong>Delivery:</strong> {order.delivery_address || '-'}</p>
      <p className="mb-1"><strong>Fee:</strong> {order.delivery_fee ?? '-'}</p>
      <p className="mb-1"><strong>Notes:</strong> {order.notes || '-'}</p>
    </div>
  )
}
