# Architecture des Rôles et Permissions – Tizla Delivery v3.0

## 📋 Structure Hiérarchique (7 rôles)

```
Admin  ←  Accès total à toute la plateforme
│
├── Agence (entité logistique)
│   ├── Agent d'Agence
│   ├── Livreur (dernier kilomètre)
│   └── Chauffeur (inter-agences)
│
└── Clients
    ├── Client Normal (Occasionnel)
    └── Client en Compte (B2B)
```

---

## 1️⃣ ADMIN — Contrôle total

**Enum:** `admin` | **Accès:** Global, plateforme entière

### Responsabilités
- ✅ CRUD complet sur toutes les entités (agences, utilisateurs, colis, factures, paiements)
- ✅ Supervision globale de toutes les agences
- ✅ Configuration système (tarifs, taxes, paramètres)
- ✅ Accès aux logs d'audit complets
- ✅ Gestion des incidents critiques
- ✅ Génération de tous les rapports et statistiques
- ✅ Validation des paiements et factures
- ✅ Peut forcer tout changement de statut

### Routes exclusives
```
GET/PUT  /api/admin/dashboard
CRUD     /api/admin/agencies
CRUD     /api/admin/users
GET/PUT  /api/admin/orders
GET/PUT  /api/admin/payments
CRUD     /api/admin/invoices
GET/PUT  /api/admin/incidents
GET/POST /api/admin/reports
GET/PUT  /api/admin/system-settings
GET      /api/admin/audit-logs
GET      /api/admin/kpi
```

---

## 2️⃣ AGENCE — Entité Logistique

**Enum:** `agency` | **Accès:** Son agence uniquement

### Définition
Point logistique physique (Hub Casablanca, Hub Tanger, etc.)  
C'est un compte représentant l'agence en tant qu'entité.

### Responsabilités
- ✅ Gestion des colis entrants et sortants de son agence
- ✅ Création et validation des manifestes inter-agences
- ✅ Facturation et paiements de son périmètre
- ✅ Gestion des clients en compte rattachés à son agence
- ✅ Supervision du staff (livreurs, chauffeurs, agents) de son agence
- ✅ Gestion des incidents locaux
- ✅ Rapports et statistiques de son agence
- ❌ Pas d'accès aux autres agences

### Routes exclusives
```
GET      /api/agency/dashboard
GET/POST/PUT  /api/agency/packages
GET/POST/PUT  /api/agency/manifests
GET/POST/PUT  /api/agency/invoices
GET/POST/PUT  /api/agency/payments
GET/POST/PUT  /api/agency/clients
GET           /api/agency/staff
GET/PUT       /api/agency/incidents
GET           /api/agency/reports
```

---

## 3️⃣ AGENT D'AGENCE — Opérationnel Terrain

**Enum:** `agency_agent` | **Accès:** Son agence uniquement

### Responsabilités
- ✅ Scanner les colis à l'entrée et la sortie
- ✅ Associer colis → manifeste inter-agences
- ✅ Créer et gérer les factures clients
- ✅ Encaisser et suivre les paiements
- ✅ Gérer les clients en compte (facturation mensuelle)
- ✅ Signaler les incidents
- ❌ Pas de rapports globaux
- ❌ Pas d'accès aux autres agences

### Routes exclusives
```
GET      /api/agency-agent/dashboard
GET/POST/PUT  /api/agency-agent/packages/incoming
GET/PUT       /api/agency-agent/packages/outgoing
GET           /api/agency-agent/packages/history
GET/POST/PUT  /api/agency-agent/invoices
GET/POST      /api/agency-agent/payments
GET/POST/PUT  /api/agency-agent/clients-account
GET/POST      /api/agency-agent/incidents
```

---

## 4️⃣ LIVREUR — Dernier Kilomètre

**Enum:** `driver` | **Accès:** Ses missions assignées uniquement

### Responsabilités
- ✅ Voir ses missions (ramassage + livraison)
- ✅ Confirmer ramassage (scan + photo)
- ✅ Confirmer livraison (scan + photo + signature)
- ✅ Encaisser le COD (paiement à la livraison)
- ✅ Envoi position GPS en temps réel
- ✅ Signaler les incidents (refus, absence, dommage)
- ❌ Pas d'accès aux colis non assignés à lui
- ❌ Pas de facturation ni rapports

### Routes exclusives
```
GET  /api/driver/dashboard
GET  /api/driver/missions
GET/PUT  /api/driver/mission/:id
PUT  /api/driver/pickup/:id
PUT  /api/driver/deliver/:id
POST /api/driver/payment-collection
POST /api/driver/incidents
POST /api/driver/gps
```

---

## 5️⃣ CHAUFFEUR — Transport Inter-Agences

**Enum:** `courier` | **Accès:** Ses trajets assignés uniquement

### Responsabilités
- ✅ Voir ses manifestes et trajets assignés
- ✅ Confirmer le chargement (scan manifeste)
- ✅ Transporter les colis entre agences
- ✅ Confirmer le déchargement à l'agence destination
- ✅ Envoi position GPS du trajet
- ✅ Signaler les incidents de trajet
- ❌ Pas d'encaissement
- ❌ Pas de gestion de factures

### Routes exclusives
```
GET  /api/courier/dashboard
GET  /api/courier/routes
GET/PUT  /api/courier/route/:id
PUT  /api/courier/load/:manifestId
PUT  /api/courier/unload/:manifestId
POST /api/courier/gps
POST /api/courier/incidents
```

---

## 6️⃣ CLIENT NORMAL — Occasionnel

**Enum:** `normal_client` | **Accès:** Ses propres envois

