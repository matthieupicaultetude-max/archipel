// ============================================================
// SONS : fabriqués ici par calcul, sauf les voix du tutoriel, enregistrées dans voix/ (liste : voix.js).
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
  const tambour = (o, t, f, g = 1, d = .16) => { let ph = 0; pour(o, t, d * 5, s => { ph += PI2 * f * (1 + 1.3 * Math.exp(-s / .018)) / SR; return g * Math.min(1, s / .001) * Math.exp(-s / d) * (Math.sin(ph) + .35 * Math.sin(ph * 2.1) * Math.exp(-s / .05)); }); souffle(o, t, .035, 1800, 700, 1, g * .5, .05); };
  const bois = (o, t, f, g = 1) => { frappe(o, t, [[f, 1, .028], [f * 2.42, .5, .016], [f * 4.1, .22, .008]], g); souffle(o, t, .012, 3200, 1600, 1, g * .5, .05); };
  const pierre = (o, t, f, g = 1) => { frappe(o, t, [[f, .7, .02], [f * 1.83, .6, .014], [f * 3.37, .5, .01], [f * 5.2, .3, .006]], g); souffle(o, t, .06, 2600, 900, .8, g * .6, .03); };
  const fer = (o, t, f, g = 1, d = .22) => frappe(o, t, [[f, .7, d], [f * 1.51, .6, d * .8], [f * 2.33, .5, d * .6], [f * 3.18, .35, d * .4], [f * 4.36, .2, d * .22]], g, .0005);
  const piece = (o, t, g = 1) => { const f = 2500 + alea() * 1300; fer(o, t, f, g, .05 + alea() * .05); };
  // Page tournée : le papier se soulève, glisse, puis retombe
  const page = (o, t, g = 1, d = .2) => { souffle(o, t, d, 1300, 4200, .6, g, .6); for (let i = 0; i < 6; i++) souffle(o, t + d * (.25 + alea() * .6), .012, 3200 + alea() * 2000, 2600, 1, g * (.2 + alea() * .3), .1); souffle(o, t + d * .85, .05, 1500, 600, .7, g * .9, .08); };
  // Trait de scie : un souffle râpé par les dents
  const scie = (o, t, d, f0, f1, g = 1) => { const x = new Float32Array(Math.round(d * SR)); souffle(x, 0, d, f0, f1, 1.3, 1, .4); let ph = 0; pour(o, t, d, (s, i) => { ph += (95 + 50 * Math.sin(Math.PI * s / d)) / SR; return g * (x[i] || 0) * (.25 + .75 * (1 - ph % 1)); }); };
  const goutte = (o, t, g = 1) => { let ph = 0; pour(o, t, .09, s => { ph += PI2 * (650 + 5200 * s) / SR; return g * Math.min(1, s / .002) * Math.exp(-s / .018) * Math.sin(ph); }); };
  const feu = (o, t, d, g = 1) => { souffle(o, t, d, 320, 620, .6, g, .35, "g"); for (let i = 0; i < d * 28; i++) souffle(o, t + alea() * d * .85, .006, 2500 + alea() * 2500, 1800, 1, g * (.2 + alea() * .5), .05); };
  const plume = (o, t, n = 3, g = 1) => { for (let i = 0; i < n; i++) scie(o, t + i * .075, .055 + alea() * .02, 3000 + i % 2 * 900, 4200, g * .7); };
  const vague = (o, t, d, g = 1) => { souffle(o, t, d, 450, 1500, .5, g, .4); souffle(o, t + d * .3, d * .7, 2600, 1100, .5, g * .35, .25); };
  const lame = (o, t, g = 1) => { souffle(o, t, .16, 2600, 6200, 3, g * .8, .7); fer(o, t + .1, 2100, g * .3, .18); };
  const choc = (o, t, g = 1) => { fer(o, t, 1150 + alea() * 500, g * .6, .1); souffle(o, t, .05, 4200, 1800, 1, g * .5, .03); };
  const pas = (o, t, g = 1) => { tambour(o, t, 105, g, .045); souffle(o, t, .07, 1300, 500, .8, g * .6, .08); };

  // ---------- Recettes : [durée, niveau, écho, dessin, nom affiché] ----------
  // Niveaux : 1 toucher, 2 action, 3 événement, 4 alerte. Écho de 0 à 1.
  // Des bruits d'objets, très courts et discrets : aucune note, aucune mélodie.
  const RECETTES = {
    clic: [.08, 1, 0, o => bois(o, 0, 560), "Bouton"], onglet: [.09, 1, 0, o => souffle(o, 0, .07, 1800, 3400, .7, 1, .3), "Onglet"],
    coche: [.08, 1, 0, o => bois(o, 0, 820), "Case cochée"], cran: [.05, 0, 0, o => bois(o, 0, 1250), "Curseur"],
    ouvrir: [.2, 1, .03, o => page(o, 0, 1, .14), "Ouvrir une fenêtre"], fermer: [.12, 1, 0, o => { souffle(o, 0, .06, 2600, 1300, .7, .6, .2); bois(o, .04, 330, .7); }, "Fermer une fenêtre"],
    refus: [.14, 1, 0, o => frappe(o, 0, [[190, 1, .035], [410, .6, .022], [640, .3, .012]]), "Action impossible"],
    voyage: [.32, .5, .05, o => souffle(o, 0, .3, 400, 1200, .8, 1, .45), "Changer de vue"],

    construire: [.32, 2, .05, o => { for (const t of [0, .16]) { bois(o, t, 380); pierre(o, t, 820, .4); } }, "Lancer un chantier"],
    annuler: [.2, 2, .03, o => { bois(o, 0, 420, .9); bois(o, .08, 300); }, "Annuler"],
    recruter: [.32, 2, .06, o => lame(o, 0), "Former des troupes"],
    navire: [.5, 2, .05, o => { bois(o, 0, 280); vague(o, .05, .42, .7); }, "Construire un navire"],
    etudier: [.32, 2, .02, o => plume(o, 0, 4), "Lancer une recherche"],
    pieces: [.26, 2, .04, o => { for (let i = 0; i < 4; i++) piece(o, i * .045 + alea() * .015, .9 - i * .15); }, "Or et échanges"],
    recolte: [.26, 2, .04, o => { souffle(o, 0, .1, 700, 380, .8, .9, .1); bois(o, .02, 340, .8); pierre(o, .1, 640, .5); }, "Recevoir des ressources"],
    pillage: [.36, 2, .06, o => { tambour(o, 0, 120, .8, .05); choc(o, .02, .5); bois(o, .16, 260); pierre(o, .2, 560, .5); }, "Piller"],
    convoi: [.42, 2, .04, o => { for (let i = 0; i < 4; i++) bois(o, i * .09 + (i % 2) * .02, i % 2 ? 330 : 400, .9 - i * .12); }, "Envoyer un convoi"],
    marche: [.55, 2, .05, o => { for (let i = 0; i < 4; i++) pas(o, i * .13, .9 - i * .14); }, "Départ des troupes"],
    voile: [.5, 2, .06, o => { souffle(o, 0, .18, 600, 1700, .7, 1, .6); souffle(o, .16, .1, 1500, 500, .7, 1, .1); vague(o, .2, .3, .4); }, "Départ des colons"],
    espion: [.3, 2, .06, o => { souffle(o, 0, .12, 900, 500, .7, .8, .3); souffle(o, .15, .12, 800, 450, .7, .6, .3); }, "Envoyer un espion"],
    milice: [.4, 2, .06, o => { for (let i = 0; i < 4; i++) bois(o, i * .085, 720, .9); }, "Appeler la milice"],
    bataille: [.35, 2, .06, o => { choc(o, 0, 1); choc(o, .14, .7); }, "Simuler un combat"],
    priere: [.55, 2, .1, o => feu(o, 0, .5), "Vénérer, offrir"],
    renfort: [.35, 2, .05, o => { pas(o, 0, .8); pas(o, .13, .7); choc(o, .2, .2); }, "Recevoir des unités"],

    sort: [.55, 2, .15, o => souffle(o, 0, .5, 500, 3200, 1, 1, .6), "Sort"],
    sort_zeus: [.9, 2, .15, o => { for (let i = 0; i < 3; i++) souffle(o, i * .022, .04, 5000, 1500, .8, .8, .02); let b = 0; pour(o, .05, .85, s => { b += (bruit() - b) * .075; return b * 3 * Math.exp(-s / .22); }); }, "Sort de Zeus"],
    sort_poseidon: [.8, 2, .1, o => vague(o, 0, .75), "Sort de Poséidon"],
    sort_hades: [.75, 2, .2, o => souffle(o, 0, .7, 700, 240, 1.4, 1, .4), "Sort d'Hadès"],
    sort_ares: [.45, 2, .08, o => { lame(o, 0, .9); choc(o, .2, .8); }, "Sort d'Arès"],

    chantier: [.42, 3, .06, o => { bois(o, 0, 400, .8); bois(o, .11, 400, .9); pierre(o, .25, 520); }, "Bâtiment terminé"],
    troupes: [.42, 3, .06, o => { pas(o, 0); pas(o, .13, .9); choc(o, .25, .45); }, "Troupes prêtes, de retour"],
    etude: [.36, 3, .03, o => { page(o, 0, .8, .2); bois(o, .22, 300, .9); }, "Recherche terminée"],
    arrivee: [.32, 3, .04, o => { bois(o, 0, 320); bois(o, .1, 260, .8); pierre(o, .18, 600, .3); }, "Convoi arrivé"],
    quete: [.4, 3, .04, o => { page(o, 0, .8, .18); tambour(o, .24, 170, .5, .03); bois(o, .24, 340); }, "Quête accomplie (sceau posé)"],
    niveau: [.4, 3, .05, o => { for (const t of [0, .12, .24]) bois(o, t, 440, .7 + t); }, "Village amélioré"],
    recit: [.3, 3, .03, o => page(o, 0, 1, .24), "Suite du récit"],
    message: [.24, 3, .02, o => page(o, 0, 1, .16), "Message, rapport"],
    victoire: [.65, 3.5, .1, o => { for (const t of [0, .2, .4]) { choc(o, t, .7); tambour(o, t, 140, .7, .05); } }, "Victoire (épées sur les boucliers)"],
    defaite: [.6, 3.5, .1, o => { fer(o, 0, 900, .4, .08); pierre(o, .02, 420, .6); tambour(o, .2, 95, .9, .1); }, "Défaite (bouclier qui tombe)"],
    alerte: [.75, 4, .1, o => { for (const [t, g] of [[0, 1], [.17, .8], [.42, 1.1]]) tambour(o, t, 125, g, .08); }, "Attaque ennemie (tambour)"],
    pirates: [.75, 3.5, .1, o => { tambour(o, 0, 105, .9, .08); bois(o, .2, 230, .8); vague(o, .1, .6, .4); }, "Pirates"],

    b_conseil: [.2, 1.5, .08, o => { bois(o, 0, 290); tambour(o, 0, 150, .3, .03); }, "Sénat (maillet)"],
    b_scierie: [.26, 1.5, .02, o => { scie(o, 0, .11, 1500, 2300); scie(o, .13, .12, 2100, 1300, .9); }, "Scierie (scie)"],
    b_carriere: [.24, 1.5, .05, o => { pierre(o, 0, 1150); for (let i = 0; i < 3; i++) pierre(o, .09 + i * .035, 1500 + alea() * 900, .2); }, "Carrière (burin)"],
    b_mine: [.24, 1.5, .1, o => { fer(o, 0, 1650, .5, .045); pierre(o, 0, 900, .7); }, "Mine d'argent (pioche)"],
    b_ferme: [.26, 1.5, .02, o => { souffle(o, 0, .12, 2400, 4000, .6, .9, .5); souffle(o, .1, .14, 3600, 2200, .6, .7, .3); }, "Ferme (paille)"],
    b_entrepot: [.2, 1.5, .05, o => { tambour(o, 0, 160, .5, .035); bois(o, 0, 250); bois(o, .08, 310, .5); }, "Entrepôt (caisse)"],
    b_caserne: [.3, 1.5, .06, o => lame(o, 0), "Caserne (épée)"],
    b_muraille: [.3, 1.5, .08, o => { pierre(o, 0, 420); souffle(o, .02, .24, 520, 330, 1, .7, .2); }, "Remparts (pierre)"],
    b_academie: [.26, 1.5, .02, o => page(o, 0, 1, .2), "Académie (page)"],
    b_marche: [.2, 1.5, .03, o => { piece(o, 0, .9); piece(o, .055, .7); piece(o, .1, .4); }, "Marché (pièces)"],
    b_cachette: [.2, 1.5, .4, o => goutte(o, 0), "Grotte (goutte)"],
    b_port: [.42, 1.5, .05, o => { vague(o, 0, .38); bois(o, .06, 240, .5); }, "Port (vague)"],
    b_temple: [.45, 1.5, .1, o => feu(o, 0, .4), "Temple (flamme)"],
    b_agora: [.22, 1.5, .06, o => choc(o, 0), "Agora (épées)"],
    b_ile: [.5, 1.5, .12, o => { pierre(o, 0, 380, .6); feu(o, .05, .4, .8); }, "Îles des divinités"],
    village: [.2, 1.5, .03, o => { bois(o, 0, 360, .7); bois(o, .07, 520, .9); }, "Village (loquet)"],
  };
  const NIVEAUX = { 0: .012, .5: .02, 1: .024, 1.5: .032, 2: .04, 3: .044, 3.5: .058, 4: .075 }; // force entendue visée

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
  let ctx = null, sortie, effets, ambiance, voix, echo, merSrc = null, minuteur = 0, reglage = { actif: true, effets: .7, ambiance: .25, voix: .8 }, scene = {}, joues = 0, prep = 0;
  const cache = {}, dernier = {}, courbe = v => v * v * 1.6;
  const tampon = L => { const b = ctx.createBuffer(L.length, L[0].length, SR); L.forEach((x, i) => b.copyToChannel(x, i)); return b; };
  const son = nom => cache[nom] ||= tampon([fabriquer(nom)]);
  function monterChaine() {
    ctx = new (self.AudioContext || self.webkitAudioContext)({ latencyHint: "interactive" }); try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch {} // iPhone : laisse la musique du joueur continuer
    sortie = ctx.createDynamicsCompressor(); sortie.threshold.value = -10; sortie.ratio.value = 8; sortie.attack.value = .003; sortie.release.value = .15; sortie.connect(ctx.destination);
    effets = ctx.createGain(); ambiance = ctx.createGain(); effets.connect(sortie); ambiance.connect(sortie); voix = ctx.createGain(); voix.connect(sortie);
    echo = ctx.createConvolver(); const n = Math.round(1.3 * SR); graine = 99; echo.buffer = tampon([0, 1].map(() => { let y = 0; return Float32Array.from({ length: n }, (_, i) => { y += (bruit() - y) * (.6 * Math.exp(-i / SR * 1.6) + .08); return y * Math.exp(-i / SR * 5); }); })); echo.connect(effets);
    appliquer();
  }
  function appliquer() {
    if (!ctx) return; const t = ctx.currentTime, on = reglage.actif ? 1 : 0; effets.gain.setTargetAtTime(on * courbe(reglage.effets), t, .03); ambiance.gain.setTargetAtTime(on * courbe(reglage.ambiance), t, .3); voix.gain.setTargetAtTime(on * courbe(reglage.voix), t, .03); parler();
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
  // Voix : une seule à la fois. dire(n) donne la réplique de l'écran affiché ; elle part dès que le navigateur l'autorise, une fois, et s'arrête quand n change.
  let replique = null, dite = true, parole = null, charge = 0, finie = () => {}; const enregistres = {};
  const enregistrement = n => enregistres[n] ||= (self.VOIX_EMBARQUEES ? Promise.resolve(Uint8Array.from(atob(VOIX_EMBARQUEES[n]), c => c.charCodeAt(0)).buffer) : fetch(`voix/${n}.mp3`).then(r => { if (!r.ok) throw new Error("voix " + n); return r.arrayBuffer(); }))
    .then(b => new Promise((oui, non) => ctx.decodeAudioData(b, oui, non))).catch(e => { delete enregistres[n]; throw e; });
  function taire() { if (!parole) return; const { s, g } = parole, t = ctx.currentTime; parole = null; g.gain.setTargetAtTime(0, t, .03); s.stop(t + .2); }
  function dire(n, encore) { if (typeof VOIX === "undefined" || !VOIX.includes(n)) n = null; if (n === replique && !encore) return parler(); taire(); replique = n; dite = !n; parler(); }
  function parler() {
    if (dite || !ctx || ctx.state !== "running" || !reglage.actif || !reglage.voix) return; const n = replique; dite = true; const jeton = charge = performance.now();
    enregistrement(n).then(b => { if (charge === jeton) charge = 0; if (replique !== n || parole) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.connect(g).connect(voix); s.onended = () => { if (parole?.s === s) { parole = null; finie(n); } }; parole = { s, g, n }; s.start(ctx.currentTime + .5);
      const suivante = VOIX[VOIX.indexOf(n) + 1]; if (suivante) enregistrement(suivante).catch(() => {}); }).catch(e => { if (charge === jeton) charge = 0; console.warn("Voix", e); }); // la suivante est chargée d'avance
  }
  const audible = () => reglage.actif && reglage.voix > 0;
  const parle = () => audible() && ctx?.state === "running" && !!(parole || charge && performance.now() - charge < 4000); // en train de parler, ou sur le point de le faire ; un fichier qui n'arrive pas ne retient personne
  const muette = () => audible() && !dite && ctx?.state !== "running"; // réplique prête, mais le navigateur attend un premier toucher
  function jouer(nom, { v = 1, haut = 1 } = {}) {
    joues++; if (!reglage.actif || !reglage.effets || !RECETTES[nom]) return; const ici = performance.now(); if (ici - (dernier[nom] || -1e9) < 45) return; dernier[nom] = ici;
    const partir = () => lancer(son(nom), { v: v * (.92 + Math.random() * .16), ech: RECETTES[nom][2], haut: haut * (.95 + Math.random() * .1) });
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
    jouer, dire, eveiller, get voix() { return parole?.n || null; }, get parle() { return parle(); }, get muette() { return muette(); }, quandFinie(f) { finie = f; }, fabriquer, force, RECETTES, SR, mer, get joues() { return joues; }, get etat() { return ctx?.state || "aucun"; },
    regler(r) { Object.assign(reglage, r); appliquer(); },
    decor(s) { if (s.carte === scene.carte && s.nuit === scene.nuit && s.chantier === scene.chantier) return; scene = s; appliquer(); },
  };
})();
if (typeof module !== "undefined") module.exports = Sons;
