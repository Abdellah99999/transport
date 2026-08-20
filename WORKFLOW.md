# 🚀 TIZLA DELIVERY — WORKFLOW COMPLET DE LA PLATEFORME

> **Version :** 1.0 | **Dernière mise à jour :** 23 février 2026  
> **Stack :** Next.js 14 · TypeScript · Tailwind CSS · shadcn/ui · WebSocket

---

## 📋 TABLE DES MATIÈRES

1. [Vue d'ensemble de la plateforme](#1-vue-densemble)
2. [Flux général de bout en bout](#2-flux-général)
3. [Statuts des colis et transitions](#3-statuts-et-transitions)
4. [Espace Client](#4-espace-client)
5. [Espace Livreur (Driver)](#5-espace-livreur)
6. [Espace Magasinier / Agence](#6-espace-agence)
7. [Espace Transporteur (Chauffeur inter-agences)](#7-espace-transporteur)
8. [Espace Admin](#8-espace-admin)
9. [Espace Super Admin](#9-espace-super-admin)
10. [Authentification & Inscription](#10-authentification)
11. [Système de notifications temps réel](#11-notifications-temps-réel)

---

## 1. VUE D'ENSEMBLE

La plateforme **Tizla Delivery** est un système de livraison de colis multi-rôles au Maroc. Elle connecte :

```
CLIENT  →  LIVREUR (pickup)  →  AGENCE A  →  CHAUFFEUR  →  AGENCE B  →  LIVREUR (livraison)  →  CLIENT FINAL
```

### Rôles de la plateforme

| Rôle | URL Dashboard | Description |
|------|--------------|-------------|
| **Client** | `/client` | Crée et suit ses colis |
| **Livreur** | `/driver` | Ramasse et livre les colis |
| **Magasinier** | `/agency` | Gère le stock en agence |
| **Chauffeur** | `/transporter` | Transport inter-agences |
| **Admin** | `/admin` | Supervision régionale |


### Comptes de test

| Email | Mot de passe | Rôle |
|-------|-------------|------|
| `admin@tizla.com` | `password` | Admin |
| `client@tizla.com` | `password` | Client |
| `livreur@tizla.com` | `password` | Livreur |
| `magasinierA@tizla.com` | `password` | Magasinier A |
| `chauffeur@tizla.com` | `password` | Chauffeur inter-agences |
| `magasinierB@tizla.com` | `password` | Magasinier B |

---

## 2. FLUX GÉNÉRAL

### Schéma de bout en bout

```
┌──────────────────────────────────────────────────────────────────┐
│  ÉTAPE 1 — CLIENT                                                │
│  • Se connecte sur /client                                       │
│  • Remplit le formulaire de création de colis :                  │
│    - Adresse de ramassage (ville + adresse)                      │
│    - Adresse de livraison (ville + adresse)                      │
│    - Description du colis                                        │
│    - Poids moyen (estimation en kg)                              │
│    - Notes ou instructions spéciales                             │
│                                                                  │
└────────────────────────────┬─────────────────────────────────────┘
                             │ statut: pending
                             ▼
┌──────────────────────────────────────────────────────────────────┐
│  ÉTAPE 2 — LIVREUR (Ramassage / Pickup)                          │
│  • Voit les colis disponibles sur /driver                        │
│  • Accepte le colis                          → assigned          │
│  • Se rend à l'adresse de ramassage du client                    │
│  • Le livreur saisit les frais de livraison (BL)                 │
│  • Confirme le ramassage physique            → picked_up         │
│                                                                  │
│  ✅ GÉNÉRATION AUTOMATIQUE DU BON DE LIVRAISON (BL) :           │
│     - Numéro BL unique (ex: BL-2026-00001)                       │
│     - QR Code encodant : ID colis + tracking code + BL number    │
│     - Code-barres (Code 128) avec le numéro de suivi             │
│     - Impression possible en 2 formats :                         │
│       • Format TICKET (thermique, 80mm)                          │
│       • Format FEUILLE A4 (détails complets)                     │
└────────────────────────────┬─────────────────────────────────────┘
                             │ statut: picked_up
                             ▼
┌──────────────────────────────────────────────────────────────────┐
│  ÉTAPE 3 — AGENCE A (Magasinier — Entrée Stock)                  │
│  • Réceptionne le colis du livreur                               │
│  • Scanne le QR Code ou Code-barres du BL                        │
│  • Enregistrement automatique               → agency_a_entry     │
│  • Agrège les colis par destination                              │
│  • Crée un Bon d'Envoi (manifeste) pour l'inter-agence           │
│                                             → transit_prep       │
└────────────────────────────┬─────────────────────────────────────┘
                             │ statut: transit_prep
                             ▼
┌──────────────────────────────────────────────────────────────────┐
│  ÉTAPE 4 — CHAUFFEUR (Transport inter-agences)                   │
│  • Reçoit un Bon d'Envoi = liste des BL de livraison des colis   │
│  • Consulte le manifeste sur /transporter                        │
│  • Charge et scanne chaque colis au départ                       │
│  • Transporte vers l'agence de destination                       │
│                                     → inter_agency_transit       │
└────────────────────────────┬─────────────────────────────────────┘
                             │ statut: inter_agency_transit
                             ▼
┌──────────────────────────────────────────────────────────────────┐
│  ÉTAPE 5 — AGENCE B (Magasinier — Réception)                     │
│  • Réceptionne le camion du chauffeur                            │
│  • Scanne chaque colis à la réception → statut change auto       │
│                                             → agency_b_entry     │
│  • Vérifie la conformité avec le Bon d'Envoi                     │
│  • Signale tout incident (manquant / endommagé)                  │
│  • Affecte chaque colis à un livreur local → delivery_assigned   │
└────────────────────────────┬─────────────────────────────────────┘
                             │ statut: delivery_assigned
                             ▼
┌──────────────────────────────────────────────────────────────────┐
│  ÉTAPE 6 — LIVREUR (Livraison finale — Dernier kilomètre)        │
│  • Reçoit la mission sur /driver                                 │
│  • Déplace chez le destinataire               → delivering       │
│  • Confirme la livraison (scan QR / photo / signature)           │
│                                               → delivered        │
└────────────────────────────┬─────────────────────────────────────┘
                             │ statut: delivered
                             ▼
┌──────────────────────────────────────────────────────────────────┐
│  ÉTAPE 7 — PAIEMENT & CLÔTURE                                    │
│  • Admin valide le paiement                   → paid             │
│  • Client peut noter la livraison (1 à 5 ★)                      │
│  • Facture générée automatiquement et téléchargeable             │
│  • Points de fidélité crédités au client                         │
└──────────────────────────────────────────────────────────────────┘
```

---

## 3. STATUTS ET TRANSITIONS

### Cycle de vie d'un colis

```
pending
  └── assigned          (livreur accepte le ramassage)
        └── picked_up          (livreur confirme ramassage)
              └── agency_a_entry       (magasinier A scanne entrée)
                    └── transit_prep         (manifeste créé)
                          └── inter_agency_transit  (chauffeur part)
                                └── agency_b_entry       (magasinier B réceptionne)
                                      └── delivery_assigned    (affecté à livreur final)
                                            └── delivering          (en cours de livraison)
                                                  └── delivered          (livraison confirmée)
                                                        └── paid              (paiement validé)

À tout moment : → cancelled (annulation possible par Admin/Super Admin)
```

### Tableau des transitions autorisées

| Statut actuel | Nouveau statut | Qui peut faire ça | Action requise |
|---|---|---|---|
| `pending` | `assigned` | Livreur | Cliquer "Accepter" |
| `assigned` | `picked_up` | Livreur | Confirmer ramassage |
| `picked_up` | `agency_a_entry` | Magasinier A | Scanner entrée |
| `agency_a_entry` | `transit_prep` | Magasinier A | Créer manifeste |
| `transit_prep` | `inter_agency_transit` | Chauffeur | Démarrer trajet |
| `inter_agency_transit` | `agency_b_entry` | Magasinier B | Confirmer réception |
| `agency_b_entry` | `delivery_assigned` | Admin / Magasinier B | Affecter livreur |
| `delivery_assigned` | `delivering` | Livreur | Démarrer livraison |
| `delivering` | `delivered` | Livreur | Confirmer livraison |
| `delivered` | `paid` | Admin | Valider paiement |
| Tout statut | `cancelled` | Admin / Super Admin | Annulation forcée |

---

## 4. ESPACE CLIENT

**URL :** `http://localhost:3000/client`  
**Rôle :** `client` ou `b2b_client`

### 4.1 Connexion & Accès

```
1. Aller sur /auth/signin
2. Entrer email + mot de passe
3. Redirection automatique vers /client
```

### 4.2 Sections du Dashboard

```
Dashboard Client
├── 📊 Tableau de bord        (résumé : colis actifs, livrés, points)
├── 📦 Mes Colis              (liste + statuts en temps réel)
├── ➕ Nouveau Colis           (formulaire de création)
├── 🔍 Suivi                  (tracking par code)
├── 💳 Paiements              (historique des paiements)
├── 📄 Bons de Livraison      (téléchargement PDF)
├── 👤 Mon Profil             (édition infos personnelles)
└── 🎁 Parrainage             (inviter des amis, gagner des points)
```

### 4.3 Workflow — Créer un Colis

```
1. Cliquer "Nouveau Colis" ou onglet "Créer"
2. Remplir le formulaire :
   ├── Adresse de ramassage (ville + adresse complète)
   ├── Adresse de livraison (ville + adresse)
   ├── Description du colis
   ├── Poids (kg)
   ├── Frais de livraison (DH)
   └── Notes (optionnel)
3. Cliquer "Créer le colis"
4. API : POST /api/orders
5. Reçoit : code de suivi (ex: TIZ-000003) + confirmation visuelle
6. Le colis apparaît dans "Mes Colis" avec statut: pending
7. Notification WebSocket envoyée au livreur disponible
```

### 4.4 Workflow — Suivre un Colis

```
1. Aller dans "Mes Colis" ou "Suivi"
2. Voir la liste avec badges colorés de statut :
   ├── 🟡 En attente (pending)
   ├── 🔵 Assigné (assigned)
   ├── 🟣 Ramassé (picked_up)
   ├── 🟠 En transit (inter_agency_transit)
   └── 🟢 Livré (delivered)
3. Cliquer sur un colis → voir détail complet
4. Suivi temps réel via WebSocket
```

### 4.5 Workflow — Paiements & Factures

```
1. Aller dans "Paiements"
2. Voir l'historique des paiements
3. Télécharger les bons de livraison
4. Suivre le solde de points de fidélité
```

### 4.6 Workflow — Profil

```
1. Modifier : prénom, nom, téléphone, ville, adresse
2. Changer la photo de profil
3. Changer le mot de passe
4. API : PUT /api/users/[id]
```

---

## 5. ESPACE LIVREUR

**URL :** `http://localhost:3000/driver`  
**Rôle :** `driver`

### 5.1 Connexion & Accès

```
1. Aller sur /auth/signin
2. Email livreur + mot de passe
3. Redirection vers /driver
4. Le livreur doit activer sa disponibilité (toggle On/Off)
```

### 5.2 Sections du Dashboard

```
Dashboard Livreur
├── 🟢 Disponible / Hors ligne    (toggle principal)
├── 📋 Colis Disponibles          (à accepter)
├── 🚚 En Cours                   (colis acceptés/actifs)
├── ✅ Terminés                    (historique livraisons)
└── 💰 Mes Gains                  (total + aujourd'hui)
```

### 5.3 Workflow — Accepter un Ramassage

```
1. Voir la liste "Colis Disponibles" (statut: pending)
   ├── Adresse de pickup
   ├── Adresse de livraison
   ├── Distance estimée
   ├── Frais de livraison
   └── Nom du client
2. Cliquer "Accepter"
3. API : PATCH /api/orders/[id] → { status: "assigned", driver_id: ... }
4. Le colis passe dans "En Cours"
5. WebSocket : le client est notifié ("Livreur assigné")
```

### 5.4 Workflow — Confirmer le Ramassage

```
1. Dans "En Cours", voir le colis assigné
2. Se rendre à l'adresse de pickup
3. Cliquer "Ramassé / Pickup confirmé"
4. API : PATCH /api/orders/[id] → { status: "picked_up" }
5. ✅ Un bon de livraison est créé automatiquement
6. WebSocket : client notifié, admin notifié
7. Obtenir les directions GPS → bouton "Itinéraire"
```

### 5.5 Workflow — Livraison Finale (si livreur du dernier kilomètre)

```
1. Reçoit un colis en statut "delivery_assigned"
2. Cliquer "Démarrer la livraison" → status: delivering
3. Naviguer vers le destinataire (bouton GPS)
4. À la livraison :
   ├── Confirmer la livraison → status: delivered
   └── Optionnel : photo preuve / signature
5. WebSocket : client notifié ("Votre colis a été livré")
6. Les gains sont mis à jour dans "Mes Gains"
```

### 5.6 Workflow — Disponibilité & GPS

```
1. Toggle "Disponible" (en haut du dashboard)
2. API : POST /api/drivers/availability
3. Si disponible + localisation activée → envoie GPS au serveur
4. WebSocket : driver_location_update envoyé toutes les minutes
5. L'admin voit le livreur sur la carte
```

### 5.7 Calcul des Gains

```
totalEarnings = somme des delivery_fee de tous les colis terminés
todayEarnings = affichage du total (le filtre par date est à implémenter)
```

---

## 6. ESPACE AGENCE

**URL :** `http://localhost:3000/agency`  
**Rôle :** `agency` (Magasinier A ou B)

### 6.1 Connexion & Accès

```
1. Email magasinier + mot de passe
2. Redirection vers /agency
3. L'agence est automatiquement identifiée via agency_id du profil
```

### 6.2 Sections du Dashboard

```
Dashboard Agence
├── 📊 Vue d'ensemble          (stock, colis entrants, à transférer)
├── 📥 Colis Entrants          (scanner les colis qui arrivent)
├── 📤 Colis Sortants          (préparer les manifestes)
├── 📋 Manifestes              (gérer les lots inter-agences)
├── 🔍 Recherche               (chercher par code de suivi)
└── 📄 Historique              (tous les mouvements)
```

### 6.3 Workflow — Réceptionner un Colis (Agence A)

```
1. Le livreur dépose le colis à l'agence (statut: picked_up)
2. Magasinier A scanne le code de suivi
3. API : PATCH /api/orders/[id] → { status: "agency_a_entry", agency_a_id: ... }
4. Le colis apparaît en stock agence A
5. Préparer pour le transfert inter-agences
```

### 6.4 Workflow — Créer un Manifeste (Agence A)

```
1. Sélectionner les colis destinés à l'agence B
2. Créer le manifeste (lot de colis)
3. API : POST → createManifest({ order_ids, origin_agency_id, destination_agency_id })
4. Les colis passent en statut: transit_prep
5. Assigner le manifeste à un chauffeur
6. WebSocket : chauffeur notifié
```

### 6.5 Workflow — Réceptionner un Manifeste (Agence B)

```
1. Le chauffeur arrive avec le manifeste inter-agences
2. Magasinier B scanne le manifeste / chaque colis
3. API : PATCH /api/orders/[id] → { status: "agency_b_entry", agency_b_id: ... }
4. Vérifier la conformité (aucun manquant, aucun endommagé)
5. Signaler tout incident si nécessaire
```

### 6.6 Workflow — Dispatcher pour la Livraison Finale

```
1. Colis en statut: agency_b_entry
2. Affecter chaque colis à un livreur local
3. API : PATCH /api/orders/[id] → { status: "delivery_assigned", driver_id: ... }
4. WebSocket : livreur notifié ("Nouvelle mission disponible")
```

---

## 7. ESPACE TRANSPORTEUR

**URL :** `http://localhost:3000/transporter`  
**Rôle :** `transporter` (Chauffeur inter-agences)

### 7.1 Sections du Dashboard

```
Dashboard Transporteur
├── 📋 Manifestes Disponibles    (à accepter)
├── 🚛 En Transit                (trajet en cours)
├── ✅ Terminés                  (historique trajets)
└── 📊 Statistiques             (km parcourus, colis livrés)
```

### 7.2 Workflow — Trajet Inter-Agences

```
1. Voir les manifestes disponibles (créés par Magasinier A)
   ├── Origine : Agence A (ex: Tizla Hub Casablanca)
   ├── Destination : Agence B (ex: Tizla Hub Tanger)
   ├── Nombre de colis dans le lot
   └── Poids total estimé
2. Accepter le manifeste
3. Chargement : scanner/confirmer chaque colis
4. Démarrer le trajet
5. API : updateManifest → { status: "in_transit" }
6. Arriver à l'Agence B
7. Décharger et confirmer la livraison à l'agent de réception
8. API : updateManifest → { status: "completed" }
9. Les colis passent en statut: agency_b_entry
```

---

## 8. ESPACE ADMIN

**URL :** `http://localhost:3000/admin`  
**Rôle :** `admin`

### 8.1 Sections du Dashboard

```
Dashboard Admin
├── 📊 Tableau de Bord          (KPIs, métriques, activité récente)
├── 📦 Suivi des Colis          (tous les colis avec filtres)
│   ├── Recherche globale
│   ├── Filtres (statut, état, client, type)
│   └── Actions sur chaque colis
├── 🧾 BONS
│   ├── Bon de Livraison        (liste + détails + export)
│   ├── Bon d'Envoi
│   ├── Bon de Ramassage
│   └── Bon de Distribution
├── 💰 Facturation
│   ├── Factures
│   └── Paiements en attente
├── 🚨 Réclamations / Incidents
├── 🏢 Gestion Agences
├── 👥 Gestion Utilisateurs
└── 📈 Rapports & Statistiques
```

### 8.2 Workflow — Tableau de Bord (KPIs)

```
À l'ouverture du dashboard, chargement automatique de :
├── Nombre total de colis
├── Colis livrés (30 derniers jours)
├── Colis en cours (assignés + en transit)
├── En attente de ramassage
├── Colis en transit inter-agences
├── Colis annulés
├── Incidents ouverts
├── Paiements en attente
├── SLA estimé (taux de livraison dans les délais)
└── Revenus du jour
```

### 8.3 Workflow — Suivi des Colis

```
1. Voir tous les colis de la plateforme
2. Utiliser les filtres :
   ├── Recherche libre (nom client, ID, statut)
   ├── Numéro de suivi
   ├── Filtre par statut
   ├── Filtre par région/état
   ├── Filtre par client
   └── Filtre par type de colis
3. Cliquer sur un colis → voir détail complet :
   ├── Informations client et livreur
   ├── Adresses pickup et livraison
   ├── Description et frais
   ├── Code de suivi
   └── Historique du statut
4. Actions disponibles :
   ├── Éditer le colis
   ├── Changer le statut
   ├── Assigner/changer le livreur
   └── Annuler le colis
```

### 8.4 Workflow — Gestion des Bons de Livraison

```
1. Menu BONS → Bon de Livraison
2. Voir la liste des bons (créés automatiquement au statut picked_up)
3. Chaque bon contient :
   ├── Numéro BL (ex: BL-2026-00001)
   ├── Commande liée (ID colis)
   ├── Informations client
   ├── Informations livreur
   ├── Adresses pickup et livraison
   └── Date de création
4. Actions :
   ├── Voir les détails
   ├── Télécharger en PDF
   └── Imprimer
```

### 8.5 Workflow — Gérer les Incidents

```
1. Menu Réclamations/Incidents
2. Voir tous les incidents ouverts :
   ├── Colis endommagé
   ├── Colis perdu
   ├── Absence du client
   ├── Refus de livraison
   └── Autre
3. Prendre en charge l'incident
4. Résoudre et clôturer
5. Optionnel : déclencher remboursement
```

### 8.6 Workflow — Valider un Paiement

```
1. Menu Facturation → Paiements en attente
2. Voir les paiements à valider (colis livrés non payés)
3. Valider : API → { status: "paid" }
4. Le client reçoit la confirmation
5. La facture est générée automatiquement
```

---

## 9. ESPACE SUPER ADMIN

**URL :** `http://localhost:3000/super-admin` *(à implémenter)*  
**Rôle :** `super_admin`

### 9.1 Permissions exclusives

```
├── ✅ Créer / supprimer des Admins
├── ✅ Créer / modifier / désactiver des Agences
├── ✅ Accès à TOUS les colis (toutes agences)
├── ✅ Accès à TOUS les paiements et factures
├── ✅ Audit trail complet (qui a fait quoi, quand)
├── ✅ Configuration système :
│   ├── Méthodes de paiement
│   ├── Tarification
│   ├── Paramètres QR / Barcode
│   └── Notifications
└── ✅ Rapports globaux et analytics
```

### 9.2 Workflow — Gestion du Réseau d'Agences

```
1. Créer une nouvelle agence :
   ├── Nom, ville, adresse
   ├── Email et téléphone
   └── Affecter un responsable
2. Activer ou désactiver une agence
3. Voir les statistiques par agence
4. Gérer les flux inter-agences
```

---

## 10. AUTHENTIFICATION

**URLs :**
- Connexion : `/auth/signin`
- Inscription : `/auth/signup`

### 10.1 Workflow — Connexion

```
1. Entrer email + mot de passe
2. API : POST /api/auth/login
3. Vérification bcrypt du mot de passe
4. Réponse : { token, user: { id, email, user_type, ... } }
5. Stockage dans localStorage :
   ├── localStorage.setItem("token", token)
   └── localStorage.setItem("user", JSON.stringify(user))
6. Redirection selon le rôle :
   ├── admin       → /admin
   ├── client      → /client
   ├── driver      → /driver
   ├── agency      → /agency
   ├── transporter → /transporter
   └── super_admin → /super-admin
```

### 10.2 Workflow — Inscription Client

```
1. Choisir le type : Client Normal ou Client B2B
2. Remplir le formulaire :
   ├── Prénom, Nom
   ├── Email (unique)
   ├── Téléphone (+212XXXXXXXXX)
   ├── Ville
   ├── Mot de passe (min. 8 caractères)
   └── Si B2B : Nom entreprise, RC, ICE, téléphone fixe
3. (Optionnel) Photo de profil
4. API : POST /api/auth/register
5. Redirection vers /client après succès
```

### 10.3 Protection des routes

```
Chaque page vérifie au chargement :
1. localStorage.getItem("user") → existe ?
2. user.user_type === rôle attendu ?
3. Si non → redirection vers /auth/signin
```

---

## 11. NOTIFICATIONS TEMPS RÉEL

**WebSocket :** `ws://localhost:3001`

### 11.1 Connexion

```typescript
// Toutes les pages utilisent le hook useWebSocket
const { sendMessage, registerHandler } = useWebSocket("ws://localhost:3001")
```

### 11.2 Événements WebSocket

#### Côté Livreur
| Événement reçu | Déclencheur | Action |
|---|---|---|
| `new_order` | Nouvelle commande créée | Affiche la commande dans "Disponibles" |
| `order_assigned_to_you` | Admin assigne | Notifie le livreur |

#### Côté Client
| Événement reçu | Déclencheur | Action |
|---|---|---|
| `order_status_update` | Changement de statut | Met à jour le statut en temps réel |
| `driver_location_update` | GPS livreur | Met à jour la carte (si disponible) |
| `order_delivered` | Livraison confirmée | Notification "Votre colis est arrivé" |

#### Côté Livreur (émis)
| Événement envoyé | Quand | Données |
|---|---|---|
| `driver_location_update` | Toggle disponible ON | `{ driver_id, latitude, longitude, available }` |
| `order_status_changed` | Action sur commande | `{ orderId, status, driverId }` |

### 11.3 Notifications In-App

Toutes les pages affichent des notifications en overlay (coin supérieur droit) :

```
🔔 "Commande acceptée avec succès"
🔔 "Ramassage confirmé — Bon de livraison créé"
🔔 "GPS ouvert dans un nouvel onglet"
🔔 "Vous êtes maintenant en ligne"
🔔 "Erreur lors de la mise à jour"
```

Les notifications disparaissent automatiquement après 3 secondes.

---

## 📊 Résumé des APIs principales

| Ressource | Méthode | Endpoint | Description |
|---|---|---|---|
| Auth | `POST` | `/api/auth/login` | Connexion |
| Auth | `POST` | `/api/auth/register` | Inscription |
| Colis | `GET` | `/api/orders` | Liste des colis |
| Colis | `POST` | `/api/orders` | Créer un colis |
| Colis | `PATCH` | `/api/orders/[id]` | Mettre à jour statut |
| Colis | `POST` | `/api/orders/[id]/rate` | Noter une livraison |
| Livreur | `POST` | `/api/drivers/availability` | Mettre à jour disponibilité |
| Admin | `GET` | `/api/admin/dashboard` | Statistiques dashboard |
| Navigation | `POST` | `/api/navigation` | Obtenir itinéraire GPS |

---

## 12. TECHNOLOGIES QR CODE & CODE-BARRES

> Comparaison des bibliothèques disponibles pour générer les QR Codes et codes-barres dans le bon de livraison.

### 12.1 Contexte & Besoins

Le bon de livraison (BL) doit contenir :
- **Un QR Code** → encodant `{ id_colis, tracking_code, numero_BL }` → scannable par l'agence / livreur
- **Un Code-barres (Code 128)** → encodant le `tracking_code` (TIZ-000001) → compatible lecteurs laser
- **Impression** → format ticket thermique (80mm) et format A4

---

### 12.2 Comparaison — Génération QR Code

| Critère | `qrcode` (npm) | `react-qr-code` | `qrcode.react` |
|---|---|---|---|
| **Type** | Node.js + Browser | React Component | React Component |
| **Rendu** | PNG / SVG / DataURL | SVG inline | SVG ou Canvas |
| **Taille bundle** | ~100 KB | ~15 KB ✅ | ~20 KB ✅ |
| **Serveur (SSR)** | ✅ Oui (Node) | ❌ Non | ❌ Non |
| **Impression** | ✅ Excellent (PNG HD) | ✅ Bon (SVG vectoriel) | ✅ Bon |
| **Personnalisation** | Couleur, logo, marge | Couleur, taille | Couleur, niveau correction |
| **Maintenance** | ✅ Très actif | ✅ Actif | ✅ Actif |
| **Installation** | `npm i qrcode` | `npm i react-qr-code` | `npm i qrcode.react` |

### 🏆 Recommandation QR Code

> **`react-qr-code`** pour l'affichage dans les pages React (léger, SVG vectoriel = parfait pour impression)  
> **`qrcode`** côté serveur si on génère les BL en PDF via une API route Next.js

```tsx
// Exemple avec react-qr-code
import QRCode from 'react-qr-code'

<QRCode
  value={`TIZ:${order.tracking_code}:BL-2026-00001`}
  size={120}
  level="H"  // Correction d'erreur haute (résistant aux dommages)
  fgColor="#1e3a5f"  // Couleur Tizla
/>
```

---

### 12.3 Comparaison — Génération Code-barres

| Critère | `jsbarcode` | `react-barcode` | `bwip-js` |
|---|---|---|---|
| **Type** | Vanilla JS | React Component | Node + Browser |
| **Formats supportés** | Code128, EAN, QR... | Code128, EAN... | 100+ formats |
| **Rendu** | SVG / Canvas / IMG | SVG | PNG / Buffer |
| **Taille bundle** | ~40 KB ✅ | ~50 KB ✅ | ~300 KB ❌ |
| **Serveur (SSR)** | Partiel | ❌ Non | ✅ Oui |
| **Impression** | ✅ Excellent | ✅ Bon | ✅ Excellent |
| **Facilité d'usage** | ✅ Très simple | ✅ Très simple | Moyen |
| **Installation** | `npm i jsbarcode` | `npm i react-barcode` | `npm i bwip-js` |

### 🏆 Recommandation Code-barres

> **`react-barcode`** pour l'intégration simple dans React (wrapper de jsbarcode)  
> **`jsbarcode`** si on a besoin de plus de contrôle ou de rendu canvas

```tsx
// Exemple avec react-barcode
import Barcode from 'react-barcode'

<Barcode
  value={order.tracking_code}  // ex: TIZ-000001
  format="CODE128"
  width={1.5}
  height={50}
  displayValue={true}
  fontSize={12}
/>
```

---

### 12.4 Génération PDF pour impression

| Critère | `jsPDF` | `@react-pdf/renderer` | `puppeteer` |
|---|---|---|---|
| **Type** | Browser + Node | React Component → PDF | Node.js (headless Chrome) |
| **Rendu** | PDF côté client | PDF côté client ou serveur | PDF côté serveur |
| **QR + Barcode** | ✅ Intégrable (image) | ✅ Intégrable (SVG/image) | ✅ Parfait (HTML → PDF) |
| **Format ticket 80mm** | ✅ Oui (config manuelle) | ✅ Oui | ✅ Oui |
| **Format A4** | ✅ Natif | ✅ Natif | ✅ Natif |
| **Complexité** | Faible ✅ | Moyenne | Haute (serveur requis) |
| **Taille bundle** | ~300 KB | ~150 KB ✅ | N/A (serveur) |

### 🏆 Recommandation PDF

> **`@react-pdf/renderer`** → idéal pour Tizla : composants React → PDF directement,  
> supporte SVG (donc QR Code vectoriel), format A4 et ticket, pas besoin de backend.

```tsx
// Structure du Bon de Livraison en PDF
import { Document, Page, Text, View, Image, StyleSheet } from '@react-pdf/renderer'

const BonDeLivraison = ({ order, qrCodeDataUrl, barcodeDataUrl }) => (
  <Document>
    {/* FORMAT A4 */}
    <Page size="A4" style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.title}>BON DE LIVRAISON</Text>
        <Text>N° BL-2026-{order.id.toString().padStart(5,'0')}</Text>
      </View>
      <View style={styles.body}>
        <Text>Client : {order.client_name}</Text>
        <Text>Adresse pickup : {order.pickup_address}</Text>
        <Text>Adresse livraison : {order.delivery_address}</Text>
        <Text>Frais : {order.delivery_fee} DH</Text>
      </View>
      <Image src={qrCodeDataUrl} style={styles.qr} />
      <Image src={barcodeDataUrl} style={styles.barcode} />
    </Page>
  </Document>
)
```

---

### 12.5 Récapitulatif — Stack retenu pour Tizla

| Besoin | Bibliothèque retenue | Commande |
|---|---|---|
| QR Code (affichage) | `react-qr-code` | `npm i react-qr-code` |
| Code-barres (affichage) | `react-barcode` | `npm i react-barcode` |
| PDF Bon de Livraison | `@react-pdf/renderer` | `npm i @react-pdf/renderer` |
| QR Code (server-side PDF) | `qrcode` | `npm i qrcode` |

> ⚠️ **Note :** `react-qr-code` est déjà dans le projet (`types/qrcode.d.ts` existe).  
> Il faut encore installer `react-barcode` et `@react-pdf/renderer` pour compléter le système d'impression.

---

## 🔗 Démarrage rapide

```bash
# Lancer l'application
npm run dev

# Accéder aux espaces
http://localhost:3000          → Page d'accueil
http://localhost:3000/client   → Espace client
http://localhost:3000/driver   → Espace livreur
http://localhost:3000/agency   → Espace agence
http://localhost:3000/admin    → Espace admin
```

---

*Tizla Delivery © 2026 — Documentation interne*
