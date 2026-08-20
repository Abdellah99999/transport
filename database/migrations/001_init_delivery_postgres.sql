-- ================================================================
-- MIGRATION POSTGRESQL 15+ : TIZLA DELIVERY ("delivery")
-- Lot 1, 2 & 3 avec séparation des statuts & corrections validées
-- ================================================================

BEGIN;

-- ============================================
-- 1. TYPES ENUM NATIFS (Création sécurisée)
-- ============================================
DO $$ BEGIN
    CREATE TYPE user_type AS ENUM ('client', 'driver', 'agency', 'transporter', 'admin', 'super_admin');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE order_status AS ENUM (
        'pending',
        'assigned',
        'picked_up',
        'agency_a_entry',
        'transit_prep',
        'inter_agency_transit',
        'agency_b_entry',
        'delivery_assigned',
        'delivering',
        'delivered',
        'returned',
        'fail'
    );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE confirmation_status AS ENUM (
        'pending_confirmation',
        'awaiting_confirmation',
        'to_recall',
        'confirmed',
        'cancelled_by_customer'
    );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE payment_method AS ENUM ('cash', 'prepaid', 'monthly');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE notification_channel AS ENUM ('sms', 'whatsapp', 'email');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE notification_status AS ENUM ('queued', 'sent', 'delivered', 'failed');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE return_category AS ENUM ('client', 'address', 'package', 'logistics');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE return_decision AS ENUM ('reschedule', 'return_hub', 'return_to_sender', 'refund');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE payout_cycle AS ENUM ('daily_j1', 'daily_j2', 'weekly', 'monthly');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE settlement_status AS ENUM ('pending', 'processing', 'paid');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE attempt_result AS ENUM ('no_answer', 'confirmed', 'rescheduled', 'refused', 'wrong_number');
EXCEPTION WHEN duplicate_object THEN null; END $$;


-- ============================================
-- 2. ENTITÉS CORE & LOGISTIQUE
-- ============================================

