-- ================================================================
-- SEED DATA EXTRA - POUR TESTS GLOBAUX TIZLA DELIVERY v3.0
-- Ce script génère de larges volumes de données cohérentes pour
-- tester le workflow complet (livreurs, agences, transit, clients)
-- à importer APRES tizla_delivery_COMPLETE.sql
-- ================================================================

USE `tizla_delivery`;

SET FOREIGN_KEY_CHECKS = 0;

-- ----------------------------------------------------------------
-- 1. Ajout de nouvelles Agences (Magasins locaux et centres de distrib)
-- ----------------------------------------------------------------
INSERT IGNORE INTO `agencies` (id, name, code, city, wilaya, address, phone, email, latitude, longitude, agency_type, status, capacity, manager_id) VALUES
(101, 'Tizla Warehouse Ain Sebaa', 'TIZ-CASA-W1', 'Casablanca', 'Grand Casablanca', 'Route Côtière Ain Sebaa', '+213555020101', 'w1.casa@tizla.dz', 33.6001, -7.5301, 'warehouse_a', 'active', 300, NULL),
(102, 'Tizla Distrib Rabat Agdal', 'TIZ-RBA-D1', 'Rabat', 'Rabat-Sale-Kenitra', 'Avenue de France, Agdal', '+213555040101', 'd1.rabat@tizla.dz', 34.0040, -6.8480, 'distribution_center', 'active', 200, NULL),
(103, 'Tizla Warehouse Tanger Sud', 'TIZ-TNG-W1', 'Tanger', 'Tanger-Tetouan', 'Boukhalef, Tanger', '+213555060101', 'w1.tanger@tizla.dz', 35.7200, -5.9000, 'warehouse_b', 'active', 150, NULL);

-- ----------------------------------------------------------------
-- 2. Ajout de Nouveaux Utilisateurs (Mots de passe en clair: '123456')
-- ----------------------------------------------------------------
INSERT IGNORE INTO `users` (id, email, password_hash, first_name, last_name, phone, city, address, user_type, agency_id, company_name, vehicle_type, vehicle_plate, driver_license, is_available, is_online, status, points) VALUES
-- Nouveaux Clients
(11, 'client2@tizla.dz', '123456', 'Samir', 'Fadili', '+213661222001', 'Rabat', 'Hay Riad', 'normal_client', NULL, NULL, NULL, NULL, NULL, 0, 0, 'active', 450),
(12, 'b2b.tech@tizla.dz', '123456', 'Lyes', 'Tech', '+213661222002', 'Casablanca', 'Technopark Casa', 'account_client', NULL, 'Tech Solutions SARL', NULL, NULL, NULL, 0, 0, 'active', 0),
(13, 'client3@tizla.dz', '123456', 'Amina', 'Gharbi', '+213661222003', 'Marrakech', 'Gueliz', 'normal_client', NULL, NULL, NULL, NULL, NULL, 0, 0, 'active', 15),

-- Nouveaux Magasiniers d'agence
(14, 'agent.rabat@tizla.dz', '123456', 'Farid', 'Rbati', '+213661222004', 'Rabat', 'Agdal', 'agency_agent', 8, NULL, NULL, NULL, NULL, 0, 1, 'active', 0),
(15, 'agent.casa2@tizla.dz', '123456', 'Najat', 'Casaouia', '+213661222005', 'Casablanca', 'Ain Sebaa', 'agency_agent', 7, NULL, NULL, NULL, NULL, 0, 1, 'active', 0),

-- Nouveaux Livreurs
(16, 'livreur.rabat@tizla.dz', '123456', 'Tarik', 'Moussa', '+213661222006', 'Rabat', 'Yacoub Mansour', 'driver', 4, NULL, 'Renault Kangoo', '55500-B-1', 'B-998877', 1, 1, 'active', 0),
(17, 'livreur.marrakech@tizla.dz', '123456', 'Anas', 'Bahri', '+213661222007', 'Marrakech', 'Daoudiate', 'driver', 3, NULL, 'Moto 150cc', '44400-A-1', 'A-887766', 1, 1, 'active', 0),
(18, 'livreur.casa2@tizla.dz', '123456', 'Yassir', 'Tazi', '+213661222008', 'Casablanca', 'Oulfa', 'driver', 2, NULL, 'Peugeot Partner', '33300-B-2', 'B-112233', 1, 0, 'active', 0),

