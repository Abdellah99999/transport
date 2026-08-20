# 📦 Architecture de la Base de Données — Tizla Delivery v3.0

Ce document détaille la structure de la base de données relationnelle pour la plateforme de livraison Tizla Delivery. Il inclut la définition complète des tables, leurs relations, les vues d'optimisation (fines et matérialisées), ainsi que le code SQL (DDL) correspondant.

---

## 🗺️ 1. Vue d'Ensemble

L'architecture s'articule autour des domaines fonctionnels suivants :
1. **Core & Access** : `agencies`, `users`, `sessions`, `system_settings`, `audit_logs`
2. **Opérations (Colis & Transport)** : `orders`, `order_events`, `manifests`, `manifest_orders`
3. **Documents & Facturation** : `delivery_notes`, `invoices`, `invoice_orders`, `tariffs`
4. **Caisse & Paiements** : `payments`
5. **Temps réel & Support** : `incidents`, `driver_locations`, `notifications`

Les clés étrangères assurent une intégrité référentielle stricte (`ON DELETE CASCADE` ou `ON DELETE SET NULL`), tandis que les index composites ont été pensés pour les requêtes répétitives (tableaux de bord, tracking).

---

## 🏗️ 2. Définition des Tables et Relations

### `agencies` (Agences et Hubs)
* **Description** : Points de relais, centres de tri ou hubs logistiques.
* **Relations** : Pointe vers `users` (manager_id).

### `users` (Acteurs du système)
* **Description** : Table centralisée pour les 7 rôles distincts (Admin, Agence, Agent, Livreur, Chauffeur, Client Normal, Client en Compte B2B).
* **Relations** : Pointe vers `agencies` (agency_id).

### `sessions` (Authentification)
* **Description** : Stockage et gestion de la validité des tokens JWT et de raffraichissement (sécurité).

### `tariffs` (Grilles Tarifaires)
* **Description** : Prix d'expédition par trajet (Ville de départ → Ville d'arrivée) et type de service.

### `orders` (Colis / Expéditions)
* **Description** : Table principale de la plateforme gérant tout le cycle de vie du colis (statuts workflow : de `pending` à `delivered` ou `cancelled`).
* **Relations** : 
  - `client_id`, `driver_id`, `courier_id` → `users`
  - `agency_a_id`, `agency_b_id` → `agencies`

### `order_events` (Tracking et Historique)
* **Description** : Timeline immuable et évènements liés à un colis (alimentée via des *Triggers*).
* **Relations** : Liée à `orders`.

### `manifests` et `manifest_orders` (Bordereaux d'Envoi Inter-Agences)
* **Description** : Lots de colis (Manifestes) regroupés pour être transportés d'une agence A à une agence B par un chauffeur. 
* **Relations** : Relation N:M gérée par la table de liaison `manifest_orders` (Bordereaux d’envoi).

### `delivery_notes` (Bons de Livraison - BL)
* **Description** : Documents générés au moment de l'enregistrement du colis pour confirmer la livraison.
* **Relations** : Liée à `orders`, `users` (client et livreur).

### `invoices` et `invoice_orders` (Facturation)
* **Description** : Emission des factures pour le paiement (cash ou en ligne).
* **Relations** : N:M via `invoice_orders` pointant vers les colis facturés.

### `payments` (Paiements)
* **Description** : Transactions en cash, prépayé, COD, etc. Relie la gestion financière au reste des modules.
* **Relations** : Pointe vers `orders` ou `invoices`.

### `incidents`
* **Description** : Signalements pour retards, dommages ou pertes concernant un colis.

### `driver_locations`
* **Description** : Positions GPS remontées toutes les X secondes pour afficher les livreurs sur la carte.

### `notifications`
* **Description** : Notifications temps réel (Push/in-app) pour informer tous les utilisateurs.

### `audit_logs` & `system_settings`
* **Description** : Trace complète de toutes les actions métier & gestion clé-valeur de la configuration de Tizla.

---

## ⚡ 3. Vues (Views) et Vues Matérialisées (Materialized Views)

Pour optimiser les extractions de requêtes fréquentes :

