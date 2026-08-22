-- Migration 002 : Secteurs de livraison (zones assignées aux livreurs)
-- Permet à une agence de définir des zones nommées (ex: "Centre-ville", "Nord"),
-- d'assigner chaque livreur à une ou plusieurs zones, puis de router les colis
-- reçus (agency_b_entry) vers le bon livreur en fonction de sa zone.

CREATE TABLE IF NOT EXISTS `delivery_sectors` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `agency_id`  INT UNSIGNED NOT NULL,
  `name`       VARCHAR(100) NOT NULL,
  `created_at` TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_sector_agency` (`agency_id`),
  CONSTRAINT `fk_sector_agency` FOREIGN KEY (`agency_id`) REFERENCES `agencies`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `driver_sectors` (
  `driver_id`  INT UNSIGNED NOT NULL,
  `sector_id`  INT UNSIGNED NOT NULL,
  `created_at` TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`driver_id`, `sector_id`),
  CONSTRAINT `fk_ds_driver` FOREIGN KEY (`driver_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ds_sector` FOREIGN KEY (`sector_id`) REFERENCES `delivery_sectors`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE `orders`
  ADD COLUMN `sector_id` INT UNSIGNED NULL AFTER `agency_b_id`,
  ADD CONSTRAINT `fk_order_sector` FOREIGN KEY (`sector_id`) REFERENCES `delivery_sectors`(`id`) ON DELETE SET NULL;
