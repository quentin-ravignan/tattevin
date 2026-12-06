# Tattevin · caisse et stock des ventes privées (démo)

Version de démonstration, en marque blanche, d'une application de caisse et de stock pour les ventes privées d'une maison de vins.

- **Mode démo** : aucune base de données distante, aucun terminal de paiement. Les ventes, la caisse, les paiements carte, les envois de factures et les synchronisations sont simulés. Les données sont fictives et restent dans le navigateur (bouton « Réinitialiser » en bas à gauche).
- **Connexion** : compte de démonstration, sans mot de passe.

## Fonctionnement

| Dossier | Rôle |
| --- | --- |
| `white-label/transform.mjs` | Recopie l'app source, applique le nom Tattevin, la palette bordeaux, le logo et le mode démo, puis vérifie qu'aucune trace de la marque d'origine ne subsiste (sinon : erreur, rien n'est publié). |
| `white-label/static/` | Fichiers propres à Tattevin : `demo.js` (base locale qui remplace le client de base de données), `demo-after.js` (terminal de paiement simulé, bandeau démo), logo, illustrations, contenus fictifs. |
| `docs/` | Site généré (ne pas modifier à la main : il est réécrit à chaque synchro). |
| `.github/workflows/synchro.yml` | Toutes les 5 minutes, regarde si l'app source a changé ; si oui, régénère `docs/` et publie sur GitHub Pages. |

Lancer la transformation à la main :

```sh
node white-label/transform.mjs <dossier-de-l-app-source> docs
```
