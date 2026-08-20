# 📦 Structure de la Base de Données — Tizla Delivery v3.0

## 🗺️ Vue d'Ensemble Globale

```
tizla_delivery
│
├── 🏢 ENTITÉS CORE
│   ├── agencies              Agences logistiques (hubs)
│   ├── users                 Tous les utilisateurs (7 rôles)
│   └── sessions              Tokens JWT actifs
│
├── 📦 LOGISTIQUE
│   ├── tarifs               Grille tarifaire ville→ville
│   ├── orders                Colis / Envois (entité centrale)
│   ├── order_events          Historique tracking (timeline)
│   ├── manifests             Lots inter-agences
│   └── manifest_orders       Liaison manifeste ↔ colis (N:M)
│
├── 📄 DOCUMENTS
│   ├── delivery_notes        Bons de livraison (BL)
│   ├── invoices              Factures clients
│   └── invoice_orders        Liaison facture ↔ colis (N:M)
│
├── 💰 FINANCE
│   └── payments              Paiements encaissés et validés
│
├── 🚨 INCIDENTS & ALERTES
│   └── incidents             Incidents signalés sur les colis
│
├── 📡 TEMPS RÉEL
│   ├── driver_locations      Positions GPS (livreurs/chauffeurs)
│   └── notifications         Notifications push utilisateurs
│
├── 🔐 SYSTÈME
│   ├── audit_logs            Piste d'audit complète
│   └── system_settings       Paramètres de la plateforme
│
├── 👁️ VUES SIMPLES (9)
│   ├── v_orders_full         Colis + tous acteurs joints
│   ├── v_active_missions     Missions livreurs en cours
│   ├── v_active_routes       Trajets chauffeurs en cours
│   ├── v_agency_stock        Stock et métriques par agence
│   ├── v_driver_stats        Stats livreurs/chauffeurs
│   ├── v_client_orders       Colis par client + bon de livraison
│   ├── v_tracking_public     Tracking public (anonymisé)
│   ├── v_finance_summary     CA, encaissé, reste dû
│   └── v_system_alerts       Alertes automatiques
│
└── 🗃️ VUES MATÉRIALISÉES (3 tables MV)
    ├── mv_global_kpi         KPI Admin (refresh 1 min)
    ├── mv_agency_kpi         KPI par agence (refresh 5 min)
    └── mv_driver_ranking     Classement livreurs (refresh 15 min)
```

---

## 📊 Diagramme ERD des Relations

```
┌─────────────┐        ┌──────────────────────────────────────────────────┐
│  agencies   │◄───────│                     users                         │
│─────────────│        │──────────────────────────────────────────────────│
│ id (PK)     │        │ id (PK)                                           │
│ name        │        │ email UNIQUE                                      │
│ code UNIQUE │        │ user_type: admin|agency|agency_agent|             │
│ city        │        │           driver|courier|normal_client|           │
│ agency_type │        │           account_client                          │
│ manager_id ─┼──┐     │ agency_id (FK→agencies)                          │
└─────────────┘  │     └──────────────┬──────────┬──────────┬─────────────┘
        ▲        └─────────────────►  │          │          │
        │                         client_id  driver_id  courier_id
        │                             │          │          │
   agency_a_id                        ▼          ▼          ▼
   agency_b_id              ┌─────────────────────────────────┐
        │                   │             orders               │
        └───────────────────│─────────────────────────────────│
                            │ id (PK)                         │
                            │ tracking_code UNIQUE            │
                            │ status (12 statuts)             │
                            │ delivery_fee / cod_amount       │
                            │ agency_a_id (FK→agencies)       │
                            │ agency_b_id (FK→agencies)       │
                            └───┬──────┬───────┬──────┬───────┘
                                │      │       │      │
                          order_events │  delivery  manifest
                          (tracking)   │   _notes   _orders
                                  incidents  │
                                         invoices
```

---

## 🏢 TABLE: `agencies`

> Représente les hubs logistiques physiques de Tizla.

| Colonne | Type | NULL | Défaut | Description |
|:--------|:-----|:----:|:------:|:------------|
| `id` | INT UNSIGNED | ❌ | AUTO_INCREMENT | **PK** — Identifiant unique |
| `name` | VARCHAR(150) | ❌ | — | Nom complet ex: `Tizla Hub Casablanca` |
| `code` | VARCHAR(20) | ❌ | — | **UNIQUE** — Code ex: `TIZ-CASA-01` |
| `city` | VARCHAR(100) | ❌ | — | Ville de l'agence |
| `wilaya` | VARCHAR(100) | ✅ | NULL | Wilaya / Préfecture |
| `address` | VARCHAR(255) | ❌ | — | Adresse postale complète |
| `phone` | VARCHAR(25) | ✅ | NULL | Téléphone de l'agence |
| `email` | VARCHAR(150) | ✅ | NULL | Email de contact |
| `latitude` | DECIMAL(10,8) | ✅ | NULL | Coordonnée GPS latitude |
| `longitude` | DECIMAL(11,8) | ✅ | NULL | Coordonnée GPS longitude |
| `agency_type` | ENUM | ❌ | `hub` | `hub` \| `warehouse_a` \| `warehouse_b` \| `distribution_center` |
| `status` | ENUM | ❌ | `active` | `active` \| `inactive` \| `suspended` |
| `capacity` | INT | ❌ | `500` | Capacité max de colis stockables |
| `manager_id` | INT UNSIGNED | ✅ | NULL | **FK→users** — Responsable de l'agence |
| `created_at` | TIMESTAMP | ❌ | `CURRENT_TIMESTAMP` | Date de création |
| `updated_at` | TIMESTAMP | ❌ | `ON UPDATE` | Dernière modification |

