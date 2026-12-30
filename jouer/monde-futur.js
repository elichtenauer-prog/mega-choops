MCMondes.monde({id:'futur',nom:'T',rayon:600,arrivee:{x:.5,z:12.5,yaw:0},terrain:function(x,z,T,v){T.h=22;T.bloc=v.DALLEF;},
chantier:function(C,v){MCBlocsPlus.liste.forEach(function(b,i){var x=-22+i*4;C.boite(x,22,-2,x+2,29,-1,b.id);});},palette:{top:0x4a9be8}});
