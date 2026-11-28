# Contrée entre amis 🃏

Une appli de **belote coinchée (contrée)** pour jouer à 4 en ligne, chacun sur son téléphone.
Elle s'installe sur l'écran d'accueil comme une vraie appli (Android et iPhone).

- Parties privées avec un code à 4 caractères (ou un lien à partager)
- Enchères de 80 à 160 et capot, coinche (×2) **à la volée** et surcoinche (×4)
- Jeu dans le sens inverse des aiguilles d'une montre
- Règles de pose vérifiées automatiquement : fournir, couper, surcouper, monter à l'atout
- Belote-rebelote annoncée automatiquement, dix de der, capot
- Score automatique, historique des donnes, dernier pli
- Robots pour compléter la table s'il vous manque des joueurs
- Si quelqu'un perd la connexion, il retrouve sa place en rouvrant l'appli

Aucune dépendance à installer : il suffit de Node.js 18 ou plus récent.

---

## 1. Mettre l'appli en ligne gratuitement (environ 10 minutes)

Il faut un serveur pour que vos téléphones se parlent. **Render** en propose un gratuitement.

### a) Mettre le code sur GitHub
1. Crée un compte sur **github.com** (gratuit).
2. Clique sur **New repository**, donne-lui un nom (par ex. `contree`), puis **Create repository**.
3. Clique sur **uploading an existing file**, glisse **tout le contenu** du dossier `contree`
   (les fichiers `server.js`, `game.js`, `package.json`, `render.yaml` et le dossier `public`),
   puis clique sur **Commit changes**.

### b) Lancer le serveur sur Render
1. Crée un compte sur **render.com** avec « Sign in with GitHub ».
2. Clique sur **New +** → **Web Service**, puis choisis ton dépôt `contree`.
3. Réglages :
   - Runtime : **Node**
   - Build Command : `npm install`
   - Start Command : `node server.js`
   - Instance type : **Free**
4. Clique sur **Create Web Service**. Après 1 à 2 minutes, Render te donne une adresse du type
   `https://contree-xxxx.onrender.com`. **C'est l'adresse de ton appli.**

> ℹ️ Avec l'offre gratuite, le serveur se met en veille après 15 minutes sans joueur.
> La première ouverture peut alors prendre jusqu'à une minute, c'est normal.
> Les parties en cours sont perdues quand le serveur se met en veille ou redémarre.

## 2. Installer l'appli sur les téléphones

Envoie l'adresse à tes amis, puis chacun l'ouvre :

- **Android (Chrome)** : bouton « Installer l'appli » sur l'accueil, ou menu ⋮ → **Installer l'application**.
- **iPhone (Safari)** : bouton Partager ⬆️ → **Sur l'écran d'accueil**.

L'icône « Contrée » apparaît alors à côté des autres applis.

## 3. Jouer

1. Une personne crée la partie et touche **Inviter des amis** pour envoyer le lien (ou donne le code).
2. Les autres rejoignent avec le code. Chacun choisit sa place : **ton partenaire est en face de toi**.
3. S'il manque du monde, l'hôte ajoute des robots.
4. L'hôte choisit le nombre de points (500 à 2000) et lance la partie.

## Règles de comptage

Au début de la partie, l'hôte choisit le mode de comptage :

**Points faits**
| Situation | Attaque | Défense |
|---|---|---|
| Contrat réussi | contrat + ses points | ses points |
| Coinché/surcoinché réussi | contrat × 2 (ou × 4) + 160 | 0 |
| Contrat chuté | 0 | 160 + contrat (× coinche) |

**Points annoncés**
| Situation | Attaque | Défense |
|---|---|---|
| Contrat réussi | contrat (× coinche) | 0 |
| Contrat chuté | 0 | 160 + contrat (× coinche) |

- Le contrat est réussi si l'attaque atteint son annonce, **belote comprise**.
- **La belote doit être annoncée** : en posant le roi ou la dame d'atout, le joueur qui a les deux
  choisit « Belote ! ». S'il ne dit rien à ce moment-là, elle est perdue. La rebelote est annoncée
  automatiquement avec la deuxième carte. Une belote annoncée vaut +20 points pour son équipe.
- Un capot (tous les plis) compte 250 points de cartes. Un capot annoncé exige les 8 plis.
- Coinche à la volée : un adversaire du preneur peut coincher à tout moment des enchères, même si ce
  n'est pas son tour. Les deux joueurs de l'attaque peuvent alors surcoincher.
- Si tout le monde passe, on redistribue.

Pour changer une règle, tout se trouve dans `game.js` (fonction `score`).

## Essayer sur ton ordinateur

```bash
node server.js
```
Puis ouvre http://localhost:3000. Pour tester à plusieurs sur le même Wi-Fi, ouvre
`http://IP-de-ton-ordi:3000` sur les téléphones. L'installation sur l'écran d'accueil
nécessite en revanche l'adresse en `https://` donnée par Render.

Tests automatiques (30 parties simulées entre robots) : `npm test`