**Index :** `idx_agencies_city`, `idx_agencies_status`  
**FK sortante :** `manager_id` → `users.id` (ON DELETE SET NULL)

---

## 👤 TABLE: `users`

> Table centrale de tous les comptes — 7 rôles dans une seule table.

| Colonne | Type | NULL | Défaut | Description |
|:--------|:-----|:----:|:------:|:------------|
| `id` | INT UNSIGNED | ❌ | AUTO_INCREMENT | **PK** |
| `email` | VARCHAR(150) | ❌ | — | **UNIQUE** — Login |
| `password_hash` | VARCHAR(255) | ❌ | — | Bcrypt hash (cost 10) |
| `first_name` | VARCHAR(80) | ❌ | — | Prénom |
| `last_name` | VARCHAR(80) | ❌ | — | Nom de famille |
| `phone` | VARCHAR(25) | ✅ | NULL | Téléphone mobile |
| `city` | VARCHAR(100) | ✅ | NULL | Ville de résidence |
| `address` | VARCHAR(255) | ✅ | NULL | Adresse complète |
| `user_type` | ENUM | ❌ | `normal_client` | **Rôle** — voir enum ci-dessous |
| `agency_id` | INT UNSIGNED | ✅ | NULL | **FK→agencies** (pour agency/agent/driver/courier) |
| `points` | INT | ❌ | `0` | Points fidélité client |
| `profile_picture` | VARCHAR(500) | ✅ | NULL | URL photo de profil |
| **— Champs B2B (account_client) —** |
| `company_name` | VARCHAR(150) | ✅ | NULL | Raison sociale de l'entreprise |
| `company_rc` | VARCHAR(50) | ✅ | NULL | Numéro Registre de Commerce |
| `company_nif` | VARCHAR(50) | ✅ | NULL | Numéro Identifiant Fiscal |
| `company_phone` | VARCHAR(25) | ✅ | NULL | Téléphone professionnel |
| `credit_limit` | DECIMAL(12,2) | ✅ | `0.00` | Plafond de crédit accordé |
| **— Champs Driver/Courier —** |
| `vehicle_type` | VARCHAR(50) | ✅ | NULL | Type de véhicule (moto, camion…) |
| `vehicle_plate` | VARCHAR(20) | ✅ | NULL | Numéro de plaque |
| `driver_license` | VARCHAR(50) | ✅ | NULL | Numéro de permis |
| `is_available` | TINYINT(1) | ❌ | `0` | Disponible pour mission (`1`=oui) |
| `is_online` | TINYINT(1) | ❌ | `0` | Connecté à l'app en ce moment |
| `latitude` | DECIMAL(10,8) | ✅ | NULL | Dernière position GPS latitude |
| `longitude` | DECIMAL(11,8) | ✅ | NULL | Dernière position GPS longitude |
| `last_location_at` | TIMESTAMP | ✅ | NULL | Horodatage dernière position |
| **— Sécurité —** |
| `is_verified` | TINYINT(1) | ❌ | `0` | Email vérifié (`1`=oui) |
| `email_verified_at` | TIMESTAMP | ✅ | NULL | Date de vérification email |
| `failed_login_attempts` | TINYINT | ❌ | `0` | Compteur tentatives échouées |
| `locked_until` | TIMESTAMP | ✅ | NULL | Fin de blocage (brute force) |
| `last_login_at` | TIMESTAMP | ✅ | NULL | Dernière connexion réussie |
| `status` | ENUM | ❌ | `active` | `active` \| `inactive` \| `suspended` |
| `created_at` | TIMESTAMP | ❌ | `CURRENT_TIMESTAMP` | Date de création |
| `updated_at` | TIMESTAMP | ❌ | `ON UPDATE` | Dernière modification |

**Enum `user_type` :**
```
admin | agency | agency_agent | driver | courier | normal_client | account_client
```

**Index :** `idx_users_email`, `idx_users_type`, `idx_users_agency`, `idx_users_status`  
**FK :** `agency_id` → `agencies.id` (ON DELETE SET NULL)

---

## 🔑 TABLE: `sessions`

> Gestion des tokens JWT actifs et refresh tokens.

| Colonne | Type | NULL | Défaut | Description |
|:--------|:-----|:----:|:------:|:------------|
| `id` | INT UNSIGNED | ❌ | AUTO_INCREMENT | **PK** |
| `user_id` | INT UNSIGNED | ❌ | — | **FK→users** — Propriétaire du token |
| `token_hash` | VARCHAR(255) | ❌ | — | **UNIQUE** — Hash SHA-256 du JWT |
| `refresh_hash` | VARCHAR(255) | ✅ | NULL | **UNIQUE** — Hash du refresh token |
| `ip_address` | VARCHAR(45) | ✅ | NULL | IP de connexion (IPv4/IPv6) |
| `user_agent` | VARCHAR(500) | ✅ | NULL | Navigateur / App mobile |
| `expires_at` | TIMESTAMP | ❌ | — | Date d'expiration du token |
| `created_at` | TIMESTAMP | ❌ | `CURRENT_TIMESTAMP` | Date de création |
| `revoked_at` | TIMESTAMP | ✅ | NULL | Date de révocation (logout) |

