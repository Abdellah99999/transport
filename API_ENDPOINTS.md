# 📡 API Endpoints - Tizla Delivery

## ✅ Base de Données Helpers Disponibles

Tous les helpers suivants sont disponibles via `DatabaseHelpers`:

### Orders/Shipments
- `getAllOrders()` - Get all orders
- `getOrderById(id)` - Get order by ID
- `getOrdersByClientId(clientId)` - Get orders for a client
- `getOrdersByDriver(driverId)` - Get orders for a driver
- `getOrdersByStatus(status)` - Get orders by status
- `getAvailableOrders()` - Get pending/available orders
- `getOrdersByAgency(agencyId)` - Get orders by agency
- `createOrder(orderData)` - Create new order
- `updateOrderStatus(orderId, status, additionalData)` - Update order status

### Shipments (Alias for Orders)
- `getShipments()` - Get all shipments
- `getShipmentById(id)` - Get shipment by ID
- `createShipment(shipmentData)` - Create shipment
- `updateShipment(id, data)` - Update shipment
- `deleteShipment(id)` - Delete shipment
- `getShipmentsByStatus(status)` - Get by status

### Manifests
- `getManifests()` - Get all manifests
- `getManifestById(id)` - Get manifest by ID
- `getManifestsByTransporter(transporterId)` - Get manifests for courier
- `createManifest(data)` - Create manifest

### Users
- `getAllUsers()` - Get all users
- `getUserById(id)` - Get user by ID
- `createUser(userData)` - Create new user

### Notifications & Delivery Notes
- `getNotifications(userId)` - Get notifications for user
- `getDeliveryNotes()` - Get all delivery notes
- `getDeliveryNotesByClientId(clientId)` - Get notes for client
- `createNotification(data)` - Create notification
- `createDeliveryNote(orderId)` - Create delivery note

### Agencies
- `getAgencies()` - Get all agencies
- `getAgencyStats(agencyId)` - Get stats for agency

### Dashboard
- `getDashboardStats()` - Get platform stats

---

## 📨 API Routes Implémentés

### Shipments / Packages

#### `GET /api/shipments`
Get shipments with filters
```
Query params:
- status=all|pending|delivered|in_transit|cancelled
- client_id=123

Response: { shipments: [...] }
```

#### `POST /api/shipments`
Create new shipment
```json
{
  "client_id": 1,
  "pickup_address": "...",
  "delivery_address": "...",
  "package_description": "...",
  "package_weight": 2.5,
  "delivery_fee": 25,
  "notes": "..."
}
```

#### `GET /api/shipments/[id]`
Get shipment details

#### `PUT /api/shipments/[id]`
Update shipment

#### `DELETE /api/shipments/[id]`
Cancel/delete shipment

#### `POST /api/shipments/[id]/rate`
Rate a delivery
```json
{
  "rating": 5,
  "comment": "Great service!"
}
```

---

### Driver Missions

#### `GET /api/driver/missions`
Get available missions or missions for driver
```
Query params:
- driver_id=123
- status=available
```

#### `POST /api/driver/missions`
Accept a mission
```json
{
  "orderId": 1,
  "driverId": 3
}
```

#### `GET /api/driver/missions/[id]`
Get mission details

#### `POST /api/driver/missions/[id]/confirm-pickup`
Confirm package pickup
```json
{
  "proofType": "photo|signature|qr",
  "proofData": "..."
}
```

#### `PUT /api/driver/missions/[id]/complete`
Complete delivery
```json
{
  "proofType": "photo|signature|qr",
  "paymentMethod": "cash|card",
  "paymentAmount": 25
}
```

---

### Courier Routes

#### `GET /api/courier/routes`
Get available routes
```
Query params:
- courier_id=123
- status=pending|in_transit|completed
```

#### `POST /api/courier/routes`
Accept a route
```json
{
  "routeId": 1,
  "courierId": 2
}
```

---

### Invoices

#### `GET /api/invoices`
Get invoices
```
Query params:
- client_id=123
```

#### `POST /api/invoices`
Create invoice

#### `GET /api/invoices/[id]`
Get invoice details

#### `GET /api/invoices/[id]/download`
Download invoice as PDF

---

### Notifications

#### `GET /api/notifications`
Get user notifications
```
Query params:
- user_id=123
```

#### `POST /api/notifications`
Create notification

---

### Incidents

#### `GET /api/incidents`
Get incidents
```
Query params:
- status=open|resolved
- agency_id=1
```

#### `POST /api/incidents`
Report new incident
```json
{
  "shipment_id": 1,
  "type": "absence|damaged|refusal|other",
  "description": "..."
}
```

#### `GET /api/incidents/[id]`
Get incident details

#### `PUT /api/incidents/[id]`
Resolve incident
```json
{
  "status": "resolved",
  "resolution": "..."
}
```

---

### Agency Operations

#### `GET /api/agency/packages`
Get agency packages
```
Query params:
- agency_id=1
- mode=entry|exit
```

