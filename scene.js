// ============================================================
// SCÈNE : la ville et la carte, composées avec les images du dossier images/.
// Les positions sont dans plan.js, les tailles dans images.js.
// ============================================================
const Scene = (() => {
  const V = PLAN.ville, K = CARTE, B = DONNEES.batiments;
  const ech = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const EMBARQUE = self.IMAGES_EMBARQUEES || {}; // version en un seul fichier
  const url = f => EMBARQUE[f] || "images/" + f;
  const img = (nom, x, y, k = 1, plus = "") => { const d = IMAGES[nom]; return d ? `<image href="${url(nom + ".webp")}" x="${(x - d[2] * k).toFixed(1)}" y="${(y - d[3] * k).toFixed(1)}" width="${(d[0] * k).toFixed(1)}" height="${(d[1] * k).toFixed(1)}" ${plus}/>` : ""; };
  const brut = (f, x, y, w, h, plus = "") => `<image href="${url(f)}" x="${x}" y="${y}" width="${w}" height="${h}" ${plus}/>`;
  const stade = (n, b) => n ? (PLAN.wiki[b] || PLAN.stades).filter(s => n >= s).length : 0;
  const zone = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="60" ry="36" fill="#ffe9a8" class="zone"/>`;
  const etat = h => h < 5 || h >= 21 ? "nuit" : h < 7 ? "aube" : h >= 19 ? "soir" : "jour";
  const VOILE = { aube: ["#2b3f7a", .24], soir: ["#5a2a4a", .26] };
  // Étiquette à taille lisible quel que soit le zoom (voir --e dans camera)
  const etiquette = (x, y, nom, n, fond, puce, encre) => { const L = nom.length * 8.4 + (n === null ? 20 : 44); return `<g transform="translate(${x} ${y})"><g class="nom"><rect x="${-L / 2}" width="${L}" height="23" rx="3" fill="${fond}" stroke="#c79a45" stroke-width="1.4"/><text x="${n === null ? 0 : -L / 2 + 9}" y="16.500" ${n === null ? 'text-anchor="middle"' : ""} fill="#fff" font-size="14.500" font-weight="600">${ech(nom)}</text>${n === null ? "" : `<rect x="${L / 2 - 26}" y="3" width="23" height="17" rx="2.500" fill="${puce}"/><text x="${L / 2 - 14.5}" y="16" text-anchor="middle" font-size="13.500" font-weight="700" fill="${encre}">${n}</text>`}</g></g>`; };

  // Constructions possibles : nom, niveau, puis bouton pour construire le niveau suivant
  function plaque(b, x, y, n, travaux, { n: suivant, etat: e }) {
    const nom = B[b].nom, T = nom.length * 8.4 + 16, L = T + 27 + 27, g = -L / 2, ok = e === "ok";
    const fleche = e === "max" ? `<text x="${g + L - 14}" y="15.500" text-anchor="middle" font-size="9" font-weight="700" fill="#cdb891">MAX</text>`
      : `<g class="batir ${e}" data-act="construire:${b}" data-fiche="bat:${b}" role="button" tabindex="0" aria-label="${n ? `Améliorer ${nom} au niveau ${suivant}` : `Construire ${nom}`}"><rect x="${g + L - 26}" y="2" width="24" height="19" rx="2.500" fill="${ok ? "#2f7d2b" : "#6f675a"}" stroke="${ok ? "#c9f08a" : "#968c7a"}"/><path d="M${g + L - 14} 5.500l6.500 7h-4v5h-5v-5h-4z" fill="${ok ? "#fff" : "#b9b09f"}"/></g>`;
    return `<g class="plaque" data-act="ouvrir:${b}" data-fiche="bat:${b}"><g transform="translate(${x} ${y})"><g class="nom"><rect x="${g}" width="${L}" height="23" rx="3" fill="${n ? "#2b241b" : "#6b532c"}" stroke="${ok ? "#ffd766" : "#8d7446"}" stroke-width="1.4"/><text x="${g + 9}" y="16.500" fill="#fff" font-size="14.500" font-weight="600">${ech(nom)}</text><rect x="${g + T}" y="3" width="24" height="17" rx="2.500" fill="${travaux ? "#d2492a" : n ? "#f6e3b4" : "#e2cf9f"}"/><text x="${g + T + 12}" y="16" text-anchor="middle" font-size="13.500" font-weight="700" fill="${travaux ? "#fff" : "#12262e"}">${n}</text>${fleche}</g></g></g>`;
  }

  // ---------- Ville ----------
  // chantiers : null, ou pour chaque bâtiment { n : prochain niveau, etat : "ok" | "non" | "max" } quand le marteau est ouvert
  function ville({ nom, niv, enCours, heure, chantiers, marchand }) { // marchand : bateau à quai, "marchand" (le Phénicien), "pirate" (Skiron, pendant « Le prix de la mer ») ou rien
    const e = etat(heure), t = e === "nuit" ? "nuit" : "jour", [W, H] = V.taille, objets = [];
    const bat = n => "ville/batiments/" + n;
    for (const b in V.batiments) {
      const [x, y] = V.batiments[b], n = niv[b], s = stade(n, b), travaux = enCours.has(b), wiki = PLAN.wiki[b]; let d;
      // Conseil et ferme, stade 1 : ces maisons sont déjà peintes sur le décor, il suffit de les rendre cliquables.
      if (!n && wiki) d = travaux ? img(bat(`${b}_0_${t}`), x, y) : zone(x, y);
      else if (!n) d = img(bat("chantier_0_" + t), x, y);
      else if (wiki && !IMAGES[bat(`${b}_${s}_${t}`)]) d = `<ellipse cx="${x - 12}" cy="${y - 16}" rx="76" ry="48" fill="#ffe9a8" class="zone"/>`;
      else d = img(bat(`${b}_${s}_${t}`), x, y);
      if (travaux && !wiki) d += img(bat("echafaudage_0_" + t), x, y, b === "ferme" ? .85 : 1);
      objets.push([y, `<g class="bat" data-act="ouvrir:${b}" role="button" tabindex="0" data-bulle="${B[b].nom}, ${n ? "niveau " + n : "à construire"}" aria-label="${B[b].nom}, ${n ? "niveau " + n : "à construire"}">${d}</g>`]);
    }
    const [ax, ay] = V.agora; objets.push([ay, `<g class="bat" data-act="ouvrir:agora" role="button" tabindex="0" data-bulle="Agora : simulateur de combat" aria-label="Agora : simulateur de combat"><ellipse cx="${ax}" cy="${ay}" rx="32" ry="17" fill="#ffe9a8" class="zone"/><path d="M${ax - 9} ${ay}V${ay - 34}L${ax} ${ay - 42}L${ax + 9} ${ay - 34}V${ay}Z" fill="#ffe9a8" class="zone"/></g>`]);
    V.bateaux.filter(q => niv.port >= q[3]).forEach(([n, x, y], i) => objets.push([y, `<g class="flotte fixe" style="animation-delay:-${i * 1.3}s">${img(`ville/bateaux/${n}_${t}`, x, y)}</g>`]));
    if (marchand === "pirate") objets.push([V.marchand[1], `<g class="flotte fixe">${img("carte/bateau_pirate_" + t, V.marchand[0], V.marchand[1], .9)}</g>`]); else if (marchand) { const [mx, my] = V.marchand; objets.push([my, `<g class="bat" data-act="marchand" role="button" tabindex="0" data-bulle="Marchand phénicien" aria-label="Marchand phénicien"><g class="flotte">${img("ville/bateaux/marchand_" + t, mx, my)}</g></g>`]); }
    const x = t === "jour" ? "gif" : "webp";
    objets.push([V.fermier[1], brut(`ville/fermier_${t}.${x}`, V.fermier[0], V.fermier[1], 40, 36, 'class="fixe"')], [V.bucheron[1], brut(`ville/bucheron_${t}.${x}`, V.bucheron[0], V.bucheron[1], 33, 37, 'class="fixe"')]);
    objets.sort((a, b) => a[0] - b[0]);
    let s = brut(`ville/fond_${t}.jpg`, 0, 0, W, H) + objets.map(o => o[1]).join("");
    if (VOILE[e]) s += `<rect width="${W}" height="${H}" fill="${VOILE[e][0]}" opacity="${VOILE[e][1]}" class="fixe"/>`;
    if (chantiers) for (const b in V.batiments) { const [x, y] = V.batiments[b], [dx, dy] = V.etiquettes[b] || [0, 40]; s += plaque(b, x + dx, y + dy, niv[b], enCours.has(b), chantiers[b]); }
    return `<svg class="grand" role="group" aria-label="Vue de ${ech(nom)}">${s}</svg>`;
  }

  // ---------- Carte ----------
  const centreIle = i => { const [x, y] = K.iles[i].pos; return { x: x * K.unite, y: y * K.unite }; };
  const place = l => { if (l.ile === "mer") return { x: l.x * K.unite, y: l.y * K.unite, sens: 1 }; const c = centreIle(l.ile), q = l.terrain || l.id; return { x: c.x + l.dx * K.unite, y: c.y + l.dy * K.unite, sens: Moteur.TERRAINS[+String(q).slice(1)]?.sens || 1 }; };
  const VILLE = 1.62, VILLAGE = .8; // échelles des villes (la même que dans outils/placer_carte.py) et des villages
  // Les jetées d'une ville débutante sont plus courtes : on l'avance un peu vers la mer
  const imageVille = (p, n, t) => { const a = n === 1 && p.sens > 1 ? 8 : 0; return img(`carte/villes/ville_${p.sens}_${n}_${t}`, p.x + a * (p.sens === 4 ? .89 : -.89), p.y + a * (p.sens === 2 ? .45 : -.45), VILLE); };
  const reduit = (p, k, dessin) => `<g transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${k})">${dessin}</g>`;
  function ile(i) { // image centrée sur la position de l'île, retournée si miroir
    const q = K.iles[i], c = centreIle(i), nom = "carte/ile_" + q.image, [w, h] = IMAGES[nom];
    return `<g class="fixe" transform="translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) scale(${q.miroir ? -q.k : q.k} ${q.k})">${brut(nom + ".webp", -w / 2, -h / 2, w, h)}</g>`;
  }
  // Nom d'île, affiché seulement quand la carte est vue de loin
  function titreIle(S, i) {
    const l = DONNEES.iles[i], c = centreIle(i), q = K.iles[i], bas = c.y + IMAGES["carte/ile_" + q.image][1] * q.k * .4, k = Moteur.proprietaire(S, i);
    const [nom, fond] = l.genre === "depart" ? [k === "moi" ? "Ton île" : k ? S.cites[k].nom : l.nom, k === "moi" ? "#1c4f80" : k ? "#8f2f1a" : "#4a4436"] : l.genre === "grande" ? [l.nom, "#3f6b2a"] : l.genre === "centre" ? [DONNEES.centre.nom, "#4b2f6b"] : [DONNEES.monuments.find(m => m.ile === i).titre, "#7a5a12"];
    const L = nom.length * 8.4 + 20; return `<g class="titre-ile" data-act="voirterre:${i}" role="button" tabindex="0" aria-label="Voir : ${ech(nom)}" transform="translate(${c.x.toFixed(1)} ${bas.toFixed(1)})"><g class="nom-ile"><rect x="${-L / 2}" width="${L}" height="23" rx="3" fill="${fond}" stroke="${k === "moi" ? "#ffd766" : "#c79a45"}" stroke-width="${k === "moi" ? 2.4 : 1.4}"/><text y="16.500" text-anchor="middle" fill="#fff" font-size="14.500" font-weight="600">${ech(nom)}</text></g></g>`;
  }
  const fumee = (x, y) => `<g class="fumee fixe">${[[-22, 0, 0], [16, 6, 1.1], [-2, -6, 2.1]].map(([dx, dy, a]) => `<circle cx="${x + dx}" cy="${y + dy}" r="9" style="animation-delay:-${a}s"/>`).join("")}</g>`; // cité tout juste prise
  const allerIle = i => { const c = centreIle(i); allerA(c.x, c.y, .8); };
  const visibles = S => S.trajets.filter(m => S.cites[m.de].joueur || (m.genre === "attaque" && Moteur.aMoi(Moteur.but(S, m)))), depart = (S, m) => m.depuis || S.cites[m.de];
  // Boutons autour d'un village tenu : [action, image, titre, place]
  const CERCLE = [["info", "info", "Informations", 0, -84], ["commerce", "commerce", "Commerce", -84, 0], ["demande", "demande", "Demande", 0, 0], ["pillage", "pillage", "Pillage", 84, 0], ["unites", "unites", "Unités", 0, 84]];
  function cercleVillage(v) {
    const p = place(v);
    return `<g transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})"><g class="cercle" role="group" aria-label="${ech(v.nom)}"><ellipse rx="84" ry="50" class="fixe"/>${CERCLE.map(([a, i, nom, x, y]) => `<g class="rb" data-act="ov:${v.id}:${a}" data-bulle="${nom}" role="button" tabindex="0" aria-label="${nom} : ${ech(v.nom)}">${img("villages/b_" + i, x, y)}<text x="${x}" y="${y + 41}" text-anchor="middle">${nom === "Informations" ? "Infos" : nom}</text></g>`).join("")}</g></g>`;
  }
  // Courant divin : un anneau relie les trois îles des divinités, chaque cité y a sa branche. Points en pixels de carte.
  const DIVINES = DONNEES.monuments.map(m => m.ile), ANNEAU = (() => { const [a, b, c] = DIVINES.map(centreIle), cy = (() => { const h = b.y, d = a.y; return h + (d - h) * 2 / 3; })(), cx = b.x, ry = cy - b.y; return { cx, cy, ry, rx: Math.abs(a.x - cx) / Math.sqrt(1 - ((a.y - cy) / ry) ** 2) }; })();
  const angle = p => Math.atan2((p.y - ANNEAU.cy) / ANNEAU.ry, (p.x - ANNEAU.cx) / ANNEAU.rx), surAnneau = a => ({ x: ANNEAU.cx + ANNEAU.rx * Math.cos(a), y: ANNEAU.cy + ANNEAU.ry * Math.sin(a) });
  function branche(p) { // de la cité à l'anneau, qu'elle rejoint en tournant
    const a = angle(p), s = a > Math.PI / 2 || (a < 0 && a > -Math.PI / 2) ? 1 : -1, f = surAnneau(a + s * .3), q = surAnneau(a), L = [];
    for (let i = 0; i <= 12; i++) { const k = i / 12, u = 1 - k; L.push({ x: u * u * p.x + 2 * u * k * q.x + k * k * f.x, y: u * u * p.y + 2 * u * k * q.y + k * k * f.y }); } return L;
  }
  function cheminDivin(p, ile, fin) { // toute la route d'une cité à une île des divinités
    if (DIVINES.includes(p.ile)) return [p, fin]; const L = branche(p), a = angle(L[L.length - 1]); let d = angle(centreIle(ile)) - a; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI));
    const n = Math.max(1, Math.ceil(Math.abs(d) / .12)); for (let i = 1; i < n; i++) L.push(surAnneau(a + d * i / n)); return [...L, fin];
  }
  const trace = L => "M" + L.map(p => `${p.x.toFixed(0)},${p.y.toFixed(0)}`).join("L");
  function courants(S) {
    const { cx, cy, rx, ry } = ANNEAU, rond = `M${(cx - rx).toFixed(0)},${cy.toFixed(0)}a${rx.toFixed(0)},${ry.toFixed(0)} 0 1 1 ${(2 * rx).toFixed(0)},0a${rx.toFixed(0)},${ry.toFixed(0)} 0 1 1 ${(-2 * rx).toFixed(0)},0`;
    const L = S.cites.filter(c => !c.pnj && !Moteur.divine(c)), tous = L.map(c => trace(branche(place(c)))).join(""), moi = L.filter(c => c.joueur).map(c => trace(branche(place(c)))).join("");
    return `<g class="courant fixe"><path d="${tous}" class="c1"/><path d="${tous}" class="c2"/><path d="${rond}" class="c1 large"/><path d="${rond}" class="c2 large"/><path d="${moi}" class="c2"/><path d="${moi}${rond}" class="c3"/></g>`;
  }
  // Route d'un trajet : par le courant vers une île des divinités, droit sinon
  const route = (S, m) => { const a = depart(S, m), b = Moteur.but(S, m), p = place(a), q = place(b); return Moteur.divine(b) && a.ile !== "mer" ? cheminDivin({ ...p, ile: a.ile }, b.ile, q) : [p, q]; };
  function sur(L, k) { // point à la part k du chemin
    const D2 = L.slice(1).map((p, i) => Math.hypot(p.x - L[i].x, p.y - L[i].y)); let r = k * D2.reduce((s, d) => s + d, 0);
    for (let i = 0; i < D2.length; i++) { if (r <= D2[i] || i === D2.length - 1) { const t = D2[i] ? Math.min(1, r / D2[i]) : 0; return { x: L[i].x + (L[i + 1].x - L[i].x) * t, y: L[i].y + (L[i + 1].y - L[i].y) * t }; } r -= D2[i]; }
  }
  function brouillard(t) { // trois bancs par île, qui glissent lentement
    return DONNEES.monuments.map((m, i) => { const c = centreIle(m.ile), f = "carte/brouillard_" + t; return `<g class="lieu brume" data-act="ouvrir:m${i}" role="button" tabindex="0" aria-label="${ech(m.titre)}, dans le brouillard"><ellipse cx="${c.x}" cy="${c.y}" rx="560" ry="300" fill="#fff" opacity="0"/><g class="fixe">${[[0, 0, 1.72, 1], [-90, 46, 1.5, -1], [80, -30, 1.4, 1]].map(([x, y, k, s], j) => `<g transform="translate(${(c.x + x).toFixed(0)} ${(c.y + y).toFixed(0)}) scale(${k * s} ${k})"><g class="banc" style="animation-delay:-${j * 9 + i * 4}s">${img(f, 0, 0)}</g></g>`).join("")}</g>${etiquette(c.x, c.y, m.titre + " : brouillard", null, "#46566b")}</g>`; }).join("");
  }
  function carte(S, active, cercle) {
    const e = etat(Moteur.heure(S.t)), t = e === "nuit" ? "nuit" : "jour", [W, H] = K.taille;
    let s = `<defs><pattern id="mer" width="1024" height="512" patternUnits="userSpaceOnUse">${brut("carte/mer.webp", 0, 0, 1024, 512)}</pattern></defs><rect width="${W}" height="${H}" fill="url(#mer)"/>`;
    for (const [n, x, y] of K.decor) s += img("carte/" + n, x, y, 1, 'class="fixe"');
    s += courants(S); const voilee = l => Moteur.brume(S, l);
    for (let i = 0; i < K.iles.length; i++) s += ile(i);
    const v = e === "nuit" ? ["#050d2e", .52] : VOILE[e]; if (v) s += `<rect width="${W}" height="${H}" fill="${v[0]}" opacity="${v[1]}" class="fixe"/>`;
    for (const m of visibles(S)) { s += `<path class="route" d="${trace(route(S, m))}" stroke="${S.cites[m.de].joueur ? "#fff" : "#ff6a45"}"/>`; }
    for (const b of S.pirates.bateaux) if (b.enRoute && b.cible !== null && S.cites[b.cible].joueur) s += `<path class="route" d="M${b.route.map(p => `${(p.x * K.unite).toFixed(1)},${(p.y * K.unite).toFixed(1)}`).join("L")}" stroke="#ff6a45"/>`;
    const lieux = [];
    for (const x of S.pirates.cites) { const p = place(x); lieux.push([p.y, `<g class="lieu repaire" data-act="pirate:${x.id}" role="button" tabindex="0" aria-label="${ech(x.nom)}, repaire pirate"><g transform="translate(${p.x} ${p.y})"><g class="grossir">${img(`carte/${{ avantposte: "avantposte_pirate", garde: "garde_pirate" }[x.type] || "repaire_pirate"}_${t}`, 0, 0, x.type === "ile" ? 1.2 : 1)}</g></g>${etiquette(p.x, p.y + (x.type === "ile" ? 76 : 52), x.nom, null, { avantposte: "#3f6b2a", garde: "#8a5a12" }[x.type] || "#7a1a14")}</g>`]); }
    const scene = Moteur.tutoActif(S) ? null : Moteur.etatDiscipline(S), viseV = scene?.v && !scene.fait && !scene.enRoute ? scene.v.id : null;
    for (const v of S.villages) { const p = place(v), n = Math.min(6, v.niv + 1), pris = Moteur.assiege(S, v); lieux.push([p.y, `<g class="lieu village" data-act="village:${v.id}" role="button" tabindex="0" aria-label="${ech(v.nom)}, village">${reduit(p, VILLAGE, img(`carte/villages/village_${n}_${t}`, 0, 0, 1.6) + img("villages/fanion" + (v.conquis ? "" : "_rouge"), -30, -6, .3) + (pris ? fumee(0, -8) + img("carte/marqueurs/attaque", -46, 12, .5) + img("carte/marqueurs/attaque", 46, 12, .5) : v.conquis && v.pret <= S.t ? img("carte/marqueurs/tribut", 38, -26, .55) : ""))}${etiquette(p.x, p.y + 22, v.nom, v.niv, v.conquis && !pris ? "#2f6b2a" : "#7a3a1c", "#f6e3b4", "#12262e")}${v.id === viseV ? `<path class="vise fixe" d="M${p.x} ${p.y - 48}l-19 -23h11v-25h16v25h11z"/>` : ""}</g>`]); }
    const recit = Moteur.etatRecit(S), viseRecit = recit && recit.etape.cle === "conquete" && !recit.fait && !recit.enRoute;
    for (const c of S.cites) { const p = place(c), n = Math.max(1, stade(c.niv.conseil)), moi = c.joueur;
      if (c.siege) { lieux.push([p.y, `<g class="lieu siege" data-act="lieu:${c.id}" role="button" tabindex="0" aria-label="${ech(c.nom)}, ville que tu assièges">${imageVille(p, n, t)}${fumee(p.x, p.y - 16)}${img("carte/marqueurs/drapeau_rouge", p.x + 4, p.y - 26, 1.4)}${img(`ville/bateaux/voilier_seul_${t}`, p.x + 74, p.y + 30, 1.5)}${img("carte/marqueurs/drapeau_bleu", p.x + 78, p.y - 2, 1)}${etiquette(p.x, p.y + 34, c.nom, c.niv.conseil, "#6b4a12", "#f6e3b4", "#12262e")}</g>`]); continue; }
      if (c.pnj) { lieux.push([p.y, `<g class="lieu" data-act="lieu:${c.id}" role="button" tabindex="0" aria-label="${ech(c.nom)}, ville des bandits">${imageVille(p, n, t)}${fumee(p.x, p.y - 16)}${img("carte/marqueurs/drapeau_rouge", p.x + 4, p.y - 26, 1.4)}${etiquette(p.x, p.y + 34, c.nom, c.niv.conseil, "#4a2430", "#f6e3b4", "#12262e")}${viseRecit ? `<path class="vise fixe" d="M${p.x} ${p.y - 74}l-19 -23h11v-25h16v25h11z"/>` : ""}</g>`]); continue; }
      lieux.push([p.y, `<g class="lieu" data-act="lieu:${c.id}" role="button" tabindex="0" aria-label="${ech(c.nom)}, ${moi ? "ta cité" : "cité rivale"}">${c.id === active ? `<ellipse cx="${p.x}" cy="${p.y + 4}" rx="66" ry="36" class="active"/>` : ""}${moi && S.t < S.protection ? img("carte/marqueurs/bouclier", p.x, p.y + 18, 1.4, 'opacity=".5"') : ""}${imageVille(p, n, t)}${img("carte/marqueurs/drapeau_" + (moi ? "bleu" : "rouge"), p.x + 4, p.y - 26, 1.4)}${etiquette(p.x, p.y + 34, c.nom, c.niv.conseil, moi ? "#1c4f80" : "#8f2f1a", "#f6e3b4", "#12262e")}</g>`]); }
    S.monuments.forEach((m, i) => { if (voilee(m)) return; const p = place(m), d = DONNEES.monuments[i], h = d.cle === "hades";
      lieux.push([p.y, `<g class="lieu" data-act="ouvrir:${m.id}" role="button" tabindex="0" aria-label="${ech(d.nom)}">${img(`carte/monument_${d.cle}_${t}`, p.x, p.y)}${h && m.tenant !== null ? img("carte/marqueurs/drapeau_" + (m.joueur ? "bleu" : "rouge"), p.x + 58, p.y - 74, 1.6) : ""}${etiquette(p.x, p.y + 62, d.nom, null, h ? "#5a1420" : i ? "#3d5f8f" : "#7a5a12")}</g>`]); });
    for (const x of Moteur.TERRAINS) if (Moteur.terrainLibre(S, x.id) && !voilee(x)) { const p = place(x), ouvert = Moteur.terrainOuvert(S, "moi", x), nom = ouvert ? "Terrain libre" : "Réservé"; lieux.push([p.y, `<g class="lieu village terrain${ouvert ? "" : " reserve"}" data-act="terrain:${x.id}" role="button" tabindex="0" aria-label="${ouvert ? "Terrain libre" : "Terrain réservé"}">${img("carte/terrain_" + t, p.x, p.y, .8)}${etiquette(p.x, p.y + 26, nom, null, "#4a4436")}</g>`]); }
    { const c = DONNEES.centre, p = place(c); lieux.push([p.y, `<g class="lieu" data-act="page:centre" role="button" tabindex="0" aria-label="${c.nom}">${img("carte/centre", p.x, p.y, 2)}${etiquette(p.x, p.y + 74, c.nom, null, "#4b2f6b")}</g>`]); }
    s += lieux.sort((a, b) => a[0] - b[0]).map(l => l[1]).join("");
    if (S.brouillard > S.t) s += brouillard(t);
    for (let i = 0; i < K.iles.length; i++) s += titreIle(S, i);
    const choisi = cercle && S.villages.find(v => v.id === cercle); if (choisi) s += cercleVillage(choisi);
    for (const m of visibles(S)) { const parMer = depart(S, m).ile !== Moteur.but(S, m).ile || m.unites?.colon > 0 || m.unites?.bireme > 0; s += `<g class="mobile fixe" data-id="${m.id}">${parMer && m.genre !== "espion" ? img(`ville/bateaux/voilier_seul_${t}`, 0, 0, 1.3) : ""}${img("carte/marqueurs/" + (m.genre === "attaque" ? "attaque" : ["convoi", "offrande", "troc"].includes(m.genre) ? "tribut" : "retour"), 0, parMer && m.genre !== "espion" ? -48 : 0, .62)}</g>`; }
    for (const b of S.pirates.bateaux) s += `<g class="lieu village pirate" data-bateau="${b.id}" data-act="pirate:${b.id}" role="button" tabindex="0" aria-label="${ech(b.nom)}, bateau pirate"><g class="grossir"><g class="cap">${img("carte/bateau_pirate_" + t, 0, 0, .62)}</g></g>${etiquette(0, 20, b.nom, b.recit ? null : b.niv, "#3a1512", "#f6e3b4", "#12262e")}</g>`;
    return `<svg class="grand" role="group" aria-label="Carte de l'archipel">${s}</svg>`;
  }
  function deplacer(S) {
    document.querySelectorAll(".pirate").forEach(e => { const b = S.pirates.bateaux.find(x => x.id === e.dataset.bateau); if (!b) return; const p = Moteur.positionPirate(b, S.t); e.setAttribute("transform", `translate(${(p.x * K.unite).toFixed(1)} ${(p.y * K.unite).toFixed(1)})`); e.querySelector(".cap").setAttribute("transform", `scale(${Moteur.capPirate(b, S.t)} 1)`); });
    document.querySelectorAll(".mobile").forEach(e => { const m = S.trajets.find(x => x.id === +e.dataset.id); if (!m) return; const k = Math.min(1, (S.t - m.dep) / (m.arr - m.dep)), p = sur(route(S, m), m.genre === "retour" ? 1 - k : k); e.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`); }); }

  // ---------- Caméra : glisser, molette, pincement ----------
  // x, y : point du décor au centre de l'écran ; z : pixels d'écran par pixel de décor.
  const CAM = { cite: { x: V.centre[0], y: V.centre[1], z: 0, taille: V.taille, marge: 5, max: 2.2, depart: .8 }, carte: { x: 0, y: 0, z: 0, taille: K.taille, marge: 0, max: 2, depart: .9 } };
  let cadre, vue = null, glisse = false; const doigts = new Map();
  const bornes = (v, a, b) => a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v));
  function camera() {
    const svg = cadre.querySelector("svg.grand"), c = CAM[vue]; if (!svg || !c) return; const w = cadre.clientWidth, h = cadre.clientHeight; if (!w || !h) return;
    const [W, H] = c.taille, m = c.marge, min = Math.max(w / (W - 2 * m), h / (H - 2 * m));
    c.z = Math.max(min, Math.min(Math.max(c.max, min), c.z || c.depart));
    const l = w / c.z / 2, k = h / c.z / 2; c.x = bornes(c.x, m + l, W - m - l); c.y = bornes(c.y, m + k, H - m - k);
    svg.setAttribute("viewBox", `${c.x - l} ${c.y - k} ${l * 2} ${k * 2}`); svg.style.setProperty("--e", Math.max(.8, Math.min(2.4, .95 / c.z)).toFixed(3)); svg.style.setProperty("--i", (.9 / c.z).toFixed(3)); svg.classList.toggle("loin", vue === "carte" && c.z < .5); svg.classList.toggle("monde", vue === "carte" && c.z < .34);
  }
  // Au doigt, pas de survol : le lieu touché montre son nom quelques secondes
  let touche = null, finTouche = 0;
  function nommer() { if (cadre) for (const e of cadre.querySelectorAll(".lieu.touche")) if (e.dataset.act !== touche) e.classList.remove("touche"); if (touche) cadre.querySelectorAll(".lieu").forEach(e => { if (e.dataset.act === touche) e.classList.add("touche"); }); }
  function toucher(act) { touche = act; clearTimeout(finTouche); nommer(); if (act) finTouche = setTimeout(() => { touche = null; nommer(); }, 4000); }
  const montrer = v => { vue = CAM[v] ? v : null; if (vue) camera(); if (touche) nommer(); };
  const viser = l => { const p = place(l); CAM.carte.x = p.x; CAM.carte.y = p.y; if (vue === "carte") camera(); };
  const zoom = () => CAM.carte.z || CAM.carte.depart;
  const cadrerCarte = z => { CAM.carte.z = z; if (vue === "carte") camera(); };
  const recentrer = () => { Object.assign(CAM.cite, { x: V.centre[0], y: V.centre[1], z: 0 }); if (vue === "cite") camera(); };
  const viserBat = b => { [CAM.cite.x, CAM.cite.y] = V.batiments[b]; if (vue === "cite") camera(); };
  const viserQuai = (dx, dy) => { const c = CAM.cite; c.z = c.z || c.depart; c.x = V.marchand[0] - dx / c.z; c.y = V.marchand[1] - dy / c.z; if (vue === "cite") camera(); }; // le bateau à quai, à cet écart du centre de l'écran
  const centre = () => ({ x: CAM.carte.x, y: CAM.carte.y });
  const allerA = (x, y, z) => { CAM.carte.x = x; CAM.carte.y = y; if (z) CAM.carte.z = z; if (vue === "carte") camera(); };
  function degager(l, [g, h, d, b]) { // déplace la carte juste assez pour que ce lieu tombe dans la zone libre de l'écran (bords en pixels)
    const p = place(l), c = CAM.carte, x = (p.x - c.x) * c.z + cadre.clientWidth / 2, y = (p.y - c.y) * c.z + cadre.clientHeight / 2;
    c.x += (x - bornes(x, g, d)) / c.z; c.y += (y - bornes(y, h, b)) / c.z; camera();
  }
  function zoomer(k, X = cadre.clientWidth / 2, Y = cadre.clientHeight / 2) { const c = CAM[vue]; if (!c) return; const dx = X - cadre.clientWidth / 2, dy = Y - cadre.clientHeight / 2, px = c.x + dx / c.z, py = c.y + dy / c.z; c.z *= k; camera(); c.x = px - dx / c.z; c.y = py - dy / c.z; camera(); }
  function brancher(el) {
    cadre = el; new ResizeObserver(camera).observe(el);
    const loc = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    el.addEventListener("wheel", e => { if (!vue) return; e.preventDefault(); zoomer(Math.exp(-Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode ? 30 : 1))) * .0016), ...loc(e)); }, { passive: false });
    el.addEventListener("pointerdown", e => { if (!vue || e.button) return; if (e.pointerType === "touch") toucher(e.isPrimary && vue === "carte" ? e.target.closest?.(".lieu")?.dataset.act || null : null); if (e.isPrimary) doigts.clear(); if (!doigts.size) glisse = false; doigts.set(e.pointerId, [...loc(e), 0]); });
    addEventListener("pointermove", e => {
      const d = doigts.get(e.pointerId), c = CAM[vue]; if (!d || !c) return; const [x, y] = loc(e), dx = x - d[0], dy = y - d[1];
      if (doigts.size === 2) { const o = [...doigts].find(q => q[0] !== e.pointerId)[1], k = Math.hypot(x - o[0], y - o[1]) / (Math.hypot(d[0] - o[0], d[1] - o[1]) || 1); glisse = true; d[0] = x; d[1] = y; zoomer(k, (x + o[0]) / 2, (y + o[1]) / 2); c.x -= dx / 2 / c.z; c.y -= dy / 2 / c.z; camera(); return; }
      if (!glisse && Math.hypot(dx, dy) < 6) return; glisse = true; el.classList.add("tire"); d[0] = x; d[1] = y; c.x -= dx / c.z; c.y -= dy / c.z; camera();
    });
    for (const t of ["pointerup", "pointercancel"]) addEventListener(t, e => { doigts.delete(e.pointerId); if (!doigts.size) el.classList.remove("tire"); });
    document.addEventListener("click", e => { if (glisse && el.contains(e.target)) { e.stopPropagation(); e.preventDefault(); } glisse = false; }, true); // un glissé n'est pas un clic
    el.addEventListener("dragstart", e => e.preventDefault());
  }
  const ICONES = { b: "bois", p: "pierre", a: "argent", pop: "population", temps: "temps" };
  const icone = i => ICONES[i] ? `<img class="ic" src="${url(`icones/${ICONES[i]}.webp`)}" alt="" draggable="false">` : Dessins.icone(i);
  const vignette = b => `<img class="vignette" src="${url(`icones/bat_${b}.webp`)}" alt="" width="40" height="40" draggable="false">`;
  return { url, zoom, degager, cadrerCarte, recentrer, viserQuai, viserBat, centre, allerA, allerIle, ville, carte, deplacer, montrer, viser, zoomer, camera, brancher, icone, vignette, stade, etat, place };
})();
