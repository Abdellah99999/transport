-- ================================================================
-- TIZLA DELIVERY v3.0 - FICHIER SQL UNIQUE COMPLET
-- Toutes les tables, vues, procédures, triggers et données
-- MySQL 8.0+ | phpMyAdmin | Charset: utf8mb4
-- ================================================================

CREATE DATABASE IF NOT EXISTS `tizla_delivery`
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `tizla_delivery`;
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ================================================================
-- PURGE (Pour éviter les erreurs Duplicate Key lors de la réimportation)
-- ================================================================

DROP TABLE IF EXISTS `audit_logs`, `notifications`, `driver_locations`, 
`payments`, `invoice_orders`, `invoices`, `delivery_notes`, 
`manifest_orders`, `manifests`, `incidents`, `order_events`, `orders`, 
`tariffs`, `system_settings`, `sessions`, `users`, `agencies`, 
`mv_agency_kpi`, `mv_global_kpi`;

-- ================================================================
-- TABLES
-- ================================================================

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE `agencies`
  ADD CONSTRAINT `fk_agencies_manager` FOREIGN KEY (`manager_id`) REFERENCES `users`(`id`) ON DELETE SET NULL;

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `manifest_orders` (
  `manifest_id` INT UNSIGNED NOT NULL,
  `order_id`    INT UNSIGNED NOT NULL,
  `added_at`    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`manifest_id`,`order_id`),
  CONSTRAINT `fk_mo_manifest` FOREIGN KEY (`manifest_id`) REFERENCES `manifests`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mo_order`    FOREIGN KEY (`order_id`)    REFERENCES `orders`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `invoice_orders` (
  `invoice_id` INT UNSIGNED  NOT NULL,
  `order_id`   INT UNSIGNED  NOT NULL,
  `unit_price` DECIMAL(10,2) NOT NULL,
  `line_total` DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (`invoice_id`,`order_id`),
  CONSTRAINT `fk_io_inv`   FOREIGN KEY (`invoice_id`) REFERENCES `invoices`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_io_order` FOREIGN KEY (`order_id`)   REFERENCES `orders`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `system_settings` (
  `key`        VARCHAR(100) NOT NULL,
  `value`      TEXT         NOT NULL,
  `type`       ENUM('string','number','boolean','json') NOT NULL DEFAULT 'string',
  `category`   VARCHAR(50)  NOT NULL DEFAULT 'general',
  `updated_by` INT UNSIGNED NULL,
  `updated_at` TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ================================================================
-- VUES SIMPLES
-- ================================================================

CREATE OR REPLACE VIEW `v_orders_full` AS
SELECT o.id,o.tracking_code,o.barcode,o.status,o.payment_method,o.payment_status,
  o.delivery_fee,o.tax_amount,o.cod_amount,o.package_type,o.package_weight,o.declared_value,
  o.pickup_address,o.pickup_city,o.delivery_address,o.delivery_city,
  o.recipient_name,o.recipient_phone,o.sender_name,o.sender_phone,
  o.package_description,o.notes,o.rating,o.attempt_count,
  o.picked_up_at,o.agency_a_entry_at,o.agency_b_entry_at,o.delivered_at,o.paid_at,o.cancelled_at,
  o.created_at,o.updated_at,
  CONCAT(c.first_name,' ',c.last_name) AS client_name,
  c.phone AS client_phone,c.email AS client_email,c.user_type AS client_type,c.company_name,
  CONCAT(d.first_name,' ',d.last_name) AS driver_name,d.phone AS driver_phone,
  d.is_available AS driver_available,d.is_online AS driver_online,
  CONCAT(cr.first_name,' ',cr.last_name) AS courier_name,cr.phone AS courier_phone,cr.vehicle_plate,
  ag_a.name AS agency_a_name,ag_a.city AS agency_a_city,
  ag_b.name AS agency_b_name,ag_b.city AS agency_b_city
FROM `orders` o
INNER JOIN `users` c ON c.id=o.client_id
LEFT  JOIN `users` d ON d.id=o.driver_id
LEFT  JOIN `users` cr ON cr.id=o.courier_id
LEFT  JOIN `agencies` ag_a ON ag_a.id=o.agency_a_id
LEFT  JOIN `agencies` ag_b ON ag_b.id=o.agency_b_id;

CREATE OR REPLACE VIEW `v_active_missions` AS
SELECT o.id AS order_id,o.tracking_code,o.status,o.cod_amount,
  o.pickup_address,o.pickup_city,o.delivery_address,o.delivery_city,
  o.recipient_name,o.recipient_phone,o.package_type,o.package_weight,
  CONCAT(d.first_name,' ',d.last_name) AS driver_name,d.phone AS driver_phone,
  d.latitude AS driver_lat,d.longitude AS driver_lng,d.is_online,d.is_available,d.agency_id
FROM `orders` o
INNER JOIN `users` d ON d.id=o.driver_id
WHERE o.status IN ('assigned','picked_up','delivery_assigned','delivering');

CREATE OR REPLACE VIEW `v_agency_stock` AS
SELECT ag.id AS agency_id,ag.name AS agency_name,ag.city,
  COUNT(CASE WHEN o.status='pending'          AND o.agency_a_id=ag.id THEN 1 END) AS pending_pickup,
  COUNT(CASE WHEN o.status='agency_a_entry'   AND o.agency_a_id=ag.id THEN 1 END) AS stock_entry,
  COUNT(CASE WHEN o.status='transit_prep'     AND o.agency_a_id=ag.id THEN 1 END) AS ready_transit,
  COUNT(CASE WHEN o.status='agency_b_entry'   AND o.agency_b_id=ag.id THEN 1 END) AS stock_received,
  COUNT(CASE WHEN o.status='delivery_assigned'AND o.agency_b_id=ag.id THEN 1 END) AS out_delivery,
  COUNT(CASE WHEN o.status IN('delivered','paid') AND DATE(o.delivered_at)=CURDATE() THEN 1 END) AS delivered_today,
  COUNT(CASE WHEN DATE(o.created_at)=CURDATE() AND o.agency_a_id=ag.id THEN 1 END) AS orders_today,
  COALESCE(SUM(CASE WHEN DATE(o.created_at)=CURDATE() AND o.agency_a_id=ag.id THEN o.delivery_fee END),0) AS revenue_today
FROM `agencies` ag
LEFT JOIN `orders` o ON (o.agency_a_id=ag.id OR o.agency_b_id=ag.id)
GROUP BY ag.id,ag.name,ag.city;

CREATE OR REPLACE VIEW `v_client_orders` AS
SELECT o.id,o.tracking_code,o.status,o.delivery_fee,o.payment_status,
  o.pickup_address,o.pickup_city,o.delivery_address,o.delivery_city,
  o.recipient_name,o.recipient_phone,o.package_description,o.package_type,o.package_weight,
  o.rating,o.created_at,o.delivered_at,
  dn.note_number AS bl_number,dn.pdf_url AS bl_pdf,
  u.id AS client_id,CONCAT(u.first_name,' ',u.last_name) AS client_name,
  u.user_type,u.company_name
FROM `orders` o
INNER JOIN `users` u ON u.id=o.client_id
LEFT  JOIN `delivery_notes` dn ON dn.order_id=o.id;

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

CREATE OR REPLACE VIEW `v_finance_summary` AS
SELECT ag.id AS agency_id,ag.name,ag.city,
  COUNT(DISTINCT inv.id) AS total_invoices,
  COALESCE(SUM(inv.total_amount),0) AS total_billed,
  COALESCE(SUM(inv.paid_amount),0)  AS total_collected,
  COALESCE(SUM(inv.total_amount-inv.paid_amount),0) AS outstanding
FROM `agencies` ag
LEFT JOIN `invoices` inv ON inv.agency_id=ag.id
GROUP BY ag.id,ag.name,ag.city;

-- ================================================================
-- VUES MATERIALISEES (tables + events)
-- ================================================================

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO `mv_global_kpi` (`id`) VALUES (1) ON DUPLICATE KEY UPDATE `id`=1;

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ================================================================
-- PROCEDURES STOCKEES
-- ================================================================
DELIMITER $$

CREATE PROCEDURE IF NOT EXISTS `sp_refresh_global_kpi`()
BEGIN
  UPDATE `mv_global_kpi` SET
    total_orders      = (SELECT COUNT(*) FROM `orders`),
    orders_today      = (SELECT COUNT(*) FROM `orders` WHERE DATE(created_at)=CURDATE()),
    delivered_today   = (SELECT COUNT(*) FROM `orders` WHERE status IN ('delivered','paid') AND DATE(updated_at)=CURDATE()),
    pending_count     = (SELECT COUNT(*) FROM `orders` WHERE status='pending'),
    in_transit_count  = (SELECT COUNT(*) FROM `orders` WHERE status IN ('assigned','picked_up','inter_agency_transit','delivering')),
    delivery_rate_pct = ROUND((SELECT COUNT(*) FROM `orders` WHERE status IN ('delivered','paid'))*100.0/NULLIF((SELECT COUNT(*) FROM `orders`),0),2),
    revenue_today     = COALESCE((SELECT SUM(delivery_fee) FROM `orders` WHERE DATE(created_at)=CURDATE()),0),
    revenue_month     = COALESCE((SELECT SUM(delivery_fee) FROM `orders` WHERE MONTH(created_at)=MONTH(CURDATE()) AND YEAR(created_at)=YEAR(CURDATE())),0),
    cod_pending       = COALESCE((SELECT SUM(cod_amount) FROM `orders` WHERE payment_method='cod' AND payment_status='pending' AND status='delivered'),0),
    drivers_online    = (SELECT COUNT(*) FROM `users` WHERE is_online=1 AND user_type='driver'),
    couriers_online   = (SELECT COUNT(*) FROM `users` WHERE is_online=1 AND user_type='courier'),
    open_incidents    = (SELECT COUNT(*) FROM `incidents` WHERE status IN ('open','investigating')),
    total_agencies    = (SELECT COUNT(*) FROM `agencies` WHERE status='active'),
    refreshed_at      = NOW()
  WHERE id=1;
END$$

DELIMITER ;

-- ================================================================
-- TRIGGERS
-- ================================================================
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

-- ================================================================
-- EVENT SCHEDULER
-- IMPORTANT : SET GLOBAL ne peut PAS etre execute via phpMyAdmin.
-- Activez l'event scheduler depuis MySQL CLI ou SSH :
--   SET GLOBAL event_scheduler = ON;
--   CREATE EVENT evt_global_kpi ON SCHEDULE EVERY 1 MINUTE
--     STARTS NOW() DO CALL sp_refresh_global_kpi();
-- OU depuis phpMyAdmin -> onglet "Variables" -> event_scheduler -> ON
-- ================================================================

-- ================================================================
-- DONNEES : AGENCES
-- ================================================================
INSERT INTO `agencies` (id,name,code,city,wilaya,address,phone,email,latitude,longitude,agency_type,status,capacity) VALUES
(1,'Tizla Hub Agadir',    'TIZ-AGA-01', 'Agadir',    'Souss-Massa',     'Zone Industrielle Ait Melloul',      '+213555010001','agadir@tizla.dz',   30.4202,  -9.5981,  'hub','active',500),
(2,'Tizla Hub Casablanca','TIZ-CASA-02','Casablanca', 'Grand Casablanca','Zone Industrielle Ain Sebaa',        '+213555020002','casa@tizla.dz',     33.5731,  -7.5898,  'hub','active',800),
(3,'Tizla Hub Marrakech', 'TIZ-MRKC-03','Marrakech',  'Marrakech-Safi',  'Sidi Ghanem Zone Industrielle',      '+213555030003','marrakech@tizla.dz', 31.6225,  -8.0089,  'hub','active',500),
(4,'Tizla Hub Rabat',     'TIZ-RBAT-04','Rabat',      'Rabat-Sale-Kenitra','Quartier Industriel Yacoub Mansour','+213555040004','rabat@tizla.dz',    34.0209,  -6.8416,  'hub','active',600),
(5,'Tizla Hub Fes',       'TIZ-FES-05', 'Fes',        'Fes-Meknes',      'Zone Industrielle Bensouda',         '+213555050005','fes@tizla.dz',      34.0181,  -5.0078,  'hub','active',400),
(6,'Tizla Hub Tanger',    'TIZ-TNG-06', 'Tanger',     'Tanger-Tetouan',  'Tanger Med Zone Logistique',         '+213555060006','tanger@tizla.dz',   35.7595,  -5.8340,  'hub','active',600);


-- ================================================================
-- DONNEES : USERS (10 comptes demo + mot de passe: "password")
-- hash bcrypt de "password" (cost 10)
-- ================================================================
INSERT INTO `users`
(id,email,password_hash,first_name,last_name,phone,city,address,user_type,agency_id,
 company_name,company_rc,credit_limit,vehicle_type,vehicle_plate,driver_license,
 is_available,is_online,latitude,longitude,is_verified,email_verified_at,points,status,created_at)
VALUES
-- 1. Admin
(1,'admin@tizla.dz',
 '123456',
 'Amine','Ben Admin','+213661000001','Casablanca','15 Rue Mohammed V, Casablanca',
 'admin',NULL,NULL,NULL,NULL,NULL,NULL,NULL,0,0,33.5731,-7.5898,1,'2026-01-01 08:00:00',0,'active','2026-01-01 08:00:00'),

-- 2. Agence Casablanca
(2,'agence.casa@tizla.dz',
 '123456',
 'Hub','Casablanca','+213522000002','Casablanca','Zone Ain Sebaa',
 'agency',2,NULL,NULL,NULL,NULL,NULL,NULL,0,1,33.5950,-7.5215,1,'2026-01-05 08:00:00',0,'active','2026-01-05 08:00:00'),

-- 3. Agence Tanger
(3,'agence.tanger@tizla.dz',
 '123456',
 'Hub','Tanger','+213539000003','Tanger','Tanger Med Zone',
 'agency',6,NULL,NULL,NULL,NULL,NULL,NULL,0,1,35.7595,-5.8340,1,'2026-01-05 08:00:00',0,'active','2026-01-05 08:00:00'),

-- 4. Agent Agence Casablanca
(4,'agent.casa@tizla.dz',
 '123456',
 'Hamza','Benali','+213661000004','Casablanca','Zone Ain Sebaa, Casablanca',
 'agency_agent',2,NULL,NULL,NULL,NULL,NULL,NULL,0,1,33.5950,-7.5215,1,'2026-01-10 08:00:00',0,'active','2026-01-10 08:00:00'),

-- 5. Agent Agence Tanger
(5,'agent.tanger@tizla.dz',
 '123456',
 'Said','El Amrani','+213661000005','Tanger','Tanger Med Zone',
 'agency_agent',6,NULL,NULL,NULL,NULL,NULL,NULL,0,1,35.7595,-5.8340,1,'2026-01-10 08:00:00',0,'active','2026-01-10 08:00:00'),

-- 6. Livreur Casablanca
(6,'livreur@tizla.dz',
 '123456',
 'Karim','Mansouri','+213670000006','Casablanca','Hay Mohammadi, Casablanca',
 'driver',2,NULL,NULL,NULL,'Moto 125cc','36500-A-1','B-12345',
 1,1,33.5880,-7.6114,1,'2026-01-15 08:00:00',0,'active','2026-01-15 08:00:00'),

-- 7. Livreur Tanger
(7,'livreur2@tizla.dz',
 '123456',
 'Mehdi','Alaoui','+213671000007','Tanger','Quartier Iberia, Tanger',
 'driver',6,NULL,NULL,NULL,'Moto 125cc','36600-A-2','B-23456',
 1,0,35.7680,-5.8450,1,'2026-01-15 08:00:00',0,'active','2026-01-15 08:00:00'),

-- 8. Chauffeur Inter-agences
(8,'chauffeur@tizla.dz',
 '123456',
 'Youssef','Transit','+213672000008','Casablanca','Ain Sebaa, Casablanca',
 'courier',NULL,NULL,NULL,NULL,'Camion 3.5T','24000-A-1','C-34567',
 1,1,33.6100,-7.5400,1,'2026-01-15 08:00:00',0,'active','2026-01-15 08:00:00'),

-- 9. Client Normal
(9,'client@tizla.dz',
 '123456',
 'Hassan','Benali','+213661000009','Casablanca','23 Rue Anfa, Casablanca',
 'normal_client',NULL,NULL,NULL,NULL,NULL,NULL,NULL,
 0,0,33.5912,-7.6324,1,'2026-01-20 08:00:00',120,'active','2026-01-20 08:00:00'),

-- 10. Client en Compte B2B
(10,'entreprise@tizla.dz',
 '123456',
 'Fatima','El-Idrissi','+213662000010','Rabat','45 Avenue Hassan II, Rabat',
 'account_client',NULL,'Idrissi Commerce SARL','RC-123456',50000.00,NULL,NULL,NULL,
 0,0,34.0200,-6.8400,1,'2026-01-20 08:00:00',0,'active','2026-01-20 08:00:00');

UPDATE `agencies` SET manager_id=2 WHERE id=2;
UPDATE `agencies` SET manager_id=3 WHERE id=6;



-- ================================================================
-- DONNEES : TARIFS
-- ================================================================
INSERT INTO `tariffs` (name,city_from,city_to,service_type,base_price,price_per_kg,max_weight_kg,tax_rate) VALUES
('Casablanca->Tanger Standard','Casablanca','Tanger','standard',55.00,8.00,30.00,20.00),
('Casablanca->Tanger Express', 'Casablanca','Tanger','express', 90.00,12.00,20.00,20.00),
('Casablanca->Marrakech Std',  'Casablanca','Marrakech','standard',45.00,7.00,30.00,20.00),
('Casablanca->Marrakech Expr', 'Casablanca','Marrakech','express', 80.00,11.00,20.00,20.00),
('Casablanca->Rabat Standard', 'Casablanca','Rabat','standard',30.00,5.00,30.00,20.00),
('Casablanca->Fes Standard',   'Casablanca','Fes','standard',65.00,9.00,30.00,20.00),
('Tanger->Casablanca Standard','Tanger','Casablanca','standard',55.00,8.00,30.00,20.00),
('Marrakech->Casablanca Std',  'Marrakech','Casablanca','standard',45.00,7.00,30.00,20.00),
('Locale meme agence',         'LOCAL','LOCAL','standard',25.00,4.00,15.00,20.00),
('Rabat->Casablanca Standard', 'Rabat','Casablanca','standard',30.00,5.00,30.00,20.00);

-- ================================================================
-- DONNEES : COLIS (12 orders)
-- ================================================================
INSERT INTO `orders`
(id,tracking_code,client_id,driver_id,courier_id,agency_a_id,agency_b_id,
 pickup_address,pickup_city,sender_name,sender_phone,
 delivery_address,delivery_city,recipient_name,recipient_phone,
 package_description,package_weight,package_type,declared_value,
 delivery_fee,tax_amount,cod_amount,payment_method,payment_status,
 status,attempt_count,max_attempts,rating,rating_comment,
 picked_up_at,agency_a_entry_at,agency_b_entry_at,delivered_at,paid_at,cancelled_at,
 created_at,updated_at)
VALUES
(1,'TIZ-000001',9,NULL,NULL,2,6,
 'Rue Moulay Youssef, Anfa, Casablanca','Casablanca','Hassan Benali','+213661000009',
 'Malabata, Tanger','Tanger','Ahmed Tazi','+213661999001',
 'Ordinateur Portable Dell XPS 2.1kg',2.10,'standard',8500.00,
 55.00,11.00,0.00,'cod','pending',
 'pending',0,3,NULL,NULL,
 NULL,NULL,NULL,NULL,NULL,NULL,
 '2026-02-23 08:00:00','2026-02-23 08:00:00'),

(2,'TIZ-000002',9,6,NULL,2,4,
 'Maarif, Casablanca','Casablanca','Hassan Benali','+213661000009',
 'Agdal, Rabat','Rabat','Sara Bennani','+213662999002',
 'Documents juridiques notaries',0.30,'document',NULL,
 30.00,6.00,0.00,'cod','pending',
 'assigned',0,3,NULL,NULL,
 NULL,NULL,NULL,NULL,NULL,NULL,
 '2026-02-23 07:30:00','2026-02-23 09:00:00'),

(3,'TIZ-000003',10,6,NULL,2,3,
 'Hay Hassani, Casablanca','Casablanca','Fatima El-Idrissi','+213662000010',
 'Gueliz, Marrakech','Marrakech','Omar Rachidi','+213663999003',
 'Telephone Samsung Galaxy S24',0.50,'valeur',12000.00,
 40.00,8.00,1500.00,'cod','pending',
 'picked_up',1,3,NULL,NULL,
 '2026-02-23 08:30:00',NULL,NULL,NULL,NULL,NULL,
 '2026-02-22 10:00:00','2026-02-23 08:30:00'),

(4,'TIZ-000004',9,6,NULL,2,3,
 'Sidi Belyout, Casablanca','Casablanca','Hassan Benali','+213661000009',
 'Sidi Ghanem, Marrakech','Marrakech','Nadia Berrada','+213664999004',
 'Vetements et accessoires mode 3 articles',3.50,'standard',2200.00,
 45.00,9.00,0.00,'cod','pending',
 'agency_a_entry',0,3,NULL,NULL,
 '2026-02-22 14:00:00','2026-02-22 15:00:00',NULL,NULL,NULL,NULL,
 '2026-02-21 09:00:00','2026-02-22 15:00:00'),

(5,'TIZ-000005',10,6,NULL,2,6,
 'El Fida, Casablanca','Casablanca','Fatima El-Idrissi','+213662000010',
 'Centre-Ville, Tanger','Tanger','Khalid Mrani','+213665999005',
 'Pieces detachees automobile x4',8.00,'standard',3500.00,
 70.00,14.00,0.00,'monthly','pending',
 'transit_prep',0,3,NULL,NULL,
 '2026-02-22 09:00:00','2026-02-22 11:00:00',NULL,NULL,NULL,NULL,
 '2026-02-20 08:00:00','2026-02-22 11:00:00'),

(6,'TIZ-000006',9,6,8,2,6,
 'Bourgogne, Casablanca','Casablanca','Hassan Benali','+213661000009',
 'Tanger Med, Tanger','Tanger','Rachid Tazi','+213666999006',
 'Materiel informatique 3 ecrans 21 pouces',12.00,'fragile',18000.00,
 110.00,22.00,0.00,'cod','pending',
 'inter_agency_transit',0,3,NULL,NULL,
 '2026-02-22 07:00:00','2026-02-22 09:00:00',NULL,NULL,NULL,NULL,
 '2026-02-19 07:00:00','2026-02-23 06:00:00'),

(7,'TIZ-000007',10,6,8,2,6,
 'Ain Diab, Casablanca','Casablanca','Fatima El-Idrissi','+213662000010',
 'Iberia, Tanger','Tanger','Meriem Filali','+213667999007',
 'Livres universitaires x15',5.20,'standard',1800.00,
 65.00,13.00,0.00,'monthly','pending',
 'agency_b_entry',0,3,NULL,NULL,
 '2026-02-19 09:00:00','2026-02-19 11:00:00','2026-02-22 11:00:00',NULL,NULL,NULL,
 '2026-02-18 10:00:00','2026-02-22 11:00:00'),

(8,'TIZ-000008',9,7,8,2,6,
 'Mers Sultan, Casablanca','Casablanca','Hassan Benali','+213661000009',
 'Malabata, Tanger','Tanger','Hamid Ziani','+213668999008',
 'Medicaments non-refrigeres boite x20',1.20,'standard',900.00,
 50.00,10.00,0.00,'cod','pending',
 'delivery_assigned',0,3,NULL,NULL,
 '2026-02-20 09:00:00','2026-02-20 11:00:00','2026-02-22 13:00:00',NULL,NULL,NULL,
 '2026-02-17 09:00:00','2026-02-22 13:00:00'),

(9,'TIZ-000009',10,7,8,2,6,
 'Hay Mohammadi, Casablanca','Casablanca','Fatima El-Idrissi','+213662000010',
 'Val Fleuri, Tanger','Tanger','Loubna Ait','+213669999009',
 'Chaussures de sport 2 paires sport',2.00,'standard',2400.00,
 55.00,11.00,0.00,'monthly','pending',
 'delivering',1,3,NULL,NULL,
 '2026-02-21 08:00:00','2026-02-21 10:00:00','2026-02-23 09:00:00',NULL,NULL,NULL,
 '2026-02-16 08:00:00','2026-02-23 10:30:00'),

(10,'TIZ-000010',9,7,8,2,6,
 'Anfa, Casablanca','Casablanca','Hassan Benali','+213661000009',
 'Socco Alto, Tanger','Tanger','Yassine Benomar','+213670999010',
 'Bijoux en argent emballage securise',0.80,'valeur',6500.00,
 80.00,16.00,0.00,'cod','paid',
 'paid',0,3,5,'Livraison rapide, chauffeur tres sympa',
 '2026-02-17 08:00:00','2026-02-17 10:00:00','2026-02-20 11:00:00','2026-02-22 18:00:00','2026-02-22 18:30:00',NULL,
 '2026-02-15 08:00:00','2026-02-22 18:30:00'),

(11,'TIZ-000011',10,7,8,2,6,
 'Maarif, Casablanca','Casablanca','Fatima El-Idrissi','+213662000010',
 'Centre-Ville, Tanger','Tanger','Sanaa Lahrichi','+213671999011',
 'Materiaux artisanaux poterie x5 pieces',4.00,'fragile',3200.00,
 60.00,12.00,0.00,'monthly','paid',
 'paid',0,3,4,'Colis bien emballe',
 '2026-02-11 08:00:00','2026-02-11 10:00:00','2026-02-14 11:00:00','2026-02-20 16:00:00','2026-02-20 16:30:00',NULL,
 '2026-02-10 09:00:00','2026-02-20 16:30:00'),

(12,'TIZ-000012',9,NULL,NULL,2,5,
 'Ain Sebaa, Casablanca','Casablanca','Hassan Benali','+213661000009',
 'Fes-Medina, Fes','Fes','Driss Ouali','+213672999012',
 'Appareil electromenager micro-ondes',6.50,'fragile',3800.00,
 75.00,15.00,0.00,'cod','pending',
 'cancelled',0,3,NULL,NULL,
 NULL,NULL,NULL,NULL,NULL,'2026-02-16 09:00:00',
 '2026-02-14 10:00:00','2026-02-16 09:00:00');

-- Cancellation reason
UPDATE `orders` SET cancellation_reason='Client introuvable apres 3 appels' WHERE id=12;

-- ================================================================
-- DONNEES : MANIFESTES
-- ================================================================
INSERT INTO `manifests`
(id,manifest_number,courier_id,origin_agency_id,destination_agency_id,created_by,
 status,total_orders,total_weight_kg,vehicle_plate,departure_at,arrived_at,estimated_arrival_at,notes,created_at,updated_at)
VALUES
(1,'MAN-2026-00001',8,2,6,4,'in_transit',3,19.20,'24000-A-1',
 '2026-02-22 16:30:00',NULL,'2026-02-23 20:00:00',
 'Trajet Casa->Tanger - colis fragiles en bas',
 '2026-02-22 16:30:00','2026-02-22 16:30:00'),
(2,'MAN-2026-00002',8,2,6,4,'completed',5,12.00,'24000-A-1',
 '2026-02-18 07:00:00','2026-02-20 12:00:00','2026-02-20 14:00:00',
 'Retour prevu le 21/02',
 '2026-02-18 07:00:00','2026-02-20 12:00:00');

INSERT INTO `manifest_orders` (manifest_id,order_id) VALUES
(1,5),(1,6),(1,9),
(2,7),(2,8),(2,10),(2,11);

-- ================================================================
-- DONNEES : BONS DE LIVRAISON (delivery_notes)
-- ================================================================
INSERT INTO `delivery_notes` (id,note_number,order_id,client_id,driver_id,pdf_url,signed_at,created_at) VALUES
(1,'BL-2026-00001',3, 10,6,'/api/docs/bl/BL-2026-00001.pdf',NULL,                 '2026-02-23 08:30:00'),
(2,'BL-2026-00002',4, 9, 6,'/api/docs/bl/BL-2026-00002.pdf','2026-02-22 15:00:00','2026-02-22 14:00:00'),
(3,'BL-2026-00003',7, 10,8,'/api/docs/bl/BL-2026-00003.pdf','2026-02-22 11:30:00','2026-02-22 11:00:00'),
(4,'BL-2026-00004',8, 9, 7,'/api/docs/bl/BL-2026-00004.pdf','2026-02-22 13:30:00','2026-02-22 13:00:00'),
(5,'BL-2026-00005',9, 10,7,'/api/docs/bl/BL-2026-00005.pdf',NULL,                 '2026-02-23 09:00:00'),
(6,'BL-2026-00006',10,9, 7,'/api/docs/bl/BL-2026-00006.pdf','2026-02-22 18:30:00','2026-02-22 18:00:00'),
(7,'BL-2026-00007',11,10,7,'/api/docs/bl/BL-2026-00007.pdf','2026-02-20 16:30:00','2026-02-20 16:00:00');

-- ================================================================
-- DONNEES : EVENEMENTS TRACKING (order_events)
-- ================================================================
INSERT INTO `order_events` (order_id,actor_id,agency_id,event_type,description,proof_type,location_name,created_at) VALUES
-- TIZ-000001 (pending)
(1,9,  NULL,'created',  'Colis cree par le client Hassan Benali','manual','Casablanca','2026-02-23 08:00:00'),
-- TIZ-000002 (assigned)
(2,9,  NULL,'created',  'Colis cree par le client Hassan Benali','manual','Casablanca','2026-02-23 07:30:00'),
(2,4,  2,   'assigned', 'Karim Mansouri assigne au ramassage','manual','Agence Casa','2026-02-23 09:00:00'),
-- TIZ-000003 (picked_up)
(3,10, NULL,'created',  'Colis cree par Idrissi Commerce SARL','manual','Casablanca','2026-02-22 10:00:00'),
(3,4,  2,   'assigned', 'Karim Mansouri assigne au ramassage','manual','Agence Casa','2026-02-23 07:00:00'),
(3,6,  NULL,'picked_up','Colis ramasse - verification OK','scan','Hay Hassani Casablanca','2026-02-23 08:30:00'),
-- TIZ-000004 (agency_a_entry)
(4,9,  NULL,'created',  'Colis cree par Hassan Benali','manual','Casablanca','2026-02-21 09:00:00'),
(4,4,  2,   'assigned', 'Karim Mansouri assigne','manual','Agence Casa','2026-02-22 08:00:00'),
(4,6,  NULL,'picked_up','Colis ramasse avec succes','scan','Sidi Belyout Casablanca','2026-02-22 14:00:00'),
(4,4,  2,   'agency_a_scan','Colis scanne a l entree agence Casablanca','scan','Hub Casablanca','2026-02-22 15:00:00'),
-- TIZ-000005 (transit_prep)
(5,10, NULL,'created',  'Colis cree - commande B2B','manual','Casablanca','2026-02-20 08:00:00'),
(5,4,  2,   'assigned', 'Karim Mansouri assigne','manual','Agence Casa','2026-02-21 08:00:00'),
(5,6,  NULL,'picked_up','Ramassage confirme','scan','El Fida Casablanca','2026-02-22 09:00:00'),
(5,4,  2,   'agency_a_scan','Entree agence Casa','scan','Hub Casablanca','2026-02-22 11:00:00'),
(5,4,  2,   'transit_prep','Inclus dans manifeste MAN-2026-00001','manual','Hub Casablanca','2026-02-22 16:30:00'),
-- TIZ-000006 (inter_agency_transit)
(6,9,  NULL,'created',  'Colis fragile - materiel informatique','manual','Casablanca','2026-02-19 07:00:00'),
(6,4,  2,   'assigned', 'Karim Mansouri assigne','manual','Agence Casa','2026-02-21 07:00:00'),
(6,6,  NULL,'picked_up','Ramassage colis fragile - emballage verifie','scan','Bourgogne Casablanca','2026-02-22 07:00:00'),
(6,4,  2,   'agency_a_scan','Entree agence - fragile stocke au sol','scan','Hub Casablanca','2026-02-22 09:00:00'),
(6,4,  2,   'transit_prep','Manifeste MAN-2026-00001 - bottom loading','manual','Hub Casablanca','2026-02-22 16:30:00'),
(6,8,  NULL,'transit_started','Depart Casablanca vers Tanger - trajet commence','gps','Hub Casablanca','2026-02-22 16:45:00'),
-- TIZ-000007 (agency_b_entry)
(7,10, NULL,'created',  'Commande B2B Idrissi Commerce','manual','Casablanca','2026-02-18 10:00:00'),
(7,4,  2,   'assigned', 'Karim Mansouri assigne','manual','Agence Casa','2026-02-19 08:00:00'),
(7,6,  NULL,'picked_up','Ramassage effectue - 15 livres','scan','Ain Diab Casablanca','2026-02-19 09:00:00'),
(7,4,  2,   'agency_a_scan','Entree Hub Casa','scan','Hub Casablanca','2026-02-19 11:00:00'),
(7,4,  2,   'transit_prep','Inclus manifeste MAN-2026-00002','manual','Hub Casablanca','2026-02-19 13:00:00'),
(7,8,  NULL,'transit_started','Depart vers Tanger','gps','Hub Casablanca','2026-02-19 14:00:00'),
(7,5,  6,   'agency_b_scan','Colis recu Hub Tanger - conforme manifeste','scan','Hub Tanger','2026-02-22 11:00:00'),
-- TIZ-000008 (delivery_assigned)
(8,9,  NULL,'created',  'Medicaments non-refrigeres','manual','Casablanca','2026-02-17 09:00:00'),
(8,4,  2,   'assigned', 'Livreur Karim Mansouri assigne','manual','Agence Casa','2026-02-19 09:00:00'),
(8,6,  NULL,'picked_up','Ramassage effectue','scan','Mers Sultan Casablanca','2026-02-20 09:00:00'),
(8,4,  2,   'agency_a_scan','Entree Hub Casa','scan','Hub Casablanca','2026-02-20 11:00:00'),
(8,8,  NULL,'transit_started','En route vers Tanger','gps','Hub Casablanca','2026-02-20 12:00:00'),
(8,5,  6,   'agency_b_scan','Recu Hub Tanger - OK','scan','Hub Tanger','2026-02-22 13:00:00'),
(8,5,  6,   'delivery_assigned','Mehdi Alaoui assigne pour livraison','manual','Hub Tanger','2026-02-22 13:30:00'),
-- TIZ-000009 (delivering)
(9,10, NULL,'created',  'Chaussures sport commande B2B','manual','Casablanca','2026-02-16 08:00:00'),
(9,4,  2,   'assigned', 'Livreur assigne','manual','Agence Casa','2026-02-20 08:00:00'),
(9,6,  NULL,'picked_up','Ramassage effectue - 2 boites','scan','Hay Mohammadi','2026-02-21 08:00:00'),
(9,4,  2,   'agency_a_scan','Entree agence Casa','scan','Hub Casablanca','2026-02-21 10:00:00'),
(9,8,  NULL,'transit_started','Transit vers Tanger','gps','Hub Casablanca','2026-02-22 08:00:00'),
(9,5,  6,   'agency_b_scan','Recu Hub Tanger','scan','Hub Tanger','2026-02-23 09:00:00'),
(9,5,  6,   'delivery_assigned','Mehdi Alaoui en route','manual','Hub Tanger','2026-02-23 09:30:00'),
(9,7,  NULL,'delivering','Mehdi en route - appel destinataire effectue','gps','Tanger Centre','2026-02-23 10:30:00'),
-- TIZ-000010 (paid - complet)
(10,9, NULL,'created',  'Bijoux argent - colis valeur','manual','Casablanca','2026-02-15 08:00:00'),
(10,4, 2,   'assigned', 'Livreur assigne','manual','Agence Casa','2026-02-16 08:00:00'),
(10,6, NULL,'picked_up','Ramassage bijoux - emballage securise verifie','scan','Anfa Casablanca','2026-02-17 08:00:00'),
(10,4, 2,   'agency_a_scan','Entree Hub Casa - valeur declaree 6500 DZD','scan','Hub Casablanca','2026-02-17 10:00:00'),
(10,8, NULL,'transit_started','Transit securise vers Tanger','gps','Hub Casablanca','2026-02-18 07:00:00'),
(10,5, 6,   'agency_b_scan','Recu Hub Tanger - colis intact','scan','Hub Tanger','2026-02-20 11:00:00'),
(10,5, 6,   'delivery_assigned','Mehdi Alaoui assigne','manual','Hub Tanger','2026-02-20 12:00:00'),
(10,7, NULL,'delivering','En route - contact destinataire OK','gps','Tanger Socco','2026-02-22 17:00:00'),
(10,7, NULL,'delivered','Livre et signe par le destinataire','signature','Socco Alto Tanger','2026-02-22 18:00:00'),
-- TIZ-000011 (paid - complet)
(11,10,NULL,'created',  'Poterie artisanale fragilite','manual','Casablanca','2026-02-10 09:00:00'),
(11,4, 2,   'assigned', 'Karim Mansouri assigne','manual','Agence Casa','2026-02-11 07:00:00'),
(11,6, NULL,'picked_up','Ramassage - 5 pieces bien emballees','scan','Maarif Casablanca','2026-02-11 08:00:00'),
(11,4, 2,   'agency_a_scan','Entree Hub Casa - fragile stocke securise','scan','Hub Casablanca','2026-02-11 10:00:00'),
(11,8, NULL,'transit_started','Transit Casablanca->Tanger','gps','Hub Casablanca','2026-02-12 07:00:00'),
(11,5, 6,   'agency_b_scan','Recu Hub Tanger - verification integrite OK','scan','Hub Tanger','2026-02-14 11:00:00'),
(11,5, 6,   'delivery_assigned','Mehdi Alaoui assigne','manual','Hub Tanger','2026-02-14 12:00:00'),
(11,7, NULL,'delivering','En route vers destinataire','gps','Tanger Centre','2026-02-20 15:00:00'),
(11,7, NULL,'delivered','Livre avec soin - destinataire satisfait','signature','Centre-Ville Tanger','2026-02-20 16:00:00'),
-- TIZ-000012 (cancelled)
(12,9, NULL,'created',  'Appareil electromenager micro-ondes','manual','Casablanca','2026-02-14 10:00:00'),
(12,1, NULL,'cancelled','Annule: Client introuvable apres 3 appels','manual','Casablanca','2026-02-16 09:00:00');

-- ================================================================
-- DONNEES : INCIDENTS
-- ================================================================
INSERT INTO `incidents`
(id,order_id,reported_by,agency_id,incident_type,severity,title,description,status,resolved_by,resolution_note,reported_at,resolved_at)
VALUES
(1,9,7,6,'absent_client','medium',
 'Client absent - tentative 1',
 'Mehdi Alaoui a tente de livrer le colis TIZ-000009 le 23/02 a 10h30 mais le destinataire etait absent. Un avis de passage a ete laisse.',
 'open',NULL,NULL,'2026-02-23 10:30:00',NULL),
(2,6,8,NULL,'delay','low',
 'Leger retard trajet Casa->Tanger',
 'Bouchon sur autoroute A1 au niveau de Mohammedia. Retard estime de 45 minutes sur l ETA initiale.',
 'resolved',1,'Retard accepte - client notifie par SMS','2026-02-22 18:00:00','2026-02-22 19:00:00');

-- ================================================================
-- DONNEES : FACTURES
-- ================================================================
INSERT INTO `invoices`
(id,invoice_number,invoice_type,client_id,agency_id,created_by,
 period_start,period_end,subtotal,tax_rate,tax_amount,total_amount,paid_amount,
 payment_method,payment_status,due_date,pdf_url,notes,created_at)
VALUES
-- Facture B2B mensuelle Idrissi Commerce (client 10)
(1,'INV-2026-000001','monthly',10,2,4,
 '2026-02-01','2026-02-28',
 115.00,20.00,23.00,138.00,138.00,
 'bank_transfer','paid','2026-03-10',
 '/api/docs/invoices/INV-2026-000001.pdf',
 'Facture mensuelle fevrier 2026 - compte Idrissi Commerce SARL',
 '2026-02-28 09:00:00'),
-- Facture ponctuelle Hassan Benali (colis TIZ-000010)
(2,'INV-2026-000002','single',9,6,5,
 NULL,NULL,
 80.00,20.00,16.00,96.00,96.00,
 'cash','paid','2026-02-28',
 '/api/docs/invoices/INV-2026-000002.pdf',
 'Facture livraison colis TIZ-000010 bijoux argent',
 '2026-02-22 18:30:00');

-- Liaison facture <-> colis
INSERT INTO `invoice_orders` (invoice_id,order_id,unit_price,line_total) VALUES
(1,7, 65.00,65.00),
(1,11,60.00,60.00),
(2,10,80.00,80.00);

-- ================================================================
-- DONNEES : PAIEMENTS
-- ================================================================
INSERT INTO `payments`
(id,order_id,invoice_id,collected_by,validated_by,payment_type,payment_method,
 amount,currency,transaction_id,status,notes,collected_at,validated_at)
VALUES
-- COD encaisse par Mehdi pour TIZ-000010
(1,10,NULL, 7,4,'cod','cash',
 80.00,'DZD','TXN-2026-0001','validated',
 'COD encaisse a la livraison - billets verifies',
 '2026-02-22 18:05:00','2026-02-22 18:30:00'),
-- Paiement virement B2B facture INV-2026-000001
(2,NULL,1, 4,1,'monthly','bank_transfer',
 138.00,'DZD','VIR-IDRISSI-FEV2026','validated',
 'Virement recu le 28/02 - reference Idrissi Commerce',
 '2026-02-28 14:00:00','2026-02-28 16:00:00'),
-- COD colis TIZ-000011
(3,11,NULL, 7,5,'cod','cash',
 60.00,'DZD','TXN-2026-0003','validated',
 'COD livraison poterie artisanale',
 '2026-02-20 16:05:00','2026-02-20 16:30:00');

-- ================================================================
-- DONNEES : NOTIFICATIONS
-- ================================================================
INSERT INTO `notifications` (user_id,type,title,message,order_id,action_url,is_read,read_at,created_at) VALUES
-- Notifications client Hassan Benali
(9,'order_update','Colis TIZ-000002 pret au depart',
 'Karim Mansouri est en route pour ramasser votre colis. Soyez disponible.',
 2,'/client/shipment/2',0,NULL,'2026-02-23 09:00:00'),
(9,'delivery','TIZ-000010 - Livre avec succes !',
 'Votre colis de bijoux a ete livre a Yassine Benomar a Tanger. Merci pour votre confiance.',
 10,'/client/shipment/10',1,'2026-02-22 19:00:00','2026-02-22 18:10:00'),
(9,'new_order','Commande TIZ-000001 confirmee',
 'Votre commande a bien ete enregistree. Un livreur vous sera assigne prochainement.',
 1,'/client/shipment/1',1,'2026-02-23 08:30:00','2026-02-23 08:05:00'),
-- Notifications client B2B
(10,'order_update','TIZ-000009 en cours de livraison',
 'Mehdi Alaoui est en route pour livrer votre colis a Tanger. Livraison prevue dans 30 min.',
 9,'/account-client/shipments/9',0,NULL,'2026-02-23 10:30:00'),
(10,'payment','Facture INV-2026-000001 validee',
 'Votre virement de 138 DZD pour la facture de fevrier a bien ete recu et valide.',
 NULL,'/account-client/invoices/1',1,'2026-02-28 17:00:00','2026-02-28 16:05:00'),
-- Notifications livreur
(6,'new_order','Nouvelle mission : TIZ-000002',
 'Un nouveau colis vous a ete assigne. Depart de Maarif, Casablanca.',
 2,'/driver/mission/2',1,'2026-02-23 09:05:00','2026-02-23 09:00:00'),
(6,'new_order','Nouvelle mission : TIZ-000003',
 'Ramassage a effectuer a Hay Hassani, Casablanca - colis valeur.',
 3,'/driver/mission/3',1,'2026-02-23 07:05:00','2026-02-23 07:00:00'),
-- Notification admin
(1,'incident','Incident TIZ-000009 - Client absent',
 'Mehdi Alaoui a signale un client absent pour le colis TIZ-000009 a Tanger.',
 9,'/admin/orders/9',0,NULL,'2026-02-23 10:35:00');

-- ================================================================
-- DONNEES : POSITIONS GPS (derniere position de chaque acteur)
-- ================================================================
INSERT INTO `driver_locations` (driver_id,order_id,latitude,longitude,speed_kmh,heading,recorded_at) VALUES
-- Karim Mansouri (livreur Casa) en mission TIZ-000003
(6,3, 33.5880,-7.6114, 0.0,  0.0,  '2026-02-23 10:45:00'),
(6,3, 33.5912,-7.6200, 28.5, 180.0,'2026-02-23 10:30:00'),
(6,3, 33.5950,-7.6100, 32.0, 175.0,'2026-02-23 10:15:00'),
-- Mehdi Alaoui (livreur Tanger) en mission TIZ-000009
(7,9, 35.7680,-5.8450, 15.0, 90.0, '2026-02-23 11:00:00'),
(7,9, 35.7620,-5.8380, 22.0, 85.0, '2026-02-23 10:50:00'),
-- Youssef (chauffeur) en transit MAN-2026-00001
(8,NULL,34.2500,-4.9800,110.0,0.0, '2026-02-23 11:00:00'),
(8,NULL,34.1000,-4.5000,115.0,2.0, '2026-02-23 10:00:00'),
(8,NULL,33.8500,-3.8000,108.0,5.0, '2026-02-23 09:00:00');

-- ================================================================
-- DONNEES : AUDIT LOGS
-- ================================================================
INSERT INTO `audit_logs`
(user_id,user_type,action,resource_type,resource_id,new_values,ip_address,success,created_at)
VALUES
(1,'admin','LOGIN','session',NULL,'{"email":"admin@tizla.dz","ip":"196.200.1.1"}','196.200.1.1',1,'2026-02-23 07:00:00'),
(4,'agency_agent','CREATE_ORDER','order',1,'{"tracking":"TIZ-000001","client_id":9}','196.200.2.1',1,'2026-02-23 08:00:00'),
(4,'agency_agent','ASSIGN_DRIVER','order',2,'{"driver_id":6,"order_id":2}','196.200.2.1',1,'2026-02-23 09:00:00'),
(6,'driver','PICKUP_CONFIRMED','order',3,'{"picked_up_at":"2026-02-23 08:30:00"}','196.200.3.1',1,'2026-02-23 08:30:00'),
(7,'driver','DELIVERY_CONFIRMED','order',10,'{"delivered_at":"2026-02-22 18:00:00","rating":5}','196.200.3.2',1,'2026-02-22 18:00:00'),
(8,'courier','MANIFEST_STARTED','manifest',1,'{"status":"in_transit","departure_at":"2026-02-22 16:45:00"}','196.200.4.1',1,'2026-02-22 16:45:00'),
(1,'admin','VALIDATE_PAYMENT','payment',2,'{"status":"validated","amount":138.00}','196.200.1.1',1,'2026-02-28 16:00:00');

-- ================================================================
-- PARAMETRES SYSTEME
-- ================================================================
INSERT INTO `system_settings` (`key`,`value`,`type`,`category`,`updated_by`) VALUES
('app_name',         'Tizla Delivery',    'string', 'general',  1),
('app_version',      '3.0.0',             'string', 'general',  1),
('currency',         'DZD',               'string', 'payment',  1),
('currency_symbol',  'DA',                'string', 'payment',  1),
('tax_rate',         '20',                'number', 'payment',  1),
('cod_enabled',      'true',              'boolean','payment',  1),
('max_attempts',     '3',                 'number', 'delivery', 1),
('pickup_window_h',  '4',                 'number', 'delivery', 1),
('gps_interval_s',   '10',               'number', 'tracking', 1),
('gps_retention_d',  '7',                'number', 'tracking', 1),
('session_ttl_h',    '24',               'number', 'security', 1),
('max_login_fails',  '5',                'number', 'security', 1),
('lockout_min',      '15',               'number', 'security', 1),
('bcrypt_cost',      '10',               'number', 'security', 1),
('audit_retention_d','90',              'number', 'security',  1);

SET FOREIGN_KEY_CHECKS = 1;

-- ================================================================
-- FIN DU FICHIER TIZLA DELIVERY v3.0 COMPLET
-- ================================================================
-- COMPTES DEMO (mot de passe: password):
-- admin@tizla.dz          -> Admin (acces total)
-- agence.casa@tizla.dz    -> Agence Hub Casablanca
-- agence.tanger@tizla.dz  -> Agence Hub Tanger
-- agent.casa@tizla.dz     -> Agent Casablanca
-- agent.tanger@tizla.dz   -> Agent Tanger
-- livreur@tizla.dz        -> Livreur Casablanca (en ligne)
-- livreur2@tizla.dz       -> Livreur Tanger
-- chauffeur@tizla.dz      -> Chauffeur inter-agences
-- client@tizla.dz         -> Client Normal
-- entreprise@tizla.dz     -> Client Compte B2B (Idrissi Commerce)
-- ================================================================
