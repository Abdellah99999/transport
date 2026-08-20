# 📦 TIZLA DELIVERY - ARCHITECTURE COMPLÈTE

## 1️⃣ DIAGRAMME DE FLUX GÉNÉRAL

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ CLIENT                    PICKUP DRIVER            WAREHOUSE A              │
│ • Create Order      →    • Scan/Photo         →   • Scan Entry             │
│ • Select Payment         • Confirm Pickup         • Record Time & Status    │
│ • Track Real-time        • Location GPS           • Aggregate Parcels      │
└─────────────────────────────────────────────────────────────────────────────┘
                                 ↓
                    ┌─────────────────────────┐
                    │  INTER-AGENCY DRIVER    │
                    │  • Get Batch List       │
                    │  • Drive to Warehouse B │
                    │  • Scan Delivery        │
                    └─────────────────────────┘
                                 ↓
┌─────────────────────────────────────────────────────────────────────────────┐
│ WAREHOUSE B               DELIVERY DRIVER        CLIENT (FINAL)             │
│ • Scan Entry         →   • Get Delivery List  →  • Receive Parcel         │
│ • Confirm Reception      • Navigate Route        • Confirm Reception      │
│ • Stage for Delivery     • Scan + Photo Proof    • Rate & Review          │
└─────────────────────────────────────────────────────────────────────────────┘
                                 ↓
                    ┌─────────────────────────┐
                    │ AGENCY ADMIN / BILLING  │
                    │ • Create Invoices       │
                    │ • Upload Payment Proofs │
                    │ • Track Suppliers       │
                    └─────────────────────────┘
                                 ↓
                    ┌─────────────────────────┐
                    │ SUPER ADMIN / DASHBOARD │
                    │ • Full System Oversight │
                    │ • Reports & Analytics   │
                    │ • User Management       │
                    └─────────────────────────┘
```

## 2️⃣ STAGES DE WORKFLOW

### 📍 Stage 1: PENDING (Créé par Client)
- **Action**: Client crée la demande
- **Statut DB**: `pending`
- **Notifications**: Email confirmation

### 📍 Stage 2: PICKUP_ASSIGNED (Attribué au Pickup Driver)
- **Action**: Pickup Driver reçoit mission
- **Statut DB**: `pickup_assigned`
- **Proof Required**: Scan QR / Photo du colis
- **GPS Tracking**: Actif

### 📍 Stage 3: PICKED_UP (Colis collecté)
- **Action**: Pickup Driver confirme ramassage
- **Statut DB**: `picked_up`
- **Attachments**: Photo + timestamp
- **Notification**: Client notifié

### 📍 Stage 4: AGENCY_A_ENTRY (Arrivée en Agence A)
- **Action**: Warehouse Manager A scanne entrée
- **Statut DB**: `agency_a_entry`
- **Scan Required**: Code-barres / QR
- **Time Recorded**: Heure précise d'entrée

### 📍 Stage 5: BATCH_CREATED (Lot préparé pour inter-agence)
- **Action**: Warehouse Manager A crée lots de colis
- **Statut DB**: `batch_created`
- **Batch ID**: Linking multiple parcels
- **Assigned To**: Inter-agency Driver

### 📍 Stage 6: IN_TRANSIT_TO_B (En route vers Agence B)
- **Action**: Inter-agency Driver transporte
- **Statut DB**: `in_transit_to_b`
- **GPS Tracking**: Active
- **ETA**: Calculée

### 📍 Stage 7: AGENCY_B_ENTRY (Arrivée en Agence B)
- **Action**: Warehouse Manager B scanne réception
- **Statut DB**: `agency_b_entry`
- **Confirmation**: Scan + Photo batch
- **Discrepancies**: Signaler si perte/dommage

### 📍 Stage 8: DELIVERY_ASSIGNED (Attribué au Delivery Driver)
- **Action**: Delivery Driver reçoit missions
- **Statut DB**: `delivery_assigned`
- **Route Optimization**: Google Maps API
- **Estimated Delivery Time**: Calculée

### 📍 Stage 9: IN_TRANSIT_FINAL (Livraison en cours)
- **Action**: Delivery Driver en route
- **Statut DB**: `in_transit_final`
- **Live GPS**: Partagé avec client
- **Notifications**: "Votre colis arrive dans 15 min"

### 📍 Stage 10: DELIVERED (Livré)
- **Action**: Delivery Driver confirme livraison
- **Statut DB**: `delivered`
- **Proof Options**: 
  - Photo du colis + signature client
  - Scan QR/Barcode
  - Signature électronique
- **Attachments**: Photo + GPS + Timestamp
- **Notification**: Client + Confirmation d'arrivée

### 📍 Stage 11: INVOICED (Facturé)
- **Action**: Agency Admin crée facture fournisseur
- **Statut DB**: `invoiced`
- **Invoice Fields**: Montant, TVA, détails, pièces jointes
- **Payment Proof**: Upload photo/PDF du paiement

## 3️⃣ ARCHITECTURE BASE DE DONNÉES

### 🔐 TABLE: users
```sql
id (UUID)
first_name (String)
last_name (String)
email (String, UNIQUE)
phone (String)
password_hash (String)
user_type (Enum: 'client', 'b2b_client', 'driver', 'warehouse_manager', 'inter_agency_driver', 'agency_admin', 'super_admin')
role (Enum: 'client', 'pickup_driver', 'warehouse_manager_a', 'warehouse_manager_b', 'inter_agency_driver', 'delivery_driver', 'agency_admin', 'super_admin')
status (Enum: 'active', 'inactive', 'suspended')
agency_id (UUID, Foreign Key to agencies)
profile_photo_url (String)
is_verified (Boolean)
created_at (Timestamp)
updated_at (Timestamp)

