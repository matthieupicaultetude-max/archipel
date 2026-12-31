// ============================================================
// BONUS JOURNALIER ET INVENTAIRE, d'après neuf captures de Grepolis (cotes divisées par 1,5). Règles : section du même nom dans moteur.js ; réglages : bonusJour, inventaire et objets dans donnees.js.
// ============================================================
const Bonus = X => {
  const D = DONNEES, M = Moteur, U = D.unites, { nb, ech, btn, duree, minuterie } = X, S = () => X.S;
  const ROMAINS = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
  // Un bonus par jour du calendrier de l'appareil, en temps réel, même dans la ville de test
  const jour = () => { const d = new Date(); return Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5); };
  const minuit = () => { const d = new Date(), m = new Date(d); m.setHours(24, 0, 0, 0); return (m - d) / 1000; };
  const etat = () => M.etatBonus(S(), jour());
  const IMAGES_O = { architectes: [2], architectes2: [3, 6, 9], recrutement: [3], recrutement2: [3, 6], frondeur: [5, 6, 7, 8], hoplite: [4, 5, 6, 7], epeiste: [5, 6, 7, 8], archer: [6, 7, 8], char: [5, 6, 7], cavalier: [4, 5, 7], marche: [3, 4, 6], attaque: [3, 4], attaque2: [5, 7], defense: [3, 4], defense2: [5, 7], prod_bois: [2, 3, 4], prod_pierre: [2, 3, 4], prod_argent: [2, 3, 4], loyaute: [4, 6] };
  const adresse = (id, niv) => Scene.url(`objets/${id}_${(IMAGES_O[id] || [1]).includes(niv) ? niv : (IMAGES_O[id] || [1])[0]}.webp`);
  const image = (id, niv, cl = "objet") => `<img class="${cl}" src="${adresse(id, niv)}" alt="" draggable="false">`;
  const avecNiveau = id => !D.objets[id].or && !["troie", "ferveur"].includes(id);
  const nom = (id, niv) => D.objets[id].nom + (niv && avecNiveau(id) ? " " + ROMAINS[niv] : "");
  const tempsLong = h => h >= 48 ? `${h / 24} jours` : h < 1 ? `${h * 60} minutes` : `${Math.floor(h)} ${h % 1 ? `h ${h % 1 * 60}` : h < 2 ? "heure" : "heures"}`;
  const texte = (id, niv) => { const x = D.objets[id]; if (x.renfort) return `${M.renfortHeure(id)} ${U[x.renfort].pluriel || X.plur(x.renfort, 2)} par heure pendant ${tempsLong(niv)}, soit ${nb(M.renfortTotal({ id, niv }))}. Il faut autant d'habitants libres, sinon le reste est perdu.`; const h = M.heuresObjet({ id, niv }); return x.texte + (h ? ` Durée : ${tempsLong(h)}.` : "") + (x.attente ? ` ${x.attente} : il n'est pas encore tiré au sort.` : ""); };

  // ---------- Liste des récompenses d'un jour ----------
  const liste = n => { const g = D.bonusJour[n - 1]; return `<div class="liste-b"><h4>Jour ${n}</h4><p>${X.pic("i_bois")}${nb(g.res)} de chaque ressource</p><p>${X.pic("i_eclair")}${nb(g.faveur)} faveur</p><h5>ou l'un de ces objets, au hasard</h5>${g.coupe.map(([id, niv]) => `<p class="${D.objets[id].attente ? "gris-b" : ""}">${image(id, niv)}<span><b>${nom(id, niv)}</b><br>${texte(id, niv)}</span></p>`).join("")}</div>`; };
  function fiche(k) { // infobulles
    const [g, a, b] = k.split(":"); if (g === "jour") { const n = +a; return `<div class="fiche-b ${D.bonusJour[n - 1].coupe.length > 9 ? "deux-b" : ""}"><p>${n === 1 ? "Récompenses du premier jour :" : `Connecte-toi ${n} jours d'affilée pour recevoir l'une des récompenses suivantes :`}</p><h4>Jour ${n}</h4><p>${X.pic("i_bois")}${nb(D.bonusJour[n - 1].res)} de chaque ressource</p><p>${X.pic("i_eclair")}${nb(D.bonusJour[n - 1].faveur)} faveur</p>${D.bonusJour[n - 1].coupe.map(([id, niv]) => `<p class="${D.objets[id].attente ? "gris-b" : ""}">${image(id, niv)}${nom(id, niv)}</p>`).join("")}</div>`; }
    return `<div class="fiche-u sortf">${image(a, +b)}<div><b>${nom(a, +b)}</b><br>${texte(a, +b)}</div></div>`;
  }

  // ---------- Fenêtre du bonus ----------
  const recu = g => g.choix === "objet" ? nom(g.id, g.niv) : g.choix === "faveur" ? `${nb(g.faveur)} de faveur` : g.res.every(v => v === g.res[0]) ? `${nb(g.res[0])} de chaque ressource` : D.bonusJour && M.RES.map((r, i) => g.res[i] ? `${nb(g.res[i])} ${D.ressources[r].toLowerCase()}` : "").filter(Boolean).join(", ");
  function pageBonus() {
    const s = S(), c = X.cite(), e = etat(), g = D.bonusJour[Math.max(1, e.n) - 1], Q = e.gain, o = Q?.k && s.inventaire.objets.find(x => x.k === Q.k), place = M.rangeables(c);
    const tuile = (choix, cl, dedans, bulle) => { const r = e.pret && M.refusBonus(s, c, jour(), choix), pris = Q?.choix === choix; return `<span class="tuile-b ${cl} ${pris ? "pris" : ""} ${!e.pret && !pris ? "passe" : ""}" data-bulle="${ech(r || (e.pret ? bulle : pris ? "Reçu aujourd'hui" : "Un seul choix par jour"))}"><button data-act="prendreBonus:${choix}" ${!e.pret || r ? "disabled" : ""} aria-label="${ech(bulle)}">${dedans}</button></span>`; };
    const perdu = place.some(v => v < g.res) && !M.refusBonus(s, c, jour(), "res");
    const mot = e.pret ? `<p>Choisis ton bonus du jour pour ${ech(c.nom)} : des ressources, de la faveur ou un objet au hasard.</p>${perdu ? `<small>L'entrepôt n'a de la place que pour ${M.RES.map((r, i) => `${nb(Math.min(g.res, place[i]))} ${D.ressources[r].toLowerCase()}`).join(", ")}.</small>` : ""}`
      : `<p>${Q ? `Reçu : <b>${ech(recu(Q))}</b>.` : "Bonus du jour reçu."} Reviens demain pour le jour ${e.demain}, dans ${duree(minuit())}.</p>${Q?.choix === "objet" ? `<div>${o ? btn("voirObjet:" + o.k, "Voir dans l'inventaire") : btn("page:inventaire", "Ouvrir l'inventaire", 0, "sec")}</div>` : ""}`;
    const jours = D.bonusJour.map((_, i) => { const n = i + 1; return `<button class="jour-b ${n === 7 ? "grand" : ""} ${n < e.n || n === e.n && !e.pret ? "fait" : ""} ${n === e.n ? "actuel" : ""}" data-act="jourB:${n}" data-fiche="jour:${n}" aria-label="Récompenses du jour ${n}" style="--x:${n === 7 ? 735 : [154, 247, 341, 434, 528, 621][i]}">${n}</button>`; }).join("");
    const objet = Q?.choix === "objet" ? `<i class="tire-b">${image(Q.id, Q.niv)}</i>` : "";
    return `<div class="page-b"><b class="rond-b">${Math.max(1, e.n)}</b><div class="mot-b">${mot}</div>
      ${tuile("objet", "coupe-b", objet, "Un objet au hasard, rangé dans l'inventaire")}${tuile("res", "res-b", `<b>${nb(g.res)}</b>`, `${nb(g.res)} de chaque ressource`)}${tuile("faveur", "fav-b", `<b>${nb(g.faveur)}</b>`, `${nb(g.faveur)} de faveur`)}${jours}</div>${X.form.jourB ? liste(+X.form.jourB) : ""}`;
  }

  // ---------- Inventaire ----------
  function pageInventaire() {
    const s = S(), c = X.cite(), V = s.inventaire, choisi = V.objets.find(o => o.k === +X.form.objet), max = D.inventaire.cases + D.inventaire.prix.length, e = etat(), prix = M.prixCase(s);
    const cases = Array.from({ length: max }, (_, i) => { const o = V.objets[i];
      if (i >= V.cases) { const p = D.inventaire.prix[i - D.inventaire.cases], suivante = i === V.cases, r = !suivante ? "Ouvre d'abord la case précédente" : (s.or || 0) < p ? `Il te manque ${nb(p - (s.or || 0))} or` : ""; return `<span class="case-i verrou-i" data-bulle="${ech(r || `Ouvrir cette case pour ${p} or`)}"><button class="prix-i" data-act="ouvrirCase" ${r ? "disabled" : ""} aria-label="Ouvrir une case pour ${p} or">${p} <i class="piece"></i></button></span>`; }
      return o ? `<button class="case-i pleine" data-act="objet:${o.k}" data-fiche="objet:${o.id}:${o.niv}" aria-pressed="${o === choisi}" aria-label="${ech(nom(o.id, o.niv))}">${image(o.id, o.niv)}</button>` : `<span class="case-i"></span>`; }).join("");
    const r = choisi && M.refusObjet(s, c, choisi), actif = choisi && (c.effets || []).some(x => x.id === choisi.id && !D.objets[x.id].renfort);
    const loge = choisi && !r && D.objets[choisi.id].renfort ? M.renfortLoge(s, c, choisi) : null, perte = loge !== null && loge < M.renfortTotal(choisi) ? `<p class="non">Place pour ${nb(loge)} seulement à ${ech(c.nom)} aujourd'hui : agrandis la ferme pour ne pas perdre les autres.</p>` : "";
    const detail = choisi ? `<div class="detail-i">${image(choisi.id, choisi.niv)}<div><b>${nom(choisi.id, choisi.niv)}</b><p>${texte(choisi.id, choisi.niv)}${actif ? " Cet effet agit déjà : il sera prolongé." : ""}</p>${r ? `<p class="non">${r}.</p>` : ""}${perte}</div><div class="boutons-i">${btn("utiliser:" + choisi.k, D.objets[choisi.id].or ? "Utiliser" : `Utiliser à ${ech(c.nom)}`, r)}${btn("jeter:" + choisi.k, +X.form.jeter === choisi.k ? "Confirmer : jeter" : "Jeter", 0, "sec")}</div></div>`
      : `<p class="vide-i">${V.objets.length ? "Touche un objet pour lire son effet et l'utiliser." : "Ton inventaire est vide. La coupe du bonus journalier donne un objet au hasard."}</p>`;
    const effets = (c.effets || []).map(x => `<span class="effet-i" data-fiche="objet:${x.id}:${x.niv}">${image(x.id, x.niv)}<span>${nom(x.id, x.niv)}<br><b>${x.reste ? `encore ${x.reste}, ` : ""}${minuterie(0, x.fin)}</b></span></span>`).join("");
    return `<div class="page-i"><div class="mur-i"><i class="banniere-i"></i><div class="cases-i">${cases}</div></div>${detail}${effets ? `<h4>Effets en cours à ${ech(c.nom)}</h4><div class="effets-i">${effets}</div>` : ""}
      <div class="pied-i"><span>${V.objets.length} objet${V.objets.length > 1 ? "s" : ""} sur ${V.cases} cases${prix ? "" : ", toutes ouvertes"}</span>${btn("page:bonus", e.pret ? "Bonus du jour à prendre" : "Bonus journalier", 0, e.pret ? "" : "sec")}</div></div>`;
  }
  // Effets des objets, pour la ligne sous le nom de la ville : [image, texte, fin]
  const effets = c => (c.effets || []).map(e => [image(e.id, e.niv, "objet-e"), `${nom(e.id, e.niv)} : ${e.reste ? `encore ${e.reste} à venir` : D.objets[e.id].texte}`, e.fin]);
  return { jour, etat, pageBonus, pageInventaire, fiche, image, nom, texte, recu, effets };
};
