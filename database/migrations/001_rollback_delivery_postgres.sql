-- ================================================================
-- ROLLBACK POSTGRESQL : TIZLA DELIVERY ("delivery")
-- Suppression dans l'ordre inverse des dépendances
-- ================================================================

BEGIN;

-- 1. Suppression des tables (Ordre inverse)
DROP TABLE IF EXISTS agent_commissions CASCADE;
DROP TABLE IF EXISTS team_members CASCADE;
DROP TABLE IF EXISTS cod_settlements CASCADE;
DROP TABLE IF EXISTS api_integrations CASCADE;
DROP TABLE IF EXISTS return_events CASCADE;
DROP TABLE IF EXISTS return_reasons CASCADE;
DROP TABLE IF EXISTS notifications_log CASCADE;
DROP TABLE IF EXISTS confirmation_attempts CASCADE;
DROP TABLE IF EXISTS incidents CASCADE;
DROP TABLE IF EXISTS invoices CASCADE;
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS delivery_notes CASCADE;
DROP TABLE IF EXISTS manifest_orders CASCADE;
DROP TABLE IF EXISTS manifests CASCADE;
DROP TABLE IF EXISTS order_events CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS agencies CASCADE;

-- 2. Suppression des Types ENUM
DROP TYPE IF EXISTS attempt_result CASCADE;
DROP TYPE IF EXISTS settlement_status CASCADE;
DROP TYPE IF EXISTS payout_cycle CASCADE;
DROP TYPE IF EXISTS return_decision CASCADE;
DROP TYPE IF EXISTS return_category CASCADE;
DROP TYPE IF EXISTS notification_status CASCADE;
DROP TYPE IF EXISTS notification_channel CASCADE;
DROP TYPE IF EXISTS payment_method CASCADE;
DROP TYPE IF EXISTS confirmation_status CASCADE;
DROP TYPE IF EXISTS order_status CASCADE;
DROP TYPE IF EXISTS user_type CASCADE;

COMMIT;
