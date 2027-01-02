// ============================================================
// INFLUENCE : contours des zones sur la carte, fenêtre des titres, des pouvoirs d'île et des événements.
// Règles : section « Influence, titres » de moteur.js ; réglages : influence et gardes dans donnees.js.
// ============================================================
const Zones = (() => {
  const M = Moteur, PAS = 16, COULEURS = { moi: "#5cc8ff", 1: "#e8503a", 2: "#f2a01f", 3: "#a06be0", 4: "#3cc07a", 5: "#e2609f", 6: "#b9c832", 7: "#c97a3c", 8: "#f3efe2", 9: "#4b3a33" };
  const couleur = k => COULEURS[k] || "#999"; let cle = "", garde = [];
  // Frontières lissées : là où l'influence d'un maître dépasse toutes les autres (parcours de grille, puis points reliés)
  function contours(S) { // [{ k, d : tracé en pixels de carte }]
    const m = M.influence(S); if (m.cle === cle) return garde; cle = m.cle;
    const u = CARTE.unite, W = Math.ceil(CARTE.taille[0] / u / PAS) + 3, H = Math.ceil(CARTE.taille[1] / u / PAS) + 3, F = {}, B = {}; // F : influence ; B : sous zéro, distance au bord, pour un tracé rond ; une rangée vide tout autour
    for (const q of m.sources) { if (!(q.r > 0)) continue; const f = F[q.k] ||= new Float32Array(W * H), n = B[q.k] ||= new Float32Array(W * H).fill(-1e9), i0 = Math.max(1, Math.floor((q.x - q.r) / PAS)), i1 = Math.min(W - 2, Math.ceil((q.x + q.r) / PAS) + 2), j0 = Math.max(1, Math.floor((q.y - q.r / 2) / PAS)), j1 = Math.min(H - 2, Math.ceil((q.y + q.r / 2) / PAS) + 2);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot((i - 1) * PAS - q.x, 2 * ((j - 1) * PAS - q.y)); const p = j * W + i, v = q.f * (1 - d / q.r); if (v > 0) f[p] += v; else if (v > n[p]) n[p] = v; } }
    const L = Object.keys(F); garde = [];
    for (const k of L) {
      const g = F[k].map((v, p) => { if (!(v > 0)) return Math.min(-1e-3, B[k][p]); let max = 0; for (const x of L) if (x !== k && F[x][p] > max) max = F[x][p]; return v - max; }), suite = new Map(), points = new Map();
      const point = (id, a, b) => { if (!points.has(id)) { const t = g[a] / (g[a] - g[b]), x = p => p % W - 1, y = p => Math.floor(p / W) - 1; points.set(id, [((x(a) + (x(b) - x(a)) * t) * PAS * u).toFixed(0), ((y(a) + (y(b) - y(a)) * t) * PAS * u).toFixed(0)]); } return id; };
      for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) {
        const a = j * W + i, b = a + 1, c = a + W + 1, d = a + W, n = (g[a] > 0) + 2 * (g[b] > 0) + 4 * (g[c] > 0) + 8 * (g[d] > 0); if (!n || n === 15) continue;
        const h = () => point(2 * a, a, b), dr = () => point(2 * b + 1, b, c), ba = () => point(2 * d, d, c), ga = () => point(2 * a + 1, a, d), lier = (x, y) => suite.set(x(), y());
        ({ 1: () => lier(ga, h), 2: () => lier(h, dr), 3: () => lier(ga, dr), 4: () => lier(dr, ba), 5: () => { lier(ga, h); lier(dr, ba); }, 6: () => lier(h, ba), 7: () => lier(ga, ba), 8: () => lier(ba, ga), 9: () => lier(ba, h), 10: () => { lier(h, dr); lier(ba, ga); }, 11: () => lier(ba, dr), 12: () => lier(dr, ga), 13: () => lier(dr, h), 14: () => lier(h, ga) })[n]();
      }
      let d = ""; while (suite.size) { let p = suite.keys().next().value; const boucle = []; while (suite.has(p)) { const q = suite.get(p); suite.delete(p); boucle.push(points.get(p)); p = q; } const n = boucle.length, mi = i => [(+boucle[i % n][0] + +boucle[(i + 1) % n][0]) / 2, (+boucle[i % n][1] + +boucle[(i + 1) % n][1]) / 2]; if (n > 2) d += "M" + mi(0) + boucle.map((_, i) => "Q" + boucle[(i + 1) % n] + " " + mi(i + 1)).join("") + "Z"; }
      garde.push({ k, d });
    }
    return garde;
  }
  const dessin = S => contours(S).map(({ k, d }) => `<path class="zone-i fixe" d="${d}" fill="${couleur(k)}" stroke="${couleur(k)}"/>`).join("");
  // Colosse de bronze, debout, une torche levée ; (0, 0) : le sol entre ses pieds
  const colosse = petit => `<g class="fixe" transform="scale(${petit ? .8 : 1.15})"><ellipse rx="26" ry="8" fill="#0003"/><path d="M-22 0h15v-6h-15zM7 0h15v-6h-15z" fill="#8c8676" stroke="#3b3126"/><g stroke="#4a2a0c" stroke-width="1.6" stroke-linejoin="round"><path d="M-19-6L-11-44H11L19-6H9L0-34L-9-6Z" fill="#a8672a"/><path d="M-12-44L-14-76Q0-84 14-76L12-44Z" fill="#c98a3c"/><path d="M-14-74L-25-50L-19-47L-9-64Z" fill="#a8672a"/><path d="M13-76L27-100L21-104L7-82Z" fill="#c98a3c"/><path d="M-13-46H13L10-34H-10Z" fill="#8a4f1c"/><circle cy="-88" r="8.500" fill="#d99c4c"/><path d="M-9-91L-12-101L-5-97L0-104L5-97L12-101L9-91Z" fill="#f0c05a"/></g><path d="M20-103Q15-114 24-124Q34-113 28-103Z" fill="#ffb52e" stroke="#c2500c"/></g>`;
  return { couleur, dessin, colosse };
})();

