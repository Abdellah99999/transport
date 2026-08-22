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
  pickup_city?: string;
  delivery_city?: string;
  pickup_latitude?: number;
  pickup_longitude?: number;
  delivery_latitude?: number;
  delivery_longitude?: number;
  recipient_name?: string;
  recipient_phone?: string;
  package_description: string;
  package_weight?: number;
  package_type?: string;
  delivery_fee: number;
  cod_amount?: number;
  payment_method?: string;
  payment_status?: string;
  sector_id?: number;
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
  created_by?: number;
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

  // SÉCURITÉ/INTÉGRITÉ : createOrder n'écrivait auparavant que 5 champs, alors que
  // le formulaire de saisie (et le schéma Zod OrderCreateSchema) collectait aussi
  // recipient_name, recipient_phone, cod_amount, pickup_city, delivery_city,
  // payment_method, package_type — validés puis silencieusement jetés. Chaque
  // commande créée perdait donc le nom du destinataire ET le montant COD à
  // encaisser, pourtant central au modèle métier (paiement à la livraison).
  async createOrder(orderData: Partial<Order>): Promise<Order> {
    const tracking_code = `TIZ-${Math.floor(100000 + Math.random() * 900000)}`;
    const [result] = await (pool as any).execute(
      `INSERT INTO orders (
        client_id, tracking_code, agency_a_id,
        pickup_address, pickup_city, delivery_address, delivery_city,
        recipient_name, recipient_phone,
        package_description, package_weight, package_type,
        delivery_fee, cod_amount, payment_method,
        status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', NOW(), NOW())`,
      [
        orderData.client_id,
        tracking_code,
        orderData.agency_a_id ?? null,
        orderData.pickup_address,
        orderData.pickup_city ?? null,
        orderData.delivery_address,
        orderData.delivery_city ?? null,
        orderData.recipient_name ?? null,
        orderData.recipient_phone ?? null,
        orderData.package_description,
        orderData.package_weight || 1,
        orderData.package_type || "standard",
        orderData.delivery_fee || 35,
        orderData.cod_amount || 0,
        orderData.payment_method || "cod",
      ]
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

  async findManifests(filters: { originAgencyId?: number; destinationAgencyId?: number; status?: string }): Promise<Manifest[]> {
    const clauses: string[] = [];
    const values: any[] = [];
    if (filters.originAgencyId) { clauses.push("origin_agency_id = ?"); values.push(filters.originAgencyId); }
    if (filters.destinationAgencyId) { clauses.push("destination_agency_id = ?"); values.push(filters.destinationAgencyId); }
    if (filters.status) { clauses.push("status = ?"); values.push(filters.status); }
    const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
    const [rows] = await pool.execute<RowDataPacket[]>(`SELECT * FROM manifests ${where} ORDER BY created_at DESC`, values);
    return rows as Manifest[];
  },

  // --- SECTEURS DE LIVRAISON (ZONES) ---

  async createSector(agencyId: number, name: string): Promise<number> {
    const [result] = await (pool as any).execute(
      "INSERT INTO delivery_sectors (agency_id, name) VALUES (?, ?)",
      [agencyId, name]
    );
    return result.insertId;
  },

  async getSectorsByAgency(agencyId: number): Promise<any[]> {
    const [sectors] = await pool.execute<RowDataPacket[]>(
      "SELECT * FROM delivery_sectors WHERE agency_id = ? ORDER BY name",
      [agencyId]
    );
    for (const sector of sectors) {
      const [drivers] = await pool.execute<RowDataPacket[]>(
        `SELECT u.id, u.first_name, u.last_name FROM users u
         INNER JOIN driver_sectors ds ON ds.driver_id = u.id
         WHERE ds.sector_id = ?`,
        [sector.id]
      );
      (sector as any).drivers = drivers;
    }
    return sectors;
  },

  async assignDriverToSector(driverId: number, sectorId: number): Promise<boolean> {
    await (pool as any).execute(
      "INSERT IGNORE INTO driver_sectors (driver_id, sector_id) VALUES (?, ?)",
      [driverId, sectorId]
    );
    return true;
  },

  async removeDriverFromSector(driverId: number, sectorId: number): Promise<boolean> {
    await pool.execute("DELETE FROM driver_sectors WHERE driver_id = ? AND sector_id = ?", [driverId, sectorId]);
    return true;
  },

  // Affecte un colis reçu (agency_b_entry) à un livreur pour son secteur, et fait
  // passer la commande à 'delivery_assigned' (Étape 8 du cycle de vie du colis).
  // Distinct de assignOrderToDriver (plus bas), qui gère l'assignation du RAMASSAGE
  // chez le marchand (statut 'assigned', Étape 2) — même verbe, étape différente.
  async assignDeliveryToDriver(orderId: number, driverId: number, sectorId?: number): Promise<boolean> {
    const fields = ["driver_id = ?", "status = 'delivery_assigned'"];
    const values: any[] = [driverId];
    if (sectorId) {
      fields.push("sector_id = ?");
      values.push(sectorId);
    }
    values.push(orderId);
    await pool.execute(`UPDATE orders SET ${fields.join(", ")}, updated_at = NOW() WHERE id = ?`, values);
    await this.createOrderEvent({
      order_id: orderId,
      actor_id: driverId,
      event_type: "delivery_assigned" as any,
      description: "Colis assigné au livreur pour distribution",
    });
    return true;
  },

  // --- PAIEMENTS (espèces / chèque) ---

  // Enregistre le règlement d'un BL par l'agent d'agence (ou toute personne
  // supérieure : admin/super_admin) et marque la commande comme payée.
  // Utilise payment_status (dédié au suivi financier) plutôt que status
  // (workflow de livraison) pour ne pas écraser l'étape logistique du colis.
  async recordPayment(data: {
    order_id: number
    collected_by: number
    amount: number
    payment_method: "cash" | "cheque" | "bank_transfer" | "ccp" | "online"
    notes?: string
  }): Promise<number> {
    const [result] = await (pool as any).execute(
      `INSERT INTO payments (order_id, collected_by, validated_by, payment_type, payment_method, amount, status, notes, validated_at)
       VALUES (?, ?, ?, 'cod', ?, ?, 'validated', ?, NOW())`,
      [data.order_id, data.collected_by, data.collected_by, data.payment_method, data.amount, data.notes ?? null]
    );

    await pool.execute("UPDATE orders SET payment_status = 'paid', updated_at = NOW() WHERE id = ?", [data.order_id]);

    await this.createOrderEvent({
      order_id: data.order_id,
      actor_id: data.collected_by,
      event_type: "note_added" as any,
      description: `Paiement enregistré : ${data.amount} DH (${data.payment_method === "cash" ? "espèces" : "chèque"})`,
    });

    return result.insertId;
  },

  async getPaymentsByOrder(orderId: number): Promise<any[]> {
    const [rows] = await pool.execute<RowDataPacket[]>(
      "SELECT * FROM payments WHERE order_id = ? ORDER BY collected_at DESC",
      [orderId]
    );
    return rows;
  },

  // Trace un événement dans l'historique immuable du colis (order_events).
  // Utilisé par les routes d'échec de livraison / retour, qui appelaient déjà
  // cette méthode alors qu'elle n'existait pas encore (échouait silencieusement,
  // avalé par un try/catch) — la traçabilité de ces événements était donc perdue.
  async createOrderEvent(data: {
    order_id: number
    actor_id?: number
    agency_id?: number
    event_type: string
    description: string
    latitude?: number
    longitude?: number
    proof_type?: string
    proof_url?: string
    metadata?: Record<string, any>
  }): Promise<boolean> {
    await pool.execute(
      `INSERT INTO order_events
        (order_id, actor_id, agency_id, event_type, description, latitude, longitude, proof_type, proof_url, metadata)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.order_id,
        data.actor_id ?? null,
        data.agency_id ?? null,
        data.event_type,
        data.description,
        data.latitude ?? null,
        data.longitude ?? null,
        data.proof_type ?? null,
        data.proof_url ?? null,
        data.metadata ? JSON.stringify(data.metadata) : null,
      ]
    );
    return true;
  },

  async createManifest(data: Partial<Manifest>): Promise<{ id: number; manifest_number: string }> {
    const orderCount = data.order_ids?.length ?? 0;
    // manifest_number et created_by sont NOT NULL en base (colonnes sans valeur par
    // défaut) : leur omission ici faisait échouer silencieusement toute création de
    // manifeste en base réelle (l'appel semblait fonctionner en dev car les erreurs
    // étaient avalées plus haut dans la chaîne).
    const manifestNumber = `MAN-${Date.now().toString(36).toUpperCase()}`;
    const [result] = await (pool as any).execute(
      "INSERT INTO manifests (manifest_number, courier_id, origin_agency_id, destination_agency_id, created_by, status, total_orders) VALUES (?, ?, ?, ?, ?, 'pending', ?)",
      [manifestNumber, data.transporter_id, data.origin_agency_id, data.destination_agency_id, data.created_by ?? data.transporter_id, orderCount]
    );
    if (data.order_ids && data.order_ids.length > 0) {
      for (const oId of data.order_ids) {
        await (pool as any).execute("INSERT INTO manifest_orders (manifest_id, order_id) VALUES (?, ?)", [result.insertId, oId]);
        await this.updateOrderStatus(oId, "transit_prep");
      }
    }
    return { id: result.insertId, manifest_number: manifestNumber };
  },

  async getManifestById(manifestId: number): Promise<any | null> {
    const [rows] = await pool.execute<RowDataPacket[]>("SELECT * FROM manifests WHERE id = ? LIMIT 1", [manifestId]);
    if (rows.length === 0) return null;
    const [orderRows] = await pool.execute<RowDataPacket[]>(
      "SELECT o.* FROM orders o INNER JOIN manifest_orders mo ON mo.order_id = o.id WHERE mo.manifest_id = ?",
      [manifestId]
    );
    return { ...rows[0], orders: orderRows };
  },

  // Départ du manifeste : le chauffeur/navette prend en charge le lot scellé.
  // Fait passer le manifeste en 'in_transit' ET tous ses colis en 'inter_agency_transit'
  // en une seule opération cohérente (auparavant, rien ne faisait jamais cette transition,
  // ce qui bloquait les colis indéfiniment en 'transit_prep').
  async departManifest(manifestId: number): Promise<boolean> {
    const manifest = await this.getManifestById(manifestId);
    if (!manifest) throw new Error("Manifeste introuvable");
    if (manifest.status !== "pending") {
      throw new Error(`Impossible de démarrer le transit : le manifeste est déjà '${manifest.status}'`);
    }

    await pool.execute(
      "UPDATE manifests SET status = 'in_transit', departure_at = NOW(), updated_at = NOW() WHERE id = ?",
      [manifestId]
    );

    for (const order of manifest.orders) {
      await this.updateOrderStatus(order.id, "inter_agency_transit");
    }
    return true;
  },

  // Arrivée du manifeste au hub de destination : clôture le manifeste et fait
  // passer chaque colis à 'agency_b_entry' avec l'agence B correctement renseignée.
  async arriveManifest(manifestId: number): Promise<boolean> {
    const manifest = await this.getManifestById(manifestId);
    if (!manifest) throw new Error("Manifeste introuvable");
    if (manifest.status !== "in_transit") {
      throw new Error(`Impossible de clôturer : le manifeste n'est pas en transit (statut actuel : '${manifest.status}')`);
    }

    await pool.execute(
      "UPDATE manifests SET status = 'completed', arrived_at = NOW(), updated_at = NOW() WHERE id = ?",
      [manifestId]
    );

    for (const order of manifest.orders) {
      await this.updateOrderStatus(order.id, "agency_b_entry", { agency_b_id: manifest.destination_agency_id });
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