**Index :** `idx_sessions_user`, `idx_sessions_expires`  
**FK :** `user_id` → `users.id` (ON DELETE CASCADE)

> **Logique :** Lors du logout, `revoked_at` est renseigné. Un event nettoie les sessions expirées toutes les heures.

---

## 💲 TABLE: `tariffs`

> Grille de prix par route ville→ville et type de service.

| Colonne | Type | NULL | Défaut | Description |
|:--------|:-----|:----:|:------:|:------------|
| `id` | INT UNSIGNED | ❌ | AUTO_INCREMENT | **PK** |
| `name` | VARCHAR(100) | ❌ | — | Libellé ex: `Casablanca → Tanger Standard` |
| `city_from` | VARCHAR(100) | ❌ | — | Ville de départ (ou `LOCAL`) |
| `city_to` | VARCHAR(100) | ❌ | — | Ville de destination (ou `LOCAL`) |
| `service_type` | ENUM | ❌ | `standard` | `standard` \| `express` \| `priority` |
| `base_price` | DECIMAL(10,2) | ❌ | — | Prix de base (DZD) |
| `price_per_kg` | DECIMAL(10,2) | ❌ | `0.00` | Supplément par kg |
| `max_weight_kg` | DECIMAL(8,2) | ❌ | `30.00` | Poids maximum accepté |
| `tax_rate` | DECIMAL(5,2) | ❌ | `20.00` | Taux TVA (%) |
| `is_active` | TINYINT(1) | ❌ | `1` | Tarif actif (`1`=oui) |
| `created_at` | TIMESTAMP | ❌ | `CURRENT_TIMESTAMP` | Date de création |

**Index :** `idx_tariff_route(city_from, city_to)`, `idx_tariff_type`

> **Calcul du prix :** `(base_price + package_weight × price_per_kg) × (1 + tax_rate/100)`

---

## 📦 TABLE: `orders` *(Table centrale)*

> Colis / Envois — contient tout le cycle de vie d'un colis.

| Colonne | Type | NULL | Défaut | Description |
|:--------|:-----|:----:|:------:|:------------|
| `id` | INT UNSIGNED | ❌ | AUTO_INCREMENT | **PK** |
| `tracking_code` | VARCHAR(30) | ❌ | — | **UNIQUE** — Ex: `TIZ-000001` |
| `barcode` | VARCHAR(100) | ✅ | NULL | **UNIQUE** — Code barre scannable |
| **— Acteurs —** |
| `client_id` | INT UNSIGNED | ❌ | — | **FK→users** — Client expéditeur |
| `driver_id` | INT UNSIGNED | ✅ | NULL | **FK→users** — Livreur (ramassage + livraison finale) |
| `courier_id` | INT UNSIGNED | ✅ | NULL | **FK→users** — Chauffeur inter-agences |
| `agency_a_id` | INT UNSIGNED | ✅ | NULL | **FK→agencies** — Agence de départ |
| `agency_b_id` | INT UNSIGNED | ✅ | NULL | **FK→agencies** — Agence de destination |
| **— Expéditeur —** |
| `pickup_address` | VARCHAR(255) | ❌ | — | Adresse d'enlèvement complète |
| `pickup_city` | VARCHAR(100) | ✅ | NULL | Ville d'enlèvement |
| `pickup_latitude` | DECIMAL(10,8) | ✅ | NULL | GPS latitude point d'enlèvement |
| `pickup_longitude` | DECIMAL(11,8) | ✅ | NULL | GPS longitude point d'enlèvement |
| `sender_name` | VARCHAR(150) | ✅ | NULL | Nom de l'expéditeur |
| `sender_phone` | VARCHAR(25) | ✅ | NULL | Téléphone expéditeur |
| **— Destinataire —** |
| `delivery_address` | VARCHAR(255) | ❌ | — | Adresse de livraison complète |
| `delivery_city` | VARCHAR(100) | ✅ | NULL | Ville de livraison |
| `delivery_latitude` | DECIMAL(10,8) | ✅ | NULL | GPS latitude point de livraison |
| `delivery_longitude` | DECIMAL(11,8) | ✅ | NULL | GPS longitude point de livraison |
| `recipient_name` | VARCHAR(150) | ✅ | NULL | Nom du destinataire |
| `recipient_phone` | VARCHAR(25) | ✅ | NULL | Téléphone destinataire |
| **— Colis —** |
| `package_description` | TEXT | ❌ | — | Description du contenu |
| `package_weight` | DECIMAL(8,2) | ✅ | `0.50` | Poids réel en kg |
| `package_type` | ENUM | ❌ | `standard` | `standard\|fragile\|document\|alimentaire\|valeur\|autre` |
| `package_length_cm` | DECIMAL(6,2) | ✅ | NULL | Longueur en cm |
| `package_width_cm` | DECIMAL(6,2) | ✅ | NULL | Largeur en cm |
| `package_height_cm` | DECIMAL(6,2) | ✅ | NULL | Hauteur en cm |
| `declared_value` | DECIMAL(10,2) | ✅ | NULL | Valeur déclarée (pour assurance) |
| `package_photo_url` | VARCHAR(500) | ✅ | NULL | Photo du colis à la création |
| **— Finance —** |
| `delivery_fee` | DECIMAL(10,2) | ❌ | `35.00` | Frais de livraison HT |
| `tax_amount` | DECIMAL(10,2) | ❌ | `0.00` | Montant TVA calculé |
| `cod_amount` | DECIMAL(10,2) | ❌ | `0.00` | Montant à encaisser à la livraison |
| `payment_method` | ENUM | ❌ | `cod` | `cod` \| `prepaid` \| `monthly` \| `free` |
| `payment_status` | ENUM | ❌ | `pending` | `pending` \| `paid` \| `partial` \| `refunded` |
| **— Workflow —** |
| `status` | ENUM | ❌ | `pending` | **12 statuts** — voir tableau workflow |
| `attempt_count` | TINYINT | ❌ | `0` | Nombre de tentatives de livraison |
| `max_attempts` | TINYINT | ❌ | `3` | Maximum de tentatives autorisées |
| **— Rating —** |
| `rating` | TINYINT | ✅ | NULL | Note du client (1 à 5 étoiles) |
| `rating_comment` | TEXT | ✅ | NULL | Commentaire du client |
| **— Notes —** |
| `notes` | TEXT | ✅ | NULL | Notes internes (visibles par staff) |
| `special_instructions` | TEXT | ✅ | NULL | Instructions spéciales de livraison |
| `cancellation_reason` | VARCHAR(255) | ✅ | NULL | Raison d'annulation |
| **— Timestamps Workflow —** |
| `picked_up_at` | TIMESTAMP | ✅ | NULL | Horodatage ramassage confirmé |
| `agency_a_entry_at` | TIMESTAMP | ✅ | NULL | Horodatage entrée agence départ |
| `agency_b_entry_at` | TIMESTAMP | ✅ | NULL | Horodatage entrée agence destination |
| `delivered_at` | TIMESTAMP | ✅ | NULL | Horodatage livraison confirmée |
| `paid_at` | TIMESTAMP | ✅ | NULL | Horodatage paiement validé |
| `cancelled_at` | TIMESTAMP | ✅ | NULL | Horodatage annulation |
| `created_at` | TIMESTAMP | ❌ | `CURRENT_TIMESTAMP` | Date de création de la commande |
| `updated_at` | TIMESTAMP | ❌ | `ON UPDATE` | Dernière modification |

