// ============================================================
// FENÊTRES DES BÂTIMENTS : une fonction par bâtiment, toutes sur une toile de 768 x 474.
// Les cadres, textures et croquis viennent de images/interface/.
// ============================================================
const Fenetres = X => {
  const D = DONNEES, M = Moteur, G = Dessins, U = D.unites, B = D.batiments, T = D.recherches, R = D.reglages;
  const { cite, nb, ech, de, duree, btn, cout, num, ic, pic, plur, compte, minuterie, statsUnite, EFFETS } = X;
  const NOMS = { b: "Bois", p: "Pierre", a: "Pièces d'argent" }, pct = v => `${Math.round(v * 100)} %`;
  const S = () => X.S, sel = (k, d) => X.form[k] ?? d;
  const icone = b => B[b] ? Scene.url(`icones/bat_${b}.webp`) : Scene.url(`interface/bat_${b}.webp`);
  const coutU = (u, q = 1) => { const c = cite(), p = U[u].pop * q; const f = (U[u].faveur || 0) * q; return cout(c, M.coutUnite(S(), c, u).map(a => a * q), M.tempsUnite(S(), c, u) * q).replace(/<\/div>$/, `${f ? `<span class="fav ${f > M.faveur(S(), c) ? "non" : ""}">${pic("i_eclair")}${nb(f)}</span>` : ""}<span class="${p > M.popLibre(S(), c) ? "non" : ""}">${ic("pop")}${nb(p)}</span></div>`); };
  const prixTech = t => cout(cite(), t.cout, t.min * 60 / R.vitesseMonde);
  const hms = s => { s = Math.max(0, Math.ceil(s)); return [s / 3600, s % 3600 / 60, s % 60].map(v => String(Math.floor(v)).padStart(2, "0")).join(":"); };
  const quand = t => { const h = M.heure(t); return `jour ${M.jour(t)} à ${String(Math.floor(h)).padStart(2, "0")}:${String(Math.floor(h * 60 % 60)).padStart(2, "0")} h`; };

  // ---------- Pièces communes ----------
  const pos = (x, y, w, h) => `left:${x}px;top:${y}px;width:${w}px;${h ? `height:${h}px` : ""}`;
  const cadre = (place, titre, corps, pied, cl = "") => `<section class="cadre ${cl}" style="${pos(...place)}">${titre ? `<h4>${titre}</h4>` : ""}<div class="corps">${corps}</div>${pied === undefined ? "" : `<footer>${pied}</footer>`}</section>`;
  const lignes = L => L.filter(Boolean).map(([a, b, cl]) => `<p class="lg ${cl || ""}"><span>${a}</span><b>${b ?? ""}</b></p>`).join("");
  const croquis = b => `<i class="croquis" style="background-image:var(--g-croquis_${b})"></i>`;
  // Curseur et champ liés : ils écrivent tous deux dans form[id]
  const curseur = (id, max, nom) => { const v = Math.min(max, num(id)); return `<div class="curseur"><button class="pas" data-act="max:${id}:0" aria-label="Zéro">0</button><input type="range" id="g-${id}" class="vif" min="0" max="${max}" value="${v}" ${max ? "" : "disabled"} aria-label="${ech(nom)}" style="--p:${max ? v / max * 100 : 0}%"><button class="pas" data-act="max:${id}:${max}" data-bulle="Maximum">${nb(max)}</button><input id="${id}" class="vif" inputmode="numeric" autocomplete="off" aria-label="${ech(nom)}" placeholder="0" value="${ech(X.form[id] ?? "")}"></div>`; };
  const remise = (b, r) => `<button class="remise" data-act="remise:${b}" ${r && r !== "Pas assez d'or" ? "disabled" : ""} data-fiche="remise:${b}" aria-label="Payer ${R.remise.or} or pour 25 % de ressources en moins">-${Math.round(R.remise.taux * 100)} %</button>`;
  const agrandir = b => { // pied des fenêtres : amélioration sans repasser par le Sénat
    const c = cite(), n = M.prochainNiveau(c, b); if (n > B[b].max) return `<span class="petit">Niveau maximal atteint</span>`;
    const r = M.refusBatiment(S(), c, b), q = M.refusBatiment(S(), c, b, true);
    return `<span data-fiche="bat:${b}" class="porte">${btn("construire:" + b, n > 1 ? `Améliorer niv. ${n}` : "Construire", r)}</span>${remise(b, q)}${r ? `<span class="petit">${r}</span>` : ""}`;
  };
  function negociant(place) {
    const N = R.negociant, a = M.negociantActif(S());
    return cadre(place, "", `<i class="tete-neg"></i><div><p><i class="pic" style="width:22px;height:17px;background-image:var(--g-r_tout)"></i> <b>+${Math.round(N.bonus * 100)} % de production de ressources</b></p>${a ? `<p class="petit">Encore ${minuterie(0, S().negociantFin)}</p>` : `<span data-bulle="${N.or} or gagné en jeu, pour ${N.jours} jours de jeu">${btn("negociant", `Activer <i class="piece"></i>`)}</span>`}</div>`, undefined, "neg");
  }
  function fiche(k) { // infobulle détaillée
    const [g, b] = k.split(":"), c = cite();
    if (g === "futur") return `<b>${ech(FUTURS[b])}</b><br>N'existe pas encore dans le jeu.`;
    if (g === "sort") { const s = D.sorts[b]; return `<div class="fiche-u sortf">${G.sort(b)}<div><b>${s.nom}</b><br>${s.texte}</div></div><div>${quandSort(b)}</div><div class="cout">${prixSort(b, 1)}</div>`; }
    if (g === "tech") { const t = T[b], r = M.refusRecherche(S(), c, b); return `<b>${t.nom}</b><br>${t.texte}<br>Académie niveau ${t.aca}${c.tech.includes(b) ? "" : `${prixTech(t)}<span>ou ${R.savoirParRecherche} ${G.savoir()} point de savoir, même durée</span><br>`}${r ? `<span class="non">${r}</span>` : ""}`; }
    if (g === "armee") { const a = M.armee(S(), c)[b] || { ville: 0, formation: 0, dehors: 0 }; return `<b>${U[b].nom}</b><br>${U[b].texte}${statsUnite(b)}<div>En ville : <b>${nb(a.ville)}</b></div>${a.formation ? `<div>En formation : <b>${nb(a.formation)}</b></div>` : ""}${a.dehors ? `<div>Hors de la ville : <b>${nb(a.dehors)}</b></div>` : ""}<div>Population occupée : <b>${nb((a.ville + a.formation + a.dehors) * U[b].pop)}</b></div>`; }
    if (g === "combat") return `<div class="fiche-u">${G.portrait(b)}<div><b>${U[b].nom}</b><br>${U[b].texte}</div></div>${statsUnite(b)}${U[b].faveur ? `<div class="cout"><span class="fav">${pic("i_eclair")}${U[b].faveur} faveur</span></div><div>${U[b].dieu === "tous" ? "Accordé par toutes les divinités" : "Accordé par " + D.dieux[U[b].dieu]}</div>` : ""}`;
    if (g === "unite") return `<b>${U[b].nom}</b><br>${U[b].texte}${coutU(b)}${M.verrouUnite(S(), c, b) ? `<span class="non">${M.verrouUnite(S(), c, b)}</span>` : ""}`;
    const n = M.prochainNiveau(c, b), m = g === "remise"; if (n > B[b].max) return `<b>${B[b].nom}</b><br>Niveau maximal atteint.`;
    const pop = M.popBat(b, n) - M.popBat(b, n - 1), r = M.refusBatiment(S(), c, b, m), a = EFFETS[b](n - 1), z = EFFETS[b](n);
    return `<b>${B[b].nom}, niveau ${n}</b><br>${m ? `Réduit le coût en ressources de ${Math.round(R.remise.taux * 100)} % contre ${R.remise.or} or. L'or n'est pas rendu si tu annules le chantier.` : B[b].texte}${cout(c, M.coutChantier(b, n, m, c), M.tempsBat(c, b, n)).replace("</div>", pop ? `<span class="${pop > M.popLibre(S(), c) ? "non" : ""}">${ic("pop")}${pop}</span></div>` : "</div>")}${z.map((e, i) => `<div>${e[0]} : ${a[i][1]} → <b>${e[1]}</b></div>`).join("")}${r ? `<div class="non">${r}</div>` : ""}`;
  }

  // ---------- Sénat ----------
  const FUTURS = { theatre: "Théâtre", thermes: "Thermes", bibliotheque: "Bibliothèque", phare: "Phare", tour: "Tour", statue: "Statue divine", oracle: "Oracle", boutique: "Boutique du marchand" };
  function tuile(b, x, y) {
    const c = cite(), p = pos(x, y, 172, 60);
    if (!B[b]) return `<div class="tuile" style="${p}" data-fiche="futur:${b}"><i style="background-image:url('${icone(b)}')"><b>0</b></i><span class="nomt">${FUTURS[b]}</span><button class="remise" disabled>-25 %</button>${btn("", "Impossible", 1)}</div>`;
    const n = M.prochainNiveau(c, b), r = M.refusBatiment(S(), c, b), q = M.refusBatiment(S(), c, b, true), fini = n > B[b].max;
    return `<div class="tuile" style="${p}" data-fiche="bat:${b}"><i style="background-image:url('${icone(b)}')"><b>${c.niv[b]}</b></i><button class="nomt" ${b === "conseil" ? "disabled" : `data-act="ouvrir:${b}"`}>${B[b].nom}</button>${remise(b, q)}${btn("construire:" + b, fini ? "Niveau maximal" : r ? "Impossible" : n > 1 ? `Améliorer niv. ${n}` : "Construire", r)}</div>`;
  }
  const speciaux = (L, x) => `<div class="speciaux" style="${pos(x, 297, 168, 58)}">${L.map(b => `<div data-fiche="futur:${b}"><i style="background-image:url('${icone(b)}')"></i><button class="remise" disabled>-25 %</button></div>`).join("")}</div>`;
  function fleches() { // du Sénat vers les quatre colonnes, puis d'une rangée à l'autre
    const tete = x => `L${x + 7} 42H${x + 12}L${x} 55L${x - 12} 42H${x - 7}`, g = `M274 14V27H232${tete(225)}V27H142${tete(135)}V14Z`, d = `M455 14V27H498${tete(505).replace(/L(\S+) 42H(\S+)L(\S+) 55L(\S+) 42H(\S+)/, "L498 42H493L505 55L517 42H512")}V27H588L588 42H583L595 55L607 42H602V14Z`;
    return `<svg class="fleches" width="768" height="300" viewBox="0 0 768 300" aria-hidden="true"><defs><pattern id="f-terre" width="400" height="260" patternUnits="userSpaceOnUse"><image href="${Scene.url("interface/terre.webp")}" width="400" height="260"/></pattern></defs>${[g, d].map(p => `<path d="${p}" fill="url(#f-terre)" stroke="#5d3f12" stroke-width="3.4"/><path d="${p}" fill="url(#f-terre)" stroke="#d5a03c" stroke-width="1.4"/>`).join("")}${[130, 207, 284].map(y => [135, 225, 505, 595].map(x => `<path d="M${x - 10} ${y}H${x + 10}L${x} ${y + 9}Z" fill="#3a2f20" stroke="#8a6424" stroke-width="1.5"/>`).join("")).join("")}</svg>`;
  }
  function file() {
    const c = cite(), max = M.placesFile(S(), c), n = Math.max(max, c.file.length), adm = M.adminActif(S()), A = R.administrateur, W = adm ? 560 : 210, pas = Math.min(99, W / n);
    const cases = Array.from({ length: n }, (_, i) => { const f = c.file[i], x = Math.round(12 + pas * (i + .5) - 20); return f
      ? `<div class="chantier suivi" style="left:${x}px"><button data-act="ouvrir:${f.b}" data-bulle="${B[f.b].nom}, niveau ${f.n}" aria-label="${B[f.b].nom}, niveau ${f.n}"><img src="${icone(f.b)}" alt=""><b>${f.n}</b></button><button class="annuler" data-act="annuler:${i}" data-bulle="Annuler et récupérer les ressources" aria-label="Annuler ${B[f.b].nom}">×</button>${i ? `<small>${duree(f.fin - f.deb)}</small>` : minuterie(f.deb, f.fin)}</div>` : `<i class="libre" style="left:${x}px"></i>`; }).join("");
    return `<h3 class="titrefile" style="${pos(0, 374, 500)}">File de construction (${c.file.length} /${max})</h3>` + cadre([0, 396, adm ? 768 : 517, 64], "", cases + (adm ? `<div class="adm" style="left:590px"><button class="tete-admin" data-act="page:conseillers" aria-label="Administrateur"></button><p>Encore<br><b>${minuterie(0, S().adminFin)}</b></p></div>`
      : `<div class="adm" style="left:221px"><button class="tete-admin" data-act="page:conseillers" aria-label="Administrateur"></button><div><p>Activez l'administrateur pendant ${A.jours} jours et débloquez ${R.fileAdministrateur} emplacements</p>${btn("activer", `Activer pour ${A.or} <i class="piece"></i>`)}</div></div>`), undefined, "file");
  }
  const senat = () => fleches() + tuile("conseil", 278, 0) + [["scierie", "ferme", "carriere", "entrepot"], ["mine", "caserne", "temple", "marche"], ["port", "academie", "muraille", "cachette"]].map((L, j) => L.map((b, i) => tuile(b, i * 185, 66 + j * 77)).join("")).join("")
    + speciaux(["theatre", "thermes", "bibliotheque", "phare"], 96) + speciaux(["tour", "statue", "oracle", "boutique"], 466) + file();

  // ---------- Entrepôt ----------
  function entrepot() {
    const c = cite(), n = c.niv.entrepot, cap = M.capaciteDe(c), plus = cap - M.capacite(n), g = M.protege(c.niv), suiv = M.prochainNiveau(c, "entrepot");
    const barre = (r, i) => { const v = c.res[r], h = M.production(S(), c, r), s = v >= cap ? 0 : (cap - v) / h * 3600;
      return `<div class="stock" style="${pos(0, 4 + i * 79, 322, 74)}"><i class="boite-res"><i style="background-image:var(--g-g_${r})"></i></i><div class="nomstock">${NOMS[r]} (${nb(v)} / ${nb(cap)})</div><div class="fondstock"><i class="plein" style="width:${v / cap * 100}%;background-image:var(--g-jauge_${r})"></i><i class="repere" style="left:${Math.min(100, g / cap * 100)}%" data-bulle="À l'abri du pillage : ${nb(g)}"></i><b>${s ? hms(s) : "Plein"}</b></div><p>${s ? `Rempli au plus tôt le ${quand(S().t + s)}` : "L'entrepôt est plein : la production est perdue."}</p></div>`; };
    return croquis("entrepot") + M.RES.map(barre).join("") + negociant([0, 244, 394, 68])
      + cadre([336, 4, 428], "Entrepôt", lignes([[`Capacité de stockage actuelle : ${nb(cap)} par ressource`], [`Quantité dans la grotte : ${nb(g)} par ressource`], suiv <= B.entrepot.max && [`Capacité de stockage au niveau ${suiv} : ${nb(M.capacite(suiv) + plus)} par ressource`], suiv <= B.entrepot.max && [`Capacité de la grotte au niveau ${suiv} : ${nb(M.protege({ ...c.niv, entrepot: suiv }))} par ressource`]]), agrandir("entrepot"));
  }

  // ---------- Ferme ----------
  function ferme() {
    const c = cite(), n = c.niv.ferme, d = M.detailPop(S(), c), suiv = M.prochainNiveau(c, "ferme"), L = R.milice;
    return croquis("ferme") + cadre([0, 4, 366], "Ferme", lignes([[`Niveau ${n}`], ["Population actuelle :", nb(M.popUtilisee(S(), c))], ["Population maximale actuelle :", nb(M.popMax(c))], M.sait(c, "charrue") && [`Dont recherche ${T.charrue.nom} :`, "+" + nb(D.effetsRecherche.population)], suiv <= B.ferme.max && [`Augmentation de la population au niveau ${suiv} :`, nb(M.popFerme(suiv) - M.popFerme(suiv - 1))],
      ["Dans l'armée :", nb(d.armee)], ["Dans les bâtiments :", nb(d.batiments)], ["Dans l'armée (en recrutement) :", nb(d.recrutement)], ["Dans les bâtiments (en construction) :", nb(d.chantiers)]]), agrandir("ferme"))
      + cadre([384, 4, 380], "Milice", `<div class="texte"><p>En temps de guerre, il peut s'avérer nécessaire de fournir des armes à tous les habitants de votre ville afin de repousser les attaques ennemies.</p><p>Cela a les effets suivants :</p><ul><li>Votre production de ressources diminue de ${pct(1 - L.malusProduction)}.</li><li>Vous recevez ${L.parNiveau} miliciens (${L.parNiveau * D.effetsRecherche.milice} avec la recherche : ${T.garde.nom}) par niveau de ferme jusqu'au niveau ${L.niveauMax}.</li><li>Vos habitants reprendront le travail au bout de ${L.heures} heures.</li></ul></div>`,
        c.miliceFin ? `<b>${nb(c.unites.milice)} miliciens</b><span class="petit">encore ${minuterie(0, c.miliceFin)}</span>` : `<span data-bulle="${nb(M.miliciens(c))} miliciens">${btn("milice", "Lever", 0, "long")}</span>`);
  }

  // ---------- Scierie, carrière, mine ----------
  function production(b, r) {
    const c = cite(), n = c.niv[b], base = M.prodNiveau(n), neg = M.negociantActif(S()), tot = M.production(S(), c, r), suiv = M.prochainNiveau(c, b), k = tot / base;
    const v0 = Math.max(1, Math.min(n - 2, B[b].max - 9)), L = Array.from({ length: 10 }, (_, i) => v0 + i).filter(x => x <= B[b].max), haut = M.prodNiveau(L.at(-1));
    return croquis(b) + cadre([0, 4, 366], B[b].nom, lignes([[`Niveau ${n}`], ["Production de base :", `${nb(base)} / h`], ["Négociant :", neg ? `+${Math.round(R.negociant.bonus * 100)} %` : "inactif", neg ? "" : "gris"], M.bonusIle(c).production && [`Île ${D.iles[c.ile].nom} :`, `+${pct(M.bonusIle(c).production)}`], M.productionObjets(c, r) && ["Objet de l'inventaire :", `+${pct(M.productionObjets(c, r))}`], c.miliceFin && ["Milice levée :", `-${pct(1 - R.milice.malusProduction)}`, "mauvais"], ["Production actuelle :", `${nb(tot)} / h`, "fort"], ["Par jour :", nb(tot * 24)], suiv <= B[b].max && [`Production au niveau ${suiv} :`, `${nb(M.prodNiveau(suiv) * k)} / h`]]), agrandir(b))
      + cadre([384, 4, 380], `${NOMS[r]} par heure et par niveau`, L.map(x => `<p class="lg niv-l ${x === n ? "fort" : ""}"><span>${x}</span><i class="tube"><i style="width:${M.prodNiveau(x) / haut * 100}%;background-image:var(--g-jauge_${r})"></i></i><b>${nb(M.prodNiveau(x) * k)}</b></p>`).join("")) + negociant([0, 316, 394, 68]);
  }

  // ---------- Caserne et port ----------
  // Disposition de la Caserne de Grepolis (capture de Matthieu) : onglets d'unités, réglage de la quantité, coût, caractéristiques, file, conseiller.
  const icu = (n, nom) => `<img class="icu" src="${Scene.url(`unites/ic_${n}.webp`)}" alt="${nom}" data-bulle="${nom}" draggable="false">`;
  const VERS = { c: "les armes contondantes", t: "les armes tranchantes", j: "les projectiles" };
  function roleUnite(x) { // d'après l'attaque et la défense moyenne
    const d = x.mer ? x.defMer : (x.def.c + x.def.t + x.def.j) / 3; if (x.places) return ["places", "Transport de troupes"]; if (!x.att && !d) return ["def_mer", x.sacrifice ? "Unité de défense" : "Unité de colonisation"];
    return x.att > 2 * d ? [x.mer ? "att_mer" : "att_" + x.type, "Unité d'attaque"] : x.att < d * .75 ? [x.mer ? "def_mer" : "bouclier", "Unité de défense"] : [x.mer ? "att_mer" : "att_" + x.type, "Unité d'attaque et de défense"];
  }
  function recrutement(b) {
    const c = cite(), L = Object.keys(U).filter(u => U[u].lieu === b && (!U[u].dieu || U[u].dieu === "tous" || U[u].dieu === c.dieu || c.unites[u] > 0)), k = "sel-" + b, u = L.includes(sel(k)) ? sel(k) : L.find(x => !M.verrouUnite(S(), c, x)) || L[0], x = U[u], v = M.verrouUnite(S(), c, u), maxi = w => M.verrouUnite(S(), c, w) ? 0 : M.maxRecrues(S(), c, w), max = maxi(u), id = "r-" + u, O = c.forme.filter(f => U[f.u].lieu === b);
    const nav = b === "port", A = M.armee(S(), c), F = X.form, reduit = sel("rep-" + b, "") === "1";
    if (F[id] === undefined || F[id] === F["auto-" + u]) F[id] = F["auto-" + u] = String(max); // comme dans Grepolis, le maximum est proposé tant que le joueur n'a rien choisi
    const q = Math.min(max, num(id)), prix = M.coutUnite(S(), c, u), temps = M.tempsUnite(S(), c, u), lib = M.popLibre(S(), c), fav = x.faveur || 0;
    const total = (n, a, trop, ecrit = nb) => `<td class="vif${trop ? " non" : ""}"><b>${ecrit(a * n)}</b> (${ecrit(a)})</td>`, n = Math.max(1, q), role = roleUnite(x);
    const ligneR = (r, i) => `<th>${icu(r, NOMS[r])}</th>${total(n, prix[i], prix[i] * n > c.res[r])}`;
    const cl = [`<th>${icu("faveur", "Faveur divine")}</th>${total(n, fav, fav * n > M.faveur(S(), c))}`, `<th>${icu("pop", "Population")}</th>${total(n, x.pop, x.pop * n > lib)}`, `<th>${icu("temps", nav ? "Durée de construction" : "Durée de formation")}</th>${total(n, temps, false, hms)}`];
    const val = (ic2, nom, t) => `<th>${icu(ic2, nom)}</th><td><b>${t}</b></td>`;
    const infos = x.mer ? [[val("att_mer", "Attaque navale", nb(x.att)), val("def_mer", "Défense navale", nb(x.defMer))], [val("vitesse", "Vitesse", x.vit * R.vitesseUnites), x.places ? val("places", "Places à bord", x.places) : "<th></th><td></td>"]]
      : [[val("att_" + x.type, `Attaque (${D.types[x.type].toLowerCase()})`, nb(x.att)), val("def_c", "Défense contre " + VERS.c, nb(x.def.c))], [val("vitesse", x.vol ? "Vitesse (vole)" : "Vitesse", x.vit * R.vitesseUnites), val("def_t", "Défense contre " + VERS.t, nb(x.def.t))], [val("butin", "Butin", nb(x.butin)), val("def_j", "Défense contre " + VERS.j, nb(x.def.j))]];
    const somme = w => { const a = A[w]; return a ? a.ville + a.dehors : c.unites[w] || 0; };
    return croquis(b)
      + `<div class="onglets-u ${reduit ? "reduit" : ""}">${L.map(w => `<button class="${M.verrouUnite(S(), c, w) ? "verrou" : ""}" data-act="choisir:${k}:${w}" data-fiche="unite:${w}" ${w === u ? 'aria-current="true"' : ""} aria-label="${U[w].nom}"><small data-bulle="En tout, avec les troupes hors de la ville">${nb(somme(w))}</small><span>${G.portrait(w)}<b>${nb(c.unites[w] || 0)}</b></span><small>+${nb(maxi(w))}</small></button>`).join("")}<button class="replier" data-act="choisir:rep-${b}:${reduit ? 0 : 1}" data-bulle="${reduit ? "Montrer les totaux" : "Cacher les totaux"}" aria-label="${reduit ? "Montrer les totaux" : "Cacher les totaux"}">${reduit ? "+" : "–"}</button></div>`
      + `<section class="fiche-r"><div class="col-r"><h4>${x.nom}<span>${icu(role[0], role[1])}${nav ? "" : icu("casque", "Unité terrestre")}</span></h4>
        <div class="regle"><div class="port ${v ? "verrou" : ""}" data-fiche="unite:${u}">${G.portrait(u)}</div><div class="commande">${v ? `<p>${v}${/culturel/.test(v) ? `<br><button class="lien" data-act="culture">Voir la culture</button>` : ""}</p>` : !max ? `<p>${M.limiteRecrues(S(), c, u) || "Impossible pour l'instant"}</p>` : `<button class="borne" data-act="max:${id}:0" aria-label="Zéro">0</button><button class="borne" data-act="max:${id}:${max}" data-bulle="Maximum">${nb(max)}</button><div class="glisse"><button class="fl" data-act="pas:${id}:-1:${max}" aria-label="Un de moins">${pic("fl_g")}</button><input type="range" id="g-${id}" class="vif" min="0" max="${max}" value="${q}" aria-label="Nombre de ${ech(x.nom)}" style="--p:${q / max * 100}%"><button class="fl" data-act="pas:${id}:1:${max}" aria-label="Un de plus">${pic("fl_d")}</button></div><input id="${id}" class="vif" inputmode="numeric" autocomplete="off" aria-label="Nombre de ${ech(x.nom)}" value="${ech(F[id])}"><button class="valider vif" data-act="recruter:${u}" ${q ? "" : "disabled"} data-bulle="${nav ? "Construire" : "Former"}" aria-label="${nav ? "Construire" : "Former"}">${pic("t_ok")}</button>`}</div></div></div>
        <div class="col-c"><h4>Coût</h4><table>${["b", "p", "a"].map((r, i) => `<tr>${ligneR(r, i)}${cl[i]}</tr>`).join("")}</table></div>
        <div class="col-i"><h4>Informations de l'unité</h4><table>${infos.map(l => `<tr>${l.join("")}</tr>`).join("")}</table></div></section>`
      + `<h3 class="titrefile" style="${pos(16, 246, 400)}">${nav ? "En construction" : "En formation"} (${O.length}/${R.fileRecrutement})</h3>`
      + (O.length ? cadre([0, 268, 712, 82], "", O.map((f, i) => `<div class="chantier ordre" style="left:${12 + i * 99}px"><span class="vign" data-bulle="${f.reste} ${plur(f.u, f.reste)}">${G.portrait(f.u)}<b>${f.reste}</b></span><button class="annuler" data-act="annulerForme:${c.forme.indexOf(f)}" data-bulle="Annuler et récupérer les ressources" aria-label="Annuler ${U[f.u].nom}">×</button>${f.proch !== null ? minuterie(f.proch - f.chaque, f.proch + (f.reste - 1) * f.chaque) : `<small>${duree(f.reste * f.chaque)}</small>`}</div>`).join(""), undefined, "file") : `<p class="vide-r" style="${pos(16, 265, 400)}">${nav ? "Pas de navires dans la file de construction" : "Pas d'unités dans la file de recrutement"}</p>`)
      + (nav ? "" : cadre([0, 372, 500, 68], "", `<i class="tete-com" style="background-image:url('${Scene.url("unites/commandant.webp")}')"></i><div><p>Le <b class="nom-c">commandant</b> augmentera la force de tes troupes.</p><span data-bulle="Le commandant n'existe pas encore dans le jeu">${btn("", "Bientôt", 1)}</span></div>`, undefined, "neg com"))
      + cadre(nav ? [0, 372, 500, 68] : [512, 372, 252, 68], "", `<p class="lg"><span>${B[b].nom}, niveau ${c.niv[b]}</span><b>${nav ? "Construction" : "Formation"} : ${pct(M.partNiveau(D.partFormation, c.niv[b]) * (M.bonusIle(c).formation || 1) / (M.elan(S(), c) ? 1 + D.tutoriel.bonus.formation : 1))}</b></p>`, agrandir(b), "serre");
  }

  // ---------- Académie ----------
  const uniteDe = t => Object.keys(U).find(x => U[x].tech === t);
  const imageTech = t => `<img class="im-tech" src="${Scene.url(`recherches/${t}.webp`)}" alt="">`;
  function academie() {
    const c = cite(), n = c.niv.academie, N = [...new Set(Object.values(T).map(t => t.aca))].sort((a, b) => a - b), pas = 764 / N.length;
    const refusTout = t => M.refusRecherche(S(), c, t) && M.refusRecherche(S(), c, t, true); // ouverte dès qu'une des deux façons de payer convient
    const choix = T[sel("sel-tech")] ? sel("sel-tech") : c.etude?.id || Object.keys(T).find(t => !refusTout(t)) || Object.keys(T).find(t => !c.tech.includes(t) && !T[t].attente) || "fronde";
    const t = T[choix], r = M.refusRecherche(S(), c, choix), fait = c.tech.includes(choix), rs = M.refusRecherche(S(), c, choix, true), ec = c.etude?.id === choix, pris = N.filter(x => x <= n).length;
    const suivant = N[pris], avance = pris ? (pris - 1 + (suivant ? (n - N[pris - 1]) / (suivant - N[pris - 1]) : 1)) * pas + pas / 2 : 0, large = suivant ? avance : 764; // la barre suit le niveau exact, entre deux paliers
    const bouton = x => { const f = c.tech.includes(x), q = refusTout(x), etat = f ? "fait" : !q ? "ouverte" : c.etude?.id === x ? "encours" : "fermee"; return `<button class="tech ${etat}" data-act="choisir:sel-tech:${x}" data-fiche="tech:${x}" aria-label="${T[x].nom}" ${x === choix ? 'aria-current="true"' : ""}>${imageTech(x)}${f ? pic("t_ok") : !q ? pic("t_fleche") : ""}</button>`; };
    const pied = fait ? `<b class="oui">Étudiée</b>`
      : ec ? `<span>Étude en cours : ${minuterie(c.etude.deb, c.etude.fin)}</span>` : `${btn("etudier:" + choix, "Rechercher", r)}${btn("etudier:" + choix + ":savoir", `Utiliser ${R.savoirParRecherche} point ${G.savoir()}`, rs, "sav")}${r ? `<span class="petit">${r}</span>` : ""}`;
    return croquis("academie") + `<div class="echelle" style="${pos(0, 4, 764, 24)}"><i style="width:${large}px"></i>${N.map((x, i) => `<b class="${x <= n ? "atteint" : ""}" style="left:${i * pas}px;width:${pas}px">${x}</b>`).join("")}</div>`
      + N.map((x, i) => `<div class="colonne ${x <= n ? "" : "haute"}" style="${pos(Math.round(i * pas) + 2, 32, Math.round(pas) - 4, 202)}">${Object.keys(T).filter(k => T[k].aca === x).map(bouton).join("")}</div>`).join("")
      + cadre([0, 240, 490, 146], t.nom, `<div class="unite-f"><div class="port carre">${imageTech(choix)}</div><div><p>${t.texte}</p><p class="petit">Académie niveau ${t.aca}</p>${prixTech(t)}</div></div>`, pied, "aca-d")
      + cadre([504, 240, 260, 146], "Académie", lignes([[`Niveau ${n}`], [`${G.savoir()} Points de savoir :`, nb(S().savoir)], ["Recherches étudiées :", `${c.tech.length} / ${Object.keys(T).length}`]]), agrandir("academie"), "serre tasse")
      + `<h3 class="titrefile" style="${pos(0, 390, 500)}">File de recherche (${c.etude ? 1 : 0} /1)</h3>` + cadre([0, 410, 517, 64], "", c.etude ? `<div class="chantier ordre suivi" style="left:14px"><span class="vign" data-bulle="${T[c.etude.id].nom}">${imageTech(c.etude.id)}</span></div><div class="etude suivi"><p><b>${T[c.etude.id].nom}</b><span>Encore ${minuterie(c.etude.deb, c.etude.fin)}</span></p><i class="jauge"><i class="rempli"></i></i></div>` : `<i class="libre" style="left:14px"></i><p class="vide">Aucune recherche en cours.</p>`, undefined, "file aca");
  }

  // ---------- Marché ----------
  function marche() {
    const c = cite(), o = sel("o-marche", "echange"), cap = M.capaciteMarche(c), pris = M.marcheOccupe(S(), c), libre = Math.max(0, cap - pris), taux = M.tauxMarche(c), suiv = M.prochainNiveau(c, "marche");
    const info = cadre([504, 4, 260], "Marché", lignes([[`Niveau ${c.niv.marche}`], ["Capacité commerciale :", `${nb(libre)} / ${nb(cap)}`], ["Taux d'échange :", `1 : ${taux.toFixed(2).replace(".", ",")}`], suiv <= B.marche.max && [`Capacité au niveau ${suiv} :`, nb(500 * suiv)]]), agrandir("marche"), "serre");
    if (o === "convois") return croquis("marche") + cadre([0, 4, 490], "Convois en route", `<div class="texte">${X.ligneTrajets("convois")}</div>`) + info;
    if (o === "envoi") {
      const V = S().cites.filter(x => x.joueur && x !== c); if (!V.length) return croquis("marche") + cadre([0, 4, 490], "Envoyer des ressources", `<div class="texte"><p>Il te faut une deuxième cité pour envoyer un convoi.</p></div>`) + info;
      const w = V.find(x => String(x.id) === X.form["mc-vers"]) || V[0]; X.form["mc-vers"] = String(w.id); const tot = M.RES.reduce((s, r) => s + num("v-" + r), 0);
      return croquis("marche") + cadre([0, 4, 490], "Envoyer des ressources", `<div class="texte"><p class="rang"><label for="mc-vers">Destination</label><select id="mc-vers">${V.map(x => `<option value="${x.id}" ${x === w ? "selected" : ""}>${ech(x.nom)}</option>`).join("")}</select></p>${M.RES.map(r => `<div class="ligne-res"><i style="background-image:var(--g-g_${r})"></i>${curseur("v-" + r, Math.floor(Math.min(c.res[r], libre)), NOMS[r])}</div>`).join("")}<p class="vif ${tot > libre ? "non" : ""}">Chargement : <b>${nb(tot)} / ${nb(libre)}</b></p></div>`, `<button class="btn vif" data-act="convoi" ${tot && tot <= libre ? "" : "disabled"}>Envoyer</button>`) + info;
    }
    const a = sel("m-de", "b"), z = sel("m-vers", "p"), q = num("m-n"), recu = Math.floor(q * taux), r = a === z ? "Choisis deux ressources différentes" : q > c.res[a] ? "Ressources insuffisantes" : c.res[z] + recu > M.capaciteDe(c) ? "L'entrepôt déborderait" : "";
    const trio = (k, v, non) => `<div class="trio">${M.RES.map(x => `<button data-act="choisir:${k}:${x}" ${x === v ? 'aria-current="true"' : ""} ${x === non ? "disabled" : ""} data-bulle="${NOMS[x]}" aria-label="${NOMS[x]}"><i style="background-image:var(--g-g_${x})"></i></button>`).join("")}</div>`;
    return croquis("marche") + cadre([0, 4, 490], "Échanger des ressources", `<div class="echange"><div><b>Tu donnes</b>${trio("m-de", a, z)}<b class="vif grand">${nb(q)}</b></div>${pic("i_commerce")}<div><b>Tu reçois</b>${trio("m-vers", z, a)}<b class="vif grand">${nb(recu)}</b></div></div>${curseur("m-n", Math.floor(Math.min(c.res[a], Math.max(0, M.capaciteDe(c) - c.res[z]) / taux)), "Quantité à donner")}`, `<button class="btn vif" data-act="echanger" ${q && !r ? "" : "disabled"}>Échanger</button><span class="petit vif">${r}</span>`) + info;
  }

  // ---------- Grotte ----------
  function grotte() {
    const c = cite(), n = c.niv.cachette, suiv = M.prochainNiveau(c, "cachette"), V = S().cites.filter(x => !x.joueur), w = V.find(x => String(x.id) === X.form["sel-espion"]) || V[0], mise = num("c-esp"), max = Math.floor(c.coffre), E = X.mesTrajets(m => m.genre === "espion" && m.de === c.id), rap = S().rapports.filter(r => r.genre === "espion").slice(0, 3), mini = D.espionnage.mise, tient = M.capaciteGrotte(c), place = M.espionEnRoute(S(), c) ? 0 : Math.max(0, Math.floor(Math.min(c.res.a, tient - c.coffre)));
    return croquis("cachette") + cadre([0, 4, 490], "Entreposer des pièces d'argent", `<div class="coffre"><i style="background-image:var(--g-g_a)"></i><p>Pièces d'argent dans la grotte : <b>${nb(Math.floor(c.coffre))}${tient === Infinity ? "" : ` / ${nb(tient)}`}</b><br><span class="petit">${M.espionEnRoute(S(), c) ? `<span class="non">Un espion est en route : la grotte reste fermée jusqu'à son arrivée.</span>` : "Elles paient tes espions. L'argent déposé ne revient pas à l'entrepôt."}</span></p></div>${curseur("c-n", place, "Argent à déposer")}`, `<button class="btn vif" data-act="deposer" ${num("c-n") && num("c-n") <= place ? "" : "disabled"}>Entreposer</button>`)
      + cadre([504, 4, 260], "Grotte", lignes([[`Niveau ${n}`], ["À l'abri du pillage :", nb(M.protege(c.niv))], suiv <= B.cachette.max && [`Au niveau ${suiv} :`, nb(M.protege({ ...c.niv, cachette: suiv }))], ["Argent gardé :", tient === Infinity ? "sans limite" : nb(tient)], ["Espions en route :", E.length]]), agrandir("cachette"), "serre")
      + cadre([0, 176, 490], "Espionner une cité", w ? `<div class="texte"><p class="rang"><label for="sel-espion">Cible</label><select id="sel-espion">${V.map(x => `<option value="${x.id}" ${x === w ? "selected" : ""}>${ech(x.nom)} (île ${D.iles[x.ile].nom})</option>`).join("")}</select></p><p class="petit">L'espion passe si ta mise dépasse l'argent de la grotte adverse. La cible n'en sait rien. S'il est pris, chacun perd cette somme. Mise minimale : ${nb(mini)}.</p></div>${curseur("c-esp", max, "Mise de l'espion")}` : `<div class="texte"><p>Toutes les cités sont à toi.</p></div>`, w ? `<button class="btn vif" data-act="espionner:${w.id}:c-esp" ${mise >= mini && mise <= max ? "" : "disabled"}>Envoyer l'espion</button>${E[0] ? `<span class="petit">Prochaine arrivée : ${minuterie(0, Math.min(...E.map(m => m.arr)))}</span>` : ""}` : undefined)
      + cadre([504, 204, 260], "Derniers espionnages", rap.length ? rap.map(r => `<p class="lg ${r.bon ? "" : "mauvais"}"><span><button class="lien" data-act="voirRapport:${r.id}">${ech(r.vers.replace(/^./, x => x.toUpperCase()))}</button></span><b>${r.bon ? "réussi" : "échec"}</b></p>`).join("") : `<div class="texte"><p>Aucun rapport d'espionnage.</p></div>`, btn("page:rapports", "Rapports"), "serre");
  }

  // ---------- Remparts ----------
  const tuiles = (A, k) => Object.entries(A).filter(([, a]) => a[k]).map(([u, a]) => `<button class="case-u" data-act="troupe:${u}" data-fiche="armee:${u}" aria-label="${nb(a[k])} ${plur(u, a[k])}">${G.portrait(u)}<b>${nb(a[k])}</b></button>`).join("");
  const petites = (A, k) => Object.entries(A).filter(([, a]) => a[k]).map(([u, a]) => `<span class="vign" data-fiche="armee:${u}">${G.portrait(u)}<b>${nb(a[k])}</b></span>`).join("");
  function troupesVille(y) { // l'armée de la cité, visible aussi avant la construction des remparts
    const c = cite(), A = M.armee(S(), c), d = M.detailPop(S(), c), n = Object.values(A).reduce((s, a) => s + a.ville, 0), ville = tuiles(A, "ville"), forme = petites(A, "formation"), dehors = petites(A, "dehors");
    return cadre([0, y, 764], `Armée dans la ville : ${nb(n)} ${n > 1 ? "unités" : "unité"}, population occupée ${nb(d.armee + d.recrutement)} / ${nb(M.popMax(c))}`, ville ? `<div class="armee">${ville}</div>` : `<div class="texte"><p class="vide">Aucune troupe. Forme tes premières unités à la caserne.</p></div>`, ville ? undefined : btn("ouvrir:caserne", "Ouvrir la caserne"))
      + cadre([0, y + 118, 366], "En formation", `<div class="texte">${forme ? `<div class="pertes">${forme}</div>` : `<p class="vide">Aucune formation en cours.</p>`}</div>`)
      + cadre([384, y + 118, 380], voile() ? "En déplacement" : "En déplacement ou à la Cité d'Hadès", `<div class="texte">${dehors ? `<div class="pertes">${dehors}</div>` : `<p class="vide">Aucune troupe hors de la ville.</p>`}</div>`);
  }
  function remparts() {
    const c = cite(), n = M.murDe(c), pret = n - c.niv.muraille, suiv = M.prochainNiveau(c, "muraille"), bonus = 1 + R.rempartParNiveau * n, somme = k => M.somme(M.terre(c.unites), u => u.def[k]) * bonus;
    if (sel("o-muraille", "defense") === "combats") return combats(); if (sel("o-muraille", "defense") === "ames") return ames("muraille");
    return croquis("muraille") + cadre([0, 4, 366], "Remparts", lignes([[`Niveau ${n}${pret ? ` (dont ${pret} grâce à la Défense troyenne)` : ""}`], ["Bonus de défense des troupes :", `+${pct(bonus - 1)}`], ["Défense de base de la ville :", nb(R.defenseBase[0] + R.defenseBase[1] * n)], suiv <= B.muraille.max && [`Bonus au niveau ${suiv} :`, `+${pct(R.rempartParNiveau * suiv)}`], suiv <= B.muraille.max && [`Défense de base au niveau ${suiv} :`, nb(R.defenseBase[0] + R.defenseBase[1] * suiv)]]), agrandir("muraille"))
      + cadre([384, 4, 380], "Troupes qui défendent la ville", lignes([...["c", "t", "j"].map(k => [`${ic(k)} Contre ${{ c: "les armes contondantes", t: "les armes tranchantes", j: "les projectiles" }[k]} :`, nb(somme(k))]), ["Défense navale :", nb(M.somme(M.mer(c.unites), u => u.defMer))], ["Bonus de nuit (0 h à 6 h) :", `+${pct(R.nuit.bonus)}`]]))
      + troupesVille(204);
  }
  function combats() { // bilan des pertes, d'après les rapports
    const P = { ap: {}, av: {}, dp: {}, dv: {} }; let nb0 = 0;
    for (const r of S().rapports) { if (r.genre !== "combat") continue; nb0++;
      for (const [u, k] of compte(r.attAvant)) { const m = k - (r.attApres[u] || 0); if (m > 0) (r.offensif ? P.ap : P.dv)[u] = ((r.offensif ? P.ap : P.dv)[u] || 0) + m; }
      if (!r.aveugle) for (const [u, k] of compte(r.defAvant)) { const m = k - (r.defApres[u] || 0); if (m > 0) (r.offensif ? P.av : P.dp)[u] = ((r.offensif ? P.av : P.dp)[u] || 0) + m; } }
    const troupes = (o, vide) => compte(o).length ? `<div class="pertes">${compte(o).map(([u, k]) => `<span class="vign" data-bulle="${nb(k)} ${plur(u, k)}">${G.portrait(u)}<b>${nb(k)}</b></span>`).join("")}</div>` : `<p class="vide">${vide}</p>`;
    return croquis("muraille") + cadre([0, 4, 366], "En défense", `<div class="texte"><b>Ennemis vaincus</b>${troupes(P.dv, "Aucun")}<b>Troupes perdues</b>${troupes(P.dp, "Aucune")}</div>`) + cadre([384, 4, 380], "En attaque", `<div class="texte"><b>Ennemis vaincus</b>${troupes(P.av, "Aucun")}<b>Troupes perdues</b>${troupes(P.ap, "Aucune")}</div>`)
      + `<p class="petit bas" style="${pos(0, 452, 764)}">D'après les combats de toutes tes cités encore présents dans tes rapports (${nb0}).</p>`;
  }

  // ---------- Âmes : la même page dans les Remparts et au Temple ----------
  const titreAmes = () => { const n = M.totalAmes(cite()); return `Âmes${n ? ` (${nb(n)})` : ""}`; };
  function ames(b) {
    const c = cite(), L = Object.keys(U).filter(u => c.ames[u] > 0), P = M.planAmes(S(), c), t = compte(P).reduce((s, [, n]) => s + n, 0), k = R.faveurParAme, F = X.form, pret = c.dieu && c.niv.temple;
    const rang = u => {
      const id = "am-" + u, max = M.maxAmes(S(), c, u), r = M.refusAmes(S(), c, u); if (F[id] === undefined || F[id] === F["auto-" + id]) F[id] = F["auto-" + id] = String(max); // le maximum est proposé tant que le joueur n'a rien choisi
      const n = Math.min(max, num(id));
      return `<div class="rang-am"><span class="vign" data-fiche="combat:${u}">${G.portrait(u)}<b>${nb(c.ames[u])}</b></span><b class="nom-am">${U[u].nom}</b>${curseur(id, max, "Âmes à ressusciter, " + U[u].nom)}<span class="fav">${pic("i_eclair")}${nb(n * k)}</span><span ${r ? `data-bulle="${ech(r)}"` : ""}>${btn("ressusciter:" + u, "Ressusciter", r || !n)}</span></div>`; };
    return croquis(b) + (pret ? `<div class="entete-s" style="${pos(0, 4, 764, 58)}">${G.dieu(c.dieu)}<div><b>Faveur ${de(D.dieux[c.dieu])}</b> <span class="petit">+${nb(M.prodFaveur(S(), c))} par heure</span>${jaugeFaveur(c)}</div></div>`
      : cadre([0, 4, 764], "", `<div class="texte"><p>${c.niv.temple ? "Vénère une divinité : sa faveur ressuscite tes soldats." : "Il faut un temple et une divinité pour ressusciter tes soldats. Leurs âmes t'attendent sans limite de temps."}</p></div>`, c.niv.temple ? btn("temple:dieu", "Choisir une divinité", 0, "long") : btn("ouvrir:temple", "Voir le temple", 0, "long")))
      + cadre([0, 82, 764], `Âmes de tes soldats : ${nb(M.totalAmes(c))}`, L.map(rang).join("") || `<div class="texte"><p class="vide">Aucune âme pour l'instant. Chaque soldat mort en défense en laisse une ici.</p></div>`,
        L.length ? `${btn("ressusciterTout", t ? `Tout ressusciter (${nb(t)})` : "Tout ressusciter", !t, "long")}<span class="petit">${k} faveur par âme, retour immédiat. Population libre : ${nb(M.popLibre(S(), c))}.</span>` : undefined);
  }

  // ---------- Temple ----------
  const CIBLES = { ville: "sur sa ville", rival: "sur une cité rivale", attaque: "sur une de ses attaques en route", assaut: "sur une attaque ennemie en route", troupes: "sur des troupes présentes en ville" };
  const quandSort = s => D.sorts[s].passif ? "Toujours actif, sans rien lancer." : D.sorts[s].attente ? D.sorts[s].attente + "." : `Se lance ${D.sorts[s].cible.map(g => CIBLES[g]).join(", ou ")}.`;
  const icFureur = `<img class="fur" src="${Scene.url("mythes/fureur.webp")}" alt="">`;
  const prixSort = (s, mots) => { const x = D.sorts[s]; return x.passif ? `<span class="fav">passif</span>` : `<span class="fav">${pic("i_eclair")}${x.faveur}${mots ? " faveur" : ""}</span>${x.fureur ? `<span class="fav">${icFureur}${pct(x.fureur)}${mots ? " de la fureur" : ""}</span>` : ""}`; };
  const sortsDe = d => Object.keys(D.sorts).filter(s => D.sorts[s].dieu === d);
  const actifs = c => c.sorts.map(s => `<span class="actif-s" data-fiche="sort:${s.id}">${G.sort(s.id)}<span>${D.sorts[s.id].nom}<br>${minuterie(0, s.fin)}</span></span>`).join("");
  const jaugeFaveur = c => { const v = M.faveur(S(), c), m = R.faveur.max; return `<div class="jauge-f"><i style="width:${v / m * 100}%"></i><b>${pic("i_eclair")}${nb(v)} / ${m}</b></div>`; };
  const jaugeFureur = c => { const v = M.fureur(S(), c), m = R.fureurMax; return `<div class="jauge-f fureur"><i style="width:${v / m * 100}%"></i><b>${icFureur}${nb(v)} / ${nb(m)}</b></div>`; };
  const imageT = n => `url('${Scene.url(`temple/${n}.webp`)}')`;
  function faveurT(c, d) { // sous le portrait : la faveur de la ville, ou de quoi vénérer la divinité regardée
    if (c.dieu === d) {
      const v = M.faveur(S(), c), m = R.faveur.max, p = M.prodFaveur(S(), c), ile = M.bonusIle(c).faveur, pod = S().concours.bonus.moi;
      const dit = [`+${nb(p)} de faveur par heure`, ile && `dont bonus de l'île : +${pct(ile)}`, pod && `dont podium des dieux : +${pct(pod)}`, M.faveurObjets(S(), c) && `dont objet de l'inventaire : +${pct(M.faveurObjets(S(), c))}`, v < m && p && "Le compte à rebours indique quand la réserve sera pleine."].filter(Boolean).join("\n");
      return `<div class="faveur-t" data-bulle="${ech(dit)}"><i style="background-image:${imageT("faveur")}"></i><b>Faveur : ${nb(v)} / ${nb(m)}</b><div><i style="width:${v / m * 100}%"></i><b>${v >= m ? "Réserve pleine" : p ? minuterie(0, S().t + (m - v) / p * 3600) : ""}</b></div></div>` + (d === "ares" ? jaugeFureur(c) : "");
    }
    const conf = X.form["conf-dieu"] === d, P = compte(M.pertesDieu(S(), c)), autre = S().cites.some(x => x !== c && x.joueur && x.dieu === c.dieu);
    const perte = !c.dieu ? "Vénère une divinité pour recevoir sa faveur." : `Tu quittes ${D.dieux[c.dieu]}. ${P.length ? `Perdus : ${P.map(([u, n]) => `${nb(n)} ${plur(u, n)}`).join(", ")}. ` : ""}${autre ? "" : `Sa faveur (${nb(M.faveur(S(), c))})${c.dieu === "ares" ? " et ta fureur disparaissent" : " disparaît"}.`}`;
    return `<div class="venerer-t">${btn("venerer:" + d, conf ? "Confirmer le changement" : "Vénérer " + D.dieux[d], 0, "long")}<p class="petit ${conf ? "non" : ""}">${perte}</p></div>`;
  }
  function temple() { // d'après la capture de Grepolis : colonne des dieux, portrait et faveur, forces divines et unités, prêtresse
    const c = cite(); if (sel("o-temple", "dieu") === "sorts") return sorts(); if (sel("o-temple", "dieu") === "ames") return ames("temple");
    const d = D.dieux[X.form["sel-dieu"]] ? X.form["sel-dieu"] : c.dieu || "zeus", ici = c.dieu === d, [devise, histoire] = D.devises[d];
    const unites = Object.keys(U).filter(u => U[u].dieu === "tous" || U[u].dieu === d).sort((a, b) => (U[b].dieu === "tous") - (U[a].dieu === "tous"));
    return croquis("temple")
      + `<nav class="dieux-t" style="${pos(12, 6, 62, 388)}" aria-label="Divinités">${Object.entries(D.dieux).map(([k, n]) => `<button data-act="choisir:sel-dieu:${k}" ${k === d ? 'aria-current="true"' : ""} data-bulle="${n}${k === c.dieu ? ", divinité de cette ville" : ""}" aria-label="${n}">${G.dieu(k, "rond")}${k === c.dieu ? pic("t_ok") : ""}${k === d ? `<i style="background-image:${imageT("coin")}"></i>`.repeat(4) : ""}</button>`).join("")}</nav>`
      + `<div class="portrait-t" style="${pos(92, 2, 268)}">${G.dieu(d)}${faveurT(c, d)}</div>`
      + `<div class="droite-t" style="${pos(386, 10, 378)}"><h3>${D.dieux[d]}</h3><p><b>${devise}</b><br>${histoire}</p><h4>Forces divines</h4><div class="forces-t">${sortsDe(d).map(s => `<button ${ici ? 'data-act="temple:sorts"' : ""} data-fiche="sort:${s}" aria-label="${ech(D.sorts[s].nom)}">${G.sort(s)}<small>${D.sorts[s].nom}</small></button>`).join("")}</div><h4>Unités mythiques</h4><div class="mythes-t">${unites.map(u => `<button ${ici ? `data-act="troupe:${u}"` : ""} data-fiche="combat:${u}" aria-label="${ech(U[u].nom)}"><span>${G.portrait(u)}${c.unites[u] ? `<b>${nb(c.unites[u])}</b>` : ""}</span><small>${U[u].nom}</small></button>`).join("")}</div>${c.sorts.length ? `<h4>Sorts actifs sur la ville</h4><div class="actifs-t">${actifs(c)}</div>` : ""}</div>`
      + `<div class="pretresse-t" style="${pos(9, 408, 520, 62)}"><i style="background-image:${imageT("pretresse")}"></i><p><img src="${Scene.url("temple/etoiles.webp")}" alt=""><b>+50 % de production de faveur</b></p><p><img src="${Scene.url("temple/mythiques.webp")}" alt=""><b>+20 % de force pour tes unités mythiques</b></p><span data-bulle="La prêtresse n'existe pas encore dans le jeu">${btn("", "Bientôt", 1)}</span></div>`
      + `<div class="niveau-t" style="${pos(541, 408, 223, 62)}"><p><b>Temple niveau ${c.niv.temple}</b>${c.dieu ? ` <span class="petit">+${nb(M.prodFaveur(S(), c))} par heure</span>` : ""}</p><div>${agrandir("temple")}</div></div>`;
  }
  function sorts() {
    const c = cite(); if (!c.dieu) return croquis("temple") + cadre([0, 4, 490], "Sorts", `<div class="texte"><p>Aucune divinité ne protège cette ville.</p></div>`, btn("temple:dieu", "Choisir une divinité", 0, "long"));
    const nomA = m => `${ech(M.lieu(S(), m.vers).nom)}, ${X.moment(m.arr).toLowerCase()}`;
    const L = { // ce que chaque sort peut viser : [valeur, nom]
      attaque: X.mesTrajets(m => m.de === c.id && m.genre === "attaque").map(m => [m.id, nomA(m)]), assaut: S().trajets.filter(M.assautVers(S(), c)).map(m => [m.id, `${ech(S().cites[m.de].nom)} vers ${nomA(m)}`]),
      rival: S().cites.filter(x => !x.joueur).map(x => [x.id, `${ech(x.nom)} (île ${D.iles[x.ile].nom})`]), troupes: Object.keys(U).filter(u => !U[u].dieu && !U[u].mer && U[u].pop && c.unites[u] > 0).map(u => { const n = Math.min(c.unites[u], Math.floor(D.sorts.sacrifice.sacrifice.pop / U[u].pop)); return [u, `${n} ${plur(u, n)}`]; }),
    }, VIDE = { attaque: "Aucune attaque en route", assaut: "Aucune attaque ennemie", troupes: "Aucune troupe en ville" }, NG = { attaque: "Sur l'attaque", assaut: "Sur l'ennemi", ville: "Sur ma ville", rival: "Sur la cité", troupes: "Sacrifier" };
    const viser = (s, g) => { // une ligne par cible possible : le choix, puis le bouton
      const id = `so-${g}-${s}`, l = L[g], ref = l && (l.find(x => String(x[0]) === X.form[id]) || l[0])?.[0], r = M.refusSort(S(), c, s, g, ref);
      return (l ? `<select id="${id}" aria-label="Cible, ${ech(D.sorts[s].nom)}" ${l.length ? "" : "disabled"}>${l.map(([v, n]) => `<option value="${v}" ${v === ref ? "selected" : ""}>${n}</option>`).join("") || `<option>${VIDE[g]}</option>`}</select>` : "<i></i>") + `<span ${r ? `data-bulle="${ech(r)}"` : ""}>${btn(`lancer:${s}:${g}:${ref ?? ""}`, NG[g], r)}</span>`; };
    return `<div class="entete-s ${c.dieu === "ares" ? "double" : ""}" style="${pos(0, 4, 764, 58)}">${G.dieu(c.dieu)}<div><b>Faveur ${de(D.dieux[c.dieu])}</b> <span class="petit">+${nb(M.prodFaveur(S(), c))} par heure</span>${jaugeFaveur(c)}</div>${c.dieu === "ares" ? `<div><b>Fureur</b> <span class="petit">sacrifice et Soif de sang</span>${jaugeFureur(c)}</div>` : ""}</div>`
      + cadre([0, 74, 764], "Sorts " + de(D.dieux[c.dieu]), sortsDe(c.dieu).map(s => `<div class="rang-s">${G.sort(s)}<div><b>${D.sorts[s].nom}</b><p>${D.sorts[s].texte}</p></div><div class="prix-s">${prixSort(s)}</div><div class="lancer">${D.sorts[s].passif ? `<i></i><b class="oui">Toujours actif</b>` : M.ciblesSort(s).map(g => viser(s, g)).join("")}</div></div>`).join(""))
      + cadre([0, 400, 764, 66], "Effets en cours sur la ville", `<div class="actifs large">${actifs(c) || `<span class="vide">Aucun.</span>`}</div>`);
  }

  // ---------- Agora : simulateur de combat ----------
  let essai = null; // dernier résultat ; caché dès qu'une valeur change
  const CAMPS = { a: "att", d: "def" }, entier = (k, a, z) => Math.max(a, Math.min(z, parseInt(X.form[k], 10) || 0));
  const cleSimu = () => JSON.stringify(Object.keys(X.form).filter(k => /^sm-/.test(k) && k !== "sm-inserer").sort().map(k => [k, X.form[k]]));
  const TS = { a: ["phalange", "belier", "divine", "couchettes"], d: ["phalange", "belier", "divine"] }; // recherches qui comptent dans un combat
  const OS = { a: ["illumination", "attaque", "attaque2"], d: ["encouragement", "defense", "defense2", "zone", "colosse", "colosse1"] }; // objets de l'inventaire qui comptent dans un combat
  const campSimu = p => { const dieu = X.form[`sm-${p}-dieu`], heros = X.form[`sm-${p}-heros`];
    return { objets: OS[p].filter(k => X.form[`sm-${p}-o-${k}`]), unites: Object.fromEntries(Object.keys(U).filter(u => p === "d" || u !== "milice").map(u => [u, entier(`sm-${p}-${u}`, 0, 99999)]).filter(([, n]) => n)), sorts: (X.form[`sm-${p}-sorts`] || []).filter(s => D.sorts[s].dieu === dieu && D.sorts[s].effet), fureur: entier(`sm-${p}-fureur`, 0, R.fureurMax), heros, niveau: entier(`sm-${p}-niv`, 1, D.heros.niveauMax),
      tech: TS[p].filter(t => X.form[`sm-${p}-t-${t}`]), percee: p === "a" && !!X.form["sm-percee"] }; };
  const lireSimu = () => ({ att: campSimu("a"), def: campSimu("d"), rempart: entier("sm-mur", 0, B.muraille.max + 1), /* 26 avec la Défense troyenne */ chance: entier("sm-chance", -R.chance * 100, R.chance * 100) / 100, nuit: !!X.form["sm-nuit"] });
  function simuler() {
    const o = lireSimu(); // ramène les valeurs hors limites dans les bornes, pour que l'écran montre ce qui est calculé
    for (const [k, v] of [["sm-mur", o.rempart], ["sm-chance", Math.round(o.chance * 100)]]) if (X.form[k] !== undefined && X.form[k] !== "") X.form[k] = v;
    for (const p in CAMPS) { if (X.form[`sm-${p}-niv`] !== undefined) X.form[`sm-${p}-niv`] = o[CAMPS[p]].niveau; for (const u in U) if (X.form[`sm-${p}-${u}`]) X.form[`sm-${p}-${u}`] = o[CAMPS[p]].unites[u] || ""; }
    essai = { cle: cleSimu(), o, r: M.simuler(o) };
  }
  function inserer(mode) { // mode : terre, mer ou defense
    const c = cite(), p = mode === "defense" ? "d" : "a"; essai = null; let us = { ...c.unites }, reduit = false;
    if (p === "a") {
      delete us.milice; delete us.colon; delete us.brulot; if (mode === "terre") us = M.terre(us);
      const k = M.places(us, c.tech) / (M.popABord(us) || 1); if (mode === "mer" && k > 0 && k < 1) { reduit = true; for (const u in M.terre(us)) if (!U[u].vol) us[u] = Math.floor(us[u] * k); }
    } else X.form["sm-mur"] = M.murDe(c);
    for (const k of OS[p]) X.form[`sm-${p}-o-${k}`] = [...M.objetsCombat(c, CAMPS[p]), ...(p === "d" ? M.gardesDe(S(), c) : [])].includes(k);
    for (const t of TS[p]) X.form[`sm-${p}-t-${t}`] = c.tech.includes(t);
    X.form[`sm-${p}-dieu`] = c.dieu || ""; X.form[`sm-${p}-sorts`] = []; X.form[`sm-${p}-fureur`] = M.fureur(S(), c) || "";
    for (const u in U) { delete X.form[`sm-${p}-${u}`]; if (us[u] > 0) X.form[`sm-${p}-${u}`] = us[u]; }
    if (!compte(us).length) return "Aucune troupe à insérer";
    return reduit ? "Troupes réduites aux places de tes transports" : undefined;
  }
  const DESSINS_BONUS = { trefle: `<path d="M12 13Q13 19 17 22" stroke="#2f6d22" stroke-width="2" fill="none"/><g fill="#4fa53a" stroke="#2f6d22"><circle cx="8" cy="8" r="4.200"/><circle cx="16" cy="8" r="4.200"/><circle cx="8" cy="15" r="4.200"/><circle cx="16" cy="15" r="4.200"/></g>`, lune: `<rect width="24" height="24" fill="#1a2a5c"/><path d="M15 4A8.500 8.500 0 1 0 20 16A7 7 0 0 1 15 4Z" fill="#ffe9a8"/><circle cx="19" cy="7" r="1" fill="#fff"/>` };
  const dessinB = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${DESSINS_BONUS[n]}</svg>`;
  function simulateur() {
    const o = lireSimu(), e = essai?.cle === cleSimu() ? essai : null, r = e && !e.r.refus ? e.r : null, bo = M.bonusCombat(o.att, o.def), c = cite();
    const champS = (k, nom, plus = "") => `<input id="${k}" inputmode="numeric" autocomplete="off" aria-label="${ech(nom)}" placeholder="0" value="${ech(X.form[k] ?? "")}" ${plus}>`;
    const perte = (p, u) => { if (!r) return `<small></small>`; const k = CAMPS[p], av = o[k].unites[u] || 0, n = av - (r[k][u] || 0); return `<small class="${n ? "non" : ""}" aria-label="Pertes">${av ? (n ? "-" + nb(n) : "0") : ""}</small>`; };
    const rangs = `<div class="rangs"><i></i><i data-bulle="Attaquant">${pic("i_epee")}</i><small></small><i data-bulle="Défenseur"><svg viewBox="0 0 24 24"><path d="M12 2L21 5V12Q20 19 12 22Q4 19 3 12V5Z" fill="#2d5fa0" stroke="#d9a441" stroke-width="2"/></svg></i><small></small></div>`;
    const colU = u => `<div class="col-s"><span class="vign" data-fiche="combat:${u}">${G.portrait(u)}</span>${u === "milice" ? `<span class="nul" data-bulle="La milice ne quitte pas sa ville">–</span>` : champS("sm-a-" + u, `${U[u].nom}, attaquant`)}${perte("a", u)}${champS("sm-d-" + u, `${U[u].nom}, défenseur`)}${perte("d", u)}</div>`;
    const table = mer => `<div class="table-s">${rangs}${Object.keys(U).filter(u => !!U[u].mer === mer && (!U[u].dieu || U[u].dieu === "tous" || ["a", "d"].some(p => X.form[`sm-${p}-dieu`] === U[u].dieu || X.form[`sm-${p}-${u}`] > 0))).map(colU).join("")}</div>`;
    const colB = (image, bulle, att, def, bas = "") => `<div class="col-s"><span class="vign" data-bulle="${ech(bulle)}">${image}</span>${att || `<span class="nul"></span>`}<small></small>${def || `<span class="nul"></span>`}<small class="non">${bas}</small></div>`;
    const coche = (k, nom) => `<button class="coche" role="checkbox" aria-checked="${!!X.form[k]}" aria-label="${ech(nom)}" data-act="bascule:${k}">${X.form[k] ? pic("t_ok") : ""}</button>`, total = v => `<b class="total">${Math.round(v * 100)} %</b>`;
    const kA = 1 + o.chance, kD = 1 + (o.nuit ? R.nuit.bonus : 0), murE = Math.max(0, o.rempart - bo.def.mur);
    const choixO = p => { const [, un, deux] = OS[p], k = [deux, un].find(x => X.form[`sm-${p}-o-${x}`]); return `<button class="coche" data-act="objetSimu:${p}" aria-label="${p === "a" ? "Attaque améliorée" : "Défense améliorée"} : ${k ? pct(D.objets[k].effet.terre) : "aucune"}">${k ? `<b class="plus-o">+${Math.round(D.objets[k].effet.terre * 100)}</b>` : ""}</button>`; };
    const bonus = `<div class="table-s bonus-s">${rangs}`
      + colB(pic("t_casque"), "Force à terre, tous bonus compris sauf ceux propres à une unité (héros, unités de jet, ladons, créatures mythiques)", total(kA * M.forceTech(o.att.tech, "hoplite") * bo.att.terre), total(M.forceTech(o.def.tech, "hoplite") * (1 + R.rempartParNiveau * murE) * kD * bo.def.terre))
      + colB(G.portrait("bireme"), "Force en mer, tous bonus compris sauf ceux du héros", total(kA * M.forceTech(o.att.tech, "bireme") * (o.att.percee ? D.effetsRecherche.percee : 1) * bo.att.mer), total(kD * M.forceTech(o.def.tech, "bireme") * bo.def.mer))
      + colB(dessinB("trefle"), `Chance de l'attaquant, de -${R.chance * 100} à +${R.chance * 100} %. Elle est tirée au hasard dans les vrais combats.`, champS("sm-chance", "Chance en %", 'inputmode="text"').replace('inputmode="numeric" ', ""))
      + TS.a.map(t => colB(imageTech(t), `${T[t].nom} : ${T[t].texte}`, coche("sm-a-t-" + t, `${T[t].nom}, attaquant`), TS.d.includes(t) ? coche("sm-d-t-" + t, `${T[t].nom}, défenseur`) : "").replace("col-s", "col-s fine")).join("") + colB(imageTech("percee"), `${T.percee.nom} : ${T.percee.texte}`, coche("sm-percee", T.percee.nom)).replace("col-s", "col-s fine")
      + colB(X.objet("illumination", 1), `Objets de l'inventaire. Attaquant, ${D.objets.illumination.nom} : +10 % d'attaque. Défenseur, ${D.objets.encouragement.nom} : +5 % de défense.`, coche("sm-a-o-illumination", `${D.objets.illumination.nom}, attaquant`), coche("sm-d-o-encouragement", `${D.objets.encouragement.nom}, défenseur`)).replace("col-s", "col-s fine")
      + colB(X.objet("attaque", 3), `Attaque ou Défense améliorée, objets de l'inventaire. Touche la case pour changer. Attaquant : +10 % (rare) ou +20 % (épique). Défenseur : +5 % ou +10 %.`, choixO("a"), choixO("d")).replace("col-s", "col-s fine")
      + colB(`<svg viewBox="-34 -126 68 132">${Zones.colosse()}</svg>`, `Colosse de bronze : +${pct(D.gardes.colosse.effet.terre)} de défense, pour le Roi de son île`, "", coche("sm-d-o-colosse", "Colosse de bronze")).replace("col-s", "col-s fine") + colB(pic("i_drapeau"), `Ville dans la zone d'influence de son maître : +${pct(D.gardes.zone.effet.terre)} de défense`, "", coche("sm-d-o-zone", "Zone d'influence")).replace("col-s", "col-s fine")
      + colB(`<img src="${icone("muraille")}" alt="">`, `Niveau des remparts, de 0 à ${B.muraille.max}, ou un de plus avec la Défense troyenne : +${pct(R.rempartParNiveau)} de défense par niveau`, "", champS("sm-mur", "Niveau des remparts"), r && r.rempart < o.rempart ? `-${o.rempart - r.rempart}` : "")
      + colB(dessinB("lune"), `Combat de nuit (0 h à 6 h) : +${pct(R.nuit.bonus)} de défense`, "", coche("sm-nuit", "Combat de nuit")) + `</div>`;
    const H = D.heros.liste, NC = { a: "Attaquant", d: "Défenseur" };
    const heros = p => { const h = H[X.form[`sm-${p}-heros`]]; return `<div class="heros-s"><select id="sm-${p}-heros" aria-label="Héros, ${NC[p]}"><option value="">Aucun héros</option>${Object.entries(H).map(([k, x]) => `<option value="${k}" ${H[k] === h ? "selected" : ""}>${x[0]}</option>`).join("")}</select>${h ? `<label class="niv-h">Niv. <input id="sm-${p}-niv" inputmode="numeric" autocomplete="off" placeholder="1" value="${ech(X.form[`sm-${p}-niv`] ?? "")}"></label>` : ""}<p>${h ? `${plur(h[1], 2)} : +${pct(M.bonusHeros(o[CAMPS[p]].niveau))}` : "Un héros renforce une unité."}</p></div>`; };
    const dieu = p => { const g = X.form[`sm-${p}-dieu`], L = Object.keys(D.sorts).filter(s => D.sorts[s].dieu === g && D.sorts[s].effet && (!D.sorts[s].camp || D.sorts[s].camp === CAMPS[p])), pris = o[CAMPS[p]].sorts;
      return `<div class="dieu-s"><select id="sm-${p}-dieu" aria-label="Divinité, ${NC[p]}"><option value="">Aucune divinité</option>${Object.entries(D.dieux).map(([k, n]) => `<option value="${k}" ${k === g ? "selected" : ""}>${n}</option>`).join("")}</select><div>${L.map(s => `<button class="sort-s" data-act="sort:${p}:${s}" aria-pressed="${pris.includes(s)}" data-bulle="${ech(D.sorts[s].texte + (D.sorts[s].moyenne ? " Le hasard est remplacé ici par la moyenne." : ""))}">${G.sort(s)}${D.sorts[s].court || D.sorts[s].nom}</button>`).join("") + (pris.some(s => D.sorts[s].effet.soif) ? `<label class="niv-h">Fureur <input id="sm-${p}-fureur" inputmode="numeric" autocomplete="off" placeholder="0" value="${ech(X.form[`sm-${p}-fureur`] ?? "")}"></label>` : "") || `<span class="petit">${g ? "Aucun de ses sorts n'agit dans ce camp." : "Ajoute ses sorts et ses unités mythiques."}</span>`}</div></div>`; };
    const mode = X.form["sm-inserer"] || "terre";
    return `<div class="simu">` + cadre([0, 2, 316, 142], "Unités navales", table(true)) + cadre([326, 2, 438, 142], "Bonus de combat", bonus)
      + cadre([0, 149, 764, 142], "Unités terrestres", table(false))
      + cadre([0, 296, 377, 80], "Attaquant : divinité, sorts et héros", dieu("a") + heros("a")) + cadre([387, 296, 377, 80], "Défenseur : divinité, sorts et héros", dieu("d") + heros("d"))
      + `<div class="barre-s" style="${pos(0, 380, 764, 28)}">${btn("simulation", "Simuler", 0, "long")}<span class="ecart"></span><select id="sm-inserer" aria-label="Troupes à insérer">${[["terre", `${c.nom} attaque par la terre`], ["mer", `${c.nom} attaque par la mer`], ["defense", `${c.nom} se défend`]].map(([k, n]) => `<option value="${k}" ${k === mode ? "selected" : ""}>${ech(n)}</option>`).join("")}</select>${btn("inserer", "Insérer les troupes")}${btn("vider", "Tout effacer")}</div>`
      + cadre([0, 412, 764, 62], "", resultat(e, r)) + `</div>`;
  }
  function resultat(e, r) {
    if (e?.r.refus) return `<p class="attente non"><b>${e.r.refus}</b></p>`;
    if (!r) return `<p class="attente">${essai ? "Les valeurs ont changé : clique de nouveau sur Simuler." : "Entre les troupes des deux camps, puis clique sur Simuler. Les pertes s'affichent en rouge sous chaque unité."}</p>`;
    const o = e.o, max = R.chance * 100, popP = k => Object.entries(o[k].unites).reduce((s, [u, n]) => s + (n - (r[k][u] || 0)) * U[u].pop, 0);
    const titre = !r.reussi ? (r.terrestre ? "Le défenseur tient" : "La flotte attaquante coule") : r.terrestre ? "L'attaquant gagne" : "La flotte gagne, sans débarquement";
    const chance = r.seuil === null ? "Défaite quelle que soit la chance." : r.seuil <= -max ? "Victoire quelle que soit la chance." : `Victoire à partir de ${r.seuil > 0 ? "+" : ""}${r.seuil} % de chance.`;
    const force = (nom, t, i) => t ? `<span>${nom}</span><b class="fa">${nb(t.attaque)}</b><i class="duel"><i style="width:${t.attaque / (t.attaque + t.defense || 1) * 100}%"></i></i><b>${nb(t.defense)}</b>` : `<span>${nom}</span><em>${i}</em>`;
    const oisifs = !r.parMer && Object.keys(M.mer(o.def.unites)).length;
    return `<div class="issue"><div><b class="${r.reussi ? "oui" : "non"}">${titre}</b><span>${chance}</span>${r.gagne && r.att.colon > 0 ? `<span>Le navire de colons commence le siège, ${R.siege.heures} h à tenir.</span>` : ""}</div><div class="forces-s">${force("En mer", r.navale, oisifs ? "même île : les navires restent au port" : "pas de bataille navale")}${force("À terre", r.terrestre, "pas de combat terrestre")}</div><div><span>Population perdue : <b>${nb(popP("att"))}</b> contre <b>${nb(popP("def"))}</b></span>${o.rempart ? `<span>Remparts : <b>${o.rempart}${r.rempart < o.rempart ? ` → ${r.rempart}` : ", intacts"}</b></span>` : ""}${r.butin ? `<span>Butin transportable : <b>${nb(r.butin)}</b></span>` : ""}</div></div>`;
  }

  // ---------- Agora : culture ----------
  const LAURIER = `<svg class="laurier" viewBox="0 0 100 100" aria-hidden="true"><g fill="#e2b23c" stroke="#7a5312" stroke-width="1.6">${[1, -1].map(k => Array.from({ length: 8 }, (_, i) => { const a = (Math.PI / 2 - .25) - i * .33, x = 50 + k * 39 * Math.cos(a), y = 50 + 39 * Math.sin(a), r = k * a * 180 / Math.PI; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="5" ry="11" transform="rotate(${(r + k * 25).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`; }).join("")).join("")}</g><circle cx="50" cy="50" r="27" fill="#8f1d14" stroke="#d9a441" stroke-width="3"/></svg>`;
  const boutonC = (c, genre) => { // une ville, une marche ou un festival : le minuteur s'il a lieu, sinon le bouton et ce qui l'empêche
    const e = M.enCulture(S(), c, genre), m = genre === "marche", r = m ? M.refusMarche(S(), c) : M.refusFestival(S(), c), prix = m ? "" : M.prixFestival(c), promo = m ? c.rabais : prix[0] < R.culture.festival.cout[0];
    return `<div class="cel-c">${e ? `<span class="oui">En cours</span><b>${minuterie(e.deb, e.fin)}</b>` : `${btn(`${m ? "defiler" : "feter"}:${c.id}`, m ? "Défiler" : "Fêter", r)}<small class="${r ? "non" : promo ? "oui" : ""}">${r || (promo ? m ? `${nb(M.prixMarche(c))} points` : "-20 %" : "")}</small>`}</div>`;
  };
  function culture() {
    const Q = R.culture, C = S().culture, n = M.niveauCulture(S()), a = M.seuilCulture(n), z = M.seuilCulture(n + 1), mes = S().cites.filter(x => x.joueur), c = cite(), reste = z - C.points, pcs = v => `${nb(v)} ${v > 1 ? "points" : "point"}`;
    return cadre([0, 4, 300], "Niveau culturel", `<div class="niveau-c">${LAURIER}<b>${n}</b><div><p>Tu peux avoir <strong>${n} villes</strong>.<br>Tu en as ${mes.length}.</p></div></div><div class="barre-v"><i style="width:${(C.points - a) / (z - a) * 100}%"></i><b>${nb(C.points)} / ${nb(z)}</b></div><p class="petit cen">Encore ${pcs(reste)} de culture pour le niveau ${n + 1}</p>`)
      + cadre([0, 214, 300], "Points de combat", `<p class="combat-c">${pic("i_epee")}<b>${nb(C.combat)}</b><span>à dépenser</span></p>` + lignes([["Gagnés en attaque :", nb(C.off)], ["Gagnés en défense :", nb(C.def)]]) + `<div class="texte"><p class="petit">Chaque unité tuée à un autre joueur donne un point, que tu attaques ou que tu te défendes. Villages, pirates, bandits et miliciens n'en donnent pas.</p></div>`)
      + cadre([312, 4, 452, 466], "Marches et festivals", `<div class="offres-c"><div><b>Marche de la victoire</b><p>${pic("i_epee")}${nb(Q.marche.points)} points de combat</p><p>${ic("temps")}${duree(M.dureeMarche())}</p><p class="oui">+${pcs(Q.marche.gain)} de culture</p></div><div><b>Festival</b>${cout(c, M.prixFestival(c), M.dureeFestival(c))}<p>Académie ${Q.festival.academie}, payé par la ville</p><p class="oui">+${pcs(Q.festival.gain)} de culture</p></div></div>
        <div class="villes-c" data-defile="culture"><p class="tete-c"><span>Ville</span><span>Marche</span><span>Festival</span></p>${mes.map(x => `<div class="ville-c ${x === c ? "ici" : ""}"><button class="lien" data-act="villeC:${x.id}">${ech(x.nom)}</button>${boutonC(x, "marche")}${boutonC(x, "festival")}</div>`).join("")}<p class="petit">Une marche et un festival à la fois par ville.</p></div>`);
  }

  // ---------- Îles des divinités ----------
  const MON = D.monuments, CC = R.concours, ILES = { olympe: "Olympus : les trois îles", m0: MON[0].titre, m1: MON[1].titre, m2: MON[2].titre };
  const maitreN = k => k === "moi" ? "Toi" : `Maître ${de(S().cites[k].nom)}`, pts = n => `${nb(n)} ${n > 1 ? "points" : "point"}`;
  const bonusTexte = b => [b.production && `+${pct(b.production)} de production de bois, de pierre et d'argent`, b.formation && `formation des troupes ${pct(1 - b.formation)} plus rapide`, b.prix && `prix des troupes réduit de ${pct(1 - b.prix)}, population inchangée`, b.faveur && `+${pct(b.faveur)} de production de faveur divine`].filter(Boolean).join(", ") + ", pour toutes les villes de l'île.";
  const medaille = i => `<i class="med m${i + 1}">${i + 1}</i>`;
  const CONSEIL = ["Personne n'a encore fait d'offrande aujourd'hui.", "Personne n'a encore régné aujourd'hui.", "Personne n'a encore offert de faveur aujourd'hui."];
  function podium(i, y = 4) { // classement du jour, en direct
    const q = MON[i].cle, L = M.rangs(S(), q), moi = L.findIndex(x => x.k === "moi"), vus = L.map((x, r) => [x, r]).filter(([x, r]) => r < 8 || x.k === "moi");
    return cadre([504, y, 260], "Classement du jour", (vus.length ? vus.map(([x, r]) => `<p class="lg rg ${x.k === "moi" ? "fort moi" : ""}">${r < 3 ? medaille(r) : `<i class="med">${r + 1}</i>`}<span>${ech(maitreN(x.k))}</span><b>${nb(x.n)}</b>${r < 3 ? `<em data-bulle="Points de victoire au podium">+${CC.podium[r]}</em>` : "<em></em>"}</p>`).join("") : `<div class="texte"><p class="vide">${CONSEIL[i]}</p></div>`) + (moi < 0 ? `<p class="lg gris"><span>Tu n'es pas encore classé.</span></p>` : ""),
      `<span>Podium dans <b>${minuterie(0, S().concours.prochain)}</b></span>`, "serre");
  }
  const banniere = (i, texte) => `<div class="bann" style="${pos(0, 4, 490, 92)}"><i style="background-image:url('${Scene.url(`carte/monument_${MON[i].cle}_jour.webp`)}')"></i><div><b>${MON[i].nom}</b><p>${texte}</p><p class="petit">Bonus : ${bonusTexte(D.iles[MON[i].ile].bonus)}</p></div>${btn("voirile:m" + i, "Voir l'île", 0, "sec")}</div>`;
  const voile = () => S().brouillard > S().t;
  const INCONNUES = ["Première île", "Deuxième île", "Troisième île"], IMG_BRUME = `background:#1d5f8a url('${Scene.url("carte/brouillard_jour.webp")}') center/cover`;
  const sousBrume = i => cadre([0, 4, 490], INCONNUES[i], `<div style="height:120px;${IMG_BRUME}"></div>` + lignes([["Le brouillard se lève dans :", minuterie(0, S().brouillard), "fort"], ["Trajet par le courant divin :", `${R.courant.heures} h depuis toute cité`]]) + `<div class="texte"><p>Un brouillard épais cache cette île. Personne ne sait ce qu'elle abrite, et personne ne peut y aborder. Elle s'ouvrira au même moment pour tous les joueurs.</p><p>Un courant divin mène à cette île. Il porte chacun à la même allure : où que soit ta cité, tu as les mêmes chances que les autres.</p></div>`, btn("voirile:m" + i, "Voir sur la carte", 0, "sec"));
  function offrandes() {
    if (voile()) return sousBrume(0);
    const c = cite(), libre = Math.max(0, M.capaciteMarche(c) - M.marcheOccupe(S(), c)), tot = M.RES.reduce((s, r) => s + num("v-" + r), 0), E = X.mesTrajets(m => m.genre === "offrande");
    return croquis("offrandes") + banniere(0, "Envoie des ressources avec ton marché. Une ressource déposée vaut un point.")
      + (c.niv.marche ? cadre([0, 108, 490], `Offrande ${de(c.nom)}`, `<div class="texte">${M.RES.map(r => `<div class="ligne-res"><i style="background-image:var(--g-g_${r})"></i>${curseur("v-" + r, Math.floor(Math.min(c.res[r], libre)), NOMS[r])}</div>`).join("")}<p class="vif ${tot > libre ? "non" : ""}">Chargement : <b>${nb(tot)} / ${nb(libre)}</b></p></div>`, `<button class="btn vif" data-act="offrande" ${tot && tot <= libre ? "" : "disabled"}>Envoyer l'offrande</button><span class="petit">Arrivée en ${duree(M.dureeConvoi(c, M.lieu(S(), "m0")))} par le courant divin. Les ressources offertes ne reviennent pas.</span>`)
        : cadre([0, 108, 490], `Offrande ${de(c.nom)}`, `<div class="texte"><p>Il faut un marché pour envoyer une offrande.</p></div>`, btn("ouvrir:marche", "Voir le marché")))
      + podium(0) + cadre([0, 356, 490], "Offrandes en route", E.length ? E.map(m => `<p class="lg"><span>${ech(S().cites[m.de].nom)} : ${nb(M.RES.reduce((s, r) => s + (m.res[r] || 0), 0))} ressources</span><b>${minuterie(m.dep, m.arr)}</b></p>`).join("") : `<div class="texte"><p class="vide">Aucune.</p></div>`);
  }
  function hades() {
    if (voile()) return sousBrume(1);
    const c = cite(), h = S().monuments[1], us = M.troupesHades(S()), moi = h.joueur, ici = Object.keys(M.garnisonHades(S(), c)).length, A = S().trajets.filter(m => m.vers === "m1" && m.genre === "attaque" && (S().cites[m.de].joueur || moi) && !(m.cache > S().t && !S().cites[m.de].joueur));
    const vu = S().rapports.find(r => r.ref === "m1" && (r.vu || (r.genre === "combat" && !r.aveugle))), connu = vu && (vu.vu?.unites || vu.defApres);
    const vign = o => compte(o).length ? `<div class="pertes">${compte(o).map(([u, n]) => `<span class="vign" data-fiche="combat:${u}">${G.portrait(u)}<b>${nb(n)}</b></span>`).join("")}</div>` : `<p class="vide">Aucune troupe.</p>`;
    return croquis("hades") + banniere(1, "Prends la cité, puis défends-la. Chaque minute de règne vaut un point.") + podium(1)
      + `<div class="pile" style="${pos(0, 108, 490)}">` + cadre([0, 0, 490], h.tenant === null ? "Cité libre, tenue par les gardiens d'Hadès" : moi ? "Tu règnes sur la cité" : `Règne : ${ech(maitreN(h.tenant))}`, lignes([h.tenant !== null && ["Règne depuis :", duree(S().t - h.depuis)], ["Remparts :", `niveau ${CC.hades.mur}`]])
        + `<div class="texte">${moi ? `<b>Garnison</b>${vign(us)}` : h.tenant === null ? `<b>Gardiens</b>${vign(us)}` : connu ? `<b>Vu ${X.moment(vu.t).toLowerCase()}</b>${vign(connu)}` : `<p class="vide">Garnison inconnue. Un espion peut te renseigner.</p>`}</div>`, ici ? btn("quitterHades", `Rappeler les troupes ${de(c.nom)}`) + `<span class="petit">Sans garnison, la cité redevient libre.</span>` : undefined)
      + A.map(m => `<div class="cadre-t ${S().cites[m.de].joueur ? "" : "alerte"}"><span>${S().cites[m.de].joueur ? `Ton attaque depuis ${ech(S().cites[m.de].nom)}` : `${ech(S().cites[m.de].nom)} attaque la cité`}</span>${minuterie(m.dep, m.arr)}</div>`).join("")
      + cadre([0, 0, 490], moi ? "Renforcer la garnison" : "Assaut", `<div class="texte assaut">${X.panneauAttaque("m1", moi ? "renfort" : "attaque")}</div>`)
      + (moi ? "" : cadre([0, 0, 490], "Espionner la cité", c.niv.cachette ? curseur("c-esp", Math.floor(c.coffre), "Mise de l'espion") : `<div class="texte"><p>Il faut une grotte pour former des espions.</p></div>`, c.niv.cachette ? `<button class="btn vif" data-act="espionner:m1:c-esp" ${num("c-esp") >= D.espionnage.mise && num("c-esp") <= c.coffre ? "" : "disabled"}>Envoyer l'espion</button><span class="petit">Mise minimale : ${nb(D.espionnage.mise)} pièces d'argent. Arrivée en ${R.courant.heures} h.</span>` : undefined)) + `</div>`;
  }
  function sanctuaire() {
    if (voile()) return sousBrume(2);
    const c = cite(), max = Math.floor(M.faveur(S(), c)), n = num("of-n"), B2 = S().concours.bonus.moi, mes = S().cites.filter(x => x.joueur && x.dieu);
    return croquis("dieux") + banniere(2, "Offre la faveur produite par tes temples. Une faveur offerte vaut un point.")
      + (c.dieu ? cadre([0, 108, 490], `Offrir la faveur ${de(D.dieux[c.dieu])}`, `<div class="don">${G.dieu(c.dieu)}<div>${jaugeFaveur(c)}<p class="petit">${ech(c.nom)} : +${nb(M.prodFaveur(S(), c))} par heure</p></div></div>${curseur("of-n", max, "Faveur à offrir")}`, `<button class="btn vif" data-act="offrirFaveur" ${n >= CC.donFaveurMin && n <= max ? "" : "disabled"}>Offrir aux dieux</button><span class="petit">Au moins ${CC.donFaveurMin}. Le don arrive aussitôt.</span>`)
        : cadre([0, 108, 490], "Offrir de la faveur", `<div class="texte"><p>${ech(c.nom)} ne vénère aucune divinité.</p></div>`, btn("temple:dieu", "Ouvrir le temple")))
      + cadre([0, 288, 490], "Récompense des dieux", lignes([...CC.bonusFaveur.map((b, i) => [`${medaille(i)} Faveur dans toutes tes villes, jusqu'au podium suivant :`, `+${pct(b)}`]), ["Ton bonus actuel :", B2 ? `+${pct(B2)}` : "aucun", B2 ? "fort" : "gris"], ["Production de toutes tes villes :", `+${nb(mes.reduce((s, x) => s + M.prodFaveur(S(), x), 0))} par heure`]])) + podium(2);
  }
  function olympe() {
    const C = S().concours, tous = ["moi", ...M.maitres(S())].map(k => ({ k, n: C.victoire[k] || 0 })).sort((a, b) => b.n - a.n || (b.k === "moi") - (a.k === "moi"));
    const nomC = k => k === "moi" ? "Toi" : ech(S().cites[k].nom);
    return MON.map((m, i) => { const L = M.rangs(S(), m.cle).slice(0, 3); return `<section class="cadre ile-c" style="${pos(i * 258, 4, 248)}"><h4>${voile() ? INCONNUES[i] : m.titre}</h4><div class="corps"><button class="vue-ile" data-act="ouvrir:m${i}" aria-label="Ouvrir ${ech(voile() ? INCONNUES[i] : m.titre)}"><i style="${voile() ? IMG_BRUME : `background-image:url('${Scene.url(`carte/monument_${m.cle}_jour.webp`)}')`}"></i></button>${[0, 1, 2].map(r => `<p class="lg rg ${L[r]?.k === "moi" ? "fort moi" : ""}">${medaille(r)}<span>${L[r] ? nomC(L[r].k) : "à prendre"}</span><b>${L[r] ? nb(L[r].n) : ""}</b><em>+${CC.podium[r]}</em></p>`).join("")}</div><footer>${voile() ? `<span>Brouillard : <b>${minuterie(0, S().brouillard)}</b></span>` : btn("ouvrir:m" + i, ["Faire une offrande", S().monuments[1].joueur ? "Défendre la cité" : "Attaquer la cité", "Offrir de la faveur"][i])}</footer></section>`; }).join("")
      + cadre([0, 274, 376], "Points de victoire", `<div class="defile">${tous.map((x, r) => `<p class="lg rg ${x.k === "moi" ? "fort moi" : ""}"><i class="med ${r < 3 && x.n ? "m" + (r + 1) : ""}">${r + 1}</i><span>${ech(maitreN(x.k))}</span><b>${nb(x.n)}</b></p>`).join("")}</div>`, voile() ? `<span>Les îles s'ouvrent dans <b>${minuterie(0, S().brouillard)}</b></span>` : `<span>Prochains podiums dans <b>${minuterie(0, C.prochain)}</b></span>`)
      + cadre([388, 274, 376], "Derniers podiums", `<div class="defile">${C.podiums.length ? C.podiums.map(p => `<div class="hist"><b>Fin du jour ${M.jour(p.t - 60)}</b>${MON.map(m => `<span>${m.titre.replace(/^Île (de |d'|des )/, "")} : ${p[m.cle].map((x, r) => `${medaille(r)}${S().cites[x.k] || x.k === "moi" ? nomC(x.k) : ""}`).join(" ") || "personne"}</span>`).join("")}</div>`).join("") : `<div class="texte"><p class="vide">${voile() ? "Le premier podium tombera à minuit, une fois les îles ouvertes." : "Le premier podium tombe à minuit."}</p></div>`}</div>`);
  }

  // ---------- Villages de paysans ----------
  // Disposition des captures de Grepolis : habitants, développement et plafond du jour à gauche, un onglet à droite.
  const VI = D.village, OV = { demande: ["Demande", n => "Demande " + de(n)], pillage: ["Pillage", n => "Pillage " + de(n)], unites: ["Unités", n => "Demande d'unités à " + n], developpement: ["Développement", n => "Développement " + de(n)], commerce: ["Commerce", n => "Commerce avec " + n] };
  const imageV = n => `url('${Scene.url(`villages/${n}.webp`)}')`, court = s => { const h = Math.floor(s / 3600), m = Math.round(s % 3600 / 60); return h ? `${h} h${m ? " " + String(m).padStart(2, "0") : ""}` : s < 60 ? `${s} s` : `${m} min`; };
  const faucille = `<svg class="faucille" viewBox="0 0 24 20" aria-hidden="true"><path d="M3 5C8-1 17 2 17 9c0 2-1 4-2 5 0-6-5-10-12-9z" fill="#c9ccd0" stroke="#33302a"/><path d="M14 13l7 5" stroke="#5b2a17" stroke-width="3.6" stroke-linecap="round"/></svg>`;
  const pile = `<i class="pic pile-r" style="background-image:var(--g-r_tout)"></i>`, montre = `<img class="ic" src="${Scene.url("icones/temps.webp")}" alt="" draggable="false">`;
  const crans = v => `<span class="crans" role="img" aria-label="Niveau ${v.niv} sur ${VI.max}">${Array.from({ length: VI.max }, (_, i) => `<i class="${i < v.niv ? "plein" : ""}"></i>`).join("")}</span>`;
  const teinteH = h => h >= 60 ? "" : h >= 25 ? "moyenne" : "basse";
  const jaugeH = (v, h = Math.floor(M.humeur(S(), v))) => `<b class="humeur ${teinteH(h)}">${h} %</b>`;
  const cote = v => { const recu = M.recuVillage(S(), v), h = Math.floor(M.humeur(S(), v));
    return `<aside class="cote-v">${v.conquis ? `<div data-bulle="Humeur du village. Elle baisse quand tu pilles ou demandes des unités, et remonte de ${VI.humeurParHeure} points par heure. Sous ${VI.revolte.seuil} %, chaque nouvel abus peut soulever le village."><i class="${teinteH(h)}" style="background-image:${imageV("habitants")}"></i>${jaugeH(v, h)}</div>` : ""}<div data-bulle="Développement : niveau ${v.niv} sur ${VI.max}"><i style="background-image:${imageV("paysage")}"></i>${crans(v)}</div>${v.conquis ? `<p data-bulle="Ressources données aujourd'hui, et maximum par jour. Le compte repart à minuit.">${nb(recu)} / ${nb(VI.parJour)}</p>` : ""}</aside>`; };
  const attenteV = v => `<p class="prochaine">${v.pret > S().t ? `Prochaine demande : ${minuterie(S().t, v.pret)}` : "Le village est prêt"}</p>`;
  const risqueV = (v, perte) => { if (!perte) return ["", ""]; const p = Math.round(M.risqueRevolte(S(), v, perte) * 100); return p ? [`<small class="risque-v">Révolte : ${p} %</small>`, `\nRisque de révolte : ${p} %. Le village redeviendrait libre et prendrait les armes.`] : ["", ""]; };
  function cartesV(v, pillage) { // demandes ou pillages
    const c = cite(), L = D.tributs.map((t, i) => [t, i]).filter(([t]) => !t.tech || M.sait(c, t.tech)).sort((a, b) => a[0].min - b[0].min); if (!pillage && !M.refusTribut(S(), c, v, "t")) L.splice(0, L.length, [null, "t"], ...L.slice(0, 3)); // la demande courte du tutoriel, à la place de la plus longue
    return `<div class="scene-v ${L.length > 4 ? "double" : ""}" style="background-image:${imageV(pillage ? "pillage" : "demande")}">${attenteV(v)}<div class="cartes-v">${L.map(([, i]) => { const o = M.offreTribut(c, v, i, pillage), r = M.refusTribut(S(), c, v, i, pillage), rv = pillage && !r ? risqueV(v, o.humeur) : ["", ""];
      return `<button class="carte-v ${pillage ? "rouge" : ""}" data-act="tribut:${v.id}:${i}${pillage ? ":pillage" : ""}" ${r ? "disabled" : ""} data-bulle="${r ? ech(r) : `${nb(o.gain)} de bois, de pierre et d'argent, tout de suite. Le village se repose ensuite ${court(o.repos)}.${rv[1]}`}">${rv[0]}<span>${pile}${nb(o.gain)}</span><span>${montre}${court(o.repos)}</span>${pillage ? `<span>${faucille}-${o.humeur}</span>` : ""}<em>${pillage ? "Piller" : "Demander"}</em></button>`; }).join("")}</div></div>`;
  }
  const uniteV = v => { const c = cite();
    return `<div class="scene-v" style="background-image:${imageV("demande")}">${attenteV(v)}<div class="cartes-v">${VI.unites.map((_, k) => { const o = M.offreUnites(v, k, c), r = M.refusUnites(S(), c, v, k), rv = r ? ["", ""] : risqueV(v, o.humeur);
      return `<button class="carte-v troupe" data-act="unitesV:${v.id}:${k}" ${r ? "disabled" : ""} data-bulle="${r ? ech(r) : `${o.n} ${plur(o.u, o.n)} pour ${ech(c.nom)}, sans rien payer${rv[1]}`}">${rv[0]}<span class="qui">${G.portrait(o.u)}<b>+${o.n}</b></span><span>${montre}${court(o.repos)}</span><span>${faucille}-${o.humeur}</span><em>Demander</em></button>`; }).join("")}</div></div>`; };
  function developpementV(v) {
    const c = cite(), max = v.niv >= VI.max, but = VI.niveaux[v.niv], reste = M.resteVillage(v), q = Object.fromEntries(M.RES.map(r => [r, num("dv-" + r)])), tot = M.RES.reduce((s, r) => s + q[r], 0), trop = M.RES.some(r => q[r] > c.res[r]) || tot > reste;
    return `<div class="feuille-v"><div class="haut-v"><i style="background-image:${imageV("fanion")}"></i><p>Tes villes de l'île peuvent envoyer des ressources pour développer le village.${max ? "" : `<br>Au niveau ${v.niv + 1}, il donnera <b>${Math.round((VI.parNiveau[v.niv] / VI.parNiveau[v.niv - 1] - 1) * 100)} % de ressources en plus</b>.`}</p></div>${max ? "<p><b>Niveau maximal atteint.</b></p>" : `<p><b>Ressources requises pour le niveau ${v.niv + 1} :</b></p><div class="barre-v"><i style="width:${v.dev / but * 100}%"></i><i class="ajout vif" style="width:${Math.min(1, (v.dev + tot) / but) * 100}%"></i><b>${nb(v.dev)} / ${nb(but)}</b></div>
      <div class="envoi-v">${M.RES.map(r => { const m = Math.max(0, Math.floor(Math.min(c.res[r], reste - tot + q[r]))); return `<div><i class="pic" style="background-image:var(--g-g_${r})"></i><div class="compteur"><button data-act="pas:dv-${r}:-100:${m}" aria-label="100 de moins">▼</button><input id="dv-${r}" class="vif" inputmode="numeric" autocomplete="off" aria-label="${NOMS[r]}" placeholder="0" value="${ech(X.form["dv-" + r] ?? "")}"><button data-act="pas:dv-${r}:100:${m}" aria-label="100 de plus">▲</button></div><button class="lien" data-act="max:dv-${r}:${m}">Max ${nb(m)}</button></div>`; }).join("")}</div>
      <p class="rang"><button class="btn vif" data-act="developper:${v.id}" ${tot && !trop ? "" : "disabled"}>Envoyer ressources</button><span class="${trop ? "non" : "petit"}">${trop ? (tot > reste ? `Il ne manque que ${nb(reste)} ressources.` : "Ressources insuffisantes.") : `N'importe quelle ressource convient. Depuis ${ech(c.nom)}.`}</span></p>`}</div>`;
  }
  function commerceV(v) {
    const c = cite(), { veut, donne } = M.paireVillage(v), taux = M.tauxVillage(S(), v), cap = M.capaciteMarche(c), libre = Math.max(0, cap - M.marcheOccupe(S(), c)), E = VI.echange;
    if (!c.niv.marche) return `<div class="feuille-v"><p>Il faut un marché à ${ech(c.nom)} pour échanger avec le village.</p><p class="rang">${btn("ouvrir:marche", "Voir le marché")}</p></div>`;
    const max = Math.floor(Math.min(c.res[veut], libre)), id = "tr-n"; if (X.form[id] === undefined) X.form[id] = String(E.min);
    const q = num(id), r = M.refusTroc(S(), c, v, q), d = M.dureeConvoi(c, v), haut = Math.max(E.min, max), box = x => `<i class="case-r" style="background-image:var(--g-g_${x})" role="img" aria-label="${NOMS[x]}" data-bulle="${NOMS[x]}"></i>`;
    return `<div class="feuille-v troc"><p><b>Capacité disponible : ${nb(libre)} / ${nb(cap)}</b></p><div class="ardoise"><div class="duo"><div><b>Tu paies</b><span><i class="fl-v">▲</i>${box(veut)}</span><input id="${id}" class="vif" inputmode="numeric" autocomplete="off" aria-label="${NOMS[veut]} à payer" value="${ech(X.form[id])}"></div><strong data-bulle="Le taux baisse à chaque échange, puis remonte avec le temps, jusqu'à 1 : ${String(E.taux).replace(".", ",")}">1 : ${taux.toFixed(2).replace(".", ",")}</strong><div><b>Tu reçois</b><span>${box(donne)}<i class="fl-v verte">▼</i></span><output class="vif">${nb(q * taux)}</output></div></div>
      <div class="reglette"><button class="borne" data-act="max:${id}:${E.min}">${nb(E.min)}</button><button class="borne" data-act="pas:${id}:-100:${haut}" aria-label="100 de moins">◀</button><input type="range" id="g-${id}" class="vif" min="${E.min}" max="${haut}" value="${Math.max(E.min, Math.min(q, haut))}" ${max > E.min ? "" : "disabled"} aria-label="${NOMS[veut]} à payer" style="--p:${haut > E.min ? (Math.min(q, haut) - E.min) / (haut - E.min) * 100 : 0}%"><button class="borne" data-act="pas:${id}:100:${haut}" aria-label="100 de plus">▶</button><button class="borne" data-act="max:${id}:${haut}" data-bulle="Maximum">${nb(haut)}</button></div>
      <button class="btn vif" data-act="troquer:${v.id}" ${r ? "disabled" : ""}>Commerce</button></div><p class="vif ${r ? "non" : ""}">${r || `Trajet : <b>${duree(d)}</b>. Arrivée ${quand(S().t + d)}.`}</p></div>`;
  }
  const infoV = v => { const c = cite(), attente = v.pret > S().t, { veut, donne } = M.paireVillage(v);
    return `<div class="feuille-v infos">${lignes([["Île :", D.iles[v.ile].nom], ["Niveau de développement :", `${v.niv} / ${VI.max}`], ["Humeur :", `${Math.floor(M.humeur(S(), v))} % (+${VI.humeurParHeure} par heure)`], ["Révolte :", `possible sous ${VI.revolte.seuil} % d'humeur`], ["Prochaine demande :", attente ? minuterie(S().t, v.pret) : "tout de suite"], ["Ressources données aujourd'hui :", `${nb(M.recuVillage(S(), v))} / ${nb(VI.parJour)}`], ["Commerce :", `${NOMS[veut].toLowerCase()} contre ${NOMS[donne].toLowerCase()}, 1 : ${M.tauxVillage(S(), v).toFixed(2).replace(".", ",")}`], ["Les ressources vont à :", ech(c.nom)]])}<p class="petit">Une demande, un pillage ou une demande d'unités lance le même temps de repos.</p></div>`; };
  const capitaine = () => `<div class="capitaine"><i style="background-image:${imageV("capitaine")}"></i><div><p>Le <b class="nom-c">capitaine</b> gérera tous les villages de paysans en un seul clic.</p><p class="rang"><span data-bulle="Le capitaine n'existe pas encore dans le jeu">${btn("", "Bientôt", 1)}</span>${btn("page:villages", "Aperçu des villages")}</p></div></div>`;
  const ongletsV = (v, o) => v.conquis && !M.assiege(S(), v) ? Object.entries(OV).map(([k, [n]]) => onglet(n, `ov:${v.id}:${k}`, k === o)).join("") : "";
  function village(v, o, dedans) { // dedans : onglets posés dans la fenêtre, sur téléphone
    const c = cite(), mes = S().cites.filter(x => x.joueur && x.ile === v.ile);
    if (M.assiege(S(), v)) { const e = M.etatDiscipline(S()).enRoute; return `<div class="village-v">${cote(v)}<div class="feuille-v"><div class="haut-v"><i style="background-image:${imageV("fanion_rouge")}"></i><div><p><b class="non">Une bande de frondeurs encercle le village.</b> Tant qu'elle est là, il ne peut rien te donner.</p>${e ? `<p class="suivi">Tes soldats arrivent dans <b>${minuterie(e.dep, e.arr)}</b></p>` : `<p>Envoie au moins ${D.discipline.soldats} soldats à son secours.</p>`}</div></div>${c.ile === v.ile ? X.panneauAttaque(v.id, "renfort") : `<p class="non">Les renforts doivent partir d'une ville de cette île.</p>`}</div></div>`; }
    if (!v.conquis) return `<div class="village-v">${cote(v)}<div class="feuille-v"><div class="haut-v"><i style="background-image:${imageV("fanion_rouge")}"></i><div><p>Ce village n'obéit encore à personne. Bats sa garde pour lui demander des ressources et des unités.</p><p><b>Garde :</b> ${compte(v.garde).map(([u, n]) => `${n} ${plur(u, n)}`).join(", ") || "aucune"}</p></div></div>${c.ile === v.ile ? X.panneauAttaque(v.id, "attaque") : `<p class="non">Il te faut une ville sur cette île pour attaquer ce village.</p>`}</div></div>`;
    const corps = c.ile !== v.ile ? `<div class="feuille-v"><p class="non">Il te faut une ville sur cette île pour profiter de ce village.</p></div>` : { demande: () => cartesV(v), pillage: () => cartesV(v, true), unites: () => uniteV(v), developpement: () => developpementV(v), commerce: () => commerceV(v) }[o]?.() || infoV(v);
    return `${dedans ? `<nav class="onglets-v">${ongletsV(v, o)}</nav>` : ""}<div class="village-v">${cote(v)}${corps}</div>${mes.length > 1 ? `<p class="pour-v">Pour la ville : ${mes.map(x => `<button class="btn sec" data-act="villeV:${x.id}" aria-pressed="${x === c}">${ech(x.nom)}</button>`).join("")}</p>` : ""}${o === "demande" || o === "pillage" ? capitaine() : ""}`;
  }
  const titreV = (v, o) => M.assiege(S(), v) ? v.nom + " : village encerclé" : v.conquis ? OV[o]?.[1](v.nom) || v.nom : v.nom + " : village libre";

  // ---------- Bâtiment pas encore construit ----------
  function chantier(b) {
    const c = cite(), n = M.prochainNiveau(c, b), pop = M.popBat(b, n);
    return croquis(b) + cadre([0, 4, 490], B[b].nom, `<div class="texte"><p>${B[b].texte}</p>${n > 1 ? "<p><b>En construction.</b></p>" : `<p>Coût du premier niveau :</p>${cout(c, M.coutBat(b, 1, c), M.tempsBat(c, b, 1)).replace("</div>", pop ? `<span>${ic("pop")}${pop}</span></div>` : "</div>")}`}</div>`, n > 1 ? "" : agrandir(b))
      + cadre([504, 4, 260], "Conditions", lignes(Object.entries(B[b].requis).map(([x, l]) => [`<button class="lien" data-act="ouvrir:${x}">${B[x].nom}</button> niveau ${l}`, c.niv[x] >= l ? pic("t_ok") : `${c.niv[x]} / ${l}`, c.niv[x] >= l ? "" : "mauvais"])) || `<p class="lg">Aucune</p>`, undefined, "serre");
  }

  const VUES = { conseil: senat, entrepot, ferme, scierie: () => production("scierie", "b"), carriere: () => production("carriere", "p"), mine: () => production("mine", "a"), caserne: () => recrutement("caserne"), port: () => recrutement("port"), academie, marche, cachette: grotte, muraille: remparts, temple };
  const VUES_ILES = { olympe, m0: offrandes, m1: hades, m2: sanctuaire };
  const fenetre = b => VUES_ILES[b] ? `<div class="toile">${VUES_ILES[b]()}</div>` : b === "agora" ? `<div class="toile">${sel("o-agora", "simulateur") === "culture" ? culture() : simulateur()}</div>` : `<div class="toile">${b === "conseil" ? croquis(b) : ""}${cite().niv[b] || b === "conseil" ? VUES[b]() : chantier(b) + (b === "muraille" ? troupesVille(204) : "")}</div>`;
  const onglet = (t, act, actif) => `<button data-act="${act}" ${actif ? 'aria-current="page"' : ""}>${t}</button>`;
  const onglets = b => ILES[b] ? [["olympe", "Victoire"], ...(voile() ? ["Île 1", "Île 2", "Île 3"] : ["Déméter", "Hadès", "Dieux"]).map((n, i) => ["m" + i, n])].map(([k, n]) => onglet(n, "ouvrir:" + k, k === b)).join("") : b === "agora" ? onglet("Simulateur", "choisir:o-agora:simulateur", sel("o-agora", "simulateur") !== "culture") + onglet("Culture", "choisir:o-agora:culture", sel("o-agora", "simulateur") === "culture") : b === "conseil" ? onglet("Développement", "ouvrir:conseil", 1) : b === "temple" && cite().niv.temple ? [["dieu", "Temple"], ["sorts", "Sorts"], ["ames", titreAmes()]].map(([k, n]) => onglet(n, "temple:" + k, sel("o-temple", "dieu") === k)).join("") + `<span class="futur-o" data-bulle="Les artefacts n'existent pas encore dans le jeu"><button disabled>Artefacts</button></span>` : b === "marche" && cite().niv.marche ? [["echange", "Échange"], ["envoi", "Envoi"], ["convois", "Convois"]].map(([k, n]) => onglet(n, "choisir:o-marche:" + k, sel("o-marche", "echange") === k)).join("") : b === "muraille" && cite().niv.muraille ? [["defense", "Défense"], ["combats", "Combats"], ["ames", titreAmes()]].map(([k, n]) => onglet(n, "choisir:o-muraille:" + k, sel("o-muraille", "defense") === k)).join("") : "";
  return { voile, titreIles: b => voile() && ILES[b] && b !== "olympe" ? "Île inconnue" : ILES[b], village, titreV, ongletsV, crans, jaugeH, imageV, ILES, bonusTexte, fenetre, onglets, fiche, simuler, inserer };
};
