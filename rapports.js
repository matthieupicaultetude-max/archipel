// ============================================================
// RAPPORTS ET NOTIFICATIONS, d'après quatre captures de Grepolis (cotes divisées par 1,5).
// La liste et les fiches vivent dans la fenêtre « Rapports » ; les notifications tombent en bas à droite.
// ============================================================
const Rapports = X => {
  const D = DONNEES, M = Moteur, G = Dessins, U = D.unites, B = D.batiments, { nb, ech, de, btn, ic, pic, plur, compte, moment } = X;
  const S = () => X.S, form = () => X.form, PAR_PAGE = 12, mur = n => pic("rap_" + n), im = f => `url('${Scene.url(f)}')`;
  const pluriel = n => /^Les /.test(n), verbe = (n, un, des) => pluriel(n) ? des : un, minus = n => n.replace(/^(Les?|La) /, x => x.toLowerCase());

  // ---------- Ce que dit un rapport ----------
  const TYPES = { tout: "Tout", attaque: "Attaques", defense: "Défenses", soutien: "Soutiens", espion: "Espionnage", pillage: "Pirates", sort: "Sorts" };
  const typeDe = r => r.genre === "combat" ? r.offensif ? "attaque" : "defense" : r.genre;
  const titre = r => ({
    combat: () => r.cachette ? `${r.de} pille la cachette pirate` : `${r.de} ${verbe(r.de, "attaque", "attaquent")} ${r.defSiege ? "ton siège " + de(r.vers) : minus(r.vers)}`,
    soutien: () => `${r.de} soutient ${r.siege ? "le siège " + de(r.vers) : minus(r.vers)}`,
    espion: () => r.oracle || r.assaut ? `${r.de} observe ${r.vers}` : `${r.de} espionne ${r.ref === "k" ? "la cachette pirate" : minus(r.vers)}`,
    pillage: () => r.bon ? `${r.vers} repousse ${minus(r.de)}` : `${r.de} pille ${r.vers}`,
    sort: () => `${D.sorts[r.sort]?.nom || "Sort divin"} sur ${r.vers}`,
    commerce: () => r.troc ? `Échange de ${r.de} avec ${r.vers}` : `${r.de} ravitaille ${r.vers}`,
  }[r.genre]?.() || "Rapport");
  const issue = r => ({ combat: r.siege ? "Siège" : r.bon ? "Victoire" : "Défaite", espion: r.bon ? "Réussi" : "Échec", pillage: r.bon ? "Repoussés" : "Pillage" }[r.genre] || "");
  // Image du milieu, reprise en petit dans la liste et sur les notifications
  const sujet = r => { const f = { soutien: "interface/rap_soutien.webp", combat: "interface/rap_attaque.webp", espion: r.oracle ? "icones/bat_temple.webp" : "recherches/espionnage.webp", pillage: "carte/drapeau_pirate.webp", commerce: "recherches/butin.webp", sort: D.sorts[r.sort] ? `mythes/sort_${r.sort}.webp` : "interface/i_eclair.webp" }[r.genre]; return im(r.pirate || r.cachette ? "carte/drapeau_pirate.webp" : f); };

  // ---------- Liste ----------
  const commerce = () => X.ouvert?.x === "commerce";
  function liste() { // rapports de l'onglet, après filtre et recherche
    const t = form()["rap-type"] || "tout", q = (form()["rap-cherche"] || "").trim().toLowerCase(), com = commerce();
    return S().rapports.filter(r => (r.genre === "commerce") === com && (com || t === "tout" || typeDe(r) === t) && (!q || titre(r).toLowerCase().includes(q)));
  }
  const choisis = () => { const C = form()["rap-choix"] || []; return liste().filter(r => C.includes(r.id)).map(r => r.id); };
  const coche = (act, oui, nom) => `<button class="coche-r" role="checkbox" data-act="${act}" aria-checked="${oui}" aria-label="${ech(nom)}"></button>`;
  function vueListe() {
    const L = liste(), C = choisis(), n = Math.max(1, Math.ceil(L.length / PAR_PAGE)), p = Math.min(n, Math.max(1, +form()["rap-page"] || 1)), t = form()["rap-type"] || "tout", com = commerce(), filtre = t !== "tout" && !com || form()["rap-cherche"];
    return `<div class="page-r"><section class="boite-r liste-r"><header><b>Rapports</b><span>Total : ${L.length}</span></header>
      <div class="outils-r">${mur("dossier")}<b>${com ? "Commerce" : "Boîte de réception"}</b>${com ? "" : `<select id="rap-type" aria-label="Type de rapport">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}" ${k === t ? "selected" : ""}>${v}</option>`).join("")}</select>`}<input id="rap-cherche" type="search" autocomplete="off" placeholder="Rechercher" aria-label="Rechercher un rapport" value="${ech(form()["rap-cherche"] || "")}"></div>
      <div class="lignes-r" data-defile="rapports">${L.slice((p - 1) * PAR_PAGE, p * PAR_PAGE).map(r => `<div class="ligne-r ${r.lu ? "" : "neuve"}"><button data-act="rapport:${r.id}"><i style="background-image:${sujet(r)}"></i><span>${ech(titre(r))}</span>${issue(r) ? `<em class="${r.bon ? "oui" : "non"}">${issue(r)}</em>` : "<em></em>"}<small>${moment(r.t)}</small></button>${coche("cocherR:" + r.id, C.includes(r.id), "Choisir : " + titre(r))}</div>`).join("") || `<p class="vide-l">${filtre ? "Aucun rapport ne correspond à ta recherche." : com ? "Aucun échange pour l'instant. L'arrivée de tes convois et de tes échanges s'affichera ici." : "Aucun rapport pour l'instant. Combats, soutiens et espionnages s'afficheront ici."}</p>`}</div>
      <footer><span>Page : <b>${p}</b> / ${n}</span><button class="tourne-r" data-act="pageR:${p - 1}" ${p > 1 ? "" : "disabled"} aria-label="Page précédente">◀</button><button class="tourne-r" data-act="pageR:${p + 1}" ${p < n ? "" : "disabled"} aria-label="Page suivante">▶</button><span class="tout-r">Tout marquer ${coche("cocherR:tout", L.length > 0 && C.length === L.length, "Tout marquer")}</span></footer></section>
      <div class="actions-r">${btn("lireR:tout", "Tout marquer comme lu", !L.some(r => !r.lu))}${btn("lireR", "Marquer comme lu", !C.length)}${btn("effacerR:tout", form()["rap-sur"] ? "Confirmer : tout effacer" : "Tout effacer", !L.length)}${btn("effacerR", "Supprimer", !C.length)}</div></div>`;
  }

  // ---------- Fiche d'un rapport ----------
  const camp = (r, i) => { const nom = i ? r.vers : r.de, c = S().cites.find(x => x.nom === nom), k = r.camps?.[i] || (r.camps ? null : c && { moi: !!c.joueur, m: M.maitre(c), n: c.niv.conseil }); return { nom, c, k }; };
  function vignette({ k }, r, i) { // la ville telle qu'elle était, posée sur son rivage, avec son étendard
    const nom = i ? r.vers : r.de, ref = i || r.genre === "pillage" ? String(r.ref || "") : "", pirate = /irate|andits|^Une bande/.test(nom) || /^[bp]\d/.test(ref) && (i || r.genre === "pillage"), v = ref[0] === "v" && i;
    const f = k ? `carte/villes/ville_1_${Math.max(1, Scene.stade(k.n))}_jour.webp` : v ? "carte/villages/village_2_jour.webp" : ref === "m1" ? "carte/monument_hades_jour.webp" : ref === "k" ? "carte/cachette_pirate_jour.webp" : ref[0] === "p" ? "carte/avantposte_pirate_jour.webp" : pirate ? "carte/bateau_pirate_jour.webp" : "";
    return `<i class="vue-r"><i style="background-image:${f ? im(f) : sujet(r)}"></i>${k || v ? `<i class="fanion-r" style="background-image:${im(`carte/marqueurs/drapeau_${k?.moi || v && r.genre !== "combat" ? "bleu" : "rouge"}.webp`)}"></i>` : ""}</i>`;
  }
  function maitre({ nom, k }, r, i) {
    if (k) return k.moi ? X.joueur() : k.pnj ? `Bandits de ${D.recit.chef}` : `Maître ${de(S().cites[k.m]?.nom || nom)}`;
    const ref = i || r.genre === "pillage" ? String(r.ref || "") : ""; return ref[0] === "v" ? "Village de paysans" : ref === "m1" ? "Île d'Hadès" : /^[bp]\d|^k$/.test(ref) ? "Pirates" : "";
  }
  function entete(r) {
    const cote = i => { const q = camp(r, i), siege = i && r.defSiege, nom = siege ? "Ton siège" : q.nom, sous = siege ? "devant " + q.nom : maitre(q, r, i); return `<div class="ville-r ${i ? "droite" : ""}">${vignette(q, r, i)}<span>${q.c && !siege ? `<button class="lien" data-act="lieu:${q.c.id}">${ech(nom)}</button>` : `<b>${ech(nom)}</b>`}${sous ? `<small>${ech(sous)}</small>` : ""}</span></div>`; };
    const seul = r.genre === "sort" || r.assaut || r.oracle; // la cible n'est pas toujours une ville
    return `<div class="tete-r">${cote(0)}<div class="milieu-r"><i style="background-image:${sujet(r)}"></i></div>${seul && !camp(r, 1).k ? `<div class="ville-r droite"><span><b>${ech(r.vers.replace(/^./, x => x.toUpperCase()))}</b></span></div>` : cote(1)}</div>`;
  }
  const tuile = (u, n, perte) => `<span class="unite-r" data-fiche="combat:${u}"><span class="vign" role="img" aria-label="${nb(n)} ${ech(plur(u, n))}${perte === undefined ? "" : `, ${nb(perte)} perdus`}">${G.portrait(u)}<b>${nb(n)}</b></span>${perte === undefined ? "" : `<small class="${perte ? "non" : ""}">-${nb(perte)}</small>`}</span>`;
  const troupes = (av, ap) => { // navires d'abord, puis soldats, comme sur la capture
    const L = Object.keys(U).filter(u => av?.[u] > 0), T = [L.filter(u => U[u].mer), L.filter(u => !U[u].mer)].filter(l => l.length);
    return T.map(l => `<div class="unites-r">${l.map(u => tuile(u, av[u], ap ? av[u] - (ap[u] || 0) : undefined)).join("")}</div>`).join("") || `<p class="vide-r2">Aucune troupe</p>`;
  };
  const caisses = (o, plus = "") => `<div class="caisses-r">${M.RES.map(k => `<span><i data-bulle="${D.ressources[k]}"><i style="background-image:var(--g-g_${k})"></i></i><b>${nb(o?.[k] || 0)}</b></span>`).join("")}${plus}</div>`;
  const perdu = (av, ap) => { const P = { b: 0, p: 0, a: 0, f: 0, pop: 0 }; for (const [u, n] of compte(av)) { const k = n - (ap[u] || 0), x = U[u]; if (k > 0) { M.RES.forEach((r, i) => { P[r] += k * (x.cout?.[i] || 0); }); P.f += k * (x.faveur || 0); P.pop += k * x.pop; } } return P; };
  function combat(r) {
    const A = perdu(r.attAvant, r.attApres), Z = r.aveugle ? null : perdu(r.defAvant, r.defApres), total = o => M.RES.reduce((s, k) => s + (o[k] || 0), 0), mur0 = r.murAvant || 0, ch = Math.round(r.chance * 100);
    const sorts = (L = [], O = []) => (L || []).length || O.length ? `<div class="sorts-r">${(L || []).map(s => `<span data-fiche="sort:${s}" role="img" aria-label="${ech(D.sorts[s].nom)}">${G.sort(s)}</span>`).join("")}${O.map(o => D.gardes[o] ? `<span data-bulle="${ech(`${D.gardes[o].nom} : défense +${Math.round(D.gardes[o].effet.terre * 100)} %`)}" role="img" aria-label="${ech(D.gardes[o].nom)}">${o === "zone" ? pic("i_drapeau") : `<svg viewBox="-34 -126 68 132" width="24" height="40">${Zones.colosse()}</svg>`}</span>` : `<span data-fiche="objet:${o}:0" role="img" aria-label="${ech(D.objets[o].nom)}">${X.objet(o, 1)}</span>`).join("")}</div>` : "";
    const essai = p => `<button class="essai-r" data-act="simulerC:${r.id}:${p}" data-bulle="Reprendre ces troupes dans le simulateur" aria-label="Reprendre ces troupes dans le simulateur">${mur("simuler")}</button>`;
    const rang = (k, i) => `<span>${nb(A[k])}</span><i>${i}</i><span>${Z ? nb(Z[k]) : "?"}</span>`;
    const mots = [
      r.cachette && ["oui", "Personne ne gardait la cachette. Tes soldats rapportent tout le trésor."],
      r.conquete && ["oui", r.ref === "m1" ? "Tu tiens la Cité d'Hadès. Tes survivants y restent en garnison." : `${r.vers} t'appartient désormais.`],
      r.siege && ["oui", `Les défenseurs sont battus. Le siège commence : si ton navire de colons tient ${D.reglages.siege.heures} heures, ${r.vers} sera à toi.`],
      r.defSiege && (r.bon ? ["oui", "Le navire de colons a tenu : le siège continue."] : ["non", "Le navire de colons a coulé : le siège est rompu."]),
      r.navale?.percee && ["", "La flotte d'attaque est perdue, mais une partie des transports a percé la défense."],
      r.navale && !r.aveugle && !r.navale.gagne && !r.navale.percee && ["", "La flotte d'attaque a été battue en mer : aucun soldat n'a débarqué."],
      compte(r.gain).length && ["oui", `Troupes gagnées : ${compte(r.gain).map(([u, n]) => `${nb(n)} ${plur(u, n)}`).join(", ")}. Elles rentrent avec ta flotte.`],
      r.reste && ["", `Il reste ${nb(total(r.reste))} ressources dans le repaire. Reviens les chercher avant les autres.`],
      r.vent && ["", "Le vent d'Éole a porté cette attaque : personne ne l'a vue venir."],
      compte(r.ames).length && ["oui", `Âmes recueillies : ${compte(r.ames).map(([u, n]) => `${nb(n)} ${plur(u, n)}`).join(", ")}.`],
      r.grele && ["oui", `Grêle de pierres. ${r.grele}`],
    ].filter(Boolean);
    return `<div class="combat-r"><div class="camp-r">${sorts(r.sortsAtt, r.objetsAtt)}<p>${mur("trefle")}Chance : ${ch > 0 ? "+" : ch < 0 ? "−" : ""}${Math.abs(ch)} %</p>${troupes(r.attAvant, r.attApres)}${essai("a")}</div>
      <div class="bilan-r"><h4 class="${r.bon ? "oui" : "non"}">${r.siege ? "Victoire : le siège commence" : issue(r)}</h4>${r.butin ? `<h4>${r.offensif ? "Ressources reçues" : "Ressources volées"} :</h4>${caisses(r.butin, r.vol ? `<span><i data-bulle="Faveur volée">${pic("i_eclair")}</i><b>${nb(r.vol)}</b></span>` : "")}<h4 class="trait-r">Butin : ${nb(total(r.butin))}${r.cap ? ` / ${nb(r.cap)}` : ""}</h4>` : ""}
        <h4>Pertes :</h4><div class="pertes-r" role="group" aria-label="Valeur des troupes perdues, attaquant puis défenseur">${M.RES.map(k => rang(k, ic(k))).join("")}${A.f || Z?.f ? rang("f", pic("i_eclair")) : ""}${rang("pop", mur("peuple"))}</div>${r.pc === undefined ? "" : `<h4 class="trait-r">Points de combat reçus :</h4><p class="points-r" data-bulle="Un point par unité tuée à un autre joueur. Ils paient les marches de la victoire, à l'agora.">${r.pc === null ? "aucun" : nb(r.pc)}</p>`}</div>
      <div class="camp-r droite">${r.aveugle ? `<p class="vide-r2">Aucun survivant n'est revenu décrire les défenses.</p>` : `${sorts(r.sortsDef, r.objetsDef)}${r.nuit ? `<p>Bonus de nuit</p>` : ""}${mur0 ? `<p>Remparts : ${mur0}${r.murApres < mur0 ? ` <b class="non">(-${mur0 - r.murApres})</b>` : ""}${mur("ruine")}</p>` : ""}${troupes(r.defAvant, r.defApres)}${essai("d")}`}</div></div>${mots.length ? `<div class="mots-r">${mots.map(([c, t]) => `<p class="${c}">${ech(t)}</p>`).join("")}</div>` : ""}${compte(r.ames).length ? `<div class="rang ames-r">${btn("voirAmes:" + (S().cites.find(x => x.joueur && x.nom === r.vers)?.id ?? ""), "Voir les âmes")}</div>` : ""}`;
  }
  const batiments = niv => `<div class="bats-r">${Object.entries(niv).filter(([, n]) => n).map(([b, n]) => `<span data-bulle="${B[b].nom}, niveau ${n}" role="img" aria-label="${B[b].nom}, niveau ${n}" style="background-image:${im(`icones/bat_${b}.webp`)}"><b>${n}</b></span>`).join("")}</div>`;
  function ileVue(r) { // l'Oracle : une île entière, ville par ville
    const nomM = v => v.pnj ? `Bandits de ${D.recit.chef}` : `Maître ${de(S().cites[v.m]?.nom || v.nom)}`, bande = (t, droite) => `<h4 class="ville-o">${t}<small>${droite}</small></h4>`;
    return `<div class="oracle-r">${r.villes.map(v => `<section>${bande(`<button class="lien" data-act="lieu:${v.id}">${ech(v.nom)}</button>`, `${ech(nomM(v))}${v.dieu && v.niv.temple ? `, ${D.dieux[v.dieu]}` : ""}`)}<div class="espion-r"><div><h4>Unités :</h4>${troupes(v.unites)}<h4>Bâtiments :</h4>${batiments(v.niv)}</div><aside><h4>Argent dans la grotte :</h4><p class="mise-r"><i style="background-image:var(--g-g_a)"></i><b>${nb(v.coffre)}</b></p><h4>Ressources :</h4>${caisses(v.res)}</aside></div></section>`).join("")}${r.hades ? `<section>${bande("Cité d'Hadès", "Garnison")}<div class="simple-r">${troupes(r.hades)}</div></section>` : ""}${r.villages.map(v => `<section>${bande(ech(v.nom), "Village libre")}<div class="simple-r">${troupes(v.unites)}</div></section>`).join("")}</div>`;
  }
  const CORPS = {
    combat, soutien: r => `<div class="simple-r">${troupes(r.unites)}</div>`,
    commerce: r => `<div class="simple-r">${r.troc ? `<h4>Tu as donné</h4>${caisses(r.donne)}<h4>Tu as reçu</h4>${caisses(r.recu)}` : `<h4>Ressources livrées</h4>${caisses(r.donne)}`}</div>`,
    sort: r => `<div class="simple-r"><p>${ech(r.texte)}</p></div>`,
    espion: r => r.oracle ? ileVue(r) : !r.vu ? `<div class="simple-r"><p>L'espion a été démasqué : la grotte adverse contenait plus d'argent.${r.argent ? ` Tes ${nb(r.argent)} pièces sont perdues, et sa grotte en perd autant.` : " Le montant investi est perdu."}</p></div>`
      : `<div class="espion-r${r.argent || r.vu.res ? "" : " seul"}"><div><h4>Unités :</h4>${troupes(r.vu.unites)}${r.vu.niv ? `<h4>Bâtiments :</h4>${batiments(r.vu.niv)}` : ""}</div><aside>${r.argent ? `<h4>Pièces d'argent utilisées :</h4><p class="mise-r"><i style="background-image:var(--g-g_a)"></i><b>${nb(r.argent)}</b></p>` : ""}${r.vu.res ? `<h4>Ressources :</h4>${caisses(r.vu.res)}` : ""}</aside></div>`,
    pillage: r => `<div class="simple-r"><p>${r.butin ? `Les pirates ont emporté ${Math.max(1, Math.round(r.part * 100))} % des ressources à découvert. Aucune troupe n'est perdue.` : r.part ? "Les pirates n'ont rien trouvé à emporter : tout était caché ou dépensé." : "Tes défenseurs étaient trop nombreux : les pirates repartent les mains vides."}</p>${r.butin ? `<h4>Ressources volées</h4>${caisses(r.butin)}` : ""}<div class="effet"><span>Défense de la ville</span><b>${nb(r.defense)}</b><span>Défense qui les repousse tout à fait</span><b>${nb(r.equipage * D.reglages.pirates.tenue)}</b><span>À l'abri, de chaque ressource</span><b>${nb(r.garde)}</b></div>${r.butin && S().pirates.bateaux.some(b => b.id === r.ref) ? `<p>Le butin est à bord du bateau. Coule-le pour le reprendre.</p><div class="rang">${btn("voirpirate:" + r.ref, "Voir le bateau")}</div>` : ""}</div>`,
  };
  function vueFiche(r) {
    const L = liste(), i = L.indexOf(r), av = L[i - 1], ap = i < 0 ? null : L[i + 1], fl = (x, cl, nom) => `<button class="tourner-r ${cl}" ${x ? `data-act="rapport:${x.id}"` : "disabled"} aria-label="${nom}">${mur("avant")}</button>`;
    return `<div class="page-r fiche-rap" data-defile="fiche-r"><section class="boite-r"><header>${fl(av, "", "Rapport plus récent")}<b>${ech(titre(r))}</b>${fl(ap, "suivant", "Rapport plus ancien")}</header>${entete(r)}${CORPS[r.genre](r)}<footer><b>${moment(r.t)}</b><span class="tout-r">${r.genre === "espion" && r.vu ? btn("simuler:" + r.id, "Simulateur") : ""}${btn("rapport:" + r.id, "Retour à la liste")}${btn("effacerR:" + r.id, "Supprimer")}</span></footer></section></div>`;
  }
  const page = () => { const r = S().rapports.find(x => x.id === X.rapportOuvert); return r ? vueFiche(r) : vueListe(); };
  const onglets = () => [["", X.debout() ? "Reçus" : "Boîte de réception"], ["commerce", "Commerce"]].map(([k, n]) => { const u = S().rapports.filter(r => !r.lu && (r.genre === "commerce") === !!k).length; return `<button data-act="ongletR:${k}" ${commerce() === !!k ? 'aria-current="page"' : ""}>${n}${u ? ` (${u})` : ""}</button>`; }).join("");

  // ---------- Notifications ----------
  // Une icône tombe en fondu sur la pile, en bas à droite. Son intitulé reste quelques secondes, puis revient au passage du curseur.
  // Celle d'un rapport attend d'être ouverte ; les autres s'effacent seules. S.avis : derniers numéros déjà annoncés (m : messages, r : rapports).
  const pile = [], LISIBLE = 7000, RESTE = 20000; let vue = null;
  const IMAGES_M = { convoi: "i_commerce", offrande: "i_olympe", podium: "i_rang", siege: "i_epee", assaut: "i_epee", revolte: "i_ile", objet: "i_bourse", quete: "i_drapeau", recit: "i_drapeau", tuto: "i_drapeau", titre: "i_rang", travaux: "i_ville", etude: "e_etude", sort: "i_eclair" };
  function image(e) {
    if (e.titreR) return `${mur("rouleau")}<i class="sujet-n" style="background-image:${sujet(e.r)}"></i>`;
    const m = e.m, f = m.b ? `icones/bat_${m.b}.webp` : m.tech ? `recherches/${m.tech}.webp` : m.genre === "marchand" ? "marchand/buste.webp" : m.genre === "pirates" ? "carte/drapeau_pirate.webp" : m.genre === "troupes" && !m.u ? "carte/marqueurs/retour.webp" : "";
    return f ? `<img src="${Scene.url(f)}" alt="">` : m.u ? G.portrait(m.u) : m.sort ? G.sort(m.sort) : m.objet ? X.objet(m.objet, m.niv) : pic(IMAGES_M[m.genre] || "i_message");
  }
  const oter = e => { const i = pile.indexOf(e); if (i < 0) return; pile.splice(i, 1); e.el.classList.add("part"); setTimeout(() => e.el.remove(), 350); };
  function notifier(boite, places, muet) { // muet : une histoire guidée est en cours, ses rapports attendront la fin
    const s = S(); if (vue !== s) { vue = s; for (const e of [...pile]) { e.el.remove(); } pile.length = 0; s.avis ||= { m: s.compteur, r: s.compteur }; }
    const t = Date.now(), N = [];
    if (!muet) for (const r of s.rapports) if (r.id > s.avis.r && !r.lu) N.push({ id: r.id, r, titreR: titre(r), texte: titre(r), t: r.t, mal: !r.bon });
    for (const m of s.messages || []) if (m.id > s.avis.m && !muet) N.push({ id: m.id, m, texte: m.texte.replace(/ × /, "\u00a0×\u00a0"), t: m.t, mal: ["assaut", "revolte", "siege"].includes(m.genre) });
    s.avis.m = s.compteur; if (!muet) s.avis.r = s.compteur;
    for (const e of [...pile]) if (e.r && (e.r.lu || !s.rapports.includes(e.r)) || t > e.fin && !e.el.matches(":hover, :focus-within")) oter(e); else if (t > e.muette) e.el.classList.add("muette");
    N.sort((a, b) => a.id - b.id).slice(-places).forEach((e, i) => {
      e.muette = t + LISIBLE + i * 160; e.fin = e.r ? Infinity : t + RESTE + i * 160; e.el = document.createElement("div"); e.el.className = "notif" + (e.mal ? " mal" : ""); e.el.style.setProperty("--retard", i * 160 + "ms");
      e.el.innerHTML = `<div><button class="mot-n" tabindex="-1" data-act="notif:${e.id}"><b>${ech(e.texte)}</b><small>${moment(e.t)}</small></button><button class="ic-n" data-act="notif:${e.id}" aria-label="${ech(e.texte)}">${image(e)}</button><button class="oter-n" data-act="oterNotif:${e.id}" aria-label="Écarter cette notification">×</button></div>`;
      boite.append(e.el); pile.push(e);
    });
    while (pile.length > places) oter(pile[0]);
    pile.forEach((e, i) => e.el.style.setProperty("--i", i));
  }
  const prendre = id => { const e = pile.find(x => x.id === +id); if (e) oter(e); return e; };
  return { page, onglets, liste, choisis, titre, notifier, prendre, imageM: m => image({ m }) };
};