### Actions possibles
- ✅ Créer une demande de ramassage
- ✅ Suivre ses colis (tracking temps réel)
- ✅ Voir la position GPS de son livreur
- ✅ Consulter et télécharger ses factures
- ✅ Recevoir les notifications
- ✅ Paiement à la livraison (COD)
- ❌ Pas de modification une fois ramassé
- ❌ Pas de facturation mensuelle

### Routes exclusives
```
GET       /api/client/dashboard
GET/POST  /api/client/shipments
GET       /api/client/shipment/:id
GET       /api/client/invoices
GET/PUT   /api/client/notifications
```

---

## 7️⃣ CLIENT EN COMPTE — Professionnel B2B

**Enum:** `account_client` | **Accès:** Ses envois + facturation mensuelle

### Spécificités B2B
- ✅ Envois multiples simultanés
- ✅ Import en masse (CSV/Excel)
- ✅ Facturation mensuelle consolidée
- ✅ Limite de crédit configurable
- ✅ Rapports d'activité personnalisés
- ✅ Paiement mensuel (validé par admin/agence)
- ✅ Tarifs préférentiels

### Routes exclusives
```
GET       /api/account-client/dashboard
CRUD      /api/account-client/shipments
POST      /api/account-client/shipments/bulk
GET       /api/account-client/invoices
GET       /api/account-client/payments
GET       /api/account-client/reports
GET/PUT   /api/account-client/notifications
```

---

## 🔐 Matrice de Permissions

| Permission | Admin | Agence | Agent | Livreur | Chauffeur | Client Normal | Client Compte |
|:-----------|:-----:|:------:|:-----:|:-------:|:---------:|:-------------:|:-------------:|
| Config Système | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| CRUD Agences | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| CRUD Utilisateurs | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Voir tous les colis | ✅ | 🔶 agence | 🔶 agence | 🔶 missions | 🔶 trajets | ❌ | ❌ |
| Créer Colis | ✅ | ✅ | ✅ | ❌ | ❌ | ✅ | ✅ |
| Scanner Colis | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| Créer Manifeste | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| Créer Facture | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| Encaisser (COD) | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| Valider Paiement | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Rapports Globaux | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Rapports Agence | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Rapports B2B | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| GPS (envoi) | ✅ | ❌ | ❌ | ✅ | ✅ | ❌ | ❌ |
| GPS (lecture) | ✅ | ✅ | ❌ | ❌ | ❌ | 🔶 son livreur | 🔶 son livreur |
| Incidents (signaler) | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| Incidents (résoudre) | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Audit Logs | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |

> 🔶 = Accès limité (scopé à ses propres données)

---

## 🔄 Workflow Statuts Colis

| Statut Actuel | Prochain Statut | Acteur Autorisé | Action |
|:---|:---|:---|:---|
| `pending` | `assigned` | Admin, Agence, Agent | Assigner livreur |
| `assigned` | `picked_up` | Livreur | Scan + Photo ramassage |
| `picked_up` | `agency_a_entry` | Agent Agence A | Scan entrée agence |
| `agency_a_entry` | `transit_prep` | Agent Agence A | Créer manifeste |
| `transit_prep` | `inter_agency_transit` | Chauffeur | Scan chargement |
| `inter_agency_transit` | `agency_b_entry` | Agent Agence B | Scan réception |
| `agency_b_entry` | `delivery_assigned` | Admin, Agence, Agent | Assigner livreur |
| `delivery_assigned` | `delivering` | Livreur | Démarrer livraison |
| `delivering` | `delivered` | Livreur | Scan + Photo + Signature |
| `delivered` | `paid` | Agent, Admin | Valider encaissement |
| Tout statut | `cancelled` | Admin, Agence | Raison obligatoire |

---

## 🛡️ Sécurité

### Sessions par rôle
| Rôle | Expiration Token | Refresh Token | Sessions Max |
|:---|:---:|:---:|:---:|
| Admin | 4h | 7j | 2 |
| Agence | 8h | 30j | 2 |
| Agent d'Agence | 8h | 30j | 2 |
| Livreur | 12h | 90j | 1 |
| Chauffeur | 12h | 90j | 1 |
| Client Normal | 24h | 90j | 5 |
| Client en Compte | 24h | 90j | 5 |

### Règles de sécurité
- **Protection brute force:** Max 5 tentatives → blocage 15 min
- **JWT:** Signé HS256, rotation obligatoire
- **Bcrypt:** Hachage mots de passe (cost 10)
- **Audit log:** Toute action critique tracée
- **Scope strict:** Chaque rôle ne voit que ses données

---

## 💻 Implémentation TypeScript

```typescript
// lib/types/roles.ts
export enum UserRole {
  ADMIN          = 'admin',
  AGENCY         = 'agency',
  AGENCY_AGENT   = 'agency_agent',
  DRIVER         = 'driver',
  COURIER        = 'courier',
  NORMAL_CLIENT  = 'normal_client',
  ACCOUNT_CLIENT = 'account_client',
}

// Vérification de permission
import { AccessControl } from '@/lib/auth/guards'

// Exemple: route protégée Agent d'agence
export function withAgentAccess(handler) {
  return withRole(
    [UserRole.ADMIN, UserRole.AGENCY, UserRole.AGENCY_AGENT],
    handler
  )
}

// Exemple: scope agence
if (!AccessControl.belongsToAgency(context, agencyId)) {
  throw new AccessDeniedError('Accès refusé à cette agence')
}
```

---

## 📊 Rate Limiting par Rôle

| Rôle | Requêtes/heure |
|:---|:---:|
| Admin | 2000 |
| Agence | 1000 |
| Agent d'Agence | 500 |
| Livreur | 300 |
| Chauffeur | 300 |
| Client Normal | 100 |
| Client en Compte | 400 |