#### `POST /api/agency/packages/scan`
Scan package entry/exit
```json
{
  "tracking_code": "TRK-00001",
  "mode": "entry|exit",
  "agencyId": 1
}
```

#### `GET /api/agency/invoices`
Get agency invoices
```
Query params:
- agency_id=1
```

#### `POST /api/agency/invoices`
Create agency invoice

#### `GET /api/agency/clients`
Get account clients for agency

#### `POST /api/agency/clients`
Create account client
```json
{
  "business_name": "...",
  "contact_name": "...",
  "email": "...",
  "credit_limit": 5000
}
```

---

### Admin Management

#### `GET /api/admin/dashboard`
Get admin dashboard stats

#### `GET /api/admin/users`
List all users

#### `POST /api/admin/users`
Create new user
```json
{
  "name": "...",
  "email": "...",
  "phone": "...",
  "password": "...",
  "user_type": "admin|driver|agency_agent|courier|..."
}
```

---

### Agencies

#### `GET /api/agencies/list`
List all agencies

#### `POST /api/agencies/list`
Create new agency
```json
{
  "name": "...",
  "city": "...",
  "address": "...",
  "phone": "...",
  "email": "..."
}
```

---

### Orders (Legacy)

#### `GET /api/orders`
Get orders (same as shipments)
```
Query params:
- client_id=123
- status=all|available
- driver_id=123
- scope=admin
```

#### `POST /api/orders`
Create order (same as shipment)

---

## 🔐 Authentication Integration

All endpoints should validate JWT token (TODO: Implement auth middleware)
Headers:
```
Authorization: Bearer <JWT_TOKEN>
```

---

## 📊 Response Format

### Success (2xx)
```json
{
  "data": {...},
  "message": "Operation successful"
}
```

### Error (4xx/5xx)
```json
{
  "error": "Error message",
  "status": 400
}
```

---

## 🔄 WebSocket Events

Connected via `ws://localhost:3001`

### Client → Server
- `shipment_created` - New shipment created
- `mission_accepted` - Driver accepts mission
- `delivery_started` - Delivery in progress
- `delivery_completed` - Delivery complete
- `incident_reported` - Issue reported
- `package_scanned` - QR/barcode scanned
- `transit_started` - Inter-agency transit started
- `transit_completed` - Transit finished

### Server → Client
- `shipment_status_updated` - Status change notification
- `driver_assigned` - Driver assigned to order
- `delivery_notification` - Delivery update
- `incident_resolution` - Incident resolved
- `new_mission_available` - New mission for driver
- `new_route_available` - New route for courier

---

## 📝 Example Requests

### Create Shipment
```bash
curl -X POST http://localhost:3000/api/shipments \
  -H "Content-Type: application/json" \
  -d '{
    "client_id": 1,
    "pickup_address": "Rue Mohammed V, Casablanca",
    "delivery_address": "Avenue Hassan II, Rabat",
    "package_description": "Documents importants",
    "package_weight": 0.5,
    "delivery_fee": 25
  }'
```

### Get All Orders
```bash
curl http://localhost:3000/api/orders?status=all
```

### Accept Driver Mission
```bash
curl -X POST http://localhost:3000/api/driver/missions \
  -H "Content-Type: application/json" \
  -d '{
    "orderId": 1,
    "driverId": 3
  }'
```

### Report Incident
```bash
curl -X POST http://localhost:3000/api/incidents \
  -H "Content-Type: application/json" \
  -d '{
    "shipment_id": 1,
    "type": "absence",
    "description": "Client not available"
  }'
```

---

## 🚧 TODO - Functions à Implémenter

### Database Helpers (Pour Production)
- `createPayment()` - Save payment records
- `getPayments()` - Retrieve payments
- `createIncident()` - Save incidents
- `getIncidents()` - Retrieve incidents
- `scanPackage()` - Record QR/barcode scans
- `createAccountClient()` - Create B2B accounts
- `updateAccountClient()` - Update client credits
- `createInvoice()` - Generate invoices

### Middleware
- JWT authentication validation
- Role-based access control (RBAC)
- Rate limiting per role
- Audit logging
- Request validation

### Real-time
- WebSocket server implementation
- Event broadcasting
- Connection management
- Message queuing

### Payment Processing
- Integration with payment gateway
- Transaction recording
- Refund handling
- Payment verification

---

## 📱 Client Integration

All dashboards use these API endpoints:

| Dashboard | Primary Endpoints |
|-----------|------------------|
| Client | `/api/shipments`, `/api/invoices`, `/api/notifications` |
| Driver | `/api/driver/missions`, `/api/orders` |
| Courier | `/api/courier/routes`, `/api/manifests` |
| Agent | `/api/agency/packages`, `/api/agency/invoices`, `/api/incidents` |
| Admin | `/api/admin/users`, `/api/agencies`, `/api/admin/dashboard` |
| Super Admin | `/api/admin/dashboard`, `/api/agencies` |

---

**Last Updated:** January 24, 2026  
**Version:** 1.0  
**Status:** Development