-- Nouveaux Transitaires (Chauffeurs inter-agences)
(19, 'transit.sud@tizla.dz', '123456', 'Brahim', 'Routier', '+213661222009', 'Marrakech', 'Sidi Yousef', 'courier', NULL, NULL, 'Camion 5T', '11100-C-4', 'C-445566', 1, 1, 'active', 0),
(20, 'transit.nord@tizla.dz', '123456', 'Jalal', 'Express', '+213661222010', 'Tanger', 'Branes', 'courier', NULL, NULL, 'Fourgon 3.5T', '22200-B-6', 'B-778899', 1, 1, 'active', 0);

-- Assignation des managers pour les nouvelles agences
UPDATE IGNORE `agencies` SET manager_id=15 WHERE id=101;
UPDATE IGNORE `agencies` SET manager_id=14 WHERE id=102;

-- ----------------------------------------------------------------
-- 3. Ajout de multiples colis (Ouvrant divers scenarii de workflow)
-- ----------------------------------------------------------------
INSERT IGNORE INTO `orders`
(id, tracking_code, client_id, driver_id, courier_id, agency_a_id, agency_b_id, pickup_address, pickup_city, delivery_address, delivery_city, recipient_name, package_description, package_weight, package_type, delivery_fee, tax_amount, cod_amount, payment_method, payment_status, status, agency_a_entry_at, agency_b_entry_at, delivered_at, created_at, updated_at)
VALUES
-- Scénario 1: Colis en attente de ramassage (Nouveau)
(21, 'TIZ-000021', 11, NULL, NULL, 4, 2, 'Hay Riad', 'Rabat', 'Sidi Belyout', 'Casablanca', 'Reda Client', 'Livres', 2.0, 'standard', 30.0, 6.0, 0.0, 'prepaid', 'paid', 'pending', NULL, NULL, NULL, '2026-03-01 10:00:00', '2026-03-01 10:00:00'),

-- Scénario 2: Colis ramassé, en direction de l'agence A
(22, 'TIZ-000022', 12, 16, NULL, 4, 3, 'Technopark', 'Rabat', 'Gueliz', 'Marrakech', 'Startup XYZ', 'Matériel IT', 5.5, 'fragile', 45.0, 9.0, 0.0, 'monthly', 'pending', 'picked_up', NULL, NULL, NULL, '2026-03-01 09:00:00', '2026-03-01 11:30:00'),

-- Scénario 3: Colis arrivé à l'agence A (Rabat), prêt pour transit vers Casa
(23, 'TIZ-000023', 11, 16, NULL, 4, 2, 'Hay Riad', 'Rabat', 'Maarif', 'Casablanca', 'Sofia M.', 'Vêtements', 1.2, 'standard', 30.0, 6.0, 250.0, 'cod', 'pending', 'transit_prep', '2026-03-02 08:00:00', NULL, NULL, '2026-03-01 14:00:00', '2026-03-02 08:30:00'),

-- Scénario 4: Colis en transit Inter-Agences (De Casa vers Tanger via Transitaire 20)
(24, 'TIZ-000024', 9, 6, 20, 2, 6, 'Anfa', 'Casablanca', 'Malabata', 'Tanger', 'Hôtel Tanger', 'Échantillons', 3.0, 'document', 55.0, 11.0, 0.0, 'prepaid', 'paid', 'inter_agency_transit', '2026-03-02 10:00:00', NULL, NULL, '2026-03-02 09:00:00', '2026-03-02 18:00:00'),

