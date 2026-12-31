# Ajouter un monde (jouer/mondes.js)

Un monde = un fichier `jouer/monde-xxx.js` = un chargement. Pendant qu'on y est, la carte principale n'existe plus (blocs, objets, ennemis, véhicules, mer, missions) ; elle revient intacte au retour. Rien d'un monde n'est visible depuis la carte.

1. Récupérer `jouer/mondes.js`, `jouer/ocean-realisme.js` et `outils/brancher-mondes.py` (branche `chargeur-mondes`).
2. Ajouter son fichier à `MONDES` dans `outils/brancher-mondes.py`, puis lancer `python3 outils/brancher-mondes.py` (relançable, en dernier). Un fichier modifié après une mise en ligne : augmenter son `?v=`.
3. Exemple complet : `outils/monde-exemple.js`.

## Déclarer
```js
MCMondes.monde({
  id: 'chevaliers', nom: 'Le Temps des Chevaliers', texte: 'phrase de l\'écran de chargement', couleur: '#ffd34d',
  rayon: 600, centre: { x: 0, z: 0 },          // limite du monde (le joueur est retenu au bord)
  arrivee: { x: 0.5, z: 0.5, yaw: 0 },         // y facultatif (posé sur le sol) ; peut être une fonction (O)
  terrain: function (x, z, T, v) { T.h = 22; T.bloc = v.GRASS; T.dessous = v.DIRT; T.roche = v.STONE; T.eau = 20; T.plante = 0; },
  detail: function (x, y, z, h) { return 0; }, // facultatif : bloc profond (minerai, 0 = roche)
  chantier: function (C, v) { },               // constructions gardées tout le temps (petites, près de l'arrivée)
  zones: [{ id: 'chateau', x: 200, z: 0, r: 60, f: function (C, v) { }, apres: function (O) { } }], // bâties quand on approche, retirées loin
  palette: { top, bottom, fog, sun, hs, hg, near, far, sunI, elev, hi, exp, bloom, stars }, // ou function (O) : changeable à tout moment
  soleil: { x, y, z }, gravite: 0.35, nuages: false, musique: 'depart',  // musique : texte ou function (O)
  protege: function (x, y, z, O) { return false; },                      // blocs que le joueur ne peut pas changer
  mission: function (O) { return { id, icone: '⭐', titre, aide, cible: { x, y, z }, n: 1, total: 12, progres: '2/3' }; } // ou null
});
```
`T.h` = nombre de blocs, donc on marche à y = h. Hauteur maximale 255. z entre -2000 et 2000, x entre -30000 et 30000.
Règle d'or des zones : `f` ne construit que dans son rayon `r`, toujours pareil (hasard à graine : `C.hasard`), et sans changer d'état.

Outils C : get, set, boite, vide, salle, dessus(x, z), fond(x, z), hasard, bruit, fbm, lisse, dSeg, dLigne, poi. Ici `C.set(x, y, z, 0)` creuse vraiment (dans ocean.js il fallait `creux`).

## Contenu
```js
MCMondes.module('chevaliers', { id: 'base',
  etat: function () { return { n: 0 }; },   // this.s, gardé dans la sauvegarde (données simples seulement)
  init: function (O) { },                   // à CHAQUE entrée : remettre pnj, objets... selon this.s
  arrive: function (O, premiere) { },       // écran de chargement fini
  update: function (dt, O) { }, sync: function (O) { }, ko: function (O) { }, fin: function (O) { } });
```
Outils O : ceux de l'océan (pnj, objet, coffre, ennemi, tir, blocs, dire, popup, toast, bandeau, bravo, payer, tp, fondu, pressE, dist, pres, soigner, blesser, son, eclat, medaille...) plus :
- `O.monstre('toilet' | 'creeper' | 'mutant'..., { x, z, y })`, `O.voiture({ x, z, yaw, nom, modele })`, `O.vehicule(v)` (fait maison : pos, vel, yaw, model, def..., update(dt, input, conduit)) ;
- `O.palette({ top: 0x001100 })` change le ciel en direct, `O.palette(null)` revient ; `O.repere = { x, y, z }` : où l'on réapparaît ;
- `O.racine.add(objet3d)` : tout ce qui est ajouté à la scène dans un monde est retiré et rendu à la mémoire en sortant. Ne jamais garder un modèle d'une entrée à l'autre : le refaire dans `init`.
- Pas de bateau (la mer reste sur la carte) ; on nage dans `T.eau`.

## Voyager
- `MCMondes.aller('chevaliers', { arrivee, retour, texte, fin: function (O) {} })` : part au pas de jeu suivant. Marche aussi d'un monde à l'autre. `retour` = où revenir sur la carte (sinon, là d'où on est parti).
- `MCMondes.retour({ x, y, z, yaw, fin })` : sans position, revient d'où l'on est parti.
- `MCMondes.actuel()` ('iles' sur la carte), `MCMondes.dedans()`, `MCMondes.lire('chevaliers', 'base')` : état d'un module, lisible depuis la carte.
- Armes, argent, vie, tenue et compagnon suivent le joueur. La partie est enregistrée au départ, à l'arrivée et comme d'habitude ; rechargée dans un monde, elle y revient.
- La porte se met sur la carte avec un module `MCOcean.module` ou un pnj qui appelle `MCMondes.aller`.
- Pour essayer : `?test=1` puis `__game.start(); MCMondes.aller('chevaliers'); advanceTime(100)`.

## Les 8 anciens mondes parallèles (neant, palais, crypte, cristal, chaos, abime, grisaille, abysses)
Rien à changer pour eux : même `I.world`, mêmes coordonnées, même `game.goTo('cristal')`. `mondes.js` les retire de la carte avant de poser la mer et ne les remet que lorsqu'on y entre. Conséquences :
- depuis la carte, il n'y a plus que la mer à leur place (plus de rochers ni de brume : `MCOcean.interdits` et `MCOcean.vol` sont vides) : on peut y construire des îles ou des terres ;
- pour changer un bloc d'un ancien monde depuis la carte, passer par `world.set` (rangé au bon endroit), jamais `setRaw` ;
- `world.edits` ne contient que les blocs du monde où l'on est. La liste entière : `MCMondes.tousLesBlocs()`. La sauvegarde garde une seule liste `edits` comme avant ; `mods.mondes.mer` et `mods.mondes.anc` gardent les rares blocs dont les coordonnées prêtent à confusion.

## Réunir avec une autre branche
Conflit attendu dans `jouer/index.html` seulement : garder celui de l'autre branche, puis relancer `python3 outils/brancher-mondes.py`. Essayé avec `terres-vivantes` (1e202f7).