# B2B Fields
company_name (String, nullable)
company_id (String, nullable)
company_landline (String, nullable)

# Driver Fields
vehicle_type (String, nullable)
vehicle_registration (String, nullable)
driver_license (String, nullable)
current_location (JSON: {latitude, longitude}, nullable)
is_online (Boolean, default: false)
```

### 📦 TABLE: orders
```sql
id (UUID)
order_number (String, UNIQUE) # Format: TIZ-XXXXXX
client_id (UUID, Foreign Key to users)
pickup_address (String)
delivery_address (String)
package_type (String) # colis, document, fragile, food, etc.
package_weight (Float)
package_dimensions (String) # Format: L x W x H
package_description (String)
package_photo (String, nullable) # URL or Base64
estimated_price (Decimal)
actual_price (Decimal)
payment_method (Enum: 'online', 'cash_on_delivery', 'invoice')
payment_status (Enum: 'pending', 'paid', 'partially_paid')
order_status (Enum: 'pending', 'pickup_assigned', 'picked_up', 'agency_a_entry', 'batch_created', 'in_transit_to_b', 'agency_b_entry', 'delivery_assigned', 'in_transit_final', 'delivered', 'invoiced', 'cancelled')
priority_level (Enum: 'standard', 'express', 'priority')
notes (String, nullable)
special_instructions (String, nullable)
tracking_code (String, UNIQUE)
created_at (Timestamp)
updated_at (Timestamp)
delivered_at (Timestamp, nullable)
cancelled_at (Timestamp, nullable)
cancellation_reason (String, nullable)
```

### 🚚 TABLE: assignments
```sql
id (UUID)
order_id (UUID, Foreign Key to orders)
assigned_to_user_id (UUID, Foreign Key to users)
assignment_type (Enum: 'pickup', 'delivery', 'inter_agency_transfer')
assigned_at (Timestamp)
started_at (Timestamp, nullable)
completed_at (Timestamp, nullable)
status (Enum: 'pending', 'accepted', 'in_progress', 'completed', 'failed')
```

### 📸 TABLE: order_events / tracking_events
```sql
id (UUID)
order_id (UUID, Foreign Key to orders)
event_type (Enum: 'created', 'pickup_confirmed', 'agency_a_scan', 'batch_created', 'in_transit', 'agency_b_scan', 'delivery_confirmed', 'invoiced')
actor_id (UUID, Foreign Key to users) # Qui a fait l'action
action_description (String)
location (JSON: {latitude, longitude, address}, nullable)
proof_type (Enum: 'photo', 'scan', 'signature', 'gps')
proof_url (String, nullable) # Photo / Scan document
notes (String, nullable)
timestamp (Timestamp)
```

### 🏢 TABLE: agencies
```sql
id (UUID)
name (String)
phone (String)
email (String)
address (String)
location (JSON: {latitude, longitude})
manager_id (UUID, Foreign Key to users)
agency_type (Enum: 'warehouse_a', 'warehouse_b', 'hub', 'distribution_center')
status (Enum: 'active', 'inactive')
created_at (Timestamp)
updated_at (Timestamp)
```

### 💼 TABLE: suppliers / invoices
```sql
id (UUID)
invoice_number (String, UNIQUE) # Format: INV-XXXXXX
agency_id (UUID, Foreign Key to agencies)
supplier_id (UUID, Foreign Key to users, nullable) # Si supplier externe
order_ids (Array of UUIDs, Foreign Keys to orders)
total_amount (Decimal)
tax_amount (Decimal)
payment_method (String)
payment_status (Enum: 'pending', 'partial', 'paid')
payment_proof_url (String, nullable) # Photo/PDF du paiement
payment_proof_uploaded_by (UUID, Foreign Key to users)
payment_proof_uploaded_at (Timestamp, nullable)
notes (String, nullable)
created_at (Timestamp)
updated_at (Timestamp)
```

### ⏰ TABLE: notifications
```sql
id (UUID)
user_id (UUID, Foreign Key to users)
notification_type (String)
title (String)
message (String)
order_id (UUID, Foreign Key to orders, nullable)
is_read (Boolean, default: false)
action_url (String, nullable)
created_at (Timestamp)
```

## 4️⃣ RÔLES ET PERMISSIONS DÉTAILLÉS

### 👤 CLIENT (Normal ou B2B)
**Permissions:**
- ✅ Créer demande de ramassage
- ✅ Sélectionner mode de paiement
- ✅ Voir en temps réel suivi du colis
- ✅ Recevoir notifications
- ✅ Télécharger preuve de livraison (PDF)
- ✅ Historique commandes
- ✅ Réclamations / Return
- ✅ Notation service

**Pages Frontend:**
- `/client/dashboard` - Dashboard principal
- `/client/orders/new` - Créer commande
- `/client/orders` - Mes commandes
- `/orders/[id]` - Détail commande
- `/orders/track?code=TIZ-XXXXXX` - Tracking public
- `/client/invoices` - Mes factures (B2B only)

---

### 🚗 PICKUP DRIVER (Livreur premier-mile)
**Permissions:**
- ✅ Voir missions de ramassage assignées
- ✅ Accepter / Refuser mission
- ✅ Voir adresse client en temps réel
- ✅ Scanner / Prendre photo colis
- ✅ Confirmer ramassage
- ✅ Voir itinéraire optimisé (Google Maps)
- ✅ Signaler incidents

**Pages Frontend:**
- `/driver/dashboard` - Mes missions
- `/driver/missions/[id]` - Détail mission
- `/driver/scanner` - Scan QR/Barcode
- `/driver/photo-upload` - Upload preuve
- `/driver/history` - Historique

---

### 🏭 WAREHOUSE_MANAGER_A (Magasinier Agence A)
**Permissions:**
- ✅ Voir colis entrant
- ✅ Scanner colis entrée
- ✅ Créer lots de transfert
- ✅ Assigner lots au chauffeur inter-agence
- ✅ Voir statut colis en agence
- ✅ Signaler dommages/perte
- ✅ Tableau de bord agence

**Pages Frontend:**
- `/warehouse/dashboard` - Dashboard agence A
- `/warehouse/incoming` - Colis entrant
- `/warehouse/scanner` - Scan colis
- `/warehouse/batches` - Gestion lots
- `/warehouse/outgoing` - Colis sortant

---

### 🚛 INTER_AGENCY_DRIVER (Chauffeur inter-agence)
**Permissions:**
- ✅ Voir lots assignés
- ✅ Accepter livraison
- ✅ Voir itinéraire
- ✅ GPS en temps réel
- ✅ Confirmer arrivée à Agence B
- ✅ Signaler incidents en route

**Pages Frontend:**
- `/driver/dashboard` - Mes transports
- `/driver/batch/[id]` - Détail lot
- `/driver/map` - Carte en temps réel
- `/driver/confirm-delivery` - Confirmation arrivée

---

### 🏭 WAREHOUSE_MANAGER_B (Magasinier Agence B)
**Permissions:**
- ✅ Voir colis arrivant inter-agence
- ✅ Scanner réception
- ✅ Confirmer colis reçus
- ✅ Signaler discrepancies
- ✅ Assigner colis aux livreurs finaux
- ✅ Créer missions de livraison

**Pages Frontend:**
- `/warehouse/dashboard` - Dashboard agence B
- `/warehouse/incoming` - Colis inter-agence
- `/warehouse/scanner` - Scan réception
- `/warehouse/assignments` - Assigner livreurs
- `/warehouse/reports` - Rapports

---

### 🚚 DELIVERY_DRIVER (Livreur final)
**Permissions:**
- ✅ Voir missions de livraison assignées
- ✅ Accepter/Refuser mission
- ✅ Navigation GPS optimisée
- ✅ Scanner / Photo preuve livraison
- ✅ Signature électronique client
- ✅ Signaler refus/incidents
- ✅ Historique livraisons

**Pages Frontend:**
- `/driver/dashboard` - Mes livraisons
- `/driver/delivery/[id]` - Détail livraison
- `/driver/map` - GPS en temps réel
- `/driver/proof` - Photo/Signature preuve
- `/driver/history` - Historique

---

### 💼 AGENCY_ADMIN (Admin d'agence)
**Permissions:**
- ✅ Gérer équipe agence (employés)
- ✅ Gestion colis + statuts
- ✅ Créer + gérer factures fournisseurs
- ✅ Upload preuve paiement (photos/PDF)
- ✅ Voir fournisseurs
- ✅ Dashboard agence (KPI)
- ✅ Reporting agence
- ✅ Configuration agence

**Pages Frontend:**
- `/admin/dashboard` - Dashboard agence
- `/admin/team` - Gestion équipe
- `/admin/orders` - Tous les colis
- `/admin/invoices` - Factures fournisseurs
- `/admin/suppliers` - Fournisseurs
- `/admin/reports` - Rapports détaillés
- `/admin/settings` - Configuration

---

### 👑 SUPER_ADMIN (Administrateur système)
**Permissions:**
- ✅ Accès complet à toutes fonctionnalités
- ✅ Gestion utilisateurs (tous rôles)
- ✅ Gestion agences
- ✅ Gestion itinéraires/zones
- ✅ Configuration tarifs
- ✅ Dashboard global KPI
- ✅ Reporting système complet
- ✅ Gestion incidents/escalade
- ✅ Support client intégré

**Pages Frontend:**
- `/super-admin/dashboard` - Vue système globale
- `/super-admin/users` - Gestion utilisateurs
- `/super-admin/agencies` - Gestion agences
- `/super-admin/orders` - Tous les colis
- `/super-admin/reports` - Reporting complet
- `/super-admin/incidents` - Gestion incidents
- `/super-admin/settings` - Paramètres système

## 5️⃣ ENDPOINTS API REQUIS

### 🔐 Authentication
```
POST /api/auth/register
POST /api/auth/login
POST /api/auth/logout
POST /api/auth/refresh-token
GET /api/auth/profile
```

### 📦 Orders Management
```
POST /api/orders                    # Créer commande
GET /api/orders                     # Lister (avec filtres par rôle)
GET /api/orders/[id]               # Détail commande
PUT /api/orders/[id]               # Mettre à jour
PATCH /api/orders/[id]/status      # Changer statut
GET /api/orders/track?code=TIZ-xxx # Tracking public
```

### 🚗 Assignments / Missions
```
POST /api/assignments              # Créer assignation
GET /api/assignments               # Mes missions
PATCH /api/assignments/[id]/accept # Accepter mission
PATCH /api/assignments/[id]/start  # Démarrer
PATCH /api/assignments/[id]/complete # Terminer
```

### 📸 Proofs / Events Tracking
```
POST /api/orders/[id]/events       # Ajouter événement
POST /api/orders/[id]/proof        # Uploader preuve (photo/scan)
GET /api/orders/[id]/events        # Historique événements
GET /api/orders/[id]/proofs        # Preuves collectées
```

### 🏢 Agencies
```
GET /api/agencies                  # Lister agences
GET /api/agencies/[id]            # Détail agence
POST /api/agencies                 # Créer (Super Admin)
PUT /api/agencies/[id]            # Mettre à jour
```

### 💼 Invoices / Billing
```
POST /api/invoices                 # Créer facture
GET /api/invoices                  # Lister factures
GET /api/invoices/[id]            # Détail facture
PUT /api/invoices/[id]            # Mettre à jour
POST /api/invoices/[id]/payment-proof # Upload preuve paiement
PATCH /api/invoices/[id]/status   # Mettre à jour statut paiement
```

### 👥 Users Management
```
GET /api/users                     # Lister (Admin)
POST /api/users                    # Créer (Admin)
GET /api/users/[id]               # Détail utilisateur
PUT /api/users/[id]               # Mettre à jour profil
DELETE /api/users/[id]            # Supprimer (Super Admin)
PATCH /api/users/[id]/role        # Changer rôle (Super Admin)
```

### 📊 Reports / Analytics
```
GET /api/reports/orders           # Statistiques colis
GET /api/reports/revenue          # Revenus
GET /api/reports/performance      # Performance drivers/agences
GET /api/reports/incidents        # Incidents
GET /api/reports/kpi              # KPI globaux
```

### 🔔 Notifications
```
GET /api/notifications            # Mes notifications
PATCH /api/notifications/[id]     # Marquer comme lue
DELETE /api/notifications/[id]    # Supprimer
```

## 6️⃣ PHASES D'IMPLÉMENTATION

### 🔵 PHASE 1: Foundation (Semaines 1-2)
- [x] Signup + Authentification multi-rôles
- [x] Client Dashboard basique
- [x] Création commande
- [x] Modèle de données étendu
- [x] Tracking page simple
- [ ] Role-based access control (RBAC)
- [ ] Middleware protection des routes

### 🟢 PHASE 2: Driver Workflow (Semaines 3-4)
- [ ] Pickup Driver interface
- [ ] Scanner QR/Photo upload
- [ ] GPS tracking
- [ ] Mission assignment system
- [ ] Warehouse Manager A interface
- [ ] Batch creation system

### 🟡 PHASE 3: Inter-Agency & Warehouse B (Semaines 5-6)
- [ ] Inter-agency Driver interface
- [ ] Warehouse Manager B interface
- [ ] Batch transfer workflow
- [ ] Discrepancy reporting

### 🟠 PHASE 4: Final Delivery & Billing (Semaines 7-8)
- [ ] Delivery Driver interface
- [ ] Photo/Signature proof collection
- [ ] Agency Admin invoicing
- [ ] Payment proof upload system
- [ ] Invoice management

### 🔴 PHASE 5: Admin & Real-time (Semaines 9-10)
- [ ] Super Admin dashboard
- [ ] Analytics & Reporting
- [ ] WebSocket real-time updates
- [ ] Notifications system
- [ ] Incident management

### 🟣 PHASE 6: Optimization & Testing (Semaines 11-12)
- [ ] Performance optimization
- [ ] Integration testing
- [ ] Security audit
- [ ] Documentation
- [ ] Go-live preparation

## 7️⃣ TECHNOLOGIES & STACK

**Frontend:**
- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS v4
- shadcn/ui Components
- React Query / SWR
- Zustand (State Management)
- Leaflet / Google Maps API
- Socket.io (Real-time)

**Backend:**
- Next.js API Routes
- TypeScript
- Prisma ORM
- PostgreSQL / MySQL
- JWT Authentication
- Redis (Caching)
- Nodemailer (Emails)

**External Services:**
- Google Maps API (Routing)
- QR Code Server (qrserver.com)
- Barcode Generator (barcode.tec-it.com)
- Twilio (SMS, optional)
- SendGrid (Email)

## 8️⃣ PROCHAINES ÉTAPES

1. **Mise à jour du modèle de données** - Ajouter toutes tables manquantes
2. **Middleware RBAC** - Protection routes par rôle
3. **Driver Dashboard** - Interface pickup driver
4. **Scanner Module** - QR/Barcode scan + photo
5. **Real-time Updates** - WebSocket notifications
6. **Invoicing System** - Création + gestion factures
7. **Admin Dashboard** - Vue complète système
8. **Testing** - Tests intégration end-to-end
