# 🚀 Tizla Delivery - Guide de Démarrage Rapide

**Application**: Tizla Delivery  
**Version**: 1.0.0  
**Date**: 13 février 2026

---

## 📌 Avant de Commencer

Assurez-vous d'avoir installé:
- **Node.js** 18+ ([télécharger](https://nodejs.org/))
- **npm** (inclus avec Node.js)

Vérifiez:
```bash
node --version  # v18.x ou plus
npm --version   # v9.x ou plus
```

---

## ⚡ Démarrage Rapide (5 minutes)

### 1️⃣ Accéder au Dossier

```bash
cd "c:\Users\abdou\OneDrive\Desktop\delivery_app"
```

### 2️⃣ Installer les Dépendances

```bash
npm install
```

Attendez **~30 secondes** (première installation).

### 3️⃣ Lancer l'Application

```bash
npm run dev
```

Vous verrez:
```
✓ Ready in 3.3s
✓ Local: http://localhost:3000
```

### 4️⃣ Ouvrir dans le Navigateur

Allez sur: **http://localhost:3000**

🎉 L'application démarre!

---

## 🎯 Pages Principales

### 📊 Admin Dashboard
```
http://localhost:3000/admin
```
- Vue d'ensemble des statistiques
- Gestion des bons de livraison ⭐
- Accès à tous les modules

### 👤 Client Portal
```
http://localhost:3000/client
```
- Créer des commandes
- Suivre les colis
- Gérer le portefeuille

### 🚗 Driver Dashboard
```
http://localhost:3000/driver
```
- Accepter les commandes
- Consulter les livraisons
- Voir les revenus

### 📱 Agence
```
http://localhost:3000/agency
```
- Gérer les colis en stock
- Traiter les transferts
- Statistiques d'agence

---

## 👤 Comptes de Test

Utilisez ces comptes pour tester:

| Email | Mot de passe | Rôle |
|-------|--------------|------|
| `admin@tizla.com` | `password` | 👨‍💼 Admin |
| `client@tizla.com` | `password` | 👥 Client |
| `livreur@tizla.com` | `password` | 🚗 Livreur |
| `magasinierA@tizla.com` | `password` | 📦 Magasinier A |
| `chauffeur@tizla.com` | `password` | 🚚 Chauffeur |
| `magasinierB@tizla.com` | `password` | 📦 Magasinier B |

---

## 🎯 Premier Test - Bon de Livraison

### Accès Direct

1. Allez sur: **http://localhost:3000/admin**
2. Menu Latéral → **BONS** → **Bon de livraison**

### Ce que vous Verrez

#### ✅ 3 Bons de Livraison Préconfigurés

| # | Client | Statut | Couleur |
|---|--------|--------|---------|
| BL-2026-001 | Hassan Ahmad | Récupéré 📦 | Violet |
| BL-2026-002 | Fatima El Mansouri | En transit 🚛 | Orange |
| BL-2026-003 | Karim Brahim | Livré ✅ | Vert |

#### ✅ Cartes de Statistiques

```
┌──────────────────────────────────┐
│ Créés aujourd'hui: 1             │
│ En transit: 1                    │
│ Livrés: 1                        │
└──────────────────────────────────┘
```

#### ✅ Actions Disponibles

- 👁️ **Voir détails** - Affiche les informations complètes
- 📥 **Télécharger PDF** - Export du bon
- 🖨️ **Imprimer** - Impression directe

---

## 📋 Structure du Projet

```
delivery_app/
├── app/
│   ├── admin/           ← 👨‍💼 Admin Dashboard
│   ├── client/          ← 👥 Client Portal
│   ├── driver/          ← 🚗 Driver Dashboard
│   ├── agency/          ← 📦 Agency Management
│   ├── api/             ← 🔌 API Routes
│   └── ...
├── components/          ← 🧩 Composants Réutilisables
├── lib/                 ← 🔧 Utilitaires
├── public/              ← 🖼️ Assets Statiques
└── package.json         ← 📦 Dépendances
```

---

## 🔧 Commandes Utiles

### Développement

```bash
# Démarrer le serveur de dev
npm run dev

# Arrêter: Ctrl+C

# Recharger: Sauvegardez un fichier
```

### Production

```bash
# Build pour production
npm run build

# Démarrer le serveur prod
npm run start
```

### Qualité du Code

```bash
# Linter TypeScript
npm run lint

# Formater le code
npm run format
```

---

## 🐛 Dépannage

### ❌ "Port 3000 déjà utilisé"

```bash
# Utiliser un autre port
npm run dev -- -p 3001
```

Puis allez sur: **http://localhost:3001**

---

### ❌ "npm: command not found"

```bash
# Node.js n'est pas installé
# Allez sur https://nodejs.org/ et installez Node.js

# Vérifiez après installation
node --version
npm --version
```

---

### ❌ "L'app est vide"

```bash
# Attendez 5-10 secondes de chargement
# Puis rafraîchissez: F5 ou Ctrl+R

# Vérifiez les erreurs: F12 → Console
```

---

### ❌ "Erreur "module not found"

```bash
# Réinstallez les dépendances
npm install

# Ou nettoyez et réinstallez
rm -r node_modules
npm install
```

---

## 📊 Données d'Exemple

### Bons de Livraison (Pré-remplis)

```json
{
  "BL-2026-001": {
    "client": "Hassan Ahmad",
    "city": "Rabat",
    "status": "picked_up",
    "driver": "Mohamed Said"
  },
  "BL-2026-002": {
    "client": "Fatima El Mansouri",
    "city": "Fez",
    "status": "in_transit",
    "driver": "Ahmed Bennani"
  },
  "BL-2026-003": {
    "client": "Karim Brahim",
    "city": "Tangier",
    "status": "delivered",
    "driver": "Mustafa Hassan"
  }
}
```

### Agences

```
1. Agadir
2. Casablanca  ← Hub principal
3. Marrakech
4. Rabat
5. Fes
6. Tanger
```

---

## 🌐 Environnement

### Variables d'Environnement

Créez un fichier `.env.local`:

```env
# Optionnel - Utilise les défauts
NEXT_PUBLIC_API_URL=http://localhost:3000
NEXT_PUBLIC_WS_URL=ws://localhost:3001
```

---

## 📈 Prochaines Étapes

Après le démarrage:

1. ✅ **Testez l'Admin** → Bon de Livraison
2. ✅ **Explorez les Pages** → Client, Driver, Agency
3. ✅ **Consultez les Données** → F12 → Network
4. ✅ **Modifiez le Code** → Puis Ctrl+S pour recharger
5. ✅ **Connectez une Base** → MySQL/PostgreSQL (optionnel)

---

## 📚 Documentation Complète

Dans le projet, vous trouverez:

- `IMPLEMENTATION_COMPLETED.md` - Résumé du travail
- `TEST_GUIDE.md` - Guide de test détaillé
- `CODE_CHANGES.md` - Modifications technique
- `API_REFERENCE.md` - Documentation des endpoints
- `README.md` - Ce fichier

---

## 🆘 Support

### Où Chercher

1. **Console du Navigateur** (F12 → Console)
2. **Terminal** (Logs du serveur npm)
3. **Documentation** (fichiers .md du projet)

### Erreurs Communes

| Erreur | Solution |
|--------|----------|
| "Port en use" | `npm run dev -- -p 3001` |
| "Module not found" | `npm install` |
| "Blank page" | F5, attendez 5s |
| "Cannot read property" | F12, vérifiez les erreurs |

---

## 🎉 C'est Prêt!

Vous pouvez maintenant:

✅ Lancer l'application  
✅ Tester le Bon de Livraison  
✅ Explorer toutes les pages  
✅ Modifier le code en live  
✅ Voir les changements s'appliquer  

---

## 📞 Aide Rapide

**Q: Comment arrêter l'app?**  
A: Appuyez sur **Ctrl+C** dans le terminal

**Q: Comment recharger l'app?**  
A: Sauvegardez un fichier (Ctrl+S) ou rafraîchissez le navigateur (F5)

**Q: Où sont les données?**  
A: Dans `lib/database.ts` (données mock)

**Q: Comment se connecter?**  
A: Utilisez les comptes de test (voir ci-dessus)

**Q: Peut-on éditer les données?**  
A: Oui, modifiez `lib/database.ts` et la page recharge automatiquement

---

## 🏁 Commandes Récapitulatif

```bash
# Démarrer
npm run dev

# Arrêter
Ctrl+C

# Réinstaller si problème
npm install

# Vérifier les versions
node -v
npm -v
```

---

## 🚀 Démarrage en 3 Secondes

```bash
cd delivery_app && npm run dev
```

**Puis ouvrez**: http://localhost:3000

**Allez à**: Admin → Bons → Bon de Livraison

✨ **Profitez!** ✨

---

*Dernière mise à jour: 13 février 2026*  
*Application: Tizla Delivery v1.0.0*  
*État: ✅ Production Ready*