**Index :** `idx_orders_tracking`, `idx_orders_status`, `idx_orders_client`, `idx_orders_driver`, `idx_orders_courier`, `idx_orders_agency_a`, `idx_orders_agency_b`, `idx_orders_created`, **`idx_orders_status_dt(status, created_at)`** ← composite pour dashboards

**Enum `status` workflow :**
```
pending → assigned → picked_up → agency_a_entry → transit_prep
→ inter_agency_transit → agency_b_entry → delivery_assigned
→ delivering → delivered → paid
                         ↘ cancelled (depuis tout statut)
```

---

## 📋 TABLE: `order_events`

> Timeline complète de chaque colis — une ligne par évènement.

| Colonne | Type | NULL | Défaut | Description |
|:--------|:-----|:----:|:------:|:------------|
| `id` | INT UNSIGNED | ❌ | AUTO_INCREMENT | **PK** |
| `order_id` | INT UNSIGNED | ❌ | — | **FK→orders** — Colis concerné |
| `actor_id` | INT UNSIGNED | ✅ | NULL | **FK→users** — Qui a fait l'action |
| `agency_id` | INT UNSIGNED | ✅ | NULL | **FK→agencies** — Agence concernée |
| `event_type` | ENUM | ❌ | — | Type d'évènement (voir enum) |
| `description` | VARCHAR(500) | ❌ | — | Description lisible |
| `latitude` | DECIMAL(10,8) | ✅ | NULL | GPS latitude au moment de l'évènement |
| `longitude` | DECIMAL(11,8) | ✅ | NULL | GPS longitude |
| `location_name` | VARCHAR(255) | ✅ | NULL | Nom du lieu (ex: `Agence Tanger`) |
| `proof_type` | ENUM | ✅ | NULL | `photo` \| `scan` \| `signature` \| `gps` \| `manual` |
| `proof_url` | VARCHAR(500) | ✅ | NULL | URL de la preuve (photo/signature) |
| `metadata` | JSON | ✅ | NULL | Données supplémentaires (flexible) |
| `created_at` | TIMESTAMP | ❌ | `CURRENT_TIMESTAMP` | Horodatage de l'évènement |

**Enum `event_type` :**
```
created | assigned | picked_up | agency_a_scan | transit_prep |
transit_started | agency_b_scan | delivery_assigned | delivering |
delivered | failed | returned | cancelled | note_added | incident
```

**Index :** `idx_events_order`, `idx_events_type`, `idx_events_created`  
**Alimenté automatiquement par :** le trigger `trg_order_status_log`

---

## 🚛 TABLE: `manifests`

> Lots de colis groupés pour le transport inter-agences.