**Vues Standard (Virtuelles) :**
- `v_orders_full` : Requête de jointure master pour lister les détails complets d'un colis.
- `v_active_missions` : Suivi pour livreurs et chauffeurs (statut assigné).
- `v_agency_stock` : Suivi du stock et des performances groupé par agence logistique.
- `v_tracking_public` : Vue avec les PII masquées servant spécifiquement pour la page web de suivi de colis accessible à tous.
- `v_finance_summary` : Agrégats des revenus, impayés et montants COD par hubs.

**Vues Matérialisées (MV - Simies via les Events Schedulers dans MySQL) :**
- `mv_global_kpi` : Alimentée chaque minute pour calculer les métriques globales (CA du jour, ordres totaux).
- `mv_agency_kpi` : Idem mais rafraîchie avec une granularité par agence.

— 

## 📝 4. Code SQL Complet (DDL)

Ci-dessous le script SQL permettant de générer cette architecture, **sans** les insertions de données de tests.

```sql
-- ================================================================
-- TIZLA DELIVERY - SCHEMA DE BASE DE DONNEES MySQL DDL
-- ================================================================

CREATE DATABASE IF NOT EXISTS `tizla_delivery` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `tizla_delivery`;
SET FOREIGN_KEY_CHECKS = 0;

-- -----------------------------------------------------
-- PURGE (Pour éviter les erreurs lors des réimportations)
-- -----------------------------------------------------

DROP TABLE IF EXISTS `audit_logs`, `notifications`, `driver_locations`, 
`payments`, `invoice_orders`, `invoices`, `delivery_notes`, 
`manifest_orders`, `manifests`, `incidents`, `order_events`, `orders`, 
`tariffs`, `system_settings`, `sessions`, `users`, `agencies`, 
`mv_agency_kpi`, `mv_global_kpi`;

-- -----------------------------------------------------
-- 1. ENTITES CORE
-- -----------------------------------------------------

CREATE TABLE IF NOT EXISTS `agencies` (
  `id`           INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `name`         VARCHAR(150)  NOT NULL,
  `code`         VARCHAR(20)   NOT NULL UNIQUE,
  `city`         VARCHAR(100)  NOT NULL,
  `wilaya`       VARCHAR(100)  NULL,
  `address`      VARCHAR(255)  NOT NULL,
  `phone`        VARCHAR(25)   NULL,
  `email`        VARCHAR(150)  NULL,
  `latitude`     DECIMAL(10,8) NULL,
  `longitude`    DECIMAL(11,8) NULL,
  `agency_type`  ENUM('hub','warehouse_a','warehouse_b','distribution_center') NOT NULL DEFAULT 'hub',
  `status`       ENUM('active','inactive','suspended') NOT NULL DEFAULT 'active',
  `capacity`     INT           NOT NULL DEFAULT 500,
  `manager_id`   INT UNSIGNED  NULL,
  `created_at`   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_agencies_city`   (`city`),
  INDEX `idx_agencies_status` (`status`)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `users` (
  `id`                    INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `email`                 VARCHAR(150)  NOT NULL UNIQUE,
  `password_hash`         VARCHAR(255)  NOT NULL,
  `first_name`            VARCHAR(80)   NOT NULL,
  `last_name`             VARCHAR(80)   NOT NULL,
  `phone`                 VARCHAR(25)   NULL,
  `city`                  VARCHAR(100)  NULL,
  `address`               VARCHAR(255)  NULL,
  `user_type`             ENUM('admin','agency','agency_agent','driver','courier','normal_client','account_client') NOT NULL DEFAULT 'normal_client',
  `agency_id`             INT UNSIGNED  NULL,
  `points`                INT           NOT NULL DEFAULT 0,
  `profile_picture`       VARCHAR(500)  NULL,
  `company_name`          VARCHAR(150)  NULL,
  `company_rc`            VARCHAR(50)   NULL,
  `company_nif`           VARCHAR(50)   NULL,
  `company_phone`         VARCHAR(25)   NULL,
  `credit_limit`          DECIMAL(12,2) NULL DEFAULT 0.00,
  `vehicle_type`          VARCHAR(50)   NULL,
  `vehicle_plate`         VARCHAR(20)   NULL,
  `driver_license`        VARCHAR(50)   NULL,
  `is_available`          TINYINT(1)    NOT NULL DEFAULT 0,
  `is_online`             TINYINT(1)    NOT NULL DEFAULT 0,
  `latitude`              DECIMAL(10,8) NULL,
  `longitude`             DECIMAL(11,8) NULL,
  `last_location_at`      TIMESTAMP     NULL,
  `is_verified`           TINYINT(1)    NOT NULL DEFAULT 0,
  `email_verified_at`     TIMESTAMP     NULL,
  `failed_login_attempts` TINYINT       NOT NULL DEFAULT 0,
  `locked_until`          TIMESTAMP     NULL,
  `last_login_at`         TIMESTAMP     NULL,
  `status`                ENUM('active','inactive','suspended') NOT NULL DEFAULT 'active',
  `created_at`            TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`            TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_users_email`  (`email`),
  INDEX `idx_users_type`   (`user_type`),
  INDEX `idx_users_agency` (`agency_id`),
  INDEX `idx_users_status` (`status`),
  CONSTRAINT `fk_users_agency` FOREIGN KEY (`agency_id`) REFERENCES `agencies`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

ALTER TABLE `agencies` ADD CONSTRAINT `fk_agencies_manager` FOREIGN KEY (`manager_id`) REFERENCES `users`(`id`) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS `sessions` (
  `id`           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id`      INT UNSIGNED NOT NULL,
  `token_hash`   VARCHAR(255) NOT NULL UNIQUE,
  `refresh_hash` VARCHAR(255) NULL UNIQUE,
  `ip_address`   VARCHAR(45)  NULL,
  `user_agent`   VARCHAR(500) NULL,
  `expires_at`   TIMESTAMP    NOT NULL,
  `created_at`   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `revoked_at`   TIMESTAMP    NULL,
  PRIMARY KEY (`id`),
  INDEX `idx_sessions_user`    (`user_id`),
  INDEX `idx_sessions_expires` (`expires_at`),
  CONSTRAINT `fk_sessions_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `system_settings` (
  `key`        VARCHAR(100) NOT NULL,
  `value`      TEXT         NOT NULL,
  `type`       ENUM('string','number','boolean','json') NOT NULL DEFAULT 'string',
  `category`   VARCHAR(50)  NOT NULL DEFAULT 'general',
  `updated_by` INT UNSIGNED NULL,
  `updated_at` TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`key`)
) ENGINE=InnoDB;

-- -----------------------------------------------------
-- 2. OPERATIONS & LOGISTIQUE
-- -----------------------------------------------------

CREATE TABLE IF NOT EXISTS `tariffs` (
  `id`            INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `name`          VARCHAR(100)  NOT NULL,
  `city_from`     VARCHAR(100)  NOT NULL,
  `city_to`       VARCHAR(100)  NOT NULL,
  `service_type`  ENUM('standard','express','priority') NOT NULL DEFAULT 'standard',
  `base_price`    DECIMAL(10,2) NOT NULL,
  `price_per_kg`  DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `max_weight_kg` DECIMAL(8,2)  NOT NULL DEFAULT 30.00,
  `tax_rate`      DECIMAL(5,2)  NOT NULL DEFAULT 20.00,
  `is_active`     TINYINT(1)    NOT NULL DEFAULT 1,
  `created_at`    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_tariff_route` (`city_from`,`city_to`),
  INDEX `idx_tariff_type`  (`service_type`)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `orders` (
  `id`                   INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `tracking_code`        VARCHAR(30)   NOT NULL UNIQUE,
  `barcode`              VARCHAR(100)  NULL UNIQUE,
  `client_id`            INT UNSIGNED  NOT NULL,
  `driver_id`            INT UNSIGNED  NULL,
  `courier_id`           INT UNSIGNED  NULL,
  `agency_a_id`          INT UNSIGNED  NULL,
  `agency_b_id`          INT UNSIGNED  NULL,
  `pickup_address`       VARCHAR(255)  NOT NULL,
  `pickup_city`          VARCHAR(100)  NULL,
  `pickup_latitude`      DECIMAL(10,8) NULL,
  `pickup_longitude`     DECIMAL(11,8) NULL,
  `sender_name`          VARCHAR(150)  NULL,
  `sender_phone`         VARCHAR(25)   NULL,
  `delivery_address`     VARCHAR(255)  NOT NULL,
  `delivery_city`        VARCHAR(100)  NULL,
  `delivery_latitude`    DECIMAL(10,8) NULL,
  `delivery_longitude`   DECIMAL(11,8) NULL,
  `recipient_name`       VARCHAR(150)  NULL,
  `recipient_phone`      VARCHAR(25)   NULL,
  `package_description`  TEXT          NOT NULL,
  `package_weight`       DECIMAL(8,2)  NULL DEFAULT 0.50,
  `package_type`         ENUM('standard','fragile','document','alimentaire','valeur','autre') NOT NULL DEFAULT 'standard',
  `package_length_cm`    DECIMAL(6,2)  NULL,
  `package_width_cm`     DECIMAL(6,2)  NULL,
  `package_height_cm`    DECIMAL(6,2)  NULL,
  `declared_value`       DECIMAL(10,2) NULL,
  `package_photo_url`    VARCHAR(500)  NULL,
  `delivery_fee`         DECIMAL(10,2) NOT NULL DEFAULT 35.00,
  `tax_amount`           DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `cod_amount`           DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `payment_method`       ENUM('cod','prepaid','monthly','free') NOT NULL DEFAULT 'cod',
  `payment_status`       ENUM('pending','paid','partial','refunded') NOT NULL DEFAULT 'pending',
  `status`               ENUM('pending','assigned','picked_up','agency_a_entry','transit_prep','inter_agency_transit','agency_b_entry','delivery_assigned','delivering','delivered','paid','cancelled') NOT NULL DEFAULT 'pending',
  `attempt_count`        TINYINT       NOT NULL DEFAULT 0,
  `max_attempts`         TINYINT       NOT NULL DEFAULT 3,
  `rating`               TINYINT       NULL,
  `rating_comment`       TEXT          NULL,
  `notes`                TEXT          NULL,
  `special_instructions` TEXT          NULL,
  `cancellation_reason`  VARCHAR(255)  NULL,
  `picked_up_at`         TIMESTAMP     NULL,
  `agency_a_entry_at`    TIMESTAMP     NULL,
  `agency_b_entry_at`    TIMESTAMP     NULL,
  `delivered_at`         TIMESTAMP     NULL,
  `paid_at`              TIMESTAMP     NULL,
  `cancelled_at`         TIMESTAMP     NULL,
  `created_at`           TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`           TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_orders_tracking`  (`tracking_code`),
  INDEX `idx_orders_status`    (`status`),
  INDEX `idx_orders_client`    (`client_id`),
  INDEX `idx_orders_driver`    (`driver_id`),
  INDEX `idx_orders_courier`   (`courier_id`),
  INDEX `idx_orders_agency_a`  (`agency_a_id`),
  INDEX `idx_orders_agency_b`  (`agency_b_id`),
  INDEX `idx_orders_created`   (`created_at`),
  INDEX `idx_orders_status_dt` (`status`,`created_at`),
  CONSTRAINT `fk_orders_client`   FOREIGN KEY (`client_id`)   REFERENCES `users`(`id`),
  CONSTRAINT `fk_orders_driver`   FOREIGN KEY (`driver_id`)   REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_orders_courier`  FOREIGN KEY (`courier_id`)  REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_orders_agency_a` FOREIGN KEY (`agency_a_id`) REFERENCES `agencies`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_orders_agency_b` FOREIGN KEY (`agency_b_id`) REFERENCES `agencies`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `order_events` (
  `id`            INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `order_id`      INT UNSIGNED  NOT NULL,
  `actor_id`      INT UNSIGNED  NULL,
  `agency_id`     INT UNSIGNED  NULL,
  `event_type`    ENUM('created','assigned','picked_up','agency_a_scan','transit_prep','transit_started','agency_b_scan','delivery_assigned','delivering','delivered','failed','returned','cancelled','note_added','incident') NOT NULL,
  `description`   VARCHAR(500)  NOT NULL,
  `latitude`      DECIMAL(10,8) NULL,
  `longitude`     DECIMAL(11,8) NULL,
  `location_name` VARCHAR(255)  NULL,
  `proof_type`    ENUM('photo','scan','signature','gps','manual') NULL,
  `proof_url`     VARCHAR(500)  NULL,
  `metadata`      JSON          NULL,
  `created_at`    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_events_order`   (`order_id`),
  INDEX `idx_events_created` (`created_at`),
  CONSTRAINT `fk_ev_order`  FOREIGN KEY (`order_id`)  REFERENCES `orders`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ev_actor`  FOREIGN KEY (`actor_id`)  REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_ev_agency` FOREIGN KEY (`agency_id`) REFERENCES `agencies`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `incidents` (
  `id`              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id`        INT UNSIGNED NOT NULL,
  `reported_by`     INT UNSIGNED NOT NULL,
  `agency_id`       INT UNSIGNED NULL,
  `incident_type`   ENUM('damage','loss','refused','absent_client','wrong_address','theft','delay','other') NOT NULL,
  `severity`        ENUM('low','medium','high','critical') NOT NULL DEFAULT 'medium',
  `title`           VARCHAR(200) NOT NULL,
  `description`     TEXT         NOT NULL,
  `photo_urls`      JSON         NULL,
  `status`          ENUM('open','investigating','resolved','closed') NOT NULL DEFAULT 'open',
  `resolved_by`     INT UNSIGNED NULL,
  `resolution_note` TEXT         NULL,
  `reported_at`     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `resolved_at`     TIMESTAMP    NULL,
  PRIMARY KEY (`id`),
  INDEX `idx_incidents_order`  (`order_id`),
  INDEX `idx_incidents_status` (`status`),
  CONSTRAINT `fk_inc_order`    FOREIGN KEY (`order_id`)    REFERENCES `orders`(`id`),
  CONSTRAINT `fk_inc_reporter` FOREIGN KEY (`reported_by`) REFERENCES `users`(`id`),
  CONSTRAINT `fk_inc_resolver` FOREIGN KEY (`resolved_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `manifests` (
  `id`                    INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `manifest_number`       VARCHAR(30)   NOT NULL UNIQUE,
  `courier_id`            INT UNSIGNED  NOT NULL,
  `origin_agency_id`      INT UNSIGNED  NOT NULL,
  `destination_agency_id` INT UNSIGNED  NOT NULL,
  `created_by`            INT UNSIGNED  NOT NULL,
  `status`                ENUM('pending','in_transit','completed','anomaly') NOT NULL DEFAULT 'pending',
  `total_orders`          SMALLINT      NOT NULL DEFAULT 0,
  `total_weight_kg`       DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `vehicle_plate`         VARCHAR(20)   NULL,
  `departure_at`          TIMESTAMP     NULL,
  `arrived_at`            TIMESTAMP     NULL,
  `estimated_arrival_at`  TIMESTAMP     NULL,
  `manifest_pdf_url`      VARCHAR(500)  NULL,
  `notes`                 TEXT          NULL,
  `created_at`            TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`            TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_manifests_status`  (`status`),
  INDEX `idx_manifests_courier` (`courier_id`),
  CONSTRAINT `fk_man_courier` FOREIGN KEY (`courier_id`)            REFERENCES `users`(`id`),
  CONSTRAINT `fk_man_origin`  FOREIGN KEY (`origin_agency_id`)      REFERENCES `agencies`(`id`),
  CONSTRAINT `fk_man_dest`    FOREIGN KEY (`destination_agency_id`) REFERENCES `agencies`(`id`),
  CONSTRAINT `fk_man_creator` FOREIGN KEY (`created_by`)            REFERENCES `users`(`id`)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `manifest_orders` (
  `manifest_id` INT UNSIGNED NOT NULL,
  `order_id`    INT UNSIGNED NOT NULL,
  `added_at`    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`manifest_id`,`order_id`),
  CONSTRAINT `fk_mo_manifest` FOREIGN KEY (`manifest_id`) REFERENCES `manifests`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mo_order`    FOREIGN KEY (`order_id`)    REFERENCES `orders`(`id`)
) ENGINE=InnoDB;

-- -----------------------------------------------------
-- 3. DOCUMENTS, FINANCES & ANALYTIQUE
-- -----------------------------------------------------

CREATE TABLE IF NOT EXISTS `delivery_notes` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `note_number` VARCHAR(30)  NOT NULL UNIQUE,
  `order_id`    INT UNSIGNED NOT NULL UNIQUE,
  `client_id`   INT UNSIGNED NOT NULL,
  `driver_id`   INT UNSIGNED NOT NULL,
  `pdf_url`     VARCHAR(500) NULL,
  `signed_at`   TIMESTAMP    NULL,
  `created_at`  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_dn_order`  FOREIGN KEY (`order_id`)  REFERENCES `orders`(`id`),
  CONSTRAINT `fk_dn_client` FOREIGN KEY (`client_id`) REFERENCES `users`(`id`),
  CONSTRAINT `fk_dn_driver` FOREIGN KEY (`driver_id`) REFERENCES `users`(`id`)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `invoices` (
  `id`             INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `invoice_number` VARCHAR(30)   NOT NULL UNIQUE,
  `invoice_type`   ENUM('single','monthly','consolidated') NOT NULL DEFAULT 'single',
  `client_id`      INT UNSIGNED  NOT NULL,
  `agency_id`      INT UNSIGNED  NOT NULL,
  `created_by`     INT UNSIGNED  NOT NULL,
  `period_start`   DATE          NULL,
  `period_end`     DATE          NULL,
  `subtotal`       DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `tax_rate`       DECIMAL(5,2)  NOT NULL DEFAULT 20.00,
  `tax_amount`     DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `total_amount`   DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `paid_amount`    DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `remaining`      DECIMAL(12,2) GENERATED ALWAYS AS (`total_amount`-`paid_amount`) VIRTUAL,
  `payment_method` ENUM('cash','bank_transfer','ccp','cheque','online','other') NULL,
  `payment_status` ENUM('draft','sent','pending','partial','paid','overdue','cancelled') NOT NULL DEFAULT 'draft',
  `due_date`       DATE          NULL,
  `pdf_url`        VARCHAR(500)  NULL,
  `notes`          TEXT          NULL,
  `created_at`     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_inv_client` (`client_id`),
  INDEX `idx_inv_agency` (`agency_id`),
  INDEX `idx_inv_status` (`payment_status`),
  CONSTRAINT `fk_inv_client`  FOREIGN KEY (`client_id`)  REFERENCES `users`(`id`),
  CONSTRAINT `fk_inv_agency`  FOREIGN KEY (`agency_id`)  REFERENCES `agencies`(`id`),
  CONSTRAINT `fk_inv_creator` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `invoice_orders` (
  `invoice_id` INT UNSIGNED  NOT NULL,
  `order_id`   INT UNSIGNED  NOT NULL,
  `unit_price` DECIMAL(10,2) NOT NULL,
  `line_total` DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (`invoice_id`,`order_id`),
  CONSTRAINT `fk_io_inv`   FOREIGN KEY (`invoice_id`) REFERENCES `invoices`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_io_order` FOREIGN KEY (`order_id`)   REFERENCES `orders`(`id`)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `payments` (
  `id`             INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `order_id`       INT UNSIGNED  NULL,
  `invoice_id`     INT UNSIGNED  NULL,
  `collected_by`   INT UNSIGNED  NOT NULL,
  `validated_by`   INT UNSIGNED  NULL,
  `payment_type`   ENUM('cod','prepaid','monthly','partial','refund') NOT NULL,
  `payment_method` ENUM('cash','bank_transfer','ccp','cheque','online') NOT NULL DEFAULT 'cash',
  `amount`         DECIMAL(12,2) NOT NULL,
  `currency`       VARCHAR(5)    NOT NULL DEFAULT 'DZD',
  `transaction_id` VARCHAR(100)  NULL,
  `proof_url`      VARCHAR(500)  NULL,
  `status`         ENUM('pending','validated','rejected','refunded') NOT NULL DEFAULT 'pending',
  `notes`          TEXT          NULL,
  `collected_at`   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `validated_at`   TIMESTAMP     NULL,
  PRIMARY KEY (`id`),
  INDEX `idx_pay_order`   (`order_id`),
  INDEX `idx_pay_invoice` (`invoice_id`),
  INDEX `idx_pay_status`  (`status`),
  CONSTRAINT `fk_pay_order`     FOREIGN KEY (`order_id`)     REFERENCES `orders`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_pay_invoice`   FOREIGN KEY (`invoice_id`)   REFERENCES `invoices`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_pay_collector` FOREIGN KEY (`collected_by`) REFERENCES `users`(`id`),
  CONSTRAINT `fk_pay_validator` FOREIGN KEY (`validated_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- -----------------------------------------------------
-- 4. TRACKING GPS & ALERTES
-- -----------------------------------------------------

CREATE TABLE IF NOT EXISTS `driver_locations` (
  `id`          INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `driver_id`   INT UNSIGNED  NOT NULL,
  `order_id`    INT UNSIGNED  NULL,
  `latitude`    DECIMAL(10,8) NOT NULL,
  `longitude`   DECIMAL(11,8) NOT NULL,
  `speed_kmh`   DECIMAL(5,1)  NULL,
  `heading`     DECIMAL(5,1)  NULL,
  `recorded_at` TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_gps_driver`   (`driver_id`),
  INDEX `idx_gps_recorded` (`recorded_at`),
  CONSTRAINT `fk_gps_driver` FOREIGN KEY (`driver_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `notifications` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id`    INT UNSIGNED NOT NULL,
  `type`       VARCHAR(50)  NOT NULL,
  `title`      VARCHAR(200) NOT NULL,
  `message`    TEXT         NOT NULL,
  `order_id`   INT UNSIGNED NULL,
  `action_url` VARCHAR(500) NULL,
  `is_read`    TINYINT(1)   NOT NULL DEFAULT 0,
  `read_at`    TIMESTAMP    NULL,
  `created_at` TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_notif_user_unread` (`user_id`,`is_read`,`created_at`),
  CONSTRAINT `fk_notif_user`  FOREIGN KEY (`user_id`)  REFERENCES `users`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_notif_order` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id`            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id`       INT UNSIGNED    NULL,
  `user_type`     VARCHAR(30)     NULL,
  `action`        VARCHAR(100)    NOT NULL,
  `resource_type` VARCHAR(50)     NULL,
  `resource_id`   INT UNSIGNED    NULL,
  `old_values`    JSON            NULL,
  `new_values`    JSON            NULL,
  `ip_address`    VARCHAR(45)     NULL,
  `user_agent`    VARCHAR(500)    NULL,
  `success`       TINYINT(1)      NOT NULL DEFAULT 1,
  `error_msg`     VARCHAR(500)    NULL,
  `created_at`    TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_audit_user`     (`user_id`),
  INDEX `idx_audit_action`   (`action`),
  INDEX `idx_audit_resource` (`resource_type`,`resource_id`),
  INDEX `idx_audit_created`  (`created_at`)
) ENGINE=InnoDB;

-- -----------------------------------------------------
-- 5. VUES MATÉRIALISEES ET VIEWS
-- -----------------------------------------------------

CREATE OR REPLACE VIEW `v_orders_full` AS
SELECT o.*,
  CONCAT(c.first_name,' ',c.last_name) AS client_name,
  c.phone AS client_phone,c.email AS client_email,c.user_type AS client_type,c.company_name,
  CONCAT(d.first_name,' ',d.last_name) AS driver_name,d.phone AS driver_phone,
  CONCAT(cr.first_name,' ',cr.last_name) AS courier_name,cr.phone AS courier_phone,cr.vehicle_plate,
  ag_a.name AS agency_a_name,ag_a.city AS agency_a_city,
  ag_b.name AS agency_b_name,ag_b.city AS agency_b_city
FROM `orders` o
INNER JOIN `users` c ON c.id=o.client_id
LEFT  JOIN `users` d ON d.id=o.driver_id
LEFT  JOIN `users` cr ON cr.id=o.courier_id
LEFT  JOIN `agencies` ag_a ON ag_a.id=o.agency_a_id
LEFT  JOIN `agencies` ag_b ON ag_b.id=o.agency_b_id;

CREATE OR REPLACE VIEW `v_tracking_public` AS
SELECT o.tracking_code,o.status,o.package_type,o.delivery_city,o.created_at AS order_date,
  o.picked_up_at,o.agency_b_entry_at,o.delivered_at,
  ag_a.name AS origin_agency,ag_a.city AS origin_city,
  ag_b.name AS dest_agency,ag_b.city AS dest_city,
  (SELECT ev.description FROM `order_events` ev WHERE ev.order_id=o.id ORDER BY ev.created_at DESC LIMIT 1) AS last_event,
  (SELECT ev.created_at FROM `order_events` ev WHERE ev.order_id=o.id ORDER BY ev.created_at DESC LIMIT 1) AS last_event_at
FROM `orders` o
LEFT JOIN `agencies` ag_a ON ag_a.id=o.agency_a_id
LEFT JOIN `agencies` ag_b ON ag_b.id=o.agency_b_id;

CREATE TABLE IF NOT EXISTS `mv_global_kpi` (
  `id` TINYINT NOT NULL DEFAULT 1,
  `total_orders` INT NOT NULL DEFAULT 0,
  `orders_today` INT NOT NULL DEFAULT 0,
  `delivered_today` INT NOT NULL DEFAULT 0,
  `pending_count` INT NOT NULL DEFAULT 0,
  `in_transit_count` INT NOT NULL DEFAULT 0,
  `delivery_rate_pct` DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  `revenue_today` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `revenue_month` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `cod_pending` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `drivers_online` INT NOT NULL DEFAULT 0,
  `couriers_online` INT NOT NULL DEFAULT 0,
  `open_incidents` INT NOT NULL DEFAULT 0,
  `total_agencies` INT NOT NULL DEFAULT 0,
  `refreshed_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `mv_agency_kpi` (
  `agency_id` INT UNSIGNED NOT NULL,
  `agency_name` VARCHAR(150) NOT NULL,
  `city` VARCHAR(100) NOT NULL,
  `total_orders` INT NOT NULL DEFAULT 0,
  `orders_delivered` INT NOT NULL DEFAULT 0,
  `delivery_rate_pct` DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  `revenue_total` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `active_drivers` INT NOT NULL DEFAULT 0,
  `refreshed_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`agency_id`)
) ENGINE=InnoDB;

-- -----------------------------------------------------
-- 6. TRIGGERS
-- -----------------------------------------------------

DELIMITER $$

CREATE TRIGGER IF NOT EXISTS `trg_order_status_log`
AFTER UPDATE ON `orders` FOR EACH ROW
BEGIN
  IF OLD.status <> NEW.status THEN
    INSERT INTO `order_events`(order_id,event_type,description,created_at)
    VALUES(NEW.id,
      CASE NEW.status
        WHEN 'assigned'             THEN 'assigned'
        WHEN 'picked_up'            THEN 'picked_up'
        WHEN 'agency_a_entry'       THEN 'agency_a_scan'
        WHEN 'transit_prep'         THEN 'transit_prep'
        WHEN 'inter_agency_transit' THEN 'transit_started'
        WHEN 'agency_b_entry'       THEN 'agency_b_scan'
        WHEN 'delivery_assigned'    THEN 'delivery_assigned'
        WHEN 'delivering'           THEN 'delivering'
        WHEN 'delivered'            THEN 'delivered'
        WHEN 'cancelled'            THEN 'cancelled'
        ELSE 'note_added'
      END,
      CONCAT('Statut: [',OLD.status,'] -> [',NEW.status,']'),
      NOW());
  END IF;
END$$

CREATE TRIGGER IF NOT EXISTS `trg_manifest_order_count`
AFTER INSERT ON `manifest_orders` FOR EACH ROW
BEGIN
  UPDATE `manifests` SET
    total_orders    = (SELECT COUNT(*) FROM manifest_orders WHERE manifest_id=NEW.manifest_id),
    total_weight_kg = (SELECT COALESCE(SUM(o.package_weight),0)
                       FROM manifest_orders mo INNER JOIN orders o ON o.id=mo.order_id
                       WHERE mo.manifest_id=NEW.manifest_id)
  WHERE id=NEW.manifest_id;
END$$

DELIMITER ;

SET FOREIGN_KEY_CHECKS = 1;
```