const Influence = X => {
  const D = DONNEES, M = Moteur, U = D.unites, I = D.reglages.influence, V = I.pouvoirs, S = () => X.S, { nb, ech, de, btn, minuterie, plur, compte } = X;
  const nomK = k => k === "moi" ? "Toi" : `Maître ${de(S().cites[k].nom)}`, puce = k => `<i class="puce-i" style="background:${Zones.couleur(k)}"></i>`, ile = i => `Île ${D.iles[i].nom}`, pct = v => Math.round(v * 100) + " %";
  const POUVOIRS = {
    styx: ["Les âmes du Styx", "Tes soldats morts en attaque laissent aussi une âme, à ressusciter contre de la faveur.", "La moitié de tes morts laissent une âme."],
    eole: ["Le vent d'Éole", "Une fois par jour, une attaque que sa victime ne voit pas venir. Sans navire de colons.", "Une attaque invisible tous les deux jours."],
    oracle: ["L'œil de l'Oracle", "Chaque jour, choisis une zone d'influence : tu y vois tous les combats en temps réel pendant 24 h.", `La vision dure ${V.oracle.heures[0]} h.`],
    colosse: ["Le colosse de bronze", `Il garde une de tes villes : défense +${pct(D.gardes.colosse.effet.terre)}. Il marche une fois par jour, et ne revient pas dans une ville avant une semaine. Tes rivaux le voient.`, `Un colosse plus petit : défense +${pct(D.gardes.colosse1.effet.terre)}.`],
    sirenes: ["Le chant des Sirènes", "Tu vois les navires qui composent chaque attaque lancée contre toi.", "Tu vois les types de navires, sans leur nombre."],
  };
  const choix = (k, cle, texte) => `<button data-act="choisir:o-infl:${cle}" ${k === cle ? 'aria-current="page"' : ""}>${texte}</button>`;
  const cadre = (titre, corps, pied = "", cl = "", droite = "") => `<section class="boite-r bloc ${cl}"><header><b>${titre}</b>${droite ? `<span>${droite}</span>` : ""}</header><div class="corps-b">${corps}</div>${pied ? `<footer>${pied}</footer>` : ""}</section>`; // même cadre que bloc, dans interface.js
  const parts = (L, max) => `<div class="parts-i">${L.map(([k, n]) => `<div class="part-i"><span>${puce(k)}${ech(nomK(k))}</span><i class="tube"><i style="width:${(100 * n / max).toFixed(1)}%;background:${Zones.couleur(k)}"></i></i><b>${nb(n)}</b></div>`).join("")}</div>`;
  function commande(cle, niv) { // ce que le joueur peut faire avec son pouvoir
    const s = S(); if (!niv) return "";
    if (cle === "eole") { const t = M.pretVent(s, "moi"); return `<p>${t <= s.t ? `<b class="oui">Prêt.</b> Coche « Portée par Éole » en lançant une attaque contre un joueur.` : `Prochain vent dans <b>${minuterie(0, t)}</b>.`}</p>`; }
    if (cle === "oracle") {
      const O = s.oracle, C = M.conflits(s), t = O && O.deb + V.oracle.delai * 3600; let h = "";
      if (C) h += `<p>${puce(O.k)}Zone observée : <b>${O.k === "moi" ? "la tienne" : ech(nomK(O.k))}</b>, encore ${minuterie(0, O.fin)}.</p>${C.attaques.map(m => `<p class="fait-i"><span>${ech(s.cites[m.de].nom)} attaque ${ech(M.but(s, m).nom)}</span><b>${minuterie(m.dep, m.arr)}</b></p>`).join("")}${C.batailles.map(b => `<p class="fait-i"><span>${ech(b.de)} ${b.gagne ? "a battu" : "a échoué contre"} ${ech(b.vers)}</span><small>${X.moment(b.t)}</small></p>`).join("")}${C.attaques.length + C.batailles.length ? "" : `<p class="note">Aucun combat pour l'instant.</p>`}`;
      if (t > s.t) return h + `<p class="note">Nouveau choix dans ${minuterie(0, t)}.</p>`;
      return h + `<p>Quelle zone veux-tu observer ?</p><div class="rang choix-i">${["moi", ...M.maitres(s)].map(k => `<button class="btn sec" data-act="observer:${k}">${puce(k)}${k === "moi" ? "La mienne" : ech(s.cites[k].nom)}</button>`).join("")}</div>`;
    }
    if (cle === "colosse") {
      const Q = s.colosses.moi, c = Q && s.cites[Q.c], la = c?.joueur && M.colosseSur(s, c);
      return `<p>${la ? `Il garde <b>${ech(c.nom)}</b>.` : "Il attend tes ordres."}${Q && Q.t + V.colosse.delai * 3600 > s.t ? ` Prochain voyage dans <b>${minuterie(0, Q.t + V.colosse.delai * 3600)}</b>.` : ""}</p><div class="rang choix-i">${s.cites.filter(x => x.joueur).map(x => { const r = M.refusColosse(s, x); return `<span data-bulle="${ech(r || "Envoyer le colosse ici")}">${btn("colosse:" + x.id, ech(x.nom), r, "sec")}</span>`; }).join("")}</div>`;
    }
    return "";
  }
  function iles() {
    const s = S(), m = M.influence(s);
    return `<div class="iles-i" data-defile="iles-i">${M.pouvoirs(s).map(({ ile: i, cle, niv }) => { const P = POUVOIRS[cle], roi = s.titres.roi[i], L = Object.entries(m.iles[i]).sort((a, b) => b[1] - a[1]), max = Math.max(I.roi.seuil, L[0]?.[1] || 0);
      return cadre(ile(i), `<div class="texte"><p><b>${P[0]}.</b> ${P[1]}</p>${niv === 1 ? `<p class="oui"><b>Tu es Stratège.</b> ${P[2]}</p>` : niv === 2 ? `<p class="oui"><b>Tu es Roi :</b> ce pouvoir vaut dans toutes tes cités.</p>` : `<p class="petit">Stratège : ${P[2][0].toLowerCase() + P[2].slice(1)}</p>`}${commande(cle, niv)}</div>${L.length ? parts(L.slice(0, 4), max) : ""}`, `<span class="petit">${L.length ? `Il faut ${nb(I.roi.seuil)} d'influence pour être Roi.` : "Personne n'y a encore de ville."}</span>${btn("voirterre:" + i, "Voir l'île", 0, "sec")}`, niv ? "mienne" : "", roi !== undefined ? `${puce(roi)}${roi === "moi" ? "Roi : toi" : `Roi : ${ech(nomK(roi))}`}` : "Sans roi"); }).join("")}</div>`;
  }
  function titres() {
    const s = S(), T = M.titresDe(s, "moi"), m = M.influence(s), chez = +Object.keys(s.maisons).find(i => s.maisons[i] === "moi"), moi = m.iles[chez].moi || 0, rois = T.roi.length, tot = {}; for (const P of m.iles) for (const k in P) tot[k] = (tot[k] || 0) + P[k];
    const carte = (ok, nom, cond, gain, etat, plus = "") => cadre(nom, `<div class="texte"><p>${cond}</p><p class="petit">${gain}</p>${plus}</div>`, "", ok ? "mienne" : "", `${ok ? "✓ " : ""}${etat}`);
    const g = M.refusGuerre(s, "moi");
    return `<div class="iles-i">`
      + carte(T.archonte, "Archonte", `Avoir ${nb(I.archonte.seuil)} d'influence sur ton île de départ.`, `Production +${pct(I.archonte.production)} dans toutes tes cités.`, T.archonte ? "Tu l'es" : `${nb(moi)} sur ${nb(I.archonte.seuil)}`)
      + carte(T.stratege.length, "Stratège", `Tenir ${I.stratege.villes} villes sur une même grande île.`, "Version réduite du pouvoir de l'île.", T.stratege.length ? T.stratege.map(ile).join(", ") : "Pas encore")
      + carte(rois, "Roi", `Être le plus influent d'une grande île, avec au moins ${nb(I.roi.seuil)}.`, `Pouvoir de l'île, et ${I.roi.points} points de victoire chaque jour par île.`, rois ? T.roi.map(ile).join(", ") : "Pas encore")
      + carte(T.hegemon, "Hégémon", `Être Roi de ${I.hegemon.iles} grandes îles, à partir du jour ${I.hegemon.jour}.`, `Peut déclencher la guerre ouverte : tenir ${I.guerre.heures / 24} jours fait gagner la partie.`, T.hegemon ? "Tu l'es" : `${rois} sur ${I.hegemon.iles}`, T.hegemon ? `<div class="rang">${btn("guerre", X.form.guerre ? "Confirmer : seul contre tous" : "Déclencher la guerre ouverte", g)}</div>${g ? `<p class="note">${g}.</p>` : ""}` : "")
      + `</div>` + cadre("Influence totale", parts(Object.entries(tot).sort((a, b) => b[1] - a[1]), Math.max(...Object.values(tot))) + `<div class="texte"><p class="petit">L'influence d'une ville vient de ses bâtiments, et compte double sur une grande île. Un titre se perd dès que sa condition n'est plus remplie. Dans ta zone, les trajets de tes troupes sont ${pct(I.zone.vitesse)} plus rapides et tes villes se défendent ${pct(D.gardes.zone.effet.terre)} mieux.</p></div>`, btn("pref:zones", X.zones() ? "Masquer les zones sur la carte" : "Afficher les zones sur la carte", 0, "sec"));
  }
  function evenements() {
    const s = S(), G = s.guerre, C = M.coalitionsPour(s, "moi"), K = I.coalition;
    const liste = x => x.membres.length ? x.membres.map(k => `<span class="membre-i">${puce(k)}${ech(nomK(k))}</span>`).join("") : "Personne pour l'instant";
    return (s.finPartie ? cadre(s.finPartie.k === "moi" ? "Tu as gagné la partie" : `${ech(nomK(s.finPartie.k))} a gagné la partie`, `<div class="texte"><p>Trois jours de guerre ouverte, seul contre tous.</p></div>`, "", "mienne", X.moment(s.finPartie.t)) : "")
      + (G ? cadre("Guerre ouverte", `<div class="texte"><p>${puce(G.k)}<b>${ech(nomK(G.k))}</b>${G.k === "moi" ? ", tiens" : " doit tenir"} encore <b>${minuterie(G.debut, G.fin)}</b>.</p><p>${G.k === "moi" ? "Garde trois couronnes jusqu'au bout. Une ville battue ne compte plus pendant " + I.ebranle + " h." : "Bats ses villes sur les grandes îles : chacune cesse de compter pendant " + I.ebranle + " h. S'il perd une couronne de trop, la guerre s'arrête."} Les points de combat sont doublés.</p></div>`, "", "alerte-b") : "")
      + C.map(x => { const contre = x.roi === "moi", dedans = x.membres.includes("moi"), r = M.refusCoalition(s, x, "moi");
        return cadre(contre ? `Coalition contre toi, Roi de l'île ${D.iles[x.ile].nom}` : `Contre ${ech(nomK(x.roi)).replace("Maître", "le maître")}, Roi de l'île ${D.iles[x.ile].nom}`, `<div class="texte"><p>${liste(x)}</p><p>${contre ? `Garde ta couronne et tes villes : +${K.tenue} points de victoire et +${K.prime} points de combat si tu tiens.` : `Fais-lui perdre sa couronne ou une ville : +${K.victoire} points de victoire et +${K.prime} points de combat. Une ville battue ne compte plus pendant ${I.ebranle} h.`}</p>${dedans ? `<p class="oui"><b>Tu en fais partie : tes points de combat contre lui sont doublés.</b></p>` : ""}</div>`,
          contre ? "" : (dedans ? "" : btn("coalition:" + x.id, x.debut === null ? "Lancer la coalition" : "Rejoindre la coalition", r)) + btn("voirterre:" + x.ile, "Voir l'île", 0, "sec"), contre ? "alerte-b" : "", x.debut === null ? `Appel : encore ${minuterie(0, x.ouvert)}` : `Fin dans ${minuterie(x.debut, x.fin)}`); }).join("")
      + cadre("Coalitions et guerre ouverte", `<div class="texte">${G || C.length ? "" : `<p><b>Aucun événement en cours.</b></p>`}<p>Quand un joueur devient Roi, les autres ont ${K.appel} h pour se liguer contre lui, pendant ${K.heures / 24} jours. Il est ensuite tranquille une semaine.</p><p class="petit">Coalitions et guerre ouverte continuent quand le jeu est fermé.</p></div>`);
  }
  const ici = () => X.form["o-infl"] || "iles", page = () => ({ iles, titres, ev: evenements }[ici()]());
  const onglets = () => { const k = ici(), n = M.coalitionsPour(S(), "moi").length + (S().guerre ? 1 : 0); return choix(k, "iles", "Îles") + choix(k, "titres", "Titres") + choix(k, "ev", `Événements${n ? ` (${n})` : ""}`); };
  const pageFin = () => { const F = S().finPartie, moi = F?.k === "moi", L = ["moi", ...M.maitres(S())].map(k => [k, S().concours.victoire[k] || 0]).sort((a, b) => b[1] - a[1]); return F ? cadre(moi ? "Tu as uni l'archipel" : `${ech(nomK(F.k))} a uni l'archipel`, `<div class="texte"><p>${moi ? "Seul contre tous, tu as tenu trois jours. La partie est à toi." : "Personne n'a pu faire tomber l'Hégémon en trois jours."}</p></div>${L.map(([k, n], i) => `<div class="lg ${k === "moi" ? "fort" : ""}"><span>${i + 1}. ${puce(k)}${ech(nomK(k))}</span><b>${nb(n)} points de victoire</b></div>`).join("")}<div class="texte"><p class="petit">Tu peux continuer à jouer dans ce monde, ou en commencer un autre dans les Réglages.</p></div>`, btn("fermer", "Continuer") + btn("page:essais", "Réglages", 0, "sec")) : ""; };
  function navires(m) { // Sirènes : ligne ajoutée à une attaque reçue
    const f = M.flotteVue(S(), m); if (!f) return ""; const L = compte(f.navires); return `<br><small class="sirenes">Les Sirènes : ${L.length ? L.map(([u, n]) => f.nombres ? `${nb(n)} ${plur(u, n)}` : plur(u, 2).toLowerCase()).join(", ") : "aucun navire, ils viennent à pied"}</small>`;
  }
  function caseVent(c, ref, us) { // case « Portée par Éole » du panneau d'attaque
    if (!/^\d+$/.test(ref) || S().cites[+ref].pnj || !M.pouvoir(S(), "moi", "eole")) return ""; const r = M.refusVent(S(), c, ref, us, "attaque"), t = M.pretVent(S(), "moi"), mis = !!X.form["a-vent"];
    return `<label class="percee" data-bulle="Sa victime ne la voit pas avant le combat. Sans navire de colons."><button class="coche" role="checkbox" aria-checked="${mis}" aria-label="Attaque portée par Éole, invisible" data-act="bascule:a-vent" ${t > S().t && !mis ? "disabled" : ""}>${mis ? X.pic("t_ok") : ""}</button>Portée par Éole, invisible${t > S().t ? ` : dans ${minuterie(0, t)}` : ""}</label>${mis && r ? `<p class="non">${r}</p>` : ""}`;
  }
  function villeI(x) { // lignes du panneau d'une cité
    const n = M.colosseSur(S(), x), z = M.zoneEn(S(), M.position(x)), f = M.influence(S()).forces[x.id];
    return [["Influence", x.ebranle > S().t ? `aucune, ébranlée encore ${minuterie(0, x.ebranle)}` : nb(f)], ["Zone", z === null ? "aucune" : `${puce(z)}${ech(nomK(z))}`], n && ["Garde", `${n === 2 ? "colosse" : "petit colosse"}, défense +${pct(D.gardes[n === 2 ? "colosse" : "colosse1"].effet.terre)}`]];
  }
  function bandeau() { // rappels au-dessus de la carte
    const s = S(), G = s.guerre, x = M.coalitionsPour(s, "moi"), contre = x.find(q => q.roi === "moi" && q.debut !== null), dedans = x.find(q => q.membres.includes("moi")), appel = x.find(q => q.roi !== "moi" && !q.membres.includes("moi"));
    const b = (cl, t) => `<button class="${cl}" data-act="evenements"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 19L2 7L8 12L12 4L16 12L22 7L21 19Z" fill="#f0c05a" stroke="#5a3a0c" stroke-width="1.4"/></svg><span>${t}</span></button>`;
    return G ? b(G.k === "moi" ? "alerte" : "", `Guerre ouverte : ${minuterie(0, G.fin)}`) : contre ? b("alerte", `Coalition contre toi : ${minuterie(0, contre.fin)}`) : dedans ? b("", `Ta coalition : ${minuterie(0, dedans.fin)}`) : appel ? b("", `Se liguer contre un roi : ${minuterie(0, appel.ouvert)}`) : "";
  }
  return { page, onglets, pageFin, navires, caseVent, villeI, bandeau, nomK };
};
