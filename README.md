# Mon Livret

Une application de suivi du poids et des repas, pensée pour l'iPhone. Elle marche hors connexion, sans compte ni serveur.

## Tes données

- Tout ce que tu saisis reste **dans le téléphone**. Rien n'est envoyé sur internet.
- Ce dépôt contient l'application et des valeurs d'aliments, **pas ton profil ni ton poids**. Ils arrivent dans l'app par un fichier que tu importes toi-même. Ne mets jamais ce fichier ni une sauvegarde ici.
- L'iPhone peut effacer les données d'une app web si tu ne l'ouvres pas pendant longtemps ou si tu vides les données de Safari. Exporte une sauvegarde par mois : **Plus > Réglages > Exporter mes données**.

## L'installer sur l'iPhone

1. Ouvre l'adresse du site dans **Safari**.
2. Touche **Partager**, puis **Sur l'écran d'accueil**.
3. Ouvre l'app depuis l'icône, puis importe ton profil. Fais-le dans l'app installée : Safari et l'app ont chacun leur mémoire.

## Publier avec GitHub Pages (une seule fois)

Dans le dépôt : **Settings > Pages**, Source « Deploy from a branch », branche `main`, dossier `/ (root)`, puis **Save**. L'adresse apparaît en haut de la page après une ou deux minutes.

Pages est gratuit pour un dépôt **public**. Pour un dépôt privé, il faut un abonnement GitHub payant.

## Modifier l'app

Le plus simple : demande la modification à Claude, en montrant ce dépôt. Sinon :

```
npm install                      # une seule fois, pour les tests
npm run lancer                   # puis ouvre http://localhost:8080
npm run version                  # obligatoire avant chaque publication
npx playwright install chromium  # une seule fois
npm test                         # vérifie toute l'app
git add -A && git commit -m "Ce que j'ai changé" && git push
```

Le téléphone affiche ensuite « Nouvelle version disponible ». Touche **Mettre à jour** : tes saisies sont gardées.

| Fichier | Contenu |
|---|---|
| `index.html`, `styles.css` | Les textes du livret et l'apparence |
| `data/aliments.json`, `data/recettes.json`, `data/cibles.json` | Aliments, recettes, cibles de départ |
| `js/donnees.js` | Enregistrement, sauvegarde, migrations |
| `js/journal.js`, `js/recettes.js`, `js/reglages.js`, `js/livret.js` | Les écrans |
| `sw.js`, `outils/version.mjs` | Mode hors connexion et numéro de version |
| `tests/parcours.mjs` | Test complet sur un écran d'iPhone |

Dans `data/aliments.json`, les valeurs sont pour `ref` (100 g, 100 ml ou une pièce). `null` veut dire « inconnu » : l'app affiche alors « au moins » au lieu de compter zéro.

## Chiffres du livret corrigés

- **Poulet cuit** : le livret donnait 23 g de protéines à un endroit et 31 g à un autre. 31 g est la valeur du poulet cuit, 23 g celle du cru. L'exemple de repas passe de 124 à 148 g de protéines.
- **Bol de flocons « optimal »** : ses ingrédients font ~500 kcal et 34 g de protéines, pas 420 kcal et 17 g.
- **Mug cake au beurre de cacahuète** : ~615 kcal, pas 460 (60 g de beurre de cacahuète font déjà ~370 kcal).
- **Mug cake original** : ~28 g de sucres, pas 55.
- **80/20** : le nombre de semaines restantes ne correspondait pas à l'onglet Calories. Il est maintenant calculé.

## Pas encore fait

- Recherche par nom ou code-barres dans Open Food Facts.
- Comparateur de produits et liste de courses.
- Version App Store : elle demande un compte développeur Apple payant et un Mac avec Xcode. À voir après quelques semaines d'usage.

Cette app n'est pas un outil médical. Pour une question de santé, demande à un médecin.
