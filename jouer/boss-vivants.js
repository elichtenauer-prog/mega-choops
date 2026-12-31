/* MEGA CHOOPS - des boss vivants : plus articulés, plus fluides, plus méchants (décembre 2026)
   Branché dans jouer/index.html par outils/brancher-boss-armes.py, après armes-reelles.js (MCForge).
   Le jeu garde son cerveau de boss (déplacements, dégâts, avertissements). Ici on refait :
   1. le corps : pièces fondues par os (moins de dessins qu'avant), muscles, cornes, crocs, doigts à 3 phalanges, capes en morceaux
   2. le mouvement : ressorts sur chaque os, coups en plusieurs temps qui partent des hanches, vrais pas posés au sol, regard qui suit le joueur
   3. le caractère : gestes d'intimidation, grondements, un enchaînement propre à chaque boss, une vraie chute à la fin */
(function () {
  'use strict';
  var REG = {
    ACTIF: true, CORPS: true, MOUVEMENT: true, GESTES: true, TRAINEES: true,
    ENCHAINEMENTS: true, DEGATS: 20, REPOS: [12, 17],   // l'attaque propre à chaque boss : dégâts par coup, secondes entre deux
    PETITS: true   // les mini-boss qui ont un squelette profitent des ressorts et du regard
  };
  var F, K, I, game, V, V2, V3, Q, leger = false, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, PI = Math.PI, erreurs = 0;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function borne(x, a, b) { return x < a ? a : x > b ? b : x; }
  function tour(a) { return Math.atan2(sin(a), cos(a)); }
  function erreur(e) { if (erreurs++ < 4) console.error('boss', e); }

  // ================= LES POSES =================
  // Rotations par os, ajoutées à la position de repos. x > 0 : vers l'avant pour un bras ou une cuisse, vers l'arrière pour le dos.
  // Une pose est écrite pour la droite ; miroir() donne la gauche.
  function miroir(p) { var r = {}, k, n; for (k in p) { if (k === 'd') { r[k] = p[k]; continue; } n = /L2?$/.test(k) ? k.replace('L', 'R') : /R2?$/.test(k) && k !== '$R' ? k.replace('R', 'L') : k; if (k.charAt(0) === '$') r[k] = k === '$x' ? -p[k] : p[k]; else r[n] = [p[k][0], -p[k][1], -p[k][2]]; } return r; }
  function suite(l) { return l.map(function (c) { return [c[0], miroir(c[1])]; }); }
  // d = doigts : [fermeture, écart] ; $f = regard (0 : la pose décide de la tête)
  var W = {}, S = {}, A = {};   // élan, frappe, actions complètes
  W.overhead = [
    [0, {}], [0.22, { hips: [-0.1, 0, 0], spine: [-0.3, 0, 0], chest: [-0.1, 0, 0], shL: [-0.5, 0, -0.5], shR: [-0.5, 0, 0.5], elL: [0.9, 0, 0], elR: [0.9, 0, 0], $y: -0.16, jaw: [0.15, 0, 0], d: [0.7, 0.2] }],
    [0.68, { hips: [0.08, 0, 0], spine: [0.3, 0, 0], chest: [0.24, 0, 0], shL: [2.95, 0, 0.12], shR: [2.95, 0, -0.12], elL: [0.85, 0, 0], elR: [0.85, 0, 0], handL: [-0.4, 0, 0], handR: [-0.4, 0, 0], $y: 0.05, $z: 0.1, jaw: [0.6, 0, 0], d: [1, 0], wingL: [0, -0.7, 0.2], wingR: [0, 0.7, -0.2] }],
    [1, { hips: [0.1, 0, 0], spine: [0.42, 0, 0], chest: [0.3, 0, 0], shL: [3.15, 0, 0.16], shR: [3.15, 0, -0.16], elL: [1.25, 0, 0], elR: [1.25, 0, 0], handL: [-0.6, 0, 0], handR: [-0.6, 0, 0], $y: 0.02, $z: 0.14, jaw: [0.75, 0, 0], d: [1, 0], wingL: [0, -0.9, 0.3], wingR: [0, 0.9, -0.3] }]];
  S.overhead = [
    [0, { spine: [0.42, 0, 0], shL: [3.15, 0, 0.1], shR: [3.15, 0, -0.1], elL: [1.2, 0, 0], elR: [1.2, 0, 0], d: [1, 0] }],
    [0.16, { hips: [-0.25, 0, 0], spine: [-0.7, 0, 0], chest: [-0.3, 0, 0], shL: [1.0, 0, 0.08], shR: [1.0, 0, -0.08], elL: [0.05, 0, 0], elR: [0.05, 0, 0], handL: [0.3, 0, 0], handR: [0.3, 0, 0], $y: -0.34, $z: -0.24, jaw: [0.9, 0, 0], d: [1, 0], wingL: [0, 0.7, 0], wingR: [0, -0.7, 0] }],
    [0.4, { hips: [-0.3, 0, 0], spine: [-0.85, 0, 0], chest: [-0.34, 0, 0], shL: [0.75, 0, 0.05], shR: [0.75, 0, -0.05], elL: [0.2, 0, 0], elR: [0.2, 0, 0], $y: -0.42, $z: -0.26, jaw: [0.5, 0, 0], d: [0.9, 0] }],
    [1, { spine: [-0.35, 0, 0], shL: [0.4, 0, -0.1], shR: [0.4, 0, 0.1], elL: [0.6, 0, 0], elR: [0.6, 0, 0], $y: -0.15, d: [0.4, 0.3] }]];
  W.punchR = [
    [0, {}], [0.25, { hips: [0, 0.12, 0], spine: [-0.1, 0.2, 0], shR: [0.5, 0, 0.2], elR: [1.2, 0, 0], shL: [0.4, 0, -0.3], elL: [1, 0, 0], $y: -0.08, d: [0.6, 0] }],
    [0.75, { hips: [0, -0.35, 0], spine: [0.08, -0.45, 0.06], chest: [0.05, -0.35, 0], shR: [-0.75, 0, 0.6], elR: [2.05, 0, 0], shL: [1.15, 0, -0.1], elL: [0.75, 0, 0], handR: [0.2, 0, 0], $x: 0.1, $z: 0.16, $y: -0.14, jaw: [0.35, 0, 0], d: [1, 0] }],
    [1, { hips: [0, -0.45, 0], spine: [0.12, -0.55, 0.08], chest: [0.08, -0.42, 0], shR: [-0.95, 0, 0.7], elR: [2.2, 0, 0], shL: [1.3, 0, -0.05], elL: [0.55, 0, 0], handR: [0.3, 0, 0], $x: 0.12, $z: 0.2, $y: -0.18, jaw: [0.5, 0, 0], d: [1, 0] }]];
  S.punchR = [
    [0, { hips: [0, -0.4, 0], spine: [0.1, -0.5, 0], shR: [-0.9, 0, 0.7], elR: [2.1, 0, 0], d: [1, 0] }],
    [0.17, { hips: [-0.1, 0.38, 0], spine: [-0.35, 0.45, 0], chest: [-0.15, 0.4, 0], shR: [1.62, 0, -0.12], elR: [0.02, 0, 0], shL: [-0.7, 0, -0.5], elL: [1.6, 0, 0], $z: -0.42, $y: -0.22, $x: -0.06, jaw: [0.85, 0, 0], d: [1, 0] }],
    [0.42, { hips: [-0.12, 0.5, 0], spine: [-0.42, 0.62, -0.08], chest: [-0.15, 0.5, 0], shR: [1.35, 0, -0.6], elR: [0.35, 0, 0], shL: [-0.8, 0, -0.6], elL: [1.5, 0, 0], $z: -0.4, $y: -0.26, jaw: [0.5, 0, 0], d: [1, 0] }],
    [1, { spine: [-0.15, 0.2, 0], shR: [0.6, 0, -0.1], elR: [0.9, 0, 0], elL: [0.8, 0, 0], $y: -0.1, d: [0.5, 0.2] }]];
  W.punchL = suite(W.punchR); S.punchL = suite(S.punchR);
  W.claw = [
    [0, {}], [0.2, { spine: [-0.4, 0, 0], chest: [-0.15, 0, 0], shL: [0.6, 0, 0.35], shR: [0.6, 0, -0.35], elL: [1.5, 0, 0], elR: [1.5, 0, 0], $y: -0.2, d: [0.8, 0] }],
    [0.7, { hips: [0.05, 0, 0], spine: [0.22, 0.1, 0], chest: [0.22, 0, 0], shL: [1.9, 0, -1.15], shR: [2.1, 0, 1.15], elL: [0.75, 0, 0], elR: [0.75, 0, 0], handL: [0.75, 0, 0], handR: [0.75, 0, 0], $y: -0.08, $z: 0.12, jaw: [0.8, 0, 0], d: [0.32, 1], wingL: [0, -0.8, 0.3], wingR: [0, 0.8, -0.3], shL2: [0.9, 0, -1.2], shR2: [0.9, 0, 1.2], elL2: [1, 0, 0], elR2: [1, 0, 0] }],
    [1, { hips: [0.08, 0, 0], spine: [0.34, 0.14, 0], chest: [0.28, 0, 0], shL: [2.1, 0, -1.3], shR: [2.35, 0, 1.3], elL: [1, 0, 0], elR: [1, 0, 0], handL: [0.95, 0, 0], handR: [0.95, 0, 0], $y: -0.14, $z: 0.18, jaw: [1, 0, 0], d: [0.42, 1], wingL: [0, -1, 0.4], wingR: [0, 1, -0.4], shL2: [1, 0, -1.4], shR2: [1, 0, 1.4], elL2: [1.2, 0, 0], elR2: [1.2, 0, 0] }]];
  S.claw = [   // une griffe, puis l'autre en croix
    [0, { spine: [0.3, -0.3, 0], shR: [2.4, 0, 1.2], shL: [2, 0, -1.2], elR: [0.9, 0, 0], elL: [1, 0, 0], d: [0.3, 1] }],
    [0.14, { hips: [-0.1, 0.3, 0], spine: [-0.45, 0.4, 0.1], chest: [-0.15, 0.3, 0], shR: [1.0, 0, -0.7], elR: [0.2, 0, 0], handR: [-0.5, 0, 0], shL: [2.2, 0, -1.1], elL: [1.1, 0, 0], $z: -0.3, $y: -0.22, jaw: [0.9, 0, 0], d: [0.2, 0.9], shL2: [1.3, 0, 0.5], shR2: [1.3, 0, -0.5] }],
    [0.34, { hips: [-0.15, -0.35, 0], spine: [-0.6, -0.45, -0.1], chest: [-0.2, -0.3, 0], shL: [0.95, 0, 0.8], elL: [0.2, 0, 0], handL: [-0.5, 0, 0], shR: [0.2, 0, -0.4], elR: [0.9, 0, 0], $z: -0.42, $y: -0.3, jaw: [0.9, 0, 0], d: [0.55, 0.6], shL2: [0.9, 0, 0.7], shR2: [0.9, 0, -0.7] }],
    [0.6, { spine: [-0.6, -0.2, 0], chest: [-0.2, 0, 0], shL: [0.4, 0, 0.6], elL: [0.7, 0, 0], shR: [0.3, 0, -0.3], elR: [1, 0, 0], $z: -0.3, $y: -0.3, jaw: [0.3, 0, 0], d: [0.8, 0.2] }],
    [1, { spine: [-0.3, 0, 0], elL: [0.7, 0, 0], elR: [0.7, 0, 0], $y: -0.12, d: [0.4, 0.5] }]];
  W.cast = [
    [0, {}], [0.3, { spine: [-0.4, 0, 0], shL: [0.3, 0, 0.3], shR: [0.3, 0, -0.3], elL: [1.7, 0, 0], elR: [1.7, 0, 0], $y: -0.18, d: [0.9, 0], $f: 0.4 }],
    [1, { hips: [0.05, 0, 0], spine: [0.2, 0, 0], chest: [0.2, 0, 0], shL: [1.25, 0, -0.75], shR: [1.25, 0, 0.75], elL: [1.55, 0, 0], elR: [1.55, 0, 0], handL: [1, 0, 0], handR: [1, 0, 0], shL2: [0.7, 0, -0.9], shR2: [0.7, 0, 0.9], elL2: [1.5, 0, 0], elR2: [1.5, 0, 0], jaw: [0.45, 0, 0], $y: 0.02, $z: 0.08, d: [0.5, 1] }]];
  S.cast = [
    [0, { spine: [0.2, 0, 0], shL: [1.2, 0, -0.6], shR: [1.2, 0, 0.6], elL: [1.6, 0, 0], elR: [1.6, 0, 0], d: [0.5, 1] }],
    [0.17, { hips: [-0.12, 0, 0], spine: [-0.38, 0, 0], chest: [-0.12, 0, 0], shL: [1.65, 0, 0.12], shR: [1.65, 0, -0.12], elL: [0, 0, 0], elR: [0, 0, 0], handL: [1.05, 0, 0], handR: [1.05, 0, 0], shL2: [1.45, 0, -0.1], shR2: [1.45, 0, 0.1], elL2: [0.1, 0, 0], elR2: [0.1, 0, 0], jaw: [0.95, 0, 0], $z: -0.24, $y: -0.12, d: [0, 1] }],
    [0.55, { spine: [-0.32, 0, 0], shL: [1.5, 0, 0.05], shR: [1.5, 0, -0.05], elL: [0.15, 0, 0], elR: [0.15, 0, 0], handL: [0.8, 0, 0], handR: [0.8, 0, 0], $z: -0.18, $y: -0.1, d: [0.1, 1], jaw: [0.5, 0, 0] }], [1, { d: [0.4, 0.3], elL: [0.5, 0, 0], elR: [0.5, 0, 0] }]];
  W.throw = [
    [0, {}], [0.22, { spine: [-0.15, 0.25, 0], shR: [0.8, 0, 0], elR: [0.6, 0, 0], $y: -0.1, d: [1, 0] }],
    [0.72, { hips: [0, -0.4, 0], spine: [0.22, -0.45, 0], chest: [0.12, -0.35, 0], shR: [2.75, 0, 0.55], elR: [1.35, 0, 0], handR: [-0.5, 0, 0], shL: [1.55, 0, -0.15], elL: [0.1, 0, 0], handL: [0.4, 0, 0], $z: 0.2, $x: 0.1, $y: -0.1, jaw: [0.5, 0, 0], d: [1, 0.4] }],
    [1, { hips: [0, -0.5, 0], spine: [0.34, -0.55, 0], chest: [0.16, -0.42, 0], shR: [3.0, 0, 0.62], elR: [1.75, 0, 0], handR: [-0.7, 0, 0], shL: [1.65, 0, -0.1], elL: [0, 0, 0], handL: [0.5, 0, 0], $z: 0.26, $x: 0.12, $y: -0.14, jaw: [0.65, 0, 0], d: [1, 0.5] }]];
  S.throw = [
    [0, { spine: [0.3, -0.5, 0], shR: [2.9, 0, 0.6], elR: [1.7, 0, 0], shL: [1.6, 0, 0], d: [1, 0] }],
    [0.16, { hips: [-0.1, 0.35, 0], spine: [-0.4, 0.45, 0], chest: [-0.15, 0.35, 0], shR: [1.75, 0, -0.05], elR: [0.05, 0, 0], handR: [0.3, 0, 0], shL: [-0.5, 0, -0.6], elL: [1.1, 0, 0], $z: -0.4, $y: -0.22, jaw: [0.9, 0, 0], d: [0, 0.8] }],
    [0.42, { hips: [-0.15, 0.5, 0], spine: [-0.6, 0.6, 0], chest: [-0.2, 0.4, 0], shR: [0.7, 0, -0.65], elR: [0.4, 0, 0], shL: [-0.7, 0, -0.7], elL: [1, 0, 0], $z: -0.42, $y: -0.28, jaw: [0.4, 0, 0], d: [0.3, 0.4] }], [1, { spine: [-0.2, 0.1, 0], elR: [0.6, 0, 0], elL: [0.6, 0, 0], $y: -0.1, d: [0.5, 0.2] }]];
  W.crouch = [
    [0, {}], [0.45, { hips: [-0.25, 0, 0], spine: [-0.6, 0, 0], chest: [-0.15, 0, 0], shL: [-0.75, 0, -0.35], shR: [-0.75, 0, 0.35], elL: [0.4, 0, 0], elR: [0.4, 0, 0], $y: -0.4, jaw: [0.3, 0, 0], d: [0.5, 0.8], wingL: [0, 0.8, 0], wingR: [0, -0.8, 0], tail1: [0.4, 0, 0] }],
    [1, { hips: [-0.3, 0, 0], spine: [-0.75, 0, 0], chest: [-0.2, 0, 0], shL: [-1.05, 0, -0.5], shR: [-1.05, 0, 0.5], elL: [0.5, 0, 0], elR: [0.5, 0, 0], $y: -0.48, jaw: [0.6, 0, 0], d: [0.4, 1], wingL: [0, 1, 0], wingR: [0, -1, 0], tail1: [0.6, 0, 0] }]];
  S.crouch = [
    [0, { spine: [-0.7, 0, 0], shL: [-1, 0, -0.5], shR: [-1, 0, 0.5] }], [0.3, { hips: [0.1, 0, 0], spine: [0.28, 0, 0], chest: [0.15, 0, 0], shL: [2.5, 0, -0.55], shR: [2.7, 0, 0.55], elL: [0.35, 0, 0], elR: [0.5, 0, 0], handL: [0.5, 0, 0], handR: [0.5, 0, 0], thL: [-0.45, 0, 0], thR: [0.5, 0, 0], knL: [-0.2, 0, 0], knR: [-0.9, 0, 0], $y: 0.08, jaw: [0.9, 0, 0], d: [0.2, 1], wingL: [0, -1, 0.3], wingR: [0, 1, -0.3] }],
    [1, { spine: [0.12, 0, 0], shL: [2.6, 0, -0.7], shR: [2.8, 0, 0.7], elL: [0.7, 0, 0], elR: [0.7, 0, 0], thL: [0.5, 0, 0], thR: [0.8, 0, 0], knL: [-1, 0, 0], knR: [-1.2, 0, 0], jaw: [0.8, 0, 0], d: [0.3, 1] }]];
  W.stomp = [
    [0, {}], [0.3, { hips: [0, 0, 0.1], spine: [-0.2, 0, -0.1], $x: -0.14, $y: -0.12, thR: [0.3, 0, 0], knR: [-0.5, 0, 0], shL: [0.2, 0, -0.6], shR: [0.2, 0, 0.6], d: [0.8, 0] }],
    [1, { hips: [0.12, 0, 0.2], spine: [0.22, 0, -0.18], chest: [0.12, 0, -0.05], $x: -0.2, $y: 0.02, thR: [1.75, 0, 0.2], knR: [-1.75, 0, 0], ftR: [0.4, 0, 0], shL: [0.3, 0, -1.25], shR: [0.6, 0, 1.25], elL: [0.9, 0, 0], elR: [0.9, 0, 0], jaw: [0.7, 0, 0], d: [1, 0], shL2: [0.4, 0, -1], shR2: [0.4, 0, 1] }]];
  S.stomp = [
    [0, { thR: [1.7, 0, 0.2], knR: [-1.7, 0, 0], spine: [0.2, 0, -0.15], $x: -0.2 }], [0.15, { hips: [-0.15, 0, -0.08], spine: [-0.5, 0, 0], chest: [-0.15, 0, 0], thR: [0.55, 0, 0.1], knR: [-0.85, 0, 0], ftR: [0.3, 0, 0], $y: -0.34, $x: 0.06, $z: -0.12, shL: [0.6, 0, -0.9], shR: [0.6, 0, 0.9], elL: [0.4, 0, 0], elR: [0.4, 0, 0], jaw: [0.9, 0, 0], d: [1, 0] }],
    [0.5, { spine: [-0.55, 0, 0], thR: [0.5, 0, 0.1], knR: [-0.8, 0, 0], ftR: [0.3, 0, 0], $y: -0.36, shL: [0.4, 0, -0.6], shR: [0.4, 0, 0.6], elL: [0.7, 0, 0], elR: [0.7, 0, 0], jaw: [0.4, 0, 0], d: [1, 0] }], [1, { $y: -0.1, elL: [0.5, 0, 0], elR: [0.5, 0, 0] }]];
  W.charge = [
    [0, {}], [0.3, { spine: [0.2, 0, 0], shL: [0.2, 0, -0.8], shR: [0.2, 0, 0.8], elL: [1.2, 0, 0], elR: [1.2, 0, 0], jaw: [0.8, 0, 0], $y: 0.02, $z: 0.1, d: [1, 0] }],
    [1, { hips: [-0.3, 0, 0], spine: [-0.7, 0.18, 0], chest: [-0.2, 0.2, 0], shL: [-0.7, 0, -0.45], elL: [1.1, 0, 0], shR: [1.0, 0, 0.15], elR: [0.7, 0, 0], $y: -0.36, $z: 0.24, jaw: [0.5, 0, 0], d: [0.7, 0.5], tail1: [0.5, 0, 0], wingL: [0, 1, 0], wingR: [0, -1, 0] }]];
  S.charge = [
    [0, { spine: [-0.7, 0.2, 0], $y: -0.35 }], [0.15, { hips: [-0.3, 0.1, 0], spine: [-0.65, 0.25, 0], chest: [-0.15, 0.35, 0], shR: [0.75, 0, -0.35], elR: [1.75, 0, 0], shL: [-0.9, 0, -0.5], elL: [0.9, 0, 0], $y: -0.24, $z: -0.2, jaw: [0.9, 0, 0], d: [1, 0], tail1: [0.7, 0, 0], wingL: [0, 1.1, 0], wingR: [0, -1.1, 0] }],
    [1, { hips: [-0.3, 0.1, 0], spine: [-0.6, 0.25, 0], chest: [-0.15, 0.3, 0], shR: [0.7, 0, -0.35], elR: [1.7, 0, 0], shL: [-0.9, 0, -0.5], elL: [0.9, 0, 0], $y: -0.24, $z: -0.2, jaw: [0.8, 0, 0], d: [1, 0] }]];
  W.bite = [[0, {}], [1, { spine: [0.2, 0, 0], neck: [0.25, 0, 0], jaw: [1, 0, 0], shL: [0.3, 0, -0.9], shR: [0.3, 0, 0.9], elL: [1.2, 0, 0], elR: [1.2, 0, 0], $y: -0.1, $z: 0.16, d: [0.4, 1] }]];
  S.bite = [[0, { jaw: [1, 0, 0] }], [0.18, { spine: [-0.6, 0, 0], neck: [-0.3, 0, 0], jaw: [0, 0, 0], shL: [-0.4, 0, -0.6], shR: [-0.4, 0, 0.6], $z: -0.5, $y: -0.2, d: [0.8, 0] }], [1, { $y: -0.1 }]];
  // le tourbillon à la lance (Fulgor)
  W.tourne = [[0, {}], [0.4, { spine: [-0.3, 0.3, 0], $y: -0.25, shR: [0.6, 0, -0.4], elR: [0.8, 0, 0], d: [1, 0] }], [1, { hips: [-0.1, -0.7, 0], spine: [-0.1, -0.6, 0], chest: [0, -0.4, 0], shR: [1.1, 0, 1.45], elR: [0.15, 0, 0], shL: [1, 0, 0.5], elL: [1.2, 0, 0], $y: -0.32, jaw: [0.6, 0, 0], d: [1, 0] }]];
  S.tourne = [[0, { shR: [1.1, 0, 1.45], $y: -0.3 }], [0.1, { spine: [-0.12, 0.2, 0], chest: [0, 0.2, 0], shR: [0.5, 0, 1.55], elR: [0, 0, 0], shL: [0.4, 0, -1.45], elL: [0.2, 0, 0], thL: [0.5, 0, -0.3], knL: [-1, 0, 0], thR: [0.1, 0, 0.15], knR: [-0.3, 0, 0], $y: -0.05, jaw: [0.9, 0, 0], d: [1, 0.5] }], [0.88, { spine: [-0.12, 0.2, 0], shR: [0.5, 0, 1.55], elR: [0, 0, 0], shL: [0.4, 0, -1.45], elL: [0.2, 0, 0], thL: [0.5, 0, -0.3], knL: [-1, 0, 0], thR: [0.1, 0, 0.15], knR: [-0.3, 0, 0], $y: -0.05, jaw: [0.9, 0, 0], d: [1, 0.5] }], [1, { $y: -0.2, d: [1, 0] }]];
  A.roar = [
    [0, {}], [0.2, { hips: [-0.1, 0, 0], spine: [-0.55, 0, 0], chest: [-0.25, 0, 0], shL: [0.7, 0, 0.45], shR: [0.7, 0, -0.45], elL: [1.7, 0, 0], elR: [1.7, 0, 0], $y: -0.26, d: [1, 0], $f: 0, head: [-0.3, 0, 0], wingL: [0, 0.9, 0], wingR: [0, -0.9, 0] }],
    [0.38, { hips: [0.1, 0, 0], spine: [0.04, 0, 0], chest: [0.12, 0, 0], neck: [0, 0, 0], head: [-0.04, 0.12, 0.08], shL: [0.5, 0, -1.35], shR: [0.5, 0, 1.35], elL: [1.1, 0, 0], elR: [1.1, 0, 0], handL: [0.7, 0, 0], handR: [0.7, 0, 0], shL2: [0.2, 0, -1.2], shR2: [0.2, 0, 1.2], elL2: [1.2, 0, 0], elR2: [1.2, 0, 0], jaw: [1.15, 0, 0], $y: -0.06, $z: 0.08, d: [0.35, 1], $f: 0, wingL: [0, -1, 0.35], wingR: [0, 1, -0.35], tail1: [-0.5, 0, 0] }],
    [0.8, { hips: [0.05, 0, 0], spine: [-0.44, 0, 0], chest: [0.06, 0, 0], neck: [0.05, 0, 0], head: [0.08, -0.2, -0.14], $z: -0.18, shL: [0.65, 0, -1.2], shR: [0.65, 0, 1.2], elL: [1.25, 0, 0], elR: [1.25, 0, 0], handL: [0.7, 0, 0], handR: [0.7, 0, 0], shL2: [0.3, 0, -1.1], shR2: [0.3, 0, 1.1], elL2: [1.2, 0, 0], elR2: [1.2, 0, 0], jaw: [1.15, 0, 0], $y: -0.12, d: [0.45, 1], $f: 0.2, wingL: [0, -0.9, 0.35], wingR: [0, 0.9, -0.35] }], [1, { spine: [-0.15, 0, 0], jaw: [0.2, 0, 0], $y: -0.1, d: [0.5, 0.4] }]];
  A.beat = A.roar;   // les coups sur la poitrine sont ajoutés par-dessus
  A.land = [
    [0, { hips: [-0.2, 0, 0], spine: [-0.6, 0, 0], shR: [1.1, 0, 0.1], shL: [-0.3, 0, -1.1], $y: -0.4, d: [0.2, 1] }], [0.25, { hips: [-0.3, 0, 0], spine: [-0.8, 0.1, 0], chest: [-0.2, 0, 0], shR: [1.45, 0, 0.05], elR: [0.05, 0, 0], handR: [0.8, 0, 0], shL: [-0.4, 0, -1.4], elL: [0.7, 0, 0], $y: -0.56, jaw: [0.5, 0, 0], d: [0.1, 1], wingL: [0, 0.6, 0.2], wingR: [0, -0.6, -0.2] }],
    [0.6, { hips: [-0.25, 0, 0], spine: [-0.7, 0.1, 0], shR: [1.3, 0, 0.05], elR: [0.15, 0, 0], handR: [0.7, 0, 0], shL: [-0.2, 0, -1.1], elL: [0.9, 0, 0], $y: -0.46, jaw: [0.7, 0, 0], d: [0.2, 1] }], [1, { spine: [-0.2, 0, 0], $y: -0.12, d: [0.4, 0.4] }]];
  A.crouch = W.crouch;
  A.collapse = [
    [0, {}], [0.12, { spine: [0.45, 0.2, 0.15], chest: [0.3, 0, 0], head: [0.6, 0.3, 0.2], shL: [0.3, 0, -1.2], shR: [0.5, 0, 1.3], elL: [0.4, 0, 0], elR: [0.6, 0, 0], jaw: [1.1, 0, 0], $y: -0.05, $z: 0.14, d: [0, 1], $f: 0 }],
    [0.42, { hips: [-0.1, 0, 0.1], spine: [-0.4, -0.15, -0.1], head: [-0.4, 0.2, 0.15], shL: [0.5, 0, 0.2], shR: [0.2, 0, 0.3], elL: [1.6, 0, 0], elR: [0.6, 0, 0], jaw: [0.6, 0, 0], $y: -0.55, thL: [1.1, 0, 0], thR: [0.35, 0, 0], knL: [-1.9, 0, 0], knR: [-1.9, 0, 0], d: [0.7, 0.2], $f: 0 }],
    [0.66, { hips: [-0.35, 0, 0], spine: [-0.75, 0.1, 0.1], chest: [-0.2, 0, 0], head: [-0.2, -0.2, 0.3], shL: [1.5, 0, -0.3], shR: [1.3, 0, 0.3], elL: [0.3, 0, 0], elR: [0.4, 0, 0], jaw: [0.8, 0, 0], $y: -0.62, thL: [0.7, 0, -0.1], thR: [0.5, 0, 0.1], knL: [-2, 0, 0], knR: [-2, 0, 0], d: [0.2, 1], $f: 0 }],
    [1, { hips: [-1.25, 0, 0.08], spine: [-0.25, 0.1, 0.1], chest: [-0.05, 0, 0], head: [0.3, 0.5, 0.4], shL: [1.9, 0, -0.9], shR: [1.6, 0, 0.8], elL: [0.4, 0, 0], elR: [0.3, 0, 0], jaw: [0.5, 0, 0], $y: -0.9, $z: -0.3, thL: [0.2, 0, -0.15], thR: [0, 0, 0.2], knL: [-0.7, 0, 0], knR: [-0.4, 0, 0], d: [0.3, 0.6], $f: 0 }]];
  // les petits gestes entre deux attaques : il te provoque, il se prépare, il perd patience
  var GESTES = {
    craque: { d: 1.5, k: [[0, {}], [0.2, { head: [0, 0.1, 0.5], neck: [0, 0, 0.2], shL: [0, 0, -0.2], shR: [0, 0, 0.35], $f: 0.6 }], [0.34, { head: [0, 0.1, 0.55], neck: [0, 0, 0.22], $f: 0.6 }], [0.55, { head: [0, -0.1, -0.55], neck: [0, 0, -0.22], shL: [0, 0, -0.35], shR: [0, 0, 0.2], $f: 0.6 }], [0.72, { head: [0, -0.1, -0.55], neck: [0, 0, -0.22], $f: 0.6 }], [1, {}]] },
    griffes: { d: 2.2, k: [[0, {}], [0.25, { spine: [0.05, 0.15, 0], shR: [1.35, 0, -0.35], elR: [1.55, 0, 0], handR: [0.3, 0, 0], head: [-0.15, -0.25, 0], d: [0, 1], $f: 0.35 }], [0.55, { spine: [0.05, 0.15, 0], shR: [1.45, 0, -0.35], elR: [1.6, 0, 0], handR: [0.35, 0, 0], head: [-0.1, -0.25, 0.1], d: [1, 0], $f: 0.35 }], [0.78, { spine: [-0.25, 0, 0], shR: [1.3, 0, 0.2], elR: [1.1, 0, 0], handR: [0.8, 0, 0], jaw: [0.6, 0, 0], d: [0.35, 1] }], [1, {}]] },
    viens: { d: 1.9, k: [[0, {}], [0.22, { hips: [0, -0.2, 0], spine: [0.05, -0.2, 0], shL: [1.5, 0, -0.1], elL: [0.15, 0, 0], handL: [0, 0, 0], d: [0, 0.3] }], [0.42, { hips: [0, -0.2, 0], spine: [0.05, -0.2, 0], shL: [1.45, 0, -0.1], elL: [0.75, 0, 0], handL: [-0.9, 0, 0], d: [0.9, 0], jaw: [0.3, 0, 0] }], [0.58, { hips: [0, -0.2, 0], shL: [1.5, 0, -0.1], elL: [0.2, 0, 0], d: [0, 0.3] }], [0.76, { hips: [0, -0.2, 0], shL: [1.45, 0, -0.1], elL: [0.8, 0, 0], handL: [-0.9, 0, 0], d: [0.95, 0], jaw: [0.3, 0, 0] }], [1, {}]] },
    gronde: { d: 1.5, son: 1, k: [[0, {}], [0.25, { spine: [-0.5, 0, 0], neck: [0.1, 0, 0], shL: [-0.3, 0, -0.7], shR: [-0.3, 0, 0.7], elL: [1, 0, 0], elR: [1, 0, 0], $y: -0.24, $z: -0.12, jaw: [0.85, 0, 0], d: [0.35, 1] }], [0.75, { spine: [-0.55, 0.1, 0], neck: [0.1, 0, 0], shL: [-0.35, 0, -0.8], shR: [-0.35, 0, 0.8], elL: [1.1, 0, 0], elR: [1.1, 0, 0], $y: -0.28, $z: -0.18, jaw: [1, 0, 0], d: [0.45, 1] }], [1, {}]] },
    poings: { d: 1.7, choc: [0.34, 0.6], k: [[0, {}], [0.22, { spine: [0.1, 0, 0], chest: [0.1, 0, 0], shL: [1.3, 0, -0.75], shR: [1.3, 0, 0.75], elL: [1.3, 0, 0], elR: [1.3, 0, 0], d: [1, 0] }], [0.34, { spine: [-0.15, 0, 0], shL: [1.25, 0, 0.25], shR: [1.25, 0, -0.25], elL: [1.2, 0, 0], elR: [1.2, 0, 0], d: [1, 0], $y: -0.08 }], [0.48, { spine: [0.1, 0, 0], shL: [1.3, 0, -0.75], shR: [1.3, 0, 0.75], elL: [1.3, 0, 0], elR: [1.3, 0, 0], d: [1, 0] }], [0.6, { spine: [-0.2, 0, 0], shL: [1.25, 0, 0.25], shR: [1.25, 0, -0.25], elL: [1.2, 0, 0], elR: [1.2, 0, 0], d: [1, 0], $y: -0.12, jaw: [0.7, 0, 0] }], [1, {}]] }
  };
  var PAR_BOSS = { boss: ['craque', 'griffes', 'gronde', 'griffes'], fulgor: ['craque', 'viens', 'gronde'], gelidor: ['poings', 'gronde', 'poings'], vortax: ['viens', 'gronde', 'griffes', 'craque'] };
  // la torsion est partagée entre hanches, dos et poitrine : trop forte, le boss montrerait son dos en frappant
  [W, S].forEach(function (T) { ['punchR', 'punchL', 'throw'].forEach(function (n) { T[n].forEach(function (c) { ['spine', 'chest', 'hips'].forEach(function (o) { if (c[1][o]) c[1][o][1] *= 0.6; }); }); }); });
  // le coup part des hanches et remonte jusqu'aux doigts
  var RETARD = { hips: 0, spine: 0.02, chest: 0.035, neck: 0.05, head: 0.05, shL: 0.045, shR: 0.045, elL: 0.075, elR: 0.075, handL: 0.1, handR: 0.1, shL2: 0.13, shR2: 0.13, elL2: 0.16, elR2: 0.16, d: 0.08, wingL: 0.03, wingR: 0.03 };
  function osDe(k) { if (!k.os) { var o = {}, i, n; for (i = 0; i < k.length; i++) for (n in k[i][1]) o[n] = 1; k.os = Object.keys(o); } return k.os; }
  var TMP = [0, 0, 0];
  function valeur(k, nom, t, base) {   // un os absent d'une pose garde la tenue de base
    var i = 0, n = k.length; while (i < n - 2 && t > k[i + 1][0]) i++;
    var a = k[i], b = k[min(n - 1, i + 1)], u = b[0] > a[0] ? borne((t - a[0]) / (b[0] - a[0]), 0, 1) : 1, p = a[1][nom], q = b[1][nom]; u = u * u * (3 - 2 * u);
    if (nom.charAt(0) === '$') { var d = base == null ? (nom === '$f' ? 1 : 0) : base; p = p == null ? d : p; q = q == null ? d : q; return p + (q - p) * u; }
    for (i = 0; i < 3; i++) { var z = base ? base[i] || 0 : 0, x = p ? p[i] || 0 : z, y = q ? q[i] || 0 : z; TMP[i] = x + (y - x) * u; } return TMP;
  }
  function poser(P, k, t, w) {   // mélange la suite de poses dans P
    var L = osDe(k), i, n, v, o;
    for (i = 0; i < L.length; i++) {
      n = L[i]; v = valeur(k, n, t - (RETARD[n] || 0), P[n]);
      if (n.charAt(0) === '$') { P[n] = (P[n] == null ? (n === '$f' ? 1 : 0) : P[n]) * (1 - w) + v * w; continue; }
      o = P[n] || (P[n] = [0, 0, 0]); o[0] += (v[0] - o[0]) * w; o[1] += (v[1] - o[1]) * w; o[2] += (v[2] - o[2]) * w;
    }
  }
  function plus(P, n, x, y, z) { var o = P[n] || (P[n] = [0, 0, 0]); o[0] += x; o[1] += y || 0; o[2] += z || 0; }

  // ================= LE CARACTÈRE DE CHACUN =================
  var STYLES = {
    // R0 : tenue de repos ; dur : durée d'un pas ; haut : hauteur du pied levé ; lourd : poussière et secousse
    boss: { R0: { hips: [-0.12, 0, 0], spine: [-0.28, 0, 0], chest: [-0.12, 0, 0], shL: [0.5, 0, -0.42], shR: [0.35, 0, 0.42], elL: [1.15, 0, 0], elR: [1.0, 0, 0], handL: [0.35, 0, 0], handR: [0.35, 0, 0], $y: -0.16 }, dur: 0.3, haut: 0.3, large: 1.25, bras: 0.35, lourd: 0.12, amort: 0.5, vif: 1.1, doigts: { n: 4, l: 0.36, e: 0.085, c: 0x4a3f63, g: 0x7ff0ff, pouce: 1 }, veine: 0xc45cff, bord: 0xa77bff, propre: 0.5 },
    fulgor: { R0: { hips: [0, -0.22, 0], spine: [0.04, -0.05, 0], chest: [0.08, 0, 0], shL: [0.15, 0, -0.28], shR: [0.55, 0, 0.2], elL: [0.75, 0, 0], elR: [1.05, 0, 0], handR: [-0.2, 0, 0], $y: -0.1 }, dur: 0.34, haut: 0.26, large: 1.3, bras: 0.5, lourd: 0.2, amort: 0.62, vif: 1, doigts: { n: 4, l: 0.24, e: 0.11, c: 0x2b3f86, g: 0, pouce: 1 }, veine: 0, bord: 0xffe27a },
    gelidor: { R0: { spine: [0.06, 0, 0], shL: [0.62, 0, -0.16], shR: [0.62, 0, 0.16], elL: [0.12, 0, 0], elR: [0.12, 0, 0], $y: -0.06 }, dur: 0.46, haut: 0.22, large: 1.1, bras: 0.55, lourd: 0.55, dos: 0.5, amort: 0.8, vif: 0.78, doigts: { n: 3, l: 0.46, e: 0.36, c: 0x46607a, g: 0xbff2ff, pouce: 1 }, veine: 0x4fd8ff, bord: 0x9fe8ff },
    vortax: { R0: { spine: [-0.06, 0, 0], chest: [0.05, 0, 0], shL: [0.28, 0, -0.42], shR: [0.28, 0, 0.42], elL: [0.85, 0, 0], elR: [0.85, 0, 0], shL2: [0.75, 0, -0.35], shR2: [0.75, 0, 0.35], elL2: [1.35, 0, 0], elR2: [1.35, 0, 0], handL2: [0.5, 0, 0], handR2: [0.5, 0, 0], $y: -0.1 }, dur: 0.36, haut: 0.26, large: 1.25, bras: 0.35, lourd: 0.4, dos: 0.82, amort: 0.58, vif: 0.95, doigts: { n: 4, l: 0.3, e: 0.12, c: 0x2c2436, g: 0xffc27a, pouce: 1 }, veine: 0xff5a1e, bord: 0xff9a5a, propre: 0.12 }
  };
  var PETIT = { dur: 0.3, haut: 0.25, large: 1, bras: 0.4, lourd: 0, amort: 0.62, vif: 1.05 };

  // ================= LE CORPS =================
  function habiller(e) {
    var T = STYLES[e.type], ud = e.model.userData, rig = ud.rig, B = rig.bones, parts = ud.parts || {};
    var M = { e: e, T: T || PETIT, rig: rig, boss: !!T, ec: e.model.scale.x || 1, v: {}, t: Math.random() * 9, doigts: [], etoffes: [], queue: [], plumes: [], geos: [], mats: [], act: null, regard: 1, vit: 0, vx: 0, vz: 0, lx: e.pos.x, lz: e.pos.z, ly: e.yaw, om: 0, ik: 0, gT: 3, sig: 7, agonie: 0 };
    e.mcM = M;
    if (T && REG.CORPS) { try { corps(M, e, T, ud, B, parts); } catch (er) { erreur(er); } }
    if (B.thL && B.thR && B.knL && B.ftL && T) M.pieds = ['L', 'R'].map(function (c, i) {
      var th = rig.base['th' + c], a = -rig.base['kn' + c][1], b = -rig.base['ft' + c][1], bas = 0; B['ft' + c].children.forEach(function (m) { if (!m.isMesh) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); bas = min(bas, m.position.y + m.geometry.boundingBox.min.y); });
      return { c: c, s: i ? 1 : -1, hx: th[0], hy: th[1], hz: th[2], a: a, b: b, sol: -bas, x: 0, z: 0, y: 0, ax: 0, az: 0, t: 1, dur: 0.3, vol: 0, pas: 0, pr: false };
    });
    var a0 = rig.apply;
    rig.apply = function (pose, dt, vif) {
      if (!REG.ACTIF || !REG.MOUVEMENT || vif === Infinity || !(dt > 0)) return a0.call(rig, pose, dt, vif);
      try { bouger(M, pose, dt, vif || 12); } catch (er) { erreur(er); a0.call(rig, pose, dt, vif); }
    };
    if (e.isBoss) {
      var ub = e.updateBoss;
      if (ub && T) e.updateBoss = function (t, p) { try { signature(M, t, p); } catch (er) { erreur(er); } return ub.call(this, t, p); };
      if (T) { var d0 = e.dispose; e.dispose = function () { if (this.hp <= 0 && !M.agonie && REG.ACTIF && I.world === this.world) { agoniser(M, d0); return; } nettoyer(M); return d0.call(this); }; }
    }
  }
  function nettoyer(M) { M.geos.forEach(function (g) { g.dispose(); }); M.geos.length = 0; if (M.trait) { game.scene.remove(M.trait.m); M.trait.g.dispose(); M.trait.m.material.dispose(); M.trait = null; } }

  function corps(M, e, T, ud, B, parts) {
    var peau = F.matiere({ echelle: e.type === 'gelidor' ? 1.4 : 1, veine: T.veine, bord: T.bord, force: 0.45, propre: T.propre }), lueurs = new Map(), mats = [peau], gardes = [], c0 = new K.Couleur(), nomOs, piece = {}; M.peau = peau;
    // la lumière sert aux yeux et au coeur : trop forte, elle noie les détails
    ud.mats.forEach(function (m) { var g = m.userData && m.userData.glow; if (g) { m.emissiveIntensity = m.userData.glow = g >= 3 ? 1.15 : 0.55; } else if (m.userData && m.userData.back) m.emissiveIntensity = 0.12; });
    var brillant = {}; function lum(c, i) { i *= 0.42; var k = c + '/' + i; if (!brillant[k]) { var m = new K.Lambert({ color: c, emissive: c, emissiveIntensity: i }); m.userData.glow = i; brillant[k] = m; mats.push(m); } return brillant[k]; }
    var reserve = new Set(); [parts.bubble, parts.orbit].forEach(function (o) { if (o) o.traverse(function (m) { reserve.add(m); }); });
    for (nomOs in B) {
      if (/^cloth/.test(nomOs)) { etoffe(M, B[nomOs], nomOs, peau, lueurs, mats); continue; }
      if (/^wing/.test(nomOs)) { aile(M, B[nomOs], nomOs, mats); continue; }
      fondre(M, B[nomOs], nomOs, T, e.type, peau, lum, mats, reserve);
    }
    for (var n in parts) { var g = parts[n]; if (g && g.isGroup && !g.name && !reserve.has(g) && n !== 'orbit' && n !== 'armL' && n !== 'armR') fondre(M, g, '+' + n, T, e.type, peau, lum, mats, reserve); }
    if (parts.orbit) parts.orbit.traverse(function (m) { if (m.isMesh && mats.indexOf(m.material) < 0) mats.push(m.material); });
    if (parts.bubble && mats.indexOf(parts.bubble.material) < 0) mats.push(parts.bubble.material);
    ['L', 'R', 'L2', 'R2'].forEach(function (s) { if (B['hand' + s]) mainDe(M, B['hand' + s], s, T.doigts, e.type, peau, lum); });
    var garde = new Set(); e.model.traverse(function (m) { if (m.isMesh) garde.add(m.material); });
    ud.mats.forEach(function (m) { if (!garde.has(m)) m.dispose(); }); garde.forEach(function (m) { if (mats.indexOf(m) < 0) mats.push(m); });
    ud.mats = mats.filter(function (m) { return m.emissive && garde.has(m); }); e.refreshGlow();
  }
  // fond toutes les boîtes d'un os en une pièce par matière, et y ajoute les détails du boss
  function fondre(M, os, nom, T, type, peau, lum, mats, reserve) {
    var P = new F.Pate(), L = new Map(), l = os.children.slice(), c = new K.Couleur(), i, m, estMain = /^hand/.test(nom), k = 0;
    for (i = 0; i < l.length; i++) {
      m = l[i]; if (!m.isMesh || reserve.has(m) || (m.material.transparent)) continue; k++;
      if (estMain && k > 1 && type !== 'gelidor' && !(type === 'fulgor')) { os.remove(m); continue; }   // les anciennes griffes fixes
      if (estMain && type === 'gelidor' && k > 1 && k < 5) { os.remove(m); continue; }                  // ses phalanges lumineuses deviennent de vrais doigts
      if (estMain && type === 'fulgor' && k > 1) { os.remove(m); continue; }
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); var bb = m.geometry.boundingBox, bw = bb.max.x - bb.min.x, bh = bb.max.y - bb.min.y, bd = bb.max.z - bb.min.z, gm = m.material.userData || {};
      if (nom === 'chest' && !gm.glow && !gm.back && ((type === 'vortax' && bw > 3) || (type === 'fulgor' && bw > 2.2)) || (estMain && type === 'gelidor') || (type === 'gelidor' && !gm.glow && m.material.color.getHex() === 0xf2f8ff && nom !== 'jaw')) { os.remove(m); continue; }   // les grandes plaques toutes droites, remplacées par des pièces d'armure
      if (gm.glow && bh > bw * 2.1 && (nom === 'head' || nom === '+crown')) { m.updateMatrix(); var qc = L.get(m.material); if (!qc) L.set(m.material, qc = new F.Pate()); qc.ajoute(F.boite(bw * 1.7, bh * 1.2, bd * 1.7, 0.03, [0.06, 0.06], [0.55, 0.55]), m.matrix, c.set(0xffffff), 0); os.remove(m); continue; }   // les bâtons de la couronne deviennent des cristaux
      m.updateMatrix(); var g = m.geometry, a = g.index ? g.toNonIndexed() : g, d = { p: a.attributes.position.array, n: a.attributes.normal.array }, u = m.material.userData || {};
      if (u.glow || u.back) { var q = L.get(m.material); if (!q) L.set(m.material, q = new F.Pate()); q.ajoute(d, m.matrix, c.set(0xffffff), 0); }
      else { c.copy(m.material.color); if (m.material.emissive) { c.r += m.material.emissive.r * m.material.emissiveIntensity * 0.25; c.g += m.material.emissive.g * m.material.emissiveIntensity * 0.25; c.b += m.material.emissive.b * m.material.emissiveIntensity * 0.25; } if (c.r + c.g + c.b > 2.1) c.multiplyScalar(0.68); P.ajoute(d, m.matrix, c, metal(type, m.material)); }
      if (a !== g) a.dispose(); os.remove(m);
    }
    var D = DETAILS[type] && DETAILS[type][nom.replace(/^\+/, '').replace(/[LR]2?$/, '')], G = {};
    if (D) D(P, function (coul, inten) { var z = coul + '/' + (inten || 2.4); return G[z] || (G[z] = { p: new F.Pate(), m: lum(coul, inten || 2.4) }); }, /L2?$/.test(nom) ? -1 : 1, /2$/.test(nom));
    if (!P.vide()) { var r = new K.Mesh(P.geo(), peau); r.castShadow = true; os.add(r); M.geos.push(r.geometry); }
    L.forEach(function (q, mat) { var r = new K.Mesh(q.geo(), mat); os.add(r); M.geos.push(r.geometry); if (mats.indexOf(mat) < 0) mats.push(mat); });
    for (i in G) { if (G[i].p.vide()) continue; var r2 = new K.Mesh(G[i].p.geo(), G[i].m); os.add(r2); M.geos.push(r2.geometry); }
  }
  function metal(type, m) { var h = m.color.getHex(); return type === 'fulgor' ? (h === 0x2c3f86 || h === 2899814 ? 0.55 : h === 4019592 ? 0.8 : 0) : type === 'vortax' ? (h === 16763194 ? 1 : 0.1) : type === 'gelidor' ? (h === 9425138 || h === 13629183 ? 0.7 : 0) : 0.05; }

  // une cape : chaque pan est coupé en morceaux qui suivent avec du retard
  function etoffe(M, os, nom, peau, lueurs, mats) {
    var l = os.children.filter(function (m) { return m.isMesh; }), pan = null, i; if (!l.length) return;
    l.forEach(function (m) { m.geometry.computeBoundingBox(); var b = m.geometry.boundingBox; m.mcT = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z]; if (!pan || m.mcT[1] > pan.mcT[1]) pan = m; });
    var n = leger ? 3 : 5, w = pan.mcT[0], h = pan.mcT[1], d = pan.mcT[2], hh = h / n, g = os, c = pan.material.color, seg = [], P; os.remove(pan);
    for (i = 0; i < n; i++) {
      var s = new K.Group(); if (i) s.position.y = -hh; g.add(s); g = s; seg.push({ g: s, a: 0, va: 0, b: 0, vb: 0 }); P = new F.Pate();
      var kx = 1 + i * 0.05, dim = i === n - 1;
      if (!dim) { P.ajoute(F.boite(w * kx, hh * 1.08, d * 0.7, 0.02), mt(0, -hh / 2, 0), c, 0); P.ajoute(F.boite(w * kx * 0.16, hh * 1.06, d * 1.15, 0.02), mt(-w * 0.28, -hh / 2, 0), c.clone().multiplyScalar(0.7), 0); P.ajoute(F.boite(w * kx * 0.14, hh * 1.06, d * 1.15, 0.02), mt(w * 0.2, -hh / 2, 0), c.clone().multiplyScalar(1.25), 0); }
      else for (var q = 0; q < 5; q++) { var lq = hh * (0.55 + 0.75 * ((q * 7 + nom.charCodeAt(5) * 3) % 5) / 4); if (w > d) P.ajoute(F.boite(w * kx / 5 * 0.96, lq, d * 0.7, 0.01, null, [0.35, 1]), mt((q - 2) * w * kx / 5, -lq / 2, 0), c, 0); else P.ajoute(F.boite(w * 0.7, lq, d / 5 * 0.96, 0.01, null, [1, 0.35]), mt(0, -lq / 2, (q - 2) * d / 5), c, 0); }
      var r = new K.Mesh(P.geo(), peau); r.castShadow = i < 3 && !leger; s.add(r); M.geos.push(r.geometry);
    }
    l.forEach(function (m) { if (m === pan) return; var i2 = borne(Math.floor(-m.position.y / hh), 0, n - 1); m.position.y += i2 * hh; os.remove(m); seg[i2].g.add(m); m.castShadow = false; });
    M.etoffes.push({ nom: nom, seg: seg, sens: abs(tour(M.rig.rest[nom][1])) > 2 ? 1 : -1, ph: nom.charCodeAt(5) });
  }
  function mt(x, y, z) { var g = mt.g || (mt.g = new K.Group()); g.position.set(x, y, z); g.rotation.set(0, 0, 0); g.updateMatrix(); return g.matrix; }
  // une aile : chaque plume tourne autour de l'épaule, l'éventail s'ouvre et se referme
  function aile(M, os, nom, mats) { var s = nom === 'wingL' ? -1 : 1, l = os.children.filter(function (m) { return m.isMesh; }); l.forEach(function (m, i) { m.castShadow = i % 2 === 0; m.geometry.computeBoundingBox(); var b = m.geometry.boundingBox, w = b.max.x - b.min.x, h = b.max.y - b.min.y, d = b.max.z - b.min.z, gg; if (h > w * 1.6) { gg = F.boite(w * 1.75, h * 1.3, d, 0.03, [0.35, 0.8], [0.04, 0.5]); } else if (w > h * 2) gg = F.boite(w * 1.15, h, d * 1.3, 0.04); else gg = F.boite(w * 1.1, h * 1.1, d * 0.8, 0.04, [0.8, 0.7], [0.45, 0.6]); var ng = new K.Geo(); ng.setAttribute('position', new K.Attr(gg.p, 3)); ng.setAttribute('normal', new K.Attr(gg.n, 3)); ng.setAttribute('uv', new K.Attr(new Float32Array(gg.p.length / 3 * 2), 2)); m.geometry = ng; M.geos.push(ng); if (mats.indexOf(m.material) < 0) mats.push(m.material); M.plumes.push({ m: m, s: s, k: Math.hypot(m.position.x, m.position.y) / 3, x: m.position.x, y: m.position.y, z: m.position.z, rz: m.rotation.z, a: 0, v: 0 }); }); }

  // une main : des doigts de trois phalanges et un pouce, avec griffe
  function mainDe(M, main, cote, D, type, peau, lum) {
    if (!D) return; var s = /^L/.test(cote) ? -1 : 1, petite = /2$/.test(cote) ? 0.82 : 1, base = type === 'gelidor' ? [1.3, 0.9, 1.3] : type === 'fulgor' ? [0.55, 0.45, 0.55] : type === 'vortax' ? [0.5, 0.45, 0.5] : [0.44, 0.32, 0.44], n = D.n, i, j, H = { cote: cote, d: [], f: 0.4, vf: 0, e: 0.3, ve: 0 }, bas = type === 'gelidor' ? -0.82 : type === 'boss' ? -0.28 : -0.42;
    var geo = [0, 1, 2].map(function (j) { var P = new F.Pate(), l = D.l * petite * (1 - j * 0.14), e = D.e * petite * (1 - j * 0.16), coul = new K.Couleur(D.c); if (j < 2) { P.ajoute(F.boite(e, l, e * 1.1, e * 0.22, null, [0.82, 0.82]), mt(0, -l / 2, 0), coul, 0.1); P.ajoute(F.boite(e * 1.18, e * 0.7, e * 1.3, e * 0.25), mt(0, 0, -e * 0.08), coul.clone().multiplyScalar(1.35), 0.25); } else { P.ajoute(F.boite(e, l * 0.6, e, e * 0.22, null, [0.7, 0.7]), mt(0, -l * 0.3, 0), coul, 0.1); if (type === 'fulgor') P.ajoute(F.boite(e * 0.9, l * 0.3, e * 0.9, e * 0.2), mt(0, -l * 0.7, 0), coul, 0.4); } var g = P.geo(); M.geos.push(g); return g; });
    var griffe = null; if (D.g) { var Pg = new F.Pate(), lg = D.l * petite * (type === 'boss' ? 1.35 : type === 'gelidor' ? 0.75 : 1); Pg.corne(D.e * petite * 0.42, lg, 3, 0, -D.l * petite * 0.4, 0, D.g, [PI, 0, 0], [0.28, 0, 0], { n: 5, k: type === 'gelidor' ? 0.7 : 0.4 }); griffe = Pg.geo(); M.geos.push(griffe); }
    for (i = 0; i < n + (D.pouce ? 1 : 0); i++) {
      var pouce = i === n, u = pouce ? 0 : (i - (n - 1) / 2) / max(1, (n - 1) / 2), g = new K.Group(), J = [];
      if (pouce) { g.position.set(-s * base[0] * 0.52, bas + base[1] * 0.45, -base[2] * 0.2); g.rotation.set(0.35, 0, -s * 0.75); } else g.position.set(u * base[0] * 0.38, bas, -base[2] * (0.24 - abs(u) * 0.06));
      main.add(g); var h = g;
      for (j = 0; j < 3; j++) { var q = new K.Group(); if (j) q.position.y = -D.l * petite * (1 - (j - 1) * 0.14) * 0.96; h.add(q); var m = new K.Mesh(geo[j], peau); m.castShadow = !leger && j === 0; q.add(m); J.push(q); h = q; }
      if (griffe) h.add(new K.Mesh(griffe, D.g === 0x7ff0ff || D.g === 0xffc27a ? lum(D.g, 1.4) : peau));
      H.d.push({ g: g, J: J, u: u, pouce: pouce, rz: g.rotation.z, ph: i * 0.7 + (s > 0 ? 2 : 0) });
    }
    M.doigts.push(H);
  }

  // les détails, os par os (P : pièces mates ou métal, L(couleur, force).p : pièces lumineuses, s : côté -1 gauche, 1 droite)
  var OS_ = 0xe9e2cf, DETAILS = {
    boss: {
      hips: function (P) { for (var i = -2; i < 3; i++) P.p(0.07, 0.3, i * 0.24, -0.16, -0.38, 0x5d4f78, { r: [PI - 0.25, 0, 0], n: 4 }); P.b(1.2, 0.14, 0.82, 0, 0.2, 0, 0x1a1424, { k: 0.4 }); P.b(0.3, 0.26, 0.08, 0, 0.16, -0.42, 0x8c7ab0, { k: 0.8 }); },
      spine: function (P) { var i, s; for (i = 0; i < 4; i++) { P.corne(0.09, 0.42, 3, 0, 0.12 + i * 0.25, 0.38, 0x6a5a86, [1.5, 0, 0], [-0.3, 0, 0], { n: 4 }); for (s = -1; s < 2; s += 2) P.b(0.34, 0.16, 0.1, s * 0.22, 0.16 + i * 0.22, -0.38, i % 2 ? 0x33284a : 0x3d3157, { b: 0.04, r: [0, s * -0.2, s * 0.12] }); } },
      chest: function (P, L) {
        var i, s; for (s = -1; s < 2; s += 2) { P.b(0.74, 0.5, 0.2, s * 0.42, 0.92, -0.5, 0x40335c, { b: 0.08, r: [0.12, s * -0.22, s * -0.1] }); for (i = 0; i < 4; i++) P.corne(0.075, 0.95 - i * 0.12, 5, s * 0.78, 0.72 - i * 0.2, -0.05, 0x8d7fa8, [PI / 2 * -1, 0, s * -0.55], [0, 0, s * 0.42], { n: 5, k: 0.2 }); P.b(0.24, 0.7, 0.2, s * 0.86, 0.95, 0.42, 0x2f2545, { r: [0.2, 0, s * 0.2], b: 0.06 }); P.corne(0.13, 0.85, 5, s * 0.72, 1.4, 0.28, 0x54476e, [0.7, 0, s * -0.7], [0.18, 0, s * 0.14], { n: 5, c2: 0x6c5c8c }); P.corne(0.1, 0.55, 4, s * 0.42, 1.45, 0.42, 0x54476e, [0.95, 0, s * -0.3], [0.2, 0, 0], { n: 5 }); }
        P.a(0.4, 0.06, 0, 0.72, -0.56, 0x8d7fa8, { n: 7, k: 0.7 }); for (i = 0; i < 6; i++) { var a = i / 6 * PI * 2; P.p(0.05, 0.22, cos(a) * 0.45, 0.72 + sin(a) * 0.45, -0.6, 0xb9a8d8, { r: [0, 0, a - PI / 2], n: 4, k: 0.6 }); } L(0xc36bff, 2.6).p.a(0.3, 0.025, 0, 0.72, -0.62, 0xffffff, { n: 20 });
      },
      neck: function (P) { for (var i = 0; i < 3; i++) P.c(0.3 - i * 0.02, 0.3 - i * 0.02, 0.09, 0, -0.02 + i * 0.07, 0.02, i % 2 ? 0x2a2140 : 0x3d3157, { r: [0, 0, 0], n: 9 }); },
      head: function (P, L) {
        var i, s; for (s = -1; s < 2; s += 2) { P.b(0.46, 0.15, 0.2, s * 0.25, 0.77, -0.5, 0x2b2140, { b: 0.05, r: [0.2, 0, s * 0.4] }); P.b(0.2, 0.3, 0.2, s * 0.42, 0.34, -0.44, 0x4a3c68, { b: 0.06, r: [0, s * 0.4, s * 0.3] }); P.corne(0.15, 1.35, 7, s * 0.42, 0.92, 0.0, 0x54476e, [0.25, 0, s * -0.95], [0.16, 0, s * 0.2], { n: 6, c2: 0x7a69a0, k: 0.2 }); P.corne(0.08, 0.6, 4, s * 0.5, 0.42, 0.1, 0x54476e, [0.3, 0, s * -1.5], [0.25, 0, s * 0.25], { n: 5 }); }
        for (i = 0; i < 8; i++) P.p(0.035, i === 1 || i === 6 ? 0.27 : 0.14, -0.29 + i * 0.083, 0.24, -0.54, 0xb9aecb, { r: [PI, 0, 0], n: 4, k: 0.3 }); P.b(0.12, 0.2, 0.08, 0, 0.5, -0.55, 0x120d1c, { b: 0.03 }); L(0xffffff, 3).p.b(0.06, 0.05, 0.02, -0.17, 0.59, -0.57, 0xffffff); L(0xffffff, 3).p.b(0.06, 0.05, 0.02, 0.17, 0.59, -0.57, 0xffffff);
      },
      jaw: function (P) { for (var i = 0; i < 7; i++) P.p(0.035, i === 0 || i === 6 ? 0.24 : 0.12, -0.27 + i * 0.09, 0.08, -0.24, 0xb9aecb, { n: 4, k: 0.3 }); P.p(0.12, 0.34, 0, -0.18, -0.2, 0x3d3157, { r: [PI - 0.4, 0, 0], n: 4 }); },
      th: function (P, L, s) { P.b(0.46, 0.62, 0.42, 0, -0.38, 0.02, 0x33284a, { b: 0.12, t: [0.9, 1] }); P.b(0.22, 0.9, 0.1, s * 0.1, -0.6, -0.24, 0x4a3c68, { b: 0.04 }); },
      kn: function (P) { P.b(0.3, 0.52, 0.32, 0, -0.42, 0.08, 0x33284a, { b: 0.1, t: [1, 0.8] }); P.corne(0.1, 0.5, 4, 0, 0.0, -0.14, 0x8d7fa8, [-1.0, 0, 0], [0.32, 0, 0], { n: 5, k: 0.3 }); for (var i = 0; i < 3; i++) P.p(0.05, 0.26, 0, -0.3 - i * 0.3, 0.18, 0x6a5a86, { r: [1.9, 0, 0], n: 4 }); },
      ft: function (P) { for (var i = -1; i < 2; i++) P.corne(0.075, 0.42, 3, i * 0.13, -0.34, -0.42, 0x9ff3ff, [-1.75, 0, i * -0.15], [-0.3, 0, 0], { n: 5, k: 0.4 }); P.corne(0.07, 0.3, 3, 0, -0.25, 0.16, 0x6a5a86, [1.9, 0, 0], [0.2, 0, 0], { n: 4 }); },
      sh: function (P, L, s) { P.b(0.5, 0.62, 0.5, 0, -0.36, 0, 0x382c50, { b: 0.14, t: [1.1, 1.1] }); for (var i = 0; i < 3; i++) P.corne(0.12 - i * 0.02, 0.62 - i * 0.12, 4, s * 0.22, 0.2 - i * 0.2, 0.05, 0x6a5a86, [0.2, 0, s * -(0.7 + i * 0.35)], [0.1, 0, s * 0.18], { n: 5, k: 0.2 }); P.b(0.16, 0.7, 0.14, s * -0.05, -0.95, -0.18, 0x4a3c68, { b: 0.05 }); },
      el: function (P, L, s) { P.b(0.42, 0.5, 0.42, 0, -0.3, 0.02, 0x382c50, { b: 0.12, u: [0.8, 0.8] }); P.pose(F.boite(0.05, 0.95, 0.24, 0.02, [1, 0.3], [1, 0.2]), s * 0.2, -0.62, 0.16, 0xa99ac8, { r: [0.12, 0, 0], k: 0.9 }); for (var i = 0; i < 3; i++) P.p(0.05, 0.24, s * 0.14, -0.3 - i * 0.28, 0.24, 0x8d7fa8, { r: [2.1, 0, 0], n: 4, k: 0.5 }); P.p(0.09, 0.4, 0, 0.05, 0.18, 0x6a5a86, { r: [1.3, 0, 0], n: 5 }); },
      hand: function (P) { P.b(0.5, 0.16, 0.5, 0, -0.02, 0, 0x8d7fa8, { b: 0.04, k: 0.8 }); }
    },
    fulgor: {
      hips: function (P, L) { var i; for (i = 0; i < 7; i++) P.b(0.2, 0.42, 0.06, -0.63 + i * 0.21, -0.34, -0.5, i % 2 ? 0x3a4f9a : 0x9fabc2, { b: 0.02, k: 0.8, u: [0.7, 1] }); P.c(0.2, 0.2, 0.08, 0, 0.18, -0.5, 0xe8b23a, { r: [0, 0, 0], k: 1, n: 16 }); L(0xfff3b0, 3).p.b(0.08, 0.22, 0.03, 0, 0.18, -0.55, 0xffffff, { r: [0, 0, 0.5] }); },
      spine: function (P) { var i, s; for (i = 0; i < 3; i++) for (s = -1; s < 2; s += 2) P.b(0.5, 0.22, 0.12, s * 0.28, 0.18 + i * 0.24, -0.42, 0x4a63b8, { b: 0.05, k: 0.55, r: [0, s * -0.18, 0] }); P.b(1.26, 0.1, 0.9, 0, 0.06, 0, 0xe8b23a, { k: 1, b: 0.03 }); },
      chest: function (P, L) {
        var s, i; for (s = -1; s < 2; s += 2) { P.b(0.86, 0.66, 0.24, s * 0.44, 0.84, -0.54, 0x4059b0, { b: 0.1, k: 0.6, r: [0.1, s * -0.2, s * -0.06] }); P.b(0.06, 0.7, 0.08, s * 0.88, 0.8, -0.56, 0xe8b23a, { k: 1, b: 0.02, r: [0, 0, s * 0.12] }); P.b(0.7, 0.16, 0.2, s * 0.4, 0.4, -0.52, 0x2c3f86, { b: 0.05, k: 0.6, r: [0, s * -0.15, 0] }); for (i = 0; i < 3; i++) P.b(0.34, 0.16, 0.34, s * (0.35 + i * 0.32), 1.6, 0.05, i % 2 ? 0xb9c6de : 0xa9b6cf, { b: 0.07 }); P.c(0.13, 0.13, 0.08, s * 0.72, 1.28, -0.62, 0xe8b23a, { k: 1, n: 12 }); }
        P.b(2.0, 0.26, 1.2, 0, 1.36, 0.02, 0x33489a, { b: 0.1, k: 0.5, t: [0.8, 0.8] }); P.b(2.06, 0.08, 1.24, 0, 1.24, 0.02, 0xe8b23a, { b: 0.03, k: 1 }); for (i = 0; i < 9; i++) { var q = (i - 4) / 4; P.b(0.3, 0.3, 0.3, q * 0.86, 1.46 + (i % 2) * 0.05, -0.42 - (1 - q * q) * 0.12, i % 2 ? 0x9aa9c4 : 0xc3cde0, { b: 0.1, r: [0.3, q * 0.6, q * -0.3] }); } P.a(0.34, 0.05, 0, 0.72, -0.68, 0xe8b23a, { k: 1, n: 24 }); P.b(0.5, 0.6, 0.2, 0, 1.35, 0.45, 0x2c3f86, { b: 0.06, k: 0.5 }); P.a(0.42, 0.09, 0, 1.42, -0.02, 0xe8b23a, { r: [PI / 2, 0, 0], k: 1, n: 14 });
      },
      head: function (P, L) {
        var s, i; P.b(1.02, 0.34, 0.98, 0, 0.84, 0, 0xe8b23a, { b: 0.08, k: 1 }); for (i = 0; i < 5; i++) P.b(0.12, 0.34 - abs(i - 2) * 0.03, 0.26, 0, 1.12 + (i === 2 ? 0.04 : 0), -0.36 + i * 0.2, i % 2 ? 0xa9b6cf : 0x5b7be0, { b: 0.04, r: [-0.15, 0, 0] }); for (s = -1; s < 2; s += 2) { P.b(0.34, 0.12, 0.16, s * 0.23, 0.68, -0.5, 0xa9b6cf, { b: 0.05, r: [0.1, 0, s * 0.38] }); P.b(0.12, 0.56, 0.4, s * 0.52, 0.44, -0.08, 0xe8b23a, { b: 0.04, k: 1 }); P.corne(0.1, 0.72, 5, s * 0.54, 0.84, 0.05, 0xa9b6cf, [0.5, 0, s * -0.9], [0.12, 0, s * 0.26], { n: 5, k: 0.4 }); P.b(0.16, 0.14, 0.12, s * 0.34, 0.4, -0.46, 0x3d57ae, { b: 0.05, k: 0.4 }); }
        P.b(0.15, 0.3, 0.16, 0, 0.48, -0.5, 0x34499a, { b: 0.05, k: 0.3 }); L(0xffffff, 3.4).p.b(0.08, 0.05, 0.02, -0.2, 0.555, -0.53, 0xffffff); L(0xffffff, 3.4).p.b(0.08, 0.05, 0.02, 0.2, 0.555, -0.53, 0xffffff);
      },
      jaw: function (P) { for (var i = 0; i < 5; i++) { var x = (i - 2) * 0.21; P.corne(0.13, 0.75 - abs(i - 2) * 0.12, 4, x, -0.3, -0.24, i % 2 ? 0xa9b6cf : 0xc9d4ea, [PI - 0.15, 0, x * 0.3], [0.12, 0, 0], { n: 6 }); } P.a(0.09, 0.035, 0, -0.72, -0.2, 0xe8b23a, { r: [PI / 2, 0, 0], k: 1, n: 10 }); for (i = 0; i < 6; i++) P.b(0.1, 0.09, 0.05, -0.27 + i * 0.108, 0.05, -0.27, 0xffffff, { b: 0.02 }); },
      th: function (P) { P.b(0.5, 0.75, 0.14, 0, -0.42, -0.33, 0x4a63b8, { b: 0.06, k: 0.6, u: [0.8, 1] }); P.b(0.54, 0.07, 0.16, 0, -0.1, -0.33, 0xe8b23a, { k: 1, b: 0.02 }); P.b(0.66, 0.1, 0.66, 0, -0.86, 0, 0x1c2a5a, { b: 0.03 }); },
      kn: function (P) { P.pose(F.boite(0.4, 0.42, 0.22, 0.08, [0.3, 1]), 0, 0.12, -0.36, 0xe8b23a, { k: 1, r: [-0.15, 0, 0] }); P.b(0.42, 0.78, 0.14, 0, -0.55, -0.27, 0x9fabc2, { b: 0.05, k: 0.85, u: [0.75, 1] }); P.b(0.06, 0.74, 0.17, 0, -0.55, -0.28, 0xe8b23a, { k: 1, b: 0.02 }); [-0.35, -0.75].forEach(function (y) { P.b(0.56, 0.07, 0.6, 0, y, 0, 0x5a3a20, { b: 0.02 }); }); },
      ft: function (P) { P.b(0.5, 0.2, 0.36, 0, -0.06, -0.5, 0x9fabc2, { b: 0.07, k: 0.85 }); P.b(0.42, 0.14, 0.2, 0, -0.1, -0.68, 0xe8b23a, { b: 0.05, k: 1 }); },
      sh: function (P, L, s) { P.b(1.1, 0.34, 1.12, s * 0.12, 0.38, 0, 0x4a63b8, { b: 0.12, k: 0.65, t: [0.7, 0.75], r: [0, 0, s * -0.14] }); P.b(1.16, 0.09, 1.16, s * 0.12, 0.2, 0, 0xe8b23a, { b: 0.03, k: 1, r: [0, 0, s * -0.14] }); P.corne(0.13, 0.8, 5, s * 0.42, 0.45, 0, 0xa9b6cf, [0, 0, s * -0.55], [0, 0, s * 0.16], { n: 5, k: 0.5 }); P.b(0.62, 0.42, 0.62, 0, -0.5, 0, 0x33489a, { b: 0.16, k: 0.3 }); P.b(0.6, 0.08, 0.6, 0, -0.85, 0, 0xe8b23a, { k: 1, b: 0.02 }); },
      el: function (P, L, s) { P.b(0.5, 0.8, 0.16, 0, -0.5, -0.32, 0x9fabc2, { b: 0.06, k: 0.85 }); P.b(0.72, 0.1, 0.72, 0, -0.95, 0, 0xe8b23a, { k: 1, b: 0.03 }); P.b(0.72, 0.1, 0.72, 0, -0.12, 0, 0xe8b23a, { k: 1, b: 0.03 }); P.pose(F.boite(0.08, 0.7, 0.3, 0.03, [1, 0.2]), s * 0.36, -0.42, 0.12, 0x9fabc2, { k: 0.9, r: [0.2, 0, s * -0.1] }); L(0xffe84a, 2.6).p.b(0.05, 0.4, 0.03, 0, -0.5, -0.41, 0xffffff, { r: [0, 0, 0.35] }); },
      hand: function (P) { P.b(0.6, 0.14, 0.6, 0, -0.04, 0, 0xe8b23a, { k: 1, b: 0.03 }); },
      spear: function (P, L) { var i, s; for (i = 0; i < 9; i++) P.a(0.09, 0.02, 0, 0, 0.7 - i * 0.12, 0x6a3f22, { n: 8 }); P.c(0.13, 0.09, 0.2, 0, 0, -1.95, 0xe8b23a, { k: 1, n: 10 }); P.pose(F.boite(0.34, 0.95, 0.08, 0.03, [0.05, 0.4]), 0, 0, -2.6, 0xeaf0ff, { r: [-PI / 2, 0, 0], k: 1 }); for (s = -1; s < 2; s += 2) { P.corne(0.08, 0.6, 5, s * 0.1, 0, -2.0, 0xe8b23a, [-PI / 2, 0, s * -1.1], [0, 0, s * 0.32], { n: 4, k: 1 }); } P.p(0.08, 0.35, 0, 0, 1.2, 0xe8b23a, { r: [PI / 2, 0, 0], n: 6, k: 1 }); L(0xfff3a0, 3.2).p.b(0.05, 0.05, 0.9, 0, 0, -2.55, 0xffffff, { b: 0.01 }); }
    },
    gelidor: {
      hips: function (P) { var i; for (i = 0; i < 6; i++) P.b(0.42, 0.4, 0.3, -0.8 + i * 0.32, -0.2 - (i % 2) * 0.1, -0.62, i % 2 ? 0x3f566e : 0x587590, { b: 0.09, r: [0.1, 0, (i - 2.5) * 0.12] }); },
      spine: function (P) { var i, s; for (i = 0; i < 3; i++) for (s = -1; s < 2; s += 2) P.b(0.84, 0.36, 0.34, s * 0.5, 0.3 + i * 0.34, -0.72, i % 2 ? 0x5b7893 : 0x4a657f, { b: 0.11, r: [0.05, s * -0.2, s * (0.1 - i * 0.06)] }); },
      chest: function (P, L) {
        var i, s; for (s = -1; s < 2; s += 2) { P.b(1.2, 0.9, 0.5, s * 0.72, 1.12, -0.82, 0x587590, { b: 0.18, r: [0.12, s * -0.24, s * -0.12] }); P.b(0.8, 0.46, 0.4, s * 0.95, 0.4, -0.8, 0x46607a, { b: 0.14, r: [0, s * -0.3, s * 0.2] }); P.b(0.9, 0.6, 1.2, s * 1.2, 1.55, 0.1, 0x4d6a86, { b: 0.2, r: [0, 0, s * -0.25] }); for (i = 0; i < 4; i++) P.pose(F.boite(0.34 - i * 0.04, 1.0 - i * 0.14, 0.34 - i * 0.04, 0.05, [0.12, 0.12]), s * (0.75 + i * 0.26), 2.15 - i * 0.16, 0.25 + (i % 2) * 0.3, i % 2 ? 0xbfeaff : 0x8fd2f2, { r: [0.35, 0, s * -(0.2 + i * 0.22)], k: 0.75 }); for (i = 0; i < 5; i++) P.p(0.07, 0.28 + (i % 3) * 0.14, s * (0.45 + i * 0.24), 1.62 - (i % 2) * 0.05, -0.98, 0xa9d8ec, { r: [PI, 0, 0], n: 5, k: 0.7 }); }
        for (i = 0; i < 14; i++) { s = i % 2 ? 1 : -1; P.b(0.5 - (i % 3) * 0.08, 0.2, 0.46, s * (0.55 + (i % 7) * 0.17), 1.86 - (i % 7) * 0.035, -0.5 + ((i * 5) % 7) * 0.2, i % 3 ? 0xb9d2e2 : 0xa3c2d6, { b: 0.09, r: [0.1, i, s * -0.14] }); }
        P.a(0.44, 0.09, 0, 0.75, -1.08, 0x3a5168, { n: 6, k: 0.2 }); L(0x9ff2ff, 2.8).p.pose(F.boite(0.36, 0.36, 0.12, 0.08), 0, 0.75, -1.12, 0xffffff, { r: [0, 0, PI / 4] });
      },
      head: function (P, L) {
        var i, s; for (s = -1; s < 2; s += 2) { P.b(0.62, 0.26, 0.4, s * 0.3, 0.58, -0.72, 0x34495f, { b: 0.09, r: [0.2, 0, s * 0.34] }); P.b(0.34, 0.42, 0.44, s * 0.5, 0.2, -0.55, 0x3f566e, { b: 0.11, r: [0, s * 0.35, s * 0.15] }); P.corne(0.17, 1.0, 5, s * 0.62, 0.55, -0.2, 0xa8def6, [0.3, 0, s * -1.2], [0.1, 0, s * 0.34], { n: 5, k: 0.75, c2: 0xa9d8ec }); L(0xffffff, 3.2).p.b(0.1, 0.06, 0.02, s * 0.25, 0.41, -0.85, 0xffffff); }
        for (i = 0; i < 8; i++) P.b(0.42, 0.2, 0.42, ((i % 4) - 1.5) * 0.32, 0.8, -0.5 + (i > 3 ? 0.42 : 0), i % 3 ? 0xb9d2e2 : 0xa3c2d6, { b: 0.08, r: [0.1, i, 0.08] }); for (i = 0; i < 7; i++) P.p(0.06, 0.2 + (i % 2) * 0.12, -0.42 + i * 0.14, 0.0, -0.78, 0xbfdcea, { r: [PI, 0, 0], n: 4, k: 0.6 }); P.b(0.28, 0.26, 0.22, 0, 0.26, -0.86, 0x2b3d50, { b: 0.08 });
      },
      jaw: function (P) { var i; for (i = 0; i < 6; i++) P.p(0.06, 0.18 + (i % 2) * 0.1, -0.36 + i * 0.145, 0.08, -0.36, 0xbfdcea, { n: 4, k: 0.6 }); for (i = 0; i < 7; i++) P.pose(F.boite(0.16, 0.5 - abs(i - 3) * 0.08, 0.16, 0.03, null, [0.1, 0.1]), (i - 3) * 0.15, -0.5, -0.24 + abs(i - 3) * 0.05, i % 2 ? 0xc6ecff : 0xbfdcea, { k: 0.7, r: [0.1, 0, (i - 3) * 0.08] }); },
      th: function (P) { P.b(0.86, 0.5, 0.4, 0, -0.35, -0.42, 0x587590, { b: 0.15, r: [0.08, 0, 0.06] }); P.b(0.4, 0.5, 0.86, 0.4, -0.3, 0, 0x46607a, { b: 0.13 }); P.b(0.4, 0.5, 0.86, -0.4, -0.45, 0, 0x46607a, { b: 0.13 }); },
      kn: function (P) { P.pose(F.boite(0.6, 0.6, 0.4, 0.1, [0.6, 0.6]), 0, 0.02, -0.46, 0x9fd6f0, { k: 0.7, r: [-0.2, 0, 0.2] }); for (var i = 0; i < 4; i++) P.b(0.3, 0.42, 0.3, cos(i * 1.57 + 0.78) * 0.45, -0.38, sin(i * 1.57 + 0.78) * 0.45, i % 2 ? 0x4a657f : 0x3a5168, { b: 0.1, r: [0, i, 0.1] }); },
      ft: function (P) { for (var i = -1; i < 2; i++) { P.b(0.36, 0.3, 0.42, i * 0.36, -0.08, -0.72, 0x587590, { b: 0.11, r: [0.12, i * -0.14, 0] }); P.pose(F.boite(0.2, 0.34, 0.16, 0.03, [0.2, 0.2]), i * 0.38, -0.12, -1.0, 0xa9d8ec, { r: [-1.8, 0, 0], k: 0.7 }); } },
      sh: function (P, L, s) { P.b(1.15, 0.7, 1.15, s * 0.08, -0.15, 0, 0x587590, { b: 0.24, r: [0.05, 0.2, s * -0.1] }); P.b(0.6, 0.55, 0.5, s * 0.25, -0.85, -0.3, 0x46607a, { b: 0.15, r: [0, s * 0.3, 0.1] }); P.b(0.5, 0.6, 0.6, s * -0.2, -1.05, 0.25, 0x3f566e, { b: 0.15 }); for (var i = 0; i < 4; i++) P.pose(F.boite(0.26, 0.75 - i * 0.1, 0.26, 0.04, [0.1, 0.1]), s * (0.45 + (i % 2) * 0.1), 0.15 - i * 0.3, 0.1 - (i % 2) * 0.3, i % 2 ? 0x9fd6f0 : 0xd0f1ff, { r: [0, 0, s * -(0.8 + i * 0.15)], k: 0.75 }); },
      el: function (P, L, s) { var i; P.b(1.24, 0.5, 1.24, 0, -0.34, 0, 0x6d8fac, { b: 0.2, r: [0, 0.3, 0] }); P.b(1.2, 0.46, 1.2, 0, -0.95, 0, 0x587590, { b: 0.2, r: [0, -0.2, 0] }); for (i = 0; i < 5; i++) P.pose(F.boite(0.24, 0.6 + (i % 2) * 0.24, 0.24, 0.04, [0.08, 0.08]), s * 0.5, -0.2 - i * 0.24, 0.3 - i * 0.05, i % 2 ? 0xd0f1ff : 0x9fd6f0, { r: [0.5, 0, s * -1.1], k: 0.75 }); L(0x7fe8ff, 2).p.b(0.08, 0.7, 0.05, s * -0.1, -0.65, -0.62, 0xffffff, { r: [0, 0, 0.25], b: 0.02 }); },
      hand: function (P) { P.b(1.12, 0.78, 1.0, 0, -0.38, 0.05, 0x3f566e, { b: 0.2 }); for (var i = 0; i < 4; i++) P.b(0.5, 0.5, 0.5, cos(i * 1.57 + 0.4) * 0.42, -0.36, sin(i * 1.57 + 0.4) * 0.42, i % 2 ? 0x587590 : 0x46607a, { b: 0.15, r: [0.1, i * 0.5, 0] }); }
    },
    vortax: {
      hips: function (P, L) { var i; for (i = 0; i < 7; i++) P.pose(F.boite(0.26, 0.66 - abs(i - 3) * 0.06, 0.08, 0.03, null, [0.4, 1]), -0.78 + i * 0.26, -0.42, -0.62, i % 2 ? 0xe8b23a : 0x3a2f4c, { k: i % 2 ? 1 : 0.4, r: [0.1, 0, 0] }); P.b(0.5, 0.42, 0.14, 0, 0.12, -0.62, 0xe8b23a, { k: 1, b: 0.06 }); L(0xff5a2a, 3).p.pose(F.boite(0.2, 0.2, 0.1, 0.05), 0, 0.12, -0.7, 0xffffff, { r: [0, 0, PI / 4] }); },
      spine: function (P) { var i, s; for (i = 0; i < 3; i++) for (s = -1; s < 2; s += 2) P.b(0.6, 0.28, 0.2, s * 0.34, 0.3 + i * 0.3, -0.52, i % 2 ? 0x382c48 : 0x443758, { b: 0.09, r: [0, s * -0.18, s * 0.08] }); for (i = 0; i < 3; i++) P.corne(0.15, 0.6, 4, 0, 0.2 + i * 0.32, 0.5, 0xe8b23a, [1.3, 0, 0], [-0.24, 0, 0], { n: 5, k: 0.9 }); },
      chest: function (P, L) {
        var i, s; for (s = -1; s < 2; s += 2) { P.b(1.12, 0.78, 0.34, s * 0.62, 1.12, -0.7, 0x443758, { b: 0.14, r: [0.12, s * -0.22, s * -0.08] }); P.b(0.12, 0.95, 0.16, s * 1.18, 1.0, -0.74, 0xe8b23a, { k: 1, b: 0.04, r: [0, 0, s * 0.2] }); P.b(0.9, 0.12, 0.2, s * 0.6, 0.68, -0.8, 0xe8b23a, { k: 1, b: 0.03, r: [0, s * -0.2, s * 0.25] }); for (i = 0; i < 3; i++) P.corne(0.16 - i * 0.02, 0.95 - i * 0.14, 5, s * (0.7 + i * 0.36), 1.9 - i * 0.06, 0.25, 0x5a4a70, [0.45, 0, s * -(0.35 + i * 0.25)], [0.05, 0, s * 0.2], { n: 5, c2: 0xe8b23a, k: 0.5 }); P.b(0.7, 0.34, 0.3, s * 0.66, 0.36, -0.68, 0x382c48, { b: 0.1, r: [0, s * -0.25, s * 0.12] }); }
        P.b(2.5, 0.3, 1.4, 0, 1.68, 0, 0x382c48, { b: 0.12, t: [0.72, 0.75] }); for (i = -2; i < 3; i++) P.pose(F.boite(0.52, 0.5, 0.14, 0.04, null, [0.35, 1]), i * 0.5, 1.56 - (2 - abs(i)) * 0.07, -0.78 + abs(i) * 0.08, 0xd99f2e, { k: 1, r: [0.3, i * -0.16, i * 0.1] });
        P.a(0.5, 0.09, 0, 0.85, -0.82, 0xe8b23a, { n: 8, k: 1 }); for (i = 0; i < 8; i++) { var a = i / 8 * PI * 2 + 0.39; P.p(0.08, 0.3, cos(a) * 0.6, 0.85 + sin(a) * 0.6, -0.8, 0xffd98a, { r: [0, 0, a - PI / 2], n: 4, k: 1 }); } L(0xff7a3a, 3.2).p.a(0.38, 0.035, 0, 0.85, -0.9, 0xffffff, { n: 24 });
      },
      neck: function (P) { for (var i = 0; i < 3; i++) P.a(0.42 - i * 0.03, 0.09, 0, -0.06 + i * 0.12, 0, i % 2 ? 0x443758 : 0xe8b23a, { r: [PI / 2, 0, 0], n: 12, k: i % 2 ? 0.2 : 1 }); },
      head: function (P, L) {
        var i, s; for (s = -1; s < 2; s += 2) { P.b(0.58, 0.2, 0.26, s * 0.3, 0.82, -0.5, 0x382c48, { b: 0.07, r: [0.2, 0, s * 0.42] }); P.b(0.3, 0.36, 0.3, s * 0.48, 0.38, -0.36, 0x443758, { b: 0.1, r: [0, s * 0.4, s * 0.2] }); P.corne(0.2, 1.75, 8, s * 0.5, 0.95, 0.1, 0x4a3b5e, [0.1, 0, s * -1.25], [0.1, 0, s * 0.27], { n: 7, c2: 0x6b5684, k: 0.3 }); P.corne(0.1, 0.6, 4, s * 0.56, 0.6, 0.1, 0x4a3b5e, [0.4, 0, s * -1.5], [0.2, 0, s * 0.2], { n: 5 }); L(0xffffff, 3.6).p.b(0.09, 0.06, 0.02, s * 0.21, 0.605, -0.54, 0xffffff); }
        for (i = 0; i < 8; i++) P.p(0.045, i === 1 || i === 6 ? 0.34 : 0.17, -0.35 + i * 0.1, 0.22, -0.5, 0xd6c39c, { r: [PI, 0, 0], n: 4, k: 0.3 }); P.b(0.24, 0.24, 0.2, 0, 0.46, -0.52, 0x241b30, { b: 0.07 });
      },
      jaw: function (P) { for (var i = 0; i < 7; i++) P.p(0.045, i === 0 || i === 6 ? 0.36 : 0.16, -0.36 + i * 0.12, 0.1, -0.3, 0xd6c39c, { n: 4, k: 0.3 }); for (i = -1; i < 2; i++) P.corne(0.09, 0.45, 3, i * 0.24, -0.24, -0.24, 0x5a4a70, [PI - 0.35, 0, i * 0.2], [0.25, 0, 0], { n: 5 }); },
      th: function (P) { P.b(0.72, 0.72, 0.3, 0, -0.42, -0.36, 0x443758, { b: 0.13, u: [0.8, 1] }); P.b(0.84, 0.1, 0.88, 0, -0.98, 0, 0xe8b23a, { k: 1, b: 0.03 }); },
      kn: function (P) { P.corne(0.2, 0.62, 4, 0, 0.1, -0.36, 0xe8b23a, [-0.7, 0, 0], [0.3, 0, 0], { n: 5, k: 1 }); P.b(0.52, 0.66, 0.2, 0, -0.5, -0.34, 0x443758, { b: 0.08, u: [0.75, 1] }); P.b(0.08, 0.66, 0.24, 0, -0.5, -0.35, 0xe8b23a, { k: 1, b: 0.02 }); },
      ft: function (P) { for (var i = -1; i < 2; i++) P.corne(0.12, 0.46, 3, i * 0.26, -0.12, -0.66, 0xd6c39c, [-1.7, 0, i * -0.14], [-0.25, 0, 0], { n: 5, k: 0.4 }); P.b(0.7, 0.2, 0.5, 0, 0.06, -0.3, 0xe8b23a, { b: 0.07, k: 1 }); },
      sh: function (P, L, s, bas) { var k = bas ? 0.75 : 1; P.b(1.0 * k, 0.4 * k, 1.05 * k, s * 0.14, 0.26 * k, 0, 0x443758, { b: 0.14, t: [0.7, 0.75], r: [0, 0, s * -0.15] }); P.b(1.06 * k, 0.1, 1.1 * k, s * 0.14, 0.08, 0, 0xe8b23a, { k: 1, b: 0.03, r: [0, 0, s * -0.15] }); P.corne(0.16 * k, 0.9 * k, 5, s * 0.4, 0.28, 0, 0xffd98a, [0, 0, s * -0.7], [0, 0, s * 0.2], { n: 5, k: 0.9 }); P.b(0.64, 0.6, 0.64, 0, -0.55, 0, 0x382c48, { b: 0.18 }); },
      el: function (P, L, s) { var i; P.b(0.5, 0.6, 0.2, 0, -0.72, -0.28, 0x443758, { b: 0.08 }); P.b(0.68, 0.1, 0.68, 0, -1.04, 0, 0xe8b23a, { k: 1, b: 0.03 }); for (i = 0; i < 3; i++) P.corne(0.1, 0.42, 3, s * 0.28, -0.35 - i * 0.27, 0.1, 0xffd98a, [0.4, 0, s * -1.3], [0, 0, s * 0.3], { n: 4, k: 0.9 }); },
      hand: function (P) { P.b(0.56, 0.12, 0.56, 0, -0.02, 0, 0xe8b23a, { k: 1, b: 0.03 }); },
      tail: function (P) { P.corne(0.13, 0.5, 3, 0, -0.2, 0.2, 0xffd98a, [2.0, 0, 0], [0.25, 0, 0], { n: 4, k: 0.9 }); P.corne(0.13, 0.42, 3, 0, -0.62, 0.17, 0xffd98a, [2.0, 0, 0], [0.25, 0, 0], { n: 4, k: 0.9 }); P.b(0.46, 0.5, 0.14, 0, -0.45, -0.18, 0x443758, { b: 0.06 }); }
    }
  };
  DETAILS.vortax.tail1 = DETAILS.vortax.tail2 = DETAILS.vortax.tail3 = DETAILS.vortax.tail;
  DETAILS.vortax.tail4 = function (P, L) { DETAILS.vortax.tail(P); P.pose(F.boite(0.62, 0.9, 0.1, 0.03, null, [0.05, 1]), 0, -1.2, 0, 0xffd98a, { k: 1 }); for (var s = -1; s < 2; s += 2) P.corne(0.12, 0.6, 4, s * 0.2, -0.95, 0, 0xe8b23a, [PI, 0, s * 0.9], [0, 0, s * -0.3], { n: 4, k: 1 }); };

  // ================= LE MOUVEMENT =================
  function ressort(M, nom, i, cible, w, z, dt, x) { var v = M.v[nom] || (M.v[nom] = [0, 0, 0]); v[i] += ((cible - x) * w * w - v[i] * 2 * z * w) * dt; return x + v[i] * dt; }
  var OBJ = {};
  function bouger(M, pose, dt, vif) {
    var e = M.e, T = M.T, rig = M.rig, an = e.anim, act = an && an.act, kind = e.mv ? e.mv.kind : 'ground', P = {}, n, i, k, w, t, p; dt = min(dt, 0.06); M.t += dt * (1 + (an ? an.mood : 0) * 0.35); t = M.t;
    var humeur = an ? an.mood || 0 : 0, sol = M.boss ? (kind === 'ground' || kind === 'dash') : false, J = game.player;
    // la vitesse réelle, lissée
    var ax = (e.pos.x - M.lx) / dt, az = (e.pos.z - M.lz) / dt, saut = ax * ax + az * az > 3600; M.lx = e.pos.x; M.lz = e.pos.z; if (saut) { ax = az = 0; M.replacer = true; }
    k = 1 - Math.exp(-dt * 12); M.vx += (ax - M.vx) * k; M.vz += (az - M.vz) * k; M.vit = Math.hypot(M.vx, M.vz); var oy = tour(e.yaw - M.ly) / dt; M.ly = e.yaw; M.om += (borne(oy, -6, 6) - M.om) * k;
    var c = cos(e.yaw), s = sin(e.yaw), av = -(s * M.vx + c * M.vz), lat = c * M.vx - s * M.vz;   // avance et pas de côté, vus du boss
    // ---- la base : tenue de repos, souffle, balancement ----
    if (sol) {
      for (n in T.R0) P[n] = n.charAt(0) === '$' ? T.R0[n] : T.R0[n].slice();
      var sf = sin(t * 1.9), sf2 = sin(t * 1.9 - 0.7), len = sin(t * 0.83);
      plus(P, 'spine', sf * 0.03 - humeur * 0.16, len * 0.06, 0); plus(P, 'chest', sf2 * 0.05 - humeur * 0.08, -len * 0.04, len * 0.025);
      plus(P, 'shL', sf2 * 0.05 + humeur * 0.15, 0, -sf2 * 0.05 - humeur * 0.15); plus(P, 'shR', sf2 * 0.05 + humeur * 0.15, 0, sf2 * 0.05 + humeur * 0.15); plus(P, 'elL', sin(t * 1.3) * 0.09 + humeur * 0.2); plus(P, 'elR', sin(t * 1.1 + 1) * 0.09 + humeur * 0.2);
      if (rig.bones.shL2) { plus(P, 'shL2', sin(t * 1.5) * 0.16, 0, sin(t * 0.9) * 0.12); plus(P, 'shR2', sin(t * 1.5 + 2.2) * 0.16, 0, sin(t * 0.9 + 1.4) * 0.12); plus(P, 'elL2', sin(t * 2.1) * 0.22); plus(P, 'elR2', sin(t * 2.1 + 2) * 0.22); plus(P, 'handL2', sin(t * 2.6) * 0.3); plus(P, 'handR2', sin(t * 2.6 + 1.5) * 0.3); }
      P.$y = (P.$y || 0) - humeur * 0.07 + sf * 0.012; P.jaw = [0.06 + max(0, sin(t * 0.9)) * 0.1 + humeur * 0.18, 0, 0]; P.d = [0.35, 0.35];
      // l'élan : il se penche dans la course et dans les virages
      plus(P, 'spine', -borne(av * 0.035, -0.12, 0.4), borne(M.om * 0.05, -0.25, 0.25), 0); plus(P, 'hips', -borne(av * 0.012, -0.05, 0.14), 0, borne(-lat * 0.02 + M.om * M.vit * 0.004, -0.18, 0.18)); plus(P, 'chest', 0, borne(M.om * 0.06, -0.3, 0.3), 0);
      if (M.bal != null) { var b = M.bal * T.bras * min(1, M.vit / 3 + 0.15); plus(P, 'shL', -b, 0, 0); plus(P, 'shR', b, 0, 0); plus(P, 'elL', max(0, -b) * 0.7); plus(P, 'elR', max(0, b) * 0.7); plus(P, 'chest', 0, b * 0.28, 0); plus(P, 'hips', 0, -b * 0.2, 0); P.$x = (P.$x || 0) + (M.poids || 0); plus(P, 'hips', 0, 0, (M.poids || 0) * 0.5); }
    } else {
      for (n in pose) P[n] = typeof pose[n] === 'number' ? pose[n] : pose[n].slice(); if (M.boss) { var L0 = rig.leg0 || (rig.leg0 = (an.c && an.c.leg) || 1); if (P.$y) P.$y /= L0; if (P.$z) P.$z /= L0; if (P.$x) P.$x /= L0; }
      if (P.jaw) P.jaw[0] = abs(P.jaw[0]); P.d = kind === 'leap' ? [0.2, 1] : kind === 'climb' ? [0.75 + 0.25 * sin(t * 5), 0.4] : [0.3, 0.7];
      if (kind === 'fly' && M.boss) { plus(P, 'spine', -borne(av * 0.05, -0.2, 0.5) - 0.1, 0, borne(-lat * 0.05, -0.35, 0.35)); plus(P, 'hips', -borne(av * 0.03, 0, 0.35), 0, borne(-lat * 0.03, -0.2, 0.2)); plus(P, 'thL', -borne(av * 0.05, 0, 0.6)); plus(P, 'thR', -borne(av * 0.06, 0, 0.7)); }
      if (kind === 'leap' && M.boss) plus(P, 'spine', -0.12, 0, 0);
    }
    // ---- l'action en cours, en plusieurs temps ----
    var libre = 0, frappe = false, style = act && act.style, ouvert = -1;
    if (act) {
      if (M.act !== act) { M.act = act; act.mc = { i: Math.random() }; M.geste = null; }
      p = min(1, act.t / act.dur); var kk = act.name === 'windup' ? W[style] : act.name === 'strike' ? S[style] : A[act.name];
      if (kk) { w = act.name === 'strike' ? (p > 0.72 ? 1 - (p - 0.72) / 0.28 * 0.6 : 1) : act.name === 'roar' || act.name === 'beat' || act.name === 'land' ? (p > 0.85 ? 1 - (p - 0.85) / 0.15 * 0.5 : 1) : 1; w *= min(1, act.t / 0.05 + 0.4); poser(P, kk, p, w); if (T.dos) ['hips', 'spine', 'chest'].forEach(function (q) { if (P[q] && P[q][0] < 0) P[q][0] *= T.dos; }); }
      frappe = act.name === 'strike'; vif = frappe ? 30 : act.name === 'windup' ? 13 : act.name === 'land' ? 24 : 15;
      var tr = act.name === 'windup' ? max(0, p - 0.55) * 0.09 : act.name === 'roar' || act.name === 'beat' ? (p > 0.3 && p < 0.85 ? 0.035 : 0) : 0;   // la rage qui monte : il tremble
      if (tr) { plus(P, 'shL', sin(t * 61) * tr, 0, cos(t * 53) * tr); plus(P, 'shR', cos(t * 59) * tr, 0, sin(t * 55) * tr); plus(P, 'head', sin(t * 67) * tr * 0.7, cos(t * 49) * tr * 0.7, 0); plus(P, 'jaw', sin(t * 71) * tr * 2); }
      if (act.name === 'beat' && p > 0.3 && p < 0.85) { var bt = sin(t * 17); P.shL = [1.15 + bt * 0.45, 0, 0.35]; P.shR = [1.15 - bt * 0.45, 0, -0.35]; P.elL = [1.75, 0, 0]; P.elR = [1.75, 0, 0]; P.d = [1, 0]; plus(P, 'chest', bt * 0.04, bt * 0.12, 0); vif = 26; }
      if (act.name === 'windup' && style === 'charge' && sol) { plus(P, 'hips', sin(p * 26) * 0.05, 0, sin(p * 13) * 0.05); }
      libre = style === 'stomp' && act.name !== 'roar' ? 1 : style === 'tourne' && frappe ? 2 : 0;
      if (style === 'tourne' && frappe) M.rot = (M.rot || 0) + dt * 15 * sin(min(1, p * 1.15) * PI) ;
    } else { M.act = null; if (M.boss) geste(M, P, dt, sol, t); }
    if (!(style === 'tourne' && frappe) && M.rot) { M.rot = tour(M.rot); M.rot *= Math.exp(-dt * 9); if (abs(M.rot) < 0.01) M.rot = 0; }
    // quand il est touché : il encaisse, puis se redresse
    if (an && an.hitT > 0 && M.boss) { var ch = an.hitT / 0.28 * min(1, an.hitPow); plus(P, 'spine', 0.1 * ch, 0.08 * an.hitSide * ch, 0.07 * an.hitSide * ch); plus(P, 'chest', 0.06 * ch, 0.1 * an.hitSide * ch, 0); plus(P, 'head', -0.12 * ch, 0.16 * an.hitSide * ch, 0.12 * an.hitSide * ch); }
    // étourdi : la tête dodeline
    if (e.brain && e.brain.stunT > 0 && M.boss) { P.$f = 0; P.head = [-0.35 + sin(t * 3) * 0.12, sin(t * 2.3) * 0.35, sin(t * 2.9) * 0.3]; P.spine = [-0.4, sin(t * 2.1) * 0.12, sin(t * 2.5) * 0.12]; P.shL = [0.3, 0, -0.15]; P.shR = [0.3, 0, 0.15]; P.$y = -0.3; P.jaw = [0.5, 0, 0]; P.d = [0.2, 0.2]; }
    // ---- le regard : la tête reste fixée sur le joueur, même quand le corps se tord ----
    var f = P.$f == null ? 1 : P.$f; M.regard += (f - M.regard) * min(1, dt * 8);
    if (J && rig.bones.head) {
      var jp = J.vehicle ? J.vehicle.pos : J.pos, dx = jp.x - e.pos.x, dz = jp.z - e.pos.z, dh = Math.hypot(dx, dz), ya = tour(Math.atan2(-dx, -dz) - e.yaw), ht = e.def.h * 0.84, pi = Math.atan2(jp.y + 1.3 - e.pos.y - ht, max(1.5, dh));
      if (abs(ya) > 2.4) ya *= 0.3; var tx = 0, ty = 0; ['hips', 'spine', 'chest', 'neck'].forEach(function (q) { if (P[q]) { tx += P[q][0]; ty += P[q][1]; } });
      var h = P.head || (P.head = [0, 0, 0]), g = M.regard * (I.mode === 'playing' || I.mode === 'photo' ? 1 : 0.6), mx = M.boss ? 1.15 : 0.8;
      h[0] = h[0] * (1 - g) + g * borne(pi * 0.9 - tx, -0.95, 0.95) + sin(t * 1.7) * 0.02; h[1] = h[1] * (1 - g * 0.8) + g * borne(ya - ty, -mx, mx); h[2] += g * (sin(t * 0.6) * 0.07 + (sin(t * 0.37) > 0.93 ? 0.22 : 0));
      if (sol && !act) { plus(P, 'chest', 0, borne(ya * 0.25, -0.3, 0.3), 0); h[1] -= borne(ya * 0.25, -0.3, 0.3) * g; }
    }
    // la mâchoire s'ouvre vers le bas
    if (P.jaw) P.jaw = [-P.jaw[0] * 0.62, P.jaw[1], P.jaw[2]];
    // la queue ondule et traîne derrière les virages
    if (rig.bones.tail1 && M.boss) for (i = 1; i < 5; i++) { n = 'tail' + i; var o = P[n] || [0, 0, 0]; P[n] = [o[0] + (i > 1 ? 0.1 * sin(t * 1.4 - i * 0.8) : 0) + (sol && i > 1 ? 0.1 : 0), sin(t * 1.6 - i * 0.75) * (0.14 + i * 0.05) * (1 + humeur) - borne(M.om * 0.1, -0.35, 0.35), sin(t * 1.1 - i) * 0.06]; }

    // ---- les ressorts ----
    var N = max(1, Math.ceil(dt / 0.012)), sd = dt / N, wb = vif * 1.15 * T.vif, nom, os, rp, q, ww, zz, r, y, jambe = M.boss ? an.c.leg || 1 : 1;
    for (i = 0; i < rig.names.length; i++) {
      nom = rig.names[i]; if (M.boss && nom.charAt(0) === 'c' && nom.charAt(1) === 'l') continue; os = rig.bones[nom]; rp = rig.rest[nom]; q = P[nom] || ZERO; r = os.rotation;
      var ch0 = nom.charAt(0); ww = wb; zz = T.amort;
      if (ch0 === 't' && nom.charAt(1) === 'a') { ww = 7.5 - nom.charCodeAt(4) % 5 * 0.9; zz = 0.38; } else if (ch0 === 'w') { ww = 10; zz = 0.5; } else if (nom.indexOf('el') === 0) ww = wb * 0.94; else if (nom.indexOf('hand') === 0) { ww = wb * 0.8; zz = T.amort * 0.85; } else if (nom === 'head') { ww = max(9, wb * 0.75); zz = 0.72; } else if (nom === 'hips' || nom === 'spine' || nom === 'chest') zz = min(0.95, T.amort + 0.16); else if (nom === 'jaw') { ww = 26; zz = 0.6; }
      ww = min(ww, 42);
      for (k = 0; k < N; k++) { r.x = ressort(M, nom, 0, rp[0] + q[0], ww, zz, sd, r.x); r.y = ressort(M, nom, 1, rp[1] + q[1], ww, zz, sd, r.y); r.z = ressort(M, nom, 2, rp[2] + q[2], ww, zz, sd, r.z); }
    }
    var hi = rig.bones.hips; if (hi) {
      var b0 = rig.base.hips, kj = M.boss ? jambe : 1, Y = b0[1] + (P.$y || 0) * kj; if (M.pieds && sol && !libre) Y = min(Y, b0[1] + (M.plafond || 0));
      for (k = 0; k < N; k++) { hi.position.x = ressort(M, '$', 0, b0[0] + (P.$x || 0) * kj, min(ww, 20), 0.8, sd, hi.position.x); hi.position.y = ressort(M, '$', 1, Y, frappe ? 30 : 16, 0.7, sd, hi.position.y); hi.position.z = ressort(M, '$', 2, b0[2] + (P.$z || 0) * kj, frappe ? 30 : 16, 0.72, sd, hi.position.z); }
    }
    if (M.rot) hi.rotation.y += M.rot - (M.rotA || 0); M.rotA = M.rot || 0;
    if (!M.boss) return;
    pieds(M, dt, sol, libre, av); mains(M, P, dt, t, act, frappe); etoffes(M, dt, t, av, lat, kind); plumes(M, dt, t, P, kind, humeur);
    if (M.peau && M.peau.mcU) M.peau.mcU.uForce.value += ((0.45 + humeur * 0.75 + (act && act.name === 'windup' ? p * 0.7 : 0) + (act && act.name === 'roar' ? 0.8 : 0)) - M.peau.mcU.uForce.value) * min(1, dt * 5);
    trainee(M, dt, frappe && act.t < act.dur * 0.7 && (style === 'claw' || style === 'punchR' || style === 'punchL' || style === 'tourne' || style === 'throw'));
  }
  var ZERO = [0, 0, 0];

  function geste(M, P, dt, sol, t) {
    var e = M.e, G = M.geste;
    if (!G) {
      if (!REG.GESTES || !sol) return; M.gT -= dt; var b = e.brain; if (M.gT > 0 || !b || !b.engaged || M.vit > 2.5 || b.busy > 0.5 || b.stunT > 0) return;
      var l = PAR_BOSS[e.type], nom = l[Math.floor(Math.random() * l.length)]; G = M.geste = { k: GESTES[nom], t: 0, n: nom, c: 0 }; M.gT = rnd(2.2, 4.5);
      if (G.k.son) game.audio.play('roar', { pitch: { boss: 1.25, fulgor: 0.95, gelidor: 0.55, vortax: 0.7 }[e.type], vol: 0.28 });
    }
    G.t += dt; var p = G.t / G.k.d; if (p >= 1) { M.geste = null; return; }
    if (G.k.choc && G.c < G.k.choc.length && p > G.k.choc[G.c]) { G.c++; game.audio.play('slam', { vol: 0.35, pitch: 0.8 }); os3(M, 'handR', V); game.effects.burst(V.clone(), [0x9fe8ff, 0xffffff, 0x4a657f], 12, 5, 0.5, 0.14); }
    poser(P, G.k.k, p, M.vit > 4 ? 0.35 : 1);
  }
  function os3(M, nom, v) { var b = M.rig.bones[nom]; b.updateWorldMatrix(true, false); return v.setFromMatrixPosition(b.matrixWorld); }

  // ---- de vrais pas : un pied posé ne glisse pas, l'autre avance ----
  function pieds(M, dt, sol, libre, av) {
    var L = M.pieds; if (!L) return; var e = M.e, T = M.T, E = M.ec, c = cos(e.yaw), s = sin(e.yaw), hi = M.rig.bones.hips, b0 = M.rig.base.hips, i, f, g, long = L[0].a + L[0].b;
    M.ik += ((sol && libre !== 2 ? 1 : 0) - M.ik) * (1 - Math.exp(-dt * (sol ? 14 : 20))); if (!sol && M.ik < 0.02) { M.replacer = true; M.bal = 0; M.plafond = 0; return; }
    var v = M.vit, dur = borne(T.dur - v * 0.018, 0.13, T.dur), seuil = (0.16 + min(0.42, v * 0.055)) * long * E * 0.6;
    for (i = 0; i < 2; i++) {
      f = L[i]; var lx = f.hx * T.large * E, lz = 0; if (M.act && M.act.name === 'windup') { lz = (i ? 0.16 : -0.22) * long * E * 0.6; lx *= 1.12; } var ox = c * lx + s * lz, oz = -s * lx + c * lz; f.cx = e.pos.x + ox + M.vx * dur * 0.85; f.cz = e.pos.z + oz + M.vz * dur * 0.85;
      if (M.replacer) { f.x = f.ax = e.pos.x + ox; f.z = f.az = e.pos.z + oz; f.t = 1; }
    }
    M.replacer = false;
    for (i = 0; i < 2; i++) {
      f = L[i]; g = L[1 - i]; if (libre === 1 && f.c === 'R') { f.t = 1; f.x = f.cx; f.z = f.cz; continue; }
      if (f.t < 1) {
        f.t = min(1, f.t + dt / f.dur); var u = f.t * f.t * (3 - 2 * f.t); f.x = f.ax + (f.cx - f.ax) * u; f.z = f.az + (f.cz - f.az) * u; f.y = sin(f.t * PI) * T.haut * long * 0.5 * min(1, 0.45 + v * 0.12);
        if (f.t >= 1) { f.y = 0; pas(M, f); }
      } else {
        var d = Math.hypot(f.cx - f.x, f.cz - f.z), dg = Math.hypot(g.cx - g.x, g.cz - g.z);
        if (d > seuil && (g.t >= 1 ? d >= dg - 0.02 || dg <= seuil : g.t > 0.62 && v > 3)) { f.t = 0; f.dur = dur; f.ax = f.x; f.az = f.z; }
      }
    }
    // la jambe calculée depuis le pied : hanche, genou, cheville
    hi.updateMatrix(); Q.copy(hi.quaternion).invert(); var plafond = 0, W2 = M.ik * M.ik * (3 - 2 * M.ik), rest = 0;
    for (i = 0; i < 2; i++) {
      f = L[i]; if (libre === 1 && f.c === 'R') continue;
      var dx = (f.x - e.pos.x) / E, dz = (f.z - e.pos.z) / E, tx = c * dx - s * dz, tz = s * dx + c * dz, ty = f.sol + f.y / E;
      var horiz = Math.hypot(tx - (hi.position.x + f.hx), tz - hi.position.z), lm = (f.a + f.b) * 0.985, ymax = Math.sqrt(max(0.05, lm * lm - min(horiz, lm * 0.9) * min(horiz, lm * 0.9))) + ty - f.hy; rest = min(rest, ymax - b0[1]);
      V.set(tx, ty, tz).sub(hi.position).applyQuaternion(Q); V.x -= f.hx; V.y -= f.hy; V.z -= f.hz;
      var D = borne(V.length(), abs(f.a - f.b) + 0.05, (f.a + f.b) * 0.995), Kn = PI - Math.acos(borne((f.a * f.a + f.b * f.b - D * D) / (2 * f.a * f.b), -1, 1)), Ax = f.a + f.b * cos(Kn), Bx = f.b * sin(Kn), rz = Math.asin(borne(V.x / Ax, -0.9, 0.9)), Cx = cos(rz) * Ax, th = Math.atan2(-V.z, -V.y) + Math.atan2(Bx, Cx), tang = f.t < 1 ? -0.75 * sin(min(1, f.t * 1.5) * PI) * (1 - f.t) + 0.35 * sin(f.t * PI) * f.t : 0;
      var B = M.rig.bones, a = B['th' + f.c].rotation, k = B['kn' + f.c].rotation, p = B['ft' + f.c].rotation, hr = hi.rotation;
      a.x += (th - a.x) * W2; a.y += (0 - a.y) * W2; a.z += (rz - a.z) * W2; k.x += (-Kn - k.x) * W2; k.y *= 1 - W2; k.z *= 1 - W2; p.x += (-(th - Kn) - hr.x + tang - p.x) * W2; p.y *= 1 - W2; p.z += (-rz - hr.z - p.z) * W2;
    }
    M.plafond = min(0, rest);
    // le balancement des bras et le poids suivent les pieds, pas une horloge
    var fz = function (f) { var dx = f.x - e.pos.x, dz = f.z - e.pos.z; return -(s * dx + c * dz) / (long * E * 0.4); }, bal = borne(fz(L[0]) - fz(L[1]), -1, 1); M.bal += (bal - (M.bal || 0)) * min(1, dt * 14); if (M.bal !== M.bal) M.bal = 0;
    M.poids = (M.poids || 0) + (((L[0].t < 1 ? 0.05 : 0) - (L[1].t < 1 ? 0.05 : 0)) - (M.poids || 0)) * min(1, dt * 9);
  }
  function pas(M, f) {
    var e = M.e, T = M.T, J = game.player; if (!T.lourd || I.world !== e.world) return; var d = Math.hypot(J.pos.x - f.x, J.pos.z - f.z); if (d > 45) return;
    V.set(f.x, e.pos.y + 0.12, f.z); if (!leger || Math.random() < 0.5) game.effects.burst(V.clone(), [0x9a9488, 0xc9c2b4], T.lourd > 0.3 ? 5 : 2, 1.6 + T.lourd * 2, 0.45, 0.12 + T.lourd * 0.1);
    if (T.lourd > 0.15 && d < 22) { game.effects.addShake(T.lourd * 0.16 * (1 - d / 22)); game.audio.play('slam', { vol: T.lourd * 0.22 * (1 - d / 30), pitch: 0.6 + Math.random() * 0.12 }); }
  }

  // ---- les doigts ----
  function mains(M, P, dt, t, act, frappe) {
    var d = P.d || [0.4, 0.3], i, j, H, f, q, w = 1 - Math.exp(-dt * (frappe ? 26 : 12)), lance = M.e.type === 'fulgor';
    for (i = 0; i < M.doigts.length; i++) {
      H = M.doigts[i]; var serre = lance && H.cote === 'R' ? 1 : d[0], ec = lance && H.cote === 'R' ? 0 : d[1]; if (/2$/.test(H.cote) && !act) { serre = 0.45 + 0.35 * sin(t * 1.7 + i); ec = 0.7; }
      H.f += (serre - H.f) * w; H.e += (ec - H.e) * w;
      for (j = 0; j < H.d.length; j++) { f = H.d[j]; q = borne(H.f + (act ? sin(t * 23 + f.ph * 3) * 0.02 : sin(t * 1.5 + f.ph) * 0.14), -0.1, 1.05); var k = M.e.type === 'gelidor' ? 0.85 : 1; if (f.pouce) { f.J[0].rotation.x = -q * 0.5; f.g.rotation.z = f.rz * (1 - q * 0.6); f.J[1].rotation.x = -q * 0.7; f.J[2].rotation.x = -q * 0.5; } else { f.J[0].rotation.x = (0.3 - q * 1.55) * k; f.J[1].rotation.x = (-0.12 - q * 1.35) * k; f.J[2].rotation.x = (-0.12 - q * 0.85) * k; f.g.rotation.z = f.u * H.e * 0.34 * (1 - q * 0.6); } }
    }
  }
  // ---- les capes : le vent, la vitesse et les demi-tours ----
  function etoffes(M, dt, t, av, lat, kind) {
    var i, j, c, g, N = max(1, Math.ceil(dt / 0.016)), sd = dt / N, tr = borne(av * 0.055, -0.1, 0.62), vol = kind === 'leap' || kind === 'fly' ? 0.35 : 0, sp = M.v.spine ? M.v.spine[0] : 0;
    for (i = 0; i < M.etoffes.length; i++) {
      c = M.etoffes[i]; var os = M.rig.bones[c.nom]; os.rotation.x = 0; os.rotation.z = M.rig.rest[c.nom][2];
      for (j = 0; j < c.seg.length; j++) {
        g = c.seg[j]; var ct = c.sens * (0.05 + tr * (j ? 0.55 : 0.9) + vol * (j ? 0.3 : 0.6)) + sin(t * 2.4 - j * 0.9 + c.ph) * 0.05 * (1 + abs(av) * 0.12), cz = borne(-lat * 0.02 * c.sens + M.om * 0.05, -0.2, 0.2) + sin(t * 1.7 - j * 0.8 + c.ph * 2) * 0.035, w = 9 - j * 0.9;
        if (c.sens < 0) ct = min(ct, 0.12); else ct = max(ct, -0.02);
        for (var k = 0; k < N; k++) { g.va += ((ct - g.a) * w * w - g.va * 0.75 * w - c.sens * sp * (j ? 0.6 : 1.6)) * sd; g.a = borne(g.a + g.va * sd, -0.9, 1.1); g.vb += ((cz - g.b) * w * w - g.vb * 0.8 * w) * sd; g.b += g.vb * sd; }
        g.g.rotation.x = g.a; g.g.rotation.z = g.b;
      }
    }
  }
  // ---- les ailes en éventail ----
  function plumes(M, dt, t, P, kind, humeur) {
    var i, p, ouv = kind === 'fly' ? 0.16 * sin(t * 6) : -0.42 + humeur * 0.25 + sin(t * 1.4) * 0.05; if (M.act && (M.act.name === 'roar' || M.act.name === 'windup')) ouv = 0.16; if (kind === 'leap') ouv = 0.05;
    for (i = 0; i < M.plumes.length; i++) { p = M.plumes[i]; var w = 11 - p.k * 4; p.v += ((ouv * (0.35 + p.k) - p.a) * w * w - p.v * 0.9 * w) * min(dt, 0.03); p.a += p.v * min(dt, 0.03); var a = p.s * p.a, c = cos(a), s = sin(a); p.m.position.set(p.x * c - p.y * s, p.x * s + p.y * c, p.z + abs(p.a) * p.k * 0.5); p.m.rotation.z = p.rz + a; }
  }
  // ---- la traînée des coups ----
  var NT = 14;
  function trainee(M, dt, actif) {
    if (!REG.TRAINEES || leger) return; var T = M.trait, i, h, e = M.e;
    if (!T) { if (!actif) return; var g = new K.Geo(), n = NT * 2 * 2, idx = []; g.setAttribute('position', new K.Attr(new Float32Array(n * 3), 3)); g.setAttribute('color', new K.Attr(new Float32Array(n * 3), 3)); for (h = 0; h < 2; h++) for (i = 0; i < NT - 1; i++) { var a = (h * NT + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx); var m = new K.Mesh(g, new K.Basic({ vertexColors: true, transparent: true, depthWrite: false, blending: 2, side: 2 })); m.frustumCulled = false; m.renderOrder = 3; game.scene.add(m); T = M.trait = { m: m, g: g, l: [[], []], v: 0 }; }
    T.v += ((actif ? 1 : 0) - T.v) * min(1, dt * (actif ? 40 : 9)); if (T.v < 0.02) { T.m.visible = false; T.l[0].length = T.l[1].length = 0; return; } T.m.visible = true;
    var pos = T.g.attributes.position, col = T.g.attributes.color, C = M.T.bord, r = (C >> 16) / 255, v = (C >> 8 & 255) / 255, b = (C & 255) / 255, lon = e.type === 'gelidor' ? 1.1 : e.type === 'boss' ? 0.85 : 0.65;
    ['L', 'R'].forEach(function (cote, h) {
      var l = T.l[h], bo = M.rig.bones['hand' + cote]; bo.updateWorldMatrix(true, false); var lance = e.type === 'fulgor' && h === 1; V.set(0, lance ? -0.2 : -0.25, lance ? -1.6 : 0).applyMatrix4(bo.matrixWorld); V2.set(0, lance ? -0.2 : -0.25 - lon, lance ? -3 : 0).applyMatrix4(bo.matrixWorld);
      l.unshift([V.x, V.y, V.z, V2.x, V2.y, V2.z]); if (l.length > NT) l.length = NT;
      for (i = 0; i < NT; i++) { var q = l[min(i, l.length - 1)], a = (h * NT + i) * 2, f = T.v * Math.pow(1 - i / NT, 2) * 0.16; pos.setXYZ(a, q[0], q[1], q[2]); pos.setXYZ(a + 1, q[3], q[4], q[5]); col.setXYZ(a, r * f * 0.1, v * f * 0.1, b * f * 0.1); col.setXYZ(a + 1, r * f, v * f, b * f); }
    }); pos.needsUpdate = col.needsUpdate = true;
  }

  // ================= L'ENCHAÎNEMENT PROPRE À CHAQUE BOSS =================
  // Toujours annoncé par un cercle au sol, toujours évitable.
  function sol(b, x, z) { var n = game.world.topAt(x, z, b.GY + 3, b.GY - 6); return n > -900 ? n + 1 : b.GY; }
  function dedans(b, x, z, m) { var dx = x - b.cx, dz = z - b.cz, d = Math.hypot(dx, dz), r = b.R - m; if (d > r) { x = b.cx + dx / d * r; z = b.cz + dz / d * r; } return new K.V3(x, sol(b, x, z), z); }
  function touche(p, r, h) { var J = game.player; return Math.hypot(J.pos.x - p.x, J.pos.z - p.z) < r && abs(J.pos.y - p.y) < (h || 2.6); }
  function fracas(p, r, cs) { var fx = game.effects, q = p.clone(); fx.ring(q.clone().setY(q.y + 0.3), cs[0], r, 0.4); fx.burst(q.clone().setY(q.y + 0.5), cs, 30, 9, 0.8, 0.22); if (fx.shockwave) fx.shockwave(p, r * 1.2); fx.addShake(0.5); game.audio.play('slam'); }
  function vers(e) { var J = game.player, x = J.pos.x - e.pos.x, z = J.pos.z - e.pos.z, l = Math.hypot(x, z) || 1; return new K.V3(x / l, 0, z / l); }
  function face(e, d) { e.yaw = Math.atan2(-d.x, -d.z); }
  function signature(M, dt, joueur) {
    var e = M.e, b = e.brain; if (!REG.ENCHAINEMENTS || !b || !b.engaged || I.mode !== 'playing' || I.world !== e.world) return; M.sig -= dt;
    if (M.sig > 0 || e.shield > 0 || b.busy > 0 || b.gap > (M.sig < -3 ? 9 : 0.55) || b.plan || b.stunT > 0 || !e.mv || e.mv.kind !== 'ground' || joueur.hp <= 0) return;
    var d = Math.hypot(joueur.pos.x - e.pos.x, joueur.pos.z - e.pos.z); if (d > 15 || abs(joueur.pos.y - b.GY) > 5) { M.sig = 1.5; return; }
    var dur = ({ boss: ballet, fulgor: moulinet, gelidor: pilon, vortax: quatreBras })[e.type](M, e, b); M.sig = rnd(REG.REPOS[0], REG.REPOS[1]) - (e.phase - 1) * 1.5; b.busy = dur; b.root = dur; b.gap = 1.1; M.sigN = (M.sigN || 0) + 1;
  }
  function coup(M, e, b, t, el, style, dir0, dist, r, cs, o) {   // un coup : cercle, élan, fente, frappe
    o = o || {}; var mgr = e.mgr;
    game.later(t, function () {
      if (e.dead) return; var d = dir0 ? dir0() : vers(e), p = dedans(b, e.pos.x + d.x * dist, e.pos.z + d.z * dist, 0.5); face(e, vers(e)); if (o.pas && e.mv.kind === 'ground') e.mv = { kind: 'dash', dir: new K.V3(d.x * 0.7 + d.z * o.pas, 0, d.z * 0.7 - d.x * o.pas).normalize(), speed: 7, left: 1.6, hit: true };
      var w = mgr.warnRing(p, r, cs[0], el); if (e.anim) e.anim.play('windup', el, { style: style }); if (o.cri) game.audio.play('roar', { pitch: o.cri, vol: 0.5 });
      game.later(el, function () {
        mgr.dropRing(w); if (e.dead) return; if (e.anim) e.anim.play('strike', 0.42, { style: style }); if (e.mv.kind === 'ground' && o.fente) e.mv = { kind: 'dash', dir: d, speed: 10, left: o.fente, hit: true };
        game.audio.play('swing', { pitch: 0.55 }); fracas(p, r * 0.85, cs); if (touche(p, r)) { game.player.hurt(o.deg || REG.DEGATS, e.pos); if (!game.player.vehicle) game.player.vel.y = max(game.player.vel.y, 6); }
      });
    });
  }
  // Obscurion : trois griffures en zigzag, la dernière à deux mains
  function ballet(M, e, b) { var c = [0xff3df0, 0x5ff0ff, 0xffffff], el = 0.62 - e.phase * 0.04; dire('Obscurion danse avec ses griffes : recule !', c[0]); coup(M, e, b, 0, el + 0.1, 'claw', null, 3, 2.5, c, { pas: 0.9, fente: 1.4, cri: 1.3 }); coup(M, e, b, el + 0.45, el, 'claw', null, 3, 2.5, c, { pas: -0.9, fente: 1.6 }); coup(M, e, b, el * 2 + 0.85, el + 0.15, 'overhead', null, 3.2, 3, c, { fente: 2, deg: 24 }); return el * 3 + 1.6; }
  // Fulgor : il tournoie avec sa lance et avance vers toi, puis perce
  function moulinet(M, e, b) {
    var c = [0xffe94a, 0xffffff, 0x9fd8ff], p = new K.V3(e.pos.x, b.GY, e.pos.z), w = e.mgr.warnRing(p, 4.6, c[0], 0.85); dire('Fulgor fait tournoyer sa lance : éloigne-toi !', c[0]); e.anim.play('windup', 0.85, { style: 'tourne' }); game.audio.play('zoom', { pitch: 0.8 });
    game.later(0.85, function () {
      e.mgr.dropRing(w); if (e.dead) return; e.anim.play('strike', 1.25, { style: 'tourne' }); var n = 0, tapes = false, tic = function () {
        if (e.dead || n > 12) return; n++; var d = vers(e); if (e.mv.kind === 'ground' || e.mv.kind === 'dash') e.mv = { kind: 'dash', dir: d, speed: 3.6, left: 0.4, hit: true }; if (n % 3 === 1) game.audio.play('swing', { pitch: 0.7 + n * 0.02 }); V.set(e.pos.x + rnd(-3, 3), b.GY + rnd(0.6, 3), e.pos.z + rnd(-3, 3)); game.effects.burst(V.clone(), c, 4, 6, 0.3, 0.13);
        if (!tapes && touche(e.pos, 4, 3)) { tapes = true; game.player.hurt(REG.DEGATS, e.pos); if (!game.player.vehicle) { game.player.vel.x += d.x * 11; game.player.vel.z += d.z * 11; game.player.vel.y = 6; } } game.later(0.1, tic);
      }; tic();
    });
    coup(M, e, b, 2.35, 0.65, 'throw', null, 3.6, 2.4, c, { fente: 2.4 }); return 3.7;
  }
  // Gélidor : trois coups de poing qui font courir une fissure de glace vers toi
  function pilon(M, e, b) {
    var c = [0x9fe8ff, 0xffffff, 0x4a657f], D = vers(e); dire('Gélidor martèle le sol : sors de la ligne !', c[0]);
    [0, 1, 2].forEach(function (i) { coup(M, e, b, i * 0.95, i ? 0.55 : 0.75, i === 2 ? 'overhead' : i ? 'punchL' : 'punchR', i ? null : function () { return D; }, 3.4, 2.6, c, { fente: 0.8, deg: 24, cri: i ? 0 : 0.6 });
      if (e.phase > 1) game.later(i * 0.95 + 0.55, function () { if (e.dead) return; var d = vers(e); [6.4, 9.2].forEach(function (l, j) { var p = dedans(b, e.pos.x + d.x * l, e.pos.z + d.z * l, 1), w = e.mgr.warnRing(p, 1.7, c[0], 0.6 + j * 0.15); game.later(0.6 + j * 0.15, function () { e.mgr.dropRing(w); if (e.dead) return; game.effects.burst(p.clone().setY(p.y + 1), c, 18, 8, 0.6, 0.24); game.audio.play('ice', { vol: 0.6 }); if (touche(p, 1.7)) game.player.hurt(16, p); }); }); }); });
    return 3.6;
  }
  // Vortax : ses quatre bras frappent l'un après l'autre tout autour de lui, puis tous ensemble
  function quatreBras(M, e, b) {
    var c = [0xff6a2a, 0xffc27a, 0xc34dff], i; dire('Vortax frappe avec ses quatre bras : passe derrière lui !', c[0]); function cote(a) { return function () { var d = vers(e), k = cos(a), s = sin(a); return new K.V3(d.x * k - d.z * s, 0, d.x * s + d.z * k); }; }
    coup(M, e, b, 0, 0.7, 'punchR', cote(0.45), 4, 2.6, c, { cri: 0.75 }); coup(M, e, b, 0.62, 0.55, 'punchL', cote(-0.45), 4, 2.6, c); coup(M, e, b, 1.25, 0.5, 'claw', null, 4, 2.8, c, { fente: 1.5 }); coup(M, e, b, 2.1, 0.85, 'overhead', null, 3.6, 3.6, c, { fente: 1.4, deg: 26 }); return 3.8;
  }
  var ditT = {}; function dire(t, c) { if (I.time - (ditT[t] == null ? -99 : ditT[t]) < 25) return; ditT[t] = I.time; K.emit('hud:toast', { text: t, color: '#' + ('000000' + c.toString(16)).slice(-6) }); }

  // ================= LA CHUTE =================
  var chutes = [];
  function agoniser(M, d0) { var e = M.e; M.agonie = 1; e.mv = { kind: 'chute' }; if (e.brain) e.brain.stunT = 0; e.shield = 0; if (e.model.userData.parts.bubble) e.model.userData.parts.bubble.visible = false; if (e.model.userData.parts.orbit) e.model.userData.parts.orbit.visible = false; if (e.anim) { e.anim.hitT = 0; e.anim.play('collapse', 1.9, { keep: true }); } chutes.push({ M: M, d0: d0, t: 0, y0: e.pos.y, sol: e.brain ? sol(e.brain, e.pos.x, e.pos.z) : e.pos.y, vy: 0, n: 0 }); game.audio.play('roar', { pitch: 0.7, vol: 0.8 }); }
  function chutesImage(dt) {
    for (var i = chutes.length - 1; i >= 0; i--) {
      var c = chutes[i], e = c.M.e; c.t += dt; if (e.pos.y > c.sol) { c.vy -= 26 * dt; e.pos.y = max(c.sol, e.pos.y + c.vy * dt); }
      if (e.anim) e.anim.update(dt, { speed: 0, grounded: true, mode: 'ground' }); e.model.position.copy(e.pos); if (c.t > 2.1) e.model.position.y -= (c.t - 2.1) * 1.9; e.model.rotation.y = e.yaw;
      if (c.n < 1 && c.t > 0.8) { c.n = 1; choc(e, 0.35); } if (c.n < 2 && c.t > 1.75) { c.n = 2; choc(e, 0.8); }
      if (Math.random() < dt * 22) { V.set(e.pos.x + rnd(-1.6, 1.6), e.pos.y + rnd(0.3, 3), e.pos.z + rnd(-1.6, 1.6)); game.effects.burst(V.clone(), [c.M.T.bord, 0xffffff], 3, 3, 0.7, 0.16, -3); }
      if (c.t > 3.6 || I.world !== e.world) { chutes.splice(i, 1); nettoyer(c.M); c.d0.call(e); }
    }
  }
  function choc(e, f) { game.effects.addShake(f); game.audio.play('slam', { vol: f, pitch: 0.7 }); V.set(e.pos.x, e.pos.y + 0.3, e.pos.z); game.effects.burst(V.clone(), [0x9a9488, 0xc9c2b4, 0xffffff], 26, 6, 0.8, 0.24); }

  function jeu(g) {
    if (game) return; F = window.MCForge; K = F && F.kit(); if (!K || !REG.ACTIF) return; game = g; I = K.I; V = new K.V3(); V2 = new K.V3(); V3 = new K.V3(); Q = g.camera.quaternion.clone();
    leger = !!(g.touch || g.low); var E = g.enemies, u0 = E.update;
    E.update = function (dt) {
      try { for (var i = 0; i < this.list.length; i++) { var e = this.list[i]; if (!e.mcM && !e.mcVu) { e.mcVu = 1; var r = e.model && e.model.userData.rig; if (r && r.bones && r.bones.hips && e.anim && (STYLES[e.type] || (REG.PETITS && e.def.miniboss && r.bones.shL && r.bones.thL && e.anim.c && e.anim.c.gait === 'biped'))) habiller(e); } } if (chutes.length) chutesImage(dt || 0.016); } catch (er) { erreur(er); }
      return u0.apply(this, arguments);
    };
  }
  window.MCBoss = { REG: REG, jeu: jeu, signature: signature, STYLES: STYLES, W: W, S: S, A: A, GESTES: GESTES, chutes: chutes, etat: function () { return { erreurs: erreurs, leger: leger, chutes: chutes.length }; } };
})();
