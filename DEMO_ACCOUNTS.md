# 📋 Comptes de Démonstration - Tizla Delivery

## Aperçu
Ce document liste tous les comptes de démonstration disponibles pour tester chaque rôle du système Tizla Delivery.

**Password for all demo accounts:** `demo123456`
(Utiliser le mot de passe hashé: `$2b$10$demo_hash_*` en base de données)

---

## 🔐 SUPER ADMIN (Contrôle Global)
Accès complet au système, gestion des admins et des agences.

| Email | Mot de passe | Dashboard |
|-------|-------------|-----------|
| `superadmin@tizla.ma` | demo123456 | `/super-admin` |

**Permissions:**
- Gérer les administrateurs régionaux
- Gérer toutes les agences
- Consulter les rapports globaux
- Audit trail complet
- Configuration système (2FA, paiements, notifications)

---

## 👨‍💼 ADMINS (Administration Régionale)
Gestion d'une région/secteur (agences, utilisateurs, paiements).

| Email | Mot de passe | Région | Dashboard |
|-------|-------------|--------|-----------|
| `admin@tizla.ma` | demo123456 | Nacional | `/admin` |
| `admin.north@tizla.ma` | demo123456 | Nord | `/admin` |

**Permissions:**
- Créer/modifier des agences
- Gérer les agents et livreurs
- Valider les paiements
- Résoudre les incidents
- Générer des rapports régionaux

---

## 🏢 AGENCES (Emplacements Locaux)

### Agence Casablanca Centre
- **Adresse:** Rue Mohammed V, Casablanca
- **Téléphone:** +212521111111
- **Email:** casa@tizla.ma

### Agence Rabat Hay Riad
- **Adresse:** Avenue Hassan II, Rabat
- **Téléphone:** +212537222222
- **Email:** rabat@tizla.ma

### Agence Fès Ville Nouvelle
- **Adresse:** Boulevard Allal El Fassi, Fès
- **Téléphone:** +212535333333
- **Email:** fes@tizla.ma

### Agence Marrakech Gueliz
- **Adresse:** Avenue Mohammed VI, Marrakech
- **Téléphone:** +212524444444
- **Email:** marrakech@tizla.ma

---

## 👤 AGENTS D'AGENCE (Opérations Locales)
Gestion des colis, factures et comptes clients au niveau local.

| Email | Mot de passe | Agence | Dashboard |
|-------|-------------|--------|-----------|
| `agent.casa@tizla.ma` | demo123456 | Casablanca | `/agency` |
| `agent.rabat@tizla.ma` | demo123456 | Rabat | `/agency` |
| `agent.fes@tizla.ma` | demo123456 | Fès | `/agency` |
| `agent.marrakech@tizla.ma` | demo123456 | Marrakech | `/agency` |

**Permissions:**
- Scanner les colis (entrée/sortie)
- Créer des factures
- Gérer les comptes clients (B2B)
- Signaler les incidents
- Notifications en temps réel

---

## 🚗 LIVREURS (Livraisons de Dernière Mille)
Accepter les missions, livrer les colis, confirmer les preuves de livraison.

| Email | Mot de passe | Agence | Véhicule | Note | Dashboard |
|-------|-------------|--------|---------|------|-----------|
| `driver.ahmed@tizla.ma` | demo123456 | Casablanca | Moto (Honda) | ⭐ 4.8 | `/driver` |
| `driver.youssef@tizla.ma` | demo123456 | Casablanca | Moto (Yamaha) | ⭐ 4.7 | `/driver` |
| `driver.karim@tizla.ma` | demo123456 | Rabat | Voiture (Dacia) | ⭐ 4.6 | `/driver` |
| `driver.samir@tizla.ma` | demo123456 | Fès | Fourgon (Renault) | ⭐ 4.5 | `/driver` |

**Permissions:**
- Accepter les missions disponibles
- Confirmer le ramassage
- Confirmer la livraison (photo, signature, QR)
- Encaisser les paiements (cash)
- Signaler les incidents
- Consulter le suivi en temps réel

---

## 🚚 COURRIERS (Transport Inter-Agences)
Transporter les manifestes entre agences, gérer les charges.

| Email | Mot de passe | Agence | Véhicule | Capacité | Note | Dashboard |
|-------|-------------|--------|---------|----------|------|-----------|
| `courier.rashid@tizla.ma` | demo123456 | Casablanca | Fourgon | 500 kg | ⭐ 4.9 | `/transporter` |
| `courier.hicham@tizla.ma` | demo123456 | Rabat | Fourgon | 500 kg | ⭐ 4.8 | `/transporter` |

**Permissions:**
- Accepter les routes de transport
- Scanner et valider le chargement
- Gérer le transit entre agences
- Signaler les incidents
- Consulter l'historique des trajets

---

## 👥 CLIENTS NORMAUX (Expéditions Individuelles)
Créer des expéditions, suivre et évaluer les livraisons.

| Email | Mot de passe | Ville | Commandes | Dashboard |
|-------|-------------|-------|-----------|-----------|
| `client.ahmed@gmail.com` | demo123456 | Casablanca | 12 | `/client` |
| `client.fatima@gmail.com` | demo123456 | Rabat | 8 | `/client` |
| `client.omar@gmail.com` | demo123456 | Fès | 18 | `/client` |
| `client.sara@gmail.com` | demo123456 | Marrakech | 6 | `/client` |

**Permissions:**
- Créer une nouvelle expédition
- Suivre en temps réel avec la carte
- Évaluer et commenter les livraisons
- Consulter l'historique
- Gérer les notifications
- Télécharger les factures