| Colonne | Type | NULL | Défaut | Description |
|:--------|:-----|:----:|:------:|:------------|
| `id` | INT UNSIGNED | ❌ | AUTO_INCREMENT | **PK** |
| `manifest_number` | VARCHAR(30) | ❌ | — | **UNIQUE** — Ex: `MAN-2026-00001` |
| `courier_id` | INT UNSIGNED | ❌ | — | **FK→users** — Chauffeur responsable |
| `origin_agency_id` | INT UNSIGNED | ❌ | — | **FK→agencies** — Agence de départ |
| `destination_agency_id` | INT UNSIGNED | ❌ | — | **FK→agencies** — Agence d'arrivée |
| `created_by` | INT UNSIGNED | ❌ | — | **FK→users** — Agent qui a créé le manifeste |
| `status` | ENUM | ❌ | `pending` | `pending` \| `in_transit` \| `completed` \| `anomaly` |
| `total_orders` | SMALLINT | ❌ | `0` | Nb de colis *(mis à jour par trigger)* |
| `total_weight_kg` | DECIMAL(10,2) | ❌ | `0.00` | Poids total *(mis à jour par trigger)* |
| `vehicle_plate` | VARCHAR(20) | ✅ | NULL | Plaque du véhicule utilisé |
| `departure_at` | TIMESTAMP | ✅ | NULL | Date/heure de départ réel |
| `arrived_at` | TIMESTAMP | ✅ | NULL | Date/heure d'arrivée réelle |
| `estimated_arrival_at` | TIMESTAMP | ✅ | NULL | ETA estimée (pour alertes retard) |
| `manifest_pdf_url` | VARCHAR(500) | ✅ | NULL | URL du PDF signé |
| `notes` | TEXT | ✅ | NULL | Notes du chauffeur ou de l'agent |
| `created_at` | TIMESTAMP | ❌ | `CURRENT_TIMESTAMP` | Date de création |
| `updated_at` | TIMESTAMP | ❌ | `ON UPDATE` | Dernière modification |

---

## 🔗 TABLE: `manifest_orders` *(Table de liaison N:M)*

> Association entre un manifeste et ses colis.

| Colonne | Type | NULL | Description |
|:--------|:-----|:----:|:------------|
| `manifest_id` | INT UNSIGNED | ❌ | **PK + FK→manifests** |
| `order_id` | INT UNSIGNED | ❌ | **PK + FK→orders** |
| `added_at` | TIMESTAMP | ❌ | Horodatage d'ajout au manifeste |

**PK composite :** (`manifest_id`, `order_id`)  
> Ajouter un ordre ici déclenche le trigger `trg_manifest_order_count` qui recalcule `manifests.total_orders` et `total_weight_kg`.

---

## 🧾 TABLE: `delivery_notes`

> Bons de livraison (BL) générés automatiquement au ramassage.

| Colonne | Type | NULL | Défaut | Description |
|:--------|:-----|:----:|:------:|:------------|
| `id` | INT UNSIGNED | ❌ | AUTO_INCREMENT | **PK** |
| `note_number` | VARCHAR(30) | ❌ | — | **UNIQUE** — Ex: `BL-2026-00001` |
| `order_id` | INT UNSIGNED | ❌ | — | **FK→orders** — Colis concerné |
| `client_id` | INT UNSIGNED | ❌ | — | **FK→users** — Client expéditeur |
| `driver_id` | INT UNSIGNED | ❌ | — | **FK→users** — Livreur ayant ramassé |
| `pdf_url` | VARCHAR(500) | ✅ | NULL | URL du PDF du bon de livraison |
| `signed_at` | TIMESTAMP | ✅ | NULL | Date de signature du bon |
| `created_at` | TIMESTAMP | ❌ | `CURRENT_TIMESTAMP` | Date de création |

> **Créé automatiquement** lors du passage au statut `picked_up` (côté applicatif).

---

## 🧾 TABLE: `invoices`

> Factures émises par les agences pour les clients.

| Colonne | Type | NULL | Défaut | Description |
|:--------|:-----|:----:|:------:|:------------|
| `id` | INT UNSIGNED | ❌ | AUTO_INCREMENT | **PK** |
| `invoice_number` | VARCHAR(30) | ❌ | — | **UNIQUE** — Ex: `INV-2026-000001` |
| `invoice_type` | ENUM | ❌ | `single` | `single` \| `monthly` \| `consolidated` |
| `client_id` | INT UNSIGNED | ❌ | — | **FK→users** — Client facturé |
| `agency_id` | INT UNSIGNED | ❌ | — | **FK→agencies** — Agence émettrice |
| `created_by` | INT UNSIGNED | ❌ | — | **FK→users** — Agent ayant créé la facture |
| `period_start` | DATE | ✅ | NULL | Début de période (facturation mensuelle) |
| `period_end` | DATE | ✅ | NULL | Fin de période |
| `subtotal` | DECIMAL(12,2) | ❌ | `0.00` | Montant HT |
| `tax_rate` | DECIMAL(5,2) | ❌ | `20.00` | Taux TVA appliqué (%) |
| `tax_amount` | DECIMAL(12,2) | ❌ | `0.00` | Montant TVA (DZD) |
| `total_amount` | DECIMAL(12,2) | ❌ | `0.00` | Total TTC = subtotal + tax_amount |
| `paid_amount` | DECIMAL(12,2) | ❌ | `0.00` | Montant déjà payé |
| `remaining` | DECIMAL(12,2) | **VIRTUAL** | — | `total_amount - paid_amount` *(calculé)* |
| `payment_method` | ENUM | ✅ | NULL | `cash\|bank_transfer\|ccp\|cheque\|online\|other` |
| `payment_status` | ENUM | ❌ | `draft` | `draft\|sent\|pending\|partial\|paid\|overdue\|cancelled` |
| `due_date` | DATE | ✅ | NULL | Date d'échéance de paiement |
| `pdf_url` | VARCHAR(500) | ✅ | NULL | URL du PDF de la facture |
| `notes` | TEXT | ✅ | NULL | Notes internes |
| `created_at` | TIMESTAMP | ❌ | `CURRENT_TIMESTAMP` | Date de création |
| `updated_at` | TIMESTAMP | ❌ | `ON UPDATE` | Dernière modification |

