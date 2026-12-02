# Plan Zéro Flemme V2

La V1 est rangée dans `reference/index.html` (ne pas la modifier).
Après chaque étape : `npm test` + `npm run build`, puis on coche.

## Choix techniques

- Vite + React + TypeScript, sans serveur. PWA avec `vite-plugin-pwa` (service worker maison en mode `injectManifest`).
- Données : un seul document d'état dans IndexedDB (Dexie), même forme que la V1 (`zero-flemme-v1`) + champs V2 optionnels. Comme ça, le JSON de « Copier mes données » de la V1 s'importe tel quel.
- Logique pure dans `src/logic/` (aucun accès au DOM), testée avec Vitest.
- Séance guidée = machine à états pure (`src/logic/player.ts`) qui renvoie des « effets » (voix, bips) ; React ne fait que l'afficher.
- Animations : personnage SVG articulé, poses calculées en TypeScript (cinématique inverse) puis transformées en `@keyframes` CSS.
- Polices Barlow / Barlow Condensed embarquées (hors ligne).

## Étapes

- [x] 1. Mise en place : V1 dans `reference/`, Vite + React + TS, ESLint, Prettier, Vitest
- [x] 2. Catalogue d'exercices + logique pure (progression, plan de séance, XP, semaines, jokers, badges, test de départ) + tests
- [x] 3. Stockage Dexie + export / import (compatible V1) + tests
- [x] 4. Style V1 (orange, encre, Barlow, mode sombre), navigation en bas, onboarding complet
- [x] 5. Écrans : Aujourd'hui, Arbre, Progrès (graphiques, records, historique, test du mois), Profil (règles santé)
- [x] 6. Séance guidée : machine à états testée, chrono, gainage (5 s de prépa, changement de côté), repos auto, +15 s / passer / pause, bips, vibrations, Wake Lock, voix FR, défi cardio, bouton « Douleur »
- [x] 7. Animation SVG de chaque exercice (séance + fiche) + métronome de tempo
- [x] 8. Anti-flemme : Juste 2 minutes, mode flemme, jamais deux fois de suite, jokers, calendrier, quête du jour, défi de la semaine
- [x] 9. Rappels : fichier .ics récurrent + notifications sans serveur
- [x] 10. Récompenses animées (niveau, badge) avec `prefers-reduced-motion`
- [x] 11. PWA : manifest, icônes (192, 512, maskable, apple-touch), service worker, 100 % hors ligne
- [x] 12. Test dans le navigateur en taille téléphone + corrections
- [x] 13. Déploiement gratuit (GitHub Pages) + README en français simple

## V2.1 : départ quand je veux, mouvements clairs (voir `AMELIORATIONS.md`)

Choix : l'état passe en version 3 avec migration douce (`autoChain` désactivé par défaut,
`seen` = exos déjà faits dans l'historique). Une sauvegarde V1 ou V2 s'importe toujours.

### 1. C'est moi qui décide quand je commence

- [x] État : réglage « Enchaînement automatique » (désactivé par défaut) + exos déjà vus, avec migration + tests
- [x] Machine de séance : décompte 5-4-3-2-1 au départ, exos chronométrés en attente d'un « Go » + 3-2-1, pause partout, écran « Découverte » ; tests auto/manuel
- [x] Écran « Prépare-toi » avant toute séance (résumé, matériel à cocher, réglages rapides, « Je suis prêt », « Pas maintenant »)
- [x] Séance : bouton « Go », « Revoir le mouvement », pause partout, « Quitter » toujours confirmé ; réglage dans Profil

### 2. Des mouvements vraiment clairs

- [x] Données : 3 puces (Place-toi / Fais / Attention, 12 mots max), 2 repères max, 1-2 erreurs fréquentes, muscles travaillés, pour chaque exo + tests
- [x] Nouveau personnage : membres épais arrondis, buste avec volume, profondeur (fond plus foncé), muscles en orange, sol et accessoires dessinés
- [x] Démo en 3 temps (Départ / Milieu / Retour), ralenti puis vitesse normale, Lecture/Pause, Ralenti, repères dessinés
- [x] Erreurs fréquentes (image ✗ à côté de l'image ✓) + lien « Voir une vidéo »
- [x] Écran « Découverte » au premier passage d'un exo (ou juste débloqué)
- [x] Captures Playwright de chaque animation (390 × 844), correction de celles qui ne ressemblent pas au vrai mouvement
- [x] Test en 390 × 844, puis redéploiement (en ligne et vérifié le 2 décembre 2026)

### Animations vérifiées une par une (captures Playwright : `npm run capture`)

Les 48 animations (34 exos, 8 échauffements, 6 défis cardio) ont été capturées en 390 × 844 et relues.
Corrigées :

- **l1 Y-T-W au sol** : vue de côté illisible (le « T » ressemblait à un bras levé vers le plafond)
  → dessinée vue de dessus : Y, T et W se reconnaissent. Erreur montrée : bras pliés en Y.
- **c5 Hollow body groupé** : bras et genoux emmêlés → bras tendus le long des tibias.
- **w1 / f3 Jumping jacks** et **f6 Patineur** : vus de face, mais dessinés avec un œil et des pieds
  de profil → plus d'œil, pieds tournés vers l'extérieur.
- **g3 / g4 erreur « genou trop en avant »** : différence trop discrète → pied avant nettement reculé.
- **Flèches de sens** (l3, l4, l5, l7, l8, l9, c7, c9, g1, g2, g4, g5, g6, g7, g8, p1, p3 à p7) :
  au « Départ » elles montrent la phase qui suit, au « Retour » la flèche inverse avec son propre texte
  (« tire », « pousse », « remonte »…). Les gainages gardent leurs flèches.
- **Textes des repères** qui sortaient du cadre (l2, c5, c6, c7…) → coupés sur 2 lignes et gardés dedans.

## Notes de reprise

- Tests : `npm test` (242 tests), `npm run lint`, `npm run build` : tout passe.
- V2.1 testée en 390 × 844 (clair et sombre) avec Playwright : `node scripts/capture-screens.mjs`
  (Prépare-toi, décompte, Go, 3-2-1, Découverte, série, Revoir le mouvement, pause).
- Testé dans le navigateur en 375 × 812 (clair et sombre) : onboarding, accueil, séance complète
  (échauffement, séries, repos, gainage, douleur, défi cardio, ressenti, résultat, récompenses),
  arbre, progrès, profil, import V1, bouton retour, mode hors ligne (service worker).
- En ligne : https://comeraymondbarsi-creator.github.io/zero-flemme/ (déployé par GitHub Actions à chaque `git push`).
