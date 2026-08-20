# 🐘 Migrations PostgreSQL 15+ — Base "delivery" (Tizla Delivery)

Ce dossier contient les scripts SQL transactionnels prêts pour le déploiement sur PostgreSQL 15+.

---

## 📁 Fichiers inclus

1. **`001_init_delivery_postgres.sql`** :
   - Migration complète dans une transaction unique (`BEGIN ... COMMIT`).
   - Types ENUM natifs sécurisés contre les doublons.
   - Création de toutes les tables (Entities existantes + Lots 1, 2, 3 avec les corrections validées).
   - Indexation automatique sur colonnes critiques (`tracking_code`, `status`, `confirmation_status`, `created_at`, `client_id`).
   - Timestamps `TIMESTAMPTZ`.
   - Données de référence initiales (`return_reasons`) avec `ON CONFLICT DO NOTHING`.

2. **`001_rollback_delivery_postgres.sql`** :
   - Script de rollback complet supprimant tables et ENUMs dans l'ordre inverse strict des dépendances (`CASCADE`).

3. **`../schema.prisma`** :
   - Schéma Prisma ORM synchronisé pour les projets utilisant Prisma Client.

---

## 🚀 Exécution via ligne de commande (psql)

### 1. Appliquer la migration :
```bash
psql -U postgres -d delivery -f database/migrations/001_init_delivery_postgres.sql
```

### 2. Effectuer un rollback :
```bash
psql -U postgres -d delivery -f database/migrations/001_rollback_delivery_postgres.sql
```

---

## 🛠️ Utilisation avec Prisma (si activé)

```bash
# Générer le client Prisma
npx prisma generate --schema=database/schema.prisma

# Pousser le schéma vers la base de données
npx prisma db push --schema=database/schema.prisma
```