> **`remaining`** est une colonne **VIRTUAL GENERATED** — jamais stockée, toujours calculée à la volée. Gain de place + cohérence garantie.

---

## 🔗 TABLE: `invoice_orders` *(Liaison N:M)*

> Détail des colis inclus dans une facture.

| Colonne | Type | NULL | Description |
|:--------|:-----|:----:|:------------|
| `invoice_id` | INT UNSIGNED | ❌ | **PK + FK→invoices** |
| `order_id` | INT UNSIGNED | ❌ | **PK + FK→orders** |
| `unit_price` | DECIMAL(10,2) | ❌ | Prix unitaire au moment de la facturation |
| `line_total` | DECIMAL(10,2) | ❌ | Total de la ligne (avec remises éventuelles) |

---

## 💳 TABLE: `payments`

> Tous les encaissements : COD, prépayé, mensuel, remboursement.

| Colonne | Type | NULL | Défaut | Description |
|:--------|:-----|:----:|:------:|:------------|
| `id` | INT UNSIGNED | ❌ | AUTO_INCREMENT | **PK** |
| `order_id` | INT UNSIGNED | ✅ | NULL | **FK→orders** — Colis concerné (si paiement COD) |
| `invoice_id` | INT UNSIGNED | ✅ | NULL | **FK→invoices** — Facture concernée (si mensuel) |
| `collected_by` | INT UNSIGNED | ❌ | — | **FK→users** — Qui a encaissé (livreur/agent) |
| `validated_by` | INT UNSIGNED | ✅ | NULL | **FK→users** — Qui a validé (agent/agence) |
| `payment_type` | ENUM | ❌ | — | `cod` \| `prepaid` \| `monthly` \| `partial` \| `refund` |
| `payment_method` | ENUM | ❌ | `cash` | `cash` \| `bank_transfer` \| `ccp` \| `cheque` \| `online` |
| `amount` | DECIMAL(12,2) | ❌ | — | Montant encaissé (DZD) |
| `currency` | VARCHAR(5) | ❌ | `DZD` | Devise |
| `transaction_id` | VARCHAR(100) | ✅ | NULL | Référence externe ex: `TXN-2026-0001` |
| `proof_url` | VARCHAR(500) | ✅ | NULL | Justificatif (reçu, virement…) |
| `status` | ENUM | ❌ | `pending` | `pending` \| `validated` \| `rejected` \| `refunded` |
| `notes` | TEXT | ✅ | NULL | Remarques |
| `collected_at` | TIMESTAMP | ❌ | `CURRENT_TIMESTAMP` | Horodatage encaissement |
| `validated_at` | TIMESTAMP | ✅ | NULL | Horodatage validation |

> ⚠️ `order_id` et `invoice_id` peuvent être NULL l'un ou l'autre, mais au moins l'un doit être renseigné (contrôle applicatif).

---

## 🚨 TABLE: `incidents`

> Signalement de problèmes sur les colis en cours de transit.

| Colonne | Type | NULL | Défaut | Description |
|:--------|:-----|:----:|:------:|:------------|
| `id` | INT UNSIGNED | ❌ | AUTO_INCREMENT | **PK** |
| `order_id` | INT UNSIGNED | ❌ | — | **FK→orders** — Colis concerné |
| `reported_by` | INT UNSIGNED | ❌ | — | **FK→users** — Qui a signalé |
| `agency_id` | INT UNSIGNED | ✅ | NULL | **FK→agencies** — Agence concernée |
| `incident_type` | ENUM | ❌ | — | `damage\|loss\|refused\|absent_client\|wrong_address\|theft\|delay\|other` |
| `severity` | ENUM | ❌ | `medium` | `low` \| `medium` \| `high` \| `critical` |
| `title` | VARCHAR(200) | ❌ | — | Titre court de l'incident |
| `description` | TEXT | ❌ | — | Description détaillée |
| `photo_urls` | JSON | ✅ | NULL | Tableau d'URLs photos (preuves) |
| `status` | ENUM | ❌ | `open` | `open` \| `investigating` \| `resolved` \| `closed` |
| `resolved_by` | INT UNSIGNED | ✅ | NULL | **FK→users** — Qui a résolu |
| `resolution_note` | TEXT | ✅ | NULL | Explication de la résolution |
| `reported_at` | TIMESTAMP | ❌ | `CURRENT_TIMESTAMP` | Date de signalement |
| `resolved_at` | TIMESTAMP | ✅ | NULL | Date de résolution |

---

## 📡 TABLE: `driver_locations`

> Historique GPS des livreurs et chauffeurs (temps réel).

| Colonne | Type | NULL | Défaut | Description |
|:--------|:-----|:----:|:------:|:------------|
| `id` | INT UNSIGNED | ❌ | AUTO_INCREMENT | **PK** |
| `driver_id` | INT UNSIGNED | ❌ | — | **FK→users** — Livreur ou chauffeur |
| `order_id` | INT UNSIGNED | ✅ | NULL | Colis livré au moment de la position |
| `latitude` | DECIMAL(10,8) | ❌ | — | Latitude GPS |
| `longitude` | DECIMAL(11,8) | ❌ | — | Longitude GPS |
| `speed_kmh` | DECIMAL(5,1) | ✅ | NULL | Vitesse instantanée (km/h) |
| `heading` | DECIMAL(5,1) | ✅ | NULL | Direction (0-360°) |
| `recorded_at` | TIMESTAMP | ❌ | `CURRENT_TIMESTAMP` | Horodatage |

