# Les époques du passé

- `jouer/epoques.js` : le socle (relief, soldats, créatures, montures, cinématiques, moteur de missions, armes, carte de l'époque, histoire à deux).
- `jouer/epoque-chevaliers.js`, `epoque-romains.js`, `epoque-dinos.js` : un monde chacun (ids `chevaliers`, `romains`, `dinos`), missions dans `MISSIONS`.
- `jouer/epoque-voiture.js` : la voiture du temps, l'atelier de la Professeure Tocante et la Grande Horloge dans le monde actuel (-326, -434), route de départ (-347, -420) vers le nord. Garder libre (-330, -440) sur 40 blocs.
- `jouer/duo.js` : `partager` et le message `q` portent l'avancement des époques en Mode Duo (numéro 3).
- Branchement : `python3 outils/brancher-epoques.py`, après `brancher-mondes.py` et `brancher-cine.py`. Fichier modifié après une mise en ligne : augmenter `VERSION` dans ce script.
- Essayer : `?test=1`, puis `__game.start(); MCMondes.aller('romains')` ; `MCEpoques.mondes.romains.aller(24)` saute à une étape.
