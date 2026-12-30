// ============================================================
// SONS : tous fabriqués ici par calcul, aucun fichier audio ni enregistrement.
// Une recette par son (RECETTES) ; le son est calculé à sa première écoute, mis à son niveau, puis gardé.
// interface.js dit quand jouer ; outils/ecouter_sons.js écrit les sons en WAV et mesure leur niveau.
// ============================================================
const Sons = (() => {
  const SR = 32000, PI2 = Math.PI * 2;
  let graine = 1; const alea = () => { graine = (graine * 1664525 + 1013904223) >>> 0; return graine / 4294967296; }, bruit = () => alea() * 2 - 1;

  // ---------- Matières ----------
  const pour = (o, t, d, f) => { const a = Math.max(0, Math.round(t * SR)), n = Math.min(o.length - a, Math.round(d * SR)); for (let i = 0; i < n; i++) o[a + i] += f(i / SR, i); };
  // Corps frappé : une liste de résonances [fréquence, force, durée]
  const frappe = (o, t, L, g = 1, att = .0008) => { for (const [f, a, d] of L) { const w = PI2 * f; pour(o, t, d * 5, s => g * a * Math.min(1, s / att) * Math.exp(-s / d) * Math.sin(w * s)); } };
  // Souffle : bruit filtré dont la hauteur glisse de f0 à f1 ; q étroit = sifflement, large = froissement
  const souffle = (o, t, d, f0, f1, q, g = 1, att = .3, sorte = "b") => {
    let bas = 0, bande = 0;
    pour(o, t, d, s => { const p = s / d, f = f0 * (f1 / f0) ** p, k = 2 * Math.sin(Math.PI * Math.min(f, SR / 6.5) / SR); let haut = 0;
      for (let i = 0; i < 2; i++) { haut = bruit() - bas - bande / q; bande += k * haut * .5; bas += k * bande * .5; }
      const e = p < att ? p / att : (1 - (p - att) / (1 - att)) ** 2; return g * e * (sorte === "b" ? bande / Math.sqrt(q) : sorte === "g" ? bas : haut); });
  };
  // Corde pincée de lyre (Karplus-Strong)
  const corde = (o, t, f, g = 1, d = 1.4, douceur = .5) => {
    const L = SR / f - .5, n = Math.floor(L), fr = L - n, b = new Float32Array(n + 1); let y = 0; for (let i = 0; i <= n; i++) { y += (bruit() - y) * (1 - douceur * .8); b[i] = y; }
    const perte = .001 ** (1 / (f * d)); let i0 = 0, av = 0;
    pour(o, t, d, s => { const i1 = (i0 + 1) % (n + 1), x = b[i0] * fr + b[i1] * (1 - fr), v = (x + av) * .5 * perte; av = x; b[i0] = v; i0 = i1; return g * x * Math.min(1, (d - s) / .08); });
    frappe(o, t, [[f, .22, d * .22], [f * 2, .06, d * .12]], g, .003); // rondeur
  };
  const tambour = (o, t, f, g = 1, d = .16) => { let ph = 0; pour(o, t, d * 5, s => { ph += PI2 * f * (1 + 1.3 * Math.exp(-s / .018)) / SR; return g * Math.min(1, s / .001) * Math.exp(-s / d) * (Math.sin(ph) + .35 * Math.sin(ph * 2.1) * Math.exp(-s / .05)); }); souffle(o, t, .035, 1800, 700, 1, g * .5, .05); };
  // Cor ou trompe : harmoniques qui s'ouvrent avec le souffle
  const cor = (o, t, f, d, g = 1, eclat = 1) => { let ph = 0; pour(o, t, d, s => { const e = Math.min(1, s / .07) * Math.min(1, (d - s) / .16), v = f * (1 - .05 * Math.exp(-s / .035)) * (1 + .004 * Math.sin(PI2 * 5.2 * s) * Math.min(1, s / .4)); ph += PI2 * v / SR; let x = 0; for (let k = 1; k <= 9; k++) x += Math.sin(ph * k) * Math.exp(-(k - 1) * (.95 - .5 * e * eclat)) * (k === 1 ? .8 : 1); return g * e * x * .5; }); };
  const cloche = (o, t, f, g = 1, d = .9) => frappe(o, t, [[f, 1, d], [f * 2.005, .5, d * .6], [f * 2.76, .28, d * .35], [f * 5.4, .12, d * .14]], g, .002);
  const bois = (o, t, f, g = 1) => { frappe(o, t, [[f, 1, .028], [f * 2.42, .5, .016], [f * 4.1, .22, .008]], g); souffle(o, t, .012, 3200, 1600, 1, g * .5, .05); };
  const pierre = (o, t, f, g = 1) => { frappe(o, t, [[f, .7, .02], [f * 1.83, .6, .014], [f * 3.37, .5, .01], [f * 5.2, .3, .006]], g); souffle(o, t, .06, 2600, 900, .8, g * .6, .03); };
  const fer = (o, t, f, g = 1, d = .22) => frappe(o, t, [[f, .7, d], [f * 1.51, .6, d * .8], [f * 2.33, .5, d * .6], [f * 3.18, .35, d * .4], [f * 4.36, .2, d * .22]], g, .0005);
  const piece = (o, t, g = 1) => { const f = 2500 + alea() * 1300; fer(o, t, f, g, .05 + alea() * .05); };
  const papier = (o, t, d, g = 1) => { souffle(o, t, d, 1500, 3600, .7, g * .6, .35); for (let i = 0; i < d * 55; i++) souffle(o, t + alea() * d * .85, .008 + alea() * .012, 2600 + alea() * 2500, 2200, 1.2, g * (.2 + alea() * .5), .1); };
  const vague = (o, t, d, g = 1) => { souffle(o, t, d, 450, 1500, .5, g, .4); souffle(o, t + d * .3, d * .7, 2600, 1100, .5, g * .35, .25); };
  const lame = (o, t, g = 1) => { souffle(o, t, .16, 2600, 6200, 3, g * .8, .7); fer(o, t + .1, 2100, g * .3, .18); };
  const choc = (o, t, g = 1) => { fer(o, t, 1150 + alea() * 500, g * .6, .1); souffle(o, t, .05, 4200, 1800, 1, g * .5, .03); };
  const pas = (o, t, g = 1) => { tambour(o, t, 105, g, .045); souffle(o, t, .07, 1300, 500, .8, g * .6, .08); };
  const eclat = (o, t, f, g = 1) => frappe(o, t, [[f, 1, .22], [f * 2, .3, .12], [f * 3.01, .12, .06]], g, .004);

  // Gamme commune, pour que deux sons proches s'accordent toujours : pentatonique de ré
  const N = { la2: 220, do3: 261.6, re3: 293.7, fa3: 349.2, sol3: 392, la3: 440, do4: 523.3, re4: 587.3, fa4: 698.5, sol4: 784, la4: 880, do5: 1046.5, re5: 1174.7, fa5: 1396.9, la5: 1760, re6: 2349.3 };
  const suite = (o, L, pasT, g = 1, d = 1.2) => L.forEach((n, i) => corde(o, i * pasT, N[n], g * (i === L.length - 1 ? 1.1 : .85), i === L.length - 1 ? d * 1.3 : d));

  // ---------- Recettes : [durée, niveau, écho, dessin, nom affiché] ----------
  // Niveaux : 1 toucher, 2 action, 3 événement, 4 alerte. Écho de 0 à 1.
  const RECETTES = {
    clic: [.12, 1, .05, o => bois(o, 0, 640), "Bouton"], onglet: [.12, 1, .05, o => { bois(o, 0, 880, .8); souffle(o, 0, .05, 2400, 3600, .8, .25); }, "Onglet"],
    coche: [.16, 1, .05, o => { bois(o, 0, 700, .7); bois(o, .05, 1050); }, "Case cochée"], cran: [.05, 0, 0, o => bois(o, 0, 1250), "Curseur"],
    ouvrir: [.3, 1, .08, o => { papier(o, 0, .2); bois(o, .015, 420, .8); }, "Ouvrir une fenêtre"], fermer: [.22, 1, .05, o => { papier(o, 0, .1, .6); bois(o, .07, 330); }, "Fermer une fenêtre"],
    refus: [.3, 1.5, .05, o => { for (const [t, f] of [[0, 215], [.1, 180]]) { frappe(o, t, [[f, 1, .045], [f * 2.1, .6, .03], [f * 3.3, .3, .015]]); souffle(o, t, .03, 900, 500, 1, .5, .05); } }, "Action impossible"],
    voyage: [.6, 1, .15, o => souffle(o, 0, .5, 380, 1500, .9, 1, .45), "Changer de vue"],

    construire: [.8, 2, .12, o => { for (const [t, g] of [[0, .8], [.17, .9], [.34, 1.1]]) { bois(o, t, 380, g); pierre(o, t, 820, g * .45); tambour(o, t, 130, g * .4, .04); } bois(o, .5, 300, .5); }, "Lancer un chantier"],
    annuler: [.45, 2, .08, o => { bois(o, 0, 480, .9); bois(o, .1, 360, .9); bois(o, .21, 270, 1); }, "Annuler"],
    recruter: [.7, 2, .15, o => { lame(o, 0, .9); tambour(o, .27, 150, .8, .07); choc(o, .27, .5); }, "Former des troupes"],
    navire: [1, 2, .15, o => { bois(o, 0, 300, .9); bois(o, .14, 260, 1); vague(o, .16, .8, .8); }, "Construire un navire"],
    etudier: [1.3, 2, .2, o => { for (let i = 0; i < 4; i++) souffle(o, i * .075, .06, 3000 + i % 2 * 900, 4200, 1.6, .5, .4); corde(o, .3, N.re4, .5); corde(o, .42, N.la4, .55); }, "Lancer une recherche"],
    pieces: [.6, 2, .1, o => { for (let i = 0; i < 7; i++) piece(o, i * .045 + alea() * .02, .9 - i * .08); }, "Or et échanges"],
    recolte: [.7, 2, .1, o => { souffle(o, 0, .13, 700, 380, .8, .9, .1); bois(o, .02, 360, .8); pierre(o, .11, 640, .5); for (let i = 0; i < 4; i++) piece(o, .2 + i * .05, .35); }, "Recevoir des ressources"],
    pillage: [.9, 2, .15, o => { tambour(o, 0, 120, 1, .1); choc(o, .13, .7); tambour(o, .25, 105, 1, .12); choc(o, .33, .5); for (let i = 0; i < 4; i++) piece(o, .42 + i * .05, .25); }, "Piller"],
    convoi: [.95, 2, .1, o => { for (let i = 0; i < 6; i++) { bois(o, i * .125 + (i % 2) * .03, i % 2 ? 330 : 410, .8 - i * .07); } souffle(o, 0, .8, 500, 380, .7, .28, .3); }, "Envoyer un convoi"],
    marche: [1.3, 2, .2, o => { cor(o, 0, N.re3 / 2 * 1.5, .5, .4); for (let i = 0; i < 5; i++) pas(o, .3 + i * .17, .9 - i * .09); }, "Départ des troupes"],
    voile: [1.4, 2, .2, o => { souffle(o, 0, .22, 600, 1700, .7, 1, .6); souffle(o, .2, .12, 1500, 500, .7, 1, .1); vague(o, .3, 1, .8); }, "Départ des colons"],
    espion: [.7, 2, .2, o => { souffle(o, 0, .4, 700, 2400, 1.4, .8, .6); corde(o, .3, N.la2, .5, .5, .8); corde(o, .4, N.do3, .45, .5, .8); }, "Envoyer un espion"],
    milice: [1.2, 2, .2, o => { for (let i = 0; i < 4; i++) cloche(o, i * .17, 620, .8, .3); }, "Appeler la milice"],
    bataille: [.9, 2, .15, o => { for (const [t, g] of [[0, 1], [.12, .6], [.21, .8], [.38, 1], [.5, .55]]) choc(o, t, g); tambour(o, 0, 110, .8, .09); tambour(o, .38, 100, .9, .12); }, "Simuler un combat"],
    priere: [2.2, 2, .4, o => { for (const [i, n] of ["re3", "la3", "re4", "fa4"].entries()) corde(o, i * .07, N[n], .6, 1.8); cloche(o, .28, N.la4, .25, .8); }, "Vénérer, offrir"],
    renfort: [.7, 2, .15, o => { for (let i = 0; i < 3; i++) pas(o, i * .14, .8); corde(o, .32, N.sol3, .5, .6); }, "Recevoir des unités"],

    sort: [1.8, 2, .4, o => { souffle(o, 0, .7, 700, 5000, 2, .35, .7); ["re4", "fa4", "la4", "re5", "fa5", "la5"].forEach((n, i) => eclat(o, .08 + i * .065, N[n], .4)); }, "Sort"],
    sort_zeus: [2, 2.5, .35, o => { for (let i = 0; i < 5; i++) souffle(o, i * .022 + alea() * .01, .05, 5200, 1500, .8, 1, .02); let b = 0; pour(o, .1, 1.7, s => { b += (bruit() - b) * .075; return b * 3.4 * Math.exp(-s / .5) * (.65 + .35 * Math.sin(PI2 * (4.2 * s + 1.2 * Math.sin(7 * s)))); }); }, "Sort de Zeus"],
    sort_poseidon: [2, 2.5, .3, o => { vague(o, 0, 1.7, 1.1); souffle(o, .1, .9, 260, 130, 1.4, .9, .3); eclat(o, .3, N.re4, .18); eclat(o, .42, N.la4, .18); }, "Sort de Poséidon"],
    sort_hades: [2, 2.5, .5, o => { cloche(o, 0, 147, .8, 1); cloche(o, .02, 174.6, .5, .8); souffle(o, 0, 1.4, 900, 260, 3, .5, .4); }, "Sort d'Hadès"],
    sort_ares: [1.5, 2.5, .25, o => { tambour(o, 0, 120, 1, .14); tambour(o, .2, 120, .8, .1); tambour(o, .34, 105, 1.2, .2); cor(o, .3, 147, .8, .5, 1.5); choc(o, .34, .5); }, "Sort d'Arès"],

    chantier: [1.7, 3, .25, o => { bois(o, 0, 380, .5); pierre(o, 0, 820, .3); bois(o, .13, 420, .6); suite2(o, .26, ["re4", "la4"], .12); }, "Bâtiment terminé"],
    troupes: [1.4, 3, .25, o => { cor(o, 0, N.re3, .2, .5); cor(o, .2, N.la3, .55, .55); tambour(o, 0, 130, .5, .08); tambour(o, .2, 130, .6, .12); }, "Troupes prêtes, de retour"],
    etude: [2, 3, .35, o => { suite(o, ["re4", "fa4", "la4", "do5"], .1, .7); cloche(o, .32, N.re5, .16, .6); }, "Recherche terminée"],
    arrivee: [1.2, 3, .15, o => { bois(o, 0, 340, .8); bois(o, .09, 300, .7); for (let i = 0; i < 4; i++) piece(o, .18 + i * .05, .35); corde(o, .2, N.sol4, .5, .8); }, "Convoi arrivé"],
    quete: [2.4, 3, .35, o => { suite(o, ["re4", "fa4", "sol4", "la4", "re5"], .095, .75, 1.4); for (const n of ["re4", "la4"]) corde(o, .38, N[n], .5, 1.6); cloche(o, .38, N.re5, .2, .9); }, "Quête accomplie"],
    niveau: [1.8, 3, .3, o => { suite(o, ["sol3", "re4", "sol4"], .11, .8); cloche(o, .22, N.sol4, .18, .7); }, "Village amélioré"],
    recit: [1.9, 3, .35, o => { papier(o, 0, .22, .35); corde(o, .16, N.la3, .7, 1.5); corde(o, .34, N.do4, .7, 1.5); corde(o, .52, N.sol3, .8, 1.6); }, "Suite du récit"],
    message: [1.2, 3, .2, o => { papier(o, 0, .15, .35); corde(o, .1, N.la4, .7, .9); }, "Message, rapport"],
    victoire: [2.4, 3.5, .35, o => { cor(o, 0, N.re3, .16, .6); cor(o, .17, N.re3, .14, .5); cor(o, .32, N.sol3, .2, .6); cor(o, .52, N.la3, 1, .7); cor(o, .52, N.re3, 1, .4); tambour(o, 0, 130, .7, .1); tambour(o, .32, 130, .6, .1); tambour(o, .52, 115, 1, .22); }, "Victoire"],
    defaite: [2.4, 3.5, .4, o => { cor(o, 0, N.fa3 / 2 * 1.5, .4, .5, .6); cor(o, .42, 220, .45, .5, .5); cor(o, .88, 174.6, 1, .6, .4); tambour(o, 0, 95, .8, .2); tambour(o, .88, 80, 1, .3); }, "Défaite"],
    alerte: [2, 4, .35, o => { cor(o, 0, 220, .55, .8, 1.5); cor(o, .62, 220, .18, .7, 1.5); cor(o, .82, 293.7, .85, .85, 1.6); for (const t of [0, .62, .82]) tambour(o, t, 115, .7, .14); }, "Attaque ennemie"],
    pirates: [1.9, 3.5, .35, o => { cor(o, 0, 147, .9, .7, 1.1); cor(o, .04, 220, .85, .35, 1); for (const t of [0, .3, .45, .75]) tambour(o, t, 100, .9, .14); vague(o, .5, 1.2, .35); }, "Pirates"],

    b_conseil: [.9, 1.5, .25, o => { bois(o, 0, 300, 1); bois(o, .16, 300, 1); corde(o, .2, N.re3, .4, .6); }, "Sénat"],
    b_scierie: [.6, 1.5, .1, o => { souffle(o, 0, .17, 1300, 2300, 2.2, .9, .5); souffle(o, .2, .2, 2200, 1200, 2.2, .9, .4); bois(o, .42, 340, .5); }, "Scierie"],
    b_carriere: [.5, 1.5, .15, o => { pierre(o, 0, 1250, .9); fer(o, 0, 2700, .12, .05); pierre(o, .15, 1150, 1); fer(o, .15, 2600, .12, .05); for (let i = 0; i < 4; i++) pierre(o, .25 + i * .04, 1500 + alea() * 900, .18); }, "Carrière"],
    b_mine: [.7, 1.5, .35, o => { fer(o, 0, 1650, .7, .12); pierre(o, 0, 900, .5); fer(o, .24, 1560, .5, .12); }, "Mine d'argent"],
    b_ferme: [.7, 1.5, .1, o => { for (let i = 0; i < 3; i++) souffle(o, i * .12, .15, 2400, 4200, .7, .7, .4); cloche(o, .12, 930, .3, .1); cloche(o, .3, 870, .25, .12); }, "Ferme"],
    b_entrepot: [.5, 1.5, .12, o => { tambour(o, 0, 160, .6, .05); bois(o, 0, 260, 1); bois(o, .13, 310, .7); }, "Entrepôt"],
    b_caserne: [.6, 1.5, .15, o => { lame(o, 0, .8); choc(o, .2, .6); }, "Caserne"],
    b_muraille: [.7, 1.5, .25, o => { tambour(o, 0, 120, .8, .08); pierre(o, 0, 420, 1); souffle(o, .03, .35, 520, 330, 1, .6, .2); pierre(o, .3, 480, .6); }, "Remparts"],
    b_academie: [1.1, 1.5, .25, o => { papier(o, 0, .2, .6); corde(o, .1, N.la3, .5, .8); corde(o, .2, N.re4, .5, .8); }, "Académie"],
    b_marche: [.5, 1.5, .1, o => { for (let i = 0; i < 4; i++) piece(o, i * .06, .8 - i * .12); }, "Marché"],
    b_cachette: [.7, 1.5, .45, o => { souffle(o, 0, .45, 420, 240, 1.6, .9, .4); eclat(o, .3, 1350, .3); }, "Grotte"],
    b_port: [1, 1.5, .15, o => { vague(o, 0, .85, .9); bois(o, .1, 240, .6); cloche(o, .22, 740, .22, .25); }, "Port"],
    b_temple: [1.5, 1.5, .45, o => { cloche(o, 0, N.re4, .5, .7); corde(o, .08, N.la3, .4, 1); corde(o, .16, N.fa4, .4, 1); }, "Temple"],
    b_agora: [.5, 1.5, .15, o => { choc(o, 0, .8); choc(o, .13, .6); tambour(o, 0, 130, .5, .06); }, "Agora"],
    b_ile: [1.7, 1.5, .5, o => { ["re3", "la3", "do4", "re4"].forEach((n, i) => corde(o, i * .09, N[n], .55, 1.2)); souffle(o, 0, .9, 600, 1500, 1, .2, .5); }, "Îles des divinités"],
    village: [.6, 1.5, .1, o => { cloche(o, 0, 860, .5, .11); cloche(o, .13, 800, .4, .12); bois(o, .02, 420, .4); }, "Village"],
  };
  function suite2(o, t, L, p) { L.forEach((n, i) => corde(o, t + i * p, N[n], .75, 1.1)); cloche(o, t + p * (L.length - 1), N[L[L.length - 1]], .15, .5); }
  const NIVEAUX = { 0: .022, 1: .045, 1.5: .055, 2: .075, 2.5: .085, 3: .085, 3.5: .1, 4: .12 }; // force entendue visée

  // Force entendue : la fenêtre de 60 ms la plus forte, graves atténués comme par l'oreille et les petits haut-parleurs
  function force(o) { const n = Math.round(.06 * SR), a = Math.exp(-PI2 * 260 / SR); let x0 = 0, y = 0, s = 0, m = 0; const q = new Float32Array(o.length); for (let i = 0; i < o.length; i++) { y = a * (y + o[i] - x0); x0 = o[i]; q[i] = y * y; s += q[i]; if (i >= n) s -= q[i - n]; if (s > m) m = s; } return Math.sqrt(m / n); }
  function fabriquer(nom) {
    const [d, niv, , dessin] = RECETTES[nom], o = new Float32Array(Math.round(d * SR)); graine = [...nom].reduce((s, c) => s * 31 + c.charCodeAt(0) >>> 0, 7); dessin(o);
    let crete = 0; const f = force(o), fin = Math.round(.02 * SR); for (const v of o) crete = Math.max(crete, Math.abs(v));
    const k = Math.min(NIVEAUX[niv] / f, .9 / crete); for (let i = 0; i < o.length; i++) o[i] *= k * Math.min(1, (o.length - i) / fin); return o;
  }

  // ---------- Décor sonore : mer en boucle, puis petits bruits de temps en temps ----------
  function mer() { // 16 s qui se referment sur elles-mêmes, à gauche et à droite
    const T = 16, n = T * SR, raccord = SR; graine = 42;
    return [0, 1].map(c => { const x = new Float32Array(n + raccord); let b = 0, m = 0;
      for (let i = 0; i < x.length; i++) { const w = bruit(), t = i / SR; b += (w - b) * .035; m += (w - m) * .16; const h1 = (.5 + .5 * Math.sin(PI2 * (2 * t / T + c * .12))) ** 2, h2 = (.5 + .5 * Math.sin(PI2 * (3 * t / T + .4 + c * .2))) ** 3; x[i] = b * (.28 + .5 * h1) + (m - b) * (.05 + .22 * h1 + .2 * h2); }
      for (let i = 0; i < raccord; i++) { const p = i / raccord; x[i] = x[i] * Math.sqrt(p) + x[n + i] * Math.sqrt(1 - p); } return x.slice(0, n); });
  }
  const PETITS = {
    grillon: [1.1, o => { for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) pour(o, k * .34 + i * .032, .024, s => Math.sin(Math.PI * s / .024) ** 2 * Math.sin(PI2 * 4350 * s) * .5); }],
    oiseau: [.9, o => { let t = 0; for (let k = 0; k < 3 + alea() * 3; k++) { const f = 2500 + alea() * 1100, d = .06 + alea() * .06, m = (alea() - .4) * 1300; let ph = 0; pour(o, t, d, s => { ph += PI2 * (f + m * s / d) / SR; return Math.sin(Math.PI * s / d) ** 2 * Math.sin(ph) * .5; }); t += d + .03 + alea() * .08; } }],
    marteau: [.8, o => { for (let i = 0; i < 3; i++) { bois(o, i * .21, 520, .6); pierre(o, i * .21, 900, .25); } }],
  };

  // ---------- Lecture ----------
  let ctx = null, sortie, effets, ambiance, echo, merSrc = null, minuteur = 0, reglage = { actif: true, effets: .7, ambiance: .4 }, scene = {}, joues = 0, prep = 0;
  const cache = {}, dernier = {}, courbe = v => v * v * 1.6;
  const tampon = L => { const b = ctx.createBuffer(L.length, L[0].length, SR); L.forEach((x, i) => b.copyToChannel(x, i)); return b; };
  const son = nom => cache[nom] ||= tampon([fabriquer(nom)]);
  function monterChaine() {
    ctx = new (self.AudioContext || self.webkitAudioContext)({ latencyHint: "interactive" }); try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch {} // iPhone : laisse la musique du joueur continuer
    sortie = ctx.createDynamicsCompressor(); sortie.threshold.value = -10; sortie.ratio.value = 8; sortie.attack.value = .003; sortie.release.value = .15; sortie.connect(ctx.destination);
    effets = ctx.createGain(); ambiance = ctx.createGain(); effets.connect(sortie); ambiance.connect(sortie);
    echo = ctx.createConvolver(); const n = Math.round(1.3 * SR); graine = 99; echo.buffer = tampon([0, 1].map(() => { let y = 0; return Float32Array.from({ length: n }, (_, i) => { y += (bruit() - y) * (.6 * Math.exp(-i / SR * 1.6) + .08); return y * Math.exp(-i / SR * 5); }); })); echo.connect(effets);
    appliquer();
  }
  function appliquer() {
    if (!ctx) return; const t = ctx.currentTime, on = reglage.actif ? 1 : 0; effets.gain.setTargetAtTime(on * courbe(reglage.effets), t, .03); ambiance.gain.setTargetAtTime(on * courbe(reglage.ambiance), t, .3);
    const veut = on && reglage.ambiance > 0 && ctx.state === "running";
    if (veut && !merSrc) { merSrc = ctx.createBufferSource(); merSrc.buffer = cache[" mer"] ||= tampon(mer()); merSrc.loop = true; const v = ctx.createGain(); merSrc.niveau = v; v.gain.value = 0; merSrc.connect(v).connect(ambiance); merSrc.start(); planter(); }
    if (!veut && merSrc) { const m = merSrc; merSrc = null; m.stop(t + 1.5); clearTimeout(minuteur); }
    if (merSrc) merSrc.niveau.gain.setTargetAtTime(scene.carte ? .55 : .3, t, .8);
  }
  function planter() { clearTimeout(minuteur); minuteur = setTimeout(() => {
    if (!merSrc) return; const L = scene.carte ? [] : [scene.nuit ? "grillon" : "oiseau", ...(scene.chantier ? ["marteau"] : [])];
    if (L.length && !document.hidden) { const q = L[Math.floor(Math.random() * L.length)], [d, dessin] = PETITS[q], o = new Float32Array(Math.round(d * SR)); graine = Math.random() * 4e9 >>> 0; dessin(o); lancer(tampon([o]), { v: q === "marteau" ? .05 : .035, pan: Math.random() * 1.4 - .7, vers: ambiance }); }
    planter(); }, (scene.nuit ? 2500 : 5000) + Math.random() * 6000); }
  function lancer(b, { v = 1, pan = 0, ech = 0, haut = 1, vers = effets }) {
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = haut; g.gain.value = v; s.connect(g); let f = g;
    if (pan && ctx.createStereoPanner) { f = ctx.createStereoPanner(); f.pan.value = pan; g.connect(f); } f.connect(vers); if (ech) { const e = ctx.createGain(); e.gain.value = ech * .5; f.connect(e).connect(echo); } s.start();
  }
  const varie = nom => RECETTES[nom][1] <= 1.5 && !/temple|academie|ile|conseil/.test(nom); // les bruits varient un peu, les notes restent justes
  function jouer(nom, { v = 1, haut = 1 } = {}) {
    joues++; if (!reglage.actif || !reglage.effets || !RECETTES[nom]) return; const ici = performance.now(); if (ici - (dernier[nom] || -1e9) < 45) return; dernier[nom] = ici;
    const partir = () => lancer(son(nom), { v: v * (.92 + Math.random() * .16), ech: RECETTES[nom][2], haut: haut * (varie(nom) ? .96 + Math.random() * .08 : 1) });
    try { if (!ctx) { if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; monterChaine(); } if (ctx.state === "running") partir(); else ctx.resume().then(() => { appliquer(); if (performance.now() - ici < 500) partir(); }).catch(() => {}); } catch (e) { console.warn("Son impossible", e); }
  }
  // Le navigateur n'autorise le son qu'après un toucher : on ouvre la voie au premier, et après chaque interruption
  function eveiller() { if (!reglage.actif) return; try { if (!ctx) monterChaine(); if (ctx.state !== "running") ctx.resume().then(() => { appliquer(); preparer(); }).catch(() => {}); else if (!prep) { appliquer(); preparer(); } } catch {} }
  function preparer() { if (prep) return; prep = 1; const L = Object.keys(RECETTES), suite = () => { const n = L.shift(); if (!n) return; son(n); setTimeout(suite, 40); }; setTimeout(suite, 300); } // calcule les sons d'avance, un par un
  if (typeof document !== "undefined") {
    for (const t of ["pointerup", "click", "keydown"]) addEventListener(t, eveiller, true);
    document.addEventListener("visibilitychange", () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else if (reglage.actif) ctx.resume().then(appliquer).catch(() => {}); });
  }
  return {
    jouer, eveiller, fabriquer, force, RECETTES, SR, mer, get joues() { return joues; }, get etat() { return ctx?.state || "aucun"; },
    regler(r) { Object.assign(reglage, r); appliquer(); },
    decor(s) { if (s.carte === scene.carte && s.nuit === scene.nuit && s.chantier === scene.chantier) return; scene = s; appliquer(); },
  };
})();
if (typeof module !== "undefined") module.exports = Sons;
