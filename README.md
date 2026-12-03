# Coach — sport, alimentation, planning

Application web installable (PWA) qui marche hors ligne. Les données restent **sur le téléphone** (IndexedDB).

## Lancer l'app sur le PC

```powershell
npm install
npm run dev
```

Ouvre ensuite http://localhost:5173.

## Déploiement (GitHub Pages)

À chaque `git push` sur `main`, GitHub Actions construit l'app (voir `.github/workflows/deploy.yml`) et la publie sur `https://<ton-pseudo>.github.io/coach/`.

### Première mise en ligne

1. **Installer Git** : dans PowerShell, `winget install --id Git.Git -e`, puis ferme et rouvre le terminal.
2. **Créer un compte** sur https://github.com.
3. **Créer un dépôt** : bouton « New repository », nom `coach`, **Public**, sans cocher README / .gitignore / licence.
4. **Activer Pages** : dans le dépôt, Settings → Pages → Source : **GitHub Actions**.
5. **Envoyer le code** depuis le dossier `coach` :
   ```powershell
   git init
   git add .
   git commit -m "Étape 1"
   git branch -M main
   git remote add origin https://github.com/<ton-pseudo>/coach.git
   git push -u origin main
   ```
   À la première fois, une fenêtre te demande de te connecter à GitHub.
6. Onglet **Actions** du dépôt : attends la coche verte (1-2 min). L'app est alors en ligne.

### Mises à jour suivantes

```powershell
git add .
git commit -m "Description du changement"
git push
```

Sur le téléphone, l'app se met à jour toute seule à la réouverture suivante (parfois il faut la fermer et la rouvrir deux fois).

## Installer sur Android

1. Ouvre `https://<ton-pseudo>.github.io/coach/` dans **Chrome**.
2. Menu ⋮ → **Ajouter à l'écran d'accueil** → **Installer**.
3. Lance l'app depuis son icône : elle s'ouvre en plein écran et marche sans réseau.

## Structure

- `src/data/program.ts` : exercices, séances A/B/C, consignes, alternatives.
- `src/db.ts` : base locale (Dexie).
- `src/lib/` : rotation et phases, sauvegarde JSON, son / vibration / écran allumé.
- `src/pages/` et `src/components/` : écrans.