-- Table des agences et hubs
CREATE TABLE IF NOT EXISTS agencies (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  code VARCHAR(20) UNIQUE NOT NULL,
  city VARCHAR(100) NOT NULL,
  wilaya VARCHAR(100) NOT NULL,
  address TEXT,
  latitude DECIMAL(10,7),
  longitude DECIMAL(10,7),
  capacity INT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Table des utilisateurs (multi-rôles avec conformité CNDP)
CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(150),
  phone VARCHAR(20),
  user_type user_type NOT NULL,
  agency_id BIGINT REFERENCES agencies(id) ON DELETE SET NULL,
  points INT DEFAULT 0,
  status VARCHAR(20) DEFAULT 'active',
  cnie VARCHAR(20),
  bank_rib VARCHAR(24),
  consent_marketing BOOLEAN DEFAULT FALSE,
  consent_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_users_type ON users(user_type);
CREATE INDEX IF NOT EXISTS idx_users_agency ON users(agency_id);

-- Table des commandes / colis (avec confirmation_status séparé)
CREATE TABLE IF NOT EXISTS orders (
  id BIGSERIAL PRIMARY KEY,
  tracking_code VARCHAR(30) UNIQUE NOT NULL,
  client_id BIGINT NOT NULL REFERENCES users(id),
  driver_id BIGINT REFERENCES users(id),
  courier_id BIGINT REFERENCES users(id),
  agency_a_id BIGINT REFERENCES agencies(id),
  agency_b_id BIGINT REFERENCES agencies(id),
  pickup_address TEXT NOT NULL,
  delivery_address TEXT NOT NULL,
  recipient_name VARCHAR(150) NOT NULL,
  recipient_phone VARCHAR(20) NOT NULL,
  cod_amount DECIMAL(10,2) DEFAULT 0,
  delivery_fee DECIMAL(10,2) DEFAULT 0,
  weight_kg DECIMAL(6,2),
  status order_status DEFAULT 'pending',
  confirmation_status confirmation_status DEFAULT 'pending_confirmation',
  confirmation_attempt_count INT DEFAULT 0,
  payment_method payment_method DEFAULT 'cash',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_orders_tracking ON orders(tracking_code);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_confirmation ON orders(confirmation_status);
CREATE INDEX IF NOT EXISTS idx_orders_client ON orders(client_id);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);

-- Événements et audit trail des colis
CREATE TABLE IF NOT EXISTS order_events (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  event_type VARCHAR(50) NOT NULL,
  actor_id BIGINT REFERENCES users(id),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_order_events_order ON order_events(order_id);

-- Bordereaux de transfert inter-agences (Manifestes)
CREATE TABLE IF NOT EXISTS manifests (
  id BIGSERIAL PRIMARY KEY,
  manifest_number VARCHAR(30) UNIQUE NOT NULL,
  origin_agency_id BIGINT NOT NULL REFERENCES agencies(id),
  destination_agency_id BIGINT NOT NULL REFERENCES agencies(id),
  transporter_id BIGINT REFERENCES users(id),
  status VARCHAR(30) DEFAULT 'prepared',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS manifest_orders (
  id BIGSERIAL PRIMARY KEY,
  manifest_id BIGINT NOT NULL REFERENCES manifests(id) ON DELETE CASCADE,
  order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  UNIQUE(manifest_id, order_id)
);

-- Bons de Livraison (BL) avec QR et signature
CREATE TABLE IF NOT EXISTS delivery_notes (
  id BIGSERIAL PRIMARY KEY,
  bl_number VARCHAR(30) UNIQUE NOT NULL,
  order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  qr_code_data TEXT,
  signature_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Paiements et encaissements COD
CREATE TABLE IF NOT EXISTS payments (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES orders(id),
  amount DECIMAL(10,2) NOT NULL,
  method payment_method NOT NULL,
  status VARCHAR(20) DEFAULT 'pending',
  collected_by BIGINT REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Factures clients / entreprises
CREATE TABLE IF NOT EXISTS invoices (
  id BIGSERIAL PRIMARY KEY,
  client_id BIGINT NOT NULL REFERENCES users(id),
  invoice_number VARCHAR(30) UNIQUE NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  status VARCHAR(20) DEFAULT 'unpaid',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Incidents opérationnels
CREATE TABLE IF NOT EXISTS incidents (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES orders(id),
  reported_by BIGINT REFERENCES users(id),
  description TEXT NOT NULL,
  status VARCHAR(20) DEFAULT 'open',
  created_at TIMESTAMPTZ DEFAULT now()
);


-- ============================================
-- 3. LOT 1 : CONFIRMATION, NOTIFICATIONS, RETOURS
-- ============================================

-- Tentatives individuelles d'appel de confirmation
CREATE TABLE IF NOT EXISTS confirmation_attempts (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  agent_id BIGINT REFERENCES users(id),
  attempted_at TIMESTAMPTZ DEFAULT now(),
  result attempt_result NOT NULL,
  notes TEXT
);
CREATE INDEX IF NOT EXISTS idx_confirmation_attempts_order ON confirmation_attempts(order_id);

-- Journal d'envoi des notifications (SMS, WhatsApp, Email)
CREATE TABLE IF NOT EXISTS notifications_log (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT REFERENCES orders(id) ON DELETE SET NULL,
  recipient VARCHAR(50) NOT NULL,
  channel notification_channel NOT NULL,
  event_trigger VARCHAR(50) NOT NULL,
  content TEXT NOT NULL,
  status notification_status DEFAULT 'sent',
  provider_msg_id VARCHAR(100),
  error_message VARCHAR(255),
  consent_type VARCHAR(30),
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notifications_order ON notifications_log(order_id);

-- Motifs codifiés de retours
CREATE TABLE IF NOT EXISTS return_reasons (
  id BIGSERIAL PRIMARY KEY,
  code VARCHAR(50) UNIQUE NOT NULL,
  label_fr VARCHAR(100) NOT NULL,
  label_ar VARCHAR(100) NOT NULL,
  category return_category NOT NULL
);

-- Historique et décisions de retours
CREATE TABLE IF NOT EXISTS return_events (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  reason_code VARCHAR(50) NOT NULL REFERENCES return_reasons(code),
  reported_by BIGINT REFERENCES users(id),
  validated_by BIGINT REFERENCES users(id),
  decision return_decision NOT NULL,
  return_fee DECIMAL(10,2) DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_return_events_order ON return_events(order_id);


-- ============================================
-- 4. LOT 2 : E-COMMERCE & REVERSEMENTS COD
-- ============================================

-- Clés API et secrets HMAC pour boutiques marchandes
CREATE TABLE IF NOT EXISTS api_integrations (
  id BIGSERIAL PRIMARY KEY,
  client_id BIGINT NOT NULL REFERENCES users(id),
  platform VARCHAR(30) NOT NULL,
  api_key VARCHAR(100) UNIQUE NOT NULL,
  webhook_secret VARCHAR(255) NOT NULL,
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Bordereaux de reversement COD & RIB 24
CREATE TABLE IF NOT EXISTS cod_settlements (
  id BIGSERIAL PRIMARY KEY,
  settlement_number VARCHAR(50) UNIQUE NOT NULL,
  client_id BIGINT NOT NULL REFERENCES users(id),
  total_cod_collected DECIMAL(10,2) NOT NULL,
  total_delivery_fees DECIMAL(10,2) NOT NULL,
  net_amount_due DECIMAL(10,2) NOT NULL,
  payout_cycle payout_cycle DEFAULT 'daily_j2',
  bank_rib VARCHAR(24) NOT NULL,
  status settlement_status DEFAULT 'pending',
  payment_reference VARCHAR(100),
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_settlements_client ON cod_settlements(client_id);


-- ============================================
-- 5. LOT 3 : ÉQUIPE & COMMISSIONS AGENTS
-- ============================================

-- Membres d'équipe et sous-rôles
CREATE TABLE IF NOT EXISTS team_members (
  id BIGSERIAL PRIMARY KEY,
  owner_id BIGINT NOT NULL REFERENCES users(id),
  member_id BIGINT NOT NULL REFERENCES users(id),
  role VARCHAR(30) NOT NULL,
  commission_per_order DECIMAL(10,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(owner_id, member_id)
);

-- Commissions d'agents (conditionnées à 'delivered')
CREATE TABLE IF NOT EXISTS agent_commissions (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES orders(id),
  agent_id BIGINT NOT NULL REFERENCES users(id),
  amount DECIMAL(10,2) NOT NULL,
  status VARCHAR(20) DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT now()
);


-- ============================================
-- 6. DONNÉES DE RÉFÉRENCE (Seed Initial)
-- ============================================
INSERT INTO return_reasons (code, label_fr, label_ar, category) VALUES
('refus_client', 'Refus du client', 'رفض العميل', 'client'),
('injoignable', 'Client injoignable', 'تعذر الاتصال بالعميل', 'client'),
('adresse_incorrecte', 'Adresse incorrecte', 'عنوان غير صحيح', 'address'),
('colis_endommage', 'Colis endommagé', 'الطرد تالف', 'package'),
('autre', 'Autre motif', 'سبب آخر', 'logistics')
ON CONFLICT (code) DO NOTHING;

COMMIT;
