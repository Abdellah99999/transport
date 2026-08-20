# 📋 CHANGELOG — Tizla Delivery

Toutes les modifications et décisions architecturales sont consignées chronologiquement dans ce document.

---

## [v3.1.0] - 2026-08-14

### 🔒 1. Architecture des Statuts & Séparation État Logistique / Confirmation
- **`orders.status` (Inchangé - 10 statuts stricts)** :  
  `pending` ➔ `assigned` ➔ `picked_up` ➔ `agency_a_entry` ➔ `transit_prep` ➔ `inter_agency_transit` ➔ `agency_b_entry` ➔ `delivery_assigned` ➔ `delivering` ➔ `delivered`.
- **Nouveau champ indépendant `orders.confirmation_status`** :  
  `pending_confirmation`, `awaiting_confirmation`, `to_recall`, `confirmed`, `cancelled_by_customer`.
- **Règle de progression** : Un colis avec confirmation activée ne peut progresser vers `orders.status = 'assigned'` que lorsque `confirmation_status = 'confirmed'`.

---

### 📞 2. Traçabilité des Tentatives d'Appel (Normalisation)
- Suppression des sous-statuts d'injoignabilité dans l'ENUM.
- Ajout du compteur `orders.confirmation_attempt_count` (INT, default 0).
- Création de la table relationnelle `confirmation_attempts` :
  - `id` (INT PK AI)
  - `order_id` (INT FK)
  - `agent_id` (INT FK nullable)
  - `attempted_at` (TIMESTAMP)
  - `result` (`unreachable`, `wrong_number`, `postponed`, `confirmed`, `refused`)
  - `notes` (TEXT)

---

### 🛡️ 3. Sécurité Webhooks & Table `api_integrations`
- Création de la table `api_integrations` :
  - `id`, `client_id`, `api_key`, `webhook_secret`, `platform` (Shopify, WooCommerce, PrestaShop, Custom), `active`, `created_at`.
- Signature cryptographique obligatoire **HMAC-SHA256** (`X-Hub-Signature-256`, `X-WC-Webhook-Signature`, `X-Shopify-Hmac-Sha256`, `X-Tizla-Signature`) avec rejet des requêtes non authentifiées.

---

### 💼 4. Règle Anti-Fraude sur les Commissions
- La commission d'un agent de confirmation est calculée et créditée **uniquement si le colis atteint `orders.status = 'delivered'`**.
- Audit et détection des agents à risque avec calcul du **Taux de Retour par Agent** (alerte si > 30%).

---

### 🇲🇦 5. Spécification Bank Al-Maghrib (RIB 24 Chiffres)
- Validation structurelle du format 24 chiffres (3 banque + 3 guichet/agence + 16 compte + 2 clé).
- Algorithme officiel Bank Al-Maghrib documenté et implémenté avec fallback de format pour tolérance opérationnelle.

---

### 🆔 6. Format CNIE & Validation Souple
- Validation souple sur `^[A-Z]{1,2}[0-9]{4,6}$` (ex: `BE123456`, `A12345`, `AB1234`) avec avertissement non bloquant.

---

### ⚖️ 7. Conformité CNDP — Loi 09-08 (Maroc)
- Case de consentement explicite aux CGU et au traitement des données personnelles à l'inscription (`consent_marketing`, `consent_date`).
- Journalisation de la base légale / consentement dans `notifications_log`.
- Nouvel endpoint légal `/api/users/data-request` permettant le droit d'accès, d'exportation et d'effacement des données personnelles (droit à l'oubli).