---

## 💼 CLIENTS COMPTE (Comptes Professionnels B2B)
Gestion d'expéditions en masse, facturation mensuelle.

| Email | Mot de passe | Entreprise | Type | Crédit | Dashboard |
|-------|-------------|-----------|------|--------|-----------|
| `contact@boutique-express.ma` | demo123456 | Boutique Express | E-commerce | 5000 DH | `/client` |
| `admin@ecommerce-shop.ma` | demo123456 | ECommerce Shop | Retail | 10000 DH | `/client` |

**Permissions:**
- Créer des expéditions en masse
- Gestion des comptes clients multiples
- Facturation mensuelle avec conditions de paiement
- Limites de crédit par compte
- Rapports d'activité détaillés
- Intégration API

---

## 📦 EXPÉDITIONS DE TEST

### Status disponibles:
- **pending** - En attente de ramassage
- **picked_up** - Ramassé
- **in_transit_final** - En cours de livraison
- **delivered** - Livré
- **cancelled** - Annulé

### Codes de suivi exemple:
- `TRK-00001` - Livré (Client Ahmed)
- `TRK-00002` - Livré (Client Fatima)
- `TRK-00003` - Livré (Client Omar)
- `TRK-00004` - En cours (Client Sara) - Livreur: Ahmed
- `TRK-00005` - Ramassé (Client Ahmed) - Livreur: Youssef
- `TRK-00006` - En attente (Client Fatima)

---

## 📊 MANIFESTES DE TEST

### Routes Inter-Agences:
| Numéro | De | À | Courrier | Colis | Status |
|--------|----|----|---------|-------|--------|
| `MNF-00001` | Casablanca | Rabat | Rashid | 15 | In Transit |
| `MNF-00002` | Rabat | Fès | Hicham | 12 | Pending |
| `MNF-00003` | Fès | Casablanca | Rashid | 8 | Completed |

---

## 🔄 FLUX DE TEST RECOMMANDÉ

### 1. Test Client Normal
```
1. Connexion: client.ahmed@gmail.com / demo123456
2. Créer une expédition (modal)
3. Consulter la liste des expéditions
4. Tracker une livraison en cours
5. Évaluer une livraison complétée
6. Télécharger une facture
```

### 2. Test Agent d'Agence
```
1. Connexion: agent.casa@tizla.ma / demo123456
2. Scanner une entrée de colis (QR)
3. Créer une facture
4. Gérer un compte client
5. Signaler un incident
6. Consulter les notifications
```

### 3. Test Livreur
```
1. Connexion: driver.ahmed@tizla.ma / demo123456
2. Activer la disponibilité
3. Accepter une mission
4. Confirmer le ramassage
5. Confirmer la livraison avec photo
6. Encaisser le paiement (cash)
```

### 4. Test Courrier
```
1. Connexion: courier.rashid@tizla.ma / demo123456
2. Activer la disponibilité
3. Accepter une route
4. Scanner le chargement
5. Démarrer le transit
6. Compléter le transit
```

### 5. Test Admin
```
1. Connexion: admin@tizla.ma / demo123456
2. Valider les paiements
3. Gérer les agences
4. Créer un nouvel agent
5. Consulter les incidents
6. Générer un rapport
```

### 6. Test Super Admin
```
1. Connexion: superadmin@tizla.ma / demo123456
2. Gérer les administrateurs
3. Gérer les agences
4. Consulter l'audit trail
5. Configurer le système
6. Consulter les rapports globaux
```

---

## 🛠️ Données de Test en Base

### Agences disponibles: 4
- Casablanca Centre
- Rabat Hay Riad
- Fès Ville Nouvelle
- Marrakech Gueliz

### Utilisateurs par rôle:
- Super Admin: 1
- Admins: 2
- Agents: 4
- Livreurs: 4
- Courriers: 2
- Clients Normaux: 4
- Clients Compte: 2

### Total: 19 comptes de test

---

## 🔑 Points Importants

✅ **Authentification:**
- Utiliser le localStorage pour stocker l'utilisateur
- Format: `{ id, email, name, user_type, agency_id, ... }`

✅ **WebSocket:**
- Les notifications arrivent via WebSocket (ws://localhost:3001)
- Messages: package_scanned, mission_accepted, delivery_completed, etc.

✅ **Permissions:**
- Chaque dashboard vérifie `user_type` et redirige vers /auth/signin si non autorisé

✅ **API Endpoints:**
- `/api/shipments` - Gestion des expéditions
- `/api/drivers/missions` - Missions pour livreurs
- `/api/couriers/routes` - Routes pour courriers
- `/api/agencies` - Gestion des agences
- `/api/invoices` - Factures

---

## 🔗 URLs de Navigation

| Rôle | Dashboard |
|------|-----------|
| Super Admin | `http://localhost:3000/super-admin` |
| Admin | `http://localhost:3000/admin` |
| Agent | `http://localhost:3000/agency` |
| Livreur | `http://localhost:3000/driver` |
| Courrier | `http://localhost:3000/transporter` |
| Client | `http://localhost:3000/client` |

---

## 📝 Notes

- Tous les comptes utilisent le même mot de passe de démonstration
- En production, utiliser des mots de passe robustes et bcrypt
- Les données sont régénérées à chaque seed du database
- Les notes de livraison et évaluations sont incluses pour les expéditions livrées

---

**Dernière mise à jour:** 24 janvier 2026
**Version:** Tizla Delivery v1.0
