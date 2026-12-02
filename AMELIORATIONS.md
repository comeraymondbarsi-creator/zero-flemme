# Zéro Flemme V2.1 : départ quand je veux, mouvements clairs

J'ai testé l'appli. Elle est propre, mais deux choses ne vont pas. Corrige-les sans rien casser du reste, et sans perdre mes données (pas de changement de format sans migration).

## 1. C'est moi qui décide quand je commence

**Le problème.** Quand je touche « C'est parti », l'échauffement démarre tout de suite. Je n'ai pas le temps de me préparer.

**À faire.**

- **Un écran « Prépare-toi » avant toute séance** (complète, mode flemme, Juste 2 minutes). Aucun chrono ne tourne sur cet écran. Il contient :
  - un résumé : durée estimée, nombre de tours, liste des exos avec une miniature animée ;
  - le matériel à préparer, en cases à cocher. Seulement ce dont la séance a besoin (chaise, table, sac, barre), plus « une bouteille d'eau » et « de la place au sol » ;
  - des réglages rapides : coach vocal, métronome, enchaînement automatique ;
  - un gros bouton **« Je suis prêt »**, qui lance un décompte 5-4-3-2-1 (voix + bips), puis le premier mouvement ;
  - un bouton **« Pas maintenant »**, qui revient à l'accueil sans rien compter.
- **Pendant la séance, aucun mouvement chronométré ne démarre tout seul** (échauffement, gainage, cardio final) :
  - l'écran montre l'exo, sa démo animée et un bouton **« Go »** ;
  - le chrono démarre au toucher, après un 3-2-1 ;
  - les repos restent chronométrés ;
  - à la fin d'un repos, j'arrive sur l'exo suivant en attente, sans chrono.
- **Nouveau réglage dans Profil : « Enchaînement automatique »**, désactivé par défaut. Il redonne l'ancien comportement à ceux qui le veulent.
- Pause disponible partout. « Quitter » demande toujours confirmation.
- **Tests Vitest** (`src/logic/player.test.ts`) :
  - avec l'enchaînement automatique désactivé, aucun minuteur d'exercice ne démarre avant une action de l'utilisateur ;
  - avec l'enchaînement automatique activé, l'appli garde le comportement actuel.

Fichiers concernés : `src/logic/player.ts`, `src/player/Player.tsx`, `src/screens/Home.tsx`, `src/screens/Profile.tsx`, l'état et la migration dans `src/logic/state.ts`.

## 2. Des mouvements vraiment clairs

**Le problème.** Le bonhomme en bâtons et les textes ne montrent pas bien comment faire les exercices.

**À faire.**

- **Refaire le personnage** (`src/components/Figure.tsx`, `src/anim/rig.ts`) en gardant le système de poses et de keyframes de `src/anim/poses.ts` :
  - un vrai corps lisible : membres épais aux bouts arrondis, tête, buste avec du volume ;
  - les membres du fond plus foncés que ceux de devant, pour qu'on comprenne la profondeur ;
  - le sol et les accessoires (chaise, table, barre, sac) dessinés proprement ;
  - les muscles qui travaillent mis en évidence en orange.
- **Une démo en 3 temps pour chaque exercice**, dans la fiche et pendant la séance :
  - « Départ », « Milieu », « Retour », avec une image fixe par étape ;
  - l'animation complète au ralenti, puis à vitesse normale ;
  - des boutons Lecture/Pause et Ralenti.
- **Des repères dessinés sur l'image**, 2 au maximum par exo, définis dans `src/data/exercises.ts`. Exemples : flèche qui montre le sens du mouvement, ligne « corps droit », angle « coudes à 45° ».
- **Une partie « Erreurs fréquentes » pour chaque exo** : 1 ou 2 erreurs. On voit l'image ✗ (mauvaise posture) à côté de l'image ✓ (bonne posture). Exemples : dos creusé, genoux qui rentrent, fesses en l'air.
- **Les textes réécrits en 3 puces courtes** : « Place-toi », « Fais », « Attention ». Des phrases simples, 12 mots maximum.
- **Un lien « Voir une vidéo »** qui ouvre dans un nouvel onglet une recherche YouTube avec le nom de l'exo : `https://www.youtube.com/results?search_query=<nom de l'exo>+exercice+technique`.
- **Un écran « Découverte » quand je rencontre un exo pour la première fois** (ou quand je viens de le débloquer). Il s'affiche avant la première série : démo, puces, erreurs fréquentes, bouton « J'ai compris ».
- **Un bouton « Revoir le mouvement » pendant chaque série** : il met la séance en pause et ouvre la démo.
- **Vérifier chaque animation, une par une**, dans `src/screens/AnimGallery.tsx` : une capture Playwright de chaque exo en taille téléphone. Corrige toutes celles qui ne ressemblent pas au vrai mouvement, puis note la liste dans `PLAN.md`.

## Méthode

1. Ajoute ces tâches à `PLAN.md`, dans une section « V2.1 », avec des cases à cocher.
2. Après chaque étape : tests, lint et build, puis corrige.
3. Teste en taille téléphone (390 × 844).
4. À la fin, pousse sur `main` pour redéployer, puis explique-moi en 3 lignes ce qui a changé.
