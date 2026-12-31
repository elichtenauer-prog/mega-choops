# Créer une cinématique dans Mega Choops

Outil : `jouer/cine.js` (`window.MCCine`). Scènes du jeu : `jouer/cine-scenes.js`. Branchement : `python3 outils/brancher-cine.py`, à lancer en dernier, après `brancher-heros.py`. Augmenter `?v=` dans index.html ET dans le script pour chaque fichier changé.

## Le plus simple

```js
MCCine.jouer({
  id: 'mon-monde-arrivee',   // nom unique
  une: true,                 // une seule fois par partie (noté dans la sauvegarde)
  plans: [
    { de: { p: [10, 80, 5], l: [0, 76, 0], f: 50 },      // caméra au départ : place, point regardé, zoom, r = penché
      a:  { p: [4, 77, 3],  l: [0, 77, 0], f: 42 },      // caméra à la fin
      duree: 3, doux: 'doux', titre: { titre: 'LE COLISÉE', texte: 'Rome, il y a 2000 ans', couleur: '#ffd34d' }, titreA: .6,
      debut: function (S) { MCCine.FX.onde([0, 76, 0], { couleur: 0xffd34d }); MCCine.son('boum'); } },
    { de: { p: [4, 77, 3], l: [0, 77, 0], f: 42 }, duree: .8, versJeu: .8 }   // retour en douceur dans la vue du joueur
  ],
  fin: function (passee) { /* tout ce qui change le jeu se fait ICI */ }
});
```

`p` et `l` : `[x, y, z]`, un Vector3, ou une fonction `(k)` qui rend l'un des deux (k va de 0 à 1).

## Règles

1. **Tout ce qui change le jeu (téléporter, donner un objet, faire naître un ennemi) va dans `fin`.** `fin` est toujours appelée une fois, même si l'enfant passe la scène ou a coupé les cinématiques dans Pause.
2. Pendant la scène le jeu est figé et le joueur ne perd pas de vie. `monde: 1` laisse vivre les ennemis, l'eau et les plantes (0.3 = au ralenti).
3. 2 à 8 secondes. Personnages entiers à l'image (tête et pieds), jamais de gros plan. Pas de sang.
4. Texte : une phrase courte par plan. La durée du plan s'allonge toute seule pour laisser lire un enfant de 7 ans.
5. Un lieu loin du joueur : `ancre: [x, y, z]`, sinon le téléphone ne fabrique pas le décor.
6. Une annonce `hud:popup` marquée `legendary` devient toute seule une petite scène. Pour choisir la sienne : `MCCine.surAnnonce(/LE TITANIC/, function (annonce, C) { return { plans: [...] }; });` (rendre `null` = garder l'annonce normale).

## Options d'une scène

`id, une, priorite` (coupe la scène en cours), `force` (même si coupées), `entiere` (jamais raccourcie), `ancre, monde, bandes:false, passer:false, heros:false` (cache le héros), `pose, image` (mêmes clés que `effet`), `panneaux:true` (garde les noms au-dessus des gens), `plans, fin`.

## Options d'un plan

- `de, a, duree, doux` : 'lin', 'doux', 'entre', 'sort', 'elan'.
- `raccord: .5` : glisse depuis le plan d'avant. `depuisJeu`, `versJeu` : secondes de passage depuis ou vers la vue du joueur. `fonduE`, `fonduS` : fondu au noir.
- `texte, qui` : sous-titre et nom de celui qui parle. `titre: { titre, texte, sub, couleur, image, place:'haut'|'bas', taille }`, `titreA` : quand il apparaît.
- `pose: MCCine.POSES.victoire | montre | peur | calme`, `heros: false`, `monde`.
- `mur: v` : centre du sujet, la caméra s'avance si un mur le cache. `mur: false` : on traverse. `main: 0` : pas de tremblement de caméra à la main.
- `longue: true` : plan retiré quand le réglage est « courtes ».
- `effet` : `zoom` (flou de vitesse), `aberr` (couleurs décalées), `vig` (bords sombres), `grain`, `sat`, `contr`, `flou` (arrière-plan), `tourb` (tourbillon), `teinteK`, `lignes` (lignes de vitesse).
- `debut(S)`, `image(k, dt, S)` à chaque image, `fin(S)`.

## Effets spéciaux : `MCCine.FX`

`onde` (anneau au sol), `colonne` (lumière), `boule`, `rayons`, `portail`, `voile` (fumée), `eclair(a, b)`, `foudre(p)`, `aspire` (particules vers un point), `braises`, `debris`, `feu`, `feux` (artifice), `confettis`, `lumiere(p, couleur, force, duree, portee)`. Forme : `FX.onde(place, { couleur: 0xffd34d, rayon: 9, duree: 1.2, force: .8 })`. Ils se retirent tout seuls.

`MCCine.coup({ zoom: 1, aberr: 1 }, .8)` : coup d'image. `flash(couleur, force, duree)`, `choc(place, force, duree)` : onde qui déforme l'image. `son('boum'|'souffle'|'monte'|'foudre'|'siffle'|'magie'|'coeur', volume, duree)`.

En plein jeu, sans rien figer : `MCCine.ralenti(.3, .8)` et `MCCine.carton({ titre, texte, couleur })`.

Scènes toutes faites : `MCCine.scenes.decouverte(annonce)`, `.triomphe(place, yaw, titre, couleur, duree, feux)`, `.objet(annonce)`, `.portail(objet, couleur, largeur, annonce)`, `.menace(annonce)`, `.bossArrive(ennemi, annonce)`, `.ami(annonce)` ; chacune rend une scène ou des plans à donner à `jouer`.

## Essayer

`MCCine.etat()` dit la scène, le plan et le nombre d'erreurs. Avec `?test=1`, `advanceTime(ms, true)` avance sans dessiner ; le HUD (donc les annonces) n'avance que pendant un dessin.