> **Purge recommandée :** lignes datant de plus de 7 jours (EVENT planifié).  
> **Fréquence d'envoi :** toutes les 10 secondes (paramètre `gps_interval_s`).

---

## 🔔 TABLE: `notifications`

> Notifications push pour tous les utilisateurs.

| Colonne | Type | NULL | Défaut | Description |
|:--------|:-----|:----:|:------:|:------------|
| `id` | INT UNSIGNED | ❌ | AUTO_INCREMENT | **PK** |
| `user_id` | INT UNSIGNED | ❌ | — | **FK→users** — Destinataire |
| `type` | VARCHAR(50) | ❌ | — | `order_update\|delivery\|payment\|incident\|new_order` |
| `title` | VARCHAR(200) | ❌ | — | Titre de la notification |
| `message` | TEXT | ❌ | — | Corps du message |
| `order_id` | INT UNSIGNED | ✅ | NULL | **FK→orders** — Colis lié (si applicable) |
| `action_url` | VARCHAR(500) | ✅ | NULL | URL de redirection au clic |
| `is_read` | TINYINT(1) | ❌ | `0` | Lu (`1`) ou non lu (`0`) |
| `read_at` | TIMESTAMP | ✅ | NULL | Horodatage de lecture |
| `created_at` | TIMESTAMP | ❌ | `CURRENT_TIMESTAMP` | Horodatage d'envoi |

**Index composite :** `idx_notif_user_unread(user_id, is_read, created_at)` — optimisé pour `WHERE user_id=X AND is_read=0 ORDER BY created_at DESC`

---

## 🔍 TABLE: `audit_logs`

> Piste d'audit immuable de toutes les actions critiques.

| Colonne | Type | NULL | Défaut | Description |
|:--------|:-----|:----:|:------:|:------------|
| `id` | BIGINT UNSIGNED | ❌ | AUTO_INCREMENT | **PK** (BIGINT pour volume élevé) |
| `user_id` | INT UNSIGNED | ✅ | NULL | **FK→users** — Auteur de l'action |
| `user_type` | VARCHAR(30) | ✅ | NULL | Rôle au moment de l'action |
| `action` | VARCHAR(100) | ❌ | — | ex: `UPDATE_ORDER_STATUS`, `LOGIN` |
| `resource_type` | VARCHAR(50) | ✅ | NULL | ex: `order`, `user`, `invoice` |
| `resource_id` | INT UNSIGNED | ✅ | NULL | ID de la ressource modifiée |
| `old_values` | JSON | ✅ | NULL | Valeurs avant modification |
| `new_values` | JSON | ✅ | NULL | Valeurs après modification |
| `ip_address` | VARCHAR(45) | ✅ | NULL | IP source |
| `user_agent` | VARCHAR(500) | ✅ | NULL | Navigateur / App |
| `success` | TINYINT(1) | ❌ | `1` | Succès (`1`) ou échec (`0`) |
| `error_msg` | VARCHAR(500) | ✅ | NULL | Message d'erreur si échec |
| `created_at` | TIMESTAMP | ❌ | `CURRENT_TIMESTAMP` | Horodatage |

> **Politique de rétention :** 90 jours minimum. Archivage annuel recommandé.

---

## ⚙️ TABLE: `system_settings`

> Paramètres configurables de la plateforme (clé→valeur).

| Colonne | Type | NULL | Défaut | Description |
|:--------|:-----|:----:|:------:|:------------|
| `key` | VARCHAR(100) | ❌ | — | **PK** — Clé unique ex: `tax_rate` |
| `value` | TEXT | ❌ | — | Valeur du paramètre |
| `type` | ENUM | ❌ | `string` | `string` \| `number` \| `boolean` \| `json` |
| `category` | VARCHAR(50) | ❌ | `general` | Catégorie: `general\|payment\|delivery\|security\|tracking` |
| `updated_by` | INT UNSIGNED | ✅ | NULL | **FK→users** — Qui a modifié (admin) |
| `updated_at` | TIMESTAMP | ❌ | `ON UPDATE` | Horodatage |

**Paramètres initiaux :**

| key | value | type | category |
|:----|:------|:----:|:--------:|
| `app_name` | `Tizla Delivery` | string | general |
| `currency` | `DZD` | string | payment |
| `tax_rate` | `20` | number | payment |
| `cod_enabled` | `true` | boolean | payment |
| `max_attempts` | `3` | number | delivery |
| `gps_interval_s` | `10` | number | tracking |
| `session_ttl_h` | `24` | number | security |
| `max_login_fails` | `5` | number | security |

---

## 👁️ Vues Simples — Détail

### `v_orders_full`
Jointure complète colis + client + livreur + chauffeur + agences A et B.  
**Utilisée par :** Admin (liste globale), Agence (filtrage par agency_id).

### `v_active_missions`
Filtre `orders.status IN ('assigned','picked_up','delivery_assigned','delivering')`.  
Inclut `driver.latitude/longitude` pour carte temps réel.  
**Utilisée par :** Dashboard Livreur, carte Admin.

### `v_active_routes`
Filtre `manifests.status = 'in_transit'`.  
Inclut `courier.latitude/longitude` pour trajet inter-agences.  
**Utilisée par :** Dashboard Chauffeur, Admin transport.

### `v_agency_stock`
**GROUP BY agence** → Agrégats de stock par statut.  
Sous-requêtes pour `drivers_online` et `total_staff` évitées grâce aux INDEX.  
**Utilisée par :** Dashboard Agence, tableau de bord Admin.

