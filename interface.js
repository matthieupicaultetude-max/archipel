// ============================================================
// INTERFACE : lit la partie S, affiche, et appelle les actions du moteur.
// ============================================================
{
const D = DONNEES, M = Moteur, G = Dessins, U = D.unites, B = D.batiments, CLE = "archipel-partie-v1";
const $ = s => document.querySelector(s), ic = Scene.icone;
let S, vue = "cite", ouvert = null, courante = 0, form = {}, rapportOuvert = null, pointeur = false, avisFin = 0, chantiers = false, liste = "", titreFen = "", pause = false, cercle = null, nuage = null, modif = 0;

const nb = n => Math.floor(n).toLocaleString("fr-FR");
const ech = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const de = n => /^[aeiouyhéèêœ]/i.test(n) ? "d'" + n : "de " + n;
const duree = s => { s = Math.max(0, Math.ceil(s)); if (s >= 172800) return `${Math.floor(s / 86400)} j ${Math.floor(s % 86400 / 3600)} h`; const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? `${h} h ${String(m).padStart(2, "0")}` : m ? `${m} min` : `${s} s`; };
const moment = t => `Jour ${M.jour(t)}, ${String(Math.floor(M.heure(t))).padStart(2, "0")} h ${String(Math.floor(M.heure(t) * 60 % 60)).padStart(2, "0")}`;
const cite = () => S.cites[courante];
const val = (id, d = "") => ech(form[id] ?? d);
const num = id => Math.max(0, parseInt(form[id], 10) || 0);
const champ = (id, nom, d = "") => `<input id="${id}" inputmode="numeric" autocomplete="off" aria-label="${ech(nom)}" placeholder="0" value="${val(id, d)}">`;
const btn = (act, txt, refus, cl = "") => `<button class="btn ${cl}" data-act="${act}" ${refus ? "disabled" : ""}>${txt}</button>`;
const cout = (c, k, temps) => `<div class="cout">${k.map((v, i) => v ? `<span class="${c.res[M.RES[i]] < v ? "non" : ""}">${ic(M.RES[i])}${nb(v)}</span>` : "").join("")}${temps ? `<span>${ic("temps")}${dureeFine(temps)}</span>` : ""}</div>`;
const plur = (u, n) => n > 1 ? U[u].pluriel || U[u].nom.replace(/^\S+/, "$&s") : U[u].nom;
const compte = us => Object.entries(us || {}).filter(([, n]) => n > 0);
function avis(t) { $("#avis").textContent = t; avisFin = Date.now() + 3200; }

// Remplace le HTML seulement s'il a changé, sans perdre le champ en cours de saisie.
function poser(sel, html) {
  const e = $(sel); if (e._h === html) return;
  if (pointeur && e.contains(pointeur)) return;
  const a = document.activeElement, id = a && e.contains(a) ? a.id : "", act = a && e.contains(a) ? a.dataset?.act : "", c = id && a.selectionStart, haut = e.scrollTop, defile = [...e.querySelectorAll("[data-defile]")].map(x => [x.dataset.defile, x.scrollTop]);
  e.innerHTML = html; e._h = html; e.scrollTop = haut; for (const [k, y] of defile) if (y) { const x = e.querySelector(`[data-defile="${CSS.escape(k)}"]`); if (x) x.scrollTop = y; }
  const n = id ? document.getElementById(id) : act ? e.querySelector(`[data-act="${CSS.escape(act)}"]`) : null;
  if (n) { n.focus({ preventScroll: true }); if (id && n.setSelectionRange) try { n.setSelectionRange(c, c); } catch {} }
}

// ---------- Habillage : images de images/interface/, posées au pixel près ----------
// Les positions sont celles des planches d'origine ; --k agrandit l'ensemble selon l'écran.
for (const n in INTERFACE) document.documentElement.style.setProperty("--g-" + n, `url("${new URL(Scene.url(`interface/${n}.webp`), location.href)}")`);
const PREFS = { son: true, volEffets: 70, volAmbiance: 25, volVoix: 80, nomsCarte: false, zones: true, echelle: 1, menu: innerWidth >= 900, effets: true, ...(() => { try { return JSON.parse(localStorage.getItem("archipel-prefs")) || {}; } catch { return {}; } })() };
const reglerSons = () => Sons.regler({ actif: PREFS.son, effets: PREFS.volEffets / 100, ambiance: PREFS.volAmbiance / 100, voix: PREFS.volVoix / 100 }); reglerSons();
const garderPrefs = () => { reglerSons(); try { localStorage.setItem("archipel-prefs", JSON.stringify(PREFS)); } catch {} };
const boite = (x, y, w, h) => `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
const g = (n, x, y, plus = "") => { const [w, h] = INTERFACE[n]; return `<i class="g" style="${boite(x, y, w, h)};background-image:var(--g-${n})" ${plus}></i>`; };
const pic = n => `<i class="pic" style="width:${INTERFACE[n][0]}px;height:${INTERFACE[n][1]}px;background-image:var(--g-${n})"></i>`;
// Bouton dont le centre est en (x, y)
const rond = (act, titre, x, y, dedans, { fond = "disque", survol = "disque2", actif = false } = {}) => { const [w, h] = INTERFACE[fond]; return `<button class="r" data-act="${act}" data-bulle="${ech(titre)}" aria-label="${ech(titre)}" ${actif ? 'aria-current="true"' : ""} style="${boite(x - w / 2, y - h / 2, w, h)};--a:var(--g-${fond});--b:var(--g-${survol})">${dedans ? pic(dedans) : ""}</button>`; };
const txt = (x, y, w, h, t, cl = "") => `<span class="t ${cl}" style="${boite(x, y, w, h)}">${t}</span>`;

const UNITE_CARTE = 20, coord = p => ({ x: 400 + Math.floor(p.x / UNITE_CARTE), y: 400 + Math.floor(p.y / UNITE_CARTE) });
const ici = () => coord(vue === "carte" ? Scene.centre() : Scene.place(cite()));
const mesTrajets = f => S.trajets.filter(m => S.cites[m.de].joueur && f(m));
const assauts = () => S.trajets.filter(m => !S.cites[m.de].joueur && !m.vent && m.genre === "attaque" && M.aMoi(M.but(S, m)));
const sieges = () => S.cites.filter(x => x.siege), troupesDe = us => compte(us).map(([u, n]) => `${nb(n)} ${plur(u, n)}`).join(", ");
const raidsPirates = () => S.pirates.bateaux.filter(b => b.enRoute && b.cible !== null && S.cites[b.cible].joueur);
const nonLus = l => (l || []).filter(r => !r.lu).length;
const dureeFine = s => s >= 60 && s < 3600 && Math.round(s) % 60 ? `${Math.floor(Math.round(s) / 60)} min ${String(Math.round(s) % 60).padStart(2, "0")}` : duree(s); // avec les secondes sous une heure
const minuterie = (deb, fin) => `<time data-deb="${deb}" data-fin="${fin}"></time>`;
const avancee = e => e.fait ? 100 : Math.max(0, Math.min(99, Math.floor(e.v / e.but * 100)));

function dessinerBarre() {
  const c = cite(), cap = M.capaciteDe(c), mes = S.cites.filter(x => x.joueur), page = ouvert?.page;
  // Outils
  const nPrets = S.villages.filter(v => v.conquis && v.pret <= S.t && mes.some(x => x.ile === v.ile)).length, nTroupes = mesTrajets(m => ["attaque", "renfort", "retour", "espion"].includes(m.genre)).length, pir = raidsPirates().length, a = assauts().length + pir;
  const nObjets = S.inventaire.objets.length, cadeau = BON.etat().pret && !M.guideActif(S);
  const outil = (i, act, titre, image, n, cl = "") => `<button class="outil ${cl}" data-act="${act}" data-bulle="${ech(titre)}" aria-label="${ech(titre)}" style="left:${i}px">${pic(image)}${n === undefined ? "" : `<b>${n}</b>`}</button>`;
  poser("#h-outils", outil(0, "page:notes", "Bloc-notes", "i_notes") + outil(29, cadeau ? "page:bonus" : "page:inventaire", cadeau ? "Bonus du jour à prendre" : `Inventaire : ${nObjets} objet${nObjets > 1 ? "s" : ""}`, "i_bourse", nObjets, cadeau ? "cadeau" : "") + outil(58, nPrets ? "page:villages" : "page:travaux", nPrets ? `Vue d'ensemble : ${nPrets} ${nPrets > 1 ? "villages prêts" : "village prêt"} à donner` : "Vue d'ensemble : bâtiments, armée et villages", "i_oeil", nPrets || undefined)
    + g("volute", 92, 0) + outil(112, "ouvrir:agora", "Agora : culture et simulateur de combat", "case_vide", undefined, "nu") + outil(141, "page:armee", `Formations en cours : ${c.forme.length}`, "i_casque", c.forme.length)
    + outil(170, "page:mouvements:troupes", a ? `${pir ? "Attaque ou raid pirate" : "Attaque ennemie"} en route (${a})` : `Mouvements de troupes : ${nTroupes}`, "i_epee", nTroupes + a, a ? "alerte" : "") + outil(199, "page:mouvements:convois", "Convois de ressources", "i_commerce", mesTrajets(m => ["convoi", "offrande", "troc"].includes(m.genre)).length)
    + outil(228, "page:mouvements:conquetes", sieges().length ? `Siège en cours : ${ech(sieges()[0].nom)}` : "Navires de colons en route", "i_conquete", mesTrajets(m => m.unites?.colon > 0 && ["attaque", "fondation"].includes(m.genre)).length + sieges().length) + g("volute", 260, 0, 'data-miroir'));
  // Nom de la ville et effets en cours
  const effets = [];
  if (S.t < S.protection) effets.push(["e_paix", "Protection des débutants : aucune attaque ennemie", S.protection]);
  if (c.miliceFin) effets.push(["e_milice", `Milice levée : ${c.unites.milice} hommes, production divisée par deux`, c.miliceFin]);
  if (c.etude) effets.push(["e_etude", `Étude en cours : ${D.recherches[c.etude.id].nom}`, c.etude.fin]);
  if (M.elan(S, c)) effets.push([signeElan, BONUS_TUTO, S.elanFin]);
  for (const s of c.sorts) effets.push([G.sort(s.id), `${D.sorts[s.id].nom} : ${D.sorts[s.id].texte}`, s.fin]);
  effets.push(...BON.effets(c));
  const seul = mes.length < 2 ? "disabled" : "", fl = (act, nom, x, n) => `<button class="r" data-act="${act}" aria-label="${nom}" ${act === "liste:villes" ? "" : seul} style="${boite(x, 4, 16, 24)};--a:var(--g-${n});--b:var(--g-${n}2);--c:var(--g-${n}3)"></button>`;
  poser("#h-nom", (PREFS.effets ? g("ville_nom", 0, 0) : `<i class="g coupe" style="${boite(0, 0, 206, 29)};background-image:var(--g-ville_nom)"></i>`) + g("ornement", 56, PREFS.effets ? 55 : 28) + fl("voisine:-1", "Ville précédente", 4, "fl_g") + fl("liste:villes", "Choisir une ville", 169, "fl_b") + fl("voisine:1", "Ville suivante", 186, "fl_d")
    + `<button class="nomville" data-act="vue:cite" data-bulle="Entrer dans la ville">${ech(c.nom)}</button>` + (PREFS.effets ? `<div class="effets">${effets.map(e => `<span data-bulle="${ech(e[1])}" data-fin="${e[2]}">${e[0][0] === "<" ? e[0] : pic(e[0])}</span>`).join("")}</div>` : "")
    + `<button class="r" data-act="pref:effets" aria-label="${PREFS.effets ? "Masquer" : "Afficher"} les effets en cours" style="${boite(94, PREFS.effets ? 57 : 30, 19, 14)};--a:var(--g-chevron_${PREFS.effets ? "haut" : "bas"});--b:var(--g-chevron_${PREFS.effets ? "haut" : "bas"}2)"></button>`
    + (liste === "villes" ? `<div class="liste" style="left:18px;top:29px;width:170px">${mes.map(x => `<button data-act="diriger:${x.id}" ${x === c ? 'aria-current="true"' : ""}>${ech(x.nom)}</button>`).join("")}</div>` : ""));
  // Ressources
  const res = (i, image, v, k, bulle, act) => `<button class="ress ${k > .99 ? "plein" : ""}" data-act="${act}" data-bulle="${ech(bulle)}" style="--i:${i}"><i class="arc" style="--v:${(k * 100).toFixed(0)}%"></i>${pic(image)}<b class="${v >= 1000 ? "long" : ""}">${nb(v)}</b></button>`;
  const libre = M.popLibre(S, c), max = M.popMax(c);
  poser("#h-res", M.RES.map((r, i) => res(i, ["i_bois", "i_pierre", "i_argent"][i], c.res[r], Math.min(1, c.res[r] / cap), `${D.ressources[r]} : ${nb(c.res[r])} sur ${nb(cap)}\n+${nb(M.production(S, c, r))} par heure`, "ouvrir:" + ["scierie", "carriere", "mine"][i])).join("") + res(3, "i_pop", libre, Math.max(0, libre / max), `Population libre : ${nb(libre)} sur ${nb(max)}`, "ouvrir:ferme").replace(" plein", ""));
}

function dessinerGauche() {
  const c = cite(), p = ici(), L = M.classement(S), moi = L.find(x => x.moi), loin = Scene.zoom() < .6, h = Math.floor(M.heure(S.t)), mn = Math.floor(M.heure(S.t) * 60 % 60), page = ouvert?.page, admin = M.adminActif(S);
  const val2 = (id, v) => `<input id="${id}" inputmode="numeric" maxlength="3" autocomplete="off" aria-label="Coordonnée ${id === "co-x" ? "X" : "Y"}" value="${ech(form[id] ?? v)}">`;
  const CONS = [["administrateur", "Administrateur"], ["negociant", "Négociant"], ["pretresse", "Prêtresse"], ["commandant", "Commandant"], ["capitaine", "Capitaine"]];
  poser("#h-gauche", `<i class="g mur" style="${boite(0, 33, 138, 129)}"></i>` + g("rond_5", 0, 4) + g("coordonnees", 0, 91) + g("rideau", 0, 117)
    + rond("monde", "Carte du monde", 18.5, 39.5, "i_monde", { fond: vue === "carte" && loin ? "disque2" : "disque" }) + rond("ile", "Vue de l'île", 51, 22, "i_ile", { fond: vue === "carte" && !loin ? "disque2" : "disque" }) + rond("vue:cite", "Vue de la ville", 86.5, 22, "i_ville", { fond: vue === "cite" ? "disque2" : "disque" }) + rond("viser", "Centrer sur ma ville", 118.5, 39.5, "i_vers_ville")
    + rond(vue === "cite" ? "marteau" : "pref:nomsCarte", vue === "cite" ? (chantiers ? "Masquer les constructions" : "Afficher les constructions") : PREFS.nomsCarte ? "Masquer les noms" : "Afficher les noms", 69, 50, "i_roue", { fond: "petit", survol: "petit2" })
    + txt(66, 69, 31, 14, `${Math.floor(p.x / 100)}${Math.floor(p.y / 100)}`, "or") + `<span class="bulleur" data-bulle="Zone de la carte" style="${boite(42, 60, 56, 30)}"></span>`
    + rond("signet", "Enregistrer ce lieu", 18, 109, "i_drapeau") + `<div class="coord">${val2("co-x", p.x)}${val2("co-y", p.y)}<button class="r" data-act="liste:lieux" aria-label="Lieux enregistrés" style="${boite(54, 2, 13, 14)};--a:var(--g-fl_b);--b:var(--g-fl_b2)"></button></div>` + rond("aller", "Aller à ces coordonnées", 117, 109, "i_aller")
    + rond("page:rang", "Tes points", 37, 144, "", { fond: "embleme", survol: "embleme2" }) + txt(53, 137, 56, 14, nb(moi.points), "or petit")
    + g("bande", 0, 162) + txt(0, 164, 138, 18, `${String(h).padStart(2, "0")}:${String(mn).padStart(2, "0")} &nbsp;Jour ${M.jour(S.t)}`, "heure") + g("bande", 0, 186)
    + (reel() ? `<div class="vit reel" data-bulle="Une heure de jeu dure une heure, même quand le jeu est fermé"><span>${pause ? "Partie figée" : "Temps réel"}</span></div>` : `<div class="vit" role="group" aria-label="Vitesse du temps">${D.reglages.vitesses.map(v => `<button data-act="vitesse:${v}" aria-pressed="${S.vitesse === v}" data-bulle="${v ? `Vitesse ×${v}` : "Pause"}" aria-label="${v ? `Vitesse ×${v}` : "Pause"}">${v ? "×" + v : "II"}</button>`).join("")}<button data-act="saut" data-bulle="Avancer jusqu'au prochain événement" aria-label="Avancer jusqu'au prochain événement">▶I</button></div>`)
    + g("bande_portraits", 0, 210) + CONS.map(([k, nom], i) => `<button class="portrait ${k === "administrateur" && admin || k === "negociant" && M.negociantActif(S) ? "actif" : ""}" data-act="page:conseillers" data-bulle="${nom}${k === "administrateur" && admin ? " : actif" : ""}" aria-label="${nom}" style="${boite(1 + i * 28, 214, 25, 25)};--a:var(--g-p_${k})"></button>`).join("")
    + (liste === "lieux" ? `<div class="liste" style="left:30px;top:119px;width:150px">${S.cites.filter(x => x.joueur).map(x => { const q = coord(Scene.place(x)); return `<button data-act="allera:${q.x}:${q.y}">${ech(x.nom)} <small>${q.x} | ${q.y}</small></button>`; }).join("")}${(S.signets || []).map((q, i) => `<span><button data-act="allera:${q.x}:${q.y}">${ech(q.nom)} <small>${q.x} | ${q.y}</small></button><button class="x" data-act="oublier:${i}" aria-label="Oublier ce lieu">×</button></span>`).join("")}</div>` : ""));
  const rap = nonLus(S.rapports), mes = nonLus(S.messages), E = [["page:messages", "Messages" + (mes ? ` (${mes})` : ""), "i_message", mes], ["page:rapports", "Rapports" + (rap ? ` (${rap})` : ""), "i_rapport", rap], ["page:bientot:alliance", "Alliance", "i_alliance"], ["page:bientot:forum_alliance", "Forum d'alliance", "i_forum_alliance"], ["ouvrir:olympe", "Olympus", "i_olympe"], ["page:influence", "Influence", "i_drapeau"], ["page:rang", `Rang (${L.indexOf(moi) + 1})`, "i_rang"], ["page:profil", "Profil", "i_profil"], ["page:bientot:inviter", "Inviter des amis", "i_inviter"], ["page:bientot:forum", "Forum", "i_forum"]];
  poser("#h-menu", (PREFS.menu ? `<nav aria-label="Menu">${E.map(([act, nom, i, n]) => `<button class="entree ${n ? "neuf" : ""} ${i === "i_forum_alliance" ? "gris" : ""}" data-act="${act}"><i class="disque">${pic(i)}</i>${ech(nom)}</button>`).join("")}</nav>` : "")
    + `<div class="piedmenu">${g("menu_pied", 0, 0)}${g("lierre_menu", 114, -34)}<button class="r" data-act="pref:menu" aria-label="${PREFS.menu ? "Replier" : "Déplier"} le menu" style="${boite(60, 7, 19, 14)};--a:var(--g-chevron_${PREFS.menu ? "haut" : "bas"});--b:var(--g-chevron_${PREFS.menu ? "haut" : "bas"}2)"></button></div>`);
}

function dessinerDroite() {
  const c = cite(), T = compte(c.unites), n = T.reduce((s, [, k]) => s + k, 0), h0 = T.length ? Math.ceil(T.length / 3) * 49 + 5 : 0, h = (debout() || couche()) && h0 > innerHeight / echelle() - (debout() ? 84 : 0) - 372 - 92 ? 0 : h0; // sur téléphone, seulement si la place suffit
  poser("#h-droite", `<i class="g mur2" style="${boite(4, 126, 136, 125)}"></i>` + g("or_cadre", -40, 3) + g("i_or", 12, 13) + txt(56, 22, 68, 22, nb(S.or || 0), "or grand") + `<button class="acheter" data-act="page:or" style="${boite(9, 64, 127, 23)}">Acheter de l'or</button>`
    + g("lierre_d", 90, 176) + g("anneau", -3, 125) + (c.dieu ? `<button class="medaillon" data-act="temple:dieu" data-bulle="${D.dieux[c.dieu]} : ouvrir le temple" aria-label="Dieux" style="${boite(32, 141, 76, 86)}">${G.dieu(c.dieu, "rond")}</button>` : `<button class="r" data-act="temple:dieu" data-bulle="${c.niv.temple ? "Aucun dieu vénéré : en choisir un" : "Construis le temple pour vénérer un dieu"}" aria-label="Dieux" style="${boite(31, 140, 78, 88)};--a:var(--g-meduse);--b:var(--g-meduse)"></button>`)
    + g("bras_g", 1, 95) + g("bras_d", 77, 95) + rond("page:reglages", "Réglages", 19.5, 126, "i_reglages") + rond("pref:son", PREFS.son ? "Couper le son" : "Activer le son", 48.5, 109, PREFS.son ? "i_son" : "i_muet", { fond: "petit", survol: "petit2" }) + rond("page:aide", "Aide", 91, 109, "i_aide", { fond: "petit", survol: "petit2" }) + rond("quitter", "Enregistrer et mettre en pause", 121, 126, "i_quitter")
    + g("faveur", 34, 211) + rond("temple:sorts", c.dieu ? `Lancer un sort. Faveur : ${nb(M.faveur(S, c))} sur ${D.reglages.faveur.max}, +${nb(M.prodFaveur(S, c))} par heure` : "Sorts et faveur divine", 54, 230, "i_eclair") + (c.dieu ? txt(71, 222, 36, 16, nb(M.faveur(S, c)), "or petit") : "")
    + g("socle_heros", -1, 251) + `<button class="r cadre" data-act="page:bientot:heros" data-bulle="Héros" aria-label="Héros" style="${boite(6, 257, 26, 24)};--a:var(--g-couronne);--b:var(--g-couronne)"></button><button class="btn heros" data-act="page:bientot:heros" style="${boite(36, 256, 102, 26)}">Héros</button>`
    + g("socle_pieces", 0, 292) + `<span class="jeton rouge" data-bulle="Cités pillées" style="left:7px;top:298px"></span>${txt(24, 298, 42, 15, nb(S.stats.victoires), "or droite petit")}<span class="jeton bleu" data-bulle="Recherches étudiées dans cette ville" style="left:80px;top:298px"></span>${txt(96, 298, 40, 15, nb(c.tech.length), "or droite petit")}`
    + (h ? `<div class="armee-ville" style="height:${h}px">${Object.keys(U).filter(u => c.unites[u] > 0).map(u => `<button class="vign" data-act="troupe:${u}" data-fiche="armee:${u}" aria-label="${nb(c.unites[u])} ${plur(u, c.unites[u])}">${G.portrait(u)}<b>${nb(c.unites[u])}</b></button>`).join("")}</div>` : "") + g("pied", -1, 343 + h) + g("socle_troupes", -1, 318) + `<button class="troupes-ville" data-act="page:armee" data-bulle="Troupes dans la ville" style="${boite(32, 322, 84, 17)}">${pic("i_troupes")}<b>${nb(n)}</b></button>`);
}

