import pool from "@/lib/mysql";
import type { RowDataPacket, ResultSetHeader } from "mysql2";

export type UserType = "admin" | "client" | "driver" | "agency" | "transporter" | "normal_client" | "account_client" | "agency_agent" | "courier";

export interface User {
  id: number;
  email: string;
  password_hash: string;
  first_name: string;
  last_name: string;
  phone?: string;
  city?: string;
  address?: string;
  agency_id?: number;
  points?: number;
  user_type: UserType;
  profile_picture?: string;
  created_at: Date;
  updated_at: Date;
}

export interface Order {
  id: number;
  client_id: number;
  driver_id?: number;
  transporter_id?: number;
  pickup_address: string;
  delivery_address: string;
  pickup_latitude?: number;
  pickup_longitude?: number;
  delivery_latitude?: number;
  delivery_longitude?: number;
  package_description: string;
  package_weight?: number;
  delivery_fee: number;
  notes?: string;
  status: OrderStatus;
  agency_a_id?: number;
  agency_b_id?: number;
  tracking_code: string;
  created_at: Date;
  updated_at: Date;
}

export type OrderStatus =
  | "pending"
  | "assigned"
  | "picked_up"
  | "agency_a_entry"
  | "transit_prep"
  | "inter_agency_transit"
  | "agency_b_entry"
  | "delivery_assigned"
  | "delivering"
  | "delivered"
  | "paid"
  | "cancelled";

export interface Agency {
  id: number;
  name: string;
  city: string;
  address: string;
}

export interface Manifest {
  id: number;
  transporter_id: number;
  origin_agency_id: number;
  destination_agency_id: number;
  status: "pending" | "in_transit" | "completed";
  order_ids: number[];
  created_at: Date;
}