### `v_driver_stats`
Taux de succès, note moyenne, colis du mois par livreur et chauffeur.  
**Utilisée par :** Page performance Admin, classement.

### `v_client_orders`
Colis d'un client avec bon de livraison joint.  
**Utilisée par :** Dashboard Client, historique envois.

### `v_tracking_public`
Masque les données sensibles (infos payeur, adresses GPS précises).  
Expose: statut, dates clés, agences, dernier évènement.  
**Utilisée par :** Page de tracking public (sans authentification).

### `v_finance_summary`
Agrégats financiers par agence: total facturé, encaissé, en attente, COD pending.  
**Utilisée par :** Module comptabilité Admin et Agence.

### `v_system_alerts`
**UNION 3 sources :**
1. Manifestes en retard (`in_transit` + `arrived_at < NOW()`)
2. Colis bloqués (statut intermédiaire de plus de 48h)
3. Factures en retard (`payment_status pending/sent` + `due_date < CURDATE()`)  
**Utilisée par :** Panneau d'alertes Admin (badge rouge).

---

## 🗃️ Vues Matérialisées — Détail Technique

### Pourquoi ?
MySQL ne supporte pas les vues matérialisées natives.  
Solution : **tables ordinaires** alimentées par des **procédures stockées** appelées par des **EVENT SCHEDULER**.

### `mv_global_kpi` (1 ligne unique, PK=1)
| Colonne | Calcul | Fréquence |
|:--------|:-------|:---------:|
| `total_orders` | COUNT(*) orders | 1 min |
| `orders_today` | DATE(created_at)=CURDATE() | 1 min |
| `delivered_today` | status IN (delivered,paid) + DATE(updated_at) | 1 min |
| `pending_count` | status=pending | 1 min |
| `in_transit_count` | status IN (assigned,picked_up,inter_agency_transit,delivering) | 1 min |
| `delivery_rate_pct` | delivered/total × 100 | 1 min |
| `revenue_today` | SUM(delivery_fee) CURDATE | 1 min |
| `revenue_month` | SUM(delivery_fee) mois courant | 1 min |
| `cod_pending` | SUM(cod_amount) où delivered+payment pending | 1 min |
| `drivers_online` | is_online=1 AND user_type=driver | 1 min |
| `couriers_online` | is_online=1 AND user_type=courier | 1 min |
| `open_incidents` | status IN (open,investigating) | 1 min |

> **Gain :** Dashboard Admin lit **1 ligne** au lieu de scanner 100 000+ colis.

### `mv_agency_kpi` (1 ligne par agence)
Alimentée par `sp_refresh_agency_kpi()` — TRUNCATE + INSERT SELECT depuis `agencies LEFT JOIN orders`.  
Refresh toutes les **5 minutes**.

### `mv_driver_ranking` (1 ligne par livreur/chauffeur)
Alimentée par `sp_refresh_driver_ranking()` + calcul du rang global.  
Refresh toutes les **15 minutes**.

---

## 🔧 Triggers

### `trg_order_status_log`
**AFTER UPDATE ON orders**  
Si `OLD.status <> NEW.status` → INSERT automatique dans `order_events`.  
Garantit que chaque changement de statut est tracé **sans code applicatif**.

### `trg_manifest_order_count`
**AFTER INSERT ON manifest_orders**  
Recalcule `manifests.total_orders` et `manifests.total_weight_kg` automatiquement.

---

## 📈 Stratégie d'Index — Résumé

| Index | Table | Colonnes | Utilisation |
|:------|:------|:---------|:------------|
| `idx_orders_status_dt` | orders | (status, created_at) | Filtres dashboard par statut + période |
| `idx_notif_user_unread` | notifications | (user_id, is_read, created_at) | Badge notifications non lues |
| `idx_gps_recorded` | driver_locations | (recorded_at) | Purge positions anciennes |
| `idx_audit_created` | audit_logs | (created_at) | Rotation logs audit |
| `idx_events_order` | order_events | (order_id) | Timeline tracking d'un colis |
| `idx_tariff_route` | tariffs | (city_from, city_to) | Calcul prix à la création |

---

## 🚀 Guide d'Import phpMyAdmin

```
ORDRE OBLIGATOIRE :
1. tizla_v3_part1_tables.sql    ← 15 tables + clés étrangères + index
2. tizla_v3_part2_views.sql     ← 9 vues simples + 3 tables MV
3. tizla_v3_part3_procs_data.sql ← Procédures + triggers + events + données démo
```

**Comptes de démonstration (mot de passe : `password`) :**

| Email | Rôle | Détail |
|:------|:-----|:-------|
| `admin@tizla.com` | Admin | Accès total |
| `agence.casa@tizla.com` | Agence | Hub Casablanca |
| `agence.tanger@tizla.com` | Agence | Hub Tanger |
| `agent.casa@tizla.com` | Agent d'agence | Casablanca |
| `agent.tanger@tizla.com` | Agent d'agence | Tanger |
| `livreur@tizla.com` | Livreur | Casablanca, disponible |
| `livreur2@tizla.com` | Livreur | Tanger |
| `chauffeur@tizla.com` | Chauffeur | Camion 3T, plaque 24000-A-1 |
| `client@tizla.com` | Client Normal | Hassan Benali |
| `entreprise@tizla.com` | Client en Compte | Idrissi Commerce SARL, crédit 50 000 DZD |
