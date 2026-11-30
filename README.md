# NG Environnement — site 2027 (version statique)

Site de l'association **NG Environnement** (Nouvelle Gestion Environnement), association loi 1901 : manger à sa faim, Internet pour Tous et solidarité, en France et en Afrique.

## Contenu

- `index.html` : la page d'accueil complète (une seule page, navigation par ancres)
- `assets/logos/` : les logos de la charte graphique 2027
- `assets/js/globe.js` : le globe 3D interactif de l'équipe (aucune librairie externe)
- `assets/js/globe-data.js` : la liste des pays (nom, coordonnées, étiquette, texte)

Les polices Poppins et Inter sont chargées depuis Google Fonts.

## Mise en ligne (GitHub Pages)

Settings → Pages → *Deploy from a branch* → `main` / `(root)`.

## À compléter

- **Photos** : chercher `class="ph"` dans `index.html` et remplacer chaque bloc hachuré par une balise `<img src="assets/img/....jpg" alt="...">` de même taille.
- **Membres de l'équipe** : remplacer les blocs « [Nom, rôle] » dans la section `#equipe`, et compléter le champ `txt` des pays dans `globe-data.js`.
- **Jauge de la Campagne 2026** : ajuster `width: 4%` selon le montant réellement collecté.
