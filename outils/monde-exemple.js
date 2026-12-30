// Exemple de monde pour jouer/mondes.js (voir MONDES.md). Jamais chargé par le jeu.
MCMondes.monde({ id:'essai', nom:'Le Monde Essai', couleur:'#ff9a3d', rayon:400, arrivee:{x:.5,z:.5,yaw:0}, gravite:.5, nuages:true,
  palette:function(){return {top:0x202060,bottom:0xff9a3d,fog:0xffc080,far:220,near:60}},
  terrain:function(x,z,T,v){ T.h=30+Math.round(6*Math.sin(x/20)*Math.cos(z/25)); T.eau=27; T.bloc=v.SAND; T.dessous=v.DIRT; },
  chantier:function(C,v){ for(var x=-12;x<=12;x++)for(var z=-12;z<=12;z++){C.boite(x,34,z,x,60,z,0);C.set(x,33,z,v.STONE);} },
  zones:[{id:'tour',x:150,z:0,r:10,f:function(C,v){ var h=C.dessus(150,0); C.boite(145,h,-5,155,h+30,5,v.STONE); C.poi.tour={x:150,y:h+31,z:0}; }}],
  mission:function(O){ return {id:'m'+O.monde.mods[0].s.n,titre:'Va à la tour',aide:'Marche vers la tour',cible:{x:150,y:40,z:0},n:1,total:3}; } });
MCMondes.module('essai',{id:'base',etat:function(){return {n:0};},init:function(O){ window.__O=O; window.__inits=(window.__inits||0)+1; O.voiture({x:6,z:0,y:34,yaw:0}); O.monstre('toilet',{x:-8,z:-8}); },update:function(dt,O){ this.s.n; window.__upd=(window.__upd||0)+1; }});
MCMondes.monde({ id:'essai2', nom:'Autre', arrivee:{x:.5,z:.5}, terrain:function(x,z,T){T.h=50;} });