export const DatabaseHelpers = {

  // --- USERS ---
  async getUserByEmail(email: string): Promise<User | null> {
    const [rows] = await pool.execute<RowDataPacket[]>("SELECT * FROM users WHERE email = ? LIMIT 1", [email.toLowerCase()]);
    return rows.length > 0 ? (rows[0] as User) : null;
  },

  async getUserById(id: number): Promise<User | null> {
    const [rows] = await pool.execute<RowDataPacket[]>("SELECT * FROM users WHERE id = ? LIMIT 1", [id]);
    return rows.length > 0 ? (rows[0] as User) : null;
  },

  async getAllUsers(): Promise<User[]> {
    const [rows] = await pool.execute<RowDataPacket[]>("SELECT * FROM users");
    return rows as User[];
  },

  async createUser(userData: Partial<User> & { email: string; password_hash: string; first_name: string; last_name: string; user_type: string }): Promise<User> {
    const [result] = await pool.execute<ResultSetHeader>(
      "INSERT INTO users (email, password_hash, first_name, last_name, phone, city, address, agency_id, user_type, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())",
      [
        userData.email, userData.password_hash, userData.first_name, userData.last_name,
        userData.phone || null, userData.city || null, userData.address || null,
        userData.agency_id || null, userData.user_type
      ]
    );
    return this.getUserById(result.insertId) as Promise<User>;
  },

  // --- ORDERS / SHIPMENTS ---
  async getAllOrders(): Promise<Order[]> {
    const [rows] = await pool.execute<RowDataPacket[]>("SELECT * FROM orders ORDER BY created_at DESC");
    return rows as Order[];
  },

  async getOrderById(id: number): Promise<Order | null> {
    const [rows] = await pool.execute<RowDataPacket[]>("SELECT * FROM orders WHERE id = ? LIMIT 1", [id]);
    return rows.length > 0 ? (rows[0] as Order) : null;
  },

  async getOrdersByClientId(clientId: number): Promise<Order[]> {
    const [rows] = await pool.execute<RowDataPacket[]>("SELECT * FROM orders WHERE client_id = ? ORDER BY created_at DESC", [clientId]);
    return rows as Order[];
  },

  async getOrdersByDriver(driverId: number): Promise<Order[]> {
    const [rows] = await pool.execute<RowDataPacket[]>("SELECT * FROM orders WHERE driver_id = ? ORDER BY created_at DESC", [driverId]);
    return rows as Order[];
  },

  async getOrdersByAgency(agencyId: number): Promise<Order[]> {
    const [rows] = await pool.execute<RowDataPacket[]>("SELECT * FROM orders WHERE agency_a_id = ? OR agency_b_id = ? ORDER BY created_at DESC", [agencyId, agencyId]);
    return rows as Order[];
  },

  async getAvailableOrders(): Promise<Order[]> {
    const [rows] = await pool.execute<RowDataPacket[]>("SELECT * FROM orders WHERE status IN ('pending', 'assigned') ORDER BY created_at DESC");
    return rows as Order[];
  },

  async getShipmentsByStatus(status: string): Promise<Order[]> {
    if (status === "all") return this.getAllOrders();
    const [rows] = await pool.execute<RowDataPacket[]>("SELECT * FROM orders WHERE status = ? ORDER BY created_at DESC", [status]);
    return rows as Order[];
  },

  async updateOrderStatus(orderId: number, status: OrderStatus, additionalData: Record<string, any> = {}): Promise<Order | null> {
    const fields = ["status = ?", "updated_at = NOW()"];
    const values: any[] = [status];

    if (additionalData.driver_id) { fields.push("driver_id = ?"); values.push(additionalData.driver_id); }
    if (additionalData.courier_id) { fields.push("courier_id = ?"); values.push(additionalData.courier_id); }
    if (additionalData.agency_a_id) { fields.push("agency_a_id = ?"); values.push(additionalData.agency_a_id); }
    if (additionalData.agency_b_id) { fields.push("agency_b_id = ?"); values.push(additionalData.agency_b_id); }

    values.push(orderId);

    await pool.execute("UPDATE orders SET " + fields.join(", ") + " WHERE id = ?", values);

    // Auto delivery note creation
    if (status === "picked_up") {
      await this.createDeliveryNote(orderId);
    }

    return this.getOrderById(orderId);
  },

  async createOrder(orderData: Partial<Order>): Promise<Order> {
    const tracking_code = `TIZ-${Math.floor(100000 + Math.random() * 900000)}`;
    const [result] = await (pool as any).execute(
      `INSERT INTO orders (client_id, tracking_code, pickup_address, delivery_address, package_description, delivery_fee, status, created_at, updated_at) 
        VALUES (?, ?, ?, ?, ?, ?, 'pending', NOW(), NOW())`,
      [orderData.client_id, tracking_code, orderData.pickup_address, orderData.delivery_address, orderData.package_description, orderData.delivery_fee || 35]
    );
    return this.getOrderById(result.insertId) as Promise<Order>;
  },

  async createShipment(data: Partial<Order>): Promise<Order> { return this.createOrder(data); },
  async getShipmentById(id: number): Promise<Order | null> { return this.getOrderById(id); },
  async getShipments(): Promise<Order[]> { return this.getAllOrders(); },

  async deleteShipment(id: number): Promise<boolean> {
    await pool.execute("DELETE FROM orders WHERE id = ?", [id]);
    return true;
  },

  async getDashboardStats() {
    const [totalRows] = await pool.execute<RowDataPacket[]>("SELECT count(*) as count FROM orders");
    const [deliveredRows] = await pool.execute<RowDataPacket[]>("SELECT count(*) as count FROM orders WHERE status='delivered'");
    const [transitRows] = await pool.execute<RowDataPacket[]>("SELECT count(*) as count FROM orders WHERE status NOT IN ('pending', 'cancelled', 'delivered')");
    const [revenueRows] = await pool.execute<RowDataPacket[]>("SELECT SUM(delivery_fee) as sum FROM orders WHERE status='delivered'");
    const [clientsRows] = await pool.execute<RowDataPacket[]>("SELECT count(*) as count FROM users WHERE user_type LIKE '%client%'");

    return {
      totalOrders: totalRows[0].count,
      delivered: deliveredRows[0].count,
      inTransit: transitRows[0].count,
      revenue: revenueRows[0].sum || 0,
      totalClients: clientsRows[0].count,
    };
  },

  // --- AGENCIES ---
  async getAgencies(): Promise<Agency[]> {
    const [rows] = await pool.execute<RowDataPacket[]>("SELECT * FROM agencies");
    return rows as Agency[];
  },

  async getAgencyStats(agencyId: number) {
    const [stockRows] = await pool.execute<RowDataPacket[]>("SELECT count(*) as count FROM orders WHERE (status='agency_a_entry' AND agency_a_id=?) OR (status='agency_b_entry' AND agency_b_id=?)", [agencyId, agencyId]);
    const [pendingRows] = await pool.execute<RowDataPacket[]>("SELECT count(*) as count FROM orders WHERE status='pending'");
    return { stock: stockRows[0].count, pending_pickup: pendingRows[0].count, to_transfer: 0 };
  },

  // --- MANIFESTS ---
  async getManifests(): Promise<Manifest[]> {
    const [rows] = await pool.execute<RowDataPacket[]>("SELECT * FROM manifests");
    return rows as Manifest[];
  },

  async getManifestsByTransporter(transporterId: number): Promise<Manifest[]> {
    const [rows] = await pool.execute<RowDataPacket[]>("SELECT * FROM manifests WHERE courier_id = ?", [transporterId]);
    return rows as Manifest[];
  },

  async createManifest(data: Partial<Manifest>): Promise<boolean> {
    const [result] = await (pool as any).execute(
      "INSERT INTO manifests (courier_id, origin_agency_id, destination_agency_id, status) VALUES (?, ?, ?, 'pending')",
      [data.transporter_id, data.origin_agency_id, data.destination_agency_id]
    );
    if (data.order_ids && data.order_ids.length > 0) {
      for (const oId of data.order_ids) {
        await (pool as any).execute("INSERT INTO manifest_orders (manifest_id, order_id) VALUES (?, ?)", [result.insertId, oId]);
        await this.updateOrderStatus(oId, "transit_prep");
      }
    }
    return true;
  },

  // --- EXTRA ---
  async getNotifications(userId: number) {
    const [rows] = await pool.execute<RowDataPacket[]>("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20", [userId]);
    return rows;
  },
  async createNotification(data: { user_id: number, title: string, message: string, type: string }) {
    await pool.execute("INSERT INTO notifications (user_id, title, message, type, created_at) VALUES (?, ?, ?, ?, NOW())", [data.user_id, data.title, data.message, data.type]);
  },

  async getDeliveryNotes() {
    const [rows] = await pool.execute<RowDataPacket[]>("SELECT * FROM delivery_notes");
    return rows;
  },
  async getDeliveryNotesByClientId(clientId: number) {
    const [rows] = await pool.execute<RowDataPacket[]>("SELECT * FROM delivery_notes WHERE client_id = ?", [clientId]);
    return rows;
  },
  async createDeliveryNote(orderId: number) {
    const order = await this.getOrderById(orderId);
    if (!order) return;
    const noteNum = `BL-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    await pool.execute("INSERT INTO delivery_notes (order_id, client_id, driver_id, note_number, signed_at) VALUES (?, ?, ?, ?, NOW())", [orderId, order.client_id, order.driver_id || null, noteNum]);
  },

  async createPayment(data: { order_id: number; amount: number; payment_method: string; currency?: string; transaction_id?: string; }) {
    const [result] = await pool.execute(
      "INSERT INTO payments (order_id, amount, payment_method, payment_type, status) VALUES (?, ?, ?, 'cod', 'pending')",
      [data.order_id, data.amount, data.payment_method]
    ) as unknown as [ResultSetHeader];
    return { id: result.insertId };
  },

  async setDriverAvailability(driverId: number, isAvailable: boolean) {
    await pool.execute("UPDATE users SET is_available = ? WHERE id = ?", [isAvailable ? 1 : 0, driverId]);
  },
  async updateDriverLocation(driverId: number, lat: number, lng: number) { },
  async addOrderRating(orderId: number, rating: number, comment?: string) { },
  async updateOrder(id: number, orderData: Partial<Order>) {
    return this.updateOrderStatus(id, orderData.status as OrderStatus, orderData);
  },
  async assignOrderToDriver(orderId: number, driverId: number) {
    await this.updateOrderStatus(orderId, "assigned", { driver_id: driverId });
  },
  async updateShipment(id: number, orderData: Partial<Order>) {
    return this.updateOrder(id, orderData);
  }

};

export const getAllUsers = () => DatabaseHelpers.getAllUsers();
export const getUserById = (id: number) => DatabaseHelpers.getUserById(id);
