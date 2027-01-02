// ============================================================
// MOTEUR : règles pures, sans affichage. Temps en secondes de jeu.
// ============================================================
const Moteur = (D => {
  const R = D.reglages, INF = R.influence, RES = ["b", "p", "a"];
  const U = D.unites, B = D.batiments, T = D.recherches;
  const clone = o => JSON.parse(JSON.stringify(o));

  function alea(S) { // hasard reproductible, stocké dans la partie
    S.graine = (S.graine + 0x6D2B79F5) | 0;
    let t = Math.imul(S.graine ^ (S.graine >>> 15), 1 | S.graine);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  const compter = (S, c, k, n = 1) => { if (c.joueur) S.stats[k] = (S.stats[k] || 0) + n; }; // compteurs des quêtes, pour le joueur seulement

  // ---------- Valeurs dérivées ----------
  const E = D.effetsRecherche, sait = (c, t) => (c.tech || []).includes(t);
  const palier = (b, n) => B[b].paliers && D.paliers[B[b].paliers][n - 1]; // niveaux repris tels quels de Grepolis
  const coutBat = (b, n, c) => (palier(b, n)?.slice(0, 3) || D.prix[b][n - 1]).map(v => c && sait(c, "architecture") ? Math.round(v * E.prixBatiment) : v); // c : la cité qui paie
  const popBat = (b, n) => B[b].paliers ? B[b].pop * n : Math.round(B[b].pop * n ** 1.2);
  const partNiveau = (L, n) => L[Math.max(1, Math.min(L.length, n)) - 1]; // part de la durée qui reste à ce niveau de Sénat, de Caserne ou de Port
  const tempsBat = (c, b, n) => Math.max(1, Math.round((palier(b, n)?.[3] ?? D.dureesDebut[b]?.[n - 1] ?? D.durees[b][n - 1]) / R.vitesseMonde * partNiveau(D.partSenat, c.niv.conseil) / D.partSenat[D.senatReference - 1] * (sait(c, "grue") ? E.dureeBatiment : 1) * effetObjets(c, "chantier")));
  const capacite = n => Math.round((600 + 350 * n ** 1.35) / 10) * 10;
  const capaciteDe = c => capacite(c.niv.entrepot) + (sait(c, "ceramique") ? E.entrepot : 0);
  const popFerme = n => Math.round(100 + 22 * n ** 1.35);
  const popMax = c => popFerme(c.niv.ferme) + (sait(c, "charrue") ? E.population : 0) + passif(c, "popFerme") * c.niv.ferme;
  const prodNiveau = n => n ? D.production[n - 1] * R.vitesseMonde : 0;
  const cachetteProtege = n => 250 * n;
  const protege = niv => R.reserveEntrepot * niv.entrepot + cachetteProtege(niv.cachette); // à l'abri du pillage, par ressource
  const miliciens = c => Math.round(R.milice.parNiveau * Math.min(R.milice.niveauMax, c.niv.ferme) * (sait(c, "garde") ? E.milice : 1)) + miliceObjets(c);
  const SOURCES = { b: "scierie", p: "carriere", a: "mine" };
  const negociantActif = S => (S.negociantFin || 0) > S.t;
  const bonusIle = c => D.iles[c.ile].bonus || {}; // îles des divinités
  const coutUnite = (S, c, u) => (u === "colon" ? Array(3).fill(exigeColon(S, c).prix) : U[u].cout).map(v => Math.round(v * (bonusIle(c).prix || 1) * (!U[u].dieu && sait(c, U[u].mer ? "maths" : "conscription") ? E.prixUnite : 1)));
  const elan = (S, c) => c.joueur && (S.elanFin || 0) > S.t; // récompense du tutoriel
  const productionObjets = (c, r) => objetsActifs(c).reduce((t, x) => t + (x.production?.[r] || 0), 0); // part de la production de base, en plus de tout le reste
  const production = (S, c, r) => prodNiveau(c.niv[SOURCES[r]]) * productionObjets(c, r) + prodNiveau(c.niv[SOURCES[r]]) * Math.max(0, 1 + (c.sorts || []).reduce((t, x) => t + (D.sorts[x.id].ville?.production || 0), 0))
    * (1 + (bonusIle(c).production || 0)) * (c.miliceFin ? R.milice.malusProduction : 1) * (archonte(S, c) ? 1 + INF.archonte.production : 1) * (c.joueur ? 1 + (negociantActif(S) ? R.negociant.bonus : 0) + (elan(S, c) ? D.tutoriel.bonus.production : 0) : R.difficultes[S.difficulte].rythme);
  const tempsUnite = (S, c, u) => Math.max(20, Math.round(60 * U[u].min / R.vitesseMonde * partNiveau(D.partFormation, c.niv[U[u].lieu]) * (!U[u].dieu && sait(c, U[u].mer ? "chantier" : "instructeur") ? E.formation : 1) * effetVille(c, U[u].lieu) * effetObjets(c, "formation") * (bonusIle(c).formation || 1) / (elan(S, c) ? 1 + D.tutoriel.bonus.formation : 1)));
  // Navire de colons : plus un maître a de villes, plus le suivant est exigeant. Les navires déjà prêts, en chantier ou en mer comptent.
  function rangVille(S, c) { // numéro de la ville que le prochain navire donnera : 2 pour la deuxième
    const k = maitre(c), L = S.cites.filter(x => maitre(x) === k), ids = new Set(L.map(x => x.id));
    return 1 + L.length + L.reduce((t, x) => t + (x.unites.colon || 0) + x.forme.reduce((s, f) => s + (f.u === "colon" ? f.reste : 0), 0), 0) + S.trajets.reduce((t, m) => t + (ids.has(m.de) && m.unites?.colon || 0), 0) + S.cites.reduce((t, x) => t + (x.siege ? x.siege.troupes.reduce((s, g) => s + (ids.has(g.de) && g.unites.colon || 0), 0) : 0), 0);
  }
  function exigeColon(S, c, rang = rangVille(S, c)) {
    const K = R.colonisation, n = K.villes.length, i = Math.max(0, rang - 2), base = K.villes[Math.min(i, n - 1)], plus = Math.max(0, i - n + 1);
    return Object.fromEntries(Object.keys(base).map(k => [k, Math.min(K.plafond[k], base[k] + plus * K.suite[k])]));
  }
  const tempsEtude = id => Math.round(60 * T[id].min / R.vitesseMonde);
  const requisUnite = (S, c, u) => { if (u !== "colon") return U[u].requis; const { port, academie } = exigeColon(S, c); return { port, academie }; };

  // ---------- Faveur divine ----------
  // Le joueur a une réserve par dieu, commune à ses cités ; chaque rival a la sienne.
  const faveur = (S, c, d = c.dieu) => !d ? 0 : c.joueur ? S.faveur[d] || 0 : c.faveur || 0;
  function donnerFaveur(S, c, v) { if (!c.dieu) return; const n = Math.max(0, Math.min(R.faveur.max, faveur(S, c) + v)); if (c.joueur) S.faveur[c.dieu] = n; else c.faveur = n; }
  const prodFaveur = (S, c) => c.dieu ? c.niv.temple * R.faveur.parNiveau * (1 + (bonusIle(c).faveur || 0) + (S.concours.bonus[maitre(c)] || 0) + faveurObjets(S, c)) : 0;
  const faveurObjets = (S, c) => c.joueur ? S.cites.reduce((t, x) => t + (x.joueur ? objetsActifs(x).reduce((s, o) => s + (o.faveur || 0), 0) : 0), 0) : 0; // un seul à la fois : partout
  // Fureur : seconde réserve, pour Arès seulement, au joueur ou au rival
  const fureur = (S, c) => c.dieu !== "ares" ? 0 : (c.joueur ? S.fureur : c.fureur) || 0;
  function donnerFureur(S, c, v) { if (c.dieu !== "ares") return; const n = Math.max(0, Math.min(R.fureurMax, Math.floor(fureur(S, c) + v))); if (c.joueur) S.fureur = n; else c.fureur = n; }
  // Bénédictions et malédictions en cours sur une cité ; s.v : valeur fixée au lancement
  const effetVille = (c, k) => (c.sorts || []).reduce((p, s) => p * (s.v?.[k] || D.sorts[s.id].ville?.[k] || 1), 1);
  // Objets de l'inventaire en cours sur une cité : c.effets, [{ id, niv, deb, fin }], et { proch, reste } pour un renfort
  const objetsActifs = c => (c.effets || []).map(e => D.objets[e.id]);
  const effetObjets = (c, k) => objetsActifs(c).reduce((p, x) => p * (x[k] || 1), 1);
  const genreActif = (c, g) => objetsActifs(c).some(x => x.genre === g);
  function presser(S, c, x) { // un objet qui commence raccourcit aussi les ordres en cours, une seule fois chacun (presse)
    if (x.chantier) c.file.forEach((f, i) => { const d = f.fin - Math.max(f.deb, S.t), n = f.presse ? d : Math.max(1, Math.round(d * x.chantier)); if (i) f.deb = c.file[i - 1].fin; f.fin = Math.max(f.deb, S.t) + n; f.presse = true; });
    if (x.formation) for (const f of c.forme) if (!f.presse) { const n = Math.min(f.chaque, Math.max(20, Math.round(f.chaque * x.formation))); if (f.proch !== null) f.proch = S.t + (f.proch - S.t) * n / f.chaque; f.chaque = n; f.presse = true; }
  }
  const miliceObjets = c => objetsActifs(c).reduce((t, x) => t + (x.milice || 0), 0) * Math.min(R.milice.niveauMax, c.niv.ferme);
  const objetsCombat = (c, camp) => (c.effets || []).filter(e => D.objets[e.id].effet && D.objets[e.id].camp === camp).map(e => e.id);
  const murDe = c => c.niv.muraille + objetsActifs(c).reduce((t, x) => t + (x.rempart || 0), 0); // remparts tels qu'un attaquant les rencontre
  const passif = (c, k) => c.dieu ? Object.values(D.sorts).reduce((t, x) => t + (x.dieu === c.dieu && x.passif?.[k] || 0), 0) : 0;
  const sortsCombat = c => (c.sorts || []).filter(s => D.sorts[s.id].effet).map(s => s.id);
  const bouclier = c => (c.sorts || []).some(s => D.sorts[s.id].ville?.bouclier);

  function popUtilisee(S, c) {
    let p = 0;
    for (const b in B) p += popBat(b, c.file.filter(f => f.b === b).reduce((m, f) => Math.max(m, f.n), c.niv[b]));
    const plus = us => { for (const u in us) p += (us[u] || 0) * U[u].pop; };
    plus(c.unites);
    for (const f of c.forme) p += f.reste * U[f.u].pop;
    for (const m of S.trajets) if (m.de === c.id && m.unites) plus(m.unites);
    plus(enGarnison(S, c));
    return p;
  }
  const popLibre = (S, c) => popMax(c) - popUtilisee(S, c);
  const peutPayer = (c, cout) => cout.every((v, i) => c.res[RES[i]] >= v);
  const payer = (c, cout) => cout.forEach((v, i) => c.res[RES[i]] -= v);
  const manque = (c, requis) => Object.entries(requis || {}).filter(([b, n]) => c.niv[b] < n);
  const manqueBat = (c, b) => c.niv[b] ? [] : manque(c, B[b].requis); // conditions du premier niveau seulement : un bâtiment déjà debout continue de grandir
  const prochainNiveau = (c, b) => c.file.reduce((m, f) => f.b === b ? Math.max(m, f.n) : m, c.niv[b]) + 1;

  // ---------- Actions : renvoient null si tout va bien, sinon la raison ----------
  const coutChantier = (b, n, remise, c) => coutBat(b, n, c).map(v => remise ? Math.round(v * (1 - R.remise.taux)) : v);
  function refusBatiment(S, c, b, remise) { // remise : payer en or pour réduire le coût
    const n = prochainNiveau(c, b);
    if (n > B[b].max) return "Niveau maximal atteint";
    const m = manqueBat(c, b);
    if (m.length) return "Il faut : " + m.map(([x, l]) => `${B[x].nom} ${l}`).join(", ");
    if (c.file.length >= placesFile(S, c)) return "File de construction pleine";
    const cout = coutChantier(b, n, remise, c);
    if (Math.max(...cout) > capaciteDe(c)) return "Agrandis l'entrepôt";
    if (popBat(b, n) - popBat(b, n - 1) > Math.max(0, popLibre(S, c))) return "Agrandis la ferme";
    if (!peutPayer(c, cout)) return "Ressources insuffisantes";
    if (remise && (S.or || 0) < R.remise.or) return "Pas assez d'or";
    return null;
  }
  const adminActif = S => (S.adminFin || 0) > S.t;
  const placesFile = (S, c) => R.fileConstruction + (c.joueur && adminActif(S) ? R.fileAdministrateur : 0);
  function activerAdmin(S) {
    if ((S.or || 0) < R.administrateur.or) return "Pas assez d'or";
    S.or -= R.administrateur.or; S.adminFin = Math.max(S.t, S.adminFin || 0) + R.administrateur.jours * 86400; return null;
  }
  function activerNegociant(S) {
    if ((S.or || 0) < R.negociant.or) return "Pas assez d'or";
    S.or -= R.negociant.or; S.negociantFin = Math.max(S.t, S.negociantFin || 0) + R.negociant.jours * 86400; return null;
  }
  // D'où vient la population occupée
  function detailPop(S, c) {
    const d = { armee: 0, batiments: 0, recrutement: 0, chantiers: 0 };
    for (const b in B) { const n = c.file.filter(f => f.b === b).reduce((m, f) => Math.max(m, f.n), c.niv[b]); d.batiments += popBat(b, c.niv[b]); d.chantiers += popBat(b, n) - popBat(b, c.niv[b]); }
    d.armee = somme(c.unites, u => u.pop) + S.trajets.reduce((s, m) => s + (m.de === c.id && m.unites ? somme(m.unites, u => u.pop) : 0), 0) + somme(enGarnison(S, c), u => u.pop);
    d.recrutement = c.forme.reduce((s, f) => s + f.reste * U[f.u].pop, 0);
    return d;
  }
  function acheterOr(S, c, lots) {
    lots = Math.floor(lots); if (!(lots > 0)) return "Choisis une quantité";
    const k = RES.map(() => R.achatOr.prix * lots); if (!peutPayer(c, k)) return "Ressources insuffisantes";
    payer(c, k); S.or = (S.or || 0) + R.achatOr.or * lots; return null;
  }
  // Points : bâtiments, puis population des troupes
  const pointsCite = (S, c) => Object.entries(c.niv).reduce((s, [, n]) => s + Math.round(4 * n ** 1.6), 0) + somme(c.unites, u => u.pop);
  function classement(S) {
    const moi = S.cites.filter(c => c.joueur), L = maitres(S).map(k => { const V = S.cites.filter(c => maitre(c) === k); return { nom: S.cites[k].nom, cites: V.length, points: V.reduce((s, c) => s + pointsCite(S, c), 0), id: +k }; });
    L.push({ nom: "Toi", moi: true, cites: moi.length, points: moi.reduce((s, c) => s + pointsCite(S, c), 0) });
    return L.sort((a, b) => b.points - a.points);
  }
  function noter(S, genre, texte, sur) { (S.messages ||= []).unshift({ id: ++S.compteur, t: S.t, lu: false, genre, texte, ...sur }); /* sur : ville c et sujet (b, u, tech ou sort), pour l'icône et le clic de la notification */ S.messages.length = Math.min(S.messages.length, 60); }
  function construire(S, c, b, remise) {
    const r = refusBatiment(S, c, b, remise); if (r) return r;
    const n = prochainNiveau(c, b), cout = coutChantier(b, n, remise, c);
    payer(c, cout); if (remise) S.or -= R.remise.or;
    const deb = c.file.length ? c.file[c.file.length - 1].fin : S.t;
    const duree = tutoActif(S) && c.joueur ? Math.min(TUTO.chantier, tempsBat(c, b, n)) : tempsBat(c, b, n); // le tutoriel bloque le reste : pas de longue attente
    c.file.push({ b, n, deb, fin: deb + duree, cout, ...(genreActif(c, "chantier") && { presse: true }) });
    return null;
  }
  function annulerConstruction(S, c, i) { // retire l'ordre et ceux du même bâtiment qui en dépendent
    const f = c.file[i]; if (!f) return "Ordre introuvable";
    c.file = c.file.filter((x, k) => {
      const oter = k === i || (k > i && x.b === f.b);
      if (oter) RES.forEach((r, j) => c.res[r] = Math.min(Math.max(c.res[r], capaciteDe(c)), c.res[r] + x.cout[j]));
      return !oter;
    });
    let t = i === 0 ? S.t : null;
    c.file.forEach((x, k) => {
      const d = x.fin - x.deb;
      if (k === 0) { if (t !== null) { x.deb = t; x.fin = t + d; } }
      else { x.deb = c.file[k - 1].fin; x.fin = x.deb + d; }
    });
    return null;
  }
  function verrouUnite(S, c, u) {
    const m = manque(c, requisUnite(S, c, u));
    if (m.length) return "Il faut : " + m.map(([x, l]) => `${B[x].nom} ${l}`).join(", ");
    if (U[u].dieu && !c.dieu) return "Choisis une divinité au temple";
    if (U[u].dieu && U[u].dieu !== "tous" && U[u].dieu !== c.dieu) return "Il faut vénérer " + D.dieux[U[u].dieu];
    if (U[u].tech && !c.tech.includes(U[u].tech)) return "À étudier : " + T[U[u].tech].nom;
    if (u === "colon" && c.joueur && niveauRequis(S, c) > niveauCulture(S)) return `Il faut : niveau culturel ${niveauRequis(S, c)}`;
    return null;
  }
  const maxRecrues = (S, c, u) => Math.max(0, Math.floor(Math.min(u === "colon" ? 1 : Infinity, popLibre(S, c) / U[u].pop, U[u].faveur ? faveur(S, c) / U[u].faveur : Infinity,
    ...coutUnite(S, c, u).map((v, i) => v ? c.res[RES[i]] / v : Infinity))));
  function recruter(S, c, u, n) {
    n = Math.floor(n); if (!(n > 0)) return "Choisis un nombre";
    const v = verrouUnite(S, c, u); if (v) return v;
    if (c.forme.filter(f => U[f.u].lieu === U[u].lieu).length >= R.fileRecrutement) return "File de formation pleine";
    if (n > maxRecrues(S, c, u)) return limiteRecrues(S, c, u) || (u === "colon" ? "Un seul navire de colons par commande" : null) || "Ressources ou population insuffisantes";
    const prix = coutUnite(S, c, u); payer(c, prix.map(x => x * n)); if (U[u].faveur) donnerFaveur(S, c, -U[u].faveur * n);
    const chaque = tempsUnite(S, c, u);
    const enCours = c.forme.some(f => U[f.u].lieu === U[u].lieu);
    c.forme.push({ u, prix, reste: n, total: n, chaque, proch: enCours ? null : S.t + chaque, ...(genreActif(c, "formation") && { presse: true }) });
    return null;
  }
  function limiteRecrues(S, c, u) { // pourquoi on ne peut pas en former un de plus
    if (popLibre(S, c) < U[u].pop) return "Population insuffisante : agrandis la ferme";
    if (U[u].faveur > faveur(S, c)) return "Il manque de la faveur divine";
    const m = RES.filter((r, i) => c.res[r] < coutUnite(S, c, u)[i]);
    return m.length ? "Il manque : " + m.map(r => D.ressources[r].toLowerCase()).join(", ") : null;
  }
  function annulerFormation(S, c, i) { // rend le prix et la population des unités pas encore formées
    const f = c.forme[i]; if (!f) return "Ordre introuvable";
    c.forme.splice(i, 1);
    RES.forEach((r, j) => c.res[r] = Math.min(Math.max(c.res[r], capaciteDe(c)), c.res[r] + (f.prix || U[f.u].cout)[j] * f.reste)); if (U[f.u].faveur) donnerFaveur(S, c, U[f.u].faveur * f.reste);
    if (f.proch !== null) { const s = c.forme.find(x => U[x.u].lieu === U[f.u].lieu); if (s) s.proch = S.t + s.chaque; }
    return null;
  }
  // ---------- Culture : points de combat, marches de la victoire, festivals ----------
  // S.culture : { points : points de culture ; combat : points de combat à dépenser ; off, def : gagnés en tout, en attaque et en défense ; cours : [{ genre : "marche" ou "festival", c, deb, fin }] }. Le joueur seul : les rivaux suivent rivaux.cites et rivaux.jours.
  const K = R.culture;
  const seuilCulture = n => 1.5 * (n - 1) * (n - 2); // points de culture qu'il faut pour un niveau, formule de Grepolis
  const niveauCulture = S => { let n = K.depart; while (seuilCulture(n + 1) <= S.culture.points) n++; return n; };
  const recitOuvert = S => S.cites[S.recit?.cite]?.pnj ? 1 : 0; // la ville des bandits se prend quel que soit le niveau culturel
  const niveauRequis = (S, c) => rangVille(S, c) - recitOuvert(S); // pour construire le prochain navire de colons
  const villesPrises = S => { // villes du joueur, et celles que ses navires de colons vont lui donner, bandits à part
    const visee = x => !x?.pnj, porte = us => us?.colon > 0 ? 1 : 0;
    return S.cites.filter(x => x.joueur).length + S.trajets.filter(m => S.cites[m.de].joueur && porte(m.unites) && ["attaque", "fondation"].includes(m.genre) && visee(but(S, m))).length + S.cites.filter(x => x.siege && visee(x) && x.siege.troupes.some(g => porte(g.unites))).length;
  };
  const refusVille = (S, c) => c.joueur && villesPrises(S) >= niveauCulture(S) ? `Une ville de plus demande le niveau culturel ${villesPrises(S) + 1}` : null;
  const neufCulture = () => ({ points: 0, combat: 0, off: 0, def: 0, cours: [] });
  function ajusterCulture(S) { S.culture.points = Math.max(S.culture.points, seuilCulture(Math.max(K.depart, rangVille(S, S.cites.find(x => x.joueur)) - 1 - recitOuvert(S)))); } // les villes déjà tenues, et les navires déjà payés, restent permis
  const tombes = (avant, apres) => Object.entries(avant).reduce((t, [u, n]) => t + (u === "milice" ? 0 : Math.max(0, Math.floor(n - (apres[u] || 0)))), 0); // la milice, gratuite, ne compte pas
  const tombesExperts = (S, G) => G.reduce((t, [g, avant]) => t + (sait(S.cites[g.de], "experience") ? tombes(avant, g.unites) : 0), 0); // G : [groupe, ses troupes avant le combat]
  const releve = L => L.map(g => [g, clone(g.unites)]);
  function gagnerCombat(S, camp, tues, experts) { // camp : "off" ou "def" ; experts : pertes des villes qui ont étudié Expérience de combat
    const n = tues + Math.floor(experts * E.experience); S.culture.combat += n; S.culture[camp] += n; return n;
  }
  const enCulture = (S, c, genre) => S.culture.cours.find(x => x.c === c.id && x.genre === genre);
  const prixMarche = c => Math.round(K.marche.points * (1 - (c.rabais || 0))), prixFestival = c => K.festival.cout.map(v => Math.round(v * effetObjets(c, "festival")));
  const dureeMarche = () => K.marche.heures * 3600 / R.vitesseMonde, dureeFestival = c => K.festival.heures * 3600 / R.vitesseMonde * (sait(c, "vin") ? E.festival : 1);
  function refusMarche(S, c) {
    if (enCulture(S, c, "marche")) return "Une marche traverse déjà cette ville"; const n = prixMarche(c) - S.culture.combat;
    return n > 0 ? `Il manque ${n} ${n > 1 ? "points" : "point"} de combat` : null;
  }
  function refusFestival(S, c) {
    if (enCulture(S, c, "festival")) return "Un festival a déjà lieu dans cette ville"; if (c.niv.academie < K.festival.academie) return `Il faut : Académie ${K.festival.academie}`;
    const p = prixFestival(c); return peutPayer(c, p) ? null : Math.max(...p) > capaciteDe(c) ? "Agrandis l'entrepôt" : "Il manque : " + RES.filter((r, i) => c.res[r] < p[i]).map(r => D.ressources[r].toLowerCase()).join(", ");
  }
  function defiler(S, c) { const r = refusMarche(S, c); if (r) return r; S.culture.combat -= prixMarche(c); delete c.rabais; S.culture.cours.push({ genre: "marche", c: c.id, deb: S.t, fin: S.t + dureeMarche() }); compter(S, c, "marches"); return null; }
  function feter(S, c) { const r = refusFestival(S, c); if (r) return r; payer(c, prixFestival(c)); S.culture.cours.push({ genre: "festival", c: c.id, deb: S.t, fin: S.t + dureeFestival(c) }); compter(S, c, "festivals"); return null; }
  function suivreCulture(S) {
    const finis = S.culture.cours.filter(x => x.fin <= S.t); if (!finis.length) return; S.culture.cours = S.culture.cours.filter(x => x.fin > S.t);
    for (const x of finis) { const n = niveauCulture(S), g = K[x.genre].gain; S.culture.points += g; const m = niveauCulture(S);
      noter(S, "culture", `${S.cites[x.c].nom} : ${x.genre === "marche" ? "la marche de la victoire" : "le festival"} s'achève, +${g} ${g > 1 ? "points" : "point"} de culture.`, { c: x.c });
      if (m > n) noter(S, "culture", `Niveau culturel ${m} atteint : tu peux avoir ${m} villes.`, { c: x.c }); }
    S.signal++;
  }

  // ---------- Âmes : chaque soldat du joueur mort en défense en laisse une à sa cité ----------
  // c.ames : { unité : nombre }, sans limite de durée. Ni milice, ni navire, ni créature mythique.
  const aUneAme = u => !!U[u] && u !== "milice" && !U[u].mer && !U[u].dieu;
  function recueillir(c, avant, apres) { // renvoie ce qui vient d'être recueilli, ou null
    if (!c.joueur) return null; const P = {};
    for (const u in avant) { const n = Math.floor(avant[u] - (apres[u] || 0)); if (aUneAme(u) && n > 0) { P[u] = n; c.ames[u] = (c.ames[u] || 0) + n; } }
    return Object.keys(P).length ? P : null;
  }
  function recueillirGroupes(S, groupes, perdre) { // siège ou Cité d'Hadès : chaque mort revient à la cité qui l'avait envoyé
    const G = groupes.map(g => [g, clone(g.unites)]), T = {}; perdre();
    for (const [g, avant] of G) { const P = recueillir(S.cites[g.de], avant, g.unites); for (const u in P) T[u] = (T[u] || 0) + P[u]; }
    return Object.keys(T).length ? T : null;
  }
  const totalAmes = c => Object.values(c.ames).reduce((s, n) => s + n, 0);
  const maxAmes = (S, c, u) => !c.dieu || !c.niv.temple ? 0 : Math.max(0, Math.floor(Math.min(c.ames[u] || 0, faveur(S, c) / R.faveurParAme, popLibre(S, c) / U[u].pop)));
  function refusAmes(S, c, u) { // pourquoi on ne peut pas en ressusciter une seule
    if (!(c.ames[u] > 0)) return "Aucune âme à ressusciter"; if (!c.niv.temple) return "Il faut un temple"; if (!c.dieu) return "Choisis une divinité au temple";
    if (faveur(S, c) < R.faveurParAme) return "Il manque de la faveur divine"; return popLibre(S, c) < U[u].pop ? "Population insuffisante : agrandis la ferme" : null;
  }
  function ressusciter(S, c, u, n) { // les soldats sont aussitôt dans la ville
    n = Math.floor(n); if (!(n > 0)) return "Choisis un nombre"; const r = refusAmes(S, c, u); if (r) return r; if (n > maxAmes(S, c, u)) return "Pas assez d'âmes, de faveur ou de population";
    donnerFaveur(S, c, -n * R.faveurParAme); c.ames[u] -= n; if (!c.ames[u]) delete c.ames[u]; ajouter(c, { [u]: n }); return null;
  }
  function planAmes(S, c) { // tout ressusciter : les soldats les plus chers d'abord, tant que la faveur et la population suffisent
    const P = {}; if (!c.dieu || !c.niv.temple) return P; let f = Math.floor(faveur(S, c) / R.faveurParAme), p = popLibre(S, c); const prix = u => U[u].cout.reduce((s, v) => s + v, 0);
    for (const u of Object.keys(c.ames).sort((a, b) => prix(b) - prix(a))) { const n = Math.max(0, Math.floor(Math.min(c.ames[u], f, p / U[u].pop))); if (n) { P[u] = n; f -= n; p -= n * U[u].pop; } }
    return P;
  }
  function ressusciterTout(S, c) {
    const P = planAmes(S, c), L = Object.keys(P); if (!L.length) return Object.keys(c.ames).map(u => refusAmes(S, c, u)).find(Boolean) || "Aucune âme à ressusciter";
    for (const u of L) ressusciter(S, c, u, P[u]); return null;
  }
  function assautTest(S, c) { // ville de test : des manticores survolent la mer et tuent environ la moitié de la garnison à terre
    const e = S.cites.find(x => !x.joueur && !x.pnj && !x.siege); if (!e) return "Il n'y a plus de rival"; if (!Object.keys(c.unites).some(u => aUneAme(u) && c.unites[u] > 0)) return "Il faut des soldats dans la ville"; if (S.trajets.some(m => m.essai)) return "Une attaque d'essai est déjà en route";
    let n = 1; const pertes = k => { const r = combattre({ att: { unites: { manticore: k }, tech: [] }, def: { unites: c.unites, tech: c.tech, bonus: bonusCombat({}, { sorts: sortsCombat(c), objets: objetsCombat(c, "def") }).def }, rempart: murDe(c), parMer: true }); return r.gagne ? 1 : r.terrestre.attaque / r.terrestre.defense; };
    while (n < 1e5 && pertes(Math.ceil(n * 1.1)) ** R.exposantPertes < 0.5) n = Math.ceil(n * 1.1);
    S.trajets.push({ id: ++S.compteur, genre: "attaque", de: e.id, vers: String(c.id), unites: { manticore: n }, essai: true, dep: S.t, arr: S.t + 60 });
    noter(S, "assaut", `${e.nom} attaque ${c.nom} !`); S.signal++; return null;
  }

  // Toute l'armée d'une cité, par unité : en ville, en formation, en déplacement
  function armee(S, c) {
    const A = {}, plus = (us, k) => { for (const u in us) if (us[u] > 0) (A[u] ||= { ville: 0, formation: 0, dehors: 0 })[k] += us[u]; };
    plus(c.unites, "ville"); for (const f of c.forme) plus({ [f.u]: f.reste }, "formation");
    for (const m of S.trajets) if (m.de === c.id && m.unites) plus(m.unites, "dehors");
    plus(enGarnison(S, c), "dehors");
    return Object.fromEntries(Object.keys(U).filter(u => A[u]).map(u => [u, A[u]]));
  }
  // Une recherche coûte des ressources, ou un point de savoir si le joueur le choisit (savoir = true). La durée est la même.
  function refusRecherche(S, c, id, savoir = false) {
    const t = T[id];
    if (c.tech.includes(id)) return "Déjà étudié";
    if (t.attente) return t.attente;
    if (c.niv.academie < t.aca) return `Il faut : Académie ${t.aca}`;
    if (c.etude) return "Une étude est en cours";
    if (savoir) return c.joueur && S.savoir >= R.savoirParRecherche ? null : "Il manque un point de savoir : termine une quête";
    if (peutPayer(c, t.cout)) return null;
    return Math.max(...t.cout) > capaciteDe(c) ? "Agrandis l'entrepôt" : "Il manque : " + RES.filter((r, i) => c.res[r] < t.cout[i]).map(r => D.ressources[r].toLowerCase()).join(", ");
  }
  function etudier(S, c, id, savoir = false) {
    const r = refusRecherche(S, c, id, savoir); if (r) return r;
    if (savoir) S.savoir -= R.savoirParRecherche; else payer(c, T[id].cout);
    c.etude = { id, deb: S.t, fin: S.t + tempsEtude(id) };
    return null;
  }
  function leverMilice(S, c) {
    if (c.miliceFin) return "La milice est déjà levée";
    c.unites.milice = miliciens(c); c.miliceFin = S.t + R.milice.heures * 3600; compter(S, c, "milices");
    return null;
  }
  function echanger(S, c, de, vers, n) {
    n = Math.floor(n);
    if (!c.niv.marche) return "Il faut un marché";
    if (de === vers) return "Choisis deux ressources différentes";
    if (!(n > 0) || n > c.res[de]) return "Quantité invalide";
    const recu = Math.floor(n * tauxMarche(c));
    if (c.res[vers] + recu > capaciteDe(c)) return "L'entrepôt déborderait";
    c.res[de] -= n; c.res[vers] += recu; compter(S, c, "echanges", n); return null;
  }
  const tauxMarche = c => Math.min(0.95, R.tauxMarche + 0.01 * c.niv.marche);
  const capaciteMarche = c => 500 * c.niv.marche;
  const ESP = D.espionnage, capaciteGrotte = c => c.niv.cachette >= B.cachette.max ? Infinity : ESP.parNiveau * c.niv.cachette, espionEnRoute = (S, c) => S.trajets.find(m => m.genre === "espion" && m.de === c.id);
  function deposerArgent(S, c, n) {
    n = Math.floor(n);
    if (!c.niv.cachette) return "Il faut une grotte";
    if (!(n > 0) || n > c.res.a) return "Quantité invalide";
    if (espionEnRoute(S, c)) return "Un espion est en route : la grotte reste fermée jusqu'à son arrivée";
    if (c.coffre + n > capaciteGrotte(c)) return `La grotte garde ${capaciteGrotte(c)} pièces d'argent au plus à ce niveau`;
    c.res.a -= n; c.coffre += n; compter(S, c, "depots", n); return null;
  }

  // ---------- Temple : divinité et sorts ----------
  const duDieu = (u, d) => U[u].dieu === d;
  // Ce que coûterait le passage à une autre divinité : unités mythiques perdues, partout où elles sont
  function pertesDieu(S, c) {
    const P = {}; if (!c.dieu) return P;
    for (const [u, a] of Object.entries(armee(S, c))) if (duDieu(u, c.dieu)) P[u] = a.ville + a.dehors;
    return P;
  }
  function choisirDieu(S, c, d) {
    if (!c.niv.temple) return "Il faut un temple";
    if (!D.dieux[d]) return "Divinité inconnue";
    if (c.dieu === d) return "Cette divinité est déjà vénérée ici";
    const avant = c.dieu;
    if (avant) {
      for (let i = c.forme.length - 1; i >= 0; i--) if (duDieu(c.forme[i].u, avant)) annulerFormation(S, c, i);
      const retirer = us => { for (const u in us) if (duDieu(u, avant)) delete us[u]; };
      retirer(c.unites);
      for (const m of S.trajets) if (m.de === c.id && m.unites) { retirer(m.unites); m.sorts = []; }
      for (const g of [...citeHades(S).garnison, ...S.cites.flatMap(x => x.siege?.troupes || [])]) if (g.de === c.id) retirer(g.unites); nettoyerHades(S);
      S.trajets = S.trajets.filter(m => m.de !== c.id || !m.unites || Object.values(m.unites).some(n => n > 0));
      if (avant === "ares" && !(c.joueur && S.cites.some(x => x !== c && x.joueur && x.dieu === avant))) donnerFureur(S, c, -R.fureurMax);
      c.sorts = c.sorts.filter(s => D.sorts[s.id].dieu !== avant);
      if (c.joueur && !S.cites.some(x => x !== c && x.joueur && x.dieu === avant)) S.faveur[avant] = 0;
      if (!c.joueur) c.faveur = 0;
    }
    c.dieu = d; return null;
  }
  const ciblesSort = id => D.sorts[id].cible;
  // Attaque du camp adverse en route vers c (ou, pour le joueur, vers une de ses cités). Une illusion trompe les rivaux.
  const aMoi = l => !!(l.joueur || l.siege); // tes villes, et celles que tu assièges
  const assautVers = (S, c) => m => !m.vent && (m.genre === "attaque" || m.genre === "illusion") && m.vers[0] !== "v" && !S.cites[m.de].joueur === !!c.joueur && (+m.vers === c.id || (!!c.joueur && aMoi(but(S, m))));
  const menace = (S, c) => S.trajets.find(m => assautVers(S, c)(m) && +m.vers === c.id && !(m.cache > S.t)); // ce qu'un rival voit venir
  // genre : une des cibles du sort ; ref : numéro du trajet, de la cité, ou nom de l'unité (troupes)
  function refusSort(S, c, id, genre, ref) {
    const x = D.sorts[id]; if (!x) return "Sort inconnu";
    if (!c.niv.temple) return "Il faut un temple";
    const don = id === D.rites.pret && c.joueur && genre === "rival" && sortPrete(S, c, ref) === id, rite = c.joueur && genre === "ville" && cleRites(S) === "ville"; // rites du temple : sort prêté par la prêtresse ; présent reçu même si la population est au complet
    if (c.dieu !== x.dieu && !don) return "Il faut vénérer " + D.dieux[x.dieu];
    if (x.passif) return "Toujours actif";
    if (!x.cible.includes(genre)) return "Ce sort ne se lance pas ici";
    if (x.attente) return x.attente;
    if (x.marche) { if (!c.joueur) return "Les rivaux ne défilent pas"; if (c.rabais) return "Déjà prêt pour la prochaine marche"; if (!c.sorts.length) return "Aucun sort n'agit sur la ville"; }
    if (x.temples && !don && S.cites.filter(v => v === c || (c.joueur && v.joueur && v.dieu === c.dieu)).reduce((t, v) => t + v.niv.temple, 0) < x.temples) return `Il faut ${x.temples} niveaux de temples de ${D.dieux[x.dieu]}`;
    if (genre === "attaque" || genre === "assaut") {
      const m = S.trajets.find(t => t.id === +ref);
      if (!m || !(genre === "assaut" ? assautVers(S, c)(m) : m.de === c.id && m.genre === "attaque")) return genre === "assaut" ? "Aucune attaque ennemie en route" : "Aucune attaque en route";
      if ((genre === "assaut" ? m.sortsDef : m.sorts)?.includes(id)) return "Déjà lancé sur cette attaque";
      if (x.coup && m.unites && !cibleCoup(x, m.unites).length) return x.flotte ? "Aucun navire à couler" : "Aucune troupe terrestre";
      if (x.purge && !m.sorts?.length) return "Aucun sort à lever";
      if (x.cache && S.t > m.dep + (m.arr - m.dep) * x.cache) return "Trop tard : le trajet est déjà trop avancé";
      if (x.renfort) {
        const n = Math.floor(fureur(S, c) / x.renfort.par); if (!n) return "Fureur insuffisante";
        if (c.ile !== but(S, m).ile && popABord({ ...m.unites, [x.renfort.unite]: (m.unites[x.renfort.unite] || 0) + n }) > places(m.unites, c.tech)) return `Pas assez de places à bord pour ${n} spartes`;
      }
    }
    if (genre === "troupes") {
      const u = U[ref]; if (!u || u.dieu || u.mer || !u.pop) return "Choisis des troupes à sacrifier";
      if (!(c.unites[ref] > 0)) return "Aucune de ces troupes en ville";
      if (fureur(S, c) >= R.fureurMax) return "La fureur est au maximum";
    }
    if (genre === "ville" || genre === "rival") {
      const v = genre === "ville" ? c : S.cites[+ref]; if (genre === "rival" && (!v || v.joueur === c.joueur)) return "Choisis une cité rivale";
      if (bouclier(v)) return "Athéna protège cette ville des sorts";
      if (v.sorts.some(s => s.id === id)) return genre === "ville" ? "Déjà actif" : "Déjà actif sur cette cité";
      if (x.purge && !v.sorts.length) return "Aucun sort à lever";
      if (!rite && x.ville?.don && somme(x.ville.don, u => u.pop) > popLibre(S, c)) return "Population insuffisante";
      if (!rite && x.ville?.hasard && x.ville.hasard * Math.max(...RECRUES.map(u => U[u].pop)) > popLibre(S, c)) return "Population insuffisante";
      if (x.ville?.rempart && !v.niv.muraille) return "Cette cité n'a pas de remparts";
      if (x.coup && !cibleCoup(x, v.unites).length) return "Aucun navire à couler";
      if (x.illusion && S.trajets.some(m => m.genre === "illusion" && m.vers === String(v.id))) return "Une illusion est déjà en route";
    }
    if (!don && faveur(S, c) < x.faveur) return "Faveur insuffisante";
    return null;
  }
  const RECRUES = ["epeiste", "frondeur", "archer", "hoplite", "cavalier", "char"]; // Déesse protectrice
  const cibleCoup = (x, us) => Object.keys(us).filter(u => us[u] > 0 && !!U[u].mer === !!x.flotte && !U[u].places);
  const liste = P => Object.entries(P).filter(([, n]) => n > 0).map(([u, n]) => `${n} × ${U[u].nom}`).join(", ");
  // Colère de Zeus, Tempête maritime : pertes au hasard, comptées en population et arrondies à l'inférieur pour les navires
  function frapper(S, x, us) {
    const L = cibleCoup(x, us).sort((a, b) => U[b].pop - U[a].pop), part = x.coup[0] + alea(S) * (x.coup[1] - x.coup[0]), P = {};
    let reste = Math.floor(L.reduce((t, u) => t + us[u] * U[u].pop, 0) * part);
    for (const u of L) { P[u] = Math.floor(us[u] * part); reste -= P[u] * U[u].pop; }
    for (const u of L) { const n = Math.min(us[u] - P[u], Math.floor(reste / U[u].pop)); P[u] += n; reste -= n * U[u].pop; }
    for (const u of L) us[u] -= P[u];
    return P;
  }
  function abattre(S, v) { // un niveau de moins, au hasard ; jamais un chantier en cours, ni ce qui porte la population et les stocks
    const L = Object.keys(B).filter(b => !["ferme", "entrepot"].includes(b) && v.niv[b] > 1 && !v.file.some(q => q.b === b)); if (!L.length) return null;
    const b = L[Math.floor(alea(S) * L.length)]; v.niv[b]--; return `${B[b].nom} : niveau ${v.niv[b] + 1} → ${v.niv[b]}.`;
  }
  const bonusSoif = (e, f) => e.base + Math.floor((f || 0) / e.par) / 100;
  function lancerSort(S, c, id, genre, ref) {
    const r = refusSort(S, c, id, genre, ref); if (r) return r;
    compter(S, c, "sorts"); const x = D.sorts[id], e = x.ville, f = fureur(S, c); if (genre !== "rival" || !c.joueur || sortPrete(S, c, ref) !== id) donnerFaveur(S, c, -x.faveur); noterRite(S, c, genre, ref); if (x.fureur) donnerFureur(S, c, -Math.ceil(f * x.fureur));
    const dire = (vers, texte, bon = true) => rapport(S, { genre: "sort", bon, sort: id, de: c.nom, vers, ref: "", texte });
    if (genre === "troupes") {
      const n = Math.min(c.unites[ref], Math.floor(x.sacrifice.pop / U[ref].pop)); c.unites[ref] -= n; donnerFureur(S, c, n * U[ref].pop * x.sacrifice.fureur); return null;
    }
    if (genre === "attaque") {
      const m = S.trajets.find(t => t.id === +ref); (m.sorts ||= []).push(id);
      if (x.cache) m.cache = m.dep + (m.arr - m.dep) * x.cache;
      if (x.effet?.soif) m.fureur = f;
      if (x.renfort) m.unites[x.renfort.unite] = (m.unites[x.renfort.unite] || 0) + Math.floor(f / x.renfort.par);
      return null;
    }
    if (genre === "assaut") {
      const m = S.trajets.find(t => t.id === +ref), de = S.cites[m.de], vers = c.joueur ? `l'attaque de ${de.nom}` : `tes troupes en route vers ${but(S, m).nom}`;
      if (m.genre === "illusion") return null; // la divinité frappe dans le vide
      if (x.vision) { rapport(S, { genre: "espion", bon: true, assaut: 1, de: c.nom, vers, ref: "", vu: clone({ unites: m.unites }) }); return null; }
      if (x.purge) { m.sorts = []; delete m.cache; delete m.fureur; if (de.joueur || c.joueur) dire(vers, "Tous les sorts qui agissaient sur ces troupes sont levés.", !!c.joueur); return null; }
      if (x.coup) {
        (m.coups ||= []).push(id); const p = liste(frapper(S, x, m.unites)), fini = !Object.values(m.unites).some(n => n > 0);
        if (fini) S.trajets = S.trajets.filter(t => t !== m);
        if (de.joueur || c.joueur) dire(vers, (p ? `Pertes : ${p}.` : "Aucune perte.") + (fini ? " L'attaque est anéantie." : ""), !!c.joueur);
        return null;
      }
      (m.sortsDef ||= []).push(id); return null;
    }
    const v = genre === "rival" ? S.cites[+ref] : c;
    if (x.purge) { v.sorts = []; return null; }
    if (x.marche) { v.rabais = Math.min(x.marche.max, v.sorts.length * x.marche.parSort); return null; }
    if (x.illusion) { S.trajets.push({ id: ++S.compteur, genre: "illusion", de: c.id, vers: String(v.id), dep: S.t, arr: S.t + jusqua(c, v, x.illusion) }); return null; }
    if (x.coup) { const p = liste(frapper(S, x, v.unites)); dire(v.nom, p ? `Coulés à quai : ${p}.` : "Aucun navire coulé."); return null; }
    if (e.heures) v.sorts.push({ id, fin: S.t + e.heures * 3600, ...(e.elan ? { v: { caserne: 1 / (1 + bonusSoif(e.elan, f)) } } : {}) });
    if (e.don) ajouter(v, e.don);
    if (e.res) deposer(v, e.res);
    if (e.hasard) { const P = {}; for (let i = 0; i < e.hasard; i++) { const u = RECRUES[Math.floor(alea(S) * RECRUES.length)]; P[u] = (P[u] || 0) + 1; } ajouter(v, P); if (c.joueur) noter(S, "sort", `${c.nom} : ${x.nom} envoie ${liste(P)}.`, { c: c.id, sort: id }); }
    if (e.batiment) dire(v.nom, abattre(S, v) || "Aucun bâtiment à abattre.");
    if (e.rempart) {
      const n = v.niv.muraille; v.niv.muraille = Math.max(0, n - e.rempart[0] - Math.floor(alea(S) * (e.rempart[1] - e.rempart[0] + 1)));
      v.file = v.file.filter(q => q.b !== "muraille"); recaler(S, v); dire(v.nom, `Remparts : niveau ${n} → ${v.niv.muraille}.`);
    }
    return null;
  }

  // ---------- Combat ----------
  const somme = (us, f) => Object.entries(us || {}).reduce((s, [u, n]) => s + (n || 0) * f(U[u], u), 0);
  const terre = us => Object.fromEntries(Object.entries(us || {}).filter(([u, n]) => n > 0 && !U[u].mer));
  const mer = us => Object.fromEntries(Object.entries(us || {}).filter(([u, n]) => n > 0 && U[u].mer));
  const survivants = (us, perte) => Object.fromEntries(Object.entries(us).map(([u, n]) => [u, n - Math.min(n, Math.round(n * perte))]));
  const places = (us, tech = []) => somme(us, u => u.places ? u.places + (tech.includes("couchettes") ? E.places : 0) : 0);
  // Navires de transport à prendre pour ces troupes, en plus des autres navires qui en portent (transports rapides)
  const transportsRequis = (us, tech = []) => Math.max(0, Math.ceil((popABord(us) - places({ ...us, transport: 0 }, tech)) / places({ transport: 1 }, tech)));
  const refusPlaces = (us, tech) => { const n = transportsRequis(us, tech), k = us.transport || 0; return n > k ? `Il faut ${n} ${n > 1 ? "navires" : "navire"} de transport pour ces troupes (${popABord(us)} places), ${k ? `tu en as choisi ${k}` : "tu n'en as choisi aucun"}` : null; };
  const forceTech = (tech, u) => (tech || []).includes(U[u].dieu ? "divine" : U[u].mer ? "belier" : "phalange") ? E.force : 1;
  const popTerre = us => somme(terre(us), u => u.pop);
  const popABord = us => somme(terre(us), u => u.vol ? 0 : u.bord || u.pop); // les créatures ailées n'embarquent pas
  const attaqueParType = (us, tech = [], kU = () => 1) => { // kU : bonus par unité
    const a = { c: 0, t: 0, j: 0 };
    for (const [u, n] of Object.entries(terre(us))) a[U[u].type] += n * U[u].att * forceTech(tech, u) * kU(u);
    return a;
  };

  // Sorts, objets et héros des deux camps, réunis en bonus pour combattre(). camp : { sorts: [...], objets: [...], fureur (au lancement de Soif de sang), heros, niveau }
  const bonusHeros = n => D.heros.base + D.heros.parNiveau * Math.max(1, Math.min(D.heros.niveauMax, n || 1));
  function bonusCombat(att = {}, def = {}) {
    const vide = () => ({ terre: 1, mer: 1, jet: 1, unite: {}, troupes: 0, flotte: 0, mur: 0, retour: 0 }), A = vide(), Df = vide();
    for (const [camp, moi, lui, nom] of [[att, A, Df, "att"], [def, Df, A, "def"]]) {
      for (const x of [...(camp.sorts || []).map(s => D.sorts[s]), ...(camp.objets || []).map(o => D.objets[o] || D.gardes[o])]) {
        if (!x?.effet || (x.camp && x.camp !== nom)) continue; const e = x.effet;
        moi.terre += e.terre || 0; moi.mer += e.mer || 0; moi.jet += e.jet || 0; moi.retour += e.retour || 0;
        if (e.soif) { const k = bonusSoif(e.soif, camp.fureur); moi.terre += k; moi.mer += k; } lui.troupes += e.troupes || 0;
        lui.terre += e.ennemiTerre || 0; lui.mer += e.ennemiMer || 0; lui.flotte += e.flotte || 0; lui.mur += e.mur || 0;
      }
      const h = D.heros.liste[camp.heros]; if (h) moi.unite[h[1]] = 1 + bonusHeros(camp.niveau);
    }
    return { att: A, def: Df };
  }
  const SANS = { att: bonusCombat().att, def: bonusCombat().def };

  // att/def : {unites, tech, bonus}. chance : -0.15 à 0.15. parMer : phase navale.
  function combattre(o) {
    const r = affronter(o);
    for (const [k, camp] of [["att", o.att], ["def", o.def]]) { // morts ramenés par un sort
      const part = camp.bonus?.retour; if (!part) continue;
      for (const u in camp.unites) if (!U[u].mer) r[k][u] += Math.floor((camp.unites[u] - r[k][u]) * part + 1e-9);
    }
    return r;
  }
  // Ladons : d'autant plus forts que la défense est peuplée, et ils entraînent le reste de l'armée
  function bonusMeute(A, Df) {
    const id = Object.keys(A).find(u => A[u] > 0 && U[u].meute); if (!id) return () => 1;
    const e = U[id].meute, ecart = somme(Df, u => u.pop) - A[id] * U[id].pop, moi = 1 + Math.max(0, Math.min(e.max, Math.floor(ecart / e.pas) * e.taux)), autres = 1 + Math.min(e.maxAutres, A[id] * e.autres);
    return u => u === id ? moi : autres;
  }
  function affronter({ att, def, rempart = 0, chance = 0, nuit = false, parMer = false }) {
    let A = clone(att.unites), Df = clone(def.unites), navale = null, terrestre = null;
    const kNuit = 1 + (nuit ? R.nuit.bonus : 0), exp = R.exposantPertes, bA = att.bonus || SANS.att, bD = def.bonus || SANS.def;
    const kU = b => u => (U[u].mer ? b.mer : b.terre * (U[u].type === "j" ? b.jet : 1)) * (b.unite[u] || 1), kD = u => kU(bD)(u) * forceTech(def.tech, u);
    if (bA.troupes) for (const u in terre(A)) A[u] -= Math.floor(A[u] * bA.troupes + 1e-9);
    const meute = bonusMeute(A, Df), kA = u => kU(bA)(u) * meute(u);
    rempart = Math.max(0, rempart - bD.mur);
    if (parMer && Object.keys(mer(A)).length) { // une attaque seulement ailée survole la flotte adverse
      for (const [F, b] of [[A, bA], [Df, bD]]) if (b.flotte) for (const u in mer(F)) if (!U[u].places) F[u] -= Math.floor(F[u] * b.flotte + 1e-9); // tempête
      const fa = mer(A), fd = Object.fromEntries(Object.entries(mer(Df)).filter(([u]) => !U[u].sacrifice)); // les navires incendiaires attendent leur tour
      const pa = somme(fa, (u, id) => u.att * kA(id) * forceTech(att.tech, id)) * (1 + chance) * (att.percee ? E.percee : 1), pd = somme(fd, (u, id) => u.defMer * kD(id)) * kNuit;
      const gagne = pd === 0 || pa > pd;
      const pertesA = gagne ? (pd ? (pd / pa) ** exp : 0) : 1;
      const pertesD = gagne ? (pa ? 1 : 0) : (pa / pd) ** exp; // des transports seuls, sans défense, sont coulés
      Object.assign(A, survivants(fa, pertesA)); Object.assign(Df, survivants(fd, pertesD));
      if (gagne) for (const f in mer(Df)) if (U[f].sacrifice) for (const u of Object.keys(mer(A)).filter(u => !U[u].places && !U[u].dieu && u !== "colon").sort((x, y) => U[y].pop - U[x].pop)) { // un contre un
        const n = Math.min(Df[f], A[u]); Df[f] -= n; A[u] -= n;
      }
      const passe = !gagne && att.percee ? pa / pd : 0; // percée : la part des transports qui traverse une défense victorieuse
      if (!gagne && !passe) { for (const u in A) if (!U[u].vol) A[u] = 0; }
      else {
        if (!gagne) for (const u in mer(att.unites)) A[u] = U[u].places ? Math.floor(att.unites[u] * passe) : 0; // les troupes sans place à bord coulent avec les transports
        const besoin = popABord(A), dispo = places(A, att.tech);
        if (besoin > dispo) for (const u in terre(A)) if (!U[u].vol) A[u] = Math.floor(A[u] * dispo / besoin);
      }
      navale = { attaque: pa, defense: pd, gagne, percee: !!passe };
      if (!gagne && !Object.keys(terre(A)).length) return { navale, terrestre, gagne: false, att: A, def: Df, rempart };
    }
    let finRempart = rempart, gagne = false;
    const ta = terre(A);
    if (Object.keys(ta).length) {
      const parType = attaqueParType(ta, att.tech, kA); let total = 0;
      for (const k in parType) { parType[k] *= 1 + chance; total += parType[k]; }
      const abattu = Math.min(rempart * 0.6, somme(ta, u => u.siege || 0));
      const eff = rempart - abattu, bonus = (1 + R.rempartParNiveau * eff) * kNuit;
      const base = R.defenseBase[0] + R.defenseBase[1] * eff;
      const td = terre(Df), defType = {}; let defense = 0;
      for (const k in parType) {
        defType[k] = somme(td, (u, id) => u.def[k] * kD(id)) * bonus + base;
        defense += defType[k] * (total ? parType[k] / total : 1 / 3); // la défense compte selon les armes reçues
      }
      gagne = total > defense;
      Object.assign(A, survivants(ta, gagne ? (defense / total) ** exp : 1));
      Object.assign(Df, survivants(td, gagne ? 1 : (total / defense) ** exp));
      finRempart = rempart - Math.floor(abattu * (gagne ? 1 : total / defense) + 1e-9);
      terrestre = { attaque: total, defense, parType, defType, bonus, gagne };
    }
    return { navale, terrestre, gagne, att: A, def: Df, rempart: finRempart };
  }

  // ---------- Simulateur : mêmes règles que arriver(), sans toucher à la partie ----------
  // Des navires chez l'attaquant : il arrive par la mer. Sinon l'assaut part à pied de la même île, sans bataille navale.
  function simuler({ att, def, rempart = 0, chance = 0, nuit = false }) {
    const A = att.unites, navires = Object.keys(mer(A)), troupes = popTerre(A), parMer = navires.length > 0;
    if (!navires.length && !troupes) return { refus: "Ajoute des troupes à l'attaquant." };
    if (navires.some(u => U[u].sacrifice)) return { refus: "Les navires incendiaires ne servent qu'en défense." };
    const manqueP = parMer && refusPlaces(A, att.tech); if (manqueP) return { refus: `${manqueP.replace("tu en as", "il y en a").replace("tu n'en as choisi aucun", "il n'y en a aucun").replace(/choisi (\d+)$/, "$1").replace("il y en a choisi", "il y en a")}. Sans aucun navire, l'attaque part à pied, de la même île.` };
    const B2 = bonusCombat(att, def), o = { att: { unites: A, tech: att.tech, percee: att.percee, bonus: B2.att }, def: { unites: def.unites, tech: def.tech, bonus: B2.def }, rempart, nuit, parMer };
    const reussi = r => r.terrestre ? r.gagne : !!r.navale?.gagne, r = combattre({ ...o, chance }), max = Math.round(R.chance * 100);
    let seuil = null; // plus petite chance, en %, qui donne la victoire à l'attaquant
    for (let c = -max; c <= max && seuil === null; c++) if (reussi(combattre({ ...o, chance: c / 100 }))) seuil = c;
    return { ...r, parMer, reussi: reussi(r), seuil, butin: r.gagne ? Math.floor(somme(terre(r.att), u => u.butin || 0)) : 0 };
  }

  // ---------- Trajets ----------
  const lieu = (S, ref) => ref === "k" ? S.cachette : ref[0] === "v" ? S.villages[+ref.slice(1)] : ref[0] === "m" ? S.monuments[+ref.slice(1)] : ref[0] === "s" ? TERRAINS[+ref.slice(1)] : ref[0] === "b" ? bateauPirate(S, ref) : ref[0] === "p" ? S.pirates.cites.find(x => x.id === ref) : S.cites[+ref];
  const enMer = ref => ref[0] === "b" || ref[0] === "p"; // bateau ou repaire pirate : ni île, ni place fixe dans les données
  const but = (S, m) => m.point || lieu(S, m.vers); // une cible en mer peut avoir disparu : le trajet garde son point d'arrivée
  const position = l => l.ile === "mer" ? { x: l.x, y: l.y } : ({ x: D.iles[l.ile].x + l.dx, y: D.iles[l.ile].y + l.dy });
  const distance = (a, b) => { const p = position(a), q = position(b); return Math.hypot(p.x - q.x, 2 * (p.y - q.y)); }; // vue de biais : la carte est aplatie de moitié
  const allure = (c, u) => Math.round(10 * (1 + (sait(c, U[u].mer ? "cartographie" : "meteo") ? E.marche : 0) + (u === "colon" && sait(c, "voiles") ? E.marche : 0))) / 10;
  // Durée d'un trajet en secondes : préparation, puis route à cette allure. vitesse : celle des unités ou celle du commerce.
  const dureeRoute = (d, allure, vitesse = R.vitesseUnites) => Math.round(60 * (R.minutesDepart / R.vitesseMonde + d * R.minutesParDistance / (allure * vitesse)));
  // Îles des divinités : le courant divin y mène de partout en autant de temps (et en ramène de même) ; le brouillard les ferme au début du monde.
  const divine = l => D.iles[l.ile]?.genre === "evenement", COURANT = R.courant.heures * 3600;
  const brume = (S, l) => S.brouillard > S.t && divine(l), REFUS_BRUME = "Le brouillard cache encore cette île";
  const cachee = (S, i) => D.iles[i].genre === "centre" ? R.brouillard.centre : S.brouillard > S.t && D.iles[i].genre === "evenement"; // île dont ni la vue ni le nom ne sont connus
  const jusqua = (c, l, allure, vitesse) => divine(l) ? COURANT : dureeRoute(distance(c, l), allure, vitesse);
  function dureeTrajet(de, vers, us, retour = false) { // retour : l'objet de vitesse ne compte qu'au départ de la ville
    if (divine(vers)) return COURANT;
    const parMer = de.ile !== vers.ile, hate = retour ? 1 : 1 + objetsActifs(de).reduce((t, x) => t + (x.marche || 0), 0), elan = 1 + Object.entries(us).reduce((t, [u, n]) => t + (U[u].elan ? Math.min(U[u].elan.max, n * U[u].elan.par) : 0), 0); // sirènes
    const v = Object.entries(us).filter(([u, n]) => n > 0 && (!parMer || U[u].mer || U[u].vol)).map(([u]) => U[u].vit * (U[u].mer ? elan : 1) * allure(de, u) * hate);
    return dureeRoute(distance(de, vers), Math.min(...(v.length ? v : [10])) * (vers.zone && vers.zone === maitre(de) ? 1 + INF.zone.vitesse : 1)); // zone : maître de ces eaux, posé par influence()
  }
  // Une attaque arrive par la mer si elle vient d'une autre île, ou si un navire de colons l'accompagne : les troupes embarquent alors sur des transports.
  const parLaMer = (c, cible, us, genre = "attaque") => c.ile !== cible.ile || (genre === "attaque" && us.colon > 0);
  function refusTrajet(S, c, ref, us, genre) {
    const cible = lieu(S, ref), choix = Object.entries(us).filter(([, n]) => n > 0); if (!cible) return "Ces pirates ont disparu";
    if (!choix.length) return "Choisis des troupes";
    if (choix.some(([u, n]) => u === "milice" || n > (c.unites[u] || 0) || !Number.isInteger(n))) return "Troupes indisponibles";
    if (cible === c) return "C'est cette cité";
    if (brume(S, cible)) return REFUS_BRUME;
    if (cible.pnj && S.recit.etape < rangRecit("troupe")) return "Repousse d'abord leur attaque";
    if (cible.siege && c.joueur && genre === "attaque") return "Tu assièges déjà cette ville : envoie des renforts";
    if (cible.siege && c.joueur && us.colon) return "Un navire de colons attend déjà devant la ville";
    if (cible.pnj && us.colon && !Object.keys(terre(us)).length) return "Le navire a besoin de troupes pour l'accompagner";
    if (ref === "k") return genre !== "attaque" ? "On ne renforce pas des pirates" : c.ile !== cible.ile ? "La cachette se pille depuis une ville de son île" : !cible.vu ? "Envoie d'abord un espion : on ne sait pas qui s'y cache" : cible.pris || enMarche(S, ref) ? "Tes troupes s'en occupent déjà" : cleEspion(S) !== "pillage" ? "Écoute d'abord ton éclaireur" : choix.some(([u]) => U[u].mer) ? "La cachette s'attaque à pied" : null;
    if (ref[0] === "s") return genre !== "fondation" ? "Seul un navire de colons peut s'y rendre" : !terrainLibre(S, ref) ? "Ce terrain est déjà occupé" : !terrainOuvert(S, maitre(c), cible) ? "Cette île est réservée à un autre joueur" : choix.length > 1 || us.colon !== 1 ? "Un seul navire de colons suffit" : refusVille(S, c);
    if (ref[0] === "m") {
      if (ref !== "m1") return "Ce sanctuaire ne s'attaque pas";
      if (us.colon) return "La Cité d'Hadès ne se colonise pas";
      if (genre === "renfort" ? cible.tenant !== maitre(c) : cible.tenant === maitre(c)) return genre === "renfort" ? "Tu ne tiens pas la Cité d'Hadès" : "Tu tiens déjà la Cité d'Hadès";
      if (genre === "attaque" && !Object.keys(terre(us)).length) return "Il faut des troupes à terre pour prendre la cité";
    }
    if (enMer(ref)) {
      if (genre !== "attaque") return "On ne renforce pas des pirates";
      if (cible.recit && (cible.enRoute || !cible.unites || ref !== S.voyage?.b)) return "Ces pirates sont déjà loin";
      if (cible.recit && (!choix.some(([u]) => U[u].mer && U[u].att > 0) || !Object.keys(terre(us)).length)) return "Il faut des navires de guerre et des hommes à bord";
      if (us.colon) return "Les colons n'ont rien à y faire";
      if (ref[0] === "b" && !cible.recit && choix.some(([u]) => !abordable(u))) return "Seuls les navires de guerre et les créatures ailées peuvent l'aborder";
      if (ref[0] === "p" && !Object.keys(terre(us)).length) return "Il faut des troupes à terre pour prendre le repaire";
      if (ref[0] === "p" && S.t + dureeTrajet(c, cible, us) >= cible.fin) return "Le repaire aura disparu avant ton arrivée";
    }
    const parMer = parLaMer(c, cible, us, genre);
    if (ref[0] === "v" && c.ile !== cible.ile) return "Ce village n'est attaquable que depuis son île";
    if (us.colon && ref[0] === "v") return "Un village ne se colonise pas";
    if (ref[0] === "v" && genre === "renfort") return !assiege(S, cible) ? "Ce village n'a pas besoin de renforts" : popTerre(us) < SCENE.soldats ? `Envoie au moins ${SCENE.soldats} soldats` : null;
    if (!parMer && genre === "attaque" && choix.some(([u]) => U[u].mer)) return ref[0] === "v" ? "Un village s'attaque à pied" : "Sur ton île, les navires ne servent qu'avec un navire de colons";
    if (us.colon && genre === "attaque" && !cible.pnj && !sait(c, "conquete")) return "À étudier : " + T.conquete.nom;
    if (us.colon && genre === "attaque" && !cible.pnj && refusVille(S, c)) return refusVille(S, c);
    if (genre === "attaque" && choix.some(([u]) => U[u].sacrifice)) return "Les navires incendiaires ne servent qu'en défense";
    if (parMer && refusPlaces(us, c.tech)) return refusPlaces(us, c.tech);
    if (genre === "attaque" && maitre(cible) === maitre(c) && !cible.siege && ref[0] !== "v" && ref[0] !== "m" && !enMer(ref)) return "Cette cité est alliée";
    if (genre === "attaque" && ref[0] === "v" && cible.conquis) return "Ce village est déjà à toi";
    return null;
  }
  function envoyer(S, c, ref, us, genre = "attaque", percee = false, vent = false) { // vent : pouvoir de l'île d'Éole, attaque invisible jusqu'à l'arrivée
    us = Object.fromEntries(Object.entries(us).filter(([, n]) => n > 0));
    const r = refusTrajet(S, c, ref, us, genre) || (percee && !sait(c, "percee") ? "À étudier : " + T.percee.nom : null) || (vent ? refusVent(S, c, ref, us, genre) : null); if (r) return r;
    for (const u in us) c.unites[u] -= us[u];
    const { d, point } = rejoindre(S, c, ref, us);
    S.trajets.push({ id: ++S.compteur, genre, de: c.id, vers: ref, unites: us, dep: S.t, arr: S.t + d, ...(point ? { point } : {}), ...(percee && genre === "attaque" && parLaMer(c, lieu(S, ref), us) ? { percee: true } : {}), ...(vent ? { vent: true, cache: S.t + d } : {}) });
    if (vent) S.vents[maitre(c)] = S.t; return null;
  }
  function rappeler(S, id) {
    const m = S.trajets.find(x => x.id === id);
    if (!m || m.recit || ["retour", "espion", "illusion"].includes(m.genre)) return "Impossible de rappeler";
    const ecoule = S.t - m.dep;
    Object.assign(m, { genre: "retour", dep: S.t, arr: S.t + ecoule, butin: m.res || null });
    return null;
  }
  function refusEspion(S, c, ref, argent) {
    if (!c.niv.cachette) return "Il faut une grotte";
    const cache = ref === "k" && S.cachette; if (ref === "k") { const r = !cache ? "La cachette a disparu" : c.ile !== cache.ile ? "L'espion doit partir d'une ville de cette île" : cache.vu ? "Tu sais déjà ce qu'elle contient" : enMarche(S, ref) ? "Un espion est déjà en route" : cleEspion(S) !== "espion" ? "Écoute d'abord ton éclaireur" : argent !== ESP.argent ? `Cet espion demande ${ESP.argent} pièces d'argent` : null; if (r) return r; }
    if (!(argent >= ESP.mise)) return `Un espion coûte au moins ${ESP.mise} pièces d'argent`;
    if (argent > c.coffre) return "Pas assez d'argent dans la grotte";
    if (brume(S, lieu(S, ref))) return REFUS_BRUME;
    return null;
  }
  function espionner(S, c, ref, argent) {
    argent = Math.floor(argent); const r = refusEspion(S, c, ref, argent), cache = ref === "k" && S.cachette; if (r) return r; c.coffre -= argent;
    const d = Math.min(jusqua(c, lieu(S, ref), 40), marcheCourte(S, c, ref));
    S.trajets.push({ id: ++S.compteur, genre: "espion", de: c.id, vers: ref, argent, dep: S.t, arr: S.t + d, ...(cache ? { point: lieuCache(cache) } : {}) });
    return null;
  }
  const marcheOccupe = (S, c) => S.trajets.filter(m => ["convoi", "offrande", "troc"].includes(m.genre) && m.de === c.id).reduce((s, m) => s + RES.reduce((q, r) => q + (m.res[r] || 0), 0), 0);
  const dureeConvoi = (c, l) => jusqua(c, l, 20, R.vitesseCommerce);
  function ravitailler(S, c, ref, res) {
    const tot = RES.reduce((s, r) => s + (res[r] || 0), 0);
    const pris = marcheOccupe(S, c), offrande = ref === "m0"; if (!offrande && ref[0] === "m") return "Aucune ressource n'est acceptée ici";
    if (brume(S, lieu(S, ref))) return REFUS_BRUME;
    if (offrande && !c.niv.marche) return "Il faut un marché";
    if (!(tot > 0)) return "Choisis une quantité";
    if (RES.some(r => (res[r] || 0) > c.res[r])) return "Ressources insuffisantes";
    if (tot + pris > capaciteMarche(c)) return "Capacité du marché dépassée";
    RES.forEach(r => c.res[r] -= res[r] || 0);
    const d = dureeConvoi(c, lieu(S, ref));
    S.trajets.push({ id: ++S.compteur, genre: offrande ? "offrande" : "convoi", de: c.id, vers: ref, res, dep: S.t, arr: S.t + d });
    return null;
  }

  const heure = t => (8 + t / 3600) % 24;
  const estNuit = t => heure(t) >= R.nuit.debut && heure(t) < R.nuit.fin;
  const jour = t => Math.floor((8 * 3600 + t) / 86400) + 1;

  const GARDES = { commerce: 20, autres: 40 }; // rapports conservés ; le commerce ne chasse pas les combats
  function rapport(S, r) { // camps : maître et taille des deux villes à cet instant, pour l'en-tête du rapport
    const camp = nom => { const c = S.cites.find(x => x.nom === nom); return c ? { moi: !!c.joueur, m: maitre(c), n: c.niv.conseil, ...(c.pnj ? { pnj: 1 } : {}) } : null; };
    S.rapports.unshift({ id: ++S.compteur, t: S.t, lu: false, camps: [camp(r.de), camp(r.vers)], ...r });
    const com = r.genre === "commerce", L = S.rapports.filter(x => (x.genre === "commerce") === com); if (L.length > GARDES[com ? "commerce" : "autres"]) S.rapports.splice(S.rapports.indexOf(L[L.length - 1]), 1);
    S.signal++;
  }
  const soutien = (S, m, de, vers, plus) => rapport(S, { genre: "soutien", bon: true, de: de.nom, vers: vers.nom, ref: m.vers, unites: clone(m.unites), ...plus });
  function effacerRapports(S, ids) { S.rapports = S.rapports.filter(r => !ids.includes(r.id)); }
  function piller(cible, us) {
    return emporter(cible.res, protege(cible.niv), somme(terre(us), u => u.butin));
  }
  function emporter(res, garde, reste) { // vide « res » à parts égales, dans la limite de ce que les troupes portent
    const cap = Math.floor(reste), pris = { b: 0, p: 0, a: 0 };
    for (let tour = 0; tour < 3; tour++) {
      const ok = RES.filter(r => res[r] - garde - pris[r] >= 1); if (!ok.length) break;
      const part = reste / ok.length;
      for (const r of ok) { const q = Math.min(part, res[r] - garde - pris[r]); pris[r] += q; reste -= q; }
    }
    RES.forEach(r => { pris[r] = Math.floor(pris[r]); res[r] -= pris[r]; });
    return { pris, cap };
  }
  function rentrer(S, m, us, butin) {
    if (m.essai) return; // attaque d'essai : ses créatures n'ont pas de ville
    us = Object.fromEntries(Object.entries(us).filter(([, n]) => n > 0));
    if (!Object.keys(us).length) return;
    const de = S.cites[m.de];
    S.trajets.push({ id: ++S.compteur, genre: "retour", de: m.de, vers: m.vers, unites: us, butin, dep: S.t, arr: S.t + Math.min(marcheCourte(S, de, m.vers), dureeTrajet(de, but(S, m), us, true)), ...(m.point ? { point: m.point } : {}) });
  }
  function ajouter(c, us) { for (const u in us) c.unites[u] = (c.unites[u] || 0) + us[u]; }
  function deposer(c, res) { if (res) for (const r of RES) c.res[r] = Math.max(c.res[r], Math.min(capaciteDe(c), c.res[r] + (res[r] || 0))); }

  function arriver(S, m) {
    const de = S.cites[m.de], cible = but(S, m), village = m.vers[0] === "v";
    if (m.genre === "retour") { ajouter(de, m.unites || {}); if (m.entier) for (const r of RES) de.res[r] += m.butin[r]; else deposer(de, m.butin); /* entier : les ressources reprises à Skiron, même au-delà de l'entrepôt */ if (de.joueur) { S.signal++; noter(S, "troupes", `Tes troupes sont revenues de ${cible.nom} à ${de.nom}.`, { c: de.id }); } return; }
    if (m.genre === "convoi") { deposer(cible, m.res); if (cible.joueur) compter(S, de, "convois"); if (de.joueur || cible.joueur) rapport(S, { genre: "commerce", bon: true, de: de.nom, vers: cible.nom, ref: m.vers, donne: clone(m.res) }); return; }
    if (m.genre === "troc") { deposer(de, m.recu); if (de.joueur) rapport(S, { genre: "commerce", bon: true, de: de.nom, vers: cible.nom, ref: m.vers, troc: true, donne: clone(m.res || {}), recu: clone(m.recu) }); return; }
    if (m.genre === "offrande") {
      const n = RES.reduce((s, r) => s + (m.res[r] || 0), 0); marquer(S, "offrandes", maitre(de), n); compter(S, de, "offrandes", n);
      if (de.joueur) { S.signal++; noter(S, "offrande", `L'offrande de ${de.nom} est déposée à l'autel de Déméter : +${n} points.`); } return;
    }
    if (m.genre === "fondation") {
      if (!terrainLibre(S, m.vers) || !terrainOuvert(S, maitre(de), cible)) { if (de.joueur) noter(S, "troupes", `Le terrain de ${cible.nom} est occupé : tes colons reviennent.`); rentrer(S, m, m.unites, null); } else fonder(S, de, m.vers);
      if (de.joueur) S.signal++; return;
    }
    if (enMer(m.vers)) { assautPirates(S, m, de); return; }
    if (m.vers === "m1" && (m.genre === "renfort" || m.genre === "attaque")) { assautHades(S, m, de); return; }
    if (m.genre === "renfort") {
      if (village && assiege(S, cible)) { S.discipline.sauve = true; S.signal++; noter(S, "quete", `${cible.nom} est sauvé : les assaillants se rendent sans combattre.`); }
      if (cible.siege && de.joueur) { rejoindreSiege(S, m, de, cible); return; }
      if (cible.joueur === de.joueur) { ajouter(cible, m.unites); if (de.joueur) soutien(S, m, de, cible); else S.signal++; } else rentrer(S, m, m.unites, null);
      return;
    }
    if (m.genre === "espion" && m.vers === "k") { // « La cachette pirate » : l'espion y entre toujours
      if (S.cachette) S.cachette.vu = true; rapport(S, { genre: "espion", bon: true, de: de.nom, vers: cible.nom, ref: "k", argent: m.argent, vu: { unites: {}, res: { b: 0, p: 0, a: ESP.argent } } }); return;
    }
    if (m.vers === "k") { pillerCachette(S, m, de, cible); return; }
    if (m.genre === "espion") { // réussi : la cible n'en sait rien et garde son argent ; démasqué : sa grotte perd la mise de l'espion
      const contre = village || m.vers === "m1" ? 0 : cible.coffre;
      const ok = m.argent * (sait(de, "espionnage") ? E.espion : 1) > contre * (!village && sait(cible, "cryptographie") ? E.contreEspion : 1);
      if (!ok) cible.coffre = Math.max(0, cible.coffre - Math.min(contre, m.argent));
      if (ok && !village && m.vers !== "m1") compter(S, de, "espions");
      rapport(S, { genre: "espion", bon: ok, de: de.nom, vers: cible.nom, ref: m.vers, argent: m.argent, vu: ok ? clone(m.vers === "m1" ? { unites: troupesHades(S) } : village ? { unites: cible.garde } : { unites: cible.unites, niv: cible.niv, res: cible.res }) : null });
      return;
    }
    if (m.genre === "illusion") { if (de.joueur) rapport(S, { genre: "sort", bon: true, sort: "illusion", de: de.nom, vers: cible.nom, ref: "", texte: "L'armée fantôme s'est dissipée aux portes de la cité." }); return; }
    // Attaque
    if (m.recit) { (m.recit === "pirates" ? assautPirateSiege : assautBandits)(S, m, de, cible); return; }
    if (cible.siege) { (de.joueur ? rejoindreSiege : assautSiege)(S, m, de, cible); return; }
    if (village ? cible.conquis : maitre(cible) === maitre(de)) { rentrer(S, m, m.unites, null); return; }
    const surVille = village ? [] : sortsCombat(cible), aAtt = s => D.sorts[s].camp === "att"; // un sort jeté sur la cité par l'ennemi sert l'attaquant
    const sortsAtt = [...(m.sorts || []), ...surVille.filter(aAtt)], sortsDef = [...(m.sortsDef || []), ...surVille.filter(s => !aAtt(s))], objetsAtt = objetsCombat(de, "att"), objetsDef = village ? [] : [...objetsCombat(cible, "def"), ...gardesDe(S, cible)], bo = bonusCombat({ sorts: sortsAtt, objets: objetsAtt, fureur: m.fureur }, { sorts: sortsDef, objets: objetsDef });
    const chance = Math.round((alea(S) * 2 - 1) * R.chance * 100) / 100, nuit = estNuit(S.t);
    const avant = clone(village ? cible.garde : cible.unites);
    const parMer = de.ile !== cible.ile || parLaMer(de, cible, m.unites) && !refusPlaces(m.unites, de.tech), mur = village ? 0 : murDe(cible);
    const r = combattre({ att: { unites: m.unites, tech: de.tech, percee: m.percee, bonus: bo.att }, def: { unites: avant, tech: cible.tech || [], bonus: bo.def }, rempart: mur, chance, nuit, parMer });
    for (const s of sortsAtt) if (D.sorts[s].rendu) donnerFureur(S, de, D.sorts[s].rendu * (somme(m.unites, u => u.pop) - somme(r.att, u => u.pop)));
    let butin = null, cap = 0, conquete = false, grele = null, vol = 0, ames = null; const siege = !village && r.gagne && r.att.colon > 0 && !!de.joueur;
    const styx = ameStyx(S, de, m.unites, r.att), hostiles = !village && ligue(S, maitre(de), maitre(cible));
    if (village) { cible.garde = r.def; if (r.gagne) { Object.assign(cible, neufVillage(S.t), { conquis: true }); conquete = true; } else if (de.joueur) reversTuto(S, de, m, r.att); }
    else {
      ames = recueillir(cible, avant, r.def); cible.unites = r.def; cible.niv.muraille = Math.max(0, cible.niv.muraille - (mur - r.rempart)); // ce que le bélier abat, sans le niveau prêté par un objet
      if (cible.miliceFin && !cible.unites.milice) cible.unites.milice = 0;
      cible.file = cible.file.filter(f => f.b !== "muraille" || r.rempart === mur);
      recaler(S, cible);
      if (r.gagne && !siege) { const p = piller(cible, r.att); butin = p.pris; cap = p.cap; compter(S, de, "butin", RES.reduce((s, r) => s + butin[r], 0)); }
      if (r.gagne && sait(de, "grele") && r.att.catapulte > 0 && alea(S) < r.att.catapulte * E.grele) grele = abattre(S, cible);
      if (r.gagne && sait(de, "pillage") && de.dieu && cible.dieu) {
        vol = Math.floor(Math.min(faveur(S, cible), R.faveur.max - faveur(S, de), somme(r.att, (u, id) => u.dieu && id !== "hydre" ? E.faveurParMythe : 0)));
        if (vol > 0) { donnerFaveur(S, cible, -vol); donnerFaveur(S, de, vol); }
      }
      if (siege) assieger(S, cible, de, r.att);
    }
    if (r.gagne && !village && cible.id !== S.recit?.cite) compter(S, de, "victoires"); if (r.navale?.gagne && r.navale.defense > 0) compter(S, de, "navales");
    if (r.gagne && hostiles && !cible.siege) ebranler(S, de, cible);
    const x2 = hostiles ? INF.coalition.combat : 1, pc = village || cible.pnj ? null : de.joueur ? gagnerCombat(S, "off", x2 * tombes(avant, r.def), sait(de, "experience") ? tombes(m.unites, r.att) : 0) : cible.joueur ? gagnerCombat(S, "def", x2 * tombes(m.unites, r.att), sait(cible, "experience") ? tombes(avant, r.def) : 0) : null; // points de combat : contre les autres joueurs seulement
    if (de.joueur || cible.joueur) rapport(S, {
      genre: "combat", offensif: !!de.joueur, pc, bon: de.joueur ? r.gagne : !r.gagne, de: de.nom, vers: cible.nom, ref: m.vers, village, conquete, siege,
      chance, nuit, sortsAtt, sortsDef, objetsAtt, objetsDef, fureur: m.fureur, attAvant: m.unites, attApres: r.att, defAvant: avant, defApres: r.def,
      // sans survivant, on ne sait rien de la défense adverse
      aveugle: de.joueur && !Object.values(r.att).some(n => n > 0),
      murAvant: mur, murApres: r.rempart, navale: r.navale, terrestre: r.terrestre, butin, cap, grele, vol, ames: ames || styx, vent: m.vent,
    });
    if (!siege) rentrer(S, m, r.att, butin);
  }

  // ---------- Siège : une ville battue ne se prend qu'en gardant le navire de colons devant elle ----------
  // x.siege : { de : cité qui a lancé l'attaque ; debut, fin ; troupes : [{ de, unites }], navire de colons compris ; recit : siège de l'histoire, qui ne finit qu'avec elle }. La ville reste à son maître jusqu'à la fin, mais il n'y commande plus rien.
  const troupesSiege = x => reunir(x.siege.troupes);
  function assieger(S, x, de, us) {
    Object.assign(x, { unites: {}, file: [], forme: [], etude: null, miliceFin: null, siege: { de: de.id, debut: S.t, fin: S.t + R.siege.heures * 3600, troupes: [{ de: de.id, unites: Object.fromEntries(Object.entries(us).filter(([, n]) => n > 0)) }], ...(x.pnj ? { recit: true } : {}) } });
    noter(S, "troupes", `Siège ${deNom(x.nom)} : le navire de colons doit tenir ${R.siege.heures} heures.`);
  }
  function rejoindreSiege(S, m, de, x) {
    const L = x.siege.troupes; let g = L.find(q => q.de === de.id); if (!g) L.push(g = { de: de.id, unites: {} });
    for (const u in m.unites) g.unites[u] = (g.unites[u] || 0) + m.unites[u];
    if (cleRecit(S) === "soutien" && x.siege.recit) S.recit.soutien = true;
    soutien(S, m, de, x, { siege: true });
  }
  function conquerir(S, x) { // le siège a tenu : la ville change de maître, les assiégeants s'y installent
    if (!x.pnj) villePrise(S, maitre(x), "moi");
    const Q = x.siege; delete x.siege; Q.troupes.find(g => g.unites.colon > 0).unites.colon--;
    Object.assign(x, { joueur: true, pnj: false, unites: {}, file: [], forme: [], etude: null, miliceFin: null, dieu: null, faveur: 0, fureur: 0, sorts: [] });
    S.trajets = S.trajets.filter(m => m.de !== x.id); // les armées de l'ancien maître se dispersent
    const h = citeHades(S); h.garnison = h.garnison.filter(g => g.de !== x.id); nettoyerHades(S);
    ajouter(x, troupesSiege({ siege: Q })); S.signal++; noter(S, "troupes", `${x.nom} est à toi : le navire de colons a tenu.`);
  }
  function finirSiege(S, x) { // siège rompu ou levé : la ville reste à son maître, les survivants rentrent
    const Q = x.siege; delete x.siege; for (const g of Q.troupes) rentrer(S, { de: g.de, vers: String(x.id) }, g.unites, null);
  }
  function leverSiege(S, x) {
    if (!x?.siege) return "Il n'y a pas de siège ici"; if (x.siege.recit) return "Ce n'est pas le moment d'abandonner";
    finirSiege(S, x); noter(S, "troupes", `Le siège ${deNom(x.nom)} est levé : tes troupes rentrent.`); S.signal++; return null;
  }
  function combatSiege(S, m, de, x, parMer) { // l'attaquant affronte les assiégeants, à l'abri des remparts de la ville
    const chance = Math.round((alea(S) * 2 - 1) * R.chance * 100) / 100, nuit = estNuit(S.t), avant = clone(troupesSiege(x)), sortsAtt = m.sorts || [], sortsDef = m.sortsDef || [], bo = bonusCombat({ sorts: sortsAtt, objets: objetsCombat(de, "att"), fureur: m.fureur }, { sorts: sortsDef });
    const r = combattre({ att: { unites: m.unites, tech: m.recit ? [] : de.tech, bonus: bo.att }, def: { unites: avant, tech: S.cites[x.siege.de].tech, bonus: bo.def }, rempart: x.niv.muraille, chance, nuit, parMer });
    const rompu = r.gagne || !!r.navale?.gagne && r.navale.attaque > 0; r.def.colon = rompu ? 0 : avant.colon; // le navire de colons ne coule que si la défense tombe
    return { r, rompu, compte: (ames, pc = null) => rapport(S, { genre: "combat", offensif: false, pc, bon: !rompu, defSiege: rompu ? "rompu" : "tenu", de: m.depuis?.nom || de.nom, vers: x.nom, ref: m.vers, conquete: false, chance, nuit, sortsAtt, sortsDef, objetsAtt: objetsCombat(de, "att"), fureur: m.fureur, attAvant: m.unites, attApres: r.att, defAvant: avant, defApres: r.def, aveugle: false, murAvant: x.niv.muraille, murApres: r.rempart, navale: r.navale, terrestre: r.terrestre, butin: null, cap: 0, grele: null, vol: 0, ames }) };
  }
  function assautSiege(S, m, de, x) { // le navire de colons coule : tout est à refaire
    const { r, rompu, compte } = combatSiege(S, m, de, x, de.ile !== x.ile), G = releve(x.siege.troupes), ames = recueillirGroupes(S, x.siege.troupes, () => partager(x.siege.troupes, r.def)); x.niv.muraille = r.rempart; compte(ames, gagnerCombat(S, "def", (ligue(S, maitre(de), "moi") ? INF.coalition.combat : 1) * tombes(m.unites, r.att), tombesExperts(S, G)));
    if (rompu) { finirSiege(S, x); noter(S, "troupes", `Le siège ${deNom(x.nom)} est rompu : le navire de colons a coulé.`); }
    rentrer(S, m, r.att, null);
  }
  function recaler(S, c) { c.file.forEach((x, k) => { const d = x.fin - x.deb; if (k) x.deb = c.file[k - 1].fin; else if (x.deb > S.t) x.deb = S.t; x.fin = x.deb + d; }); }

  // ---------- Îles des divinités ----------
  // S.concours : { prochain, offrandes, hades, dieux : points du jour par maître, victoire : points de victoire, bonus : faveur en plus, podiums : derniers résultats }
  // Un maître est "moi" pour le joueur, ou le numéro de sa capitale pour un rival (maison : capitale dont dépend une ville fondée).
  const maitre = c => c.joueur ? "moi" : String(c.maison ?? c.id);
  const maitres = S => [...new Set(S.cites.filter(c => !c.joueur && !c.pnj).map(maitre))]; // rivaux encore en jeu
  // Îles de départ : S.maisons donne le maître de chacune. Lui seul peut y fonder, tant qu'il lui reste une cité.
  const proprietaire = (S, ile) => { const k = S.maisons[ile]; return k !== undefined && enLice(S, k) ? k : null; };
  const terrainOuvert = (S, k, t) => [null, k].includes(proprietaire(S, t.ile));
  const TERRAINS = D.terrains.map((t, i) => ({ ...t, id: "s" + i })), CONCOURS = ["offrandes", "hades", "dieux"];
  const terrainLibre = (S, ref) => !S.cites.some(c => c.terrain === ref);
  const enLice = (S, k) => k === "moi" || S.cites.some(c => !c.joueur && maitre(c) === k); // un rival entièrement conquis quitte les classements
  function marquer(S, quoi, k, n) { S.concours[quoi][k] = (S.concours[quoi][k] || 0) + n; }
  const rangs = (S, quoi) => Object.entries(S.concours[quoi]).filter(([k, n]) => n > 0 && enLice(S, k)).sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ k, n }));
  function distribuer(S) { // un podium par île, à minuit
    const C = S.concours, G = R.concours, P = { t: C.prochain }; C.prochain += G.heures * 3600; C.bonus = {}; payerRois(S); if (S.brouillard >= P.t) return; // les îles étaient encore fermées
    CONCOURS.forEach((quoi, i) => {
      const L = rangs(S, quoi).slice(0, G.podium.length); P[quoi] = L.map(x => ({ ...x }));
      L.forEach((x, r) => {
        marquer(S, "victoire", x.k, G.podium[r]); if (quoi === "dieux") C.bonus[x.k] = G.bonusFaveur[r];
        if (x.k === "moi") noter(S, "podium", `${D.monuments[i].titre} : tu finis ${r ? r + 1 + "e" : "premier"} du jour, +${G.podium[r]} ${G.podium[r] > 1 ? "points" : "point"} de victoire${quoi === "dieux" ? ` et +${Math.round(G.bonusFaveur[r] * 100)} % de faveur dans toutes tes villes` : ""}.`);
      });
      if (G.remiseAZero) C[quoi] = {};
    });
    C.podiums.unshift(P); C.podiums.length = Math.min(C.podiums.length, 7); S.signal++;
  }
  function offrirFaveur(S, c, n, d = c.dieu) {
    n = Math.floor(n); if (S.brouillard > S.t) return REFUS_BRUME; if (!c.dieu) return "Choisis une divinité au temple";
    if (!(n >= R.concours.donFaveurMin)) return `Offre au moins ${R.concours.donFaveurMin} de faveur`;
    if (n > faveur(S, c, d)) return "Faveur insuffisante";
    if (c.joueur) S.faveur[d] -= n; else c.faveur -= n;
    marquer(S, "dieux", maitre(c), n); compter(S, c, "dons", n); return null;
  }

  // Cité d'Hadès : tenue par la garnison d'un seul maître, qui peut réunir les troupes de plusieurs de ses villes
  const citeHades = S => S.monuments[1];
  const reunir = L => { const P = {}; for (const g of L) for (const u in g.unites) P[u] = (P[u] || 0) + g.unites[u]; return P; };
  const garnisonHades = (S, c) => reunir(citeHades(S).garnison.filter(g => g.de === c.id));
  const enGarnison = (S, c) => reunir([...citeHades(S).garnison, ...S.cites.flatMap(x => x.siege?.troupes || [])].filter(g => g.de === c.id)); // Cité d'Hadès et sièges en cours
  const troupesHades = S => { const P = { ...citeHades(S).garde }; for (const g of citeHades(S).garnison) for (const u in g.unites) P[u] = (P[u] || 0) + g.unites[u]; return P; };
  function nettoyerHades(S) { // retire les unités à zéro ; sans garnison, la cité redevient libre
    const h = citeHades(S); for (const g of h.garnison) for (const u in g.unites) if (!(g.unites[u] > 0)) delete g.unites[u];
    h.garnison = h.garnison.filter(g => Object.keys(g.unites).length); if (h.tenant !== null && !h.garnison.length) Object.assign(h, { tenant: null, joueur: false, depuis: S.t });
  }
  function poster(S, c, us) {
    const h = citeHades(S); let g = h.garnison.find(x => x.de === c.id); if (!g) h.garnison.push(g = { de: c.id, unites: {} });
    for (const u in us) if (us[u] > 0) g.unites[u] = (g.unites[u] || 0) + us[u];
    if (h.tenant !== maitre(c)) Object.assign(h, { tenant: maitre(c), joueur: !!c.joueur, depuis: S.t }); nettoyerHades(S);
  }
  function repartirPertes(S, reste) { // les pertes se partagent entre les villes selon leur part de la garnison
    const h = citeHades(S);
    if (h.tenant === null) { h.garde = Object.fromEntries(Object.entries(reste).filter(([, n]) => n > 0)); return; }
    partager(h.garnison, reste); nettoyerHades(S);
  }
  function partager(troupes, reste) {
    for (const u in reste) {
      const L = troupes.filter(g => g.unites[u] > 0), tot = L.reduce((s, g) => s + g.unites[u], 0); let r = reste[u];
      L.forEach((g, i) => { const n = i === L.length - 1 ? r : Math.min(r, Math.round(g.unites[u] * reste[u] / tot)); g.unites[u] = n; r -= n; });
    }
  }
  function assautHades(S, m, de) {
    const h = citeHades(S), moi = maitre(de);
    if (h.tenant === moi) { poster(S, de, m.unites); if (de.joueur) soutien(S, m, de, { nom: D.monuments[1].nom }); return; }
    if (m.genre === "renfort") { rentrer(S, m, m.unites, null); if (de.joueur) { S.signal++; noter(S, "troupes", "La Cité d'Hadès est tombée avant l'arrivée de tes renforts : ils rentrent."); } return; }
    const sortsAtt = m.sorts || [], sortsDef = m.sortsDef || [], bo = bonusCombat({ sorts: sortsAtt, objets: objetsCombat(de, "att"), fureur: m.fureur }, { sorts: sortsDef });
    const chance = Math.round((alea(S) * 2 - 1) * R.chance * 100) / 100, nuit = estNuit(S.t), avant = clone(troupesHades(S)), ancien = h.tenant, mur = R.concours.hades.mur;
    const r = combattre({ att: { unites: m.unites, tech: de.tech, percee: m.percee, bonus: bo.att }, def: { unites: avant, tech: [], bonus: bo.def }, rempart: mur, chance, nuit, parMer: de.ile !== h.ile });
    for (const s of sortsAtt) if (D.sorts[s].rendu) donnerFureur(S, de, D.sorts[s].rendu * (somme(m.unites, u => u.pop) - somme(r.att, u => u.pop)));
    if (r.gagne) compter(S, de, "hades"); if (r.navale?.gagne && r.navale.defense > 0) compter(S, de, "navales");
    const G = releve(h.garnison), ames = recueillirGroupes(S, h.garnison, () => repartirPertes(S, r.def)) || ameStyx(S, de, m.unites, r.att);
    const pc = de.joueur ? ancien === null ? null : gagnerCombat(S, "off", tombes(avant, r.def), sait(de, "experience") ? tombes(m.unites, r.att) : 0) : ancien === "moi" ? gagnerCombat(S, "def", tombes(m.unites, r.att), tombesExperts(S, G)) : null; // les gardiens d'Hadès ne sont à personne
    if (r.gagne) { h.garnison = []; h.garde = {}; nettoyerHades(S); poster(S, de, r.att); } else rentrer(S, m, r.att, null);
    if (de.joueur || ancien === "moi") rapport(S, {
      genre: "combat", offensif: !!de.joueur, pc, bon: de.joueur ? r.gagne : !r.gagne, de: de.nom, vers: D.monuments[1].nom, ref: "m1", village: false, conquete: r.gagne && !!de.joueur,
      chance, nuit, sortsAtt, sortsDef, objetsAtt: objetsCombat(de, "att"), fureur: m.fureur, attAvant: m.unites, attApres: r.att, defAvant: avant, defApres: r.def,
      aveugle: !!de.joueur && !Object.values(r.att).some(n => n > 0), murAvant: mur, murApres: mur, navale: r.navale, terrestre: r.terrestre, butin: null, cap: 0, ames,
    });
  }
  function quitterHades(S, c) { // toutes les troupes de cette ville rentrent
    const h = citeHades(S), g = h.garnison.find(x => x.de === c.id); if (!g) return "Aucune troupe de cette ville à la Cité d'Hadès";
    h.garnison = h.garnison.filter(x => x !== g); rentrer(S, { de: c.id, vers: "m1" }, g.unites, null); nettoyerHades(S); return null;
  }
  function fonder(S, de, ref) {
    const t = lieu(S, ref), niv = {}; for (const b in B) niv[b] = 0; Object.assign(niv, { conseil: 1, scierie: 1, carriere: 1, mine: 1, ferme: 1, entrepot: 1 });
    const c = { id: S.cites.length, terrain: ref, nom: t.nom, ile: t.ile, dx: t.dx, dy: t.dy, joueur: !!de.joueur, profil: de.joueur ? undefined : de.profil, ...(de.joueur ? {} : { maison: +maitre(de) }), force: 0, niv, tech: [], etude: null, file: [], forme: [], unites: {}, coffre: 0, miliceFin: null, dieu: de.joueur ? null : de.dieu, faveur: 0, fureur: 0, sorts: [], effets: [], ames: {}, pense: S.t + 300, res: { b: 400, p: 400, a: 400 } };
    S.cites.push(c); if (de.joueur) noter(S, "travaux", `${t.nom} est fondée sur l'île ${D.iles[t.ile].nom}.`, { c: c.id }); return c;
  }
  const prochainMinuit = t => { const j = R.concours.heures * 3600, m = 16 * 3600; return m + Math.max(0, Math.floor((t - m) / j) + 1) * j; };
  const neufConcours = t => ({ prochain: prochainMinuit(t), offrandes: {}, hades: {}, dieux: {}, victoire: {}, bonus: {}, podiums: [] });
  const neufMonuments = () => D.monuments.map((x, i) => ({ id: "m" + i, nom: x.nom, ile: x.ile, dx: x.dx, dy: x.dy, joueur: false, ...(x.cle === "hades" ? { tenant: null, depuis: 0, garnison: [], garde: clone(R.concours.hades.garde) } : {}) }));

  function leverBrouillard(S) { // S.eveil : moment où les îles se sont ouvertes
    S.brouillard = 0; S.eveil = S.t; S.signal++; noter(S, "podium", "Le brouillard se lève : les trois îles des divinités sont ouvertes à tous.");
  }
  function poserBrouillard(S, jours = R.brouillard.jours) { // les îles se vident : garnisons et envois rentrent, les points du jour s'effacent
    S.brouillard = jours * 86400; const h = citeHades(S), C = S.concours;
    for (const g of h.garnison.splice(0)) rentrer(S, { de: g.de, vers: "m1" }, g.unites, null);
    Object.assign(h, { tenant: null, joueur: false, garde: clone(R.concours.hades.garde) }); for (const q of CONCOURS) C[q] = {}; C.bonus = {};
    for (const m of [...S.trajets]) if (divine(but(S, m)) && m.genre !== "retour") rappeler(S, m.id); S.trajets = S.trajets.filter(m => !(m.genre === "espion" && divine(but(S, m))));
  }
  // Partie d'avant : le brouillard n'y descend que si elle est encore à ses débuts et que le joueur n'a rien commencé là-bas
  function ancienBrouillard(S) {
    const C = S.concours, venu = S.monuments[1].joueur || [...CONCOURS, "victoire"].some(q => C[q].moi > 0) || S.cites.some(divine) || S.trajets.some(m => S.cites[m.de].joueur && divine(but(S, m)));
    if (venu || S.t >= R.brouillard.jours * 86400) S.brouillard = 0; else poserBrouillard(S);
  }

  // Les rivaux participent aussi, chacun avec son île préférée
  function concourir(S, c) {
    const gout = c.id % 3, envie = i => alea(S) < (gout === i ? 0.12 : 0.05);
    if (c.niv.marche && envie(0)) {
      const place = capaciteMarche(c) - marcheOccupe(S, c), n = Math.floor(Math.min(place / 3, ...RES.map(r => c.res[r] * 0.35)));
      if (n >= 30) ravitailler(S, c, "m0", { b: n, p: n, a: n });
    }
    if (c.dieu && c.niv.temple && envie(2)) { const n = Math.floor(faveur(S, c) * 0.4); if (n >= 20) offrirFaveur(S, c, n); }
    if (c.niv.caserne && !S.brouillard && S.t > (S.eveil || 0) + R.concours.hades.ouvertureRivaux * 3600 && envie(1)) viserHades(S, c);
  }
  function viserHades(S, c) {
    const h = citeHades(S); if (h.tenant === maitre(c) || (S.calme && h.joueur) || S.trajets.some(m => m.de === c.id && m.unites) || menace(S, c)) return;
    const us = armeeAssaut(c, c.ile !== h.ile); if (popTerre(us) < 15) return;
    if (!combattre({ att: { unites: us, tech: c.tech }, def: { unites: troupesHades(S) }, rempart: R.concours.hades.mur, chance: -0.05, parMer: c.ile !== h.ile }).gagne) return;
    if (envoyer(S, c, "m1", us) === null && h.joueur) { noter(S, "assaut", `${c.nom} attaque la Cité d'Hadès !`); S.signal++; S.alerte = (S.alerte || 0) + 1; }
  }

  // ---------- Influence, titres, pouvoirs des grandes îles, coalitions et guerre ouverte ----------
  // Rien de l'influence n'est enregistré : elle se recalcule quand une ville grandit, change de maître ou est ébranlée. Seuls ses effets le sont :
  // S.titres : { archonte : { maître : 1 }, roi : { île : maître }, stratege : { île : [maîtres] }, hegemon, depuis } ; S.coalitions : [{ id, roi, ile, ouvert : fin de l'appel, debut, fin, membres, avis : [[maître, heure]] }]
  // S.guerre : { k, debut, fin } ; S.finPartie : { k, t } ; S.repits : fin du répit d'un maître après un événement ; S.vents : dernière attaque portée par Éole ; S.oracle : { t } : dernier rapport de l'Oracle ; S.colosses : { maître : { c, t, hist : { cité : heure } } }
  // Sur une cité ou un village, zone : maître de ces eaux. Sur une cité, ebranle : jusqu'à quand sa défaite l'empêche de compter.
  const GRANDES = D.iles.map((l, i) => i).filter(i => D.iles[i].genre === "grande"), POINTS_NIV = Array.from({ length: 80 }, (_, n) => Math.round(4 * n ** 1.6)), memoire = new WeakMap();
  const neufInfluence = () => ({ titres: { archonte: {}, roi: {}, stratege: {}, hegemon: null, depuis: 0 }, coalitions: [], guerre: null, finPartie: null, repits: {}, vents: {}, oracle: null, colosses: {} });
  function influenceCite(S, c) { // points des bâtiments seulement : une armée qui sort ne fait pas perdre un titre
    if (c.pnj || c.siege || c.ebranle > S.t) return 0; let n = 0; for (const b in c.niv) n += POINTS_NIV[c.niv[b]]; return D.iles[c.ile].genre === "grande" ? n * INF.grande : n;
  }
  function influence(S) { // { forces : par cité, iles : [{ maître : influence }], sources : cercles d'influence }
    const forces = S.cites.map(c => influenceCite(S, c)), noms = S.cites.map(maitre), cle = forces.map((f, i) => noms[i] + ":" + f).join(); let m = memoire.get(S); if (m?.cle === cle) return m;
    m = { cle, forces, iles: D.iles.map(() => ({})), sources: [] };
    S.cites.forEach((c, i) => { if (!forces[i]) return; const P = m.iles[c.ile], p = position(c); P[noms[i]] = (P[noms[i]] || 0) + forces[i]; m.sources.push({ x: p.x, y: p.y, f: forces[i], k: noms[i], r: INF.rayon.base + INF.rayon.racine * Math.sqrt(forces[i]) }); });
    memoire.set(S, m); for (const l of [...S.cites, ...S.villages]) l.zone = zoneEn(S, position(l)); return m;
  }
  function zoneEn(S, p) { // maître de ces eaux : la somme de ses villes, chacune de moins en moins forte avec la distance ; la plus forte l'emporte
    const T = {}; let k = null; for (const q of influence(S).sources) { const d = Math.hypot(p.x - q.x, 2 * (p.y - q.y)); if (d < q.r) T[q.k] = (T[q.k] || 0) + q.f * (1 - d / q.r); }
    for (const x in T) if (k === null || T[x] > T[k]) k = x; return k;
  }
  const premier = (P, seuil) => { let k = null; for (const x in P) if (P[x] >= seuil && (k === null || P[x] > P[k])) k = x; return k; };
  function calculerTitres(S) {
    const { iles } = influence(S), T = { archonte: {}, roi: {}, stratege: {}, hegemon: null }, rois = {};
    for (const i in S.maisons) if (premier(iles[i], INF.archonte.seuil) === S.maisons[i]) T.archonte[S.maisons[i]] = 1;
    for (const i of GRANDES) {
      const k = premier(iles[i], INF.roi.seuil), n = {}; if (k !== null) { T.roi[i] = k; rois[k] = (rois[k] || 0) + 1; }
      for (const c of S.cites) if (c.ile === i && !c.pnj && !c.siege) n[maitre(c)] = (n[maitre(c)] || 0) + 1; const L = Object.keys(n).filter(x => n[x] >= INF.stratege.villes && x !== k); if (L.length) T.stratege[i] = L;
    }
    if (jour(S.t) >= INF.hegemon.jour || S.hegemonEssai) for (const k in rois) if (rois[k] >= INF.hegemon.iles) T.hegemon = k; return T;
  }
  const archonte = (S, c) => S.titres?.archonte[maitre(c)];
  const titresDe = (S, k) => ({ archonte: !!S.titres.archonte[k], roi: GRANDES.filter(i => S.titres.roi[i] === k), stratege: GRANDES.filter(i => S.titres.stratege[i]?.includes(k)), hegemon: S.titres.hegemon === k });
  const nomMaitre = (S, k) => `le maître ${deNom(S.cites[k].nom)}`, Nom = t => t[0].toUpperCase() + t.slice(1);
  // Pouvoir d'une grande île : 2 pour son roi, 1 (version réduite) pour un stratège, 0 sinon
  const pouvoir = (S, k, cle) => { const i = GRANDES.find(i => D.iles[i].pouvoir === cle); return S.titres?.roi[i] === k ? 2 : S.titres?.stratege[i]?.includes(k) ? 1 : 0; };
  const pouvoirs = S => GRANDES.map(i => ({ ile: i, cle: D.iles[i].pouvoir, niv: pouvoir(S, "moi", D.iles[i].pouvoir) }));

  function suivreInfluence(S) {
    const A = S.titres, N = calculerTitres(S);
    for (const i of GRANDES) {
      const a = A.roi[i], n = N.roi[i], ile = D.iles[i].nom; if (a === n) continue;
      if (a === "moi") noter(S, "titre", `Tu n'es plus Roi de l'île ${ile}.`); if (n === "moi") noter(S, "titre", `Tu es Roi de l'île ${ile} !`); else if (n !== undefined) noter(S, "titre", `${Nom(nomMaitre(S, n))} devient Roi de l'île ${ile}.`);
      if (n !== undefined) appeler(S, n, i); S.signal++;
    }
    for (const i of GRANDES) { const a = A.stratege[i]?.includes("moi"), n = N.stratege[i]?.includes("moi"), ile = D.iles[i].nom; if (n && !a) noter(S, "titre", `Tu es Stratège de l'île ${ile}.`); else if (a && !n && N.roi[i] !== "moi") noter(S, "titre", `Tu n'es plus Stratège de l'île ${ile}.`); }
    if (!A.archonte.moi !== !N.archonte.moi) noter(S, "titre", N.archonte.moi ? `Tu es Archonte de ton île : production +${Math.round(INF.archonte.production * 100)} %.` : "Tu n'es plus Archonte de ton île.");
    if (A.hegemon !== N.hegemon) {
      N.depuis = S.t; S.signal++; if (A.hegemon === "moi") noter(S, "titre", "Tu n'es plus Hégémon.");
      if (N.hegemon === "moi") noter(S, "titre", "Tu es Hégémon ! Tu peux déclencher la guerre ouverte."); else if (N.hegemon !== null) noter(S, "titre", `${Nom(nomMaitre(S, N.hegemon))} devient Hégémon.`);
    } else N.depuis = A.depuis;
    S.titres = N;
    suivreCoalitions(S); suivreGuerre(S);
  }
  function prochainInfluence(S) {
    let t = Infinity; const plus = x => { if (x > S.t && x < t) t = x; };
    for (const c of S.cites) if (c.ebranle) plus(c.ebranle); for (const x of S.coalitions) { if (x.debut === null) plus(x.ouvert); else plus(x.fin); for (const [, h] of x.avis) plus(h); }
    if (S.guerre) plus(S.guerre.fin); const h = S.titres.hegemon; if (h !== null && h !== "moi") plus(Math.max(S.titres.depuis + INF.guerre.attente * 3600, S.repits[h] || 0)); plus((INF.hegemon.jour - 1) * 86400 - 8 * 3600); return t;
  }
  function payerRois(S) { // à minuit, avec les podiums
    const n = {}; for (const i in S.titres.roi) n[S.titres.roi[i]] = (n[S.titres.roi[i]] || 0) + INF.roi.points; for (const k in n) if (enLice(S, k)) marquer(S, "victoire", k, n[k]);
    if (n.moi) noter(S, "titre", `Ta couronne te rapporte ${n.moi} points de victoire aujourd'hui.`);
  }
  // ---------- Coalition : les autres maîtres contre un nouveau roi ----------
  const uni = (S, x) => x.debut !== null && x.fin > S.t; // coalition en cours
  const ligue = (S, a, b) => a !== b && (!!S.guerre && (S.guerre.k === a || S.guerre.k === b) || S.coalitions.some(x => uni(S, x) && (x.roi === a && x.membres.includes(b) || x.roi === b && x.membres.includes(a)))); // ces deux maîtres se battent dans un événement
  const ennemiDe = (S, k) => S.guerre && S.guerre.k !== k ? S.guerre.k : S.coalitions.find(x => uni(S, x) && x.membres.includes(k))?.roi ?? null;
  const occupe = (S, k) => S.guerre?.k === k || S.coalitions.some(x => x.roi === k) || S.repits[k] > S.t;
  function appeler(S, roi, ile) { // 24 h pour se liguer ; les rivaux décident d'avance, les voisins plus volontiers
    if (S.finPartie || occupe(S, roi)) return; const ouvert = S.t + INF.coalition.appel * 3600, ici = { ile, dx: 0, dy: 0 }, avis = [];
    for (const k of maitres(S)) if (k !== roi) { const pres = S.cites.some(c => maitre(c) === k && distance(c, ici) < R.rivaux.portee), oui = alea(S) < INF.coalition.envie[pres ? 0 : 1], h = S.t + alea(S) * (ouvert - S.t); if (oui) avis.push([k, h]); }
    S.coalitions.push({ id: ++S.compteur, roi, ile, ouvert, debut: null, fin: null, membres: [], avis });
    if (roi !== "moi") noter(S, "titre", `Tu as ${INF.coalition.appel} h pour te liguer contre le Roi de l'île ${D.iles[ile].nom}.`);
  }
  const coalitionsPour = (S, k) => S.coalitions.filter(x => x.roi === k || x.membres.includes(k) || x.ouvert > S.t);
  const refusCoalition = (S, x, k) => !x ? "Cette coalition n'existe plus" : x.roi === k ? "Elle est dirigée contre toi" : x.membres.includes(k) ? "Tu en fais déjà partie" : x.ouvert <= S.t ? "Il est trop tard pour la rejoindre" : null;
  function rejoindreCoalition(S, id, k = "moi") {
    const x = S.coalitions.find(q => q.id === +id), r = refusCoalition(S, x, k); if (r) return r; x.membres.push(k); const ile = D.iles[x.ile].nom;
    if (x.debut === null) { x.debut = S.t; x.fin = S.t + INF.coalition.heures * 3600; if (k !== "moi") noter(S, x.roi === "moi" ? "assaut" : "titre", x.roi === "moi" ? `Une coalition se lève contre toi, Roi de l'île ${ile} !` : `Une coalition se lève contre le Roi de l'île ${ile}.`); }
    else if (x.roi === "moi") noter(S, "assaut", `${Nom(nomMaitre(S, k))} rejoint la coalition contre toi.`);
    S.signal++; return null;
  }
  function finirCoalition(S, x, tombe) { // tombe : le roi a perdu une ville ou sa couronne
    S.coalitions = S.coalitions.filter(q => q !== x); S.repits[x.roi] = S.t + INF.coalition.repit * 3600; const ile = D.iles[x.ile].nom, C = INF.coalition, dedans = x.membres.includes("moi");
    for (const k of tombe ? x.membres : [x.roi]) { if (!enLice(S, k)) continue; const n = tombe ? C.victoire : C.tenue; marquer(S, "victoire", k, n); if (k === "moi") S.culture.combat += C.prime;
      if (k === "moi") noter(S, "titre", `${tombe ? `La coalition a gagné contre le Roi de l'île ${ile}` : `Tu as tenu face à la coalition de l'île ${ile}`} : +${n} points de victoire et +${C.prime} points de combat.`); }
    if (tombe ? x.roi === "moi" : dedans) noter(S, "titre", tombe ? `La coalition de l'île ${ile} a eu raison de toi.` : `Le Roi de l'île ${ile} a tenu : la coalition se disperse.`); S.signal++;
  }
  function suivreCoalitions(S) {
    for (const x of [...S.coalitions]) {
      for (const a of x.avis.filter(a => a[1] <= S.t)) { x.avis.splice(x.avis.indexOf(a), 1); if (enLice(S, a[0])) rejoindreCoalition(S, x.id, a[0]); }
      const regne = S.titres.roi[x.ile] === x.roi; if (x.debut === null) { if (!regne || x.ouvert <= S.t) { S.coalitions = S.coalitions.filter(q => q !== x); if (regne && x.roi === "moi") noter(S, "titre", "Personne n'a osé se liguer contre toi."); } }
      else if (!regne) finirCoalition(S, x, true); else if (x.fin <= S.t) finirCoalition(S, x, false);
    }
  }
  function villePrise(S, ancien, nouveau) { for (const x of [...S.coalitions]) if (uni(S, x) && x.roi === ancien && x.membres.includes(nouveau)) finirCoalition(S, x, true); }
  function ebranler(S, de, c) { // ville battue pendant un événement : elle ne compte plus un temps dans l'influence de son maître
    c.ebranle = S.t + INF.ebranle * 3600; if (c.joueur) noter(S, "titre", `${c.nom} est ébranlée : elle ne compte plus dans ton influence pendant ${INF.ebranle} h.`); else if (de.joueur) noter(S, "titre", `${c.nom} est ébranlée : elle ne compte plus dans l'influence de son maître pendant ${INF.ebranle} h.`);
  }
  // ---------- Guerre ouverte : l'Hégémon contre tous ----------
  const refusGuerre = (S, k) => S.finPartie ? "La partie est déjà gagnée" : S.guerre ? "Une guerre ouverte est déjà en cours" : S.titres.hegemon !== k ? "Il faut être Hégémon" : S.repits["g" + k] > S.t ? "Tu dois d'abord te remettre de la dernière guerre" : null;
  function declarerGuerre(S, k = "moi") {
    const r = refusGuerre(S, k); if (r) return r; S.guerre = { k, debut: S.t, fin: S.t + INF.guerre.heures * 3600 }; S.coalitions = S.coalitions.filter(x => x.roi !== k);
    noter(S, "assaut", k === "moi" ? `La guerre ouverte commence : tiens ${INF.guerre.heures / 24} jours et tu gagnes la partie.` : `${Nom(nomMaitre(S, k))}, Hégémon, déclenche la guerre ouverte ! S'il tient ${INF.guerre.heures / 24} jours, il gagne la partie.`); S.signal++; return null;
  }
  function suivreGuerre(S) {
    const h = S.titres.hegemon, G = S.guerre;
    if (!G) { if (h !== null && h !== "moi" && S.t >= S.titres.depuis + INF.guerre.attente * 3600) declarerGuerre(S, h); return; }
    if (h !== G.k) { S.guerre = null; S.repits["g" + G.k] = S.repits[G.k] = S.t + INF.guerre.repit * 3600; noter(S, "titre", G.k === "moi" ? "Tu n'es plus Hégémon : la guerre ouverte est perdue, la partie continue." : "L'Hégémon est tombé : la guerre ouverte est finie."); if (G.k !== "moi") { marquer(S, "victoire", "moi", INF.coalition.victoire); } S.signal++; }
    else if (G.fin <= S.t) { S.guerre = null; S.finPartie = { k: G.k, t: S.t }; noter(S, "titre", G.k === "moi" ? "Tu as tenu : tu gagnes la partie !" : `${Nom(nomMaitre(S, G.k))} a tenu : il gagne la partie.`); S.signal++; }
  }
  // ---------- Pouvoirs des grandes îles ----------
  function ameStyx(S, de, avant, apres) { // Styx : les soldats morts en attaque laissent aussi une âme ; une sur deux pour un stratège
    const n = de.joueur ? pouvoir(S, "moi", "styx") : 0; if (!n) return null; if (n === 2) return recueillir(de, avant, apres);
    return recueillir(de, Object.fromEntries(Object.entries(avant).map(([u, k]) => [u, (apres[u] || 0) + Math.floor((k - (apres[u] || 0)) * INF.pouvoirs.styx)])), apres);
  }
  const pretVent = (S, k) => { const n = pouvoir(S, k, "eole"); return n ? (S.vents[k] ?? -1e12) + INF.pouvoirs.eole[n - 1] * 3600 : Infinity; }; // heure de la prochaine attaque invisible
  function refusVent(S, c, ref, us, genre) { // Éole : une attaque que sa victime ne voit pas venir
    if (!pouvoir(S, maitre(c), "eole")) return "Il faut être Roi ou Stratège de l'île d'Éole"; if (genre !== "attaque" || !/^\d+$/.test(ref) || S.cites[+ref].pnj) return "Éole ne porte que les attaques contre la ville d'un joueur";
    if (us.colon) return "Éole ne porte pas les navires de colons"; return pretVent(S, maitre(c)) > S.t ? "Les vents d'Éole ne sont pas encore revenus" : null;
  }
  // Oracle : un rapport d'espion sur une île entière, une fois par jour pour le roi, tous les deux jours pour un stratège
  const pretOracle = S => { const n = pouvoir(S, "moi", "oracle"); return n ? (S.oracle?.t ?? -1e12) + INF.pouvoirs.oracle[n - 1] * 3600 : Infinity; };
  const visiblesOracle = (S, i) => ({ villes: S.cites.filter(c => c.ile === i && !c.joueur), villages: S.villages.filter(v => v.ile === i && !v.conquis), hades: S.monuments[1].ile === i && !S.monuments[1].joueur });
  const ilesOracle = S => D.iles.map((l, i) => i).filter(i => { if (cachee(S, i)) return false; const v = visiblesOracle(S, i); return v.villes.length || v.villages.length || v.hades; });
  function refusOracle(S, i) { if (!pouvoir(S, "moi", "oracle")) return "Il faut être Roi ou Stratège de l'île de l'Oracle"; if (pretOracle(S) > S.t) return "L'Oracle a déjà parlé"; return ilesOracle(S).includes(+i) ? null : "Il n'y a rien à voir sur cette île"; }
  function observer(S, i) { // personne n'en sait rien, aucune grotte ne l'arrête
    i = +i; const r = refusOracle(S, i); if (r) return r; const v = visiblesOracle(S, i); S.oracle = { t: S.t };
    rapport(S, { genre: "espion", bon: true, oracle: true, de: "L'Oracle", vers: `l'île ${D.iles[i].nom}`, ref: "", ile: i, vu: null,
      villes: v.villes.map(c => clone({ id: c.id, nom: c.nom, m: maitre(c), pnj: !!c.pnj, unites: c.unites, niv: c.niv, res: c.res, coffre: c.coffre, dieu: c.dieu })), villages: v.villages.map(x => clone({ nom: x.nom, unites: x.garde })), hades: v.hades ? clone(troupesHades(S)) : null }); return null;
  }
  function flotteVue(S, m) { // Sirènes : navires d'une attaque reçue ; leur nombre pour le roi, leurs types seulement pour un stratège
    const n = pouvoir(S, "moi", "sirenes"); return !n || !m.unites ? null : { nombres: n === 2, navires: Object.fromEntries(Object.entries(mer(m.unites)).filter(([, k]) => k > 0)) };
  }
  const colosseSur = (S, c) => { const Q = S.colosses?.[maitre(c)]; return Q && Q.c === c.id ? pouvoir(S, maitre(c), "colosse") : 0; };
  function gardesDe(S, c) { // défenses d'une ville qui ne viennent ni de ses troupes ni de ses remparts
    if (c.pnj) return []; influence(S); const n = colosseSur(S, c); return [...(c.zone === maitre(c) ? ["zone"] : []), ...(n ? [n === 2 ? "colosse" : "colosse1"] : [])];
  }
  function refusColosse(S, c) {
    const k = maitre(c), Q = S.colosses[k], X = INF.pouvoirs.colosse; if (!pouvoir(S, k, "colosse")) return "Il faut être Roi ou Stratège de l'île du Colosse"; if (Q?.c === c.id) return "Le colosse garde déjà cette ville";
    if (Q && Q.t + X.delai * 3600 > S.t) return "Le colosse a déjà marché aujourd'hui"; return Q?.hist[c.id] + X.repos * 3600 > S.t ? "Il est déjà venu ici cette semaine" : null;
  }
  function placerColosse(S, c) { const r = refusColosse(S, c); if (r) return r; const Q = S.colosses[maitre(c)] ||= { hist: {} }; Q.c = c.id; Q.t = Q.hist[c.id] = S.t; S.signal++; return null; }
  function placerColosseIA(S, c) { if (!pouvoir(S, maitre(c), "colosse") || refusColosse(S, c)) return; const Q = S.colosses[maitre(c)]; if (menace(S, c) || !Q || maitre(S.cites[Q.c]) !== maitre(c)) placerColosse(S, c); } // il court à la ville menacée
  function essaiRoi(S, ile) { // ville de test : une ville forte, fondée d'un coup, qui donne la couronne de cette île
    const k = S.titres.roi[ile]; if (k === "moi") return "Tu es déjà Roi de cette île"; const t = TERRAINS.find(t => t.ile === +ile && terrainLibre(S, t.id)); if (!t) return "Il n'y a plus de place sur cette île";
    const c = fonder(S, S.cites.find(x => x.joueur), t.id); for (const b in B) c.niv[b] = Math.min(B[b].max, 20); Object.assign(c.unites, { epeiste: 150, archer: 150, hoplite: 150, bireme: 30 }); ajusterCulture(S); suivreInfluence(S); return S.titres.roi[ile] === "moi" ? null : "Un rival y est encore plus fort que toi";
  }

  // ---------- Pirates ----------
  // S.pirates : { graine : hasard à part, bateaux, cites : repaires de l'événement en cours, relance : prochain bateau, repaires : prochain événement, calmes : fin du répit par cité }
  // Bateau : { id : "b3", niv, unites, cale : ressources volées, raids, route : points suivis de dep à arr, cible : numéro de la cité visée ou null, enRoute, repos : départ suivant }
  // Repaire : { id : "p4", niv, unites, cale : trésor, mur, fin, tombe : garnison battue }
  const P = R.pirates, MER = { l: CARTE.taille[0] / CARTE.unite, h: CARTE.taille[1] / CARTE.unite };
  const COTES = D.iles.map(l => ({ x: l.x, y: l.y, rx: l.genre === "depart" ? 120 : 178, ry: l.genre === "depart" ? 70 : 100 })); // contour des îles, à éviter
  const NOMS_PIRATES = ["La Murène", "Le Crabe borgne", "La Harpie noire", "Le Requin d'Icare", "La Veuve salée", "Le Kraken", "La Lame rouge", "Le Vieux Triton", "La Gorgone", "Le Corbeau des mers"];
  const bateauPirate = (S, id) => { const b = S.pirates.bateaux.find(x => x.id === id); return b && Object.assign(b, positionPirate(b, S.t)); };
  const abordable = u => !!(U[u].vol || (U[u].mer && U[u].att > 0)); // qui peut attaquer un bateau en pleine mer
  const multiplier = (o, k) => Object.fromEntries(Object.entries(o).map(([u, n]) => [u, Math.floor(n * k)]).filter(([, n]) => n > 0));
  const equipagePirate = b => somme(terre(b.unites), u => u.pop);
  const troupesPirates = niv => ({ ...multiplier(P.equipage, niv), ...multiplier(P.escorte, niv) });
  const niveauPirate = t => 1 + Math.floor(t / 86400 / P.joursParNiveau);

  // Trajet en mer : ligne brisée qui contourne les îles
  const pas = (a, b) => Math.hypot(a.x - b.x, 2 * (a.y - b.y)), longueur = L => L.slice(1).reduce((s, p, i) => s + pas(L[i], p), 0);
  const auLarge = (p, k) => COTES.every(o => ((p.x - o.x) / o.rx) ** 2 + ((p.y - o.y) / o.ry) ** 2 >= k * k);
  const borner = p => ({ x: Math.max(30, Math.min(MER.l - 30, p.x)), y: Math.max(30, Math.min(MER.h - 30, p.y)) });
  function contourner(a, b, essais = 5) {
    if (!essais) return [a, b]; let pris = null;
    for (const o of COTES) {
      const A = [(a.x - o.x) / o.rx, (a.y - o.y) / o.ry], d = [(b.x - o.x) / o.rx - A[0], (b.y - o.y) / o.ry - A[1]], n = d[0] ** 2 + d[1] ** 2; if (!n) continue;
      const k = -(A[0] * d[0] + A[1] * d[1]) / n; if (k <= 0.001 || k >= 0.999) continue;
      const q = [A[0] + d[0] * k, A[1] + d[1] * k], r = Math.hypot(...q); if (r >= 1 || (pris && pris.k <= k)) continue;
      const v = r > 0.01 ? q.map(x => x / r) : [-d[1] / Math.sqrt(n), d[0] / Math.sqrt(n)]; pris = { k, p: borner({ x: o.x + v[0] * o.rx * 1.25, y: o.y + v[1] * o.ry * 1.25 }) };
    }
    return pris ? [...contourner(a, pris.p, essais - 1), ...contourner(pris.p, b, essais - 1).slice(1)] : [a, b];
  }
  function positionPirate(b, t) {
    const L = b.route, fin = L[L.length - 1]; if (!b.enRoute || t >= b.arr) return { x: fin.x, y: fin.y };
    let reste = longueur(L) * Math.max(0, t - b.dep) / (b.arr - b.dep);
    for (let i = 1; i < L.length; i++) { const l = pas(L[i - 1], L[i]); if (reste <= l) { const k = l ? reste / l : 0; return { x: L[i - 1].x + (L[i].x - L[i - 1].x) * k, y: L[i - 1].y + (L[i].y - L[i - 1].y) * k }; } reste -= l; }
    return { x: fin.x, y: fin.y };
  }
  const capPirate = (b, t) => { const p = positionPirate(b, t), q = positionPirate(b, t + 600), L = b.route; return (Math.abs(q.x - p.x) > 1e-6 ? q.x - p.x : L[L.length - 1].x - L[Math.max(0, L.length - 2)].x) < 0 ? -1 : 1; }; // -1 : vers la gauche
  function pointMer(S, k = 1.15) { for (let i = 0; i < 60; i++) { const p = { x: 60 + alea(S.pirates) * (MER.l - 120), y: 60 + alea(S.pirates) * (MER.h - 120) }; if (auLarge(p, k)) return p; } return { x: 60, y: 60 }; }
  function rivage(c) { // au large de l'île, du côté de la cité
    const o = COTES[c.ile], v = [c.dx / o.rx, c.dy / o.ry], n = Math.hypot(...v), w = n > 0.01 ? v.map(x => x / n) : [0, 1]; return borner({ x: o.x + w[0] * o.rx * 1.08, y: o.y + w[1] * o.ry * 1.08 });
  }

  // Ce que pèse la défense d'une cité face aux pilleurs : habitants de ses troupes et navires de guerre (un par milicien), renforcés par les remparts
  const defensePirates = c => Math.round(somme(c.unites, (u, id) => id === "milice" ? 1 : u.places || id === "colon" ? 0 : u.pop) * (1 + R.rempartParNiveau * murDe(c)));
  const partPillee = (b, c) => { const e = equipagePirate(b) * P.tenue; return e ? P.part * Math.max(0, 1 - defensePirates(c) / e) : 0; };

  function creerBateau(S, pos) {
    const Q = S.pirates, niv = Math.min(P.niveauMax, niveauPirate(S.t) + (alea(Q) < 0.3 ? 1 : 0)), libres = NOMS_PIRATES.filter(n => !Q.bateaux.some(b => b.nom === n));
    Q.bateaux.push({ id: "b" + ++Q.compteur, nom: libres[Math.floor(alea(Q) * libres.length)] || "Bateau pirate", ile: "mer", ...pos, niv, unites: troupesPirates(niv), cale: { b: 0, p: 0, a: 0 }, raids: 0, route: [pos], dep: S.t, arr: S.t, cible: null, enRoute: false, repos: S.t + 600 + Math.floor(alea(Q) * 7200) });
  }
  function neufsPirates(graine, t) {
    const S = { t, pirates: { v: 2, graine: (graine ^ 0x51F15E) | 0, compteur: 0, bateaux: [], cites: [], relance: t + P.relance * 3600, repaires: Math.max(P.repaires.premier * 3600, t + 3600), calmes: {} } };
    for (let i = 0; i < 3; i++) creerBateau(S, pointMer(S)); return S.pirates;
  }
  const traque = (S, b) => S.trajets.some(m => m.vers === b.id && m.genre === "attaque"); // une flotte arrive : il l'attend à l'ancre
  const pillable = (S, c) => !c.pnj && (c.joueur ? !merFermee(S) && !S.calme : S.t > S.protection || (!!S.avantTest && !S.aZero)); // le joueur : dès son premier port, pas avant
  function annoncer(S, texte, alerte) { noter(S, "pirates", texte); S.signal++; if (alerte) S.alerte = (S.alerte || 0) + 1; }
  function appareiller(S, b, vise) { // un voyage : vers une cité au hasard, ou une simple promenade
    const Q = S.pirates, L = S.cites.filter(c => pillable(S, c) && !(Q.calmes[c.id] > S.t) && !Q.bateaux.some(x => x !== b && x.enRoute && x.cible === c.id));
    const c = vise || (L.length && alea(Q) < P.envie ? L[Math.floor(alea(Q) * L.length)] : null), ici = positionPirate(b, S.t);
    b.route = contourner(ici, c ? rivage(c) : pointMer(S)); b.dep = S.t; b.arr = S.t + Math.max(60, Math.round(60 * longueur(b.route) * R.minutesParDistance / P.vitesse)); b.enRoute = true; b.cible = c ? c.id : null;
    if (c?.joueur) annoncer(S, `Des pirates font voile vers ${c.nom} : ${b.nom}, niveau ${b.niv}.`, true);
  }
  function accoster(S, b) {
    const Q = S.pirates, c = b.cible === null ? null : S.cites[b.cible]; b.route = [positionPirate(b, b.arr)]; b.enRoute = false; b.cible = null;
    b.repos = S.t + Math.round(3600 * (P.escale[0] + alea(Q) * (P.escale[1] - P.escale[0]))); if (c && pillable(S, c)) piraterie(S, b, c);
  }
  function piraterie(S, b, c) { // les pirates volent, sans tuer personne ; ce qui est caché reste à l'abri
    const defense = defensePirates(c), part = partPillee(b, c), garde = protege(c.niv), pris = {}; for (const r of RES) { pris[r] = Math.floor(Math.max(0, c.res[r] - garde) * part); c.res[r] -= pris[r]; b.cale[r] += pris[r]; }
    const total = RES.reduce((s, r) => s + pris[r], 0); S.pirates.calmes[c.id] = S.t + P.repos * 3600;
    if (total && ++b.raids % P.pillagesParNiveau === 0 && b.niv < P.niveauMax) { const av = troupesPirates(b.niv), ap = troupesPirates(++b.niv); for (const u in ap) b.unites[u] = (b.unites[u] || 0) + ap[u] - (av[u] || 0); }
    compter(S, c, total ? "raids" : "repousses");
    if (c.joueur) rapport(S, { genre: "pillage", bon: !total, de: b.nom, vers: c.nom, ref: b.id, butin: total ? pris : null, part, defense, equipage: equipagePirate(b), garde });
  }

  // Une flotte vise l'endroit où elle croisera le bateau ; s'il jette l'ancre avant, elle l'y trouve
  function rejoindre(S, c, ref, us) {
    const l = lieu(S, ref); if (l.recit) return { d: VOY.trajet, point: { ile: "mer", nom: l.nom, x: l.x, y: l.y } }; if (!enMer(ref)) { const d = dureeTrajet(c, l, us); return { d: Math.min(d, marcheCourte(S, c, ref)) }; } const point = p => ({ ile: "mer", nom: l.nom, x: p.x, y: p.y });
    if (ref[0] === "b" && l.enRoute) for (let d = 60, k = Math.max(60, (l.arr - S.t) / 240); S.t + d < l.arr; d += k) { const p = point(positionPirate(l, S.t + d)); if (dureeTrajet(c, p, us) <= d) return { d: Math.round(d), point: p }; }
    const p = point(ref[0] === "b" ? l.route[l.route.length - 1] : l); return { d: Math.max(dureeTrajet(c, p, us), ref[0] === "b" && l.enRoute ? l.arr - S.t : 0), point: p };
  }
  function prime(S, niv, [fixe, plus], navires) { // prisonniers et déserteurs qui rejoignent le vainqueur
    const Q = S.pirates, L = ["epeiste", "archer", "hoplite", ...(niv > 2 ? ["cavalier"] : []), ...(niv > 4 ? ["char"] : [])], u = L[Math.floor(alea(Q) * L.length)], g = { [u]: Math.max(1, Math.floor((fixe + plus * niv) / U[u].pop)) };
    if (navires) { const n = niv > 3 && alea(Q) < 0.5 ? "eperon" : "bireme"; g[n] = navires; } return g;
  }
  function assautPirates(S, m, de) {
    const x = lieu(S, m.vers), Q = S.pirates, bateau = m.vers[0] === "b"; if (x?.recit) { abordageVoyage(S, m, de, x); return; }
    if (!x) { rentrer(S, m, m.unites, null); if (de.joueur) { S.signal++; noter(S, "troupes", `${m.point.nom} a disparu avant l'arrivée de tes troupes : elles rentrent à ${de.nom}.`); } return; }
    const sortsAtt = m.sorts || [], bo = bonusCombat({ sorts: sortsAtt, objets: objetsCombat(de, "att"), fureur: m.fureur }, {}), avant = clone(x.unites), mur = bateau || x.tombe ? 0 : x.mur;
    const chance = Math.round((alea(Q) * 2 - 1) * R.chance * 100) / 100, nuit = estNuit(S.t), o = { att: { unites: m.unites, tech: de.tech, percee: m.percee, bonus: bo.att }, rempart: mur, chance, nuit, parMer: true };
    let r = combattre({ ...o, def: { unites: avant, tech: [], bonus: bo.def } });
    if (bateau && r.navale?.gagne) { r = combattre({ ...o, def: { unites: mer(avant), tech: [], bonus: bo.def } }); Object.assign(r, { gagne: true, def: {}, terrestre: null }); } // coulé : l'équipage sombre avec lui
    for (const s of sortsAtt) if (D.sorts[s].rendu) donnerFureur(S, de, D.sorts[s].rendu * (somme(m.unites, u => u.pop) - somme(r.att, u => u.pop)));
    const ames = ameStyx(S, de, m.unites, r.att); let butin = null, cap = 0, gain = null; x.unites = Object.fromEntries(Object.entries(r.def).filter(([, n]) => n > 0)); if (!bateau && !x.tombe) x.mur = r.rempart;
    if (r.gagne) {
      if (bateau) { butin = clone(x.cale); gain = prime(S, x.niv, P.prime, alea(Q) < P.primeNavire ? 1 : 0); Q.bateaux = Q.bateaux.filter(b => b !== x); Q.relance = Math.max(Q.relance, S.t + P.relance * 3600); }
      else {
        const p = emporter(x.cale, 0, somme(terre(r.att), u => u.butin)); butin = p.pris; cap = p.cap; if (!x.tombe) gain = prime(S, x.niv, P.repaires.trio[x.type].prime, P.repaires.trio[x.type].navires); x.tombe = true; x.unites = {};
        if (RES.every(k => x.cale[k] < 1)) Q.cites = Q.cites.filter(c => c !== x);
        if (!de.joueur && gain) annoncer(S, `${x.nom} : les troupes de ${de.nom} ont pris le repaire pirate.${Q.cites.includes(x) ? " Il reste du butin." : ""}`);
      }
      compter(S, de, bateau ? "pirates" : "repaires"); if (gain && !bateau) compter(S, de, "pris_" + x.type); for (const k of ["butin", "butinPirate"]) compter(S, de, k, RES.reduce((s, r) => s + butin[r], 0));
    }
    if (r.navale?.gagne && r.navale.defense > 0) compter(S, de, "navales");
    if (de.joueur) rapport(S, { genre: "combat", offensif: true, bon: r.gagne, pirate: bateau ? "bateau" : "repaire", de: de.nom, vers: x.nom, ref: m.vers, chance, nuit, sortsAtt, sortsDef: [], objetsAtt: objetsCombat(de, "att"), fureur: m.fureur, attAvant: m.unites, attApres: clone(r.att), defAvant: avant, defApres: r.def,
      aveugle: !r.gagne && !Object.values(r.att).some(n => n > 0), murAvant: mur, murApres: bateau ? 0 : r.rempart, navale: r.navale, terrestre: r.terrestre, butin, cap, gain, ames, reste: !bateau && r.gagne && Q.cites.includes(x) ? clone(x.cale) : null });
    let place = popLibre(S, de) - somme(r.att, u => u.pop); if (!de.joueur) for (const u in gain) { gain[u] = Math.max(0, Math.min(gain[u], Math.floor(place / U[u].pop))); place -= gain[u] * U[u].pop; } // un rival ne dépasse jamais sa population ; toi si
    const retour = clone(r.att); for (const u in gain) retour[u] = (retour[u] || 0) + gain[u]; rentrer(S, m, retour, butin);
  }

  // Événement : un avant-poste, un poste de garde et l'île pirate sortent de la brume, côte à côte en pleine mer
  function ouvrirRepaires(S) {
    const Q = S.pirates, G = P.repaires, base = Math.floor(S.t / 86400 / G.joursParNiveau), T3 = Object.entries(G.trio); let ou;
    for (let i = 0; i < 80; i++) { ou = pointMer(S, 1.3); const libre = T3.every(([, x]) => { const p = { x: ou.x + x.place[0], y: ou.y + x.place[1] }, q = borner(p); return p.x === q.x && p.y === q.y && auLarge(p, 1.3); }); if (libre) break; }
    Q.repaires = S.t + (G.duree + G.absence) * 3600;
    Q.cites = T3.map(([type, x]) => { const k = 1 + base * x.croissance, tresor = Math.round(x.tresor * k); return { id: "p" + ++Q.compteur, type, nom: x.nom, ile: "mer", ...borner({ x: ou.x + x.place[0], y: ou.y + x.place[1] }), niv: base + 1, unites: multiplier(x.garde, k), mur: Math.floor(x.mur * k), cale: { b: tresor, p: tresor, a: tresor }, tombe: false, fin: S.t + G.duree * 3600 }; });
    annoncer(S, `Les cités pirates sont apparues en pleine mer pour ${G.duree} heures : un avant-poste, un poste de garde et l'île pirate.`);
  }
  function appelerPirates(S, c) { // ville de test : l'événement et un raid, tout de suite
    if (!S.large) return "Les pirates attendent ton premier port"; if (merFermee(S)) return "Termine d'abord « " + VOY.nom + " »";
    if (!S.pirates.cites.length) ouvrirRepaires(S); if (!S.pirates.bateaux.length) creerBateau(S, pointMer(S)); delete S.pirates.calmes[c.id];
    if (S.pirates.bateaux.some(b => b.enRoute && b.cible === c.id)) return "Des pirates sont déjà en route vers cette ville";
    const l = position(c); appareiller(S, [...S.pirates.bateaux].sort((a, b) => pas(positionPirate(a, S.t), l) - pas(positionPirate(b, S.t), l))[0], c); return null;
  }
  const prochainPirates = S => Math.min(S.pirates.relance, S.pirates.repaires, ...S.pirates.bateaux.map(b => b.enRoute ? b.arr : b.recit ? Infinity : b.repos), ...S.pirates.cites.map(x => x.fin));
  function traiterPirates(S) {
    const Q = S.pirates;
    if (Q.cites.some(x => x.fin <= S.t)) { Q.cites = Q.cites.filter(x => x.fin > S.t); if (!Q.cites.length) annoncer(S, `Les cités pirates ont disparu dans la brume. Elles reviendront dans ${P.repaires.absence} heures.`); }
    if (Q.repaires <= S.t) ouvrirRepaires(S); Q.bateaux = Q.bateaux.filter(b => !(b.recit && b.enRoute && b.arr <= S.t)); // Skiron est rentré chez lui
    if (Q.relance <= S.t) { Q.relance = S.t + P.relance * 3600; if (Q.bateaux.length < P.bateaux) { const p = pointMer(S); if (alea(Q) < 0.5) p.x = p.x < MER.l / 2 ? 30 : MER.l - 30; else p.y = p.y < MER.h / 2 ? 30 : MER.h - 30; creerBateau(S, p); } }
    for (const b of Q.bateaux) { if (b.recit) continue; if (b.enRoute ? b.arr <= S.t : false) accoster(S, b); else if (!b.enRoute && b.repos <= S.t) { if (traque(S, b)) b.repos = S.t + 1800; else appareiller(S, b); } }
  }
  function chasserPirates(S, c) { // un rival tente sa chance quand il est sûr de gagner
    const Q = S.pirates; if (alea(Q) >= P.chasse || S.trajets.some(m => m.de === c.id && m.unites) || menace(S, c)) return;
    const essai = (L, us) => { for (const x of [...L].sort((a, b) => distance(c, a) - distance(c, b)).slice(0, 3)) { if (traque(S, x) || !combattre({ att: { unites: us, tech: c.tech }, def: { unites: x.unites }, rempart: x.mur || 0, chance: -0.1, parMer: true })[x.mur === undefined ? "navale" : "terrestre"]?.gagne) continue; if (envoyer(S, c, x.id, us) === null) return true; } return false; };
    const flotte = Object.fromEntries(Object.entries(c.unites).filter(([u, n]) => n > 0 && U[u].mer && U[u].att > 0)); if (Object.keys(flotte).length && essai(Q.bateaux.filter(b => !b.recit).map(b => bateauPirate(S, b.id)), flotte)) return;
    const us = armeeAssaut(c, true); if (popTerre(us) >= 15) essai(Q.cites, us);
  }

  // ---------- La mer s'ouvre : premier port, premier raid, marchand phénicien ----------
  // S.large : null avant le premier port du joueur, puis { t, vu : annonce lue, raid : heure du premier raid ou null, attend : « Le prix de la mer » doit encore se jouer, tout le reste patiente }.
  // S.marchand : { graine : hasard à part, cite : ville où il est à quai ou null, fin : départ, prochain : arrivée, visites, vu : salué cette fois, affaire : affaire déjà faite cette fois, offres }
  // Offre : { u, prix : argent par unité, reste } ou { veut, donne, taux, reste : ce qu'il accepte encore de « veut » }.
  const C = R.marchand, neufMarchand = graine => ({ graine: (graine ^ 0x2F6E2B) | 0, cite: null, fin: null, prochain: null, visites: 0, vu: false, affaire: false, offres: [] });
  const ports = S => S.cites.filter(c => c.joueur && c.niv.port > 0);
  function ouvrirLarge(S, nouveau = true) { // nouveau : faux pour une partie qui avait déjà un port
    const attend = nouveau && rangQuete(S, serieP) < serieP.etapes.length && !(S.avantTest && !S.aZero);
    S.large = { t: S.t, vu: attend, raid: null, attend }; S.marchand.prochain = attend ? null : S.t + (S.avantTest && !S.aZero ? 0 : C.premiere * 3600); if (nouveau && !attend) prevoirRaid(S);
  }
  function prevoirRaid(S) { S.large.raid = S.t + R.large.premierRaid * 3600; for (const c of S.cites) if (c.joueur) S.pirates.calmes[c.id] = Math.max(S.pirates.calmes[c.id] || 0, S.large.raid); }
  const merFermee = S => !S.large || !!S.large.attend || !!S.voyage; // ni raid, ni marchand ordinaire, ni quêtes du port
  const prixMarchand = u => Math.max(5, Math.round((U[u].cout.reduce((s, v) => s + v, 0) || (U[u].faveur || 0) * C.faveur) * (1 - C.remise) / 5) * 5);
  function offresMarchand(S, c) {
    const Q = S.marchand, p = c.niv.port, cap = capaciteDe(c), tirer = L => L.splice(Math.floor(alea(Q) * L.length), 1)[0], pop = C.lot[0] + C.lot[1] * p;
    const permis = o => Object.keys(o).filter(u => p >= o[u] && prixMarchand(u) <= cap), T2 = permis(C.terre), N = permis(C.mer);
    const mythes = p >= C.mythes && alea(Q) < 0.6 ? Object.keys(U).filter(u => U[u].dieu && (U[u].dieu === "tous" || U[u].dieu === c.dieu) && prixMarchand(u) <= cap) : [];
    const L = [mythes.length ? tirer(mythes) : tirer(T2), tirer(T2), tirer(N)].filter(Boolean).map(u => ({ u, prix: prixMarchand(u), reste: Math.max(1, Math.min(Math.floor(pop / U[u].pop / (U[u].dieu ? 3 : 1)), Math.floor(cap / prixMarchand(u)))) }));
    const paires = RES.flatMap(a => RES.filter(b => b !== a).map(b => [a, b])), stock = Math.max(200, Math.round(cap * C.stock / 100) * 100);
    const [v, d] = tirer(paires), autres = paires.filter(([a, b]) => a !== v && !(a === d && b === v)), [v2, d2] = tirer(autres); // deux échanges différents, jamais l'un l'inverse de l'autre
    for (const [veut, donne] of [[v, d], [v2, d2]]) L.push({ veut, donne, taux: Math.round((C.taux[0] + alea(Q) * (C.taux[1] - C.taux[0])) * 20) / 20, reste: stock });
    return L;
  }
  function accosterMarchand(S) {
    const Q = S.marchand, L = ports(S); if (!L.length) { Q.prochain = S.t + 6 * 3600; return; }
    const c = L[Q.visites % L.length]; Object.assign(Q, { cite: c.id, fin: S.t + C.visite * 3600, prochain: null, visites: Q.visites + 1, vu: false, affaire: false }); Q.offres = offresMarchand(S, c);
    noter(S, "marchand", `Le marchand phénicien est à quai à ${c.nom} pour ${C.visite} heures.`); S.signal++;
  }
  function renvoyerMarchand(S) { const Q = S.marchand; if (Q.cite === null) return "Le marchand est déjà parti"; Object.assign(Q, { cite: null, fin: null, offres: [], prochain: S.t + Math.round(3600 * (C.absence[0] + alea(Q) * (C.absence[1] - C.absence[0]))) }); return null; }
  function appelerMarchand(S) { if (!ports(S).length) return "Le marchand attend ton premier port"; if (S.large && merFermee(S)) return "Termine d'abord « " + VOY.nom + " »"; if (S.marchand.cite !== null) renvoyerMarchand(S); accosterMarchand(S); return null; } // ville de test
  function saluerMarchand(S) { const Q = S.marchand; if (Q.cite === null || Q.vu) return; Q.vu = true; compter(S, S.cites[Q.cite], "visitesM"); }
  function maxOffre(S, c, i) { // le plus qu'on puisse acheter, ou donner pour un échange
    const o = S.marchand.offres[i]; if (!o) return 0;
    return Math.max(0, Math.floor(o.u ? Math.min(o.reste, c.res.a / o.prix, popLibre(S, c) / U[o.u].pop) : Math.min(o.reste, c.res[o.veut], o.ami ? Infinity : (capaciteDe(c) - c.res[o.donne]) / o.taux)));
  }
  function refusOffre(S, c, i, n) {
    const o = S.marchand.offres[i]; if (S.marchand.cite !== c.id || !o) return "Le marchand n'est pas dans cette ville";
    if (!o.reste) return "Il n'en a plus"; if (o.u ? popLibre(S, c) < U[o.u].pop : !o.ami && c.res[o.donne] + o.taux > capaciteDe(c)) return o.u ? "Population insuffisante : agrandis la ferme" : `Ton entrepôt est plein : ${D.ressources[o.donne].toLowerCase()}`;
    if (o.u ? c.res.a < o.prix : c.res[o.veut] < 1) return `Il manque : ${D.ressources[o.u ? "a" : o.veut].toLowerCase()}`;
    return !(n > 0) ? "Choisis une quantité" : n > maxOffre(S, c, i) ? "Quantité trop grande" : null;
  }
  function conclure(S, c, i, n) { // une affaire : tout est livré sur le quai, aussitôt
    n = Math.floor(n); const r = refusOffre(S, c, i, n); if (r) return r; const Q = S.marchand, o = Q.offres[i]; o.reste -= n;
    if (o.u) { c.res.a -= n * o.prix; ajouter(c, { [o.u]: n }); compter(S, c, "unitesM", n); if (U[o.u].mer) compter(S, c, "naviresM", n); }
    else { c.res[o.veut] -= n; c.res[o.donne] += Math.floor(n * o.taux); compter(S, c, "trocsM"); compter(S, c, "volumeM", n); }
    if (o.ami && S.voyage) S.voyage.troc = true; if (!Q.affaire) { Q.affaire = true; compter(S, c, "affairesM"); } return null;
  }
  const prochainLarge = S => merFermee(S) ? Infinity : Math.min(S.large.raid ?? Infinity, S.marchand.fin ?? Infinity, S.marchand.prochain ?? Infinity);
  function traiterLarge(S) {
    if (!S.large) { if (!ports(S).length) return; ouvrirLarge(S); } if (merFermee(S)) return;
    const Q = S.marchand, hote = S.cites[Q.cite];
    if (S.large.raid !== null && S.large.raid <= S.t) { // le premier raid vise toujours la ville du port
      const c = ports(S)[0], p = c && position(c), b = c && S.pirates.bateaux.filter(x => !x.recit && !x.enRoute && !traque(S, x)).sort((x, y) => pas(positionPirate(x, S.t), p) - pas(positionPirate(y, S.t), p))[0];
      if (S.calme || !b) S.large.raid = S.t + 1800; else { S.large.raid = null; appareiller(S, b, c); }
    }
    if (hote && (Q.fin <= S.t || !hote.joueur || !hote.niv.port)) { renvoyerMarchand(S); noter(S, "marchand", `Le marchand phénicien a quitté ${hote.nom}. Il reviendra.`); }
    if (Q.cite === null && Q.prochain !== null && Q.prochain <= S.t) accosterMarchand(S);
  }

  // ---------- Villages ----------
  const bonusTribut = c => c.sorts.reduce((t, s) => { const e = D.sorts[s.id].ville?.tribut; return e ? t + Math.min(e.max, e.base + e.parSort * c.sorts.length) : t; }, 0); // Hymne à Aphrodite
  const V = D.village;
  const entre = (x, a, b) => Math.max(a, Math.min(b, x));
  // v.humeur, v.taux et v.recu valent à l'instant v.humeurT, v.tauxT et au jour v.recuJ : on les fait avancer à la lecture.
  const humeur = (S, v) => entre(v.humeur + (S.t - v.humeurT) / 3600 * V.humeurParHeure, 0, 100);
  const tauxVillage = (S, v) => Math.round(entre(v.taux + (S.t - v.tauxT) / 3600 * V.echange.parHeure, V.echange.plancher, V.echange.taux) * 100) / 100;
  const recuVillage = (S, v) => v.recuJ === jour(S.t) ? v.recu : 0; // ressources données depuis minuit
  const vexer = (S, v, n) => { v.humeur = humeur(S, v) - n; v.humeurT = S.t; };
  const loyal = c => objetsActifs(c).some(x => x.loyaute);
  function offreTribut(c, v, i, pillage = false) { // ce que rapporte une demande, de chaque ressource, le repos du village en secondes et l'humeur perdue
    if (i === COURTE) { const o = TUTO.demande; return { gain: o.gain, repos: o.sec, humeur: 0 }; }
    const o = D.tributs[i], l = sait(c, "loyaute");
    const g = Math.round(o.gain * V.parNiveau[v.niv - 1] * (1 + bonusTribut(c) + (sait(c, "diplomatie") ? E.diplomatie : 0)) * (l ? 1 + E.loyaute.gain : 1));
    return { gain: pillage ? g * V.pillage : g, repos: o.min * 60 * (l ? E.loyaute.delai : 1), humeur: pillage && !loyal(c) ? o.humeur : 0 };
  }
  const refusVillage = (S, c, v) => !v.conquis || v.ile !== c.ile ? "Village hors de portée" : assiege(S, v) ? "Le village est encerclé : envoie d'abord des soldats" : v.pret > S.t ? "Le village prépare encore la prochaine demande" : null;
  function refusTribut(S, c, v, i, pillage = false) {
    const e = etapeTuto(S, v); if (i === COURTE && e !== "demande") return "Cette demande ne sert que pendant le tutoriel"; if (e === "demande" && i !== COURTE) return "Commence par la demande de 10 secondes"; if (e === "pillage" && !pillage) return "Essaie d'abord un pillage";
    const o = i === COURTE ? TUTO.demande : D.tributs[i]; if (!o) return "Demande inconnue"; if (o.tech && !sait(c, o.tech)) return "À étudier : " + T[o.tech].nom;
    return refusVillage(S, c, v) || (recuVillage(S, v) >= V.parJour ? "Le village a tout donné pour aujourd'hui" : pillage && humeur(S, v) < o.humeur ? "Humeur trop basse : laisse le village se calmer" : null);
  }
  function tribut(S, c, v, i, pillage = false) { // demande ou pillage : les ressources arrivent tout de suite
    const r = refusTribut(S, c, v, i, pillage); if (r) return r;
    const { gain: g, repos, humeur: h } = offreTribut(c, v, i, pillage);
    deposer(c, { b: g, p: g, a: g }); v.recu = recuVillage(S, v) + 3 * g; v.recuJ = jour(S.t); if (h) vexer(S, v, h);
    v.pret = S.t + repos; compter(S, c, "tributs"); if (S.tuto?.v === v.id) { if (pillage) S.tuto.pille = true; else S.tuto.demande = true; }
    if (h) soulever(S, v); return null;
  }
  // Révolte : le risque dépend de l'humeur qui reste après l'abus. perte : ce que l'abus va coûter, pour l'annoncer avant.
  const risqueRevolte = (S, v, perte = 0) => etapeTuto(S, v) ? 0 : entre(Math.round((V.revolte.seuil - Math.floor(humeur(S, v) - perte)) * V.revolte.risque * 100) / 100, 0, 1);
  function soulever(S, v) {
    const p = risqueRevolte(S, v); if (!p || alea(S) >= p) return false;
    Object.assign(v, neufVillage(S.t), { conquis: false, garde: Object.fromEntries(Object.entries(V.revolte.garde).map(([u, [a, b]]) => [u, a * v.niv + b * (v.niv - 1)]).filter(([, n]) => n > 0)) });
    noter(S, "revolte", `${v.nom} se révolte ! Le village ne t'obéit plus : il faut le reconquérir.`); S.signal++; return true;
  }
  const offreUnites = (v, k, c = null) => { const o = V.unites[k]; return { u: o.u, n: o.nombre[v.niv - 1], repos: o.min * 60, humeur: c && loyal(c) ? 0 : o.humeur }; };
  function refusUnites(S, c, v, k) {
    if (!V.unites[k]) return "Demande inconnue"; if (["demande", "pillage"].includes(etapeTuto(S, v))) return "Suis d'abord le tutoriel"; const o = offreUnites(v, k, c);
    return refusVillage(S, c, v) || (humeur(S, v) < o.humeur ? "Humeur trop basse : laisse le village se calmer" : popLibre(S, c) < o.n * U[o.u].pop ? "Pas assez de population : agrandis la ferme" : null);
  }
  function demanderUnites(S, c, v, k) { // des villageois rejoignent la cité, sans rien coûter que de l'humeur
    const r = refusUnites(S, c, v, k); if (r) return r;
    const o = offreUnites(v, k, c); ajouter(c, { [o.u]: o.n }); v.pret = S.t + o.repos; if (o.humeur) { vexer(S, v, o.humeur); soulever(S, v); } return null;
  }
  const resteVillage = v => v.niv >= V.max ? 0 : V.niveaux[v.niv] - v.dev; // ressources qui manquent pour le niveau suivant
  function developper(S, c, v, res) {
    if (!v.conquis || v.ile !== c.ile) return "Village hors de portée"; if (v.niv >= V.max) return "Niveau maximal atteint";
    const L = RES.map(r => Math.floor(res[r] || 0)), tot = L.reduce((a, b) => a + b, 0);
    if (L.some(n => n < 0) || !(tot > 0)) return "Choisis une quantité"; if (RES.some((r, i) => L[i] > c.res[r])) return "Ressources insuffisantes";
    if (tot > resteVillage(v)) return `Il ne manque que ${resteVillage(v)} ressources pour ce niveau`;
    RES.forEach((r, i) => { c.res[r] -= L[i]; }); v.dev += tot;
    if (v.dev >= V.niveaux[v.niv]) { v.dev = 0; v.niv++; compter(S, c, "ameliorations"); } return null;
  }
  const paireVillage = v => { const n = +v.id.slice(1); return { veut: RES[n % 3], donne: RES[(n + 1 + Math.floor(n / 3) % 2) % 3] }; }; // chaque village veut une ressource et en donne une autre
  function refusTroc(S, c, v, n) {
    if (!v.conquis || v.ile !== c.ile) return "Village hors de portée"; if (!c.niv.marche) return "Il faut un marché";
    if (!(n >= V.echange.min)) return `Échange au moins ${V.echange.min} ressources`; if (n > c.res[paireVillage(v).veut]) return "Ressources insuffisantes";
    return n + marcheOccupe(S, c) > capaciteMarche(c) ? "Capacité du marché dépassée" : null;
  }
  function troquer(S, c, v, n) { // le paiement part tout de suite, les ressources du village arrivent avec les marchands
    n = Math.floor(n); const r = refusTroc(S, c, v, n); if (r) return r;
    const { veut, donne } = paireVillage(v), t = tauxVillage(S, v); c.res[veut] -= n;
    S.trajets.push({ id: ++S.compteur, genre: "troc", de: c.id, vers: v.id, res: { [veut]: n }, recu: { [donne]: Math.floor(n * t) }, dep: S.t, arr: S.t + dureeConvoi(c, v) });
    v.taux = Math.max(V.echange.plancher, t - n / 100 * V.echange.baisse); v.tauxT = S.t; return null;
  }

  // ---------- Tutoriel ----------
  // S.tuto : { etape : numéro à partir de 1 ; v : premier village ; passe : mis de côté ; senat, demande, pille : ce qui est accompli ; revers : attaques perdues }, ou null quand il n'y en a pas (terminé, partie avancée, ville de test).
  const TUTO = D.tutoriel, COURTE = "t", tutoActif = S => !!S.tuto && !S.tuto.passe;
  const cleTuto = S => tutoActif(S) ? TUTO.etapes[S.tuto.etape - 1].cle : null;
  const etapeTuto = (S, v) => S.tuto?.v === v.id ? cleTuto(S) : null; // étape en cours, si elle concerne ce village
  const marcheTuto = (S, c, ref) => tutoActif(S) && c.joueur && ref === S.tuto.v; // le premier village est tout près
  const marcheCourte = (S, c, ref) => c.joueur && cleRecit(S) === "soutien" && ref === String(S.recit.cite) ? RECIT.soutien : marcheTuto(S, c, ref) ? TUTO.trajet : c.joueur && ref === "k" ? ESP.trajet : sceneVise(S, ref) ? SCENE.trajet : S.voyage && c.id === S.voyage.c && ref === S.voyage.b ? VOY.trajet : Infinity; // durée maximale d'une marche guidée
  const numeroTuto = cle => 1 + TUTO.etapes.findIndex(e => e.cle === cle);
  function commencerTuto(S, c = chezMoi(S)) { // le premier village de l'île redevient libre, presque sans défense
    const v = S.villages.find(v => v.ile === c.ile); Object.assign(v, neufVillage(S.t), { conquis: false, garde: clone(TUTO.garde), niv: D.villages[+v.id.slice(1)].niv });
    S.trajets = S.trajets.filter(m => m.vers !== v.id || !S.cites[m.de].joueur); S.tuto = { etape: 1, v: v.id }; S.elanFin = 0;
  }
  const soldatsTuto = (c, tous) => (c.unites.epeiste || 0) + (tous ? c.forme.reduce((n, f) => n + (f.u === "epeiste" ? f.reste : 0), 0) : 0);
  function etatTuto(S) { // où en est l'étape en cours, ou null ; « Le prix de la mer » et les rites du temple suivent la même forme
    if (S.voyage) return etatVoyage(S);
    if (ritesActifs(S)) return etatRites(S); if (banditsActifs(S)) return etatBandits(S);
    if (!tutoActif(S)) return null; const Q = S.tuto, etape = TUTO.etapes[Q.etape - 1], c = chezMoi(S), v = lieu(S, Q.v), k = etape.cle, enRoute = S.trajets.find(m => m.vers === Q.v && m.genre === "attaque" && S.cites[m.de].joueur); if (!c) return null;
    const suite = k !== "attaque" && v.conquis; // le joueur est allé plus vite que le guide
    const fait = etape.bouton ? false : etape.bat ? (etape.lancer ? prochainNiveau(c, etape.bat) - 1 : c.niv[etape.bat]) >= etape.niv
      : { senat: !!Q.senat, troupe: suite || soldatsTuto(c, true) >= TUTO.troupe, accelerer: suite || !c.forme.some(f => f.u === "epeiste"), attaque: v.conquis, demande: !!Q.demande, pillage: !!Q.pille, ameliorer: v.dev > 0 || v.niv > D.villages[+v.id.slice(1)].niv }[k];
    return { qui: TUTO.qui, etape, i: Q.etape, n: TUTO.etapes.length, c, v, fait, enRoute, revers: !!Q.revers };
  }
  function suivreTuto(S) { // passe à l'étape suivante ; la dernière donne le bonus
    if (S.voyage) return suivreVoyage(S); if (ritesActifs(S)) return suivreRites(S); if (banditsActifs(S)) return suivreBandits(S);
    const e = etatTuto(S); if (!e) return "Le tutoriel est terminé"; if (!e.fait && !e.etape.bouton) return "Étape pas encore accomplie";
    if (e.etape.gain) offrir(e.c, e.etape.gain); if (e.i < e.n) { S.tuto.etape++; return null; }
    S.tuto = null; S.elanFin = S.t + TUTO.bonus.heures * 3600; noter(S, "tuto", `Tutoriel terminé : production et formation à +50 % pendant ${TUTO.bonus.heures} heures.`); return null;
  }
  function accelererTuto(S) { // gratuit : les épéistes en formation arrivent aussitôt
    if (cleTuto(S) !== "accelerer") return "L'accélération gratuite ne sert que pendant le tutoriel"; const c = chezMoi(S);
    for (const f of c.forme.filter(f => f.u === "epeiste")) { ajouter(c, { epeiste: f.reste }); c.forme.splice(c.forme.indexOf(f), 1); }
    const s = c.forme.find(f => U[f.u].lieu === "caserne"); if (s && s.proch === null) s.proch = S.t + s.chaque; return null;
  }
  function reversTuto(S, c, m, reste) { // attaque perdue : les pertes sont rendues en ressources, et la troupe se reforme
    if (cleTuto(S) !== "attaque" || m.vers !== S.tuto.v) return;
    const g = [0, 0, 0]; for (const u in m.unites) coutUnite(S, c, u).forEach((k, i) => { g[i] += k * (m.unites[u] - (reste[u] || 0)); });
    offrir(c, g); S.tuto.revers = true; S.tuto.etape = numeroTuto("troupe");
  }
  function aiderTuto(S) { // le tutoriel est obligatoire : aucune étape ne doit rester sans issue. Vrai si des ressources ont été apportées.
    if (S.voyage) { aiderVoyage(S); return false; } if (ritesActifs(S)) { aiderRites(S); return false; } if (banditsActifs(S)) { aiderBandits(S); return false; }
    const e = etatTuto(S); if (!e || e.fait) return false; const { c, v, etape } = e, k = etape.cle, retour = cle => { S.tuto.etape = numeroTuto(cle); return aiderTuto(S); };
    const completer = L => { const g = L.map((n, i) => Math.max(0, Math.ceil(n - c.res[RES[i]]))); if (!g.some(n => n)) return false; offrir(c, g); return true; };
    if (["demande", "pillage", "ameliorer"].includes(k) && !v.conquis) return retour("attaque");
    if (k === "attaque" && !e.enRoute && !c.unites.epeiste) return retour("troupe");
    if (etape.bat) { if (c.file.some(f => f.b === etape.bat)) return false; const m = manque(c, B[etape.bat].requis).map(([b]) => b), b = m.find(b => !c.file.some(f => f.b === b)) || (m.length ? null : etape.bat); return !!b && refusBatiment(S, c, b) === "Ressources insuffisantes" && completer(coutChantier(b, prochainNiveau(c, b), false, c)); }
    if (k === "troupe") { const n = TUTO.troupe - soldatsTuto(c, true); if (popLibre(S, c) < n * U.epeiste.pop) { ajouter(c, { epeiste: n }); return false; } return completer(coutUnite(S, c, "epeiste").map(x => x * n)); }
    return k === "ameliorer" && RES.reduce((n, r) => n + c.res[r], 0) < 100 && completer([100, 100, 100]);
  }
  // ---------- Rites du temple ----------
  // S.rites : { etape : numéro à partir de 1 ; c : cité du temple ; v : cité rivale visée ; vu, ville, rival : ce qui est accompli }, ou null. Suite guidée de « Le regard des dieux ».
  const RITES = D.rites, serieT = D.series.find(w => w.bat === "temple"), ritesActifs = S => !!S.rites, guideActif = S => tutoActif(S) || ritesActifs(S) || !!S.voyage || banditsActifs(S);
  const cleRites = S => S.rites ? RITES.etapes[S.rites.etape - 1].cle : null;
  const sortsVers = (c, genre) => Object.keys(D.sorts).filter(s => D.sorts[s].dieu === c.dieu && D.sorts[s].cible.includes(genre) && !D.sorts[s].purge && !D.sorts[s].marche && !D.sorts[s].attente);
  const manqueSeul = r => r === null || r === "Faveur insuffisante"; // rien d'autre ne s'y oppose
  // Sort montré au joueur pour une étape. Sur le rival : un sort de sa divinité s'il est possible dès maintenant, sinon le sort prêté.
  const propreRival = (S, c, v) => sortsVers(c, "rival").sort((a, b) => D.sorts[a].faveur - D.sorts[b].faveur).find(s => !D.sorts[s].temples && manqueSeul(refusSort(S, c, s, "rival", v))) || null;
  const sortPrete = (S, c, v) => cleRites(S) === "rival" && c.id === S.rites.c && +v === S.rites.v && !propreRival(S, c, v) ? RITES.pret : null;
  const sortRite = S => { const c = S.cites[S.rites.c]; return cleRites(S) === "ville" ? sortsVers(c, "ville").sort((a, b) => D.sorts[a].faveur - D.sorts[b].faveur).find(s => manqueSeul(refusSort(S, c, s, "ville"))) || null : propreRival(S, c, S.rites.v) || RITES.pret; };
  function noterRite(S, c, genre, ref) { const Q = S.rites; if (!Q || c.id !== Q.c) return; if (genre === "ville" && cleRites(S) === "ville") Q.ville = true; if (genre === "rival" && cleRites(S) === "rival") Q.rival = true; }
  const rivalRite = (S, c) => S.cites.filter(v => !v.joueur && !v.pnj && !bouclier(v)).sort((a, b) => (abattable(b) - abattable(a)) || distance(c, a) - distance(c, b))[0] || S.cites.find(v => !v.joueur && !v.pnj); // la plus proche où le sort prêté a un effet
  const abattable = v => +Object.keys(B).some(b => !["ferme", "entrepot"].includes(b) && v.niv[b] > 1 && !v.file.some(q => q.b === b));
  function commencerRites(S) {
    const c = S.cites.find(c => c.joueur && c.niv.temple), v = c && rivalRite(S, c); if (!v) return; // plus aucun rival : la quête s'arrête au temple
    S.rites = { etape: 1, c: c.id, v: v.id };
  }
  function etatRites(S) {
    const Q = S.rites, c = S.cites[Q.c], etape = RITES.etapes[Q.etape - 1];
    return { rites: true, qui: RITES.qui, etape, i: Q.etape, n: RITES.etapes.length, c, v: S.cites[Q.v], fait: etape.bouton ? false : { seuil: !!Q.vu, choix: !!c.dieu, ville: !!Q.ville, rival: !!Q.rival }[etape.cle] };
  }
  function suivreRites(S) {
    const e = etatRites(S); if (!e.fait && !e.etape.bouton) return "Étape pas encore accomplie";
    if (e.i < e.n) { S.rites.etape++; aiderRites(S); return null; }
    offrir(e.c, RITES.gain); donnerFaveur(S, e.c, RITES.faveur); S.rites = null; return null;
  }
  function aiderRites(S) { // aucune étape sans issue : temple, divinité, faveur et rival sont toujours là
    const Q = S.rites, c = S.cites[Q.c], k = cleRites(S); if (!c?.joueur || !c.niv.temple) { S.rites = null; return; }
    if (["seuil", "dieux", "choix"].includes(k)) return; const v = S.cites[Q.v];
    if (k === "ville" && !Q.ville && !sortRite(S)) Q.ville = true; // tous ses sorts agissent déjà sur la ville
    if (k !== "fin" && !Q.rival && (!v || v.joueur || bouclier(v))) { const w = rivalRite(S, c); if (!w || bouclier(w)) Q.rival = true; else Q.v = w.id; }
    const prix = genre => { if (genre === "ville") { const L = sortsVers(c, "ville").map(s => D.sorts[s].faveur); return L.length ? Math.min(...L) : 0; } const s = propreRival(S, c, Q.v); return s ? D.sorts[s].faveur : 0; };
    const but = k === "faveur" || k === "ville" && !Q.ville ? prix("ville") + prix("rival") : k === "rival" && !Q.rival ? prix("rival") : 0, n = but - faveur(S, c); if (n > 0) donnerFaveur(S, c, n);
  }
  // ---------- Le prix de la mer ----------
  // S.voyage : { etape : numéro à partir de 1 ; c : cité du port ; b : bateau de Skiron ; touche : dernier lieu ouvert comme demandé ; troc, gagne : ce qui est accompli ; revers : bataille perdue ; vol : ressources volées }, ou null.
  const VOY = D.voyage, serieP = D.series.find(w => w.bat === "port"), cleVoyage = S => S.voyage ? VOY.etapes[S.voyage.etape - 1].cle : null;
  const flotteVoyage = () => ({ ...VOY.navires, ...VOY.pret }), rangVoyage = cle => 1 + VOY.etapes.findIndex(e => e.cle === cle);
  function commencerVoyage(S) {
    if (!S.large?.attend) return; const c = ports(S)[0]; S.large.attend = false; if (!c) { S.marchand.prochain = S.t; prevoirRaid(S); return; }
    S.voyage = { etape: 1, c: c.id, b: null, touche: null, troc: false, gagne: false, revers: false, vol: null }; Object.assign(S.marchand, { cite: null, vu: false, affaire: false, visites: S.marchand.visites + 1 }); aiderVoyage(S);
  }
  function etatVoyage(S) {
    const Q = S.voyage, c = S.cites[Q.c], etape = VOY.etapes[Q.etape - 1], k = etape.cle, b = Q.b && lieu(S, Q.b), enRoute = Q.b ? S.trajets.find(m => m.vers === Q.b && S.cites[m.de].joueur) : null;
    const v = etape.repaire ? S.pirates.cites.find(x => x.type === etape.repaire) : ["poursuite", "fuite"].includes(k) && b; // lieu montré
    return { voyage: true, qui: etape.qui, etape, i: Q.etape, n: VOY.etapes.length, c, v: v || c, enRoute, revers: Q.revers, vol: Q.vol, offre: S.marchand.offres.findIndex(o => o.ami), flotte: flotteVoyage(),
      attend: k === "retour" && !!enRoute, fait: etape.bouton ? false : k === "echange" ? Q.troc : k === "poursuite" ? Q.gagne : Q.touche === k };
  }
  const toucherVoyage = (S, cle) => { if (cleVoyage(S) === cle) S.voyage.touche = cle; }; // le joueur a ouvert ce qu'on lui montrait
  function suivreVoyage(S) {
    const e = etatVoyage(S), Q = S.voyage, k = e.etape.cle, c = e.c; if (!e.fait && !e.etape.bouton) return "Étape pas encore accomplie"; if (e.attend) return "Tes navires ne sont pas encore rentrés";
    if (k === "cadeau") ajouter(c, VOY.navires); // offerts, comme le prêt, même si la population est dépassée
    if (k === "depart") volerTout(S, c); if (k === "pret") ajouter(c, VOY.pret);
    if (k === "retour") for (const u in VOY.pret) c.unites[u] = Math.max(0, (c.unites[u] || 0) - VOY.pret[u]);
    if (e.i < e.n) { Q.etape++; aiderVoyage(S); return null; }
    offrir(c, VOY.gain); S.or = (S.or || 0) + VOY.or; finirVoyage(S); return null;
  }
  function finirVoyage(S) { // la mer reprend son cours : le marchand s'absente, les raids ordinaires commencent
    S.voyage = null; S.pirates.bateaux = S.pirates.bateaux.filter(b => !b.recit); S.marchand.cite ??= -1; renvoyerMarchand(S); prevoirRaid(S);
  }
  function volerTout(S, c) { // Skiron vide l'entrepôt, réserve cachée comprise ; tout est dans sa cale, rien ne se perd
    const vol = {}, Q = S.pirates; for (const r of RES) { vol[r] = Math.max(0, Math.floor(c.res[r])); c.res[r] -= vol[r]; } S.voyage.vol = vol; const p = ancrage(c), id = "b" + ++Q.compteur;
    Q.bateaux.push({ id, recit: true, nom: VOY.bateau, ile: "mer", ...p, niv: 1, unites: clone(VOY.equipage), cale: clone(vol), raids: 0, route: [p], dep: S.t, arr: S.t, cible: null, enRoute: false, repos: S.t }); S.voyage.b = id;
    noter(S, "pirates", `Skiron a vidé les entrepôts de ${c.nom}.`); S.signal++;
  }
  function ancrage(c) { // en pleine mer, tout près de l'île, du côté de la cité si la place est libre
    const o = COTES[c.ile], a0 = Math.atan2(c.dy / o.ry, c.dx / o.rx);
    for (const k of [1.5, 1.35, 1.8]) for (let i = 0; i < 12; i++) { const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 6, p = { x: o.x + Math.cos(a) * o.rx * k, y: o.y + Math.sin(a) * o.ry * k }, q = borner(p); if (p.x === q.x && p.y === q.y && auLarge(p, 1.15)) return p; }
    return rivage(c);
  }
  function abordageVoyage(S, m, de, x) { // bataille navale puis abordage, avec les vraies règles. Vainqueur ou vaincu, le joueur ne perd personne : Velerios répare et remplace.
    const sortsAtt = m.sorts || [], bo = bonusCombat({ sorts: sortsAtt, objets: objetsCombat(de, "att"), fureur: m.fureur }, {}), avant = clone(x.unites), chance = Math.round((alea(S.pirates) * 2 - 1) * R.chance * 100) / 100, nuit = estNuit(S.t);
    const r = combattre({ att: { unites: m.unites, tech: de.tech, bonus: bo.att }, def: { unites: avant, tech: [], bonus: bo.def }, rempart: 0, chance, nuit, parMer: true }), Q = S.voyage, butin = r.gagne ? clone(Q.vol) : null;
    if (r.gagne) { Q.gagne = true; x.cale = { b: 0, p: 0, a: 0 }; montrerRepaires(S); const ile = S.pirates.cites.find(c => c.type === "ile"); Object.assign(x, { route: contourner({ x: x.x, y: x.y }, { x: ile.x, y: ile.y }), dep: S.t, arr: S.t + VOY.fuite, enRoute: true }); } else Q.revers = true;
    rapport(S, { genre: "combat", offensif: true, bon: r.gagne, pirate: "bateau", de: de.nom, vers: x.nom, ref: m.vers, chance, nuit, sortsAtt, sortsDef: [], objetsAtt: objetsCombat(de, "att"), fureur: m.fureur, attAvant: m.unites, attApres: clone(r.att), defAvant: avant, defApres: r.def,
      aveugle: false, murAvant: 0, murApres: 0, navale: r.navale, terrestre: r.terrestre, butin, cap: 0, gain: null, reste: null }); S.rapports[0].lu = true; // l'histoire le raconte : pas d'alerte
    rentrer(S, m, m.unites, butin); if (butin) S.trajets[S.trajets.length - 1].entier = true;
  }
  function montrerRepaires(S) { // les trois repaires sont là, debout, et pour assez longtemps
    const Q = S.pirates, fin = S.t + VOY.visibles * 3600; if (Q.cites.length < 3 || Q.cites.some(x => x.tombe)) return ouvrirRepaires(S);
    if (Q.cites.some(x => x.fin < fin)) { for (const x of Q.cites) x.fin = fin; Q.repaires = Math.max(Q.repaires, fin + P.repaires.absence * 3600); }
  }
  function aiderVoyage(S) { // aucune étape sans issue : port, marchand, offre, bateau, flotte et repaires sont toujours là
    const Q = S.voyage, c = S.cites[Q.c], M = S.marchand, k = cleVoyage(S), etape = VOY.etapes[Q.etape - 1]; if (!c?.joueur || !c.niv.port) { finirVoyage(S); return; }
    if (etape.quai) Object.assign(M, { cite: c.id, fin: S.t + C.visite * 3600, prochain: null }); else Object.assign(M, { cite: null, fin: null, prochain: null, offres: [] });
    if (["quai", "etal", "echange"].includes(k) && !Q.troc) {
      if (!M.offres.some(o => o.ami)) { const L = [...RES].sort((a, b) => c.res[b] - c.res[a]); M.offres = offresMarchand(S, c); M.offres[M.offres.findIndex(o => !o.u)] = { veut: L[0], donne: L[2], taux: VOY.echange.taux, reste: VOY.echange.stock, ami: true }; }
      const o = M.offres.find(o => o.ami); if (k === "echange") c.res[o.veut] = Math.max(c.res[o.veut], o.reste);
    }
    if (k === "poursuite" && !Q.gagne && !S.trajets.some(m => m.de === c.id && m.vers === Q.b)) { const f = flotteVoyage(); for (const u in f) c.unites[u] = Math.max(c.unites[u] || 0, f[u]); }
    if (Q.etape >= rangVoyage("brume") && k !== "fin") montrerRepaires(S);
  }
  const passerTuto = (S, oui) => { if (S.tuto) S.tuto.passe = oui; };

  // ---------- Quêtes ----------
  // S.quetes : numéro de la quête en cours, par voie. S.stats : compteurs cumulés depuis le début de la partie.
  const MESURES = {
    bat: (S, mes, b) => Math.max(...mes.map(c => c.niv[b])),
    trio: (S, mes) => Math.max(...mes.map(c => Math.min(...RES.map(r => c.niv[SOURCES[r]])))),
    unite: (S, mes, u) => mes.reduce((t, c) => t + effectif(S, c, x => x === u, () => 1), 0),
    sortes: (S, mes) => new Set(mes.flatMap(c => Object.entries(armee(S, c)).filter(([u, a]) => u !== "milice" && !U[u].mer && a.ville + a.dehors > 0).map(([u]) => u))).size,
    armee: (S, mes) => mes.reduce((t, c) => t + effectif(S, c, () => true, u => U[u].pop), 0),
    mythes: (S, mes) => mes.reduce((t, c) => t + effectif(S, c, u => U[u].dieu, () => 1), 0),
    points: (S, mes) => mes.reduce((t, c) => t + pointsCite(S, c), 0),
    production: (S, mes) => Math.floor(mes.reduce((t, c) => t + RES.reduce((s, r) => s + production(S, c, r), 0), 0)),
    villages: S => S.villages.filter(v => v.conquis).length,
    village: S => Math.max(0, ...S.villages.filter(v => v.conquis).map(v => v.niv)),
    cites: (S, mes) => mes.length,
    dieu: (S, mes) => mes.filter(c => c.dieu).length,
    tech: (S, mes, t) => mes.some(c => sait(c, t)) ? 1 : 0,
    victoire: S => S.concours.victoire.moi || 0,
    defense: (S, mes) => Math.max(0, ...mes.map(defensePirates)),
    stat: (S, mes, k) => S.stats[k] || 0,
  };
  const effectif = (S, c, garde, poids) => Object.entries(armee(S, c)).reduce((t, [u, a]) => t + (garde(u) ? (a.ville + a.dehors) * poids(u) : 0), 0); // troupes formées, où qu'elles soient
  function mesurer(S, q) { // où en est une quête : { v, but }
    const [k, x, n] = q.but.length > 2 ? q.but : [q.but[0], null, q.but[1]];
    return { v: MESURES[k](S, S.cites.filter(c => c.joueur), x), but: n };
  }
  const rangQuete = (S, w) => S.quetes[w.id] || 0;
  const fermee = (S, w) => !!w.port && merFermee(S); // voie qui attend le premier port, puis la fin de « Le prix de la mer »
  const quetesEnCours = S => D.voies.map(w => { if (fermee(S, w)) return { voie: w, i: 0, q: null, fait: false, verrou: true }; const i = rangQuete(S, w), q = w.quetes[i] || null, m = q && mesurer(S, q); return { voie: w, i, q, ...(m || {}), fait: !!q && m.v >= m.but }; });
  function queteFaite(S, id) { const w = D.voies.find(x => x.id === id), q = w?.quetes[rangQuete(S, w)]; if (!q || fermee(S, w)) return false; const m = mesurer(S, q); return m.v >= m.but; }
  function encaisserQuete(S, c, id) {
    if (!queteFaite(S, id)) return "Quête pas encore accomplie";
    const w = D.voies.find(x => x.id === id), g = w.quetes[rangQuete(S, w)].gain; offrir(c, [g, g, g]);
    S.or = (S.or || 0) + R.orParQuete; S.savoir += R.savoirParQuete; S.quetes[id] = rangQuete(S, w) + 1; return null;
  }
  const bilanQuetes = (S, garde = () => true) => { const V = D.voies.filter(garde); return { faites: V.reduce((t, w) => t + rangQuete(S, w), 0), total: V.reduce((t, w) => t + w.quetes.length, 0), pretes: V.filter(w => queteFaite(S, w.id)).length }; };
  const offrir = (c, g) => RES.forEach((r, i) => c.res[r] += g[i]); // récompense de quête : tout est reçu, même au-delà de l'entrepôt

  // Quêtes de construction : une série par bâtiment à débloquer (D.series), sans point de savoir
  const attendSerie = (S, w) => { const p = w.apres && D.series.find(x => x.id === w.apres); return !!p && !S.quetes[w.id] && rangQuete(S, p) < p.etapes.length; }; // déjà commencée, une série reste ouverte
  function serieEnCours(S, w) {
    if (attendSerie(S, w)) return { serie: w, i: 0, q: null, fait: false, verrou: true };
    const i = rangQuete(S, w), e = w.etapes[i]; if (!e) return { serie: w, i, q: null, fait: false };
    if (e.cle) { const x = w === serieE ? etatEspion(S) : etatDiscipline(S); return { serie: w, i, q: { or: 0, ...e, bats: [], niveaux: [] }, v: x.n ?? +x.fait, but: x.but || 1, fait: x.fait }; } // scène jouée sur la carte
    const [nom, b, niv, gain, or = 0] = e, bats = [].concat(b), mes = S.cites.filter(c => c.joueur), n = x => MESURES.bat(S, mes, x), faits = bats.filter(x => n(x) >= niv).length;
    const [v, but] = bats.length > 1 ? [faits, bats.length] : [n(b), niv]; return { serie: w, i, q: { nom, bats, bat: bats.find(x => n(x) < niv) || bats[0], niv, gain, or, niveaux: bats.map(n) }, v, but, fait: v >= but }; // bat : le prochain à agrandir
  }
  const seriesEnCours = S => D.series.map(w => serieEnCours(S, w));
  const bilanSeries = S => { const L = seriesEnCours(S); return { faites: L.reduce((t, e) => t + e.i, 0), total: D.series.reduce((t, w) => t + w.etapes.length, 0), pretes: L.filter(e => e.fait).length }; };
  function encaisserSerie(S, c, id) {
    const w = D.series.find(x => x.id === id), e = w && serieEnCours(S, w); if (!e?.fait) return "Quête pas encore accomplie";
    offrir(c, e.q.gain); S.or = (S.or || 0) + e.q.or; if (w === serieP && !S.large) traiterLarge(S); if (e.q.cle === "siege") ajouter(chezMoi(S) || c, { frondeur: SCENE.frondeurs }); // offerts même si la population est dépassée
    S.quetes[id] = e.i + 1; if (w === serieT && S.quetes[id] === w.etapes.length) commencerRites(S); if (w === serieP && S.quetes[id] === w.etapes.length) commencerVoyage(S); suivreDiscipline(S); return null;
  }
  // Discipline : les deux scènes qui ouvrent la série du capitaine.
  // S.discipline : { v1 : village encerclé ; sauve : les assaillants se sont rendus ; v2 : village aux frondeurs ; pris : il est tombé ; sans : plus aucun village libre sur l'île ; montre : dernière page ouverte d'elle-même }, ou null avant.
  const SCENE = D.discipline, serieD = D.series.find(w => w.id === SCENE.serie);
  const cleScene = S => attendSerie(S, serieD) ? null : serieD.etapes[rangQuete(S, serieD)]?.cle || null;
  const assiege = (S, v) => !!S.discipline && S.discipline.v1 === v.id && !S.discipline.sauve && cleScene(S) === "siege";
  const sceneVise = (S, ref) => { const k = S.discipline && cleScene(S); return k === "siege" ? ref === S.discipline.v1 : k === "assaut" && ref === S.discipline.v2; };
  const enMarche = (S, ref) => S.trajets.find(m => m.vers === ref && S.cites[m.de].joueur && m.unites);
  function etatDiscipline(S) { // scène en cours : { cle, c : ville de départ, v : village visé ou null, enRoute, fait }, ou null
    const cle = cleScene(S), Q = S.discipline || {}, ref = { siege: Q.v1, assaut: Q.v2 }[cle]; if (!cle) return null;
    const v = ref ? lieu(S, ref) : null, enRoute = ref ? enMarche(S, ref) : null; return { cle, c: chezMoi(S), v, enRoute, fait: cle === "siege" ? !!Q.sauve : !!Q.sans || (!!Q.pris && !enRoute) }; // le capitaine attend le retour des troupes
  }
  // Espionnage : la série de l'éclaireur. S.cachette : { ile, dx, dy, nom ; vu : l'espion est revenu ; pris : elle est pillée ; montre : dernière page ouverte d'elle-même }, ou null hors de la série.
  const serieE = D.series.find(w => w.id === ESP.serie), cleEspion = S => attendSerie(S, serieE) ? null : serieE.etapes[rangQuete(S, serieE)]?.cle || null, lieuCache = ({ ile, dx, dy, nom }) => ({ ile, dx, dy, nom });
  function etatEspion(S) { // étape en cours : { cle, c : ville de départ, v : la cachette, enRoute, n et but : avancée, fait }, ou null
    const cle = cleEspion(S), Q = S.cachette; if (!cle) return null;
    const c = chezMoi(S), enRoute = S.trajets.find(m => m.vers === "k"), n = cle === "magot" ? Math.min(ESP.argent, Math.floor(c?.coffre || 0)) : +(cle === "espion" ? !!Q?.vu : !!Q?.pris && !enRoute), but = cle === "magot" ? ESP.argent : 1; return { cle, c, v: Q, enRoute, n, but, fait: n >= but };
  }
  function suivreEspion(S) { // la cachette est là tant que dure la série
    if (!cleEspion(S)) { S.cachette = null; return; } const c = chezMoi(S), p = c && !S.cachette && ESP.places[c.ile]; if (!p) return;
    S.cachette = { ile: c.ile, dx: p[0], dy: p[1], nom: ESP.nom, vu: false, pris: false }; S.signal++; noter(S, "pirates", "Ton éclaireur a repéré une cachette pirate sur ton île.");
  }
  function pillerCachette(S, m, de, x) { // aucune défense : tout le trésor revient, quel que soit le nombre de soldats, même au-delà de l'entrepôt
    const butin = S.cachette && !S.cachette.pris ? { b: 0, p: 0, a: ESP.argent } : null; rentrer(S, m, m.unites, butin); if (!butin) return; S.cachette.pris = true; S.trajets[S.trajets.length - 1].entier = true;
    rapport(S, { genre: "combat", offensif: true, bon: true, cachette: true, de: de.nom, vers: x.nom, ref: "k", chance: 0, nuit: false, attAvant: m.unites, attApres: clone(m.unites), defAvant: {}, defApres: {}, butin: clone(butin) });
  }
  function suivreDiscipline(S) { suivreEspion(S); // prépare la scène, et veille à ce qu'elle ait toujours une issue
    const k = cleScene(S), c = k && chezMoi(S); if (!c) return; const Q = S.discipline ||= { v1: null, v2: null, sauve: false, pris: false, sans: false }, L = S.villages.filter(v => v.ile === c.ile);
    if (k === "siege") { const v = !Q.v1 && L.find(v => v.conquis); if (v) { Q.v1 = v.id; S.signal++; noter(S, "siege", `Une bande armée encercle ${v.nom} !`); } return; }
    if (!Q.v2 && !Q.sans) { const v = L.find(v => !v.conquis && !enMarche(S, v.id)); if (v) { Q.v2 = v.id; v.garde = clone(SCENE.garde); } else if (L.every(v => v.conquis)) Q.sans = true; }
    if (!Q.v2 || Q.pris) return; if (lieu(S, Q.v2).conquis) { Q.pris = true; return; }
    const n = SCENE.frondeurs - (c.unites.frondeur || 0); if (n > 0 && !S.trajets.some(m => m.unites?.frondeur > 0 && S.cites[m.de].joueur)) { ajouter(c, { frondeur: n }); S.signal++; noter(S, "troupes", `${n > 1 ? `${n} autres déserteurs rejoignent` : "Un autre déserteur rejoint"} ${c.nom} : tu as de nouveau ${SCENE.frondeurs} frondeurs.`); } // perdus ailleurs, ils seraient introuvables avant l'académie
  }
  function relancerDiscipline(S) { // ville de test : rejoue la série depuis le village encerclé
    const c = chezMoi(S); if (!c) return "Il faut une cité sur ton île de départ"; const [a, b] = S.villages.filter(v => v.ile === c.ile);
    for (const m of S.trajets.filter(m => [a.id, b.id].includes(m.vers) && m.unites && S.cites[m.de].joueur)) { S.trajets.splice(S.trajets.indexOf(m), 1); ajouter(S.cites[m.de], m.unites); }
    if (!a.conquis) Object.assign(a, neufVillage(S.t), { conquis: true, garde: {} }); Object.assign(b, neufVillage(S.t), { conquis: false, niv: D.villages[+b.id.slice(1)].niv, garde: clone(D.villages[+b.id.slice(1)].garde) });
    const n = TUTO.troupe - popTerre(c.unites); if (n > 0) ajouter(c, { epeiste: n }); S.discipline = null; S.quetes[serieD.apres] = D.series.find(w => w.id === serieD.apres).etapes.length; S.quetes[SCENE.serie] = 0; S.voixC = []; suivreDiscipline(S); return null;
  }
  const finirSeries = S => { for (const w of D.series) S.quetes[w.id] = w.etapes.length; }; // ville de test : tout y est déjà bâti

  // ---------- Récit : « Les bandits de l'île » ----------
  // S.recit : { v : 3 ; etape : 0 avant, puis le numéro dans D.recit.etapes, plus un à la fin ; cite : numéro de la ville des bandits ; troupe : habitants demandés ; attend : une étape guidée est prête et commence dès que l'écran est libre (ouvrirRecit) ; repousse : l'attaque est finie ; pret : birèmes prêtées par Velerios, encore à rendre ; soutien : elles sont auprès du navire de colons ; coules : les pirates sont battus ; montre : dernière page ouverte d'elle-même }
  // La ville des bandits porte « pnj » : elle ne pense pas, ne compte pas parmi les rivaux et les pirates l'ignorent. Elle devient une cité comme les autres une fois prise.
  const RECIT = D.recit, FIN_RECIT = RECIT.etapes.length + 1, rangRecit = cle => 1 + RECIT.etapes.findIndex(e => e.cle === cle), neufRecit = () => ({ v: 3, etape: 0, cite: null, troupe: RECIT.troupe, attend: false, repousse: false, pret: 0, soutien: false, coules: false });
  const cleRecit = S => etapeRecit(S)?.cle;
  const deNom = n => /^[aeiouyhéèêœ]/i.test(n) ? "d'" + n : "de " + n;
  const maMaison = S => +(Object.keys(S.maisons).find(i => S.maisons[i] === "moi") ?? -1);
  const terrainRecit = S => TERRAINS.find(t => t.ile === maMaison(S) && terrainLibre(S, t.id) && !S.trajets.some(m => m.genre === "fondation" && m.vers === t.id));
  const chezMoi = S => S.cites.find(c => c.joueur && c.ile === maMaison(S)); // d'où part l'attaque
  const etapeRecit = S => S.recit?.etape > 0 ? RECIT.etapes[S.recit.etape - 1] : null, banditsActifs = S => !!etapeRecit(S)?.guide && !S.recit.attend; // une étape guidée se joue
  function commencerRecit(S) {
    if (S.avantTest && !S.aZero || S.large?.attend || guideActif(S)) return; // jamais d'elle-même dans la ville de test au maximum, ni pendant une autre histoire
    const t = terrainRecit(S), base = chezMoi(S); if (base && manque(base, RECIT.apres).length) return; if (!t || !base) { S.recit.etape = FIN_RECIT; S.recit.sans = true; return; } // île déjà pleine : pas de récit
    const c = Object.assign(creerCite({ nom: t.nom, ile: t.ile, dx: t.dx, dy: t.dy, terrain: t.id, profil: "defense" }, S.cites.length, S.t), { pnj: true, unites: clone(RECIT.garde) }); Object.assign(c.niv, RECIT.niv);
    S.cites.push(c); Object.assign(S.recit, neufRecit(), { etape: 1, cite: c.id, attend: true }); noter(S, "recit", `Des bandits se sont emparés ${deNom(c.nom)}, sur ton île.`); S.signal++;
  }
  function ouvrirRecit(S) { if (!S.recit.attend || guideActif(S)) return false; S.recit.attend = false; aiderBandits(S); return true; }
  const payerRecit = (S, c, { gain: g = 0, savoir = 0, or = 0 }) => { offrir(c, [g, g, g]); S.savoir += savoir; S.or = (S.or || 0) + or; };
  function etatBandits(S) { // étape guidée, sous la même forme que le tutoriel ; v : lieu montré
    const Q = S.recit, etape = etapeRecit(S), k = etape.cle, c = chezMoi(S), cite = S.cites[Q.cite];
    return { bandits: true, qui: etape.qui, etape, i: Q.etape, n: RECIT.etapes.length, c, cite, v: k === "assaut" ? c : cite, enRoute: k === "soutien" ? S.trajets.find(m => m.genre === "renfort" && m.vers === String(cite.id)) : S.trajets.find(m => m.recit), fait: etape.bouton ? false : { milice: !!c.miliceFin, assaut: Q.repousse, soutien: Q.soutien, bataille: Q.coules }[k] };
  }
  function suivreBandits(S) {
    const e = etatBandits(S), Q = S.recit; if (!e.fait && !e.etape.bouton) return "Étape pas encore accomplie";
    payerRecit(S, e.c, e.etape); Q.etape++; if (banditsActifs(S)) aiderBandits(S); return null;
  }
  function aiderBandits(S) { // aucune étape sans issue : la milice tient jusqu'au bout, et l'attaque part toujours
    const Q = S.recit, c = chezMoi(S), cite = S.cites[Q.cite], k = etapeRecit(S).cle; if (!c || !cite) { Q.etape = FIN_RECIT; return; }
    if (rangRecit(k) >= rangRecit("siege")) { aiderSiege(S, Q, c, cite, k); return; }
    if (k !== "assaut" || Q.repousse || S.trajets.some(m => m.recit)) return;
    if (!c.miliceFin) leverMilice(S, c); c.miliceFin = Math.max(c.miliceFin, S.t + 600); c.unites.milice = Math.max(c.unites.milice || 0, miliciens(c));
    S.trajets.push({ id: ++S.compteur, genre: "attaque", recit: true, de: cite.id, vers: String(c.id), unites: clone(RECIT.assaut), dep: S.t, arr: S.t + RECIT.trajet });
  }
  // Le siège de l'histoire : les birèmes de Velerios arrivent toujours avant les pirates, et suffisent toujours
  function aiderSiege(S, Q, c, x, k) {
    if (!x.siege && !x.joueur) { Q.etape = rangRecit("conquete"); return; }
    if (!x.siege && rangRecit(k) < rangRecit("fuite")) { Q.etape = rangRecit("fuite"); k = "fuite"; }
    if (k === "siege" && !Q.lu) { Q.lu = true; x.siege.debut = S.t; x.siege.fin = S.t + R.siege.heures * 3600; }
    if (k === "soutien" && !Q.pret) { Q.pret = RECIT.pret.bireme; ajouter(c, RECIT.pret); }
    if (k === "bataille" && !Q.coules && !S.trajets.some(m => m.recit)) {
      const g = x.siege.troupes.find(q => q.de === c.id), n = Q.pret - (g?.unites.bireme || 0); if (n > 0) { const u = Math.min(n, c.unites.bireme || 0); c.unites.bireme -= u; if (g) g.unites.bireme = (g.unites.bireme || 0) + u; else x.siege.troupes.push({ de: c.id, unites: { bireme: u } }); } // aucune birème prêtée ne reste à quai
      const p = position(x), o = RECIT.large; S.trajets.push({ id: ++S.compteur, genre: "attaque", recit: "pirates", de: x.id, vers: String(x.id), depuis: { ile: "mer", nom: "Les pirates", x: p.x + o[0], y: p.y + o[1] }, unites: clone(RECIT.flotte), dep: S.t, arr: S.t + RECIT.trajet });
    }
    if (rangRecit(k) >= rangRecit("fuite")) { rendreBiremes(S, c, x); if (x.siege) conquerir(S, x); }
  }
  function rendreBiremes(S, c, x) { // Velerios reprend ce qui flotte encore ; les pertes sont pour lui
    let n = S.recit.pret; S.recit.pret = 0; if (!n) return;
    for (const us of [...(x.siege?.troupes || []).filter(g => g.de === c.id).map(g => g.unites), x.joueur ? x.unites : {}, c.unites]) { const k = Math.min(n, us.bireme || 0); if (k) { us.bireme -= k; n -= k; } }
  }
  function assautPirateSiege(S, m, de, x) { // vrai combat naval : seules des birèmes prêtées peuvent couler
    if (!x.siege) return; const { r, compte } = combatSiege(S, m, de, x, true), avant = troupesSiege(x), perdues = Math.min(S.recit.pret, Math.max(0, avant.bireme - r.def.bireme));
    r.def = { ...avant, bireme: avant.bireme - perdues }; partager(x.siege.troupes, r.def); S.recit.pret -= perdues; S.recit.coules = true; compte(); S.rapports[0].bon = true; S.rapports[0].defSiege = "tenu"; S.rapports[0].lu = true;
  }
  function assautBandits(S, m, de, c) { // vrai combat, contre la milice et les troupes présentes. Seuls des miliciens peuvent tomber : les soldats sont soignés, et rien n'est volé.
    const chance = Math.round((alea(S) * 2 - 1) * R.chance * 100) / 100, nuit = estNuit(S.t), avant = clone(c.unites), mur = murDe(c);
    const r = combattre({ att: { unites: m.unites, tech: [] }, def: { unites: avant, tech: c.tech, bonus: bonusCombat({}, { sorts: sortsCombat(c).filter(s => D.sorts[s].camp !== "att"), objets: objetsCombat(c, "def") }).def }, rempart: mur, chance, nuit });
    const apres = { ...avant, milice: r.def.milice || 0 }; c.unites = clone(apres); S.recit.repousse = true;
    rapport(S, { genre: "combat", offensif: false, bon: true, de: de.nom, vers: c.nom, ref: m.vers, conquete: false, chance, nuit, sortsAtt: [], sortsDef: [], objetsDef: objetsCombat(c, "def"), attAvant: m.unites, attApres: r.att, defAvant: avant, defApres: apres, aveugle: false, murAvant: mur, murApres: mur, navale: null, terrestre: r.terrestre, butin: null, cap: 0, grele: null, vol: 0, pc: null }); S.rapports[0].lu = true; // l'histoire le raconte
  }
  const troupeATerre = c => somme(terre(c.unites), (u, id) => id === "milice" ? 0 : u.pop);
  function etatRecit(S) { // étape libre en cours : { etape, i, n, cite, base, v, but, fait }, ou null
    const Q = S.recit, etape = etapeRecit(S); if (!etape || etape.guide) return null; const cite = S.cites[Q.cite], base = chezMoi(S);
    const [v, but] = { troupe: [troupeATerre(base), Q.troupe], navire: [base.unites.colon || 0, 1], conquete: [+aMoi(cite), 1] }[etape.cle];
    return { etape, i: Q.etape, n: RECIT.etapes.length, cite, base, v, but, fait: v >= but, enRoute: S.trajets.find(m => m.de === base.id && m.vers === String(cite.id)), chantier: base.forme.find(f => f.u === "colon") };
  }
  function suivreRecit(S, c) { // passe à l'étape suivante et donne la récompense à la cité c
    const e = etatRecit(S); if (!e) return "Le récit est terminé"; if (!e.fait) return "Étape pas encore accomplie";
    payerRecit(S, c, e.etape); S.recit.etape++; return null;
  }
  function guetterRecit(S) { // la ville est battue : la fin guidée s'annonce, et les étapes sautées sont payées
    if (S.recit.etape === 0) return commencerRecit(S); const e = etatRecit(S); if (!e || !aMoi(e.cite)) return;
    while (etatRecit(S)) { payerRecit(S, e.base, etapeRecit(S)); S.recit.etape++; } S.recit.attend = true;
  }
  function ancienRecit(S) { // parties d'avant « Les bandits de l'île » : « La cité volée » continue à l'étape la plus proche
    const Q = S.recit; if (Q.v === 3) return; if (Q.v === 2) { Object.assign(Q, { v: 3, pret: 0, soutien: false, coules: false, etape: Q.etape > 8 ? rangRecit("fuite") + Q.etape - 9 : Q.etape }); return; } // l'histoire sans siège avait 10 étapes, la ville était prise à la 9e
    const k = Q.etape, x = k && S.cites[Q.cite], base = chezMoi(S), T = Q.troupe || 25; S.recit = { ...neufRecit(), montre: null, ...(Q.sans ? { sans: true } : {}) }; if (!k) return; Object.assign(S.recit, { etape: FIN_RECIT, cite: Q.cite });
    if (k > 6 || !x || !base) return; if (x.joueur) { Object.assign(S.recit, { etape: rangRecit("lecon"), attend: true }); return; }
    if (k === 1 && S.avantTest && !S.aZero && x.id === S.cites.length - 1) { retirerBandits(S, x); return; } // ville de test au maximum : le bouton des Réglages lance l'histoire
    S.recit.troupe = T; if (k === 1) { x.unites = clone(RECIT.garde); Object.assign(S.recit, { etape: 1, attend: true, troupe: RECIT.troupe }); return; }
    if (k === 4) ajouter(base, { colon: 1 }); S.recit.etape = rangRecit(k < 4 ? "troupe" : "conquete"); // le navire promis par Poséidon est donné
  }
  function retirerBandits(S, x) { if (x.siege) { for (const g of x.siege.troupes) ajouter(S.cites[g.de], g.unites); delete x.siege; } if (S.recit.pret) rendreBiremes(S, chezMoi(S), x); for (const m of S.trajets.filter(m => m.vers === String(x.id) && m.de !== x.id && m.unites)) ajouter(S.cites[m.de], m.unites); S.trajets = S.trajets.filter(m => m.vers !== String(x.id) && m.de !== x.id); S.cites.pop(); S.recit = neufRecit(); }
  function pronostic(S, c, ref, us) { // assaut contre la cité du récit, dont la garnison est connue : "sur", "risque" ou "perdu"
    const x = lieu(S, ref), nuit = estNuit(S.t + dureeTrajet(c, x, us)), essai = chance => combattre({ att: { unites: us, tech: c.tech }, def: { unites: x.unites, tech: x.tech }, rempart: x.niv.muraille, chance, nuit, parMer: parLaMer(c, x, us) }).gagne;
    return essai(-R.chance) ? "sur" : essai(R.chance) ? "risque" : "perdu";
  }

  // ---------- Rivaux : mêmes règles et mêmes coûts que le joueur ----------
  function penser(S, c) {
    c.pense = S.t + 1200 + Math.floor(alea(S) * 900); if (c.siege) return; // assiégée, elle ne commande plus rien
    const epargne = etendre(S, c);
    if (c.file.length < 2) {
      const besoinFerme = popLibre(S, c) < popMax(c) * 0.12;
      const plan = Object.keys(D.planIA).filter(b => !manqueBat(c, b).length && prochainNiveau(c, b) <= B[b].max)
        .sort((x, y) => prochainNiveau(c, x) / D.planIA[x] - prochainNiveau(c, y) / D.planIA[y]);
      if (epargne) plan.length = 0; if (besoinFerme) plan.unshift("ferme");
      for (const b of plan.slice(0, 3)) {
        const r = construire(S, c, b);
        if (r === "Agrandis l'entrepôt") construire(S, c, "entrepot");
        if (r === null) break;
      }
    }
    if (!c.etude) { // d'abord les unités qu'il forme ; les améliorations ensuite, s'il lui reste de quoi bâtir : plus tôt, il s'étend deux fois trop vite
      const but = Object.keys(D.profils[c.profil] || {}).map(u => U[u].tech).filter(t => t && !sait(c, t));
      for (const id of [...but, ...Object.keys(T).filter(x => !but.length && !["colonisation", "conquete", "percee", "experience", "vin"].includes(x) && !Object.values(U).some(u => u.tech === x) && T[x].cout.every((v, i) => c.res[RES[i]] >= v * R.aiseRecherche))]) if (etudier(S, c, id) === null) break;
    }
    const m = menace(S, c); // assaut du joueur en vue : il prie, une fois par sort et par attaque
    if (m && c.dieu) for (const s in D.sorts) { const x = D.sorts[s]; if (x.dieu !== c.dieu) continue;
      if (x.cible.includes("assaut") && !x.vision && !m.coups?.includes(s) && S.trajets.includes(m)) lancerSort(S, c, s, "assaut", m.id); else if (x.ville?.bouclier) lancerSort(S, c, s, "ville"); }
    else if (c.dieu && faveur(S, c) > R.faveur.max * 0.8 && alea(S) < 0.2) // réserve presque pleine : un bienfait pour sa ville
      for (const s in D.sorts) if (D.sorts[s].dieu === c.dieu && D.sorts[s].cible.includes("ville") && !D.sorts[s].purge && !D.sorts[s].ville?.bouclier && lancerSort(S, c, s, "ville") === null) break;
    if (c.dieu === "ares" && fureur(S, c) < 1000 && c.unites.epeiste > 80 && alea(S) < 0.05) lancerSort(S, c, "sacrifice", "troupes", "epeiste");
    if (c.forme.length < 2 && c.niv.temple && alea(S) < 0.25) {
      const u = Object.keys(U).filter(x => U[x].dieu === c.dieu && !verrouUnite(S, c, x) && maxRecrues(S, c, x) > 0).pop(); if (u) recruter(S, c, u, 1);
    }
    if (!epargne && c.forme.length < 2 && c.niv.caserne && alea(S) < 0.5) {
      const mix = Object.entries(D.profils[c.profil]).filter(([u]) => !verrouUnite(S, c, u));
      const total = u => (c.unites[u] || 0) + S.trajets.reduce((s, m) => s + (m.de === c.id && m.unites?.[u] || 0), 0);
      mix.sort((x, y) => total(x[0]) / x[1] - total(y[0]) / y[1]);
      if (mix.length) { const u = mix[0][0], n = Math.min(1 + c.niv.conseil, Math.floor(maxRecrues(S, c, u) * 0.4)); if (n) recruter(S, c, u, n); }
    }
    concourir(S, c); chasserPirates(S, c);
    placerColosseIA(S, c); const lui = ennemiDe(S, maitre(c)); if (lui !== null && alea(S) < INF.ardeur) attaquerIA(S, c, lui); else if (S.t > S.protection && D.iles[c.ile].genre === "grande" && alea(S) < INF.querelle) attaquerIA(S, c, "voisins"); // ligué contre un roi ou l'Hégémon ; ou querelle entre rivaux sur les grandes îles
    if (S.cites.some(x => x.siege && x.id !== c.id && maitre(x) === maitre(c)) || S.t > S.protection && alea(S) < R.difficultes[S.difficulte].attaque) attaquerIA(S, c); // il vole au secours de sa ville assiégée
  }
  // Un rival fonde des villes : sur son île d'abord, puis une fois sur deux sur la grande île la plus proche.
  // Rend vrai quand il met de côté pour la recherche ou le navire de colons.
  function etendre(S, c) {
    const k = maitre(c), n = S.cites.filter(x => maitre(x) === k).length, G = R.rivaux;
    if (n >= G.cites || S.t < n * G.jours * 86400 || S.trajets.some(m => m.genre === "fondation" && maitre(S.cites[m.de]) === k)) return false;
    if (c.unites.colon > 0) {
      const L = TERRAINS.filter(t => terrainLibre(S, t.id) && terrainOuvert(S, k, t)), chez = L.filter(t => proprietaire(S, t.ile) === k);
      const loin = L.filter(t => D.iles[t.ile].genre === "grande" && L.filter(x => x.ile === t.ile).length > G.placesLaissees).sort((a, b) => distance(c, a) - distance(c, b));
      const t = n % 2 && chez[0] || loin[0] || chez[0]; if (t) envoyer(S, c, t.id, { colon: 1 }, "fondation"); return false;
    }
    if (S.cites.some(x => maitre(x) === k && x.forme.some(f => f.u === "colon"))) return false;
    if (c.niv.academie < T.colonisation.aca || manque(c, requisUnite(S, c, "colon")).length) return false;
    if (!sait(c, "colonisation")) { if (c.etude) return false; etudier(S, c, "colonisation"); return !c.etude; }
    return recruter(S, c, "colon", 1) !== null && popLibre(S, c) >= U.colon.pop;
  }
  function armeeAssaut(c, parMer) { // ce qu'un rival peut lancer, dans la limite de ses transports
    const choix = { frondeur: 1, hoplite: 0.7, cavalier: 1, char: 0.7, transport: 1, eperon: 1 }, us = {};
    for (const u in U) if (U[u].dieu && U[u].att / U[u].pop > 8) choix[u] = 1;
    for (const u in choix) { const n = Math.floor((c.unites[u] || 0) * choix[u]); if (n && (parMer || !U[u].mer)) us[u] = n; }
    if (parMer) { const k = places(us, c.tech) / (popABord(us) || 1); if (k < 1) for (const u in terre(us)) if (!U[u].vol) us[u] = Math.floor(us[u] * k); }
    return us;
  }
  function attaquerIA(S, c, lui = null) { // lui : maître visé pendant une coalition ou une guerre ouverte, ou "voisins" : les autres rivaux de son île
    if (S.trajets.some(m => m.de === c.id) || menace(S, c)) return; // menacé, il garde ses troupes
    const k = maitre(c), calme = S.calme && !ligue(S, k, "moi"), portee = R.rivaux.portee * (lui === null || lui === "voisins" ? 1 : INF.porteeGuerre), ile = S.coalitions.find(x => x.debut !== null && x.roi === lui)?.ile;
    const vise = x => lui === "voisins" ? !x.joueur && !x.pnj && !x.siege && x.ile === c.ile && maitre(x) !== k : lui !== null && !(lui === "moi" && x.siege && !x.pnj) ? maitre(x) === lui && !x.siege && (!x.joueur || S.t > S.protection && !calme) : (x.joueur ? S.t > S.protection : x.siege && !x.pnj) && !calme;
    for (const cible of S.cites.filter(x => vise(x) && distance(x, c) < portee).sort((a, b) => !!b.siege - !!a.siege || (b.ile === ile) - (a.ile === ile) || distance(a, c) - distance(b, c)).slice(0, 5)) {
      const moi = !!(cible.joueur || cible.siege); if (moi && S.t - (S.dernierAssaut ?? -1e9) < (lui === null ? 8 : INF.assautHeures) * 3600) continue;
      const parMer = cible.ile !== c.ile, us = armeeAssaut(c, parMer);
      if (popTerre(us) < 15) continue;
      const r = combattre({ att: { unites: us, tech: c.tech }, def: { unites: cible.siege ? troupesSiege(cible) : cible.unites, bonus: bonusCombat({}, { objets: cible.siege ? [] : gardesDe(S, cible) }).def }, rempart: murDe(cible), chance: -0.05, parMer });
      if (!r.gagne) continue;
      const vent = moi && !cible.siege && refusVent(S, c, String(cible.id), us, "attaque") === null; // portée par Éole : le joueur n'en sait rien avant le combat
      if (envoyer(S, c, String(cible.id), us, "attaque", false, vent) === null) {
        for (const s in D.sorts) if (D.sorts[s].dieu === c.dieu && D.sorts[s].cible.includes("attaque") && !D.sorts[s].cache && !(D.sorts[s].renfort && fureur(S, c) / D.sorts[s].renfort.par * U[D.sorts[s].renfort.unite].pop > popLibre(S, c)) && lancerSort(S, c, s, "attaque", S.compteur) === null) break;
        if (!moi) return; S.dernierAssaut = S.t; if (vent) return;
        noter(S, "assaut", cible.joueur ? `${c.nom} attaque ${cible.nom} !` : `${c.nom} attaque ton siège ${deNom(cible.nom)} !`); S.signal++; S.alerte = (S.alerte || 0) + 1; return; }
    }
  }

  // ---------- Bonus journalier et inventaire ----------
  // jour : numéro du jour réel, donné par l'interface. S.bonus : { dernier : jour du dernier bonus pris, serie : jours d'affilée (7 au plus), gain : ce qui a été reçu }.
  const neufBonus = () => ({ dernier: null, serie: 0, gain: null, vu: null }), neufInventaire = () => ({ cases: D.inventaire.cases, objets: [] });
  function etatBonus(S, jour) { // pret : un bonus attend ; n : son jour dans la série, ou celui du bonus déjà pris
    const Q = S.bonus, pret = Q.dernier === null || jour > Q.dernier, suite = Math.min(D.bonusJour.length, Q.serie + 1);
    return { pret, n: pret ? Q.dernier === jour - 1 ? suite : 1 : Q.serie, demain: pret ? null : suite, gain: pret ? null : Q.gain };
  }
  const tirage = n => D.bonusJour[n - 1].coupe.filter(([id]) => !D.objets[id].attente);
  const rangeables = c => RES.map(r => Math.max(0, Math.floor(capaciteDe(c) - c.res[r]))); // place libre dans l'entrepôt
  function refusBonus(S, c, jour, choix) {
    const e = etatBonus(S, jour), g = D.bonusJour[e.n - 1]; if (!e.pret) return "Bonus déjà reçu aujourd'hui"; if (!g) return "Bonus inconnu";
    if (choix === "res") return rangeables(c).some(v => v > 0) ? null : "L'entrepôt de cette ville est plein";
    if (choix === "faveur") return !c.dieu ? "Cette ville ne vénère aucune divinité" : faveur(S, c) >= R.faveur.max ? "La faveur est au maximum" : null;
    return choix === "objet" ? S.inventaire.objets.length < S.inventaire.cases ? null : "L'inventaire est plein : utilise ou jette un objet" : "Choix inconnu";
  }
  function ranger(S, id, niv) { const o = { k: ++S.compteur, id, niv }; S.inventaire.objets.push(o); return o; }
  function prendreBonus(S, c, jour, choix) {
    const r = refusBonus(S, c, jour, choix); if (r) return r; const n = etatBonus(S, jour).n, g = D.bonusJour[n - 1]; let gain;
    if (choix === "res") { const v = rangeables(c).map(x => Math.min(x, g.res)); RES.forEach((k, i) => c.res[k] += v[i]); gain = { choix, res: v }; }
    else if (choix === "faveur") { const v = Math.floor(Math.min(g.faveur, R.faveur.max - faveur(S, c))); donnerFaveur(S, c, v); gain = { choix, faveur: v, dieu: c.dieu }; }
    else { const L = tirage(n), [id, niv] = L[Math.floor(alea(S) * L.length)], o = ranger(S, id, niv); gain = { choix, k: o.k, id, niv }; }
    Object.assign(S.bonus, { dernier: jour, serie: n, gain: { ...gain, ville: c.nom } }); compter(S, c, "bonus"); return null;
  }
  const prixCase = S => D.inventaire.prix[S.inventaire.cases - D.inventaire.cases]; // indéfini : toutes les cases sont ouvertes
  function ouvrirCase(S) { const p = prixCase(S); if (!p) return "Toutes les cases sont ouvertes"; if ((S.or || 0) < p) return "Pas assez d'or"; S.or -= p; S.inventaire.cases++; return null; }
  const renfortHeure = id => D.objets[id].parHeure * R.vitesseMonde, renfortTotal = o => o.niv * renfortHeure(o.id), heuresObjet = o => { const x = D.objets[o.id]; return x.renfort ? o.niv : x.heures || (x.heuresParNiveau || 0) * o.niv; };
  function renfortLoge(S, c, o) { // renforts qui auront leur place aujourd'hui, une fois comptés ceux déjà attendus ; les autres seraient perdus, comme dans Grepolis
    const attendus = (c.effets || []).reduce((t, e) => t + (e.reste ? e.reste * U[D.objets[e.id].renfort].pop : 0), 0);
    return Math.min(renfortTotal(o), Math.max(0, Math.floor((popLibre(S, c) - attendus) / U[D.objets[o.id].renfort].pop)));
  }
  function refusObjet(S, c, o) {
    if (!o) return "Objet introuvable"; const x = D.objets[o.id]; if (x.attente) return x.attente;
    if (x.renfort) return renfortLoge(S, c, o) ? null : "Aucun habitant libre pour ces renforts : agrandis la ferme";
    if (x.genre && (c.effets || []).some(e => e.id !== o.id && D.objets[e.id].genre === x.genre)) return "Un effet du même genre agit déjà sur cette ville";
    const ailleurs = x.partout && S.cites.find(v => v !== c && v.joueur && (v.effets || []).some(e => e.id === o.id)); if (ailleurs) return `Cet effet agit déjà partout, depuis ${ailleurs.nom}`;
    return null;
  }
  const objetDe = (S, k) => S.inventaire.objets.find(o => o.k === +k);
  function utiliserObjet(S, c, k) { // agit sur la cité c ; le même effet, déjà en cours, est prolongé
    const o = objetDe(S, k), r = refusObjet(S, c, o); if (r) return r; const x = D.objets[o.id], duree = heuresObjet(o) * 3600; c.effets ||= [];
    if (x.or) S.or = (S.or || 0) + x.or;
    else if (x.renfort) c.effets.push({ id: o.id, niv: o.niv, deb: S.t, fin: S.t + duree, proch: S.t + 3600, parHeure: renfortHeure(o.id), reste: renfortTotal(o), venus: 0 });
    else {
      const e = c.effets.find(e => e.id === o.id), avant = miliciens(c); if (e) { e.fin += duree; e.niv = Math.max(e.niv, o.niv); } else { c.effets.push({ id: o.id, niv: o.niv, deb: S.t, fin: S.t + duree }); if (x.genre) presser(S, c, x); }
      if (x.milice && c.miliceFin) c.unites.milice = (c.unites.milice || 0) + miliciens(c) - avant; // la milice déjà levée reçoit ses renforts
    }
    S.inventaire.objets.splice(S.inventaire.objets.indexOf(o), 1); compter(S, c, "objets"); return null;
  }
  function jeterObjet(S, k) { const o = objetDe(S, k); if (!o) return "Objet introuvable"; S.inventaire.objets.splice(S.inventaire.objets.indexOf(o), 1); return null; }
  function suivreEffets(S, c) {
    for (const e of c.effets) while (e.reste && e.proch <= S.t) { // une troupe par heure ; sans place dans la ville, elle repart
      const u = D.objets[e.id].renfort, n = Math.min(e.parHeure || e.niv, e.reste), venus = Math.min(n, Math.max(0, Math.floor(popLibre(S, c) / U[u].pop)));
      if (venus) ajouter(c, { [u]: venus }); e.venus += venus; e.reste -= n; e.proch += 3600;
    }
    const finis = c.effets.filter(e => e.reste === undefined ? e.fin <= S.t : !e.reste); if (!finis.length) return;
    c.effets = c.effets.filter(e => !finis.includes(e));
    if (c.joueur) for (const e of finis) { const u = D.objets[e.id].renfort; if (u) noter(S, "troupes", `${c.nom} : renforts arrivés, ${e.venus} × ${U[u].nom}.`, { c: c.id, u }); else noter(S, "objet", `${c.nom} : l'effet de « ${D.objets[e.id].nom} » prend fin.`, { c: c.id, objet: e.id, niv: e.niv }); }
  }

  // ---------- Avancée du temps, d'événement en événement ----------
  function produire(S, dt) {
    const h = citeHades(S); if (h.tenant !== null) marquer(S, "hades", h.tenant, dt * R.concours.hades.parHeure / 3600);
    for (const c of S.cites) { const cap = capaciteDe(c);
      for (const r of RES) if (c.res[r] < cap) c.res[r] = Math.min(cap, c.res[r] + production(S, c, r) * dt / 3600); if (c.dieu) donnerFaveur(S, c, prodFaveur(S, c) * dt / 3600); }
  }
  function prochain(S) {
    let t = Math.min(S.brouillard || Infinity, S.concours.prochain, negociantActif(S) ? S.negociantFin : Infinity, (S.elanFin || 0) > S.t ? S.elanFin : Infinity, prochainPirates(S), prochainLarge(S));
    for (const c of S.cites) {
      if (c.file[0]) t = Math.min(t, c.file[0].fin);
      for (const f of c.forme) if (f.proch !== null) t = Math.min(t, f.proch);
      if (c.etude) t = Math.min(t, c.etude.fin);
      if (c.miliceFin) t = Math.min(t, c.miliceFin);
      for (const s of c.sorts) t = Math.min(t, s.fin); for (const e of c.effets || []) t = Math.min(t, e.proch ?? e.fin);
      if (!c.joueur && !c.pnj) t = Math.min(t, c.pense); if (c.siege && !c.siege.recit) t = Math.min(t, c.siege.fin);
    }
    t = Math.min(t, prochainInfluence(S)); for (const m of S.trajets) t = Math.min(t, m.arr); for (const x of S.culture.cours) t = Math.min(t, x.fin);
    return t;
  }
  function traiter(S) {
    while (S.concours.prochain <= S.t) distribuer(S);
    if (S.brouillard && S.brouillard <= S.t) leverBrouillard(S);
    traiterPirates(S); suivreCulture(S);
    for (const c of S.cites) {
      while (c.file[0] && c.file[0].fin <= S.t) { const f = c.file.shift(); c.niv[f.b] = f.n; compter(S, c, "chantiers"); if (c.joueur) { S.signal++; noter(S, "travaux", `${c.nom} : ${B[f.b].nom} niveau ${f.n} terminé.`, { c: c.id, b: f.b }); } }
      for (const lieuF of ["caserne", "port"]) {
        const f = c.forme.find(x => U[x.u].lieu === lieuF); if (!f) continue;
        if (f.proch === null) f.proch = S.t + f.chaque;
        if (f.proch <= S.t) {
          c.unites[f.u] = (c.unites[f.u] || 0) + 1; f.reste--; f.proch += f.chaque;
          if (!f.reste) { c.forme.splice(c.forme.indexOf(f), 1); if (c.joueur) { S.signal++; noter(S, "troupes", `${c.nom} : formation terminée, ${f.total} × ${U[f.u].nom}.`, { c: c.id, u: f.u }); }
            const s = c.forme.find(x => U[x.u].lieu === lieuF); if (s) s.proch = S.t + s.chaque; }
        }
      }
      if (c.etude && c.etude.fin <= S.t) { c.tech.push(c.etude.id); compter(S, c, "etudes"); if (c.joueur) { S.signal++; noter(S, "etude", `${c.nom} : étude « ${T[c.etude.id].nom} » terminée.`, { c: c.id, tech: c.etude.id }); } c.etude = null; }
      if (c.miliceFin && c.miliceFin <= S.t) { c.miliceFin = null; c.unites.milice = 0; }
      if (c.sorts.some(s => s.fin <= S.t)) { if (c.joueur) for (const s of c.sorts) if (s.fin <= S.t) noter(S, "sort", `${c.nom} : l'effet de « ${D.sorts[s.id].nom} » prend fin.`, { c: c.id, sort: s.id }); c.sorts = c.sorts.filter(s => s.fin > S.t); }
      if (c.effets?.length) suivreEffets(S, c);
      if (!c.joueur && !c.pnj && c.pense <= S.t) penser(S, c);
    }
    const arrives = S.trajets.filter(m => m.arr <= S.t).sort((a, b) => a.arr - b.arr || a.id - b.id);
    for (const m of arrives) { if (!S.trajets.includes(m)) continue; S.trajets.splice(S.trajets.indexOf(m), 1); arriver(S, m); }
    for (const c of S.cites) if (c.siege && !c.siege.recit && c.siege.fin <= S.t) conquerir(S, c);
    if (!guideActif(S)) guetterRecit(S); traiterLarge(S); suivreDiscipline(S); suivreInfluence(S);
  }
  function avancer(S, dt, arretAuSignal = false) {
    const fin = S.t + dt, signal = S.signal;
    while (S.t < fin) {
      const t = Math.max(S.t, Math.min(fin, prochain(S)));
      produire(S, t - S.t); S.t = t; traiter(S);
      if (arretAuSignal && S.signal !== signal) return true;
    }
    return false;
  }

  // ---------- Ville de test : tout au maximum ----------
  function remplir(S, c) { const q = capaciteDe(c); for (const r of RES) c.res[r] = q; c.coffre = Math.max(c.coffre, 20000); S.or = Math.max(S.or || 0, 1000); S.savoir = Math.max(S.savoir || 0, R.savoirTest); for (const d in D.dieux) S.faveur[d] = R.faveur.max; S.fureur = R.fureurMax; S.culture.combat = Math.max(S.culture.combat, K.test); }
  function villeTest(S, c) {
    for (const b in B) c.niv[b] = B[b].max; finirSeries(S);
    Object.assign(c, { file: [], forme: [], etude: null, tech: [...R.rechercheTest] });
    for (const u in R.troupesTest) c.unites[u] = Math.max(c.unites[u] || 0, R.troupesTest[u]);
    if (S.voyage) finirVoyage(S); if (S.large?.attend) S.large = null; S.tuto = null; S.rites = null; S.elanFin = 0; remplir(S, c); if (!S.large) ouvrirLarge(S, false); if (S.marchand.cite === null) accosterMarchand(S); if (!S.pirates.cites.length) ouvrirRepaires(S);
  }

  function donnerVillages(S, c) { // réglages de test : les villages de l'île passent à la cité, sans combat
    const L = S.villages.filter(v => v.ile === c.ile && !v.conquis); if (!L.length) return "Tu tiens déjà tous les villages de cette île";
    for (const v of L) Object.assign(v, neufVillage(S.t), { conquis: true, garde: {} }); return null;
  }

  const remettreMondeAZero = S => Object.assign(nouvelle(S.difficulte), { avantTest: S.avantTest, testVu: true, aZero: true, mondeNeuf: true, vitesse: 1 }); // réglages de test : tout le monde repart du premier jour, au temps réel comme le tutoriel ; seule la partie normale mise de côté est reprise
  function remettreAZero(S, c) { // réglages de test : la cité et ce que le joueur gagne reviennent au début ; le monde, les villages et ses autres cités restent
    const neuve = creerCite({ ...D.cites[0], joueur: true }, c.id, S.t);
    for (const k of ["niv", "res", "unites", "tech", "etude", "file", "forme", "coffre", "miliceFin", "dieu", "faveur", "fureur", "sorts", "effets", "ames"]) c[k] = neuve[k]; delete c.rabais;
    S.trajets = S.trajets.filter(m => m.de !== c.id && m.vers !== "k"); // ses troupes en route disparaissent avec les autres
    for (const m of [...S.trajets]) if (m.genre === "attaque" && m.vers === String(c.id)) { S.trajets.splice(S.trajets.indexOf(m), 1); rentrer(S, m, m.unites, null); }
    const h = citeHades(S); h.garnison = h.garnison.filter(g => g.de !== c.id); nettoyerHades(S);
    for (const x of S.cites) if (x.siege) { x.siege.troupes = x.siege.troupes.filter(g => g.de !== c.id); if (!x.pnj && x.siege.de === c.id) finirSiege(S, x); }
    Object.assign(S, { or: 0, savoir: 0, quetes: {}, stats: { victoires: 0 }, faveur: {}, fureur: 0, adminFin: 0, negociantFin: 0, tuto: null, rites: null, voyage: null, quaiVu: false, discipline: null, cachette: null, voixC: [], pretresse: null, elanFin: 0, bonus: neufBonus(), inventaire: neufInventaire(), protection: S.t + R.protectionHeures * 3600, aZero: true });
    for (const o of [S.vents, S.colosses, S.repits]) delete o.moi; S.oracle = null; S.culture = neufCulture(); ajusterCulture(S); S.pirates.bateaux = S.pirates.bateaux.filter(b => !b.recit); if (!ports(S).length) { S.large = null; S.marchand = neufMarchand(S.graine); for (const b of S.pirates.bateaux) if (b.cible === c.id) b.cible = null; } // les pirates et le marchand attendent de nouveau le port
    const Q = S.recit, x = Q.etape >= 1 && Q.etape < FIN_RECIT && S.cites[Q.cite];
    if (x && !x.pnj) S.recit = { ...neufRecit(), etape: FIN_RECIT, cite: x.id };
    else if (x && chezMoi(S) === c) {
      if (x.id === S.cites.length - 1) retirerBandits(S, x); // la quête attendra que la ville grandisse
      else { S.trajets = S.trajets.filter(m => !m.recit); if (x.siege) finirSiege(S, x); x.unites = clone(RECIT.garde); S.recit = { ...neufRecit(), etape: rangRecit("troupe"), cite: x.id }; } // un rival a fondé une ville depuis : les numéros ne bougent pas, les bandits restent
    }
  }

  function commencerRuee(S) { // ville de test : la cité comme au sortir du tutoriel et de « Lancer la production », prête pour « Ruée vers l'argent ! »
    const c = chezMoi(S); if (!c) return "Il faut une cité sur ton île de départ"; remettreAZero(S, c);
    const w = D.series.find(x => x.id === "s_production"), monter = (b, n) => { c.niv[b] = Math.max(c.niv[b], n); }; monter("caserne", 1);
    for (const e of w.etapes) for (const b of [].concat(e[1])) monter(b, e[2]);
    S.villages.forEach((v, i) => { if (v.ile === c.ile) Object.assign(v, neufVillage(S.t), { conquis: false, niv: D.villages[i].niv, garde: clone(D.villages[i].garde) }); });
    Object.assign(S.villages.find(v => v.ile === c.ile), { conquis: true, garde: {} }); c.unites.epeiste = TUTO.troupe; for (const r of RES) c.res[r] = capaciteDe(c);
    S.or = w.etapes.reduce((t, e) => t + (e[4] || 0), 0); S.quetes = { [w.id]: w.etapes.length }; S.stats.chantiers = 0; S.elanFin = S.t + TUTO.bonus.heures * 3600; suivreDiscipline(S); return null;
  }

  function commencerTemple(S) { // ville de test : la cité comme à l'ouverture de l'académie, prête pour « Le regard des dieux »
    const r = commencerRuee(S); if (r) return r; const c = chezMoi(S); S.elanFin = 0; Object.assign(c.niv, { conseil: 8, ferme: 6, caserne: 5, academie: 1, entrepot: 5, marche: 1, muraille: 1, scierie: 4, carriere: 4, mine: 4 });
    for (const w of D.series) if (["s_marche", "s_muraille", "s_academie"].includes(w.id)) S.quetes[w.id] = w.etapes.length;
    c.unites.frondeur = 3; S.discipline = null; for (const q of RES) c.res[q] = capaciteDe(c); suivreDiscipline(S); return null;
  }

  function commencerPort(S) { // ville de test : la cité avec son premier port tout juste bâti, prête pour « Le prix de la mer »
    const r = commencerRuee(S); if (r) return r; const c = chezMoi(S); S.elanFin = 0; Object.assign(c.niv, { conseil: 12, ferme: 10, caserne: 5, academie: 3, temple: 1, entrepot: 8, marche: 4, muraille: 1, cachette: 3, scierie: 10, carriere: 7, mine: 7, port: 1 });
    finirSeries(S); S.quetes[serieP.id] = serieP.etapes.length - 1; c.unites.epeiste = 20; S.discipline = null; RES.forEach((q, i) => { c.res[q] = Math.floor(capaciteDe(c) * [0.7, 0.55, 0.35][i]); });
    S.large = null; S.marchand = neufMarchand(S.graine); ouvrirLarge(S); return null;
  }

  function commencerEspion(S) { // ville de test : la cité avec sa grotte au niveau 3, prête pour « La cachette pirate »
    const r = commencerRuee(S); if (r) return r; const c = chezMoi(S); S.elanFin = 0; Object.assign(c.niv, { conseil: 10, ferme: 8, caserne: 5, academie: 1, entrepot: 8, marche: 4, muraille: 1, cachette: 3, scierie: 7, carriere: 7, mine: 7 });
    for (const w of D.series) if (["s_argent", "s_marche", "s_muraille", "s_academie"].includes(w.id)) S.quetes[w.id] = w.etapes.length;
    c.unites.epeiste = 20; S.discipline = null; S.pretresse = "debut"; S.messages = S.messages.filter(m => m.genre !== "siege"); for (const q of RES) c.res[q] = capaciteDe(c); suivreDiscipline(S); return null;
  }

  function commencerBandits(S) { // ville de test : la cité au moment où les bandits arrivent
    const base = chezMoi(S); if (!base) return "Il faut une cité sur ton île de départ"; const Q = S.recit; if (S.cites[Q.cite]?.joueur || !terrainRecit(S) && !S.cites[Q.cite]?.pnj) { // rejouer : une ville déjà prise redevient un terrain libre
      const x = Q.cite !== null && S.cites[Q.cite]; if (!x || x.id !== S.cites.length - 1) return "Il ne reste aucun terrain libre sur ton île"; retirerBandits(S, x); }
    const r = commencerRuee(S); if (r) return r; const c = chezMoi(S); S.elanFin = 0; Object.assign(c.niv, { ...RECIT.apres, scierie: 8, carriere: 7, mine: 7, ferme: 12, entrepot: 8 });
    finirSeries(S); S.discipline = null; c.tech = ["fronde", "colonisation"]; c.unites.epeiste = 40; c.unites.transport = VOY.navires.transport; S.savoir = 3; S.stats.milices = 0; for (const q of RES) c.res[q] = capaciteDe(c); ouvrirLarge(S, false); S.large.vu = true;
    if (S.recit.etape) { if (!S.cites[S.recit.cite]?.pnj) return "Il ne reste aucun terrain libre sur ton île"; Object.assign(S.recit, neufRecit(), { etape: 1, cite: S.recit.cite, attend: true }); } else commencerRecit(S); suivreDiscipline(S); return null;
  }

  // ---------- Parties enregistrées avant le temple et les dieux ----------
  function nouvellesRecherches(S, c) { // parties d'avant l'académie de Grepolis : chaque étude devient son équivalente
    if (S.avantTest && c.joueur && c.niv.academie === 25) { c.niv.academie = B.academie.max; c.tech = [...R.rechercheTest]; c.etude = null; c.file = c.file.filter(f => f.b !== "academie"); return; }
    const A = D.anciennesRecherches; c.tech = [...new Set(c.tech.map(t => A[t]).filter(Boolean))]; if (c.tech.includes("colonisation")) c.tech.push("conquete");
    if (c.etude) { const id = A[c.etude.id]; if (id && !c.tech.includes(id)) c.etude.id = id; else c.etude = null; }
  }
  function nouvelleCarte(S) { // parties d'avant l'arc d'îles : chaque capitale reçoit son île, rien n'est perdu
    const avant = S.cites.map(c => c.ile), maisons = attribuer(MAISON_ANCIENNE), MERES = { 10: 7, 11: 4 }; S.maisons = maisons.iles; S.carte = 2; S.signets = [];
    S.cites.forEach((c, id) => {
      if (id < D.cites.length && !c.terrain) Object.assign(c, capitale(maisons.places[id]));
      else if (MERES[id] && !c.terrain) { Object.assign(c, capitale(maisons.places[MERES[id]], 1)); c.maison = MERES[id]; } // Stygia et Délios n'avaient pas d'île : villes d'un autre rival
      else c.ile += 10; // ville fondée sur une île des divinités
    });
    const nom = k => MERES[k] ? String(MERES[k]) : k; if (S.concours) {
      for (const q of [...CONCOURS, "victoire", "bonus"]) for (const k in MERES) if (S.concours[q][k] !== undefined) { S.concours[q][MERES[k]] = (S.concours[q][MERES[k]] || 0) + S.concours[q][k]; delete S.concours[q][k]; }
      for (const p of S.concours.podiums) for (const q of CONCOURS) p[q].forEach(x => { x.k = nom(x.k); });
      const N = neufMonuments(); S.monuments.forEach((m, i) => Object.assign(m, { ile: N[i].ile })); if (S.monuments[1].tenant !== null) S.monuments[1].tenant = nom(S.monuments[1].tenant);
    }
    const tenus = S.villages.filter(v => v.conquis), mes = S.cites.filter(c => c.joueur), rang = v => v.ile === mes[0]?.ile ? 0 : mes.some(c => c.ile === v.ile) ? 1 : 2; S.villages = neufsVillages();
    const L = [...S.villages].sort((a, b) => rang(a) - rang(b)); tenus.forEach((v, i) => Object.assign(L[i], { conquis: true, niv: v.niv, pret: v.pret }));
    for (const m of S.trajets) if (m.unites && ["attaque", "renfort"].includes(m.genre) && (m.vers[0] === "v" || (m.vers[0] !== "m" && avant[m.de] === avant[+m.vers]))) Object.assign(m, { genre: "retour", butin: null }); // partis à pied : ils rentrent
  }
  function replacer(S) { // les emplacements peuvent bouger d'une version à l'autre : chacun retrouve sa place sur l'île
    for (const c of S.cites) { const t = c.terrain && TERRAINS[+c.terrain.slice(1)]; if (t && t.ile === c.ile) { c.dx = t.dx; c.dy = t.dy; } }
    S.villages.forEach((v, i) => { v.dx = D.villages[i].dx; v.dy = D.villages[i].dy; });
  }
  function moderniser(S) {
    if (S.carte !== 2) nouvelleCarte(S); replacer(S);
    if (!S.concours) { // parties d'avant les îles des divinités : trois rivaux de plus, un peu grandis s'ils arrivent tard
      S.concours = neufConcours(S.t); S.monuments = neufMonuments();
      for (let id = S.cites.length; id < D.cites.length; id++) S.cites.push(creerCite({ ...D.cites[id], ...capitale(+Object.keys(S.maisons).find(i => S.maisons[i] === String(id))), force: Math.min(14, D.cites[id].force + Math.floor(S.t / 259200)) }, id, S.t));
    }
    if (!S.quetes) { // parties d'avant les six voies : tout ce qui est déjà accompli se réclame aussitôt
      const mes = S.cites.filter(c => c.joueur), somme2 = f => mes.reduce((s, c) => s + f(c), 0); S.quetes = {}; delete S.objectif;
      S.savoir = S.avantTest ? R.savoirTest : 0; S.stats.etudes ??= somme2(c => c.tech.length);
      S.stats.chantiers ??= somme2(c => Object.values(c.niv).reduce((s, n) => s + n, 0));
    }
    if (!(S.series >= 2)) { // parties d'avant « Lancer la production » : ses étapes ont été retirées des autres séries
      const Q = S.quetes, pris = [Q.s_marche, Math.min(Q.s_port || 0, Q.s_muraille || 0, Q.s_cachette || 0), Q.s_academie, Q.s_temple], i = pris.findIndex(n => !n); S.series = 2;
      const fini = S.avantTest && !S.aZero; for (const [id, n] of Object.entries({ s_marche: 2, s_port: 1, s_muraille: 1, s_cachette: 1, s_academie: 1, s_temple: 1 })) if (Q[id]) Q[id] = Math.max(0, Q[id] - n);
      delete Q.s_caserne; Q.s_production = i < 0 ? pris.length : i; if (fini) finirSeries(S);
    }
    if (S.series === 2) { // parties d'avant « La discipline d'abord » : l'académie commencée continue après les deux scènes ajoutées
      const Q = S.quetes; S.series = 3; if (Q.s_academie) Q.s_academie = Math.min(serieD.etapes.length, Q.s_academie + 2);
    }
    if (S.series === 3) { // parties d'avant « Ruée vers l'argent ! » : elle remplace la série de la Grotte et reprend les étapes de production des autres
      const Q = S.quetes, p = Q.s_port || 0, m = Q.s_muraille || 0, g = Q.s_cachette || 0, t = Q.s_temple || 0; S.series = 4; delete Q.s_cachette;
      if (S.avantTest && !S.aZero) { const a = Q.s_academie; finirSeries(S); Q.s_academie = a; }
      else for (const [id, n] of Object.entries({ s_argent: +(p >= 2 && m >= 2 && g >= 2), s_port: p >= 6 ? 4 : 0, s_muraille: +(m >= 3), s_temple: Math.max(t - 1, +(p >= 5)) })) if (n || Q[id]) Q[id] = n; // étape déjà payée ailleurs : passée
    }
    if (S.series === 4) { // parties d'avant « Le regard des dieux » : académie 2 et 3 ne font plus qu'une étape. Un temple déjà fêté ne relance pas les rites.
      const Q = S.quetes, t = Q.s_temple; S.series = 5; if (t) Q.s_temple = S.avantTest && !S.aZero ? serieT.etapes.length : Math.min(serieT.etapes.length, t - 1);
    }
    if (S.series === 5) { S.series = 6; if (S.avantTest && !S.aZero) S.quetes[serieE.id] = serieE.etapes.length; } // parties d'avant « La cachette pirate » : la série s'ouvre si « Ruée vers l'argent ! » est finie
    if (S.oracle?.deb !== undefined) S.oracle = { t: S.oracle.deb }; delete S.batailles; // Oracle d'avant : une zone observée en direct
    S.cachette ??= null; S.rites ??= null; S.voyage ??= null; S.faveur ||= {}; S.fureur ??= S.avantTest ? R.fureurMax : 0;
    if (S.magie !== 2) { // sorts d'avant les chiffres de Grepolis : ceux qui étaient en cours s'arrêtent
      for (const c of S.cites) c.sorts = []; for (const m of S.trajets) delete m.sorts;
      for (const q of S.rapports) { delete q.sortsAtt; delete q.sortsDef; if (q.sort) q.sort = null; }
      if (S.avantTest) for (const d in D.dieux) S.faveur[d] = R.faveur.max; S.magie = 2;
    }
    for (const c of S.cites) {
      if (c.niv.temple === undefined) c.niv.temple = c.joueur ? (S.avantTest && c.niv.conseil === B.conseil.max ? B.temple.max : 0) : Math.floor((c.force || 0) * D.planIA.temple);
      if (c.dieu === undefined) { c.dieu = c.joueur ? null : D.cites[c.id].dieu || null; if (S.avantTest) for (const d in D.dieux) S.faveur[d] = R.faveur.max; }
      c.sorts ||= []; c.faveur ||= 0; c.fureur ||= 0;
      if (S.academie !== 1) nouvellesRecherches(S, c);
    }
    S.academie = 1; S.recit ||= neufRecit(); S.bonus ||= neufBonus(); S.inventaire ||= neufInventaire(); for (const c of S.cites) { c.effets ||= []; c.ames ||= {}; }
    S.villages.forEach((v, i) => { if (v.humeur === undefined) S.villages[i] = { ...neufVillage(S.t), ...v }; }); // villages d'avant l'humeur : conquêtes, niveaux et repos gardés
    ancienRecit(S);
    if (!S.pirates) { S.pirates = neufsPirates(S.graine, S.t);  if (S.avantTest) ouvrirRepaires(S); }
    if (S.pirates.v !== 2) { S.pirates.v = 2; S.pirates.cites = []; S.pirates.repaires = Math.max(P.repaires.premier * 3600, S.t + 3600); if (S.avantTest) ouvrirRepaires(S); } // avant le trio : trois repaires semblables
    if (!S.marchand) { S.marchand = neufMarchand(S.graine); S.large = null; if (ports(S).length) ouvrirLarge(S, false); else for (const b of S.pirates.bateaux) if (b.cible !== null && S.cites[b.cible]?.joueur) b.cible = null; }
    if (S.tuto === undefined) { // parties d'avant le tutoriel : proposé seulement si rien n'a vraiment commencé
      const c = chezMoi(S); S.tuto = null; S.elanFin = 0; if (!S.avantTest && c && !c.niv.caserne && !S.villages.some(v => v.conquis) && S.cites.filter(x => x.joueur).length === 1) commencerTuto(S, c);
    }
    if (S.brouillard === undefined) ancienBrouillard(S);
    if (!S.culture) { S.culture = neufCulture(); ajusterCulture(S); if (S.avantTest && !S.aZero) S.culture.combat = K.test; } // partie d'avant la culture : elle garde toutes ses villes
    if (!S.titres) Object.assign(S, neufInfluence()); // partie d'avant les zones d'influence : ses titres sont donnés à la première avancée du temps
    suivreDiscipline(S); return S;
  }

  // ---------- Nouvelle partie ----------
  const DEPARTS = D.iles.map((l, i) => i).filter(i => D.iles[i].genre === "depart"), MAISON_ANCIENNE = 5; // île donnée aux parties d'avant
  const capitale = (ile, k = 0) => { const t = TERRAINS.filter(t => t.ile === ile)[k]; return { ile, dx: t.dx, dy: t.dy, terrain: t.id }; };
  function attribuer(chez) { // une île de départ par joueur : la tienne, puis les rivaux du plus faible au plus fort en s'éloignant de toi
    const centre = i => ({ ile: i, dx: 0, dy: 0 }), L = DEPARTS.filter(i => i !== chez).sort((a, b) => distance(centre(a), centre(chez)) - distance(centre(b), centre(chez)));
    const places = { 0: chez }; D.cites.map((d, id) => [d.force, id]).slice(1).sort((a, b) => a[0] - b[0] || a[1] - b[1]).forEach(([, id], i) => { places[id] = L[i]; });
    return { places, iles: Object.fromEntries(Object.entries(places).map(([id, i]) => [i, id === "0" ? "moi" : id])) };
  }
  const neufVillage = t => ({ pret: t, humeur: 100, humeurT: t, recu: 0, recuJ: 0, dev: 0, taux: D.village.echange.taux, tauxT: t });
  const neufsVillages = () => D.villages.map((v, i) => ({ id: "v" + i, nom: v.nom, ile: v.ile, dx: v.dx, dy: v.dy, niv: v.niv, garde: clone(v.garde), conquis: false, ...neufVillage(0) }));
  function creerCite(d, id, t = 0) {
    const f = d.force || 0, niv = {};
    for (const b in B) niv[b] = d.joueur ? 0 : Math.min(B[b].max, Math.floor(f * D.planIA[b]));
    if (d.joueur) Object.assign(niv, { conseil: 1, scierie: 1, carriere: 1, mine: 1, ferme: 1, entrepot: 1 });
    else for (const b of ["conseil", "scierie", "carriere", "mine", "ferme", "entrepot"]) niv[b] = Math.max(1, niv[b]);
    const c = { id, nom: d.nom, ile: d.ile, dx: d.dx, dy: d.dy, terrain: d.terrain, joueur: !!d.joueur, profil: d.profil, force: f, niv, tech: [], etude: null, file: [], forme: [], unites: {}, coffre: 150 * f, miliceFin: null, dieu: d.dieu || null, faveur: 0, fureur: 0, sorts: [], effets: [], ames: {}, pense: t + 300 + id * 97 };
    const q = d.joueur ? 400 : capacite(niv.entrepot) * 0.4; c.res = { b: q, p: q, a: q };
    if (f) { c.unites = { epeiste: 5 * f, archer: f > 3 ? 4 * f : 0, hoplite: f > 4 ? 3 * f : 0 };
      if (d.profil === "marine") c.unites.bireme = Math.floor(f / 3); }
    return c;
  }
  function nouvelle(difficulte = "equilibre", graine = Date.now() | 0) {
    const S = { v: 1, magie: 2, academie: 1, fureur: 0, or: 0, adminFin: 0, negociantFin: 0, messages: [], notes: "", signets: [], t: 0, graine, difficulte, vitesse: R.vitesseDepart, compteur: 0, signal: 0, savoir: 0, quetes: {}, series: 6, rites: null, voyage: null, discipline: null, cachette: null, faveur: {}, trajets: [], rapports: [], stats: { victoires: 0 }, bonus: neufBonus(), inventaire: neufInventaire(), culture: neufCulture(), protection: R.protectionHeures * 3600, active: 0 };
    S.carte = 2; const { places, iles } = attribuer(DEPARTS[Math.floor(alea(S) * DEPARTS.length)]); S.maisons = iles;
    S.cites = D.cites.map((d, id) => creerCite({ ...d, ...capitale(places[id]) }, id)); S.concours = neufConcours(0); S.brouillard = R.brouillard.jours * 86400; S.monuments = neufMonuments(); S.villages = neufsVillages(); S.pirates = neufsPirates(S.graine, 0); S.recit = neufRecit(); S.large = null; S.marchand = neufMarchand(S.graine); Object.assign(S, neufInfluence()); commencerTuto(S);
    return S;
  }

  return { influence, zoneEn, titresDe, pouvoir, pouvoirs, ligue, gardesDe, refusVent, pretVent, refusOracle, pretOracle, ilesOracle, observer, capaciteGrotte, espionEnRoute, etatEspion, commencerEspion, flotteVue, colosseSur, refusColosse, placerColosse, coalitionsPour, refusCoalition, rejoindreCoalition, refusGuerre, declarerGuerre, essaiRoi, GRANDES, seuilCulture, niveauCulture, niveauRequis, enCulture, prixMarche, prixFestival, dureeMarche, dureeFestival, refusMarche, refusFestival, defiler, feter, totalAmes, maxAmes, refusAmes, ressusciter, planAmes, ressusciterTout, assautTest, divine, brume, cachee, but, dureeConvoi, leverBrouillard, etatBonus, refusBonus, prendreBonus, tirage, rangeables, prixCase, ouvrirCase, ranger, renfortHeure, renfortTotal, renfortLoge, productionObjets, faveurObjets, loyal, heuresObjet, refusObjet, utiliserObjet, jeterObjet, objetsCombat, murDe, effacerRapports, commencerRuee, commencerTemple, commencerPort, toucherVoyage, guideActif, sortRite, sortPrete, manqueBat, elan, etatDiscipline, assiege, relancerDiscipline, commencerTuto, etatTuto, suivreTuto, accelererTuto, passerTuto, aiderTuto, tutoActif, risqueRevolte, partNiveau, tempsEtude, conclure, refusOffre, maxOffre, renvoyerMarchand, appelerMarchand, saluerMarchand, rangVille, exigeColon, requisUnite, etatRecit, suivreRecit, ouvrirRecit, commencerBandits, pronostic, but, enMer, abordable, rejoindre, positionPirate, capPirate, transportsRequis, parLaMer, aMoi, troupesSiege, leverSiege, garnisonHades, defensePirates, partPillee, equipagePirate, ouvrirRepaires, appelerPirates, offreTribut, capaciteDe, forceTech, allure, sait, coutUnite, bonusIle, maitre, marcheOccupe, dureeConvoi, rangs, offrirFaveur, enGarnison, troupesHades, quitterHades, terrainLibre, terrainOuvert, proprietaire, maitres, TERRAINS, CONCOURS, RES, adminActif, placesFile, activerAdmin, negociantActif, activerNegociant, acheterOr, detailPop, coutChantier, protege, miliciens, pointsCite, classement, coutBat, popBat, tempsBat, capacite, popFerme, popMax, popLibre, popUtilisee, prodNiveau, production, cachetteProtege, tempsUnite, peutPayer, prochainNiveau, manque,
    refusBatiment, construire, annulerConstruction, verrouUnite, maxRecrues, limiteRecrues, recruter, annulerFormation, armee, refusRecherche, etudier, leverMilice, echanger, tauxMarche, capaciteMarche, deposerArgent,
    combattre, simuler, bonusCombat, bonusHeros, attaqueParType, somme, terre, mer, places, popTerre, popABord, lieu, position, distance, dureeTrajet, refusTrajet, envoyer, rappeler, refusEspion, espionner, ravitailler,
    heure, estNuit, jour, tribut, refusTribut, refusUnites, offreUnites, demanderUnites, resteVillage, developper, paireVillage, refusTroc, troquer, humeur, tauxVillage, recuVillage, donnerVillages, mesurer, seriesEnCours, bilanSeries, encaisserSerie, quetesEnCours, queteFaite, encaisserQuete, bilanQuetes, faveur, prodFaveur, fureur, donnerFureur, sortsCombat, assautVers, bonusSoif, bonusTribut, bonusMeute, pertesDieu, choisirDieu, ciblesSort, refusSort, lancerSort, moderniser, prochain, avancer, nouvelle, villeTest, remettreAZero, remettreMondeAZero, remplir };
})(typeof DONNEES !== "undefined" ? DONNEES : require("./donnees.js"));
if (typeof module !== "undefined") module.exports = Moteur;
