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

## Notes de reprise

- Tests : `npm test` (158 tests), `npm run lint`, `npm run build` : tout passe.
- Testé dans le navigateur en 375 × 812 (clair et sombre) : onboarding, accueil, séance complète
  (échauffement, séries, repos, gainage, douleur, défi cardio, ressenti, résultat, récompenses),
  arbre, progrès, profil, import V1, bouton retour, mode hors ligne (service worker).
- En ligne : https://comeraymondbarsi-creator.github.io/zero-flemme/ (déployé par GitHub Actions à chaque `git push`).