function dessinerBas() {
  const c = cite(), L = [...M.seriesEnCours(S), ...M.quetesEnCours(S)].filter(e => e.q), n = L.filter(e => e.fait).length + (M.etatRecit(S)?.fait ? 1 : 0), tete = L.sort((a, b) => avancee(b) - avancee(a))[0], bv = M.bilanQuetes(S), bt = M.bilanQuetes(S, w => !w.port), bs = M.bilanSeries(S), b = { faites: bv.faites + bs.faites, total: bv.total + bs.total }, pretes = `${n} récompense${n > 1 ? "s" : ""} à recevoir`;
  poser("#h-quete", g("quete_socle", 4, 57) + `<button class="quete" data-act="page:quete" data-bulle="${ech(n ? pretes : tete ? `Quêtes et trophées : ${b.faites} sur ${b.total}, dont ${bt.faites} trophée${bt.faites > 1 ? "s" : ""} sur ${bt.total}\nBientôt finie : ${queteV(tete.q).nom}, ${avancee(tete)} %` : "Toutes les quêtes sont accomplies")}" aria-label="Quêtes">${g("quete", -1, 0)}${tete || n ? g(n ? "quete_signe" : "quete_signe2", 29, -4) : ""}</button>` + txt(6, 59, 58, 11, `${b.faites} / ${b.total}`, "blanc") + rond("page:quete", n ? pretes : "Voir les quêtes", 35, 87, "", { fond: "quete_coffre", survol: "quete_coffre", actif: n > 0 }) + (n ? `<b class="pastille" style="left:49px;top:92px">${n}</b>` : "")
    + `<button class="savoir-ville" data-act="ouvrir:academie" data-bulle="Points de savoir : ${nb(S.savoir)}\nUn par trophée et par quête du marchand ou des pirates. À l'académie, chacun paie une recherche à la place des ressources.">${G.savoir()}<b>${nb(S.savoir)}</b></button>`
    + ((n || !S.queteVue) && !M.guideActif(S) ? g("fleche", 78, 52, 'data-fleche') : ""));
  const ouvertes = vue === "cite" && chantiers, W = Math.min(655, Math.floor(innerWidth / echelle())), places = M.placesFile(S, c), adm = M.adminActif(S), R = D.reglages.administrateur, finSlots = adm ? W - 150 : Math.round(W * .49), x0 = 92, pas = Math.min(105, (finSlots - x0) / Math.max(places, c.file.length));
  const cases = Array.from({ length: Math.max(places, c.file.length) }, (_, i) => { const f = c.file[i], x = Math.round(x0 + pas * (i + .5) - 20); return f
    ? `<div class="chantier suivi" style="left:${x}px"><button data-act="ouvrir:${f.b}" data-bulle="${B[f.b].nom}, niveau ${f.n}" aria-label="${B[f.b].nom}, niveau ${f.n}"><img src="${Scene.url(`icones/bat_${f.b}.webp`)}" alt=""><b>${f.n}</b></button><button class="annuler" data-act="annuler:${i}" data-bulle="Annuler et récupérer les ressources" aria-label="Annuler ${B[f.b].nom}">×</button>${i ? `<small>${duree(f.fin - f.deb)}</small>` : `${minuterie(f.deb, f.fin)}<i class="jauge"><i class="rempli"></i></i>`}</div>`
    : `<button class="libre" data-act="ouvrir:conseil" data-bulle="Emplacement libre" aria-label="Emplacement libre : choisir un bâtiment" style="left:${x}px"></button>`; }).join("");
  poser("#h-file", `<div style="width:${W}px"><i class="fond"></i>${g("file_g", 0, 0)}${g("file_d", W - 278, 0)}${W < 572 ? g("file_g", 0, 0, 'data-coupe') : ""}`
    + `<button class="r" data-act="marteau" data-bulle="${ouvertes ? "Fermer les constructions" : "Constructions possibles"}" aria-label="Constructions possibles" aria-pressed="${ouvertes}" style="${boite(21, 17, 58, 58)};--a:var(--g-marteau${ouvertes ? 2 : ""});--b:var(--g-marteau2)"></button>${cases}${g("file_trait", finSlots + 2, 17)}`
    + `<div class="admin" style="left:${finSlots + 8}px;right:22px">${adm ? `<button class="tete-admin" data-act="page:conseillers" data-bulle="Administrateur actif"></button><p>Encore<br><b>${minuterie(0, S.adminFin)}</b></p>` : `<button class="tete-admin" data-act="page:conseillers" data-bulle="Administrateur"></button><div><p>Activez l'administrateur pendant ${R.jours} jours et débloquez ${D.reglages.fileAdministrateur} emplacements</p><button class="btn" data-act="activer">Activer pour ${R.or} <i class="piece"></i></button></div>`}</div></div>`);
}
// Téléphone tenu debout, ou couché
const debout = () => innerWidth < 900 && innerHeight > innerWidth, couche = () => innerHeight < 500 && innerWidth > innerHeight && innerWidth < 1100;
function echelle() { // l'écran de référence fait 1383 x 696
  const w = innerWidth, h = innerHeight; return (debout() ? Math.max(.6, w / 440) : couche() ? Math.max(.6, Math.min(w / 860, h / 400)) : Math.max(.6, Math.min(w / 1383, h / 696, 1.7))) * PREFS.echelle;
}
function versVille(v) { // les ressources d'un village vont à une ville de son île : la première, si celle qu'on dirige est ailleurs
  const L = villesDe(v); if (cite().ile === v.ile || !L.length) return; courante = L[0].id; avis(`Tu diriges maintenant ${L[0].nom}, sur la même île que ${v.nom}`);
}
function degager(l) { // place pour le cercle de boutons, entre les colonnes de l'interface
  const z = echelle(), w = innerWidth, h = innerHeight; Scene.degager(l, debout() ? [118 * z, 485 * z, 186 * z, h - 300 * z] : couche() ? [240 * z, 195 * z, w - (M.guideActif(S) ? 440 : 250) * z, 200 * z] : [505 * z, 250 * z, w - 260 * z, h - 215 * z]);
}
function cadrer() { const i = $("#ihm"), z = echelle(); i.style.zoom = z; document.documentElement.style.setProperty("--ech", z); i.classList.toggle("etroit", debout()); i.classList.toggle("couche", couche()); i.classList.toggle("encercle", !!cercle); i.classList.toggle("guide-t", M.guideActif(S)); document.documentElement.style.setProperty("--rc", couche() ? .8 : 1); }
function temps() {
  document.querySelectorAll("time[data-fin]").forEach(e => {
    const t = duree(e.dataset.fin - S.t); if (e.textContent !== t) e.textContent = t;
    const b = e.closest(".suivi")?.querySelector(".rempli"); if (b) b.style.width = Math.min(100, Math.max(0, (S.t - e.dataset.deb) / (e.dataset.fin - e.dataset.deb) * 100)) + "%";
  });
}

// ---------- Infobulles, sons, déplacement des fenêtres ----------
addEventListener("pointerover", e => {
  const b = e.target.closest?.("[data-bulle],[data-fiche]"); if (!b || e.pointerType === "touch" || !matchMedia("(hover: hover)").matches) { $("#bulle").hidden = true; return; } bulle(b);
});
function bulle(b) {
  const z = $("#bulle");
  z.classList.toggle("riche", !!b.dataset.fiche); if (b.dataset.fiche) z.innerHTML = (/^(jour|objet):/.test(b.dataset.fiche) ? BON : F).fiche(b.dataset.fiche); else z.textContent = b.dataset.bulle + (b.dataset.fin ? `\nEncore ${duree(b.dataset.fin - S.t)}` : ""); z.hidden = false;
  const r = b.getBoundingClientRect(), w = z.offsetWidth, h = z.offsetHeight; z.style.left = Math.max(4, Math.min(innerWidth - w - 4, r.left + r.width / 2 - w / 2)) + "px"; z.style.top = (r.bottom + h + 10 > innerHeight ? Math.max(4, r.top - h - 6) : r.bottom + 6) + "px";
}
// Au doigt, un appui long montre l'infobulle ; le clic qui suit est ignoré
let appui = 0, appuiLong = false, depart = null;
const lacher = () => { clearTimeout(appui); depart = null; };
addEventListener("pointerdown", e => {
  lacher(); $("#bulle").hidden = true; appuiLong = false; if (e.pointerType !== "touch" || !e.isPrimary) return;
  const b = e.target.closest?.("[data-bulle],[data-fiche]"); if (!b) return; depart = [e.clientX, e.clientY];
  appui = setTimeout(() => { if (!b.isConnected) return; appuiLong = true; bulle(b); }, 480);
});
addEventListener("pointermove", e => { if (depart && Math.hypot(e.clientX - depart[0], e.clientY - depart[1]) > 8) lacher(); });
for (const t of ["pointerup", "pointercancel"]) addEventListener(t, lacher);
addEventListener("contextmenu", e => { if (appuiLong || e.pointerType === "touch") e.preventDefault(); });
document.addEventListener("click", e => { if (appuiLong) { appuiLong = false; e.stopPropagation(); e.preventDefault(); } }, true);
// Sons des événements : un seul à la fois, le plus important. Une autre partie chargée ne déclenche rien.
const SON_MESSAGE = { travaux: "chantier", troupes: "troupes", etude: "etude", convoi: "arrivee", offrande: "arrivee", assaut: "alerte", pirates: "pirates", recit: "recit", marchand: "arrivee", revolte: "alerte", siege: "alerte", quete: "quete", tuto: "quete", titre: "recit" };
let dernierMessage, dernierRapport, partieSonnee, dernierSon = 0;
function sonnerEvenements() {
  const m = S.messages?.[0], r = S.rapports[0], neuve = partieSonnee !== S, L = [];
  if (r && r.id !== dernierRapport && !r.lu) L.push(r.genre === "combat" ? (r.bon ? "victoire" : "defaite") : r.genre === "pillage" ? "pirates" : r.genre === "soutien" ? "troupes" : r.genre === "commerce" ? "arrivee" : "message");
  if (m && m.id !== dernierMessage) L.push(SON_MESSAGE[m.genre] || "message");
  dernierMessage = m?.id; dernierRapport = r?.id; partieSonnee = S;
  if (neuve || !L.length || Date.now() - dernierSon < 1500) return; dernierSon = Date.now(); Sons.jouer(L[0]);
}
const sonnerRevolte = () => { dernierSon = Date.now(); Sons.jouer("alerte"); };
const sonnerAlerte = () => { const m = S.messages[0]; dernierSon = Date.now(); Sons.jouer(m?.genre === "pirates" && S.t - m.t < 120 ? "pirates" : "alerte"); };
// Son d'un bouton quand l'action aboutit ; les autres ont le son des fenêtres ou un simple clic
const SON_ACTION = { construire: "construire", remise: "construire", annuler: "annuler", annulerForme: "annuler", etudier: "etudier", milice: "milice", echanger: "pieces", deposer: "pieces", achatOr: "pieces", activer: "pieces", negociant: "pieces", troquer: "convoi", conclure: "pieces", marchand: "b_port", renvoyer: "voile", appelerMarchand: "voile",
  defiler: "marche", feter: "pieces", villeC: "onglet", culture: "b_agora", convoi: "convoi", offrande: "convoi", espionner: "espion", fonder: "voile", quitterHades: "marche", rappeler: "marche", developper: "convoi", simulation: "bataille", vue: "voyage", monde: "voyage", ile: "voyage", voisine: "voyage", diriger: "voyage", villeV: "voyage", voirile: "voyage", voirterre: "voyage", viser: "voyage", allera: "voyage", aller: "voyage",
  bascule: "coche", objetSimu: "coche", sort: "coche", sortAttaque: "coche", marteau: "coche", pref: "coche", taille: "coche", choisir: "onglet", onglet: "onglet", ov: "onglet", temple: "onglet", max: "cran", pas: "cran", zoom: "cran", village: "village", remplir: "recolte", donnerVillages: "renfort", ecouter: "", ecouterVoix: "", redire: "", suiteTuto: "onglet", accelererTuto: "renfort", passerTuto: "fermer", reprendreTuto: "onglet", essaiTuto: "onglet" };
const REPOND = ["lancer", "essayer", "simuler", "inserer"]; // leur texte n'est pas toujours un refus
function sonnerAction(a, p, r, deja, avant) {
  if (Sons.joues !== deja || a === "ecouter") return; if (typeof r === "string" && !REPOND.includes(a)) return Sons.jouer("refus");
  if (a === "recruter" || a === "troupe") return Sons.jouer(a === "troupe" ? "onglet" : U[p[0]].mer ? "navire" : "recruter"); if (a === "envoyer") return Sons.jouer("marche");
  if (a === "ouvrir") return Sons.jouer(B[p[0]] || p[0] === "agora" ? "b_" + p[0] : "b_ile"); if (a === "voirvillage") return Sons.jouer("village");
  Sons.jouer(SON_ACTION[a] || (!ouvert === !avant ? ouvert === avant ? "clic" : "onglet" : ouvert ? "ouvrir" : "fermer"));
}
let prise = null, posFen = null;
addEventListener("pointerdown", e => { const t = e.target.closest?.("#fen-titre"); if (!t || debout() || couche() || e.target.closest("button")) return; const r = $("#fen").getBoundingClientRect(); prise = [e.clientX - r.left, e.clientY - r.top]; t.setPointerCapture(e.pointerId); });
addEventListener("pointermove", e => { if (!prise) return; const k = echelle(); posFen = [Math.max(-200, Math.min(innerWidth / k - 80, (e.clientX - prise[0]) / k)), Math.max(0, Math.min(innerHeight / k - 50, (e.clientY - prise[1]) / k))]; placerFen(); });
for (const t of ["pointerup", "pointercancel"]) addEventListener(t, () => { prise = null; });
function placerFen() { const f = $("#fen"); f.style.left = posFen ? posFen[0] + "px" : ""; f.style.top = posFen ? posFen[1] + "px" : ""; f.style.maxHeight = posFen ? `calc(100% - ${Math.round(posFen[1]) + 8}px)` : ""; f.classList.toggle("deplacee", !!posFen); }

// ---------- Fenêtres propres à l'interface ----------
// Briques communes à toutes ces pages : cadre à bandeau bleu (bloc), ligne « intitulé : valeur » (lgs), ligne illustrée (rangB). Styles : pages.css.
const bloc = (titre, corps, pied = "", cl = "", droite = "") => `<section class="boite-r bloc ${cl}">${titre ? `<header><b>${titre}</b>${droite ? `<span>${droite}</span>` : ""}</header>` : ""}<div class="corps-b">${corps}</div>${pied ? `<footer>${pied}</footer>` : ""}</section>`;
const lgs = L => L.filter(Boolean).map(([a, b, cl = ""]) => `<div class="lg ${cl}"><span>${a}</span><b>${b}</b></div>`).join("");
const imB = f => `<img src="${Scene.url(f)}" alt="">`, vide = t => `<p class="vide-b">${t}</p>`;
const rangB = ({ im, nom, sous = "", etat = "", bouton = "", cl = "", jauge }) => `<div class="rang-b ${cl}"><i class="im-b">${im}</i><div><b>${nom}</b>${sous ? `<small>${sous}</small>` : ""}</div><span class="etat-b">${etat}</span><span>${bouton}</span>${jauge ? `<i class="jauge"><i class="rempli"></i></i>` : ""}</div>`;
// Onglets posés dans la barre de titre, comme ceux des bâtiments
const PAGES_LIEES = [[["travaux", "Bâtiments"], ["armee", "Armée"], ["villages", "Villages"]], [["profil", "Profil"], ["rang", "Classement"]], [["or", "Or"], ["conseillers", "Conseillers"]], [["reglages", "Jeu"], ["essais", "Partie"], ["sons", "Sons"]]];
const GENRES_M = [["troupes", "Troupes"], ["convois", "Convois"], ["conquetes", "Conquêtes"]];
function ongletsPage() {
  const p = ouvert.page, o = (act, nom, ici) => `<button data-act="${act}" ${ici ? 'aria-current="page"' : ""}>${nom}</button>`;
  if (p === "quete") { const a = n => n ? ` <em class="compte-t">${n}</em>` : ""; return o("onglet:quete", "Quêtes" + a(pretsQ()), !ouvert.x) + o("onglet:quete:salle", "Accomplissements" + a(pretsT()), ouvert.x === "salle"); }
  if (p === "influence") return INFL.onglets(); if (p === "mouvements") return GENRES_M.map(([k, n]) => o("onglet:mouvements:" + k, n, ouvert.x === k)).join("");
  return (PAGES_LIEES.find(G => G.some(([k]) => k === p)) || []).map(([k, n]) => o("onglet:" + k, n, k === p)).join("");
}
const NOMS_TRAJET = { attaque: "Attaque", retour: "Retour", espion: "Espion vers", renfort: "Renfort vers", convoi: "Convoi vers", offrande: "Offrande pour", troc: "Échange avec", fondation: "Colons vers", illusion: "Illusion vers" };
const IM_TRAJET = { attaque: "i_epee", retour: "i_vers_ville", espion: "i_oeil", renfort: "i_casque", convoi: "i_commerce", offrande: "i_olympe", troc: "i_commerce", fondation: "i_conquete", illusion: "i_eclair" };
function pageMouvements(genre) {
  const F = { troupes: m => ["attaque", "renfort", "retour", "espion", "illusion"].includes(m.genre), convois: m => ["convoi", "offrande", "troc"].includes(m.genre), conquetes: m => m.unites?.colon > 0 && ["attaque", "fondation"].includes(m.genre) }[genre];
  const ligne = (m, ennemi) => { const v = M.but(S, m), sorts = ennemi ? m.sortsDef : m.sorts;
    const sous = [!ennemi && m.unites ? compte(m.unites).map(([u, n]) => `${nb(n)} ${plur(u, n)}`).join(", ") : "", sorts?.length ? `Sorts : ${sorts.map(s => D.sorts[s].nom).join(", ")}` : "", ennemi ? INFL.navires(m).replace(/^<br>/, "") : m.vent ? "Portée par Éole, invisible" : "", m.res ? M.RES.filter(r => m.res[r]).map(r => `${nb(m.res[r])} ${D.ressources[r].toLowerCase()}`).join(", ") : ""].filter(Boolean).join("<br>");
    return rangB({ im: pic(ennemi ? "i_epee" : IM_TRAJET[m.genre] || "i_epee"), nom: ennemi ? `${ech(m.depuis?.nom || S.cites[m.de].nom)} attaque${m.depuis ? "nt" : ""} ${ech(v.nom)}` : `${NOMS_TRAJET[m.genre]} ${ech(["attaque", "retour"].includes(m.genre) ? de(v.nom) : v.nom)}`, sous, etat: minuterie(m.dep, m.arr), jauge: 1, cl: "suivi" + (ennemi ? " alerte" : ""),
      bouton: !ennemi && ["attaque", "renfort", "fondation"].includes(m.genre) ? btn("rappeler:" + m.id, "Rappeler", 0, "sec") : ennemi && Object.values(D.sorts).some(x => x.dieu === cite().dieu && x.cible.includes("assaut")) ? btn("temple:sorts", "Lancer un sort", 0, "sec") : "" }); };
  const contre = genre === "troupes" ? [...raidsPirates().map(lignePirate), ...assauts().map(m => ligne(m, 1))] : [], moi = [...(genre === "convois" ? [] : sieges().map(ligneSiege)), ...mesTrajets(F).map(m => ligne(m))];
  return (contre.length ? bloc("Contre tes cités", contre.join(""), "", "", contre.length) : "") + bloc({ troupes: "Tes troupes en route", convois: "Tes convois en route", conquetes: "Tes navires de colons et tes sièges" }[genre], moi.join("") || vide({ troupes: "Aucune troupe en déplacement. Choisis une cible sur la carte pour lancer une attaque.", convois: "Aucun convoi en route. Il faut un marché, et une deuxième cité ou un village avec qui échanger.", conquetes: "Aucun navire de colons en route. Il se construit au port, après l'étude « Navire de colonisation »." }[genre]), "", "", moi.length || "");
}
const ligneSiege = x => rangB({ im: pic("i_conquete"), nom: `Siège ${ech(de(x.nom))}`, sous: troupesDe(M.troupesSiege(x)), etat: minuterie(x.siege.debut, x.siege.fin), bouton: btn("voirSiege:" + x.id, "Voir", 0, "sec"), jauge: 1, cl: "suivi" });
const lignePirate = b => rangB({ im: imB("carte/drapeau_pirate.webp"), nom: `Pirates vers ${ech(S.cites[b.cible].nom)}`, sous: `${ech(b.nom)}, niveau ${b.niv}`, etat: minuterie(b.dep, b.arr), bouton: btn("voirpirate:" + b.id, "Voir", 0, "sec"), jauge: 1, cl: "suivi alerte" });
const TRIO = D.reglages.pirates.repaires.trio;
const cale = x => M.RES.reduce((s, r) => s + Math.floor(x.cale[r]), 0);
const butinTexte = n => `${nb(n)} ${n > 1 ? "ressources" : "ressource"} à bord`;
const IM_TRIO = { avantposte: "avantposte_pirate", garde: "garde_pirate", ile: "repaire_pirate" };
const pagePirates = () => { const Q = S.pirates, N = Q.bateaux.filter(b => !b.recit).sort((a, b) => cale(b) - cale(a));
  return bloc("Cités pirates", Q.cites.map(x => rangB({ im: imB(`carte/${IM_TRIO[x.type]}_jour.webp`), cl: "mer-b", nom: ech(x.nom), sous: `Difficulté ${TRIO[x.type].force}${x.tombe ? ", garnison battue" : ""}`, etat: `${nb(cale(x))}<small>ressources</small>`, bouton: btn("voirpirate:" + x.id, "Voir", 0, "sec") })).join("") || vide("Aucune cité pirate en ce moment."), "", "", Q.cites.length ? `Disparaissent dans ${minuterie(0, Q.cites[0].fin)}` : `Dans ${minuterie(0, Q.repaires)}`)
    + bloc("Bateaux en mer", N.map(b => rangB({ im: imB("carte/bateau_pirate_jour.webp"), cl: "mer-b", nom: ech(b.nom), sous: `Niveau ${b.niv}, ${butinTexte(cale(b))}`, etat: `<span class="${b.cible !== null && S.cites[b.cible].joueur ? "non" : ""}">${b.enRoute ? (b.cible !== null ? "vers " + ech(S.cites[b.cible].nom) : "en mer") : "à l'ancre"}</span>`, bouton: btn("voirpirate:" + b.id, "Voir", 0, "sec") })).join("") || vide("La mer est calme. D'autres viendront."), "", "", N.length || ""); };
const villagesProches = () => S.villages.filter(v => v.conquis || S.cites.some(c => c.joueur && c.ile === v.ile)); // les autres demandent d'abord une ville sur leur île
const villesDe = v => S.cites.filter(c => c.joueur && c.ile === v.ile);
const pageVillages = () => { const L = villagesProches().sort((a, b) => b.conquis - a.conquis || a.ile - b.ile), prets = L.filter(v => v.conquis && v.pret <= S.t && villesDe(v).length).length;
  return bloc("Villages de paysans", L.map(v => `<article class="ligne-v ${v.conquis ? "" : "libre-v"}"><i style="background-image:${F.imageV(v.conquis ? "fanion" : "fanion_rouge")}"></i><div><b>${ech(v.nom)}</b><small>Île ${D.iles[v.ile].nom}</small>${F.crans(v)}</div>${v.conquis ? F.jaugeH(v) : "<span></span>"}<span>${!v.conquis ? "à conquérir" : M.assiege(S, v) ? `<b class="non">encerclé</b>` : v.pret > S.t ? minuterie(S.t, v.pret) : `<b class="oui">prêt</b>`}</span>${btn("voirvillage:" + v.id, "Ouvrir", 0, "sec")}</article>`).join("") || vide("Aucun village à portée."), `<span class="petit">Un village conquis donne des ressources et des unités aux villes de son île.</span>`, "", prets ? `${prets} ${prets > 1 ? "prêts" : "prêt"}` : ""); };
const pageMessages = () => { const L = S.messages || [], n = nonLus(L); return bloc("Boîte de réception", L.map(m => `<button class="rang-b msg-b ${m.lu ? "" : "neuve"}" data-act="message:${m.id}"><i class="im-b">${RAP.imageM(m)}</i><div>${ech(m.texte)}</div><small>${moment(m.t)}</small></button>`).join("") || vide("Aucun message. Les fins de travaux, d'études et de formations s'afficheront ici."), "", "", L.length ? `${n ? `${n} ${n > 1 ? "nouveaux" : "nouveau"}, ` : ""}total : ${L.length}` : ""); };
const pageRang = () => bloc("Classement des joueurs", `<table class="table-b"><tr><th>Rang</th><th>Joueur</th><th>Cités</th><th>Points</th><th>Victoire</th></tr>${M.classement(S).map((l, i) => `<tr class="${l.moi ? "moi" : ""}"><td>${i < 3 ? `<i class="medaille m${i + 1}">${i + 1}</i>` : i + 1}</td><td><i class="puce-i" style="background:${Zones.couleur(l.moi ? "moi" : l.id)}"></i>${l.moi ? ech(Compte.session?.nom || "Toi") : `<button class="lien" data-act="voirile:${l.id}" data-bulle="Voir sa capitale sur la carte">Maître ${ech(de(l.nom))}</button>`}</td><td>${l.cites}</td><td>${nb(l.points)}</td><td>${nb(S.concours.victoire[l.moi ? "moi" : l.id] || 0)}</td></tr>`).join("")}</table>`, `<span class="petit">Points : bâtiments et troupes présentes en ville. Victoire : îles des divinités (Olympus) et titre de Roi (Influence).</span>`);
function pageProfil() {
  const L = M.classement(S), i = L.findIndex(x => x.moi), mes = S.cites.filter(c => c.joueur);
  return bloc(ech(Compte.session?.nom || "Ton empire"), `<div class="duo-b"><div>${lgs([["Rang", `${i + 1} sur ${L.length}`], ["Points", nb(L[i].points)], ["Points de victoire", nb(S.concours.victoire.moi || 0)], ["Difficulté", D.reglages.difficultes[S.difficulte].nom]])}</div><div>${lgs([["Villages conquis", `${S.villages.filter(v => v.conquis).length} sur ${villagesProches().length}`], ["Cités pillées", S.stats.victoires], ["Niveau culturel", M.niveauCulture(S)], ["Points de combat", nb(S.culture.combat)]])}</div></div>`, btn("culture", "Voir la culture", 0, "sec") + btn("page:influence", "Voir l'influence", 0, "sec"))
    + bloc("Tes cités", mes.map(c => rangB({ im: imB("icones/bat_conseil.webp"), nom: ech(c.nom), sous: `Île ${D.iles[c.ile].nom}, Sénat ${c.niv.conseil}`, etat: `${nb(M.pointsCite(S, c))}<small>points</small>`, bouton: c === cite() ? `<b class="oui">Dirigée</b>` : btn("diriger:" + c.id, "Diriger", 0, "sec") })).join(""), "", "", mes.length);
}
// ---------- Journal de quêtes : liste à groupes repliables à gauche, fiche de la quête choisie à droite ----------
const LES = { conseil: "le Sénat", scierie: "la scierie", carriere: "la carrière", mine: "la mine d'argent", ferme: "la ferme", entrepot: "l'entrepôt", caserne: "la caserne", muraille: "les remparts", academie: "l'académie", marche: "le marché", cachette: "la grotte", port: "le port", temple: "le temple" };
const GROUPES_Q = { capitaine: "Le capitaine", architecte: "L'architecte", pretresse: "La prêtresse", eclaireur: "L'éclaireur", marchand: "Le marchand phénicien", pirate: "Le roi des pirates", finies: "Quêtes terminées" }; // un groupe par personnage ; les accomplissements ont leur onglet, la salle des trophées
const PERSO_Q = { capitaine: "capitaine", pretresse: "pretresse", architecte: "architecte", eclaireur: "eclaireur", marchand: "marchand", pirate: "pirate" }; // portrait dans le titre du groupe
let choixQ = null, ficheQ = false, groupesQ = {}; // quête choisie ; fiche affichée (téléphone debout) ; groupes ouverts ou fermés par le joueur
const iconeB = b => `<img src="${Scene.url(`icones/bat_${b}.webp`)}" alt="">`;
const lotRes = (g, or, savoir) => [...M.RES.map((r, i) => [`<i class="pic" style="width:50px;height:50px;background-image:var(--g-g_${r})"></i>`, g[i], D.ressources[r]]), [G.savoir(), savoir, "Points de savoir, pour les recherches"], [`<i class="pic" style="width:40px;height:40px;background-image:var(--g-i_or)"></i>`, or, "Or"]];
// Quête d'une île encore dans le brouillard : elle ne dit pas laquelle
const queteV = q => q && F.voile() && /^ouvrir:m\d$/.test(q.voir) ? { ...q, nom: "Une île dans le brouillard", texte: "Cette quête se dévoilera quand le brouillard se lèvera sur les îles cachées.", dit: "Il y a une île là-bas, j'en suis sûr. Mais avec cette brume, impossible d'en dire plus." } : q;
function journal() { // toutes les quêtes sous une même forme, dans l'ordre de la liste
  const c = cite(), L = [], r = M.etatRecit(S);
  if (r) { const x = r.etape, g = x.cle === "conquete" ? RECIT.etapes[r.n - 1] : x, b = r.base, m = r.enRoute; L.push({ id: "recit", groupe: "eclaireur", nom: x.nom, suite: `${RECIT.nom}, étape ${r.i} sur ${r.n}`, qui: x.qui, voix: nomRecit(x.qui), replique: VOIX.includes(x.voix) ? x.voix : null, mots: [texteRecit(x.dit, r)], but: texteRecit(x.consigne, r), icone: x.cle === "navire" ? G.portrait("colon") : iconeB(x.cle === "troupe" ? "caserne" : "muraille"), e: r, sansJauge: x.cle !== "troupe",
    plus: m ? `<p class="note suivi">${m.genre === "retour" ? "Tes troupes rentrent" : "Tes troupes arrivent"} dans ${minuterie(m.dep, m.arr)}.</p>` : r.chantier && !r.fait ? `<p class="note suivi">Navire de colons en chantier${r.chantier.proch === null ? ", en attente" : ` : ${minuterie(r.chantier.proch - r.chantier.chaque, r.chantier.proch)}`}.</p>` : x.cle === "navire" && !r.fait ? conditionsColon(b) : x.cle === "conquete" && !b.unites.colon ? `<p class="note">Il n'y a plus de navire de colons à ${ech(b.nom)} : il en faut un autre.</p>` : x.cle === "conquete" && !r.fait ? transportsRecit(b) : "",
    lots: lotRes([g.gain, g.gain, g.gain], g.or, g.savoir), action: r.fait ? btn("suiteRecit", "Recevoir et continuer") : m || r.chantier && x.cle === "navire" ? "" : btn("etapeRecit", x.cle === "conquete" && (!b.unites.colon || manqueTransports(b)) ? "Aller au port" : x.cle === "navire" && !M.sait(b, "colonisation") ? "Aller à l'académie" : x.bouton) }); }
  const suivantes = {}; // par série terminée, celles qu'elle ouvre
  for (const e of M.seriesEnCours(S)) { const w = e.serie, x = B[w.bat], nom = w.nom || x.nom, qui = w.qui || "architecte", base = { id: w.id, qui, voix: D.personnages[qui], icone: iconeB(w.bat || "conseil") };
    if (e.verrou) { (suivantes[w.apres] ||= []).push(`<span>${w.id === "s_argent" || !x ? nom : x.nom}</span>`); continue; } // annoncée dans la fiche de la série qui l'ouvre
    if (!e.q) { L.push({ ...base, groupe: "finies", nom, suite: `${w.etapes.length} étapes sur ${w.etapes.length}`, finie: "Série accomplie", mots: [`« ${nom} » : toutes les étapes sont faites. Au suivant\u00a0!`] }); continue; }
    if (w === SERIE_E) { const s = M.etatEspion(S), r = s.cle !== "magot" && S.rapports.find(r => r.ref === "k" && r.genre === (s.cle === "espion" ? "espion" : "combat")), pret = s.c && (s.cle !== "espion" || s.c.coffre >= ESP.argent), m = s.enRoute; // « La cachette pirate »
      L.push({ ...base, groupe: qui, nom: e.q.nom, suite: `${nom}, étape ${e.i + 1} sur ${w.etapes.length}`, mots: e.fait ? e.q.reussi : [w.dit[e.i]], but: texteE(e.q.consigne), replique: voixE(e.i, e.fait), icone: s.cle === "pillage" ? `<img src="${Scene.url("carte/drapeau_pirate.webp")}" alt="">` : s.cle === "espion" ? `<img src="${Scene.url("recherches/espionnage.webp")}" alt="">` : iconeB("cachette"), e, sansJauge: s.cle !== "magot",
        plus: m ? `<p class="note suivi">${m.genre === "espion" ? "L'espion arrive" : m.genre === "retour" ? "Tes troupes rentrent" : "Tes troupes arrivent"} dans ${minuterie(m.dep, m.arr)}.</p>` : e.fait || !s.c ? "" : s.cle === "magot" && M.capaciteGrotte(s.c) < ESP.argent ? `<div class="conditions"><small>Pour garder ${nb(ESP.argent)} pièces :</small><span class="non">Grotte niveau ${Math.ceil(ESP.argent / ESP.parNiveau)}</span></div>` : !pret ? `<p class="note">Il n'y a plus assez d'argent dans la grotte : ${nb(Math.floor(s.c.coffre))} sur ${nb(ESP.argent)}.</p>` : "",
        lots: lotRes(e.q.gain, e.q.or, 0), action: e.fait ? btn("recevoirSerie:" + w.id, "Recevoir et continuer") + (r ? btn("voirRapport:" + r.id, "Lire le rapport", 0, "sec") : "") : m || !s.c ? "" : btn("etapeEspion", pret ? e.q.bouton : "Aller à la grotte") }); continue; }
    if (e.q.cle) { const s = M.etatDiscipline(S), t = p => texteScene(p, s), but = t(s.v ? e.q.consigne : e.q.attente); // scène jouée sur la carte
      L.push({ ...base, groupe: qui, nom: e.q.nom, suite: `${nom}, étape ${e.i + 1} sur ${w.etapes.length}`, mots: (!s.v ? [e.fait ? e.q.reussi[1] : "Je veux te parler de nos frondeurs, mais il me faut d'abord un village à défendre."] : e.fait ? e.q.reussi : e.q.dit || [w.dit[e.i]]).map(t), but, replique: s.v ? voixC(e.i, e.fait) : null, icone: G.portrait(e.q.cle === "siege" ? "epeiste" : "frondeur"), e, sansJauge: true,
        plus: s.enRoute ? `<p class="note suivi">${s.enRoute.genre === "retour" ? "Tes troupes rentrent" : "Tes troupes arrivent"} dans ${minuterie(s.enRoute.dep, s.enRoute.arr)}.</p>` : "", lots: [...(e.q.cle === "siege" ? [[G.portrait("frondeur"), D.discipline.frondeurs, "Frondeurs"]] : []), ...lotRes(e.q.gain, e.q.or, 0)], action: e.fait ? btn("recevoirSerie:" + w.id, "Recevoir et continuer") : s.enRoute ? "" : btn("etapeDiscipline", s.v ? e.q.bouton : "Voir les villages") }); continue; }
    L.push({ ...base, groupe: qui, replique: w.id === D.discipline.serie ? voixC(e.i, e.fait) : w.id === SERIE_T.id ? voixP(1 + e.i + (e.fait && !!w.fini[e.i])) : null, nom: e.q.nom, suite: `${nom}${nom.endsWith("!") ? " Étape" : ", étape"} ${e.i + 1} sur ${w.etapes.length}`, mots: [e.fait && finiQ(w, e.i) || w.dit[e.i]], but: e.q.niv === 1 ? `Construis ${LES[e.q.bat]}.` : `Améliore ${e.q.bats.map(b => LES[b]).join(", ").replace(/, ([^,]*)$/, " et $1")} au niveau ${e.q.niv}.`, icone: iconeB(e.q.bat), e, lots: lotRes(e.q.gain, e.q.or, 0),
      suivantes: e.i === w.etapes.length - 1 && (suivantes[w.id] ||= []), plus: e.q.bats.length > 1 ? `<div class="conditions">${e.q.bats.map((b, k) => `<span class="${e.q.niveaux[k] >= e.q.niv ? "oui" : "non"}">${B[b].nom} ${e.q.niv}</span>`).join("")}</div>` : !w.bat || c.niv[w.bat] ? "" : `<div class="conditions"><small>Pour construire ${LES[w.bat]} :</small>${Object.entries(x.requis).map(([b, n]) => `<span class="${c.niv[b] >= n ? "oui" : "non"}">${B[b].nom} ${n}</span>`).join("")}</div>`, action: e.fait ? btn("recevoirSerie:" + w.id, finiQ(w, e.i) ? w.bouton : "Recevoir la récompense") : btn("ouvrir:" + e.q.bat, "Y aller") }); }
  for (const e of M.quetesEnCours(S)) { if (!e.voie.port || e.verrou) continue; /* celles du port ne se montrent qu'une fois ouvertes */ const w = e.voie, q = queteV(e.q), n = w.quetes.length, base = { id: w.id, groupe: w.qui, qui: w.qui, voix: D.personnages[w.qui], icone: w.icone ? iconeB(w.icone.slice(4)) : iconeB("port") };
    if (!q) { L.push({ ...base, groupe: "finies", nom: w.nom, suite: `${n} quêtes sur ${n}`, finie: "Tout est accompli", mots: ["Tu as terminé toutes les quêtes de cette suite."] }); continue; }
    const [k, x] = q.but, voir = q.voir || "ouvrir:" + (k === "bat" ? x : U[x].lieu);
    L.push({ ...base, nom: q.nom, suite: `${w.nom}, quête ${e.i + 1} sur ${n}`, mots: [q.dit], but: q.texte, icone: k === "bat" ? iconeB(x) : k === "unite" ? G.portrait(x) : base.icone, e, lots: lotRes([q.gain, q.gain, q.gain], D.reglages.orParQuete, D.reglages.savoirParQuete), action: e.fait ? btn("recevoir:" + w.id, "Recevoir la récompense") : btn(voir, "Y aller") }); }
  return L.sort((a, b) => !!b.e?.fait - !!a.e?.fait); // à réclamer d'abord ; l'ordre reste le même pour les autres
}
const groupeOuvert = (k, L) => groupesQ[k] ?? k !== "finies"; // au départ, tout est ouvert sauf les quêtes terminées
function quetesOuvertes() { // le bouton du journal : montre d'abord ce qui se réclame
  const L = journal(), p = L.find(q => q.e?.fait), un = L.find(q => q.id === D.series[0].id && !q.finie); ficheQ = false; if (un && !choixQ) { choixQ = un.id; return; } // au sortir du tutoriel : la première série de l'architecte
  if (p && !L.find(q => q.id === choixQ)?.e?.fait) { choixQ = p.id; groupesQ[p.groupe] = true; }
}
const texteScene = (t, s) => ech(t.replace(/ ([!?:;])/g, "\u00a0$1").replace(/\{(\w+)\}/g, (_, k) => ({ village: s.v?.nom, soldats: D.discipline.soldats, frondeurs: D.discipline.frondeurs, garde: D.discipline.garde.frondeur })[k]));
const cleD = () => { const s = M.guideActif(S) ? null : M.etatDiscipline(S); return s?.v ? s.cle + (s.fait ? "f" : "") : ""; }; // ce que le capitaine a de nouveau à dire
const voirCapitaine = () => { choixQ = D.discipline.serie; ficheQ = true; groupesQ.capitaine = true; if (S.discipline) S.discipline.montre = cleD(); };
// « La cachette pirate » : la série de l'éclaireur (règles : etatEspion dans moteur.js). S.cachette.montre : dernière page ouverte d'elle-même.
const ESP = D.espionnage, SERIE_E = D.series.find(w => w.id === ESP.serie), texteE = t => ech(t.replace(/ ([!?:;])/g, "\u00a0$1").replace("{argent}", nb(ESP.argent))), voixE = (i, fait) => { const n = "E" + String(3 + 2 * i + !!fait).padStart(2, "0"); return VOIX.includes(n) ? n : null; };
const cleE = () => { const s = M.guideActif(S) ? null : M.etatEspion(S); return s?.v ? s.cle + (s.fait ? "f" : "") : ""; };
const voirEclaireur = () => { choixQ = SERIE_E.id; ficheQ = true; groupesQ.eclaireur = true; if (S.cachette) S.cachette.montre = cleE(); };
function rappelEclaireur() {
  const s = M.guideActif(S) ? null : M.etatEspion(S), m = s?.enRoute; if (!s?.v) return ""; const i = S.quetes[SERIE_E.id] || 0;
  return `<button class="${s.fait ? "prete" : ""}" data-act="eclaireur"><span class="buste">${portraitRecit("eclaireur")}</span><span><b class="court-r">${SERIE_E.nom} <small>${i + 1}/${SERIE_E.etapes.length}</small></b>${s.fait ? "Ton éclaireur veut te parler." : m ? `${m.genre === "espion" ? "L'espion arrive" : m.genre === "retour" ? "Tes troupes rentrent" : "Tes troupes arrivent"} dans ${minuterie(m.dep, m.arr)}` : texteE(SERIE_E.etapes[i].consigne) + (s.but > 1 ? ` (${nb(s.n)} / ${nb(s.but)})` : "")}</span></button>`;
}
function panneauCachette() {
  const x = S.cachette, s = M.etatEspion(S), c = cite(), m = s?.enRoute; if (!x || !s) return tete(ESP.nom, "Abandonnée", mot("Il n'y a plus rien ici."));
  const suivi = m ? `<div class="texte"><p class="suivi">${m.genre === "espion" ? "L'espion arrive" : m.genre === "retour" ? "Tes troupes rentrent" : "Tes troupes arrivent"} dans <b>${minuterie(m.dep, m.arr)}</b></p></div>` : "", r = s.cle === "espion" && M.refusEspion(S, c, "k", ESP.argent);
  return tete(x.nom, `Île ${D.iles[x.ile].nom}`, lgs([["Garnison", x.vu ? `<span class="oui">aucune</span>` : "inconnue"], ["Trésor", !x.vu ? "inconnu" : x.pris ? "emporté" : `<span class="cout">${listeRes({ b: 0, p: 0, a: ESP.argent })}</span>`]]) + suivi, s.fait || s.cle === "magot" ? btn("eclaireur", "Parler à l'éclaireur") : "")
    + (s.cle === "espion" && !x.vu && !m ? bloc("Espionnage", mot(`L'espion demande ${nb(ESP.argent)} pièces d'argent, prises dans ta grotte.`) + (r ? `<div class="texte"><p class="non">${r}</p></div>` : ""), btn("espionner:k", "Envoyer l'espion", r) + (c.coffre < ESP.argent ? btn("ouvrir:cachette", "Voir la Grotte", 0, "sec") : ""), "", `${nb(Math.floor(c.coffre))} argent`) : "")
    + (s.cle === "pillage" && !x.pris && !m ? attaqueB("k", "attaque") : "");
}
// La prêtresse se présente d'elle-même quand sa quête s'ouvre, puis quand le temple est debout. S.pretresse : dernière page ouverte ainsi.
const SERIE_T = D.series.find(w => w.bat === "temple"), voixP = n => { const v = "P" + String(n).padStart(2, "0"); return VOIX.includes(v) ? v : null; };
const cleP = () => { const e = !M.guideActif(S) && M.seriesEnCours(S).find(e => e.serie === SERIE_T); return !e?.q ? "" : SERIE_T.fini[e.i] && e.fait ? "temple" : e.i === 0 && !e.fait ? "debut" : ""; };
const voirPretresse = () => { choixQ = SERIE_T.id; ficheQ = true; groupesQ.pretresse = true; S.pretresse = cleP(); };
// Série du Port : la dernière récompense lance « Le prix de la mer », sauf dans une partie qui avait déjà un port. S.quaiVu : l'architecte l'a annoncé.
const SERIE_M = D.series.find(w => w.bat === "port"), finiQ = (w, i) => (w !== SERIE_M || S.large?.attend) && w.fini?.[i] || null;
const quaiPret = () => { const e = !M.guideActif(S) && S.large?.attend && M.seriesEnCours(S).find(e => e.serie === SERIE_M); return !!e?.q && e.fait && !!SERIE_M.fini[e.i]; };
const voirQuai = () => { choixQ = SERIE_M.id; ficheQ = true; groupesQ.architecte = true; S.quaiVu = true; };
const suivanteQ = w => { if (w === SERIE_E.id && cleE()) return voirEclaireur(); if (quaiPret() && !S.quaiVu) return voirQuai(); if (cleP() && S.pretresse !== cleP()) return voirPretresse(); if (cleD() && S.discipline.montre !== cleD()) return voirCapitaine(); if (cleE() && S.cachette.montre !== cleE()) return voirEclaireur(); if (journal().find(q => q.id === w)?.finie) { choixQ = null; quetesOuvertes(); } }; // série terminée : on passe à une autre quête
const jaugeQ = e => `<div class="jauge-q ${e.fait ? "pleine" : ""}"><i style="width:${avancee(e)}%"></i><b>${nb(Math.min(e.v, e.but))} / ${nb(e.but)}</b></div>`;
const signeQ = () => `<span class="signe-q" role="img" aria-label="Récompense à recevoir">${pic("quete_signe")}</span>`;
// Voix du capitaine : la réplique de la fiche affichée part une fois, va à son terme même si le journal se ferme, et laisse la place à la suivante. S.voixC : celles déjà entendues.
const SERIE_C = D.series.find(w => w.id === D.discipline.serie), voixC = (i, fait) => { const n = "C" + String(i < 2 ? 2 * i + 1 + !!fait : i + 3).padStart(2, "0"); return VOIX.includes(n) ? n : null; };
const nomVoixC = n => { const k = +n.slice(1), y = [...D.voyage.etapes, ...D.recit.etapes].find(x => x.voix === n); if (y) return `${n} ${y.nom}`; if (n[0] === "E") return `${n} ${SERIE_E.etapes[k - 3 >> 1].nom}${k % 2 ? "" : ", après"}`; if (n[0] === "P") return `${n} ${k < 4 ? SERIE_T.etapes[k > 1 ? 1 : 0][0] + (k === 3 ? ", après" : "") : D.rites.etapes[k - 4].nom}`; const x = SERIE_C.etapes[k < 5 ? k - 1 >> 1 : k - 3]; return `${n} ${x.nom || x[0]}${k === 2 || k === 4 ? ", après" : ""}`; };
let voixQ = null; // { S, n } : réplique en cours
function suivreVoixQ() {
  if (voixQ && voixQ.S !== S || M.guideActif(S)) voixQ = null;
  if (ouvert?.page === "quete" && !ouvert.x && (ficheQ || !debout())) { const n = queteVue(journal()).replique; if (n && !(S.voixC || []).includes(n)) voixQ = { S, n }; }
  return voixQ?.n;
}
const queteVue = L => L.find(x => x.id === choixQ) || L.find(x => groupeOuvert(x.groupe, L)) || L[0];
function pageQuete() {
  const L = journal(), prets = L.filter(q => q.e?.fait && q.id !== "recit" && !q.e.q.cle && !(q.e.serie && finiQ(q.e.serie, q.e.i))).length, q = queteVue(L);
  const rangee = x => `<button class="rang-q ${x.e?.fait ? "prete" : ""} ${x.finie ? "terne" : ""}" data-act="choisirQ:${x.id}" ${x === q ? 'aria-current="true"' : ""}><span class="buste">${x.groupe === "architecte" ? x.icone : portraitRecit(x.qui)}</span><span class="mots-q"><b>${x.nom}</b><small>${x.but || x.suite}</small>${x.e && !x.sansJauge ? jaugeQ(x.e) : ""}</span>${x.e?.fait || x.finie ? pic("q_fait") : ""}</button>`;
  const groupe = k => { const l = L.filter(x => x.groupe === k); if (!l.length) return ""; const o = groupeOuvert(k, L); return `<button class="groupe-q" data-act="groupeQ:${k}" aria-expanded="${o}"><i></i>${PERSO_Q[k] ? `<span class="buste">${portraitRecit(PERSO_Q[k])}</span>` : ""}${GROUPES_Q[k]}${o ? "" : ` (${l.length})`}${l.some(x => x.e?.fait) ? signeQ() : ""}</button>${o ? l.map(rangee).join("") : ""}`; };
  return `<div class="journal ${ficheQ ? "fiche" : ""}"><section class="liste-q"><header>Liste de quêtes<button data-act="ouvrir:academie" data-bulle="Points de savoir : ${nb(S.savoir)}\nUn par trophée et par quête du marchand ou des pirates. À l'académie, chacun paie une recherche à la place des ressources." aria-label="Points de savoir : ${nb(S.savoir)}. Ouvrir l'académie">${G.savoir()}${nb(S.savoir)}</button></header><div class="defile-q" data-defile="liste">${Object.keys(GROUPES_Q).map(groupe).join("")}</div>${prets > 1 ? `<footer>${btn("toutRecevoir", "Tout recevoir")}</footer>` : ""}</section>${ficheQuete(q)}</div>`;
}
function ficheQuete(q) {
  const titre = t => `<h4>${t}</h4>`, lots = (q.lots || []).filter(l => l[1]);
  return `<section class="fiche-q"><div data-defile="${q.id}-${ech(q.nom)}"><button class="btn sec retour-q" data-act="listeQ">Retour à la liste</button><h3>${q.nom}</h3><p class="suite-q">${q.suite}</p>
    <div class="recit-q"><span class="cadre-q">${pic("q_cadre")}<span class="buste">${portraitRecit(q.qui)}</span></span><div><small>${q.voix}${q.replique ? `<button class="redire" data-act="redire:${q.replique}" data-bulle="Réécouter" aria-label="Réécouter">${pic("i_son")}</button>` : ""}</small>${q.mots.map(m => `<p>${m}</p>`).join("")}</div></div>
    ${q.finie ? titre(q.finie) : ""}${q.but ? `${titre("Objectif")}<div class="but-q"><span class="buste">${q.icone}</span><div><p>${q.but}</p>${q.sansJauge ? "" : jaugeQ(q.e)}</div></div>${q.plus || ""}${q.suivantes?.length ? `<div class="conditions"><small>Ensuite :</small>${q.suivantes.join("")}</div>` : ""}` : ""}
    ${lots.length ? `${titre("Récompenses")}<div class="parchemin-q">${lots.map(([i, n, nom]) => `<span data-bulle="${nom}" aria-label="${nom} : ${nb(n)}">${i}<b>${nb(n)}</b></span>`).join("")}</div><p class="note">Les ressources vont à ${ech(cite().nom)}, même si l'entrepôt est plein.</p>` : ""}</div>${q.action ? `<div class="action-q">${q.action}</div>` : ""}</section>`;
}
// ---------- Accomplissements : la salle des trophées. Une niche par voie, dix trophées par voie (images : images/trophees, faites par outils/rendre_trophees.js) ----------
const VOIES_T = D.voies.filter(w => !w.port), RANGS_T = [["bronze", "Trophée de bronze"], ["argent", "Trophée d'argent"], ["or", "Trophée d'or"], ["laurier", "Trophée aux lauriers d'or"]], rangT = i => RANGS_T[Math.min(3, Math.floor(i / 3))]; // trois de bronze, trois d'argent, trois d'or, puis le chef-d'œuvre
let choixV = null, choixT = null, gagneT = null; // voie choisie ; trophée choisi (null : le prochain à gagner) ; { v, i, t } : celui qu'on vient de recevoir, pour sa mise en scène
const salleEnCours = () => M.quetesEnCours(S).filter(e => !e.voie.port), pretsT = () => salleEnCours().filter(e => e.fait).length, pretsQ = () => journal().filter(q => q.e?.fait).length;
const imT = (w, i) => `<img src="${Scene.url(`trophees/${w.id}_${rangT(i)[0]}.webp`)}" alt="" draggable="false">`;
function salleOuverte() { choixV = choixT = gagneT = null; }
function pageSalle() {
  const L = salleEnCours(), e = L.find(e => e.voie.id === choixV) || L.find(e => e.fait) || L.filter(e => e.q).sort((a, b) => avancee(b) - avancee(a))[0] || L[0], w = e.voie, n = w.quetes.length, total = VOIES_T.reduce((t, x) => t + x.quetes.length, 0), faits = L.reduce((t, x) => t + x.i, 0), prets = L.filter(x => x.fait).length;
  const neuf = gagneT && Date.now() - gagneT.t < 2500 ? gagneT : null, i = Math.min(n - 1, choixT ?? e.i), q = queteV(w.quetes[i]), gagne = i < e.i, ici = i === e.i, vient = neuf?.v === w.id && neuf.i === i;
  const niche = x => { const v = x.voie, k = Math.max(0, x.i - 1); return `<button class="niche-t ${v === w ? "ici" : ""} ${x.i ? "" : "vide"} ${x.fait ? "prete" : ""} ${neuf?.v === v.id ? "neuf" : ""}" data-act="nicheT:${v.id}" ${v === w ? 'aria-current="true"' : ""} style="background-image:url('${Scene.url("trophees/travee.webp")}')" aria-label="${v.nom} : ${x.i} trophées sur ${v.quetes.length}${x.fait ? ", un trophée à recevoir" : ""}"><i class="rayon-t"></i>${imT(v, k)}<span class="plaque-t"><b>${v.nom}</b><small>${x.i} / ${v.quetes.length}</small></span>${x.fait ? `<span class="appel-t">${pic("quete_signe")}</span>` : ""}</button>`; };
  const petit = (x, k) => `<button class="tro-t ${k < e.i ? "gagne" : k === e.i ? e.fait ? "prete" : "cours" : "loin"} ${neuf?.v === w.id && neuf.i === k ? "neuf" : ""}" data-act="trophee:${k}" ${k === i ? 'aria-current="true"' : ""} aria-label="${ech(queteV(x).nom)}, ${rangT(k)[1].toLowerCase()}${k < e.i ? ", gagné" : ""}" data-bulle="${ech(queteV(x).nom)}\n${rangT(k)[1]}">${imT(w, k)}${k === e.i && !e.fait ? `<i class="fil-t"><i style="width:${avancee(e)}%"></i></i>` : ""}</button>`;
  const lots = gagne ? [] : lotRes([q.gain, q.gain, q.gain], D.reglages.orParQuete, D.reglages.savoirParQuete).filter(l => l[1]), [k, x] = q.but, voir = q.voir || "ouvrir:" + (k === "bat" ? x : U[x].lieu);
  return `<div class="salle-t"><div class="mur-t"><h3><b>Salle des trophées</b><span>${faits} / ${total}</span></h3>${L.map(niche).join("")}</div>
    <div class="vitrine-t"><div class="rayon-v">${w.quetes.map(petit).join("")}</div>
    <div class="cartel-t ${vient ? "vient" : ""}"><span class="grand-t ${gagne ? "" : "ombre"} ${ici && e.fait ? "prete" : ""}"><i></i>${imT(w, i)}</span>
      <div class="texte-t"><small>${w.nom}, ${rangT(i)[1].toLowerCase()} (${i + 1} sur ${n})</small><h4>${q.nom}</h4><p class="but-t">${q.texte}</p>${ici ? jaugeQ(e) : ""}<p class="dit-t"><span class="buste">${portraitRecit(w.qui)}</span><q>${q.dit}</q></p></div>
      <div class="gain-t">${gagne ? `${pic("q_fait")}<b>Trophée gagné</b>` : `<small>${ici ? "Récompense" : `Après « ${queteV(w.quetes[i - 1]).nom} »`}</small><div>${lots.map(([im, v, nom]) => `<span data-bulle="${nom}" aria-label="${nom} : ${nb(v)}">${im}<b>${nb(v)}</b></span>`).join("")}</div>`}${ici ? e.fait ? btn("recevoirT:" + w.id, "Recevoir le trophée") : btn(voir, "Y aller") : ""}${prets > 1 ? btn("toutRecevoir:salle", `Tout recevoir (${prets})`, 0, "sec") : ""}</div></div></div></div>`;
}
// ---------- « Les bandits de l'île » (réglages et textes : recit dans donnees.js ; règles : moteur.js) ----------
const RECIT = D.recit, NOMS_RECIT = { conseiller: "Ton conseiller", chef: `${RECIT.chef}, chef des bandits` }, nomRecit = q => NOMS_RECIT[q] || D.personnages[q];
const texteRecit = (t, e) => ech(t.replace(/ ([!?:;])/g, "\u00a0$1").replace(/\{(\w+)\}/g, (_, k) => ({ ville: e.cite.nom, cite: e.base.nom, troupe: S.recit.troupe, places: M.places({ transport: 1 }, e.base.tech) })[k])); // noms de la partie
const voirRecit = () => { choixQ = "recit"; ficheQ = true; groupesQ.eclaireur = true; const e = M.etatRecit(S); S.recit.montre = e ? e.i + (e.fait ? "f" : "") : ""; };
function conditionsColon(c) { // ce que demande ce navire, puis le suivant
  const n = M.rangVille(S, c), x = M.exigeColon(S, c), y = M.exigeColon(S, c, n + 1), p = M.coutUnite(S, c, "colon"), l = (nom, ok) => `<span class="${ok ? "oui" : "non"}">${nom}</span>`;
  return `<div class="conditions"><small>Ce navire demande :</small>${l(`Port ${x.port}`, c.niv.port >= x.port)}${l(`Académie ${x.academie}`, c.niv.academie >= x.academie)}${l(`Recherche « ${D.recherches.colonisation.nom} »`, M.sait(c, "colonisation"))}${l(`${nb(p[0])} de chaque ressource`, p.every((v, i) => c.res[M.RES[i]] >= v))}${l(`${U.colon.pop} habitants libres`, M.popLibre(S, c) >= U.colon.pop)}${M.niveauRequis(S, c) > 2 ? l(`Niveau culturel ${M.niveauRequis(S, c)}`, M.niveauCulture(S) >= M.niveauRequis(S, c)) : ""}</div><p class="note">Le suivant demandera un port ${y.port}, une académie ${y.academie} et ${nb(y.prix)} de chaque ressource, et le niveau culturel ${M.niveauRequis(S, c) + 1}.</p>`;
}
const PORTRAITS_Q = { conseiller: "p_quete", architecte: "q_architecte", capitaine: "q_capitaine", eclaireur: "q_eclaireur", paysan: "q_paysan", philosophe: "q_philosophe" }, imageQ = { marchand: "marchand/buste.webp", pretresse: "temple/pretresse.webp" };
const portraitRecit = q => PORTRAITS_Q[q] || imageQ[q] ? `<img src="${Scene.url(imageQ[q] || `interface/${PORTRAITS_Q[q]}.webp`)}" alt="">` : G.personne(q);
function exigences(c) { // ce que demande le prochain navire de colons, avec ce qui est déjà rempli
  const n = M.rangVille(S, c), x = M.exigeColon(S, c), l = (nom, v, ok) => `<span>${nom}</span><b class="${ok ? "oui" : "non"}">${v}</b>`;
  return `<h3>Navire de colons pour ta ${n}<sup>e</sup> ville</h3><div class="effet">${l("Port", `niveau ${x.port}`, c.niv.port >= x.port)}${l("Académie", `niveau ${x.academie}`, c.niv.academie >= x.academie)}${l("Recherche", D.recherches.colonisation.nom, M.sait(c, "colonisation"))}${l("Prix", `${nb(M.coutUnite(S, c, "colon")[0])} de chaque ressource`, M.coutUnite(S, c, "colon").every((v, i) => c.res[M.RES[i]] >= v))}${l("Culture", `niveau ${M.niveauRequis(S, c)}`, M.niveauCulture(S) >= M.niveauRequis(S, c))}</div>${M.niveauCulture(S) < M.niveauRequis(S, c) ? `<div class="rang">${btn("culture", "Voir la culture", 0, "sec")}</div>` : ""}`;
}
const troupeRecit = c => Object.fromEntries(compte(c.unites).filter(([u]) => !U[u].mer && u !== "milice")), manqueTransports = c => Math.max(0, Math.min(M.transportsRequis(troupeRecit(c), c.tech), M.transportsRequis({ epeiste: S.recit.troupe }, c.tech)) - (c.unites.transport || 0)); // assez pour la troupe demandée, même si la cité en a plus
const transportsRecit = c => { const n = manqueTransports(c), k = c.unites.transport || 0; return `<p class="${n ? "non" : "note"}">Navires de transport à ${ech(c.nom)} : ${nb(k)}.${n ? ` Il en manque ${nb(n)} : construis-les au port.` : ""}</p>`; };
// Choisit toutes les troupes que les transports présents peuvent embarquer, avec juste ce qu'il faut de navires
function choisirAssaut(c) {
  for (const k in form) if (/^a-/.test(k) && U[k.slice(2)]) delete form[k];
  const us = troupeRecit(c); let libre = M.places({ transport: 1 }, c.tech) * (c.unites.transport || 0); const pris = {};
  for (const [u, n] of Object.entries(us)) { const p = U[u].vol ? 0 : U[u].bord || U[u].pop, k = p ? Math.min(n, Math.floor(libre / p)) : n; if (k > 0) { pris[u] = k; libre -= k * p; } }
  const T = Object.keys(pris).length ? pris : us, n = Math.min(c.unites.transport || 0, M.transportsRequis(T, c.tech)); for (const u in T) form["a-" + u] = T[u]; if (n) form["a-transport"] = n; form["a-colon"] = 1;
}
function dessinerRecit() {
  const e = M.etatRecit(S), cap = rappelCapitaine() || rappelEclaireur(), m = e?.enRoute, f = e?.etape.cle === "navire" && !e.fait && e.chantier; // le capitaine passe devant : ses deux scènes sont courtes
  poser("#h-recit", cap ? cap : e ? `<button class="${e.fait ? "prete" : ""}" data-act="recit"><span class="buste">${portraitRecit(e.etape.qui)}</span><span><b class="court-r">${RECIT.nom} <small>${e.i}/${e.n}</small></b>${e.fait ? "Étape accomplie : continue l'histoire." : m ? `${m.genre === "retour" ? "Tes troupes rentrent" : "Tes troupes arrivent"} dans ${minuterie(m.dep, m.arr)}` : f && f.proch !== null ? `Navire de colons : ${minuterie(f.proch - f.chaque, f.proch)}` : texteRecit(e.etape.consigne, e)}${!e.fait && e.but > 1 ? ` (${nb(e.v)} / ${nb(e.but)})` : ""}</span></button>` : "");
}
function rappelCapitaine() { // même rappel pour les deux scènes de « La discipline d'abord »
  const s = M.etatDiscipline(S); if (!s?.v) return ""; const w = D.series.find(x => x.id === D.discipline.serie), i = S.quetes[w.id] || 0, x = w.etapes[i];
  return `<button class="${s.fait ? "prete" : ""}" data-act="capitaine"><span class="buste">${portraitRecit("capitaine")}</span><span><b class="court-r">${w.nom} <small>${i + 1}/${w.etapes.length}</small></b>${s.fait ? "Ton capitaine veut te parler." : s.enRoute ? `${s.enRoute.genre === "retour" ? "Tes troupes rentrent" : "Tes troupes arrivent"} dans ${minuterie(s.enRoute.dep, s.enRoute.arr)}` : texteScene(x.consigne, s)}</span></button>`;
}
// ---------- Tutoriel (textes et réglages : tutoriel dans donnees.js ; règles : moteur.js) ----------
const TU = D.tutoriel, BONUS_TUTO = `Élan des débuts : production +${TU.bonus.production * 100} %, troupes formées ${TU.bonus.formation * 100} % plus vite`;
const signeElan = `<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="#2f7d2b" stroke="#ffd766" stroke-width="1.6"/><path d="M10 4l5 6h-3v5H8v-5H5z" fill="#ffe9a8"/></svg>`;
const texteTuto = (t, e) => ech(t.replace(/ ([!?:;%])/g, "\u00a0$1").replace(/\{(\w+)\}/g, (_, k) => ({ village: e.v.nom, cite: e.c.nom, humeur: Math.floor(M.humeur(S, e.v)), troupe: TU.troupe })[k]));
const batTuto = e => { if (e.c.file.some(f => f.b === e.etape.bat)) return null; const m = M.manque(e.c, B[e.etape.bat].requis).map(([b]) => b); return m.find(b => !e.c.file.some(f => f.b === b)) || (m.length ? null : e.etape.bat); }; // le chantier à lancer maintenant, null s'il faut attendre
function suiviTuto(e) { // ce qui se passe pendant l'étape : attente, compte, conseil
  const k = e.etape.cle, c = e.c; if (e.voyage) return suiviVoyage(e); if (e.bandits) return suiviBandits(e); if (e.rites) return k === "rival" ? `${e.v.nom}, île ${D.iles[e.v.ile].nom}${M.sortPrete(S, c, e.v.id) ? `. ${D.dieux[D.sorts[D.rites.pret].dieu]} te prête sa foudre : «\u00a0${D.sorts[D.rites.pret].nom}\u00a0» ne coûte rien.` : ""}` : k === "faveur" || k === "ville" ? `Faveur\u00a0: ${nb(M.faveur(S, c))} sur ${D.reglages.faveur.max}` : k === "fin" ? `+${nb(D.rites.gain[0])} de chaque ressource, +${D.rites.faveur} de faveur` : "";
  if (e.etape.bat) { const b = batTuto(e), f = c.file.find(f => f.b === (b || e.etape.bat)) || !b && c.file.find(f => M.manque(c, B[e.etape.bat].requis).some(([r]) => r === f.b)); if (f) return `${B[f.b].nom} niveau ${f.n} en chantier : ${minuterie(f.deb, f.fin)}`; return b && M.refusBatiment(S, c, b) === "Ressources insuffisantes" ? "Il manque des ressources : elles arrivent peu à peu." : ""; }
  if (k === "troupe") return `${e.revers ? "Ta troupe est tombée. Voici de quoi la reformer. " : ""}Épéistes\u00a0: ${Math.min(TU.troupe, (c.unites.epeiste || 0) + c.forme.reduce((n, f) => n + (f.u === "epeiste" ? f.reste : 0), 0))} sur ${TU.troupe}`;
  if (k === "attaque" && e.enRoute) return `Tes soldats arrivent dans ${minuterie(e.enRoute.dep, e.enRoute.arr)}`;
  return k === "pillage" && e.v.pret > S.t ? `Le village se repose encore ${minuterie(0, e.v.pret)}` : "";
}
const resteTuto = e => TU.troupe - (e.c.unites.epeiste || 0) - e.c.forme.reduce((n, f) => n + (f.u === "epeiste" ? f.reste : 0), 0), QTE_TUTO = "r-epeiste";
function cibleRites(e) { // rites du temple : la fenêtre du temple, puis la carte jusqu'à la cité rivale
  const k = e.etape.cle, fermer = '#fen [data-act="fermer"]', temple = o => ouvert?.bat === "temple" ? (form["o-temple"] || "dieu") === o ? null : `#fen-onglets [data-act="temple:${o}"]` : ouvert ? fermer : vue !== "cite" ? '#h-gauche [data-act="vue:cite"]' : '#vue .bat[data-act="ouvrir:temple"]';
  if (e.etape.bouton) return '#h-tuto [data-act="suiteTuto"]'; if (k === "seuil") return temple("dieu"); if (k === "choix") return temple("dieu") || '#panneau [data-act^="venerer:"]';
  if (k === "ville") return temple("sorts") || `#panneau [data-act="lancer:${M.sortRite(S)}:ville:"]`;
  return ouvert?.cite === e.v.id ? `#panneau [data-act="lancer:${M.sortRite(S)}:rival:${e.v.id}"]` : ouvert ? fermer : vue !== "carte" ? '#h-gauche [data-act="ile"]' : `#vue [data-act="lieu:${e.v.id}"]`;
}
// « Le prix de la mer » (réglages : voyage dans donnees.js ; règles : moteur.js)
const lot = r => M.RES.map(k => `${nb(r[k])} ${D.ressources[k].toLowerCase()}`).join(", "), troupeV = us => compte(us).map(([u, n]) => `${nb(n)} ${plur(u, n).toLowerCase()}`).join(" et ");
function suiviVoyage(e) {
  const k = e.etape.cle, Y = D.voyage, o = S.marchand.offres[e.offre];
  if (k === "echange" && o) return `${D.ressources[o.veut]} contre ${D.ressources[o.donne].toLowerCase()} : ${nb(o.taux)} pour 1`; if (k === "cadeau") return `<b>+${troupeV(Y.navires)}</b>`;
  if (k === "raid") return `Volé : ${lot(e.vol)}`; if (k === "pret") return `Prêtés : ${troupeV(Y.pret)}`;
  if (k === "poursuite") return e.enRoute ? `${e.enRoute.genre === "retour" ? "Les pirates vous ont repoussés, mais personne ne manque. Retour" : "Tes navires les rattrapent"} dans ${minuterie(e.enRoute.dep, e.enRoute.arr)}` : `${e.revers ? "Velerios a réparé les navires. " : ""}Dans leur cale : ${lot(e.vol)}`;
  if (k === "fuite") return `Repris : ${lot(e.vol)}`; if (k === "retour") return e.enRoute ? `Tes navires rentrent dans ${minuterie(e.enRoute.dep, e.enRoute.arr)}` : `Rendu à ${ech(e.c.nom)} : ${lot(e.vol)}. Velerios a remplacé les pertes.`;
  if (["avantposte", "garde", "ile"].includes(k)) return `Trésor : ${lot(e.v.cale)}`; if (k === "brume") return `Ils disparaissent dans ${minuterie(0, e.v.fin)}`;
  return k === "fin" ? `+${nb(Y.gain[0])} de chaque ressource, +${Y.or} or` : "";
}
let etapeVue = null; // étape dont la vue a déjà été ouverte
function vueVoyage(e) { // en arrivant à une étape : la bonne vue, sans fenêtre, et la carte sur ce dont on parle
  if (etapeVue?.S === S && etapeVue.i === e.i) return; etapeVue = { S, i: e.i }; avisFin = 0; const v = e.etape.vue; if (!v) return;
  const k = echelle(), [dx, dy] = debout() ? [v === "cite" ? -70 * k : 0, 10 * k] : couche() ? [-115 * k, 15 * k] : [0, 0], petit = debout() || couche(); // sur téléphone : à côté de la carte du personnage
  ouvert = cercle = null; chantiers = false; vue = v; if (v === "carte") { const p = Scene.place(e.v), z = e.etape.cle === "brume" ? petit ? .5 : .75 : .7; Scene.allerA(p.x - dx / z, p.y - dy / z, z); } else if (petit && !e.bandits) Scene.viserQuai(dx, dy); else Scene.recentrer();
}
function suiviBandits(e) {
  const k = e.etape.cle, x = e.etape; if (k === "feux") return `${ech(e.cite.nom)}, tenue par les bandits`; if (k === "milice") return `La milice compte ${nb(M.miliciens(e.c))} hommes à ${ech(e.c.nom)}`;
  if (k === "assaut") return e.enRoute ? `Les bandits arrivent dans ${minuterie(e.enRoute.dep, e.enRoute.arr)}` : ""; if (k === "fuite") return `<b>${ech(e.cite.nom)} est à toi</b>, sans attendre la fin du siège. Velerios a repris ses birèmes.`;
  if (k === "siege") return `Fin du siège dans ${minuterie(e.cite.siege.debut, e.cite.siege.fin)}`; if (k === "pret") return `<b>+${troupesDe(RECIT.pret)}</b>, le temps d'une bataille`;
  if (k === "soutien") return e.enRoute ? `Les birèmes arrivent dans ${minuterie(e.enRoute.dep, e.enRoute.arr)}` : `Prêtées : ${troupesDe(RECIT.pret)}`; if (k === "bataille") return e.enRoute ? `Les pirates arrivent dans ${minuterie(e.enRoute.dep, e.enRoute.arr)}` : "";
  const gain = `+${nb(x.gain)} de chaque ressource, +${x.savoir} savoir, +${x.or} or`; return k === "victoire" ? `${gain}. La milice reste armée ${D.reglages.milice.heures} heures : d'ici là, la production est divisée par deux.` : k === "lecon" ? gain : "";
}
function cibleBandits(e) {
  if (e.etape.bouton) return '#h-tuto [data-act="suiteTuto"]';
  if (e.etape.cle === "soutien") { const id = e.cite.id; return e.enRoute ? null : ouvert?.cite === id ? M.refusTrajet(S, e.c, String(id), lire("a-"), "renfort") ? '#panneau [data-act="toutes"]' : `#panneau [data-act^="envoyer:${id}"]` : ouvert ? '#fen [data-act="fermer"]' : vue !== "carte" ? '#h-gauche [data-act="ile"]' : `#vue [data-act="lieu:${id}"]`; }
  if (e.etape.cle !== "milice") return null;
  return ouvert?.bat === "ferme" ? '#panneau [data-act="milice"]' : ouvert ? '#fen [data-act="fermer"]' : vue !== "cite" ? '#h-gauche [data-act="vue:cite"]' : '#vue .bat[data-act="ouvrir:ferme"]';
}
let repaireVu = null; const repaireLu = e => { if (!e.etape.repaire || e.etape.bouton) return false; if (ouvert?.pirate === e.v.id) { repaireVu = e.v.id; return false; } return !ouvert && repaireVu === e.v.id; }; // un repaire est vu quand sa fenêtre a été ouverte, puis refermée
const remplirFlotte = e => { for (const k in form) if (/^a-/.test(k)) delete form[k]; for (const [u, n] of compte(e.flotte)) form["a-" + u] = n; }; // la flotte de Velerios, déjà choisie
function cibleVoyage(e) {
  const k = e.etape.cle, id = e.v.id, fermer = '#fen [data-act="fermer"]', carte = () => ouvert ? fermer : vue !== "carte" ? '#h-gauche [data-act="ile"]' : `#vue [data-act="pirate:${id}"]`;
  if (e.etape.bouton) return e.attend ? null : '#h-tuto [data-act="suiteTuto"]';
  if (k === "quai" || k === "echange") return ouvert?.page !== "marchand" ? ouvert ? fermer : vue !== "cite" ? '#h-gauche [data-act="vue:cite"]' : '#vue .bat[data-act="marchand"]' : k === "quai" ? null : num("mp-" + e.offre) ? `#panneau [data-act="conclure:${e.offre}"]` : `#panneau [data-act^="pas:mp-${e.offre}:100"]`;
  if (k !== "poursuite") return carte(); if (e.enRoute) return null;
  return ouvert?.pirate !== id ? carte() : M.refusTrajet(S, e.c, id, lire("a-"), "attaque") ? '#panneau [data-act="toutes"]' : `#panneau [data-act^="envoyer:${id}"]`;
}
function cibleTuto(e) { // le bouton à toucher maintenant, selon la fenêtre et la vue ouvertes
  if (e.voyage) return cibleVoyage(e); if (e.bandits) return cibleBandits(e); if (e.rites) return cibleRites(e); const k = e.etape.cle, v = e.v.id, fermer = '#fen [data-act="fermer"]', ville = b => ouvert ? fermer : vue !== "cite" ? '#h-gauche [data-act="vue:cite"]' : `#vue .bat[data-act="ouvrir:${b}"]`, carte = () => ouvert ? fermer : vue !== "carte" ? '#h-gauche [data-act="ile"]' : `#vue [data-act="village:${v}"]`;
  if (k === "humeur" && ouvert?.village === v) return "#panneau .cote-v .humeur"; if (e.etape.bouton) return '#h-tuto [data-act="suiteTuto"]';
  if (k === "senat") return ville("conseil");
  if (e.etape.bat) { const b = batTuto(e); if (!b || M.refusBatiment(S, e.c, b)) return null; const act = `[data-act="construire:${b}"]`; return ouvert?.bat === "conseil" || ouvert?.bat === b ? "#panneau " + act : chantiers && vue === "cite" && !ouvert ? "#vue " + act : ville("conseil"); }
  if (k === "troupe") return ouvert?.bat !== "caserne" ? ville("caserne") : !$('#panneau [data-act^="recruter:epeiste"]') ? '#panneau [data-act="choisir:sel-caserne:epeiste"]' : num(QTE_TUTO) >= resteTuto(e) || !$(`#panneau [data-act^="max:${QTE_TUTO}:"]:not([data-act$=":0"])`) ? '#panneau [data-act^="recruter:epeiste"]' : `#panneau [data-act^="max:${QTE_TUTO}:"]:not([data-act$=":0"])`;
  if (k === "accelerer") return '#h-tuto [data-act="accelererTuto"]';
  if (k === "attaque") return e.enRoute ? null : ouvert?.village !== v ? carte() : compte(lire("a-")).length ? `#panneau [data-act^="envoyer:${v}"]` : '#panneau [data-act="toutes"]';
  const o = { demande: "demande", pillage: "pillage", ameliorer: "developpement" }[k];
  if (ouvert?.village !== v) return cercle === v && !ouvert ? `#vue [data-act="ov:${v}:${o === "developpement" ? "info" : o}"]` : carte();
  if (ouvert.o !== o) return `#fen [data-act="ov:${v}:${o}"]`;
  if (k === "demande") return `#panneau [data-act="tribut:${v}:t"]`; if (k === "pillage") return `#panneau [data-act="tribut:${v}:0:pillage"]`;
  return M.RES.some(r => num("dv-" + r)) ? '#panneau [data-act^="developper:"]' : '#panneau [data-act^="max:dv-b"]';
}
let cibleT = null, vuT = "", essaiVoix = null;
// Rien n'attend la voix : la cible est montrée tout de suite, et la toucher passe à la suite en coupant la réplique.
let voixFinie = ""; const cleVoix = e => e.voyage ? `voyage:${e.i}` : e.bandits ? `bandits:${e.i}` : e.rites ? `rites:${e.i}` : `${e.v.id}:${e.i}`, voixGuide = e => e.voyage || e.bandits ? (VOIX.includes(e.etape.voix) ? e.etape.voix : null) : e.rites ? voixP(e.i + 3) : String(e.i).padStart(2, "0");
Sons.quandFinie(n => { if (voixQ?.n === n) { if (voixQ.S === S && !(S.voixC ||= []).includes(n)) S.voixC.push(n); voixQ = null; sauver(); } const e = M.etatTuto(S); if (e && !essaiVoix) { voixFinie = cleVoix(e); } rendre(); });
for (const t of ["pointerdown", "keydown"]) addEventListener(t, () => { mueteAvant = Sons.muette; }, true); // le premier toucher réveille le son : il lance la réplique au lieu de la sauter
function direTuto() { // la voix de l'étape affichée ; sur la page « Écouter les sons », celle que le joueur a choisie
  if (essaiVoix && ouvert?.page !== "sons") essaiVoix = null; const e = bloque || pause ? null : M.etatTuto(S);
  Sons.dire(essaiVoix || (e && cleVoix(e) !== voixFinie ? voixGuide(e) : !bloque && !pause && suivreVoixQ() || null));
}
function dessinerTuto() {
  if (!bloque && !pause) for (let i = 0; i < 20; i++) { // les étapes accomplies s'enchaînent
    const e = M.etatTuto(S); if (!e?.fait) break; M.suivreTuto(S); direTuto(); if (e.etape.gain) avis(`Reçu : ${e.etape.gain.map((n, k) => n ? `${nb(n)} ${D.ressources[M.RES[k]].toLowerCase()}` : "").filter(Boolean).join(", ")}`); if (Date.now() - dernierSon > 600) { dernierSon = Date.now(); Sons.jouer("quete"); }
  }
  if (!bloque && !pause && M.aiderTuto(S)) avis("Les anciens te font parvenir ce qui te manque");
  const e = M.etatTuto(S); if (!e) { poser("#h-tuto", ""); cibleT = null; return; }
  if (e.etape.cle === "seuil" && ouvert?.bat === "temple" && !S.rites.vu) { S.rites.vu = true; return dessinerTuto(); }
  if (e.voyage && S.voyage.touche !== e.etape.cle && (e.etape.cle === "quai" ? ouvert?.page === "marchand" : repaireLu(e))) { M.toucherVoyage(S, e.etape.cle); return dessinerTuto(); }
  if (e.etape.cle === "senat" && ouvert?.bat === "conseil") { S.tuto.senat = true; return dessinerTuto(); }
  direTuto(); const parle = Sons.parle;
  const x = e.etape, suivi = suiviTuto(e), court = ouvert || cercle;
  poser("#h-tuto", `<article class="tuto ${parle ? "parle" : ""} ${court ? "court" : ""} ${x.bouton || x.bouton2 ? "a-bouton" : ""} ${x.passer ? "choix-t" : ""}"><span class="buste">${portraitRecit(e.qui)}</span><div class="mots-t"><small>${NOMS_RECIT[e.qui] || D.personnages[e.qui]}<span>${e.i} / ${e.n}</span></small><h3>${texteTuto(x.nom, e)}</h3><p class="dit-t">${texteTuto(x.dit, e)}</p>${x.info || suivi ? `<p class="but-t">${x.info ? `<b>${texteTuto(x.info, e)}</b>` : ""}${x.info && suivi && e.bandits ? "<br>" : ""}${x.info && !e.bandits ? "" : suivi}</p>` : ""}</div>
    <div class="rang-t">${x.bouton ? btn("suiteTuto", x.bouton, e.attend) : x.action ? btn(x.action, x.bouton2) : ""}${x.passer ? btn("passerTuto", x.passer, 0, "sec") : ""}</div></article>`);
  $("#ihm").style.setProperty("--tuto", Math.ceil($("#h-tuto").getBoundingClientRect().height / echelle()) + "px"); // hauteur laissée libre sous les fenêtres du téléphone
  cibleT = cibleTuto(e); const cle = `${x.cle} ${cibleT} ${vue}`;
  if (cle !== vuT) { vuT = cle; const b = cibleT && $(cibleT); if (b) { // une seule fois : amène la cible à l'écran, puis laisse le joueur bouger
    if (b.closest("#panneau")) { const r = b.getBoundingClientRect(), p = $("#panneau").getBoundingClientRect(); if (r.top < p.top || r.bottom > p.bottom) b.scrollIntoView({ block: "center" }); }
    else if (cibleT.startsWith("#vue")) { if (vue === "carte") { if (e.rites || e.voyage || e.bandits) { const p = Scene.place(e.v); Scene.allerA(p.x, p.y, .9); } else if (!cercle) degager(e.v); } else { const r = b.getBoundingClientRect(), X = r.left + r.width / 2, Y = r.top + r.height / 2; if (X < innerWidth * (couche() ? .28 : .12) || X > innerWidth * (couche() ? .5 : .8) || Y < innerHeight * .15 || Y > innerHeight * .6) Scene.viserBat(cibleT.match(/:(\w+)"/)?.[1] || "port"); } } } }
  placerTuto(e); viserTuto();
}
// Carte au centre de l'écran, décalée juste assez pour ne jamais couvrir ce qu'il faut toucher ; sous la fenêtre quand il y en a une (styles « bas »).
let placeT = null, eviteT = "", clePl = "";
function placerTuto(e) {
  const h = $("#h-tuto"); h.classList.toggle("bas", !!ouvert); if (ouvert) { h.style.left = h.style.top = ""; placeT = null; return; } // avant de mesurer : la carte du bas est plus large
  const k = echelle(), r = h.getBoundingClientRect(), w = r.width / k, ht = r.height / k, W = innerWidth / k, H = innerHeight / k, cle = `${cleVoix(e)} ${vue} ${k} ${innerWidth}x${innerHeight}`;
  if (cle !== clePl) { clePl = cle; placeT = null; eviteT = ""; } if (cibleT && !cibleT.startsWith("#h-tuto")) eviteT = cibleT;
  const zones = [eviteT && $(eviteT), $("#vue .cercle")].filter(Boolean).map(b => { const q = b.getBoundingClientRect(); return [q.left / k - 14, q.top / k - 62, q.right / k + 14, q.bottom / k + 14]; }).filter(z => z[2] > 0 && z[3] > 0 && z[0] < W && z[1] < H);
  const couvre = (x, y) => zones.reduce((n, z) => n + Math.max(0, Math.min(x + w, z[2]) - Math.max(x, z[0])) * Math.max(0, Math.min(y + ht, z[3]) - Math.max(y, z[1])), 0);
  const X0 = (W - w) / 2, Y0 = (H - ht) / 2; if (!placeT || couvre(...placeT) || placeT[1] + ht > H - 4) { // ne bouge que s'il le faut
    let m = null; const pas = (c, max) => { const L = [c]; for (let d = 10; d < max; d += 10) for (const v of [c - d, c + d]) if (v >= 6 && v <= max - 6) L.push(v); return L; };
    for (const y of pas(Y0, H - ht)) for (const x of pas(X0, W - w)) { const n = couvre(x, y) * 1e3 + Math.hypot(x - X0, y - Y0); if (!m || n < m[0]) m = [n, x, y]; } placeT = [m[1], m[2]];
  }
  h.style.left = placeT[0] + "px"; h.style.top = placeT[1] + "px";
}
// Pendant le tutoriel, seuls répondent le bouton montré, les réglages de quantité de sa fenêtre, et ce qui permet de revenir ou de régler le jeu.
const TOUJOURS_TUTO = ["suiteTuto", "passerTuto", "accelererTuto", "fermer", "quitter", "reprendre", "vitesse", "zoom", "pref", "oter"], PAGES_LIBRES = ["reglages", "essais", "sons", "aide"];
function permisTuto(b) {
  const e = M.etatTuto(S); if (!e) return true; const act = b.dataset.act, [a, p] = act.split(":"), k = e.etape.cle, c = cibleTuto(e), v = e.v.id;
  if (TOUJOURS_TUTO.includes(a) || a === "page" && PAGES_LIBRES.includes(p) || c && b.matches(c)) return true;
  if (b.closest("#fen") && PAGES_LIBRES.includes(ouvert?.page)) return true;
  if (e.voyage && b.closest("#fen")) return k === "echange" && ouvert?.page === "marchand" && a === "pas" || k === "poursuite" && ouvert?.pirate === v && ["pas", "max", "toutes"].includes(a);
  if (e.bandits && k === "soutien" && ouvert?.cite === v) return ["pas", "max", "toutes"].includes(a);
  if (e.rites && ouvert?.bat === "temple") { if (a === "choisir" && p === "sel-dieu") return ["dieux", "choix"].includes(k); if (k === "ville" && a === "lancer") return act.split(":")[2] === "ville"; if (act === "temple:sorts") return k === "ville"; }
  if (act === "vue:cite" || act === "ile") return !ouvert; // aller et venir entre la ville et l'île
  if (k === "troupe") return ouvert?.bat === "caserne" && ["pas", "max"].includes(a);
  if (["attaque", "demande", "pillage", "ameliorer"].includes(k) && ouvert?.village === v) return ["pas", "max", "toutes"].includes(a);
  return false;
}
function refuserTuto() { vuT = ""; Sons.jouer("refus"); rendre(); $("#t-cible").getAnimations?.().forEach(a => a.id === "appel" && a.cancel()); const a = $("#t-cible").animate?.([{ scale: 1.5, filter: "brightness(1.6)" }, { scale: 1, filter: "none" }], { duration: 450, easing: "ease-out" }); if (a) a.id = "appel"; } // la vue revient sur la cible, et l'anneau attire l'œil
function viserTuto() { // anneau et flèche sur la cible, qui bouge avec la carte
  const z = $("#t-cible"), b = cibleT && !pause && !bloque ? $(cibleT) : null; if (!b || b.disabled) { z.hidden = true; return; }
  let r = b.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2, sur = document.elementFromPoint(x, y), zone = b.closest("#fen,#vue,#h-tuto,#h-gauche");
  if (zone.id === "vue" && zone.contains(sur) && !b.contains(sur)) { // un autre bâtiment couvre le milieu : on vise le point touchable le plus proche
    let p = null; for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const X = r.left + r.width * (i + .5) / 9, Y = r.top + r.height * (j + .5) / 9, d = Math.hypot(X - x, Y - y); if ((!p || d < p[2]) && b.contains(document.elementFromPoint(X, Y))) p = [X, Y, d]; }
    if (p) { const c = Math.min(30, r.width / 3); r = { left: p[0] - c, top: p[1] - c, width: 2 * c, height: 2 * c }; }
  }
  if (!r.width || !sur || !zone.contains(sur)) { z.hidden = true; return; }
  const m = 5, bas = r.top < 70; z.hidden = false; z.classList.toggle("dessous", bas); z.classList.toggle("rond-t", zone.id === "vue"); z.classList.toggle("sans-fl", zone.id === "h-tuto"); Object.assign(z.style, { left: r.left - m + "px", top: r.top - m + "px", width: r.width + 2 * m + "px", height: r.height + 2 * m + "px" });
}
const pageElan = () => bloc("Élan des débuts", M.elan(S, cite()) ? `<div class="texte"><p>La faveur des dieux s'étend à toutes tes cités.</p></div>${lgs([["Production de ressources", `<span class="oui">+${TU.bonus.production * 100} %</span>`], ["Vitesse de formation, caserne et port", `<span class="oui">+${TU.bonus.formation * 100} %</span>`], ["Temps restant", minuterie(0, S.elanFin)]])}` : vide("L'élan des débuts est terminé."), M.elan(S, cite()) ? `<span class="petit">Les troupes commandées avant le bonus gardent leur durée de départ.</span>` : "");
const reprise = () => S.tuto?.passe ? bloc("Tutoriel", `<div class="texte"><p>Il reprend à l'étape où tu l'as laissé. Il dure quelques minutes et guide chaque geste jusqu'à la récompense.</p></div>`, btn("reprendreTuto", "Reprendre le tutoriel")) : "";
// ---------- Premier port et marchand phénicien (réglages : large et marchand dans donnees.js) ----------
const hote = () => S.marchand.cite === null ? null : S.cites[S.marchand.cite];
const parole = (qui, titre, L) => `<div class="recit ${qui}"><span class="buste">${portraitRecit(qui)}</span><div><small>${D.personnages[qui]}</small><h3>${titre}</h3>${L.map(p => `<p>${p}</p>`).join("")}</div></div>`;
function pageLarge() {
  const K = D.reglages.marchand, h = hote(), r = S.large?.raid;
  return `<i class="duo-m" style="background-image:url('${Scene.url("marchand/duo.webp")}')"></i>${parole("marchand", "Des amis sur la mer", ["Un port tout neuf ! La nouvelle a déjà fait le tour des îles. Je viendrai souvent, avec des guerriers, des navires et de bons échanges.", h ? `Mon bateau est à quai à ${ech(h.nom)}. Je repars dans ${minuterie(0, S.marchand.fin)}.` : S.marchand.prochain !== null ? `J'arrive dans ${minuterie(0, S.marchand.prochain)}, et je reste ${K.visite} heures.` : ""])}
    ${parole("pirate", "Et des ennemis", ["Moi aussi, j'ai vu ton port. Jusqu'ici, tu ne valais pas le voyage. Maintenant, mes bateaux connaissent ta route.", r ? `Premier départ dans ${minuterie(0, r)}. Cache ce que tu peux.` : "Cache ce que tu peux."])}
    <p class="note">Deux séries de dix quêtes s'ouvrent, une avec chacun. Les pirates volent des ressources, mais ne tuent personne.</p><div class="rang">${btn("page:quete", "Voir les quêtes")}${h ? btn("marchand", "Aller voir le marchand", 0, "sec") : ""}${btn("fermer", "Fermer", 0, "sec")}</div>`;
}
function pageMarchand() {
  const Q = S.marchand, K = D.reglages.marchand, h = hote(), c = cite(), portrait = `<i class="portrait-m" style="background-image:url('${Scene.url("marchand/portrait.webp")}')"></i>`, sac = r => `<i class="sac" style="background-image:var(--g-g_${r})"></i>`;
  if (!h) return `<div class="page-m"><div class="gauche-m"><h4>${K.nom}</h4><div class="mot-m">${portrait}<p>${S.large ? "Je suis en mer, les cales pleines. Garde un peu d'argent pour moi !" : "Je ne m'arrête que dans les villes qui ont un port."}</p></div></div><div><h4>Prochaine visite</h4>${S.large && Q.prochain !== null ? `<p>Il arrive dans <b>${minuterie(0, Q.prochain)}</b> et reste ${K.visite} heures.</p><p class="note">Il passe d'un de tes ports à l'autre. Un message t'avertit quand il est à quai.</p>` : S.large ? `<p>Sa voile est en vue. Ton architecte t'attend sur le quai.</p>${btn("page:quete", "Voir les quêtes", 0, "sec")}` : `<p>Construis un port : il viendra peu après.</p>${btn("ouvrir:port", "Voir le port", 0, "sec")}`}</div></div>`;
  const ailleurs = h !== c, ligne = (o, i) => {
    const id = "mp-" + i, max = ailleurs ? 0 : M.maxOffre(S, h, i), a = "mp-auto-" + i; if (form[id] === undefined || form[id] === form[a]) form[id] = form[a] = String(max); // comme dans Grepolis, le maximum est proposé
    const n = Math.min(max, num(id)), r = ailleurs ? "" : M.refusOffre(S, h, i, n), pasM = o.u ? 1 : 100, nom = o.u ? plur(o.u, 2) : D.ressources[o.veut];
    const regle = `<div class="glisse"><button class="fl" data-act="pas:${id}:-${pasM}:${max}" aria-label="Moins">${pic("fl_g")}</button><input type="range" id="g-${id}" class="vif" min="0" max="${max}" value="${n}" ${max ? "" : "disabled"} aria-label="Quantité : ${ech(nom)}" style="--p:${max ? n / max * 100 : 0}%"><button class="fl" data-act="pas:${id}:${pasM}:${max}" aria-label="Plus">${pic("fl_d")}</button></div><button class="valider vif" data-act="conclure:${i}" ${n && !r ? "" : "disabled"} data-bulle="${o.u ? "Acheter" : "Échanger"}" aria-label="${o.u ? "Acheter" : "Échanger"}">${pic("t_ok")}</button>`;
    const saisie = `<input id="${id}" class="vif" inputmode="numeric" autocomplete="off" aria-label="Quantité : ${ech(nom)}" value="${ech(form[id])}">`, taux = `<b class="taux">${pic("i_commerce")}1 : ${o.u ? nb(o.prix) : String(o.taux.toLocaleString("fr-FR"))}</b>`;
    return `<article class="offre-m ${o.u ? "" : "troc-m"} ${o.reste ? "" : "vendu"}"><div class="case-m ${o.u && U[o.u].mer ? "nav" : ""}" ${o.u ? `data-fiche="unite:${o.u}"` : `data-bulle="Tu donnes : ${D.ressources[o.veut].toLowerCase()}"`}>${o.u ? G.portrait(o.u) : sac(o.veut)}${saisie}</div><div class="ardoise-m">${taux}${o.u ? `<span class="prix-m">${ic("a")}<b class="vif">${nb(n * o.prix)}</b></span>` : ""}${regle}<small class="vif">${r && !n ? r : `${o.u ? "Il en reste" : "Il en accepte"} ${nb(o.reste)}`}</small></div>${o.u ? "" : `<div class="case-m" data-bulle="Tu reçois : ${D.ressources[o.donne].toLowerCase()}">${sac(o.donne)}<b class="vif recu">${nb(Math.floor(n * o.taux))}</b></div>`}</article>`; };
  return `<div class="page-m"><div class="gauche-m"><h4>${K.nom}</h4><div class="mot-m">${portrait}<p>${S.stats.affairesM ? "Content de te revoir !" : `Bonjour, je m'appelle ${K.nom}.`} Voici de nobles guerriers venus de terres lointaines, et des marchandises à des prix défiant toute concurrence. Jette donc un œil.</p></div>
    <div class="quai-m">${ic("temps")}<div><b>${ech(h.nom)}</b><br>Temps restant : <b>${minuterie(0, Q.fin)}</b></div>${ailleurs ? btn("marchand", "Diriger cette ville") : btn("renvoyer", form.renvoi ? "Confirmer le départ" : "Renvoyer le marchand", 0, form.renvoi ? "" : "sec")}</div></div>
    <div class="offres-m"><h4>Offre</h4>${Q.offres.map(ligne).join("")}</div></div>`;
}
// Le bonus du jour ne s'ouvre seul qu'une fois le tutoriel fini ou passé. Dans la ville de test, c'est celui de la partie mise de côté qui compte, sauf si on l'a fini sur place.
let gardeVue = null, gardeReglee = true;
function tutoRegle() {
  if (M.tutoActif(S)) return false; if (!S.avantTest || S.elanFin) return true;
  if (gardeVue !== S.avantTest) { gardeVue = S.avantTest; try { gardeReglee = !M.tutoActif(JSON.parse(S.avantTest)); } catch { gardeReglee = true; } } return gardeReglee;
}
function conter() { // une nouvelle étape, ou une étape accomplie, s'ouvre d'elle-même dès qu'aucune fenêtre ne gêne
  if (M.etatTuto(S)) return;
  if (tutoRegle() && S.bonus.vu !== BON.jour() && BON.etat().pret && !ouvert && !cercle && !pause && !chantiers && !bloque) { S.bonus.vu = BON.jour(); ouvrir({ page: "bonus" }); dernierSon = Date.now(); Sons.jouer("recit"); return; } // une fois par jour
  if (S.recit.attend && !ouvert && !cercle && !pause && !chantiers && !bloque && !voixQ && M.ouvrirRecit(S)) { vuT = ""; dernierSon = Date.now(); Sons.jouer("alerte"); return; }
  if (S.finPartie && !S.finPartie.vu && !ouvert && !pause && !bloque) { S.finPartie.vu = true; ouvrir({ page: "fin" }); dernierSon = Date.now(); Sons.jouer("recit"); return; }
  if (S.large && !S.large.vu && !ouvert && !pause && !chantiers) { S.large.vu = true; ouvrir({ page: "large" }); dernierSon = Date.now(); Sons.jouer("recit"); return; }
  const e = M.etatRecit(S), cle = e ? e.i + (e.fait ? "f" : "") : "";
  if (cleD() && S.discipline.montre !== cleD() && !ouvert && !pause && !chantiers && !bloque) { ACTIONS.capitaine(); dernierSon = Date.now(); Sons.jouer(cleD() === "siege" ? "alerte" : "recit"); return; }
  if (cleE() && S.cachette.montre !== cleE() && !ouvert && !cercle && !pause && !chantiers && !bloque) { ACTIONS.eclaireur(); dernierSon = Date.now(); Sons.jouer("recit"); return; }
  if (cleP() && S.pretresse !== cleP() && !ouvert && !pause && !chantiers && !bloque) { ouvrir({ page: "quete" }); S.queteVue = true; voirPretresse(); dernierSon = Date.now(); Sons.jouer("recit"); return; }
  if (quaiPret() && !S.quaiVu && !ouvert && !pause && !chantiers && !bloque) { ouvrir({ page: "quete" }); S.queteVue = true; voirQuai(); dernierSon = Date.now(); Sons.jouer("recit"); return; }
  if (!e || S.recit.montre === cle || ouvert || pause || chantiers || bloque) return;
  ouvrir({ page: "quete" }); S.queteVue = true; voirRecit(); dernierSon = Date.now(); Sons.jouer("recit");
}
function pageOr() {
  const c = cite(), a = D.reglages.achatOr;
  return bloc("Acheter de l'or", [1, 5, 10].map(n => { const k = M.RES.map(() => a.prix * n); return rangB({ im: pic("i_or"), nom: `${a.or * n} or`, etat: cout(c, k), bouton: btn("achatOr:" + n, "Échanger", !M.peutPayer(c, k)) }); }).join(""), `<span class="petit">Payé avec les ressources ${ech(de(c.nom))}. L'or se gagne aussi avec les quêtes. Aucun argent réel.</span>`, "or-b", `<i class="piece"></i> ${nb(S.or || 0)}`);
}
function pageConseillers() {
  const R = D.reglages.administrateur, adm = M.adminActif(S), neg = M.negociantActif(S), N = D.reglages.negociant, L = [["pretresse", "Prêtresse"], ["commandant", "Commandant"], ["capitaine", "Capitaine"]];
  const actif = (oui, fin) => oui ? `<b class="oui">Actif</b><small>${minuterie(0, fin)}</small>` : "";
  return bloc("Conseillers", rangB({ im: pic("p_administrateur"), nom: "Administrateur", sous: `${D.reglages.fileAdministrateur} emplacements de construction en plus pendant ${R.jours} jours`, etat: actif(adm, S.adminFin), bouton: btn("activer", `${adm ? "Prolonger" : "Activer"} pour ${R.or} <i class="piece"></i>`, (S.or || 0) < R.or) })
    + rangB({ im: pic("p_negociant"), nom: "Négociant", sous: `+${N.bonus * 100} % de production dans toutes tes cités pendant ${N.jours} jours`, etat: actif(neg, S.negociantFin), bouton: btn("negociant", `${neg ? "Prolonger" : "Activer"} pour ${N.or} <i class="piece"></i>`, (S.or || 0) < N.or) })
    + L.map(([k, n]) => rangB({ im: pic("p_" + k), nom: n, sous: "Son rôle reste à définir", bouton: btn("", "Bientôt", 1), cl: "inactif" })).join(""), "", "conseil-b", `<i class="piece"></i> ${nb(S.or || 0)}`);
}
const BIENTOT = { alliance: ["Alliance", "Les rivaux sont dirigés par l'ordinateur : aucune alliance n'est encore possible."], forum_alliance: ["Forum d'alliance", "Il faudra d'abord des alliances."], inviter: ["Inviter des amis", "Le jeu se joue seul pour l'instant."], forum: ["Forum", "Le jeu se joue seul pour l'instant."], heros: ["Héros", "Les héros n'existent pas encore dans le jeu. Tu peux déjà les essayer dans le simulateur de l'agora."] };
const pageBientot = k => bloc("Bientôt", `<div class="bientot-b ${k === "heros" ? "grand-b" : ""}"><i class="im-b">${pic(k === "heros" ? "p_heros" : "i_" + k)}</i><p>${BIENTOT[k][1]}</p></div>`, k === "heros" ? btn("ouvrir:agora", "Ouvrir le simulateur", 0, "sec") : "");
// Aide : les sujets à gauche, le texte à droite ; sur téléphone debout, le texte s'ouvre sous son sujet
const AIDE = () => [
  ["Se déplacer", "Glisse le décor avec la souris ou le doigt, zoome avec la molette ou en écartant deux doigts. Les ronds en haut à gauche passent du monde à l'île et à la ville.", "Sur la carte, le nom d'une ville ou d'un village s'affiche au passage du curseur, ou quand tu la touches du doigt ; le petit rond en haut à gauche les affiche tous.", "Sur téléphone, garde le doigt appuyé sur un bouton ou une image pour lire son infobulle."],
  ["Développer la ville", "Le marteau, en bas, montre les constructions possibles au-dessus de la ville : flèche verte pour construire, grise si une condition manque. Un second clic les referme.", "Un clic sur un bâtiment ouvre sa fenêtre. Deux chantiers tiennent dans la file, sept avec l'administrateur."],
  ["Quêtes et savoir", "Le parchemin, en haut à gauche, ouvre le journal de quêtes. Les quêtes y sont rangées par personnage ; celles de l'architecte débloquent les bâtiments et donnent des ressources.", "L'onglet « Accomplissements » ouvre la salle des trophées : six niches, dix trophées dans chacune. Chaque trophée donne un point de savoir, à dépenser à l'académie.", "Une recherche demande le bon niveau d'académie, des ressources et du temps. Un point de savoir remplace les ressources : la recherche est alors gratuite, mais elle prend le même temps."],
  ["Bonus et inventaire", "Chaque jour, tu choisis un bonus : des ressources, de la faveur ou un objet au hasard. Plus tu reviens de jours d'affilée, meilleur il est, jusqu'au septième jour. Un jour manqué, et la série recommence.", "Les objets se rangent dans l'inventaire, sous la bourse en haut à gauche, et servent quand tu veux sur la ville que tu diriges."],
  ["Armée et population", "Forme les troupes à la caserne et les navires au port. Chaque unité occupe de la population, fournie par la ferme ; elle se libère si l'unité tombe au combat.", "L'armée se voit à droite, sous les héros, dans la vue d'ensemble et en cliquant sur les remparts."],
  ["Combattre", "Choisis une cible sur la carte. Un clic sur le portrait d'une unité la choisit tout entière, un second clic la retire.", "Le simulateur se trouve à l'agora, la place à l'obélisque au centre de la ville (ou l'icône aux épées croisées, en haut), onglet « Simulateur ». Il suit les règles des vraies batailles, sorts et unités mythiques compris ; seuls les héros n'y servent encore que pour les essais."],
  ["Âmes des soldats", `Chaque soldat mort en défendant une ville, un siège ou la garnison d'une île laisse une âme à sa ville. Dans les Remparts ou au Temple, l'onglet « Âmes » le ramène aussitôt pour ${D.reglages.faveurParAme} de faveur, s'il reste de la population libre.`, "Les âmes attendent sans limite de temps. La milice, les navires et les créatures mythiques n'en laissent pas."],
  ["Villages de paysans", "L'œil, en haut à gauche, compte les villages prêts à donner et ouvre leur liste. Bats la garde d'un village de ton île pour le tenir ; un clic sur lui ouvre ensuite cinq boutons.", "Une demande donne des ressources tout de suite, puis le village se repose. Un pillage rapporte le double, mais fait baisser son humeur, comme une demande d'unités. L'humeur remonte avec le temps. Si elle passe sous 25 %, chaque nouvel abus peut soulever le village : il redevient libre et prend les armes. Le risque est écrit sur les boutons.", "Envoie-lui des ressources pour le développer : il donnera plus. Le marché permet aussi d'échanger avec lui, à un taux qui baisse à chaque échange, puis remonte."],
  ["Fonder des villes", "Quand ta première ville a tous ses bâtiments et un Sénat au niveau 10, des bandits prennent une ville de ton île : la quête « Les bandits de l'île » te guide pour la conquérir.", "Chaque ville de plus demande un navire de colons, construit au port. Le port, l'académie et le prix exigés sont faibles au début, puis montent à chaque navire.", "Prendre la cité d'un autre joueur demande aussi la recherche « Conquête ». Les villes tenues par un personnage, comme Phorbas, se prennent sans elle."],
  ["Culture", "Ton niveau culturel fixe le nombre de villes que tu peux avoir : deux au niveau 2, trois au niveau 3. Il monte avec les points de culture, que donnent les marches de la victoire et les festivals, à l'agora, onglet « Culture ».", `Une marche coûte ${D.reglages.culture.marche.points} points de combat : un par unité tuée à un autre joueur, en attaque ou en défense. Un festival coûte beaucoup de ressources et demande une académie ${D.reglages.culture.festival.academie}.`, "La ville des bandits se prend quel que soit ton niveau."],
  ["Espionnage", `La grotte garde l'argent qui paie tes espions : ${nb(ESP.parNiveau)} pièces par niveau, sans limite au niveau ${B.cachette.max}. Ce qui y est déposé ne revient pas à l'entrepôt, et rien ne s'y ajoute tant qu'un espion est en route.`, `Un espion coûte au moins ${nb(ESP.mise)} pièces. Il passe si ta mise dépasse l'argent de la grotte adverse, et la cible n'en sait rien. S'il est pris, ta mise est perdue et sa grotte en perd autant.`, "Le Roi de l'île de l'Oracle reçoit une fois par jour un rapport sur une île entière, dans le menu Influence."],
  ["Mer et sièges", "Toute attaque par la mer demande des navires de transport : 26 soldats par navire. Pour 26 soldats, un navire ; pour 50, deux. Une unité qui occupe plusieurs habitants, comme le cavalier, prend autant de places. Une attaque avec un navire de colons part toujours par la mer, même vers ta propre île.", "Une ville battue n'est pas encore à toi. Le navire de colons l'assiège pendant 24 heures, et ses alliés peuvent attaquer. Envoie des troupes et surtout des navires en renfort au siège : si le navire de colons coule, tout est perdu. S'il tient, la ville est à toi."],
  ["Dieux et sorts", "Le temple honore une divinité par ville. Elle accorde sa faveur, heure après heure, qui paie ses sorts et ses unités mythiques. Changer de divinité fait perdre ses créatures.", "L'éclair, à droite sous le médaillon, ouvre les sorts. Ceux de combat se lancent aussi en préparant une attaque sur la carte. Certains sorts frappent une attaque ennemie pendant qu'elle approche.", "Les créatures ailées traversent la mer sans navire. Arès ajoute la fureur, gagnée en sacrifiant des troupes ou par la Soif de sang."],
  ["La carte", "Dix petites îles forment un arc, une par joueur : trois villes au plus, et personne d'autre ne peut y fonder. Vers le centre viennent cinq grandes îles ouvertes à tous, puis les trois îles des divinités, et l'île centrale.", "Un navire de colons, construit au port, fonde une ville sur un terrain libre."],
  ["Influence et titres", "Chaque ville étend ta zone d'influence, colorée sur la carte ; elle compte double sur une grande île. Le joueur le plus influent d'une grande île en devient Roi : il gagne des points de victoire chaque jour et le pouvoir de l'île. Les autres peuvent alors se liguer contre lui.", "Roi de trois îles, tu es Hégémon : déclenche la guerre ouverte et tiens trois jours pour gagner la partie. Tout se suit dans le menu Influence."],
  ["Îles des divinités", `Au début du monde, un brouillard cache trois îles, jusqu'à leur nom, et personne ne peut y aller ; il se lève après ${D.reglages.brouillard.jours} jours.`, `Un courant divin les relie à toutes les cités, pour que chacun ait les mêmes chances où que soit la sienne : troupes, colons, espions et ressources y arrivent en ${D.reglages.courant.heures} heures, d'où qu'ils partent, et en reviennent de même.`, `${F.voile() ? "Trois îles, trois classements, à découvrir quand le brouillard se lèvera." : "Trois îles, trois classements : offrandes de ressources à Déméter, règne sur la Cité d'Hadès, dons de faveur aux dieux."} Chaque jour à minuit, les trois premiers de chaque île gagnent 3, 2 et 1 points de victoire. Le menu Olympus ouvre les classements. Un navire de colons peut y fonder une ville, qui profite du bonus de l'île.`],
  ["Le marchand", "Il ne vient que si tu as un port. Il reste 8 heures à quai, repart, puis revient dans la journée. Clique sur son bateau, à gauche du port.", "Il vend des troupes et des navires contre de l'argent, sans recherche, et ses échanges te rendent plus que ce que tu donnes."],
  ["Les pirates", "Leurs bateaux croisent sur la carte et pillent des cités au hasard. Ils laissent la tienne tranquille jusqu'à ton premier port. Ils ne tuent personne. Plus il y a de troupes en ville et de remparts, moins ils emportent, et ce qui est caché reste à l'abri.", "Le butin s'entasse à bord : coule le bateau avec des navires de guerre ou des créatures ailées, et tout te revient, avec des troupes en prime.", "Deux jours après le début du monde, les cités pirates apparaissent en pleine mer : un avant-poste facile, un poste de garde moyen et l'île pirate, difficile. Elles restent 48 heures, disparaissent 48 heures, puis reviennent. Elles se prennent avec des troupes et des transports. Le drapeau noir, en haut de la carte, montre où ils sont."],
  ["Le temps", "Ta partie se joue en temps réel : une heure de jeu dure une heure, que le jeu soit ouvert ou fermé. Le bouton marche-arrêt la fige.", "Dans la ville de test, les boutons sous l'heure règlent la vitesse et ▶I avance jusqu'au prochain événement."],
];
function pageAide() {
  const L = AIDE(), D2 = debout(), brut = form["o-aide"], k = brut === undefined ? D2 ? -1 : 0 : +brut, texte = i => `<div class="texte">${L[i].slice(1).map(p => `<p>${p}</p>`).join("")}</div>`;
  return `${reprise()}<div class="aide-b">${bloc("Sujets", L.map(([n], i) => `<button class="sujet-b" data-act="choisir:o-aide:${D2 && i === k ? -1 : i}" ${i === k ? 'aria-current="true"' : ""}>${n}</button>${D2 && i === k ? texte(i) : ""}`).join(""), "", "sujets-b")}${D2 ? "" : bloc(L[k]?.[0] || L[0][0], texte(L[k] ? k : 0))}</div>`;
}
const reglagesCompte = () => !Compte.actif ? "" : Compte.session
  ? bloc("Compte", `<div class="texte"><p>${lie ? "Ta partie te suit sur tous tes appareils." : "Hors connexion : ta partie est gardée sur cet appareil et partira dès le retour d'internet."}</p></div>`, btn("compte:mdp", "Changer le mot de passe", 0, "sec") + btn("deconnexion", "Se déconnecter", 0, "sec"), "", ech(Compte.session.nom))
  : bloc("Compte", `<div class="texte"><p>Sans compte, ta partie reste sur cet appareil.</p></div>`, btn("compte:creation", "Créer un compte") + btn("compte:connexion", "Se connecter", 0, "sec"));
const volume = (id, nom) => `<label class="lg volume"><span>${nom}</span><input type="range" id="${id}" min="0" max="100" step="5" value="${PREFS[id]}" style="--p:${PREFS[id]}%"></label>`;
const coche = (k, nom) => `<label class="lg coche-b"><span>${nom}</span><button class="coche" role="checkbox" aria-checked="${!!PREFS[k]}" aria-label="${nom}" data-act="pref:${k}">${PREFS[k] ? pic("t_ok") : ""}</button></label>`;
const pageSons = () => { const grille = (t, L) => L.length ? bloc(t, `<div class="grille-b">${L.map(([act, n]) => btn(act, n, 0, "sec")).join("")}</div>`, "", "", L.length) : "", voix = (t, f) => grille(t, VOIX.filter(f).map(n => ["ecouterVoix:" + n, n[0] <= "9" ? `${n} ${(TU.etapes[n - 1] || RECIT.etapes.find(e => e.voix === n)).nom.replace("{cite}", ech(cite().nom))}` : nomVoixC(n)]));
  return (PREFS.son ? "" : bloc("Le son est coupé", vide("Active-le pour entendre les sons et les voix."), btn("pref:son", "Activer le son"))) + [["Toucher", v => v < 2], ["Actions", v => v >= 2 && v < 3], ["Événements", v => v >= 3]].map(([t, f]) => grille(t, Object.entries(Sons.RECETTES).filter(([, x]) => f(x[1])).map(([k, x]) => ["ecouter:" + k, x[4]]))).join("")
    + voix("Voix du tutoriel", n => n[0] <= "9") + [["C", "Voix du capitaine"], ["M", "Voix de Velerios"], ["K", "Voix de Skiron"], ["E", "Voix de l'éclaireur"], ["B", "Voix de Phorbas"], ["V", "Voix du paysan"], ["A", "Voix de l'architecte"], ["P", "Voix de la prêtresse"]].map(([l, t]) => voix(t, n => n[0] === l)).join(""); };
const pageReglages = () => `${reglagesCompte()}${reprise()}`
  + bloc("Affichage", `<div class="lg"><span>Taille de l'interface</span><span class="choix-b">${[.85, 1, 1.15, 1.3].map(v => `<button class="btn sec" data-act="taille:${v}" aria-pressed="${PREFS.echelle === v}">${Math.round(v * 100)} %</button>`).join("")}</span></div>${coche("nomsCarte", "Noms des villes et villages sur la carte")}${coche("zones", "Zones d'influence sur la carte")}`)
  + bloc("Sons", coche("son", "Son") + (PREFS.son ? volume("volEffets", "Effets") + volume("volAmbiance", "Ambiance") + volume("volVoix", "Voix") : ""), btn("onglet:sons", "Écouter les sons", 0, "sec"));
// Histoires à rejouer dans la ville de test : action, clé de confirmation, nom, ce qui va changer
const ESSAIS = () => [
  ["essaiTuto", "essaiT", "Le tutoriel", "Ta cité de test repart de zéro et le temps passe à la vitesse réelle, pour suivre le tutoriel comme un nouveau joueur.", 1],
  ["rejouerDiscipline", "", "La discipline d'abord", "", 1],
  ["essaiRuee", "essaiR", "Ruée vers l'argent !", "Ta ville de test revient juste après « Lancer la production » : Sénat 4, ferme 4, entrepôt et production au niveau 2, un village tenu, réserves pleines."],
  ["essaiEspion", "essaiE", SERIE_E.nom, "Ta ville de test revient juste après « Ruée vers l'argent ! », avec une grotte au niveau 3, 20 épéistes et des réserves pleines. Le temps passe à la vitesse réelle."],
  ["essaiTemple", "essaiD", "Le regard des dieux", "Ta ville de test revient au moment où l'académie ouvre : académie 1, Sénat 8, réserves pleines. Le temps passe dix fois plus vite."],
  ["essaiPort", "essaiP", D.voyage.nom, "Ta ville de test revient au moment où le premier port est bâti : port 1, Sénat 12, 20 épéistes, des réserves à voler. Le temps passe à la vitesse réelle."],
  ["essaiBandits", "essaiB", RECIT.nom, "Ta ville de test revient au moment où les bandits arrivent : Sénat 10, port 1, 40 épéistes, navire de colons déjà étudié. Le temps passe à la vitesse réelle : choisis ×60 pour attendre le navire."],
];
function pageEssais() {
  const T = !!S.avantTest, note = t => `<p class="avert-b">${t}${T ? " Ta partie normale ne change pas." : ""}</p>`, g = L => `<div class="grille-b">${L.join("")}</div>`, E = ESSAIS().filter(e => T || !e[4]);
  const histoires = bloc("Rejouer une histoire", g(E.map(([act, k, nom]) => btn(act, k && form[k] ? "Confirmer" : nom, 0, k && form[k] ? "" : "sec"))) + E.filter(e => e[1] && form[e[1]]).map(e => note(`<b>${e[2]}.</b> ${e[3]}`)).join(""), T ? "" : `<span class="petit">Dans la ville de test : ta partie est gardée de côté.</span>`);
  if (!T) return bloc("Ville de test", `<div class="texte"><p>Ouvre une ville où tout est au maximum. Ta partie est gardée de côté.</p></div>`, btn("test", "Ouvrir la ville de test")) + histoires
    + bloc("Remettre le monde à zéro", `<div class="texte"><p>Commence une nouvelle partie dans un monde neuf et efface celle en cours. La difficulté règle la vitesse de développement et l'agressivité des rivaux.</p></div>`, Object.entries(D.reglages.difficultes).map(([k, d]) => btn("neuf:" + k, form.neuf === k ? "Confirmer : tout effacer" : d.nom, 0, form.neuf === k ? "" : "sec")).join(""));
  const zero = form.zero === courante, a = (act, nom, non) => btn(act, nom, non, "sec");
  return bloc("Ville de test", `<div class="texte"><p>${S.aZero ? S.mondeNeuf ? "Le monde est reparti de zéro." : "Ta cité est repartie de zéro." : "Tout est au maximum."} Ta partie normale est gardée de côté, figée.</p></div>`, btn("finTest", "Revenir à ma partie"))
    + bloc("Provoquer", g([a("remplir", "Remplir les réserves"), a("donnerVillages", "Prendre les villages"), a("pirates", "Faire venir les pirates"), a("assautTest", "Subir une attaque"), a("appelerMarchand", "Faire venir le marchand"), S.brouillard ? a("leverBrouillard", "Lever le brouillard") : "", a("essaiBonus", "Bonus : jour suivant"), a("essaiObjets", "Un objet de chaque")]))
    + bloc("Devenir Roi de l'île", g(M.GRANDES.map(i => a("essaiRoi:" + i, D.iles[i].nom, S.titres.roi[i] === "moi")))) + histoires
    + bloc("Remettre à zéro", g([btn("zero", zero ? "Confirmer" : `La cité ${ech(de(cite().nom))}`, 0, zero ? "" : "sec"), btn("mondeZero", form.mondeZ ? "Confirmer" : "Tout le monde de test", 0, form.mondeZ ? "" : "sec")]) + (zero ? note("Bâtiments, ressources, troupes, recherches, quêtes, savoir, or et faveur reviennent au début.") : "") + (form.mondeZ ? note("Un monde neuf remplace celui de la ville de test : tes cités, les rivaux, la carte, les villages, les pirates, les quêtes et le temps repartent du premier jour.") : ""));
}
const vueE = () => debout() ? "Ensemble" : "Vue d'ensemble";
const PAGES = { // titre, contenu, largeur, et « haute » pour les pages qui prennent la hauteur des fenêtres de bâtiments
  travaux: [vueE, () => vueTravaux(), 812, 1], armee: [vueE, () => vueArmee(), 812, 1], villages: [vueE, pageVillages, 812, 1], rapports: ["Rapports", () => RAP.page(), 812],
  messages: ["Messages", pageMessages, 600], rang: ["Classement", pageRang, 560], profil: ["Profil", pageProfil, 560], quete: [() => debout() ? "Journal" : "Journal de quêtes", x => x === "salle" ? pageSalle() : pageQuete(), 820], or: ["Or", pageOr, 560], conseillers: ["Conseillers", pageConseillers, 560], bonus: ["Bonus journalier", () => BON.pageBonus(), 651], inventaire: ["Inventaire", () => BON.pageInventaire(), 780],
  centre: [() => M.cachee(S, D.centre.ile) ? "Île inconnue" : D.centre.nom, () => M.cachee(S, D.centre.ile) ? bloc("Dans le brouillard", `<div class="texte"><p>Le brouillard est ici plus épais que partout ailleurs. Aucun navire n'en a trouvé le bord.</p><p>Personne ne sait quand il se lèvera.</p></div>`) : bloc("La fin du monde", `<div class="texte"><p>C'est ici que se jouera l'événement de fin du monde.</p><p>Ses règles ne sont pas encore écrites : l'île est en place, rien ne s'y passe pour l'instant.</p></div>`), 440],
  influence: ["Influence", () => INFL.page(), 812, 1], fin: ["Fin de la partie", () => INFL.pageFin(), 480],
  large: ["La mer s'ouvre à toi", pageLarge, 560], marchand: ["Marchand phénicien", pageMarchand, 760],
  elan: ["Élan des débuts", pageElan, 440], pirates: ["Pirates", pagePirates, 560], mouvements: [() => debout() ? "En route" : "Mouvements", x => pageMouvements(x), 600], notes: ["Bloc-notes", () => bloc("Tes notes", `<textarea id="notes" aria-label="Tes notes" placeholder="Écris ce que tu veux retenir.">${ech(S.notes || "")}</textarea>`, `<span class="petit">Enregistré tout seul, avec ta partie.</span>`), 480], reglages: ["Réglages", pageReglages, 560], essais: ["Réglages", pageEssais, 560, 1], sons: ["Réglages", pageSons, 560, 1], aide: ["Aide", pageAide, 720, 1], bientot: [x => BIENTOT[x][0], pageBientot, 440],
};

// ---------- Vues ----------
let memoCle, memo; // la scène n'est recomposée que si quelque chose de visible a changé
const memoriser = (cle, f) => cle === memoCle ? memo : (memoCle = cle, memo = f());
const quaiDe = c => S.marchand.cite === c.id ? "marchand" : S.voyage?.c === c.id && M.etatTuto(S).etape.cle === "raid" ? "pirate" : ""; // qui est amarré au port
function vueCite() {
  const c = cite(), enCours = new Set(c.file.slice(0, 1).map(f => f.b)), heure = M.heure(S.t);
  const poss = chantiers ? Object.fromEntries(Object.keys(B).map(b => { const n = M.prochainNiveau(c, b); return [b, { n, etat: n > B[b].max ? "max" : M.refusBatiment(S, c, b) ? "non" : "ok" }]; })) : null;
  return memoriser(JSON.stringify(["cite", c.id, c.niv, [...enCours], Scene.etat(heure), poss, quaiDe(c)]), () => Scene.ville({ nom: c.nom, niv: c.niv, enCours, heure, chantiers: poss, marchand: quaiDe(c) }));
}
function vueCarte() {
  return memoriser(JSON.stringify(["carte", courante, Scene.etat(M.heure(S.t)), S.t < S.protection, S.cites.map(c => [c.joueur, c.niv.conseil, c.ile, c.pnj, !!c.siege]), S.recit.etape, S.recit.vu, S.recit.breche, S.monuments[1].tenant, S.brouillard > S.t, S.villages.map(v => [v.conquis, v.niv, v.conquis && v.pret <= S.t]), cleD(), cleE(), S.cachette?.ile, !!M.etatEspion(S)?.enRoute, cercle, S.trajets.map(m => [m.id, m.genre]), PREFS.zones, M.influence(S).cle, S.titres.roi, S.cites.map(c => M.colosseSur(S, c)), S.pirates.bateaux.map(b => [b.id, b.niv, b.dep, b.enRoute]), S.pirates.cites.map(x => x.id)]), () => Scene.carte(S, courante, cercle, PREFS.zones));
}
const mobiles = () => { if (vue === "carte") Scene.deplacer(S); };

const EFFETS = {
  conseil: n => [["Durée des travaux", Math.round(100 * M.partNiveau(D.partSenat, n)) + " %"]], entrepot: n => [["Capacité par ressource", nb(M.capacite(n))]],
  scierie: n => [["Bois par heure", nb(M.prodNiveau(n))]], carriere: n => [["Pierre par heure", nb(M.prodNiveau(n))]], mine: n => [["Argent par heure", nb(M.prodNiveau(n))]],
  ferme: n => [["Population maximale", nb(M.popFerme(n))]], caserne: n => [["Durée de formation", Math.round(100 * M.partNiveau(D.partFormation, n)) + " %"]], port: n => [["Durée de construction navale", Math.round(100 * M.partNiveau(D.partFormation, n)) + " %"]],
  muraille: n => [["Bonus de défense", "+" + Math.round(n * D.reglages.rempartParNiveau * 100) + " %"]], academie: n => [["Recherches accessibles", Object.values(D.recherches).filter(t => t.aca <= n).length]],
  temple: n => [["Faveur divine par heure", nb(n * D.reglages.faveur.parNiveau)]],
  marche: n => [["Taux d'échange", n ? Math.round(100 * M.tauxMarche({ niv: { marche: n } })) + " %" : "aucun"], ["Charge des convois", nb(500 * n)]], cachette: n => [["Protégé, par ressource", nb(M.cachetteProtege(n))]],
};
// Vue d'ensemble : une case par bâtiment, avec ce que le prochain niveau change, son prix et son bouton
function vueTravaux() {
  const c = cite();
  return bloc(`Bâtiments ${ech(de(c.nom))}`, `<div class="bats-b">${Object.keys(B).map(b => { const n = M.prochainNiveau(c, b), max = n > B[b].max, r = max ? "" : M.refusBatiment(S, c, b), pop = max ? 0 : M.popBat(b, n) - M.popBat(b, n - 1), avant = EFFETS[b](n - 1)[0], apres = max ? null : EFFETS[b](n)[0];
    return `<article class="bat-b"><button class="im-b" data-act="ouvrir:${b}" data-bulle="${ech(B[b].texte)}" aria-label="Ouvrir : ${B[b].nom}">${imB(`icones/bat_${b}.webp`)}<b>${c.niv[b]}</b></button><div><button class="lien" data-act="ouvrir:${b}">${B[b].nom}</button><small>${avant[0]} : <span>${n > 1 ? avant[1] : "aucun"}${apres ? ` → <b>${apres[1]}</b>` : ""}</span></small></div>${max ? `<span class="petit">Niveau maximal</span>` : `<span data-bulle="${ech(r || `Construire le niveau ${n}`)}">${btn("construire:" + b, c.niv[b] || n > 1 ? `Niveau ${n}` : "Construire", r)}</span>`}${max ? "" : cout(c, M.coutBat(b, n, c), M.tempsBat(c, b, n)).replace("</div>", pop ? `<span class="${pop > M.popLibre(S, c) ? "non" : ""}">${ic("pop")}${pop}</span></div>` : "</div>")}</article>`; }).join("")}</div>`, btn("ouvrir:conseil", "Ouvrir le Sénat", 0, "sec"), "", `File : ${c.file.length} sur ${M.placesFile(S, c)}`);
}
const statsUnite = u => { const x = U[u]; return `<div class="stats">${x.mer ? `<span>Attaque ${x.att}</span><span>Défense ${x.defMer}</span>${x.places ? `<span>${x.places} places</span>` : ""}` : `<span>Attaque ${ic(x.type)}${x.att}</span><span>Défense ${ic("c")}${x.def.c} ${ic("t")}${x.def.t} ${ic("j")}${x.def.j}</span><span>Butin ${x.butin}</span>`}${x.vol ? "<span><b>Vole</b></span>" : ""}<span>Vitesse ${x.vit * D.reglages.vitesseUnites}</span><span>${ic("pop")}${x.pop}</span></div>`; };
function vueArmee() { // les forces, puis les troupes ; un clic sur un portrait ouvre la Caserne ou le Port sur cette unité
  const c = cite(), dehors = {}; for (const m of S.trajets) if (m.de === c.id && m.unites) for (const [u, n] of compte(m.unites)) dehors[u] = (dehors[u] || 0) + n;
  for (const [u, n] of compte(M.enGarnison(S, c))) dehors[u] = (dehors[u] || 0) + n;
  const ta = M.attaqueParType(c.unites, c.tech), df = k => M.somme(M.terre(c.unites), u => u.def[k]) * (1 + D.reglages.rempartParNiveau * M.murDe(c));
  const mx = Math.max(1, ...Object.values(ta), df("c"), df("t"), df("j")), barres = (L, f, cl) => `<div class="bilan">${L.map(k => `<span>${ic(k)} ${D.types[k]}</span><div class="tube"><i class="${cl}" style="width:${f(k) / mx * 100}%"></i></div><b>${nb(f(k))}</b>`).join("")}</div>`;
  const cases = lieu => `<div class="armee-b">${Object.keys(U).filter(u => U[u].lieu === lieu && (!U[u].dieu || U[u].dieu === "tous" || U[u].dieu === c.dieu || c.unites[u] > 0)).map(u => `<button class="case-u ${M.verrouUnite(S, c, u) && !c.unites[u] ? "verrou" : c.unites[u] ? "" : "absente"}" data-act="troupe:${u}" data-fiche="armee:${u}" aria-label="${U[u].nom} : ${nb(c.unites[u] || 0)}">${G.portrait(u)}<b>${nb(c.unites[u] || 0)}</b></button>`).join("")}</div>`;
  const D1 = compte(dehors);
  return `<div class="duo-b large">${bloc("Force d'attaque", barres(Object.keys(ta), k => ta[k], "a"))}${bloc("Force de défense, remparts compris", barres(["c", "t", "j"], df, "d"))}</div>`
    + bloc("Troupes terrestres", cases("caserne"), btn("ouvrir:caserne", c.niv.caserne ? "Former des troupes" : "Construire la Caserne", 0, "sec")) + bloc("Flotte", cases("port"), btn("ouvrir:port", c.niv.port ? "Construire des navires" : "Construire le Port", 0, "sec"))
    + (c.forme.length ? bloc("Formations en cours", c.forme.map(f => rangB({ im: G.portrait(f.u), nom: `${f.reste} ${plur(f.u, f.reste)}`, etat: f.proch !== null ? minuterie(f.proch - f.chaque, f.proch + (f.reste - 1) * f.chaque) : "en attente", jauge: f.proch !== null, cl: "suivi" })).join("")) : "")
    + (D1.length ? bloc("Hors de la ville", `<div class="armee-b">${D1.map(([u, n]) => `<span class="case-u" data-fiche="armee:${u}">${G.portrait(u)}<b>${nb(n)}</b></span>`).join("")}</div>`, btn("onglet:mouvements:troupes", "Voir les mouvements", 0, "sec")) : "");
}
// Choix des troupes : portrait avec le nombre présent (un clic les prend toutes, un second les retire), quantité dessous
const selection = (pre, c, liste) => `<div class="troupes">${liste.map(u => { const n = c.unites[u] || 0; return `<div class="choix ${n ? "" : "absente"}"><button class="vign" data-act="max:${pre}${u}:${n && num(pre + u) >= n ? 0 : n}" data-fiche="combat:${u}" aria-label="${U[u].nom} : tout prendre, ${nb(n)}">${G.portrait(u)}<b>${nb(n)}</b></button>${champ(pre + u, U[u].nom)}</div>`; }).join("")}</div>`;
const lire = pre => Object.fromEntries(Object.keys(U).map(u => [u, num(pre + u)]).filter(([, n]) => n > 0));
const listeRes = r => M.RES.map(k => `<span>${ic(k)}${nb(r[k] || 0)}</span>`).join("");
const troupesB = us => compte(us).length ? `<div class="armee-b petite">${compte(us).map(([u, n]) => `<span class="vign" data-fiche="combat:${u}">${G.portrait(u)}<b>${nb(n)}</b></span>`).join("")}</div>` : vide("Personne.");

// ---------- Panneau d'un lieu de la carte ----------
const tete = (t, n, corps, pied) => { titreFen = t; return bloc(n, corps, pied); }, mot = t => `<div class="texte"><p>${t}</p></div>`;
const attaqueB = (ref, genre, pied = "") => { const a = panneauAttaque(ref, genre, 1); return bloc(a.titre, `<div class="texte">${a.corps}</div>`, a.pied + pied); };
function panneauLieu(x) {
  const c = cite();
  if (x === c) return tete(x.nom, `Île ${D.iles[x.ile].nom}`, mot("C'est la cité que tu diriges en ce moment.") + lgs(INFL.villeI(x)), btn("vue:cite", "Entrer dans la cité"));
  if (x.joueur) return tete(x.nom, `Ta cité, île ${D.iles[x.ile].nom}`, lgs(INFL.villeI(x)), btn("diriger:" + x.id, "Diriger cette cité")) + attaqueB(String(x.id), "renfort")
    + (c.niv.marche ? bloc("Convoi de ressources", `<div class="texte"><div class="rang">${M.RES.map(r => `<label for="v-${r}">${ic(r)}</label>${champ("v-" + r, D.ressources[r])}`).join("")}</div></div>`, btn("convoi:" + x.id, "Envoyer"), "", `${nb(M.capaciteMarche(c))} au plus`) : "");
  if (x.siege) return panneauSiege(x); if (x.pnj) return panneauPrise(x);
  const rap = S.rapports.find(r => r.genre === "espion" && (r.ref === String(x.id) && r.vu || r.villes?.some(v => v.id === x.id))), vu = rap && { t: rap.t, vu: rap.vu || rap.villes.find(v => v.id === x.id) };
  const espion = bloc("Espionnage", (vu ? `<div class="texte"><p>Vu ${moment(vu.t).toLowerCase()} :</p></div>${troupesB(vu.vu.unites)}` : "") + (c.niv.cachette ? mot("L'espion passe si ta mise dépasse l'argent de la grotte adverse. Il coûte au moins ${nb(ESP.mise)} pièces.") : mot("Ses troupes sont inconnues. Construis une grotte pour former des espions.")), c.niv.cachette ? `${champ("e-n", "Mise de l'espion")}${btn("espionner:" + x.id, "Envoyer l'espion")}` : btn("ouvrir:cachette", "Voir la Grotte", 0, "sec"), "", c.niv.cachette ? `${nb(c.coffre)} argent` : "");
  const prete = M.sortPrete(S, c, x.id), magie = c.dieu && c.niv.temple ? bloc(`Magie ${de(D.dieux[c.dieu])}`, Object.keys(D.sorts).filter(s => D.sorts[s].dieu === c.dieu && D.sorts[s].cible.includes("rival") || s === prete).map(s => { const r = M.refusSort(S, c, s, "rival", x.id); return `<div class="rang-b" data-fiche="sort:${s}"><i class="im-b">${G.sort(s)}</i><div><b>${D.sorts[s].nom}</b>${r ? `<small class="non">${r}</small>` : ""}</div><span class="etat-b">${s === prete ? "offert" : `${pic("i_eclair")}${D.sorts[s].faveur}`}</span><span>${btn(`lancer:${s}:rival:${x.id}`, "Lancer", r)}</span></div>`; }).join("") || vide("Aucun de ses sorts ne vise une cité rivale."), "", "", `Faveur : ${nb(M.faveur(S, c))}`) : "";
  const rites = S.rites && M.etatTuto(S), attaque = attaqueB(String(x.id), "attaque"); // pendant les rites du temple, le sort à lancer passe devant
  return tete(x.nom, `Cité rivale, île ${D.iles[x.ile].nom}`, lgs([["Sénat", `niveau ${x.niv.conseil}`], ["Remparts", `niveau ${x.niv.muraille}`], ["Divinité", x.dieu && x.niv.temple ? D.dieux[x.dieu] : "aucune"], ...INFL.villeI(x)])) + (rites ? magie + attaque + espion : attaque + espion + magie);
}
function panneauSiege(x) { // ville battue, que le navire de colons doit encore tenir
  const Q = x.siege, us = M.troupesSiege(x), A = assauts().filter(m => m.vers === String(x.id)), flotte = M.somme(M.mer(us), u => u.defMer);
  return tete(x.nom, `Tu l'assièges, île ${D.iles[x.ile].nom}`, lgs([["La ville sera à toi dans", minuterie(Q.debut, Q.fin), "fort"], ["Défense en mer", flotte ? nb(flotte) : "aucune", flotte ? "" : "mauvais"], ...A.map(m => [`${ech(m.depuis?.nom || S.cites[m.de].nom)} attaque${m.depuis ? "nt" : ""} dans`, minuterie(m.dep, m.arr), "mauvais"])]) + mot("Garde le navire de colons à flot jusqu'au bout. S'il coule, le siège est rompu."), Q.recit ? "" : btn("leverSiege:" + x.id, form.leverS ? "Confirmer : abandonner la ville" : "Lever le siège", 0, form.leverS ? "" : "sec"))
    + attaqueB(String(x.id), "renfort") + bloc("Troupes du siège", troupesB(us));
}
function panneauPrise(x) { // ville des bandits : sa garnison est connue
  const c = cite(), e = M.etatRecit(S), us = lire("a-"), p = compte(us).some(([u]) => !U[u].mer) ? M.pronostic(S, c, String(x.id), us) : null;
  const transports = S.recit.etape === RECIT.etapes.findIndex(q => q.cle === "conquete") + 1 && manqueTransports(c) ? `<div class="texte">${transportsRecit(c)}</div>` : "";
  return tete(x.nom, `Tenue par les bandits de ${RECIT.chef}, île ${D.iles[x.ile].nom}`, (e ? mot(`<b>${RECIT.nom}, étape ${e.i} sur ${e.n}.</b> ${e.fait ? "Étape accomplie." : texteRecit(e.etape.consigne, e)}`) : "") + troupesB(x.unites), e?.fait ? btn("recit", "Continuer l'histoire") : "")
    + attaqueB(String(x.id), "attaque") + (p || transports ? bloc("Avant de partir", (p ? `<div class="texte"><p class="${{ sur: "oui", risque: "", perdu: "non" }[p]}"><b>${{ sur: "Victoire certaine avec ces troupes.", risque: "Issue incertaine : la chance décidera. Envoie plus de troupes.", perdu: "Défaite certaine : il faut plus de troupes." }[p]}</b></p>${us.colon ? "" : "<p>Sans navire de colons dans l'attaque, la ville ne changera pas de maître.</p>"}</div>` : "") + transports, transports ? btn("troupe:transport", "Construire un navire de transport", 0, "sec") : "") : "");
}
function panneauTerrain(t) {
  const c = cite(), i = D.iles[t.ile], us = { colon: 1 }, r = M.refusTrajet(S, c, t.id, us, "fondation"), d = D.monuments.find(m => m.ile === t.ile), n = c.unites.colon || 0;
  const k = M.proprietaire(S, t.ile), nomIle = d ? d.titre : `Île ${i.nom}`;
  if (k && k !== "moi") return tete(nomIle + " : terrain réservé", `Île de départ ${de(S.cites[k].nom)}`, mot(`Cet emplacement est réservé au maître ${de(S.cites[k].nom)}. Il se libère seulement si ce joueur perd toutes ses cités.`));
  return tete(nomIle + " : terrain libre", "Personne n'y habite encore", mot(`Un navire de colons y fonde une nouvelle ville, que tu dirigeras.${k ? " Cette île est la tienne : personne d'autre ne peut y fonder." : i.genre === "grande" ? " Cette grande île est ouverte à tous les joueurs." : ""}`) + (i.bonus ? lgs([["Bonus de l'île", F.bonusTexte(i.bonus).replace(/^./, x => x.toUpperCase())]]) : ""))
    + bloc("Fonder une ville", lgs([[`Navires de colons à ${ech(c.nom)}`, nb(n), n ? "" : "mauvais"], [M.divine(t) ? "Par le courant divin" : "Durée du trajet", duree(M.dureeTrajet(c, t, us))]]) + (r && n ? `<div class="texte"><p class="non">${r}</p></div>` : "") + (n ? "" : `<div class="texte">${exigences(c)}</div>`), btn(`fonder:${t.id}`, "Envoyer les colons", r) + (n ? "" : btn("troupe:colon", "Construire un navire de colons", 0, "sec")));
}
function panneauPirate(ref) {
  const x = M.lieu(S, ref), c = cite(), E = D.reglages.pirates; if (!x) return tete("Pirates", "Disparus", mot("Ces pirates ne sont plus là."), btn("page:pirates", "Voir les autres pirates", 0, "sec"));
  const essai = c.niv.conseil ? btn("essayer:" + ref, "Essayer dans le simulateur", 0, "sec") : "", butin = cale(x) ? `<span class="cout">${listeRes(x.cale)}</span>` : "aucun", petit = t => `<span class="petit">${t}</span>`, garde = nom => lgs([[nom, ""]]) + troupesB(x.unites);
  if (ref[0] === "p") return tete(x.nom, `Difficulté ${TRIO[x.type].force}, niveau ${x.niv}`, lgs([["Disparaît dans", minuterie(0, x.fin)], ["Remparts", `niveau ${x.tombe ? 0 : x.mur}`], ["Trésor", butin], x.tombe && ["Garnison", "battue"]]) + (x.tombe ? "" : garde("Garnison")), (x.tombe ? "" : essai) + petit(x.tombe ? "Il ne reste qu'à emporter le trésor." : `La première victoire donne aussi des troupes${TRIO[x.type].navires ? " et des navires" : ""}.`)) + attaqueB(ref, "attaque");
  if (x.recit) return tete(x.nom, "Le bateau de Skiron", lgs([["Butin à bord", butin]]) + garde("Équipage") + (x.enRoute ? mot("Il file vers son île, toutes voiles dehors.") : "")) + (x.enRoute ? "" : attaqueB(ref, "attaque"));
  const v = x.cible === null ? null : S.cites[x.cible], moi = v?.joueur, part = Math.round(M.partPillee(x, moi ? v : c) * 100), q = moi ? v : c;
  return tete(x.nom, `Bateau pirate, niveau ${x.niv}`, lgs([["Cap", x.enRoute ? (v ? "vers " + ech(v.nom) : "au hasard des vagues") : "à l'ancre", moi ? "mauvais" : ""], moi && ["Arrivée dans", minuterie(0, x.arr)], [`Défense de ${ech(q.nom)}`, `${nb(M.defensePirates(q))} (il faut ${nb(M.equipagePirate(x) * E.tenue)} pour les repousser)`], ["Ils y prendraient", part ? part + " % des ressources à découvert" : `<span class="oui">rien</span>`, part ? "mauvais" : ""], ["Butin à bord", butin]]) + garde("Équipage"), essai + petit("Coulé, il rend son butin et quelques troupes te rejoignent.")) + attaqueB(ref, "attaque");
}
const prixSorts = L => L.reduce((s, x) => s + D.sorts[x].faveur, 0);
function panneauAttaque(ref, genre, morceaux) { // morceaux : titre, corps et boutons séparés, pour un cadre
  const c = cite(), cache = ref === "k", v = M.lieu(S, ref), mer = c.ile !== v.ile, bateau = ref[0] === "b" && !v.recit, liste = Object.keys(U).filter(u => !(M.enMer(ref) && u === "colon") && !(bateau && !M.abordable(u)) && u !== "milice" && c.unites[u] > 0 && !(genre === "attaque" && U[u].sacrifice) && !(u === "colon" && ref === "m1") && (mer || !U[u].mer || (genre === "renfort" ? ref[0] !== "v" && !(v.siege && u === "colon") : ref[0] !== "v" && (u === "colon" || c.unites.colon > 0))));
  const complete = genre === "attaque" && !mer ? Object.keys(U).filter(u => liste.includes(u) || (U[u].lieu === "caserne" && !U[u].dieu)) : liste; // à terre, toutes les unités ordinaires sont montrées, même absentes
  const retours = S.trajets.filter(m => m.genre === "retour" && m.de === c.id && m.unites).sort((a, b) => a.arr - b.arr), attente = retours.length ? `<p class="note">En chemin vers ${ech(c.nom)} : ${retours.map(m => `${compte(m.unites).map(([u, n]) => `${nb(n)} ${plur(u, n)}`).join(", ")}, dans ${minuterie(m.dep, m.arr)}`).join(" ; ")}.</p>` : "";
  const titre = genre === "renfort" ? "Envoyer des troupes" : "Attaquer", rendu = (corps, pied) => morceaux ? { titre, corps, pied } : `<h3>${titre}</h3>${corps}${pied ? `<div class="rang">${pied}</div>` : ""}`; let s = "";
  if (!liste.length) return rendu((complete.length ? selection("a-", c, complete) : "") + `<p class="note">Aucune troupe ${bateau ? "capable de l'aborder" : "disponible"} à ${ech(c.nom)}.</p>` + attente, "");
  const us = lire("a-"), r = M.refusTrajet(S, c, ref, us, genre), parMer = M.parLaMer(c, v, us, genre), T = M.transportsRequis(us, c.tech), a = M.attaqueParType(us, c.tech);
  if (parMer && !bateau && (T || us.transport)) s += `<p class="${T > (us.transport || 0) ? "non" : "oui"}"><b>Navires de transport : ${nb(us.transport || 0)} sur ${nb(T)} ${T > 1 ? "nécessaires" : "nécessaire"}</b> (${M.places({ transport: 1 }, c.tech)} places chacun)</p>`; // au-dessus des troupes : visible sans faire défiler
  s += selection("a-", c, complete) + attente;
  if (genre === "attaque" && c.dieu && c.niv.temple) { const L = Object.keys(D.sorts).filter(x => D.sorts[x].dieu === c.dieu && D.sorts[x].cible.includes("attaque")), pris = form["a-sorts"] || [], prix = prixSorts(pris);
    if (L.length) s += `<div class="sorts-a"><b>Sorts ${de(D.dieux[c.dieu])}</b>${L.map(x => `<button class="sort-s" data-act="sortAttaque:${x}" aria-pressed="${pris.includes(x)}" data-fiche="sort:${x}">${G.sort(x)}${D.sorts[x].nom} (${D.sorts[x].faveur})</button>`).join("")}<span class="${prix > M.faveur(S, c) ? "non" : ""}">${prix ? `${nb(prix)} sur ` : ""}${nb(M.faveur(S, c))} faveur</span></div>`; }
  if (compte(us).length) s += `<div class="effet"><span>${M.divine(v) ? "Par le courant divin, arrivée dans" : "Arrivée dans"}</span><b>${duree(M.rejoindre(S, c, ref, us).d)}</b>${genre === "attaque" ? `${Object.keys(a).filter(k => a[k]).map(k => `<span>Attaque (${D.types[k].toLowerCase()})</span><b>${nb(a[k])}</b>`).join("")}${ref === "m1" || bateau || cache || v.recit ? "" : `<span>Butin transportable</span><b>${nb(M.somme(M.terre(us), u => u.butin))}</b>`}` : ""}${parMer && !bateau ? `<span>Soldats à bord</span><b class="${M.popABord(us) > M.places(us, c.tech) ? "non" : ""}">${nb(M.popABord(us))} sur ${nb(M.places(us, c.tech))} places</b>` : ""}</div>`;
  if (genre === "attaque" && parMer && M.sait(c, "percee")) s += `<label class="percee" data-bulle="${D.recherches.percee.texte}"><button class="coche" role="checkbox" aria-checked="${!!form["a-percee"]}" aria-label="Attaquer par percée" data-act="bascule:a-percee">${form["a-percee"] ? pic("t_ok") : ""}</button>Attaquer par percée</label>`; if (genre === "attaque") s += INFL.caseVent(c, ref, us);
  return rendu(s + (r && compte(us).length ? `<p class="non">${r}</p>` : ""), `${btn(`envoyer:${ref}:${genre}`, genre === "renfort" ? "Envoyer" : "Lancer l'attaque", r || (genre === "attaque" && form["a-vent"] && /^\d+$/.test(ref) && M.refusVent(S, c, ref, us, genre)))}<button class="btn sec" data-act="toutes">Tout sélectionner</button>`);
}

// Fenêtres des bâtiments : fenetres.js
const F = Fenetres({ get S() { return S; }, get form() { return form; }, cite, nb, ech, de, duree, btn, cout, champ, num, ic, pic, plur, compte, minuterie, statsUnite, moment, EFFETS, lire, panneauAttaque: (r, g) => panneauAttaque(r, g), mesTrajets, ligneTrajets: x => pageMouvements(x), objet: (o, n) => BON.image(o, n) });
// Rapports et notifications : rapports.js
const RAP = Rapports({ get S() { return S; }, get form() { return form; }, get ouvert() { return ouvert; }, get rapportOuvert() { return rapportOuvert; }, nb, ech, de, btn, ic, pic, plur, compte, moment, joueur: () => Compte.session?.nom || "Toi", debout: () => debout(), objet: (o, n) => BON.image(o, n) });
// Bonus journalier et inventaire : bonus.js
const INFL = Influence({ get S() { return S; }, get form() { return form; }, nb, ech, de, btn, minuterie, plur, compte, moment, pic, zones: () => PREFS.zones });
const BON = Bonus({ get S() { return S; }, get form() { return form; }, cite, nb, ech, btn, duree, minuterie, pic, plur });
function placesNotif() { // hauteur libre sous la colonne de droite, une notification prenant 48
  const z = echelle(), h = innerHeight / z; if (couche()) return 2; return Math.max(2, Math.min(6, Math.floor((h - (debout() ? 100 : 8) - $("#h-droite").offsetTop - Math.max(...[...$("#h-droite").children].map(e => e.offsetTop + e.offsetHeight))) / 48)));
}
let reduites = [];
function contenu() { // titre, HTML et largeur de la fenêtre ouverte
  const P = PAGES[ouvert.page]; if (P) return [typeof P[0] === "function" ? P[0](ouvert.x) : P[0], P[1](ouvert.x), P[2], P[3]];
  if (ouvert.village) { const v = M.lieu(S, ouvert.village); return [F.titreV(v, ouvert.o), F.village(v, ouvert.o, debout()), couche() ? 640 : 710]; }
  if (ouvert.bat) return [`${F.titreIles(ouvert.bat) || (ouvert.bat === "agora" ? "Agora" : B[ouvert.bat].nom)} (Ville ${de(cite().nom)})`, F.fenetre(ouvert.bat), 812];
  const h = ouvert.cachette ? panneauCachette() : ouvert.pirate ? panneauPirate(ouvert.pirate) : ouvert.terrain ? panneauTerrain(M.lieu(S, ouvert.terrain)) : panneauLieu(S.cites[ouvert.cite]); return [titreFen, h, S.cites[ouvert.cite]?.pnj ? 600 : 440];
}
function vif() { // pendant qu'un curseur glisse, seuls les éléments « vif » changent
  const t = document.createElement("template"); t.innerHTML = contenu()[1]; const A = document.querySelectorAll("#panneau .vif"), N = t.content.querySelectorAll(".vif"); if (A.length !== N.length) return;
  A.forEach((e, i) => { const n = N[i]; if (e.tagName === "INPUT") { if (e !== document.activeElement) e.value = n.getAttribute("value"); if (n.style.cssText) e.style.cssText = n.style.cssText; } else { if (e.innerHTML !== n.innerHTML) e.innerHTML = n.innerHTML; e.className = n.className; if ("disabled" in e) e.disabled = n.disabled; } });
}

function rendre() {
  conter();
  if (!S.cites[courante]?.joueur) courante = S.cites.find(c => c.joueur).id;
  const guide = M.etatTuto(S); if (guide) { courante = guide.c.id; chantiers = false; if ((guide.voyage || guide.bandits) && !bloque && !pause) vueVoyage(guide); } // le tutoriel se joue dans la première ville
  cadrer(); const v = $("#vue"); v.className = "plan" + (vue === "cite" || PREFS.nomsCarte ? "" : " sansnoms");
  poser("#vue", vue === "carte" ? vueCarte() : vueCite()); Scene.montrer(vue);
  dessinerBarre(); if (M.guideActif(S)) poser("#h-recit", ""); else dessinerRecit(); dessinerGauche(); dessinerDroite(); dessinerBas();
  const f = $("#fen"); f.hidden = !ouvert;
  if (ouvert) {
    const [titre, html, large, haute] = contenu(); f.classList.toggle("haute", !!haute); f.classList.toggle("batiment", !!ouvert.bat || ouvert.page === "rapports"); f.classList.toggle("village", !!ouvert.village); f.classList.toggle("quetes", ouvert.page === "quete"); f.classList.toggle("trophees", ouvert.page === "quete" && ouvert.x === "salle");
    f.style.width = large + "px"; $("#fen-nom").textContent = titre; poser("#fen-onglets", ouvert.page === "rapports" ? RAP.onglets() : ouvert.bat ? F.onglets(ouvert.bat) : ouvert.village && !debout() ? F.ongletsV(M.lieu(S, ouvert.village), ouvert.o) : ouvert.page ? ongletsPage() : ""); poser("#panneau", html); placerFen();
  }
  poser("#h-reduites", reduites.map((r, i) => `<span><button data-act="restaurer:${i}">${ech(r.titre)}</button><button class="x" data-act="oter:${i}" aria-label="Fermer ${ech(r.titre)}">×</button></span>`).join(""));
  const Q = S.pirates, menaces = raidsPirates().length; poser("#h-pirates", INFL.bandeau() + (vue === "carte" || Q.cites.length || menaces ? `<button class="${menaces ? "alerte" : ""}" data-act="page:pirates"><img src="${Scene.url("carte/drapeau_pirate.webp")}" alt=""><span>${menaces ? `Raid pirate dans ${minuterie(0, Math.min(...raidsPirates().map(b => b.arr)))}` : Q.cites.length ? `Cités pirates : ${minuterie(0, Q.cites[0].fin)}` : "Pirates"}</span></button>` : "") + (hote() ? `<button data-act="marchand"><img src="${Scene.url("marchand/buste.webp")}" alt=""><span>Marchand à quai : ${minuterie(0, S.marchand.fin)}</span></button>` : "") + (M.elan(S, cite()) ? `<button data-act="page:elan" data-bulle="${BONUS_TUTO}">${signeElan}<span>+50 % : ${minuterie(0, S.elanFin)}</span></button>` : ""));
  $("#pause").hidden = !pause; dessinerTuto(); direTuto(); temps(); mobiles();
  if (Date.now() > avisFin && $("#avis").textContent) $("#avis").textContent = "";
  if (!bloque) RAP.notifier($("#h-notifs"), placesNotif(), M.guideActif(S));
  sonnerEvenements(); Sons.decor({ carte: vue === "carte", nuit: M.estNuit(S.t), chantier: vue === "cite" && cite().file.length > 0 });
}
function ouvrir(o) { ouvert = o; liste = ""; for (const k in form) if (/^(a|e|v|of|dv|tr|mp)-/.test(k)) delete form[k]; $("#panneau").scrollTop = 0; $("#panneau")._h = null; }
function allerA(x, y) { vue = "carte"; delete form["co-x"]; delete form["co-y"]; Scene.montrer("carte"); poser("#vue", vueCarte()); Scene.allerA((x - 400) * UNITE_CARTE, (y - 400) * UNITE_CARTE, .9); liste = ""; }

const texteAlerte = () => { const m = S.messages[0]; return m?.genre === "pirates" && S.t - m.t < 120 ? m.texte : "Une attaque ennemie est en route"; };
function suivreM(m) { // ouvre l'endroit dont parle un message
  const v = S.messages.find(x => x.id === m.id); if (v) v.lu = true; if (S.cites[m.c]?.joueur) courante = m.c; ouvert = null;
    if (m.u) ACTIONS.troupe(m.u); else if (m.b) ouvrir({ bat: m.b }); else if (m.genre === "etude") ouvrir({ bat: "academie" }); else if (m.genre === "sort") ouvrir({ bat: "temple" }); else if (m.genre === "culture") ACTIONS.culture(); else if (m.genre === "marchand" && hote()) ACTIONS.marchand(); else if (m.genre === "podium") ouvrir({ bat: "olympe" }); else if (m.genre === "offrande") ouvrir({ bat: "m0" });
    else if (m.genre === "assaut" && !/oalition|uerre ouverte/.test(m.texte)) ouvrir({ page: "mouvements", x: "troupes" }); else if (["assaut", "titre"].includes(m.genre)) { form["o-infl"] = S.guerre || S.coalitions.length ? "ev" : "titres"; ouvrir({ page: "influence" }); } else ACTIONS.page({ pirates: "pirates", objet: "inventaire", revolte: "villages", siege: "villages", quete: "quete", recit: "quete", tuto: "quete", troupes: "armee", travaux: "travaux" }[m.genre] || "messages");
}
// ---------- Actions ----------
const ACTIONS = {
vue: v => { vue = v; ouvert = cercle = null; liste = ""; delete form["co-x"]; delete form["co-y"]; if (v === "carte") Scene.viser(cite()); },
  monde: () => { ACTIONS.vue("carte"); Scene.cadrerCarte(.01); }, ile: () => { ACTIONS.vue("carte"); const p = Scene.place(cite()); Scene.montrer("carte"); Scene.allerA(p.x, p.y, .9); },
  page: (p, x) => { const meme = ouvert?.page === p && (ouvert.x === x || p === "quete") && !(p === "rapports" && rapportOuvert); if (p === "rapports") for (const k in form) if (/^rap-/.test(k)) delete form[k]; ouvrir(meme ? null : { page: p, x }); rapportOuvert = null; delete form.neuf; if (p === "quete") { S.queteVue = true; quetesOuvertes(); salleOuverte(); if (ouvert && !pretsQ() && pretsT()) ouvert.x = "salle"; } }, // seul un trophée attend : on entre dans la salle
  nicheT: v => { choixV = v; choixT = gagneT = null; if (debout()) setTimeout(() => $(".vitrine-t")?.scrollIntoView({ block: "end", behavior: "smooth" }), 50); }, trophee: i => { choixV ||= $(".niche-t[aria-current]")?.dataset.act.slice(7); choixT = +i; gagneT = null; },
  recevoirT: v => { const i = M.quetesEnCours(S).find(e => e.voie.id === v)?.i, r = M.encaisserQuete(S, cite(), v); if (r) return r; Sons.jouer("quete"); choixV = v; choixT = i; gagneT = { v, i, t: Date.now() }; avis(`${rangT(i)[1]} : +1 point de savoir`); },
  onglet: (p, x) => ouvrir({ page: p, x }), liste: n => { liste = liste === n ? "" : n; }, voirvillage: v => { const x = M.lieu(S, v); versVille(x); ACTIONS.vue("carte"); Scene.viser(x); ouvrir({ village: v, o: "demande" }); },
  voisine: d => { const L = S.cites.filter(c => c.joueur), i = L.indexOf(cite()); courante = L[(i + +d + L.length) % L.length].id; if (vue === "carte") Scene.viser(cite()); },
  signet: () => { const p = ici(), L = S.signets ||= []; if (L.some(q => q.x === p.x && q.y === p.y)) return "Ce lieu est déjà enregistré"; const pres = [...S.cites, ...S.villages].map(l => [l, Math.hypot(Scene.place(l).x / UNITE_CARTE + 400 - p.x, Scene.place(l).y / UNITE_CARTE + 400 - p.y)]).sort((a, b) => a[1] - b[1])[0]; L.push({ ...p, nom: pres[1] < 8 ? pres[0].nom : "Lieu " + (L.length + 1) }); avis("Lieu enregistré"); },
  oublier: i => { S.signets.splice(+i, 1); }, allera: (x, y) => allerA(+x, +y), aller: () => { const p = ici(), x = form["co-x"] ? num("co-x") : p.x, y = form["co-y"] ? num("co-y") : p.y; const [X, Y] = CARTE.taille.map(v => 400 + Math.floor(v / UNITE_CARTE)); if (x < 400 || x > X || y < 400 || y > Y) return `Coordonnées hors de la carte (400 à ${X}, 400 à ${Y})`; allerA(x, y); },
  ecouter: k => { Sons.jouer(k); }, redire: n => { if (!PREFS.son || !PREFS.volVoix) return "La voix est coupée : règle-la dans les Réglages"; voixQ = { S, n }; Sons.dire(n, true); }, ecouterVoix: n => { essaiVoix = n; voixQ = null; Sons.dire(n, true); }, pref: k => { PREFS[k] = !PREFS[k]; garderPrefs(); }, taille: v => { PREFS.echelle = +v; posFen = null; garderPrefs(); },
  activer: () => { const r = M.activerAdmin(S); if (r) { ouvrir({ page: "or" }); return r; } avis("L'administrateur est à ton service"); }, achatOr: n => M.acheterOr(S, cite(), +n),
  compte: m => ecran(m), deconnexion: () => { deconnecter(); },
  quitter: () => { pause = true; Sons.regler({ ambiance: 0 }); sauver(true); }, reprendre: () => { pause = false; reglerSons(); avant = performance.now(); },
  marteau: () => { const o = vue === "cite" && chantiers; if (vue !== "cite") ACTIONS.vue("cite"); chantiers = !o; if (chantiers) ouvert = null; }, // un clic ouvre, un clic ferme
  troupe: u => { const l = U[u].lieu; if (l) form["sel-" + l] = u; ouvrir({ bat: l || "ferme" }); }, annulerForme: i => M.annulerFormation(S, cite(), +i),
  ouvrir: b => { if (b === "agora") form["o-agora"] = "simulateur"; ouvrir({ bat: b }); }, culture: () => { form["o-agora"] = "culture"; ouvrir({ bat: "agora" }); }, villeC: i => { courante = +i; },
  defiler: i => { const r = M.defiler(S, S.cites[i]); if (r) return r; avis(`La marche de la victoire commence à ${S.cites[i].nom}`); }, feter: i => { const r = M.feter(S, S.cites[i]); if (r) return r; avis(`Le festival commence à ${S.cites[i].nom}`); },
  village: v => { const x = M.lieu(S, v); versVille(x); if (!x.conquis || !villesDe(x).length || M.assiege(S, x)) return ouvrir({ village: v }); ouvert = null; cercle = cercle === v ? null : v; if (cercle) degager(x); },
  ov: (v, o) => { if (ouvert?.village === v) ouvert.o = o; else ouvrir({ village: v, o }); }, villeV: c => { courante = +c; }, terrain: t => ouvrir({ terrain: t }), lieu: c => { ouvrir({ cite: +c }); }, fermer: () => { if (ouvert?.page === "messages") for (const m of S.messages || []) m.lu = true; ouvert = null; },
  reduire: () => { reduites = [...reduites.filter(r => r.titre !== $("#fen-nom").textContent), { o: ouvert, titre: $("#fen-nom").textContent }].slice(-5); ouvert = null; },
  restaurer: i => { const [r] = reduites.splice(+i, 1); if (r) ouvrir(r.o); }, oter: i => { reduites.splice(+i, 1); },
  choisir: (k, v) => { form[k] = v; if (k === "sel-dieu") delete form["conf-dieu"]; }, negociant: () => { const r = M.activerNegociant(S); if (r) { ouvrir({ page: "or" }); return r; } avis("Le négociant est à ton service"); },
  remise: b => { const r = M.construire(S, cite(), b, true); if (r === "Pas assez d'or") ouvrir({ page: "or" }); return r; },
  vitesse: v => { if (reel()) return "Ta partie se joue en temps réel"; S.vitesse = +v; }, zoom: k => Scene.zoomer(+k), viser: () => { if (vue === "carte") Scene.viser(cite()); else Scene.recentrer(); },
  saut: () => { if (reel()) return "Ta partie se joue en temps réel"; const n = S.rapports.length && S.rapports[0].id, att = S.alerte; if (!M.avancer(S, 12 * 3600, true)) avis("Rien de nouveau en 12 heures"); else if (S.alerte !== att) { avis(texteAlerte()); sonnerAlerte(); } else if (S.rapports[0]?.id !== n) avis("Nouveau rapport"); else if (S.messages[0]?.t === S.t && ["pirates", "marchand"].includes(S.messages[0].genre)) avis(S.messages[0].texte); },
  construire: b => M.construire(S, cite(), b), annuler: i => M.annulerConstruction(S, cite(), +i),
  recruter: u => { const r = M.recruter(S, cite(), u, num("r-" + u)); if (!r) delete form["r-" + u]; return r; },
  etudier: (t, s) => M.etudier(S, cite(), t, s === "savoir"), milice: () => M.leverMilice(S, cite()),
  echanger: () => { const r = M.echanger(S, cite(), form["m-de"] || "b", form["m-vers"] || "p", num("m-n")); if (!r) delete form["m-n"]; return r; },
  deposer: () => { const r = M.deposerArgent(S, cite(), num("c-n")); if (!r) delete form["c-n"]; return r; },
  espionner: (x, k = "e-n") => { const r = M.espionner(S, cite(), x, x === "k" ? ESP.argent : num(k)); if (!r) { delete form[k]; avis("L'espion est parti"); } return r; },
  convoi: x => { if (x === undefined) x = form["mc-vers"]; const r = M.ravitailler(S, cite(), x, { b: num("v-b"), p: num("v-p"), a: num("v-a") }); if (!r) { for (const k of M.RES) delete form["v-" + k]; avis("Le convoi est parti"); } return r; },
  temple: o => { form["o-temple"] = o; delete form["conf-dieu"]; if (ouvert?.bat !== "temple") ouvrir({ bat: "temple" }); },
  ressusciter: u => { const n = Math.min(num("am-" + u), M.maxAmes(S, cite(), u)), r = M.ressusciter(S, cite(), u, n); if (r) return r; delete form["am-" + u]; Sons.jouer("priere"); avis(`${nb(n)} ${plur(u, n)} de retour à ${cite().nom}`); },
  ressusciterTout: () => { const n = Object.values(M.planAmes(S, cite())).reduce((s, v) => s + v, 0), r = M.ressusciterTout(S, cite()); if (r) return r; for (const k in form) if (/^am-/.test(k)) delete form[k]; Sons.jouer("priere"); avis(`${nb(n)} ${n > 1 ? "soldats" : "soldat"} de retour à ${cite().nom}`); },
  voirAmes: id => { if (id && S.cites[id]?.joueur) courante = +id; form["o-temple"] = form["o-muraille"] = "ames"; ouvrir({ bat: cite().niv.temple ? "temple" : "muraille" }); },
  assautTest: () => { if (!S.avantTest) return "Ce bouton sert dans la ville de test"; const r = M.assautTest(S, cite()); if (r) return r; avis("Une attaque arrive dans une minute de jeu"); },
  venerer: d => { const c = cite(); if (c.dieu && c.dieu !== d && form["conf-dieu"] !== d) { form["conf-dieu"] = d; return; } delete form["conf-dieu"]; const r = M.choisirDieu(S, c, d); if (r) return r;
    if (S.avantTest && !S.aZero) { S.faveur[d] = D.reglages.faveur.max; if (d === "ares") S.fureur = D.reglages.fureurMax; } Sons.jouer("priere"); avis(`${c.nom} se place sous la protection ${de(D.dieux[d])}`); },
  lancer: (s, g, ref) => { const n = S.rapports[0]?.id, r = M.lancerSort(S, cite(), s, g, ref); if (r) return r; { const d = D.sorts[s].dieu; Sons.jouer(Sons.RECETTES["sort_" + d] ? "sort_" + d : "sort"); } const q = S.rapports[0]; if (q && q.id !== n) { q.lu = true; if (q.genre === "espion") { ouvrir({ page: "rapports" }); rapportOuvert = q.id; } else return `${D.sorts[s].nom} : ${q.texte}`; } avis(`${D.sorts[s].nom} : le sort est lancé`); },
  sortAttaque: s => { const L = form["a-sorts"] || []; form["a-sorts"] = L.includes(s) ? L.filter(x => x !== s) : [...L, s]; },
  envoyer: (x, g) => { const L = g === "attaque" ? form["a-sorts"] || [] : []; if (prixSorts(L) > M.faveur(S, cite())) return "Faveur insuffisante pour ces sorts"; const r = M.envoyer(S, cite(), x, lire("a-"), g, g === "attaque" && !!form["a-percee"], g === "attaque" && !!form["a-vent"] && /^\d+$/.test(x)); if (!r) delete form["a-vent"]; if (!r) { const id = S.compteur, rate = []; for (const s of L) { const q = M.lancerSort(S, cite(), s, "attaque", id); if (q) rate.push(`${D.sorts[s].nom} : ${q.toLowerCase()}`); } ouvrir(null); avis("Les troupes sont en route" + (rate.length ? `, mais sans un sort. ${rate.join(". ")}` : "")); } return r; },
  fonder: t => { const r = M.envoyer(S, cite(), t, { colon: 1 }, "fondation"); if (!r) { ouvrir(null); avis("Les colons ont levé l'ancre"); } return r; },
  observer: i => { const r = M.observer(S, i); if (!r) { ACTIONS.voirRapport(S.rapports[0].id); avis("L'Oracle a parlé"); } return r; }, colosse: id => { const c = S.cites[+id], r = M.placerColosse(S, c); if (!r) avis(`Le colosse garde ${c.nom}`); return r; },
  coalition: id => { const r = M.rejoindreCoalition(S, id); if (!r) avis("Tu entres dans la coalition"); return r; }, evenements: () => { form["o-infl"] = "ev"; ouvrir({ page: "influence" }); },
  guerre: () => { if (!form.guerre) { form.guerre = 1; return; } delete form.guerre; const r = M.declarerGuerre(S); if (!r) form["o-infl"] = "ev"; return r; },
  essaiRoi: i => { if (!S.avantTest) return "Ce bouton sert dans la ville de test"; if (S.titres.hegemon === null) S.hegemonEssai = true; const r = M.essaiRoi(S, +i); if (r) return r; avis(`Tu es Roi de l'île ${D.iles[i].nom}`); },
  offrande: () => { const r = M.ravitailler(S, cite(), "m0", { b: num("v-b"), p: num("v-p"), a: num("v-a") }); if (!r) { for (const k of M.RES) delete form["v-" + k]; avis("L'offrande est en route vers l'autel"); } return r; },
  offrirFaveur: () => { const n = num("of-n"), r = M.offrirFaveur(S, cite(), n); if (!r) { delete form["of-n"]; Sons.jouer("priere"); avis(`${nb(n)} de faveur offerte aux dieux`); } return r; },
  quitterHades: () => { const r = M.quitterHades(S, cite()); if (!r) avis("Tes troupes rentrent"); return r; },
  voirterre: i => Scene.allerIle(+i),
  voirile: r => { ACTIONS.vue("carte"); Scene.montrer("carte"); const p = Scene.place(M.lieu(S, r)); Scene.allerA(p.x, p.y, .9); },
  voirSiege: i => { ACTIONS.vue("carte"); Scene.montrer("carte"); const p = Scene.place(S.cites[+i]); Scene.allerA(p.x, p.y, .9); ouvrir({ cite: +i }); },
  leverSiege: i => { if (!form.leverS) { form.leverS = 1; return; } delete form.leverS; const r = M.leverSiege(S, S.cites[+i]); if (r) return r; avis("Le siège est levé : tes troupes rentrent"); },
  toutes: () => { const g = M.etatTuto(S); if (g?.bandits && g.etape.cle === "soutien") { for (const u in U) delete form["a-" + u]; form["a-bireme"] = S.recit.pret; return; } const y = S.voyage && M.etatTuto(S); if (y && ouvert.pirate === y.v.id) return remplirFlotte(y); const c = cite(); for (const u in U) if (u !== "milice" && u !== "colon" && !U[u].sacrifice && c.unites[u] > 0 && !(ouvert.pirate?.[0] === "b" && !M.abordable(u))) form["a-" + u] = c.unites[u]; const v = M.lieu(S, ouvert.pirate || ouvert.village || ouvert.bat || String(ouvert.cite)); if (v?.ile === c.ile && !v.siege) for (const u in U) if (U[u].mer) delete form["a-" + u]; if (v?.pnj && !v.siege && c.unites.colon) choisirAssaut(c); },
  pirate: r => { ouvrir({ pirate: r }); const y = S.voyage && M.etatTuto(S); if (y?.etape.cle === "poursuite" && y.v.id === r) remplirFlotte(y); }, voirpirate: r => { const x = M.lieu(S, r); if (!x) return "Ces pirates ont disparu"; ACTIONS.vue("carte"); Scene.montrer("carte"); const p = Scene.place(x); Scene.allerA(p.x, p.y, .9); ouvrir({ pirate: r }); },
  marchand: () => { const h = hote(); if (h) { courante = h.id; M.saluerMarchand(S); } delete form.renvoi; ouvrir({ page: "marchand" }); },
  conclure: i => { const o = S.marchand.offres[i], n = num("mp-" + i), r = M.conclure(S, cite(), +i, n); if (r) return r; for (const k in form) if (/^mp-/.test(k)) delete form[k]; avis(o.u ? `${nb(n)} ${plur(o.u, n)} ${n > 1 ? "rejoignent" : "rejoint"} ${cite().nom}` : `Échange conclu : +${nb(Math.floor(n * o.taux))} ${D.ressources[o.donne].toLowerCase()}`); },
  renvoyer: () => { if (!form.renvoi) { form.renvoi = 1; return; } delete form.renvoi; const r = M.renvoyerMarchand(S); if (r) return r; avis("Le marchand lève l'ancre"); },
  appelerMarchand: () => { const r = M.appelerMarchand(S); if (r) return r; ACTIONS.marchand(); },
  leverBrouillard: () => { if (!S.avantTest) return "Ce bouton sert dans la ville de test"; M.leverBrouillard(S); avis("Le brouillard se lève"); },
  pirates: () => { const r = M.appelerPirates(S, cite()); if (r) return r; ouvrir({ page: "pirates" }); },
  essayer: r => { const x = M.lieu(S, r); if (!x) return "Ces pirates ont disparu"; ACTIONS.vider(); for (const [u, n] of compte(x.unites)) form["sm-d-" + u] = n; form["sm-mur"] = x.mur || 0; form["sm-pirate"] = 1; const t = F.inserer("mer"); if (r[0] === "b") for (const u in U) if (!M.abordable(u)) delete form["sm-a-" + u]; ouvrir({ bat: "agora" }); return t; },
  max: (id, n) => { form[id] = n; }, pas: (id, d, max) => { form[id] = String(Math.max(0, Math.min(+max, num(id) + +d))); }, rappeler: i => M.rappeler(S, +i),
  tribut: (v, i, p) => { const c = cite(), x = M.lieu(S, v), k = i === "t" ? i : +i, g = M.offreTribut(c, x, k, !!p).gain, plein = M.RES.some(r => c.res[r] + g > M.capaciteDe(c)), r = M.tribut(S, c, x, k, !!p); if (r) return r; if (!x.conquis) { sonnerRevolte(); avis(`+${nb(g)} de chaque ressource, mais ${x.nom} se révolte ! Il faut le reconquérir`); return; } Sons.jouer(p ? "pillage" : "recolte"); avis(`${x.nom} : +${nb(g)} de chaque ressource${plein ? ". L'entrepôt est plein, le surplus est perdu" : ""}`); },
  unitesV: (v, k) => { const x = M.lieu(S, v), o = M.offreUnites(x, +k, cite()), r = M.demanderUnites(S, cite(), x, +k); if (r) return r; if (!x.conquis) { sonnerRevolte(); avis(`${o.n} ${plur(o.u, o.n)} pour toi, mais ${x.nom} se révolte ! Il faut le reconquérir`); return; } Sons.jouer("renfort"); avis(`${o.n} ${plur(o.u, o.n)} ${o.n > 1 ? "rejoignent" : "rejoint"} ${cite().nom}`); },
  developper: v => { const x = M.lieu(S, v), n = x.niv, r = M.developper(S, cite(), x, Object.fromEntries(M.RES.map(k => [k, num("dv-" + k)]))); if (r) return r; for (const k of M.RES) delete form["dv-" + k]; if (x.niv > n) { Sons.jouer("niveau"); avis(`${x.nom} atteint le niveau ${x.niv}`); } else avis("Ressources envoyées au village"); },
  troquer: v => { const r = M.troquer(S, cite(), M.lieu(S, v), num("tr-n")); if (r) return r; delete form["tr-n"]; avis("Les marchands sont en route"); }, donnerVillages: () => { const r = M.donnerVillages(S, cite()); if (r) return r; avis("Les villages de l'île sont à toi"); },
  suiteTuto: () => { const b = M.etatTuto(S); if (b?.bandits) { const x = b.etape, r = M.suivreTuto(S); if (r) return r; dernierSon = Date.now(); Sons.jouer(x.gain ? "quete" : ["feux", "complot"].includes(x.cle) ? "pirates" : "recit"); if (x.gain) avis(`Reçu : ${nb(x.gain)} de chaque ressource, ${x.savoir} point de savoir et ${x.or} or`); if (!M.guideActif(S)) { ouvert = cercle = null; if (x.cle === "lecon") Scene.viser(b.cite); } return; }
    if (S.voyage) { const { etape: { cle }, c } = M.etatTuto(S), Y = D.voyage, r = M.suivreTuto(S); if (r) return r; dernierSon = Date.now();
      if (cle === "depart") Sons.jouer("pirates"); if (cle === "cadeau") { Sons.jouer("renfort"); avis(`${troupeV(Y.navires)} pour ${c.nom}`); } if (cle === "pret") Sons.jouer("renfort"); if (cle === "fin") { ouvert = cercle = null; vue = "cite"; Sons.jouer("quete"); avis(`Reçu : ${nb(Y.gain[0])} de chaque ressource et ${Y.or} or`); } return; }
    if (S.rites) { const fin = M.etatTuto(S).etape.cle === "fin", r = M.suivreTuto(S); if (r) return r; if (fin) { ouvert = cercle = null; vue = "cite"; Sons.jouer("quete"); avis(`Reçu : ${nb(D.rites.gain[0])} de chaque ressource et ${D.rites.faveur} de faveur`); } return; } const fin = M.etatTuto(S)?.etape.cle === "fin", g = M.etatTuto(S)?.etape.gain, r = M.suivreTuto(S); if (r) return r; if (g) avis(`Reçu : ${nb(g[0])} de chaque ressource`); if (fin) { cercle = null; avis(""); ouvrir({ page: "elan" }); } },
  accelererTuto: () => { const r = M.accelererTuto(S); if (r) return r; avis("Ta troupe est prête"); },
  passerTuto: () => { if (!M.etatTuto(S)?.etape.passer) return "Le tutoriel est déjà commencé"; M.passerTuto(S, true); ouvert = cercle = null; sauver(true); avis("Tu peux faire le tutoriel plus tard, depuis les Réglages ou l'Aide"); },
  reprendreTuto: () => { M.passerTuto(S, false); vuT = ""; ouvert = null; },
  essaiTuto: () => { if (!S.avantTest) return "Ce bouton sert dans la ville de test"; if (!form.essaiT) { form.essaiT = 1; return; } const c = S.cites.find(x => x.joueur && S.maisons[x.ile] === "moi"); if (!c) return "Il faut une cité sur ton île de départ"; courante = c.id; M.remettreAZero(S, c); M.commencerTuto(S, c); S.vitesse = 1; form = {}; reduites = []; vuT = ""; vue = "cite"; chantiers = false; ouvert = null; Scene.recentrer(); sauver(true); avisFin = 0; },
  essaiRuee: () => { if (!form.essaiR) { form.essaiR = 1; return; } if (!S.avantTest) ouvrirTest(); const r = M.commencerRuee(S); if (r) return r; courante = S.cites.findIndex(x => x.joueur && S.maisons[x.ile] === "moi"); S.vitesse = 1; form = {}; reduites = []; vue = "cite"; chantiers = false; Scene.recentrer(); ouvrir({ page: "quete" }); choixQ = "s_argent"; ficheQ = true; groupesQ.architecte = true; if (S.discipline) S.discipline.montre = cleD(); sauver(true); avis("Ta ville est prête pour la ruée vers l'argent"); },
  essaiTemple: () => { if (!form.essaiD) { form.essaiD = 1; return; } if (!S.avantTest) ouvrirTest(); const r = M.commencerTemple(S); if (r) return r; courante = S.cites.findIndex(x => x.joueur && S.maisons[x.ile] === "moi"); S.vitesse = 10; form = {}; reduites = []; vue = "cite"; chantiers = false; Scene.recentrer(); ouvrir({ page: "quete" }); voirPretresse(); if (S.discipline) S.discipline.montre = cleD(); sauver(true); avis("La prêtresse t'attend"); },
  essaiBandits: () => { if (!form.essaiB) { form.essaiB = 1; return; } if (!S.avantTest) ouvrirTest(); const r = M.commencerBandits(S); if (r) return r; courante = S.cites.findIndex(x => x.joueur && S.maisons[x.ile] === "moi"); S.vitesse = 1; form = {}; reduites = []; vue = "cite"; chantiers = false; ouvert = null; etapeVue = null; vuT = ""; Scene.recentrer(); sauver(true); },
  essaiPort: () => { if (!form.essaiP) { form.essaiP = 1; return; } if (!S.avantTest) ouvrirTest(); const r = M.commencerPort(S); if (r) return r; courante = S.cites.findIndex(x => x.joueur && S.maisons[x.ile] === "moi"); S.vitesse = 1; form = {}; reduites = []; vue = "cite"; chantiers = false; Scene.recentrer(); ouvrir({ page: "quete" }); voirQuai(); sauver(true); avis("Ton premier port est prêt"); },
  suiteRecit: () => { const r = M.suivreRecit(S, cite()); if (r) return r; Sons.jouer("quete"); if (!M.etatRecit(S)) return; if (ouvert?.page !== "quete") ouvrir({ page: "quete" }); voirRecit(); avis("Récompense reçue"); },
  etapeRecit: () => { // mène au bon endroit, tout préparé
    const e = M.etatRecit(S); if (!e) return "Cette étape est terminée"; const k = e.etape.cle; courante = e.base.id;
    if (k === "troupe") { vue = "cite"; form["sel-caserne"] = "epeiste"; return ouvrir({ bat: "caserne" }); }
    if (!e.base.unites.colon) { vue = "cite"; if (!M.sait(e.base, "colonisation")) { form["sel-tech"] = "colonisation"; return ouvrir({ bat: "academie" }); } form["sel-port"] = "colon"; return ouvrir({ bat: "port" }); }
    if (k === "conquete" && manqueTransports(e.base)) { vue = "cite"; form["sel-port"] = "transport"; return ouvrir({ bat: "port" }); }
    vue = "carte"; Scene.montrer("carte"); const p = Scene.place(e.cite), large = innerWidth >= 900; Scene.allerA(p.x - (large ? 390 * echelle() / .9 : 0), p.y + (large ? 0 : 260), .9); ouvrir({ cite: e.cite.id }); // la ville reste visible à côté de sa fenêtre
    choisirAssaut(e.base); },
  eclaireur: () => { ouvrir({ page: "quete" }); S.queteVue = true; voirEclaireur(); }, cachette: () => ouvrir({ cachette: 1 }),
  voirRapport: i => { const r = S.rapports.find(x => x.id === +i); if (!r) return "Ce rapport est effacé"; ouvrir({ page: "rapports" }); rapportOuvert = r.id; r.lu = true; },
  etapeEspion: () => { // la grotte, ou la cachette sur la carte, montants et troupes déjà choisis
    const s = M.etatEspion(S); if (!s?.c) return "Cette étape est terminée"; courante = s.c.id;
    if (s.cle === "magot" || s.cle === "espion" && s.c.coffre < ESP.argent) { vue = "cite"; const n = Math.ceil(Math.min(ESP.argent - s.c.coffre, M.capaciteGrotte(s.c) - s.c.coffre, s.c.res.a)); if (n > 0) form["c-n"] = n; return ouvrir({ bat: "cachette" }); }
    const L = compte(s.c.unites).filter(([u]) => !U[u].mer && u !== "milice"); if (s.cle === "pillage" && !L.length) { vue = "cite"; form["sel-caserne"] = "epeiste"; ouvrir({ bat: "caserne" }); return "Il te faut au moins un soldat en ville"; }
    ACTIONS.vue("carte"); Scene.montrer("carte"); Scene.viser(s.v); ouvrir({ cachette: 1 }); if (s.cle === "pillage") for (const [u, n] of L) form["a-" + u] = n; },
  essaiEspion: () => { if (!form.essaiE) { form.essaiE = 1; return; } if (!S.avantTest) ouvrirTest(); const r = M.commencerEspion(S); if (r) return r; courante = S.cites.findIndex(x => x.joueur && S.maisons[x.ile] === "moi"); S.vitesse = 1; form = {}; reduites = []; vue = "cite"; chantiers = false; Scene.recentrer(); ACTIONS.eclaireur(); sauver(true); avis("Ton éclaireur t'attend"); },
  capitaine: () => { ouvrir({ page: "quete" }); S.queteVue = true; voirCapitaine(); },
  etapeDiscipline: () => { // ouvre le village visé, troupes déjà choisies
    const s = M.etatDiscipline(S); if (!s) return "Cette étape est terminée"; if (!s.v) return ACTIONS.page("villages"); courante = s.c.id; const L = compte(s.c.unites).filter(([u]) => !U[u].mer && u !== "milice");
    if (s.cle === "siege" && L.reduce((t, [u, n]) => t + n * U[u].pop, 0) < D.discipline.soldats) { vue = "cite"; form["sel-caserne"] = "epeiste"; ouvrir({ bat: "caserne" }); return `Il te faut ${D.discipline.soldats} soldats en ville : forme des épéistes`; }
    ACTIONS.vue("carte"); Scene.montrer("carte"); Scene.viser(s.v); ouvrir({ village: s.v.id }); for (const [u, n] of L) if (s.cle === "siege") form["a-" + u] = n; else if (u === "frondeur") form["a-" + u] = Math.min(n, D.discipline.frondeurs); },
  rejouerDiscipline: () => { const r = M.relancerDiscipline(S); if (r) return r; vue = "carte"; ACTIONS.capitaine(); },
  recit: () => { ouvrir({ page: "quete" }); S.queteVue = true; voirRecit(); },
  choisirQ: k => { choixQ = k; ficheQ = true; }, listeQ: () => { ficheQ = false; }, groupeQ: k => { groupesQ[k] = !groupeOuvert(k, journal()); },
  recevoirSerie: w => { const s = M.etatDiscipline(S), r = M.encaisserSerie(S, cite(), w); if (r) return r; Sons.jouer("quete"); if (M.guideActif(S)) { form = {}; ouvert = cercle = null; chantiers = false; vue = "cite"; courante = M.etatTuto(S).c.id; vuT = ""; avis("Quête accomplie : ressources reçues"); return; } avis(w === D.discipline.serie && s?.cle === "siege" ? `${D.discipline.frondeurs} frondeurs rejoignent ${s.c.nom}` : "Quête accomplie : ressources reçues"); suivanteQ(w); },
  toutRecevoir: lieu => { let n = 0; const s = S.savoir; if (!lieu) for (const w of D.series) while (!(w.id === D.discipline.serie && M.etatDiscipline(S)) && w !== SERIE_E && !finiQ(w, S.quetes[w.id] || 0) && M.encaisserSerie(S, cite(), w.id) === null) n++; /* les scènes du capitaine, l'entrée au temple et l'arrivée du marchand se lisent une par une */ for (const w of D.voies) if (!!w.port === !lieu) while (M.encaisserQuete(S, cite(), w.id) === null) n++; if (lieu) { choixT = gagneT = null; } if (!n) return "Aucune récompense à recevoir"; Sons.jouer("quete"); avis(`${n} récompense${n > 1 ? "s" : ""} reçue${n > 1 ? "s" : ""}${S.savoir > s ? `, dont ${nb(S.savoir - s)} ${S.savoir - s > 1 ? "points" : "point"} de savoir` : ""}`); },
  prendreBonus: choix => { const c = cite(), r = M.prendreBonus(S, c, BON.jour(), choix); if (r) return r; Sons.jouer(choix === "faveur" ? "priere" : choix === "res" ? "recolte" : "quete"); avis(`Reçu : ${BON.recu(S.bonus.gain)}`); },
  jourB: n => { form.jourB = +form.jourB === +n ? 0 : +n; if (form.jourB) setTimeout(() => $(".liste-b")?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 50); }, voirObjet: k => { ouvrir({ page: "inventaire" }); form.objet = +k; }, objet: k => { form.objet = +form.objet === +k ? 0 : +k; delete form.jeter; },
  ouvrirCase: () => { const r = M.ouvrirCase(S); if (r) return r; avis("Une case de plus dans l'inventaire"); },
  utiliser: k => { const o = S.inventaire.objets.find(x => x.k === +k), c = cite(), r = M.utiliserObjet(S, c, k); if (r) return r; delete form.objet; const x = D.objets[o.id]; Sons.jouer(x.renfort ? "renfort" : x.or ? "pieces" : "quete"); avis(x.or ? `+${x.or} or` : x.renfort ? `Premières troupes à ${c.nom} dans une heure` : `${BON.nom(o.id, o.niv)} : l'effet commence à ${c.nom}`); },
  jeter: k => { if (+form.jeter !== +k) { form.jeter = +k; return; } const r = M.jeterObjet(S, k); delete form.jeter; delete form.objet; return r || void avis("Objet jeté"); },
  essaiBonus: () => { if (!S.avantTest) return "Ce bouton sert dans la ville de test"; if (S.bonus.dernier !== null) S.bonus.dernier = Math.min(S.bonus.dernier, BON.jour()) - 1; S.bonus.vu = BON.jour(); ouvrir({ page: "bonus" }); }, // comme si un jour était passé
  essaiObjets: () => { if (!S.avantTest) return "Ce bouton sert dans la ville de test"; S.inventaire.cases = D.inventaire.cases + D.inventaire.prix.length; const niveaux = Object.fromEntries(D.bonusJour.flatMap(j => j.coupe)), a = new Set(S.inventaire.objets.map(o => o.id)), L = Object.keys(D.objets).reverse().filter(id => !D.objets[id].attente && !a.has(id)); if (!L.length || S.inventaire.objets.length >= S.inventaire.cases) return L.length ? "L'inventaire est plein : utilise ou jette des objets" : "Tu as déjà un objet de chaque"; for (const id of L) if (S.inventaire.objets.length < S.inventaire.cases) M.ranger(S, id, niveaux[id]); ouvrir({ page: "inventaire" }); },
  recevoir: w => { const r = M.encaisserQuete(S, cite(), w); if (r) return r; Sons.jouer("quete"); avis("Quête accomplie : +1 point de savoir"); suivanteQ(w); }, diriger: c => { courante = +c; vue = "cite"; ouvert = null; liste = ""; },
  rapport: i => { rapportOuvert = rapportOuvert === +i ? null : +i; const r = S.rapports.find(x => x.id === +i); if (r) r.lu = true; if (rapportOuvert) $("#panneau")._h = null; delete form["rap-sur"]; },
  ongletR: k => { ouvert = { page: "rapports", x: k || undefined }; rapportOuvert = null; for (const c in form) if (/^rap-/.test(c)) delete form[c]; }, pageR: n => { form["rap-page"] = +n; },
  cocherR: i => { const C = RAP.choisis(), L = RAP.liste().map(r => r.id); form["rap-choix"] = i === "tout" ? C.length === L.length ? [] : L : C.includes(+i) ? C.filter(x => x !== +i) : [...C, +i]; },
  lireR: tout => { const C = RAP.choisis(); for (const r of RAP.liste()) if (tout || C.includes(r.id)) r.lu = true; delete form["rap-choix"]; },
  effacerR: x => { // un rapport, ceux qui sont cochés, ou toute la liste après confirmation
    if (x === "tout" && !form["rap-sur"]) { form["rap-sur"] = 1; return; } const L = RAP.liste(), i = L.findIndex(r => r.id === +x);
    M.effacerRapports(S, x === "tout" ? L.map(r => r.id) : x ? [+x] : RAP.choisis()); delete form["rap-sur"]; delete form["rap-choix"]; rapportOuvert = null; if (i >= 0) form["rap-page"] = Math.floor(Math.max(0, i - 1) / 12) + 1; },
  oterNotif: i => { RAP.prendre(i); },
  notif: i => { // ouvre le rapport, ou l'endroit dont parle le message
    const e = RAP.prendre(i); if (!e) return; if (e.r) { for (const k in form) if (/^rap-/.test(k)) delete form[k]; ouvrir({ page: "rapports", x: e.r.genre === "commerce" ? "commerce" : undefined }); rapportOuvert = e.r.id; e.r.lu = true; return; }
    suivreM(e.m); },
  message: i => { const m = S.messages.find(x => x.id === +i); if (m) suivreM(m); },
  simulerC: (i, p) => { form["o-agora"] = "simulateur"; const r = S.rapports.find(x => x.id === +i); if (!r) return; for (const k in form) if (k.startsWith(`sm-${p}-`)) delete form[k]; for (const [u, n] of compte(p === "a" ? r.attAvant : r.defAvant)) form[`sm-${p}-${u}`] = n; form[`sm-${p}-sorts`] = (p === "a" ? r.sortsAtt : r.sortsDef) || []; if (p === "d") form["sm-mur"] = r.murAvant || 0; for (const o of (p === "a" ? r.objetsAtt : r.objetsDef) || []) form[`sm-${p}-o-${o}`] = true; ouvrir({ bat: "agora" }); },
  simuler: i => { const r = S.rapports.find(x => x.id === +i), c = cite(); ACTIONS.vider(); for (const [u, n] of compte(r.vu.unites)) form[(r.assaut ? "sm-a-" : "sm-d-") + u] = n; if (r.assaut) { const t = F.inserer("defense"); ouvrir({ bat: "agora" }); return t; } form["sm-mur"] = r.ref === "m1" ? D.reglages.concours.hades.mur : r.vu.niv?.muraille || 0; const t = F.inserer(M.lieu(S, r.ref).ile === c.ile ? "terre" : "mer"); ouvrir({ bat: "agora" }); return t; },
  simulation: () => { $("#avis").textContent = ""; F.simuler(); S.stats.simulations = (S.stats.simulations || 0) + 1; if (form["sm-pirate"]) S.stats.essaisPirates = (S.stats.essaisPirates || 0) + 1; }, inserer: () => F.inserer(form["sm-inserer"] || "terre"), vider: () => { form["o-agora"] = "simulateur"; for (const k in form) if (/^sm-/.test(k)) delete form[k]; },
  bascule: k => { form[k] = !form[k]; }, objetSimu: p => { const [un, deux] = (p === "a" ? ["attaque", "attaque2"] : ["defense", "defense2"]).map(x => `sm-${p}-o-${x}`), a = form[un], b = form[deux]; form[un] = !a && !b; form[deux] = !!a; }, sort: (camp, s) => { const k = `sm-${camp}-sorts`, L = form[k] || []; form[k] = L.includes(s) ? L.filter(x => x !== s) : [...L, s]; },
  test: () => { ouvrirTest(); vue = "cite"; ouvert = null; sauver(true); },
  finTest: () => { S = M.moderniser({ ...JSON.parse(S.avantTest), testVu: true }); courante = 0; form = {}; reduites = []; vue = "cite"; ouvert = null; sauver(true); avis("Te revoilà dans ta partie"); },
  remplir: () => { M.remplir(S, cite()); avis("Ressources, or et faveur remplis"); },
  zero: () => { if (!S.avantTest) return "Ce bouton sert dans la ville de test"; if (form.zero !== courante) { form.zero = courante; return; } M.remettreAZero(S, cite()); form = {}; reduites = []; vue = "cite"; ouvert = null; sauver(true); avis(`${cite().nom} repart de zéro`); },
  mondeZero: () => { if (!S.avantTest) return "Ce bouton sert dans la ville de test"; if (!form.mondeZ) { form.mondeZ = 1; return; } S = M.remettreMondeAZero(S); courante = 0; form = {}; reduites = []; etapeVue = null; vuT = ""; rapportOuvert = null; choixQ = null; ficheQ = false; vue = "cite"; chantiers = false; ouvert = null; Scene.recentrer(); sauver(true); avis("Un monde neuf commence"); },
  neuf: d => { if (form.neuf !== d) { form.neuf = d; return; } form = {}; reduites = []; S = M.nouvelle(d); S.testVu = true; courante = 0; vue = "cite"; ouvert = null; sauver(true); },
};
function agir(e) {
  const b = e.target.closest?.("[data-act]"); if (!b) { if ((liste || cercle) && !e.target.closest?.(".liste")) { liste = ""; if (!e.target.closest?.("#ihm") && !M.guideActif(S)) cercle = null; rendre(); } return; } if (b.disabled) return; $("#bulle").hidden = true; if (!permisTuto(b)) { pointeur = false; return refuserTuto(); }
  pointeur = false; const [a, ...p] = b.dataset.act.split(":"); if (a !== "liste" && a !== "oublier") liste = ""; if (!["village", "vitesse", "zoom", "pref"].includes(a)) cercle = null; const deja = Sons.joues, avant = ouvert, r = ACTIONS[a](...p); if (typeof r === "string") avis(r); sonnerAction(a, p, r, deja, avant);
  modif++; rendre(); sauver();
}
document.addEventListener("click", agir);
document.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.closest?.("g[data-act]")) { e.preventDefault(); agir(e); } if (e.key === "Escape" && (ouvert || chantiers || cercle)) { if (cercle) cercle = null; else if (ouvert) ACTIONS.fermer(); else chantiers = false; Sons.jouer("fermer"); rendre(); } if (e.key === "Enter" && /^sm-/.test(e.target.id) && e.target.tagName === "INPUT") { ACTIONS.simulation(); Sons.jouer("bataille"); rendre(); } if (e.key === "Enter" && /^co-/.test(e.target.id)) { const r = ACTIONS.aller(); if (r) avis(r); Sons.jouer(r ? "refus" : "voyage"); e.target.blur(); rendre(); } });
let cranVu = 0;
function cranCurseur(e) { if (Date.now() - cranVu < 55) return; cranVu = Date.now(); const m = +e.min, M2 = +e.max; Sons.jouer("cran", { haut: .85 + .5 * (e.value - m) / (M2 - m || 1) }); } // monte avec le curseur
document.addEventListener("input", e => { if (!e.target.id) return; if (/^vol/.test(e.target.id)) { PREFS[e.target.id] = +e.target.value; e.target.style.setProperty("--p", e.target.value + "%"); garderPrefs(); if (e.target.id === "volEffets") cranCurseur(e.target); return; } if (e.target.type === "range") cranCurseur(e.target); if (e.target.id === "notes") { S.notes = e.target.value; $("#panneau")._h = PAGES.notes[1](); return; } if (e.target.id.startsWith("g-")) { form[e.target.id.slice(2)] = e.target.value; vif(); if (pointeur) return; } else form[e.target.id] = e.target.value; rendre(); });
document.addEventListener("pointerdown", e => { pointeur = e.target; }); for (const t of ["pointerup", "pointercancel"]) document.addEventListener(t, () => setTimeout(() => { pointeur = false; }, 0));

// ---------- Sauvegarde : navigateur d'abord, puis compte du joueur ----------
function ouvrirTest() { // la partie en cours est rangée dans la partie de test, et rendue telle quelle ensuite
  const garde = JSON.stringify(S), c = S.cites.find(x => x.joueur); S = JSON.parse(garde); S.avantTest = garde; S.testVu = true; S.aZero = S.mondeNeuf = false; S.vitesse = D.reglages.vitesseDepart; courante = c.id; form = {}; reduites = [];
  M.villeTest(S, S.cites[c.id]); avis("Ville de test : bâtiments au maximum. Dépense tes points de savoir à l'académie");
}
const testAuto = () => { if (D.reglages.villeTest && !S.testVu) ouvrirTest(); };
let dernierNuage = 0, ecrit = false;
function sauver(tout) {
  if (bloque) return;
  S.sauve = Date.now(); S.fige = pause;
  try { localStorage.setItem(cleLocale(), JSON.stringify(S)); vierge = false; } catch {}
  if (Compte.actif && Compte.session) { monter(tout === true); return; }
  if (nuage && !ecrit && (tout || Date.now() - dernierNuage > 30000)) { ecrit = true; dernierNuage = Date.now(); nuage.set({ partie: JSON.stringify(S), sauve: S.sauve }).catch(() => {}).finally(() => { ecrit = false; }); }
}
// Partie normale en temps réel, ville de test à la vitesse choisie. horloge : instant réel jusqu'où cette page a fait avancer la partie.
let horloge = 0; const reel = () => D.reglages.tempsReel && !S.avantTest;
function horsLigne() { // la cité travaille pendant l'absence, sans nouvel assaut contre le joueur
  const R = D.reglages, ici = Date.now(), ecart = Math.max(0, ici - (Math.max(S.sauve || 0, horloge) || ici)) / 1000, s = reel() ? Math.min(ecart, R.absenceMaxJours * 86400) : Math.min(ecart * R.horsLigneVitesse, R.horsLigneMaxHeures * 3600); horloge = ici;
  if (S.fige || (reel() ? !s : s < 600 || !S.vitesse)) return; S.calme = true; M.avancer(S, s); S.calme = false; if (s >= 600) avis(`Pendant ton absence, ${duree(s)} de jeu se sont écoulées`);
}
// ---------- Compte : la partie suit le joueur d'un appareil à l'autre (adresses de Firebase dans comptes.js) ----------
// Une seule page joue à la fois. Celle qui s'ouvre prend la partie en ligne et la réécrit aussitôt ; l'autre s'arrête à son envoi suivant.
let bloque = false, lie = false, vierge = false, synchro = false, encore = false, prochainEssai = 0, mode = "", enLigne = null;
const cleLocale = () => Compte.actif && Compte.session ? `${CLE}-${Compte.session.uid}` : CLE;
const partieLocale = () => { let p = null; try { p = JSON.parse(localStorage.getItem(cleLocale())); } catch {} return valide(p) ? p : null; };
function charger(p) { vierge = !p; horloge = 0; S = M.moderniser(p || M.nouvelle()) || S; courante = Math.max(0, S.cites.findIndex(c => c.joueur)); ouvert = null; form = {}; reduites = []; rapportOuvert = null; pause = false; }
function ecran(m, souci = "") {
  mode = m; const e = $("#compte"), nom = e.querySelector("[name=nom]")?.value || "", F = $("#ihm"), V = $("#vue"); F.inert = V.inert = !!m; e.hidden = !m; if (!m) { e.innerHTML = ""; return; }
  bloque = true; const creer = m === "creation", b = (a, t, cl = "btn sec") => `<button type="button" class="${cl}" data-compte="${a}">${t}</button>`;
  const mdp = (n, t, auto) => `<label>${t}<input name="${n}" type="password" autocomplete="${auto}" maxlength="100" required></label>`, voir = `<label class="case"><input type="checkbox" name="voir">Afficher le mot de passe</label>`;
  e.innerHTML = `<form novalidate>${{
    charge: () => `<h2>Archipel</h2><p role="status">Je récupère ta partie…</p>`,
    reseau: () => `<h2>Pas de connexion</h2><p>Ta partie n'est pas encore sur cet appareil. Il faut internet pour la récupérer.</p><button class="btn">Réessayer</button>${b("sortir", "Se déconnecter", "lien")}`,
    ailleurs: () => `<h2>Partie ouverte ailleurs</h2><p>Tu joues maintenant dans un autre onglet ou sur un autre appareil. Rien n'est perdu.</p><button class="btn">Jouer ici</button>`,
    conflit: () => `<h2>Quelle partie garder ?</h2><p>Tu as joué hors connexion sur cet appareil, et la partie a aussi avancé ailleurs. L'autre version sera effacée.</p>${b("garderIci", `Cet appareil : ${resume(S, S.sauve)}`, "btn")}${b("garderLigne", `L'autre appareil : ${resume(enLigne.partie, enLigne.sauve)}`, "btn")}`,
    mdp: () => `<h2>Changer le mot de passe</h2>${mdp("ancien", "Mot de passe actuel", "current-password")}${mdp("mdp", "Nouveau mot de passe", "new-password")}${voir}<p class="aide">8 caractères au moins. Tes autres appareils devront se reconnecter.</p><button class="btn">Changer</button>${b("fermer", "Annuler", "lien")}`,
  }[m]?.() || `<h2>${creer ? "Créer ton joueur" : "Archipel"}</h2><p>${creer ? "Choisis un identifiant et un mot de passe. Ils ouvriront la même partie sur tous tes appareils." : "Connecte-toi pour retrouver ta partie."}</p>
    <label>Identifiant<input name="nom" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="20" value="${ech(nom)}" required></label>${mdp("mdp", "Mot de passe", creer ? "new-password" : "current-password")}${voir}
    ${creer ? `<p class="aide">8 caractères au moins. Note-le bien : un mot de passe oublié ne peut pas être récupéré.</p>${vierge ? "" : `<label class="case"><input type="checkbox" name="importer" checked>Continuer la partie de cet appareil</label>`}` : ""}
    <button class="btn">${creer ? "Créer et jouer" : "Se connecter"}</button>${b(creer ? "connexion" : "creation", creer ? "J'ai déjà un compte" : "Créer un compte", creer ? "lien" : "btn")}${b("invite", "Jouer sans compte sur cet appareil", "lien")}`}<p class="souci" role="alert">${ech(souci)}</p></form>`;
}
const resume = (p, t) => `${ech(new Date(t).toLocaleString("fr-FR", { weekday: "short", hour: "2-digit", minute: "2-digit" }))}, ${nb(M.classement(p).find(x => x.moi)?.points || 0)} points`;
const ailleurs = () => { lie = false; ecran("ailleurs"); };
const reprendreJeu = () => { ecran(""); bloque = false; horsLigne(); testAuto(); avant = performance.now(); rendre(); };
function prendre() { // cette page devient celle qui joue
  lie = true; reprendreJeu(); encore = false; try { localStorage.setItem("archipel-page", `${Compte.session.uid} ${Compte.page} ${Date.now()}`); } catch {} vierge = false; sauver(true);
}
function adopter(d) { charger(d.partie); S.sauve = d.sauve; pause = !!S.fige; Compte.suivre(d); Compte.noter(Date.now()); prendre(); }
async function synchroniser(bloquer) {
  if (synchro) return; synchro = true; const moi = Compte.session; let attente;
  if (bloquer) { bloque = true; $("#ihm").inert = $("#vue").inert = true; attente = setTimeout(() => ecran("charge"), 400); }
  try {
    for (let i = 0; ecrit && i < 150; i++) await new Promise(r => setTimeout(r, 100)); // un envoi part encore : lire après lui
    const d = await Compte.lire(); clearTimeout(attente); if (d && !valide(d.partie)) throw new Error("Partie en ligne illisible");
    if (!d || Compte.deCettePage(d) || (!vierge && Compte.deCetAppareil(d))) { Compte.suivre(d); prendre(); }
    else if (vierge || (S.sauve || 0) - moi.vu < 120000) adopter(d);
    else { enLigne = d; ecran("conflit"); }
  } catch (e) {
    clearTimeout(attente); if (e.code === "ABANDON" || Compte.session !== moi) return;
    if (e.code === "SESSION") finSession(); else { lie = false; prochainEssai = Date.now() + 30000; if (e.code !== "RESEAU") console.warn("Synchronisation impossible", e); if (vierge) ecran("reseau", e.code === "RESEAU" ? "" : e.message); else if (bloquer) { reprendreJeu(); avis("Hors connexion : ta partie est gardée sur cet appareil"); } }
  } finally { synchro = false; }
}
async function monter(tout) {
  if (!lie) { if (!synchro && Date.now() > prochainEssai) { prochainEssai = Date.now() + 30000; synchroniser(false); } return; }
  if (ecrit) { encore = encore || tout; return; } if (!tout && Date.now() - dernierNuage < 60000) return;
  ecrit = true; dernierNuage = Date.now(); const moi = Compte.session;
  try { await Compte.envoyer(S, S.sauve); }
  catch (e) {
    if (e.code === "SESSION") finSession();
    else if (e.code === "CONFLIT") try { const d = await Compte.lire(); if (d && Compte.deCettePage(d)) { Compte.suivre(d); dernierNuage = Date.now() - 55000; } else if (Compte.session === moi && !synchro) ailleurs(); } catch { dernierNuage = Date.now() - 45000; }
    else if (e.code !== "ABANDON") { dernierNuage = Date.now() - 45000; if (e.code !== "RESEAU") console.warn("Envoi de la partie impossible", e); }
  } finally { ecrit = false; }
  if (encore && !bloque) { encore = false; monter(true); }
}
function finSession() { lie = false; const nom = Compte.session?.nom; Compte.quitter(); charger(partieLocale()); ecran("connexion", "Reconnecte-toi : ton mot de passe a changé ou ta connexion a expiré."); const i = $("#compte [name=nom]"); if (i && nom) i.value = nom; }
async function deconnecter() {
  ecran("charge"); const k = cleLocale(); S.sauve = Date.now(); try { localStorage.setItem(k, JSON.stringify(S)); } catch {}
  for (let i = 0; ecrit && i < 50; i++) await new Promise(r => setTimeout(r, 100));
  let envoye = false; if (lie) try { await Compte.envoyer(S, S.sauve); envoye = true; } catch {}
  if (envoye) try { localStorage.removeItem(k); } catch {} // sinon la copie reste ici pour la prochaine connexion
  lie = false; Compte.quitter(); try { localStorage.removeItem("archipel-invite"); } catch {} charger(partieLocale()); ecran("connexion");
}
const COMPTE = { // boutons de l'écran des comptes
  creation: () => ecran("creation"), connexion: () => ecran("connexion"), fermer: reprendreJeu, sortir: () => { Compte.quitter(); charger(partieLocale()); ecran("connexion"); },
  invite: () => { try { localStorage.setItem("archipel-invite", "1"); } catch {} reprendreJeu(); },
  garderIci: () => { Compte.suivre(enLigne); prendre(); }, garderLigne: () => adopter(enLigne),
};
async function validerCompte(f) {
  if (["reseau", "ailleurs"].includes(mode)) return synchroniser(true); if (!["connexion", "creation", "mdp"].includes(mode)) return;
  const m = mode, nom = f.nom?.value || "", mdp = f.mdp.value, dire = t => { const s = f.querySelector(".souci"); if (s) s.textContent = t; }, bs = [...f.querySelectorAll("button")];
  const faute = f.nom && Compte.verifierNom(nom) || (m !== "connexion" && mdp.length < 8 ? "Le mot de passe doit avoir au moins 8 caractères." : !mdp ? "Écris ton mot de passe." : ""); if (faute) return dire(faute);
  const importer = !!f.importer?.checked; dire(""); bs.forEach(b => { b.disabled = true; });
  try {
    if (m === "mdp") { await Compte.changerMdp(f.ancien.value, mdp); reprendreJeu(); avis("Mot de passe changé"); return; }
    await Compte[m === "creation" ? "creer" : "connecter"](nom, mdp);
  } catch (e) { bs.forEach(b => { b.disabled = false; }); dire(e.message); return; }
  if (importer) { try { localStorage.setItem(cleLocale(), JSON.stringify(S)); localStorage.removeItem(CLE); } catch {} } else charger(partieLocale()); // la partie de l'appareil passe au compte
  mode = ""; synchroniser(true);
}
$("#compte").addEventListener("submit", e => { e.preventDefault(); validerCompte(e.target); });
$("#compte").addEventListener("click", e => { const b = e.target.closest("[data-compte]"); if (b) Sons.jouer("clic"); if (b) COMPTE[b.dataset.compte](); });
$("#compte").addEventListener("change", e => { if (e.target.name === "voir") for (const i of e.target.form.querySelectorAll("[autocomplete$=password]")) i.type = e.target.checked ? "text" : "password"; });

const valide = p => p && p.v === 1 && Array.isArray(p.cites) && p.cites.length >= 9 && p.cites.some(c => c.joueur);
async function brancherNuage(local) {
  try {
    const db = await self.claude?.use?.("db"), user = await self.claude?.use?.("user"); if (!db || !user) return;
    const doc = db.doc(`data/users/${await user.id()}/partie`), s = await doc.get();
    if (s.exists) { const d = s.data(), p = JSON.parse(d.partie); if (d.sauve > local && valide(p) && !modif) { S = M.moderniser(p); horloge = 0; courante = 0; ouvert = null; horsLigne(); testAuto(); rendre(); } }
    else if (s.metadata?.fromCache) return;
    nuage = doc; sauver(true);
  } catch (e) { console.warn("Sauvegarde du compte indisponible", e); }
}
let avant = 0;
function boucle(t) {
  if (bloque) { avant = t; return; }
  const ici = Date.now(), vrai = horloge ? Math.max(0, ici - horloge) / 1000 : 0; let dt = Math.min(1, (t - avant) / 1000) * S.vitesse; avant = t;
  if (reel()) { if (vrai >= 600 && !pause) { horsLigne(); return; } dt = vrai; } // onglet ralenti par le navigateur : rien ne se perd ; appareil en veille : comme une absence
  horloge = ici; if (dt && !pause) { const al = S.alerte; M.avancer(S, dt); if (S.alerte !== al) { avis(texteAlerte()); sonnerAlerte(); } }
  mobiles(); viserTuto();
}
function demarrer(d) {
  let l = null; try { l = JSON.parse(localStorage.getItem(cleLocale())); } catch {}
  const chaud = d?.S; S = [chaud, l].filter(valide).sort((a, b) => (b.sauve || 0) - (a.sauve || 0))[0]; const local = S?.sauve || 0;
  vierge = !S; if (!S) S = M.nouvelle(); M.moderniser(S);
  if (d?.vue) { vue = d.vue === "carte" ? "carte" : "cite"; form = d.form || {}; ouvert = d.ouvert?.page === "simu" ? { bat: "agora" } : d.ouvert || null; courante = d.courante || 0; }
  const compte = Compte.actif && Compte.session; bloque = !!compte;
  Scene.brancher($("#vue")); if (!compte) { horsLigne(); testAuto(); } pause = !!S.fige; addEventListener("resize", rendre); rendre(); avant = performance.now();
  setInterval(() => boucle(performance.now()), 100); setInterval(rendre, 400); setInterval(sauver, 5000);
  addEventListener("pagehide", () => sauver(true));
  document.addEventListener("visibilitychange", () => { if (document.hidden) sauver(true); else if (Compte.actif && Compte.session) { if (!mode || mode === "ailleurs") synchroniser(true); } else if (!bloque) { horsLigne(); avant = performance.now(); } });
  if (compte) synchroniser(true); else if (Compte.actif) { let invite; try { invite = localStorage.getItem("archipel-invite"); } catch {} if (!invite) ecran("connexion"); } else brancherNuage(local);
  addEventListener("storage", e => { if (e.key === "archipel-page" && Compte.session && !synchro && e.newValue?.startsWith(Compte.session.uid + " ")) ailleurs(); }); // le jeu vient de s'ouvrir dans un autre onglet
  addEventListener("online", () => { prochainEssai = 0; });
  if (location.hostname === "localhost") self.jeu = { get S() { return S; }, rendre, M, set ouvert(o) { ouvrir(o); } };
}
self.claude?.hot?.snapshot?.(() => ({ S: { ...S, sauve: Date.now() }, vue, form, ouvert, courante }));
self.claude?.hot?.ready ? self.claude.hot.ready(demarrer) : demarrer(self.claude?.hot?.data);
}