-- Scénario 5: Colis arrivé à l'agence B (Tanger), prêt à être livré
(25, 'TIZ-000025', 12, 6, 20, 2, 6, 'Ain Sebaa', 'Casablanca', 'Boukhalef', 'Tanger', 'Usine X', 'Pieces', 12.0, 'standard', 80.0, 16.0, 1500.0, 'cod', 'pending', 'agency_b_entry', '2026-03-01 15:00:00', '2026-03-02 12:00:00', NULL, '2026-03-01 09:00:00', '2026-03-02 12:15:00'),

-- Scénario 6: Colis en cours de livraison finale par le Livreur 9 à Tanger
(26, 'TIZ-000026', 11, 8, 20, 4, 6, 'Agdal', 'Rabat', 'Iberia', 'Tanger', 'Client Final', 'Cadeau', 0.5, 'valeur', 40.0, 8.0, 0.0, 'prepaid', 'paid', 'delivering', '2026-03-01 10:00:00', '2026-03-02 09:00:00', NULL, '2026-03-01 08:00:00', '2026-03-03 08:30:00'),

-- Scénario 7: Colis livré avec succès!
(27, 'TIZ-000027', 13, 17, 19, 3, 2, 'Gueliz', 'Marrakech', 'Ain Diab', 'Casablanca', 'Amine B.', 'Artisanat', 4.0, 'fragile', 45.0, 9.0, 450.0, 'cod', 'pending', 'delivered', '2026-02-28 10:00:00', '2026-03-01 10:00:00', '2026-03-02 14:00:00', '2026-02-27 10:00:00', '2026-03-02 14:00:00');

-- ----------------------------------------------------------------
-- 4. Génération de Bordereaux d'Envoi (Manifests Inter-Agences)
-- ----------------------------------------------------------------
INSERT IGNORE INTO `manifests` (id, manifest_number, courier_id, origin_agency_id, destination_agency_id, created_by, status, total_orders, total_weight_kg) VALUES
(101, 'MAN-2026-00101', 20, 2, 6, 2, 'in_transit', 2, 15.0),
(102, 'MAN-2026-00102', 19, 3, 2, 2, 'completed', 1, 4.0);

INSERT IGNORE INTO `manifest_orders` (manifest_id, order_id) VALUES
(101, 24), (101, 25), 
(102, 27);

-- ----------------------------------------------------------------
-- 5. Bons de Livraison (BL) et Historique Évènements (order_events)
-- ----------------------------------------------------------------
INSERT IGNORE INTO `delivery_notes` (id, note_number, order_id, client_id, driver_id, signed_at) VALUES
(102, 'BL-2026-00102', 27, 13, 17, '2026-03-02 14:00:00');

INSERT IGNORE INTO `order_events` (order_id, actor_id, agency_id, event_type, description, created_at) VALUES
(27, 13, NULL, 'created', 'Colis créé par le client en ligne', '2026-02-27 10:00:00'),
(27, 2, 3, 'agency_a_scan', 'Colis reçu à Hub Marrakech', '2026-02-28 10:00:00'),
(27, 19, NULL, 'transit_started', 'Départ vers Hub Casablanca', '2026-02-28 15:00:00'),
(27, 2, 2, 'agency_b_scan', 'Arrivée à Hub Casablanca', '2026-03-01 10:00:00'),
(27, 17, NULL, 'delivering', 'Mis en distribution par Livreur (Anas)', '2026-03-02 09:00:00'),
(27, 17, NULL, 'delivered', 'Colis livré avec succès', '2026-03-02 14:00:00');

-- ----------------------------------------------------------------
-- 6. Génération de Paiements et Factures pour valider la caisse
-- ----------------------------------------------------------------
INSERT IGNORE INTO `payments` (id, order_id, collected_by, payment_type, payment_method, amount, status) VALUES
(101, 27, 17, 'cod', 'cash', 450.00, 'pending');

SET FOREIGN_KEY_CHECKS = 1;
