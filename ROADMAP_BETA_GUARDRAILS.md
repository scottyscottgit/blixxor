# 🛡️ BLIXXOR — ROADMAP GARDE-FOUS & CERTIFICATION PRÉ-BÊTA

> **Doctrine absolue :** Aucun déploiement en version bêta ne sera fait dans un pays sans validation préalable de la matrice de garde-fous métier et des prompts par corps d'état.

---

## 1. MOTEUR DE RATIOS & GARDES-FOUS MÉTIER (BENCHMARK GUARDRAILS)
Système d'alertes visuelles automatiques pour prémunir l'artisan contre tout risque de chiffrage hors marché :
- [ ] **Ratios d'alerte globale par typologie :**
  - Rénovation courante / rafraîchissement : alerte si > 800 - 1 200 $/m² (ou équivalent local).
  - Rénovation lourde / TCE : alerte si > 1 800 - 2 500 $/m².
  - Rénovation très haut de gamme / luxe : seuil adapté avec justification technique.
- [ ] **Plafonds anti-aberrations unitaires :**
  - Évacuation des gravats : détection si coût unitaire aberrant (> 500 $/tonne ou > 200 $/m³).
  - Doublage placo standard : détection si > 80 $/m².
  - Dépose carrelage : détection si > 60 $/m².
- [ ] **Témoins visuels dans l'UI :**
  - 🟢 **Vert** : Dans la médiane du marché local.
  - 🟡 **Orange** : Ratio élevé (invite à vérifier la pénibilité ou les fournitures haut de gamme).
  - 🔴 **Rouge** : Alerte bloquante avant export / validation client.

---

## 2. MATRICE DE BLINDAGE IA PAR PAYS CIBLE (TESTS TÂCHE PAR TÂCHE)
Chaque pays doit passer une batterie de tests unitaires sur chantier réel avant ouverture des accès :

### 🇺🇸 Marché USA (Commercial & Residential)
- [ ] Unités : LF, SF, SY, CY, EA, MH (Man-Hours).
- [ ] Fiscalité : Sales Tax par État (0% à 10.25%) + Majorations O&P 10/10 standard.
- [ ] Validation prompt : Chiffrage salle de bain NYC / San Francisco conforme aux RSMeans.

### 🇫🇷 Marché France & UE (TCE & Artisans Spécialisés)
- [ ] Unités : m², ml, u, forfait, ens.
- [ ] Fiscalité : TVA rénovation 10%, neuf/fourniture seule 20%, énergétique 5.5%.
- [ ] Validation prompt : Respect des terminologies DTU et déboursé horaire moyen FFBT.

### 🇯🇵 Marché Japon (日本 - Artisans & Rénovation)
- [ ] Unités : Tsubo (坪), Ninku (人工 - journée homme), Shiki (式), Hon (本), Heibei (平米).
- [ ] Monnaie & Fiscalité : JPY (0 décimale stricte) + Consumption Tax 10%.
- [ ] Validation prompt : Modèle de calcul par Ninku et déboursé matériel sans centimes.

### 🇰🇷 Marché Corée du Sud (대한민국 - Interior & Remodeling)
- [ ] Unités : Pyeong (평), Poom (품 - homme/jour), Sik (식), Gae (개).
- [ ] Monnaie & Fiscalité : KRW (0 décimale stricte) + TVA 10%.
- [ ] Validation prompt : Décomposition Pyeong/Poom adaptée au marché de Séoul.

### 🇦🇪 🇸🇦 Marché GCC / Moyen-Orient (UAE & Arabie Saoudite)
- [ ] Unités : SQM, LM, CUM, NOS, M-DAYS.
- [ ] Monnaie & Fiscalité : AED / SAR + TVA (5% UAE / 15% KSA).
- [ ] Validation prompt : Séparation claire main-d'œuvre expatriée vs matériaux importés.

### 🇦🇺 Marché Australie (FIFO Mining & Residential)
- [ ] Unités : m², m, EA, HR/SHIFT, TON, LS (Lump Sum).
- [ ] Fiscalité : GST 10%.
- [ ] Validation prompt : Intégration des taux horaires élevés du marché australien.

---

## 3. CHECK-LIST AVANT LANCEMENT BÊTA
- [ ] Batterie de 5 prompts tests automatisés exécutés et réussis sur chaque pays ci-dessus.
- [ ] Zéro écart de calcul possible (le moteur déterministe prévaut sur toute réponse IA).
- [ ] Signature électronique 1-click validée juridiquement par pays.
---

## 4. SÉCURITÉ & INTÉGRITÉ DES AVENANTS (OPTION A)
- [ ] Remplacer les policies RLS `USING (true)` de `project_change_orders` par un accès limité au propriétaire du chantier (auth.uid()).
- [ ] Rendre un avenant au statut `signed` non modifiable (policy UPDATE bloquée ou trigger).
- [ ] Numérotation automatique `order_number` par chantier (N°1, N°2, N°3...).
