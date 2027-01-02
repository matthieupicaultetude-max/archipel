// ============================================================
// DONNÉES DU JEU : tout ce qui se règle sans toucher au moteur.
// Durées en minutes, pour un monde de vitesse 1 ; les vitesses des réglages les divisent. Ressources : b = bois, p = pierre, a = argent.
// Types de dégâts : c = contondant, t = tranchant, j = jet.
// ============================================================
if (typeof module !== "undefined") globalThis.CARTE = require("./carte.js"); // dans la page, carte.js est chargé avant
const emplacement = (nom, ile, k) => { const [dx, dy, sens] = CARTE.iles[ile].villes[k]; return { nom, ile, dx, dy, sens }; }; // sens : côté du port, voir outils/placer_carte.py
const DONNEES = {
  reglages: {
    villeTest: true,               // phase de test : ouvre le jeu sur une ville au maximum (false pour l'arrêter)
    troupesTest: { epeiste: 100, frondeur: 100, archer: 100, hoplite: 100, cavalier: 40, char: 20, catapulte: 4, transport: 15, bireme: 10, eperon: 10, colon: 1 },
    rechercheTest: ["fronde", "archerie", "hoplite", "equitation", "colonisation", "bireme", "char", "bateaufeu", "brulot", "catapulte", "rapide", "triere", "conquete"], // déjà étudiées dans la ville de test : toutes les unités
    tempsReel: true,               // partie normale : une heure de jeu dure une heure, jeu ouvert ou fermé (false : mêmes boutons de vitesse que la ville de test)
    absenceMaxJours: 30,           // temps réel : au-delà, le jeu fermé n'avance plus
    // Ville de test seulement, tant que tempsReel est vrai :
    vitesses: [0, 1, 10, 60],      // secondes de jeu par seconde réelle
    vitesseDepart: 60,
    horsLigneVitesse: 10,          // avancée quand le jeu est fermé
    horsLigneMaxHeures: 48,        // en heures de jeu
    fileConstruction: 2,
    fileAdministrateur: 5,         // emplacements ajoutés par l'administrateur
    administrateur: { or: 100, jours: 14 },
    negociant: { or: 100, jours: 14, bonus: 0.3 }, // production de ressources
    remise: { or: 20, taux: 0.25 },                // bouton « -25 % » du Sénat
    reserveEntrepot: 100,          // ressources cachées par niveau d'entrepôt
    orParQuete: 15,
    savoirParQuete: 1,             // points de savoir : ils peuvent payer une recherche de tes cités, à la place des ressources
    savoirParRecherche: 1,
    aiseRecherche: 2,              // un rival n'étudie une amélioration que s'il a ce multiple de son prix
    savoirTest: 20,                // offerts dans la ville de test
    achatOr: { or: 10, prix: 150 }, // prix : de chaque ressource
    fileRecrutement: 7,            // comme dans Grepolis
    chance: 0.15,                  // hasard du combat : de -15 % à +15 %
    nuit: { debut: 0, fin: 6, bonus: 0.5 },
    rempartParNiveau: 0.05,        // bonus de défense par niveau
    defenseBase: [10, 12],         // défense d'une cité vide + par niveau de rempart
    exposantPertes: 1.5,           // plus haut = le vainqueur perd moins
    protectionHeures: 48,          // aucune attaque ennemie avant
    tauxMarche: 0.75,
    milice: { parNiveau: 10, niveauMax: 25, heures: 3, malusProduction: 0.5 },
    // ---------- Culture ---------- (aide officielle, article 3533 : 300 points par marche et académie 30 pour un festival ; réduits ici, une partie dure 30 jours)
    culture: {
      depart: 2,                   // niveau culturel de départ : autant de villes permises que de niveaux
      marche: { points: 100, heures: 8, gain: 1 },   // points de combat ; durées pour un monde de vitesse 1
      festival: { cout: [15000, 18000, 15000], academie: 15, heures: 24, gain: 1 },
      test: 1000,                  // points de combat offerts dans la ville de test
    },
    faveurParAme: 1, // ressusciter un soldat mort en défense
    faveur: { max: 500, parNiveau: 1 }, // faveur divine : plafond par dieu, et gain par heure et par niveau de temple
    fureurMax: 5000,               // fureur : seconde réserve, propre à Arès
    // ---------- Vitesses du monde, comme dans Grepolis ----------
    // monde : chantiers, formation, recherches et préparation des trajets ; unites : trajets des troupes, des espions ; commerce : envois de ressources.
    vitesseMonde: 5, vitesseUnites: 5, vitesseCommerce: 4,
    minutesDepart: 15,             // préparation d'un trajet (900 s dans Grepolis)
    minutesParDistance: 4,         // pour une unité de vitesse 1, à l'échelle de notre carte
    // Rivaux : ils s'étendent sur leur île puis sur les grandes îles. cites : au plus, par rival ; jours : entre deux fondations ;
    // placesLaissees : terrains qu'ils laissent libres sur chaque grande île ; portee : distance au-delà de laquelle ils ne t'attaquent pas.
    rivaux: { cites: 5, jours: 4, placesLaissees: 2, portee: 800 },
    // ---------- Îles des divinités ----------
    concours: {
      podium: [3, 2, 1],           // points de victoire du premier, du deuxième et du troisième
      heures: 24,                  // un podium toutes les 24 h de jeu, à minuit
      remiseAZero: true,           // les trois classements repartent de zéro après chaque podium
      bonusFaveur: [0.3, 0.2, 0.1], // podium de l'île des Dieux : faveur en plus dans toutes ses villes jusqu'au podium suivant
      donFaveurMin: 10,
      hades: { mur: 5, garde: { epeiste: 50, archer: 50, hoplite: 50, cerbere: 1 }, ouvertureRivaux: 24, parHeure: 60 }, // remparts fixes, premiers gardiens, heure du premier assaut rival, points par heure de règne
    },
    // Début du monde : les trois îles des divinités sont cachées et fermées à tous, pendant tant de jours
    brouillard: { jours: 5, centre: true }, // centre : l'île centrale reste cachée, tant que l'événement de fin du monde n'a pas de règles
    // Courant divin : tout envoi vers ces îles (troupes, colons, espions, ressources) dure autant, quels que soient la cité, l'unité ou les bonus
    courant: { heures: 5 },
    // ---------- Pirates ----------
    pirates: {
      bateaux: 5, relance: 8,      // bateaux en mer au plus ; heures avant qu'un nouveau remplace un bateau coulé
      vitesse: 12, escale: [2, 5], // allure, comme celle d'un navire ; heures d'arrêt entre deux voyages
      envie: 0.65,                 // part des voyages qui visent une cité ; les autres sont des promenades
      part: 0.3,                   // part des ressources volée à une cité sans défenseur
      tenue: 4,                    // plus rien n'est volé quand la défense vaut tant de fois l'équipage
      repos: 18,                   // heures de tranquillité pour une cité qui vient d'être pillée
      niveauMax: 10, joursParNiveau: 4, pillagesParNiveau: 3,
      // par niveau du bateau : équipage, puis navires d'escorte ; récompense en habitants de troupes : [fixe, par niveau]
      equipage: { epeiste: 15, archer: 12, hoplite: 8 }, escorte: { bireme: 1, eperon: 0.5 }, prime: [6, 4], primeNavire: 0.35,
      // Événement : un trio apparaît en pleine mer, reste « duree » heures, disparaît « absence » heures, puis revient. premier : heure de la première apparition.
      // Niveau du trio : 1, puis un de plus tous les « joursParNiveau ». garde (troupes) et tresor (de chaque ressource) valent pour le niveau 1 et grandissent avec lui.
      // croissance : part de cette hausse subie par le lieu ; prime : [habitants de troupes offerts, plus par niveau] ; navires : navires de guerre offerts ; place : écart avec l'île.
      repaires: { premier: 48, duree: 48, absence: 48, joursParNiveau: 5, trio: {
        avantposte: { nom: "Avant-poste pirate", force: "facile", garde: { epeiste: 12, archer: 8 }, mur: 0, croissance: 0.5, tresor: 1000, prime: [15, 5], navires: 0, place: [-92, 34] },
        garde: { nom: "Poste de garde pirate", force: "moyenne", garde: { epeiste: 40, archer: 35, hoplite: 25, bireme: 2 }, mur: 3, croissance: 0.75, tresor: 3000, prime: [40, 15], navires: 1, place: [92, 34] },
        ile: { nom: "Île pirate", force: "élevée", garde: { epeiste: 100, archer: 80, hoplite: 70, bireme: 6, eperon: 2 }, mur: 8, croissance: 1, tresor: 8000, prime: [80, 30], navires: 3, place: [0, 0] },
      } },
      chasse: 0.03,                // envie des rivaux d'attaquer les pirates, à chaque réflexion
    },
    // ---------- La mer s'ouvre : le premier port ----------
    // Avant lui, les pirates ignorent les cités du joueur et le marchand phénicien ne vient pas. premierRaid : heures entre ce port et le premier raid, qui vise toujours sa ville.
    large: { premierRaid: 8 },
    marchand: {
      nom: "Velerios", premiere: 0.25, // heures entre le premier port et sa première visite
      visite: 8, absence: [10, 16],    // heures à quai, puis heures avant de revenir ; il change de ville s'il y a plusieurs ports
      remise: 0.2,                     // ses troupes se paient en argent : la somme de leur prix habituel, moins cette remise
      faveur: 60,                      // argent par point de faveur, pour l'envoyé divin, qui ne coûte rien d'autre
      lot: [10, 3],                    // habitants de troupes par offre : [fixe, par niveau de port]
      taux: [1.1, 1.4], stock: 0.3,    // échanges : reçu pour 1 donné ; quantité, en part de l'entrepôt
      // niveau de port à partir duquel il propose chaque unité ; les recherches ne sont pas nécessaires. Une offre sur trois est un navire.
      terre: { epeiste: 1, frondeur: 1, archer: 1, hoplite: 1, cavalier: 4, char: 8, catapulte: 14 }, mer: { transport: 1, bireme: 2, eperon: 5, rapide: 6, triere: 12 }, mythes: 10, // mythes : trois fois moins nombreux
    },
    // ---------- Influence, titres et événements ----------
    influence: {
      grande: 2,                   // une ville compte double sur une grande île ; l'influence d'une ville : les points de ses bâtiments
      rayon: { base: 55, racine: 2.2 }, // étendue sur la carte : base + racine × racine carrée de l'influence
      zone: { vitesse: 0.1 },      // trajets vers une ville ou un village de sa zone ; défense : gardes.zone, plus bas
      archonte: { seuil: 1500, production: 0.05 }, // influence qu'il faut sur son île de départ
      stratege: { villes: 2 },     // villes sur une même grande île
      roi: { seuil: 1500, points: 2 }, // être le plus influent d'une grande île, avec au moins cette influence ; points de victoire à minuit
      hegemon: { iles: 3, jour: 15 },  // être Roi de tant de grandes îles, à partir de ce jour
      // appel : heures pour se liguer contre un nouveau roi ; envie : chance qu'un rival voisin, puis lointain, le fasse ; combat : points de combat multipliés ; victoire : points de victoire de chaque membre si le roi tombe, tenue : du roi s'il tient ; prime : points de combat, pour le joueur ; repit : heures avant une nouvelle coalition contre lui
      coalition: { appel: 24, heures: 72, envie: [0.6, 0.25], combat: 2, victoire: 2, tenue: 3, prime: 100, repit: 168 },
      guerre: { heures: 72, attente: 6, repit: 120 }, // attente : heures avant qu'un rival Hégémon la déclenche
      ebranle: 24,                 // heures pendant lesquelles une ville battue dans un événement ne compte plus
      ardeur: 0.15, assautHeures: 4, porteeGuerre: 2, // rivaux ligués : envie d'attaquer à chaque réflexion, heures entre deux assauts contre le joueur, portée multipliée
      querelle: 0.02,              // envie d'un rival d'attaquer un autre rival de la même grande île
      // Pouvoirs des grandes îles. Deux valeurs : version réduite du stratège, puis celle du roi.
      pouvoirs: { styx: 0.5, eole: [48, 24], oracle: [48, 24], colosse: { delai: 24, repos: 168 } }, // styx : part des âmes du stratège ; eole : heures entre deux attaques invisibles ; oracle : heures entre deux rapports sur une île entière ; repos : heures avant de revenir dans la même ville
    },
    // ---------- Navire de colons ----------
    // Ce qu'il faut pour le construire, selon la ville qu'il doit fonder ou prendre : la 2e, la 3e, la 4e, la 5e... prix : de chaque ressource.
    // Au-delà de la liste, chaque ville ajoute « suite » à la précédente, dans la limite de « plafond ». Mêmes règles pour les rivaux.
    siege: { heures: 24 }, // une ville battue avec un navire de colons ne change de maître qu'après ce temps, si le navire tient
    colonisation: {
      villes: [{ port: 1, academie: 4, prix: 2000 }, { port: 3, academie: 6, prix: 3500 }, { port: 6, academie: 9, prix: 5500 }, { port: 10, academie: 13, prix: 8000 }],
      suite: { port: 2, academie: 3, prix: 2500 }, plafond: { port: 20, academie: 36, prix: 25000 },
    },
    difficultes: {
      paisible:  { nom: "Paisible",  rythme: 0.8,  attaque: 0.02 },
      equilibre: { nom: "Équilibré", rythme: 1.3, attaque: 0.05 },
      rude:      { nom: "Rude",      rythme: 1.9, attaque: 0.1 },
    },
  },
  // Défenses propres à une ville, comptées dans les combats comme un objet (voir gardesDe dans moteur.js)
  gardes: {
    zone:     { nom: "Zone d'influence", camp: "def", effet: { terre: 0.05, mer: 0.05 } },
    colosse:  { nom: "Colosse de bronze", camp: "def", effet: { terre: 0.4, mer: 0.4 } },
    colosse1: { nom: "Petit colosse de bronze", camp: "def", effet: { terre: 0.2, mer: 0.2 } },
  },
  // ---------- Bonus journalier et inventaire ----------
  // Un bonus par jour réel : ressources, faveur, ou un objet tiré au sort dans la liste du jour. Jours 2 à 7 : captures de Matthieu ; jour 1 : aide officielle de Grepolis, article 3584.
  // Après le septième jour, la liste du jour 7 revient tant que la série n'est pas rompue. coupe : [objet, niveau], même chance pour tous.
  bonusJour: [
    { res: 2000, faveur: 60, coupe: [["frondeur", 5], ["hoplite", 4], ["architectes", 2]] },
    { res: 2500, faveur: 80, coupe: [["frondeur", 5], ["hoplite", 4], ["architectes2", 3], ["recrutement", 3], ["prod_bois", 2], ["prod_pierre", 2], ["prod_argent", 2]] },
    { res: 3000, faveur: 100, coupe: [["frondeur", 5], ["hoplite", 4], ["epeiste", 5], ["architectes2", 3], ["recrutement2", 3], ["marche", 3], ["attaque", 3], ["defense", 3]] },
    { res: 3500, faveur: 125, coupe: [["frondeur", 6], ["hoplite", 5], ["epeiste", 6], ["archer", 6], ["architectes2", 6], ["recrutement2", 6], ["cavalier", 4], ["loyaute", 4], ["prod_bois", 3], ["prod_pierre", 3], ["prod_argent", 3]] },
    { res: 4000, faveur: 150, coupe: [["frondeur", 6], ["hoplite", 6], ["epeiste", 6], ["archer", 6], ["architectes2", 6], ["motivation", 1], ["cavalier", 5], ["char", 5], ["marche", 4], ["attaque", 4], ["defense", 4]] },
    { res: 4500, faveur: 180, coupe: [["frondeur", 7], ["hoplite", 6], ["epeiste", 7], ["archer", 7], ["architectes2", 6], ["motivation", 1], ["troie", 1], ["encouragement", 1], ["char", 6], ["attaque2", 5], ["defense2", 5], ["ferveur", 1], ["prod_bois", 4], ["prod_pierre", 4], ["prod_argent", 4]] },
    { res: 6000, faveur: 280, coupe: [["frondeur", 8], ["hoplite", 7], ["epeiste", 8], ["archer", 8], ["architectes2", 9], ["motivation", 1], ["troie", 1], ["illumination", 1], ["encouragement", 1], ["benediction", 1], ["fete", 1], ["cavalier", 7], ["char", 7], ["marche", 6], ["attaque2", 7], ["defense2", 7], ["loyaute", 6], ["ferveur", 1]] },
  ],
  inventaire: { cases: 10, prix: [50, 50, 50, 50, 50, 100, 100, 100, 100, 100] }, // cases gratuites, puis prix en or de chaque case suivante
  // Objets. renfort : unité envoyée, « parHeure » × vitesse du monde à chaque heure, pendant autant d'heures que le niveau. heures : durée fixe ; heuresParNiveau : durée qui dépend du niveau.
  // chantier, formation : part de la durée qui reste. effet : comme celui d'un sort, dans le camp « camp ». genre : deux objets du même genre ne s'ajoutent pas, et l'effet raccourcit aussi les ordres en cours.
  // Chiffres de Grepolis : renforts, architectes et recrutement (page « Récompenses des quêtes d'île » du wiki, envoyée par Matthieu) ; Tyché (aide officielle, article 3212) ; +1 rempart et 5 miliciens de la Défense troyenne.
  // Ceux qui suivent « fete » viennent de la même page. production : part de la production de base ajoutée ; marche : vitesse des attaques et des soutiens qui partent ; faveur : pour toutes les villes du joueur (partout).
  // Choisis ici, faute de source : leur place et leur niveau dans les jours du bonus, 1 h par niveau pour la production ; 12 h de la Défense troyenne, 50 or de la bénédiction (l'aide cite 50 or au jour 7).
  objets: {
    frondeur:      { nom: "Renforts de Frondeurs", renfort: "frondeur", parHeure: 6 },
    hoplite:       { nom: "Renforts d'Hoplites", renfort: "hoplite", parHeure: 5 },
    epeiste:       { nom: "Renforts de Combattants à l'épée", renfort: "epeiste", parHeure: 6 },
    archer:        { nom: "Renforts d'Archers", renfort: "archer", parHeure: 6 },
    architectes:   { nom: "Architectes efficaces (rare)", genre: "chantier", chantier: 0.75, heuresParNiveau: 0.5, texte: "Chantiers en cours ou lancés : durée réduite de 25 %." },
    architectes2:  { nom: "Architectes efficaces (épique)", genre: "chantier", chantier: 0.5, heuresParNiveau: 0.5, texte: "Chantiers en cours ou lancés : durée réduite de 50 %." },
    recrutement:   { nom: "Recrutement accéléré", genre: "formation", formation: 0.75, heuresParNiveau: 0.5, texte: "Troupes et navires, en cours ou commandés : formation réduite de 25 %." },
    recrutement2:  { nom: "Réduction de la durée de recrutement (épique)", genre: "formation", formation: 0.5, heuresParNiveau: 0.5, texte: "Troupes et navires, en cours ou commandés : formation réduite de 50 %." },
    motivation:    { nom: "Motivation de Tyché", formation: 1 / 1.2, heures: 168, texte: "Troupes et navires commandés : formation 20 % plus rapide." },
    encouragement: { nom: "Encouragement de Tyché", camp: "def", effet: { terre: 0.05, mer: 0.05 }, heures: 168, texte: "Les unités qui défendent la ville sont 5 % plus efficaces." },
    illumination:  { nom: "Illumination de Tyché", camp: "att", effet: { terre: 0.1, mer: 0.1 }, heures: 168, texte: "Les unités de la ville attaquent avec 10 % de force en plus." },
    troie:         { nom: "Défense troyenne", rempart: 1, milice: 5, heures: 12, texte: "Remparts : un niveau de plus. Milice : 5 hommes de plus par niveau de ferme, jusqu'au niveau 25." },
    benediction:   { nom: "Bénédiction dorée", or: 50, texte: "Tu reçois 50 pièces d'or." },
    fete:          { nom: "Fête de la Fortune de Tyché", heures: 168, festival: 0.8, texte: "Les festivals de la ville coûtent 20 % de moins." },
    cavalier:      { nom: "Renforts de Cavaliers", renfort: "cavalier", parHeure: 2 },
    char:          { nom: "Renforts de Chars", renfort: "char", parHeure: 1 },
    marche:        { nom: "Mouvement des troupes amélioré", marche: 0.3, heuresParNiveau: 1, texte: "Les attaques et les soutiens qui partent de la ville vont 30 % plus vite, sauf vers les îles des divinités : le courant divin y mène tout le monde à la même allure." },
    attaque:       { nom: "Attaque améliorée (rare)", genre: "attaque", camp: "att", effet: { terre: 0.1, mer: 0.1 }, heuresParNiveau: 1, texte: "Les unités de la ville attaquent avec 10 % de force en plus, si l'attaque arrive pendant l'effet." },
    attaque2:      { nom: "Attaque améliorée (épique)", genre: "attaque", camp: "att", effet: { terre: 0.2, mer: 0.2 }, heuresParNiveau: 1, texte: "Les unités de la ville attaquent avec 20 % de force en plus, si l'attaque arrive pendant l'effet." },
    defense:       { nom: "Défense améliorée (rare)", genre: "defense", camp: "def", effet: { terre: 0.05, mer: 0.05 }, heuresParNiveau: 1, texte: "Les unités qui défendent la ville sont 5 % plus efficaces." },
    defense2:      { nom: "Défense améliorée (épique)", genre: "defense", camp: "def", effet: { terre: 0.1, mer: 0.1 }, heuresParNiveau: 1, texte: "Les unités qui défendent la ville sont 10 % plus efficaces." },
    prod_bois:     { nom: "Production de bois améliorée", production: { b: 2.5 }, heuresParNiveau: 1, texte: "La ville produit en plus 250 % de sa production de base de bois." },
    prod_pierre:   { nom: "Production de pierre améliorée", production: { p: 2.5 }, heuresParNiveau: 1, texte: "La ville produit en plus 250 % de sa production de base de pierre." },
    prod_argent:   { nom: "Production d'argent améliorée", production: { a: 2.5 }, heuresParNiveau: 1, texte: "La ville produit en plus 250 % de sa production de base d'argent." },
    loyaute:       { nom: "Loyauté forcée", loyaute: true, heuresParNiveau: 1, texte: "Les villages ne perdent pas d'humeur et ne se révoltent pas quand cette ville les pille ou leur demande des unités." },
    ferveur:       { nom: "Production de faveur améliorée", faveur: 0.5, partout: true, heures: 6, texte: "Toutes tes villes produisent 50 % de faveur en plus." },
  },
  ressources: { b: "Bois", p: "Pierre", a: "Argent" },
  types: { c: "Contondant", t: "Tranchant", j: "Jet" },

  // Prix : prix, durées : durees, plus bas. L'Académie a les deux dans paliers.
  batiments: {
    conseil:  { nom: "Sénat", max: 25, pop: 1, requis: {}, texte: "Dirige les travaux. Chaque niveau accélère toutes les constructions." },
    scierie:  { nom: "Scierie", max: 30, pop: 1, requis: {}, texte: "Abat la forêt et fournit le bois." },
    carriere: { nom: "Carrière", max: 30, pop: 1, requis: {}, texte: "Taille la falaise et fournit la pierre." },
    mine:     { nom: "Mine d'argent", max: 30, pop: 1, requis: {}, texte: "Extrait l'argent qui paie soldats et espions." },
    ferme:    { nom: "Ferme", max: 30, pop: 0, requis: {}, texte: "Nourrit la population : bâtiments, soldats et navires en consomment." },
    entrepot: { nom: "Entrepôt", max: 25, pop: 0, requis: {}, texte: "Fixe la quantité maximale de chaque ressource." },
    caserne:  { nom: "Caserne", max: 20, pop: 1, requis: { conseil: 2, ferme: 2 }, texte: "Forme les troupes terrestres. Chaque niveau accélère la formation." },
    muraille: { nom: "Remparts", max: 20, pop: 1, requis: { conseil: 3, caserne: 1 }, texte: "Renforce toutes les troupes qui défendent la cité." },
    academie: { nom: "Académie", max: 36, pop: 3, paliers: "academie", requis: { conseil: 8, ferme: 6, caserne: 5 }, texte: "Chaque niveau rapproche de nouvelles recherches. Une recherche coûte des ressources et du temps ; un point de savoir, gagné par les quêtes, remplace les ressources." },
    marche:   { nom: "Marché", max: 15, pop: 1, requis: { conseil: 3, entrepot: 3 }, texte: "Échange les ressources et ravitaille tes autres cités." },
    cachette: { nom: "Grotte", max: 10, pop: 1, requis: { conseil: 10, entrepot: 7, marche: 4 }, texte: "Protège une part des ressources du pillage et finance les espions." },
    port:     { nom: "Port", max: 20, pop: 2, requis: { conseil: 12, scierie: 10, cachette: 3 }, texte: "Construit les navires, indispensables pour atteindre les autres îles." },
    temple:   { nom: "Temple", max: 25, pop: 1, requis: { conseil: 5, academie: 3 }, texte: "Honore une divinité. Elle accorde sa faveur, qui paie les sorts et les unités mythiques." },
  },

  // Niveaux relevés sur l'aide officielle de Grepolis : bois, pierre, argent, durée en secondes (mêmes conditions que durees).
  // Un bâtiment avec « paliers » suit sa liste au lieu de prix et durees, et sa population est la même à chaque niveau.
  paliers: { academie: [
    [100, 200, 120, 107], [231, 429, 276, 509], [378, 670, 448, 1266], [535, 919, 633, 2419], [701, 1175, 828, 3997], [874, 1435, 1030, 6024],
    [1053, 1701, 1240, 8522], [1238, 1970, 1455, 11508], [1428, 2242, 1676, 15000], [1622, 2518, 1902, 19013], [1820, 2796, 2132, 23799], [2022, 3077, 2367, 26533],
    [2228, 3360, 2606, 29326], [2437, 3646, 2848, 32172], [2649, 3933, 3094, 35070], [2864, 4222, 3343, 38016], [3082, 4514, 3595, 41009], [3303, 4807, 3850, 44046],
    [3526, 5101, 4109, 47126], [3752, 5397, 4369, 50246], [3980, 5695, 4633, 53407], [4210, 5994, 4899, 56603], [4443, 6294, 5167, 59838], [4678, 6596, 5438, 63108],
    [4915, 6899, 5711, 66411], [5154, 7203, 5986, 69748], [5394, 7508, 6264, 73117], [5637, 7815, 6543, 76518], [5882, 8122, 6824, 79949], [6128, 8431, 7108, 83410],
    [6376, 8740, 7393, 86900], [6626, 9051, 7680, 90418], [6877, 9363, 7969, 93964], [7130, 9675, 8260, 97536], [7385, 9989, 8552, 101135], [7641, 10303, 8846, 104760],
  ] },

  // Prix de Grepolis par niveau : bois, pierre, argent. Pages du wiki enregistrées par Matthieu ; Temple et Grotte : aide officielle.
  // Niveau 1 du Sénat, de la Ferme et de l'Entrepôt : absent de Grepolis (déjà bâtis), valeur propre au jeu.
  prix: {
    conseil: [[70,70,50],[27,12,10],[64,32,25],[118,67,49],[191,117,81],[283,186,123],[394,275,176],[525,385,239],[676,519,313],[848,678,399],[1040,862,497],[1254,1075,607],[1490,1316,730],[1747,1588,865],[2027,1890,1014],[2328,2226,1176],[2652,2592,1352],[2999,2998,1542],[3369,3438,1746],[3762,3914,1965],[4178,4428,2199],[4617,4981,2447],[5080,5574,2710],[5567,6208,2989],[6077,6884,3283]],
    scierie: [[3,2,1],[10,9,6],[21,20,15],[36,37,27],[55,59,44],[78,86,64],[105,119,89],[135,158,117],[169,202,150],[207,252,188],[248,308,229],[292,369,275],[340,437,325],[391,510,380],[446,590,440],[504,676,503],[566,767,572],[631,865,645],[699,969,722],[771,1079,804],[846,1196,891],[924,1319,982],[1005,1448,1078],[1090,1583,1179],[1178,1725,1285],[1269,1873,1395],[1363,2027,1510],[1461,2188,1630],[1561,2355,1755],[1665,2529,1884]],
    carriere: [[1,3,2],[6,10,10],[13,21,24],[24,36,44],[38,55,70],[56,78,103],[77,105,143],[102,135,189],[131,169,242],[164,207,302],[200,248,369],[240,292,443],[284,340,524],[332,391,612],[383,446,708],[439,504,811],[499,566,921],[562,631,1038],[630,699,1163],[702,771,1295],[777,846,1435],[857,924,1582],[941,1005,1737],[1029,1090,1900],[1121,1178,2070],[1217,1269,2247],[1318,1363,2433],[1422,1461,2626],[1531,1561,2826],[1644,1665,3035]],
    mine: [[5,2,4],[19,8,14],[40,18,29],[70,32,49],[106,50,72],[150,72,101],[202,98,133],[260,128,169],[325,162,209],[397,200,252],[476,242,300],[562,288,350],[654,338,405],[753,392,462],[858,450,524],[970,512,588],[1088,578,656],[1213,648,727],[1345,722,801],[1482,800,879],[1626,882,960],[1777,968,1043],[1933,1058,1130],[2096,1152,1220],[2265,1250,1313],[2440,1352,1409],[2622,1458,1508],[2809,1568,1610],[3003,1682,1715],[3203,1800,1823]],
    ferme: [[45,35,25],[5,4,1],[24,18,5],[64,49,16],[162,131,48],[228,190,74],[304,260,107],[391,341,147],[487,433,195],[593,536,251],[709,650,316],[834,776,389],[969,913,471],[1113,1061,563],[1266,1220,665],[1428,1391,776],[1600,1573,898],[1780,1767,1030],[1970,1972,1172],[2168,2188,1326],[2375,2416,1490],[2591,2655,1667],[2815,2906,1854],[3048,3168,2054],[3290,3442,2265],[3541,3727,2488],[3800,4024,2724],[4067,4332,2973],[4343,4652,3234],[4627,4983,3508]],
    entrepot: [[40,45,20],[10,15,4],[37,58,18],[115,180,60],[242,381,130],[426,670,235],[674,1059,379],[826,1297,473],[987,1552,576],[1159,1821,686],[1340,2105,803],[1529,2403,928],[1727,2714,1060],[1933,3037,1199],[2146,3373,1344],[2368,3721,1496],[2596,4080,1654],[2832,4450,1819],[3074,4831,1990],[3324,5223,2167],[3580,5625,2349],[3842,6037,2538],[4110,6459,2732],[4385,6891,2933],[4666,7332,3138]],
    caserne: [[70,20,40],[163,64,116],[267,125,217],[380,203,338],[499,294,477],[623,399,632],[752,516,801],[885,644,984],[1022,785,1179],[1162,935,1387],[1305,1097,1606],[1451,1268,1837],[1600,1450,2077],[1751,1641,2329],[1905,1841,2590],[2061,2051,2860],[2219,2269,3140],[2380,2497,3429],[2542,2732,3727],[2706,2977,4033]],
    muraille: [[400,350,200],[400,700,429],[400,1050,670],[400,1400,919],[400,1750,1175],[400,2100,1435],[400,2450,1701],[400,2800,1970],[400,3150,2242],[400,3500,2518],[400,3850,2796],[400,4200,3077],[400,4550,3360],[400,4900,3646],[400,5250,3933],[400,5600,4222],[400,5950,4514],[400,6300,4807],[400,6650,5101],[400,7000,5397]],
    marche: [[50,20,5],[139,61,20],[254,119,44],[389,189,78],[541,271,121],[709,364,174],[891,468,236],[1085,581,307],[1292,703,388],[1510,834,477],[1739,973,557],[1978,1120,685],[2226,1275,803],[2485,1438,930],[2752,1608,1066]],
    cachette: [[200,400,700],[492,800,1306],[834,1200,1882],[1213,1600,2438],[1621,2000,2980],[2054,2400,3511],[2510,2800,4034],[2986,3200,4549],[3480,3600,5057],[3991,4000,5560]],
    port: [[400,200,100],[746,394,214],[1075,587,335],[1393,775,459],[1703,968,587],[2006,1158,718],[2305,1347,850],[2599,1535,985],[2890,1723,1121],[3177,1910,1259],[3462,2097,1398],[3744,2284,1539],[4024,2470,1680],[4301,2656,1823],[4577,2842,1967],[4850,3027,2111],[5122,3213,2257],[5393,3398,2403],[5662,3583,2551],[5929,3767,2699]],
    temple: [[25,45,30],[94,146,105],[193,291,221],[331,475,274],[804,1110,898],[1413,1893,1564],[2152,2811,2367],[3021,3858,3301],[3345,4190,3636],[3664,4511,3964],[3979,4822,4286],[4290,5125,4603],[4598,5420,4916],[4902,5709,5224],[5203,5991,5528],[5502,6268,5828],[5798,6540,6125],[6092,6807,6419],[6384,7069,6710],[6674,7328,6998],[6961,7582,7284],[7247,7833,7567],[7531,8081,7848],[7814,8325,8127],[8094,8566,8404]],
  },
  // Production par heure et par ressource à la vitesse 1, île sans bonus (page Scierie du wiki) ; multipliée par vitesseMonde.
  production: [8, 12, 18, 24, 30, 37, 43, 51, 58, 66, 73, 81, 89, 98, 106, 114, 123, 132, 141, 150, 159, 168, 178, 187, 197, 206, 216, 226, 236, 246],
  // Durée de chaque niveau en secondes, relevée sur l'aide officielle de Grepolis : monde de vitesse 1, Sénat au niveau senatReference, sans la recherche Grue.
  // L'Académie a la sienne dans paliers. Niveau 1 du Sénat, de la Ferme et de l'Entrepôt : absent de l'aide, jamais construit ici.
  durees: {
    conseil: [2, 3, 5, 8, 128, 316, 570, 1119, 4675, 10322, 16144, 20413, 24401, 26620, 28637, 31089, 33453, 35705, 37817, 39767, 41527, 43073, 44379, 45421, 46114],
    scierie: [2, 3, 5, 8, 33, 87, 171, 373, 1764, 4572, 7258, 9435, 11612, 13064, 14515, 16408, 18416, 20525, 22745, 25073, 27508, 30051, 32699, 35453, 38312, 41276, 44345, 47517, 50793, 54172],
    carriere: [2, 3, 5, 8, 38, 102, 201, 437, 2066, 5355, 8500, 11050, 13600, 15300, 17001, 18874, 20822, 22842, 24932, 27093, 29321, 31617, 33977, 36402, 38891, 41442, 44055, 46729, 49462, 52255],
    mine: [2, 3, 5, 8, 58, 149, 280, 578, 2552, 6065, 9627, 12514, 15402, 17328, 19253, 21088, 22969, 24897, 26870, 28885, 30942, 33040, 35177, 37352, 38700, 41815, 44100, 46420, 48775, 51164],
    ferme: [2, 125, 250, 315, 320, 360, 1752, 3203, 6606, 12010, 16607, 20166, 23724, 26690, 29655, 33095, 36687, 40432, 44324, 48362, 52544, 56869, 61332, 65935, 70673, 75546, 80551, 85689, 90956, 96353],
    entrepot: [2, 3, 5, 8, 114, 290, 541, 1101, 4789, 11175, 17738, 23059, 28380, 31928, 35475, 38407, 41380, 44394, 47447, 50536, 53662, 56823, 60016, 63241, 66497],
    caserne: [634, 1508, 2504, 3588, 4742, 5956, 7222, 8534, 9888, 11280, 12706, 14167, 15657, 17178, 18725, 20298, 21896, 23517, 25162, 26828],
    muraille: [80, 395, 1003, 1945, 3249, 4942, 7045, 9577, 12557, 16000, 20123, 22532, 25003, 27533, 30116, 32752, 35437, 38170, 40950, 43774],
    marche: [25, 158, 477, 1062, 2006, 3418, 5432, 8217, 11988, 17026, 22034, 25326, 28786, 32411, 36192],
    cachette: [37, 205, 556, 1127, 1949, 3050, 4453, 6182, 8256, 10694],
    port: [95, 408, 956, 1749, 2794, 4097, 5664, 7497, 9601, 11979, 14780, 15671, 17762, 19271, 20790, 22320, 23859, 25407, 26964, 28529],
    temple: [200, 305, 310, 315, 320, 360, 1746, 3990, 8337, 17101, 29293, 41960, 53836, 66503, 79170, 85242, 91370, 97550, 103780, 110057, 116380, 122747, 129156, 135606, 142095],
  },
  // Premiers niveaux, choisis pour ce jeu à la place de l'aide officielle : ni instantanés (Sénat, mines), ni trop longs (Caserne).
  // Mêmes unités que durees ; au Sénat 1, diviser par 3,6 donne les secondes réelles. Ensuite, durees reprend la main.
  dureesDebut: {
    conseil: [53, 53, 125, 250, 430, 480, 600, 780],
    scierie: [53, 53, 100, 190, 310, 400, 540, 760],
    carriere: [53, 53, 100, 190, 310, 400, 540, 760],
    mine: [53, 53, 100, 190, 310, 400, 540, 760],
    ferme: [53, 60, 120, 210, 310, 430, 900],
    entrepot: [53, 53, 100, 190, 310, 430, 700, 1200],
    caserne: [130, 200, 300, 400, 560, 1000, 1900, 3500, 6500],
    marche: [80, 220], cachette: [80, 240],
  },
  senatReference: 15,
  // Part de la durée selon le niveau : du Sénat pour les chantiers, de la Caserne ou du Port pour les unités (mêmes sources).
  partSenat: [1.0, 0.986, 0.97, 0.953, 0.935, 0.915, 0.895, 0.874, 0.853, 0.83, 0.808, 0.784, 0.761, 0.737, 0.712, 0.687, 0.661, 0.636, 0.609, 0.583, 0.556, 0.529, 0.501, 0.474, 0.445],
  partFormation: [1.0, 0.9898, 0.9778, 0.9657, 0.9537, 0.9407, 0.9278, 0.9148, 0.9009, 0.887, 0.8741, 0.8602, 0.8454, 0.8315, 0.8185, 0.8028, 0.788, 0.7741, 0.7593, 0.7444],

  // bord = places prises dans un transport (sinon pop) ; elan = navires accélérés ; vol = traverse la mer sans navire et sans livrer la bataille navale ; dieu = divinité à vénérer ("tous" : n'importe laquelle) ; faveur = prix en faveur divine
  // att = attaque, type = type de dégâts, def = défense par type
  // Chiffres de la page « Unités » du wiki français de Grepolis, recoupés avec l'aide officielle (article 3371).
  // min : durée au niveau 1 de la Caserne ou du Port, déduite de l'aide officielle (articles 3287 et 3296 ; Érinye : 3452).
  // Autres unités mythiques : durée absente de l'aide, estimée dans la même proportion que l'Érinye.
  // Choisis pour ce jeu : requis, siege, et les habitants et le prix du navire de colons (voir reglages.colonisation).
  unites: {
    milice:     { nom: "Milicien", lieu: null, att: 0, type: "c", def: { c: 6, t: 8, j: 4 }, vit: 0, butin: 0, pop: 0, cout: [0, 0, 0], min: 0, texte: "Paysans armés, levés à la ferme pour quelques heures." },
    epeiste:    { nom: "Épéiste", lieu: "caserne", att: 5, type: "c", def: { c: 14, t: 8, j: 30 }, vit: 8, butin: 16, pop: 1, cout: [95, 0, 85], min: 18, requis: { caserne: 1 }, texte: "Grand bouclier. Le meilleur contre les projectiles." },
    frondeur:   { nom: "Frondeur", lieu: "caserne", att: 23, type: "j", def: { c: 7, t: 8, j: 2 }, vit: 14, butin: 8, pop: 1, cout: [55, 100, 40], min: 20, requis: { caserne: 1 }, tech: "fronde", texte: "Attaquant bon marché, très fragile en défense." },
    archer:     { nom: "Archer", lieu: "caserne", att: 8, type: "j", def: { c: 7, t: 25, j: 13 }, vit: 12, butin: 24, pop: 1, cout: [120, 0, 75], min: 19, requis: { caserne: 2 }, tech: "archerie", texte: "Défenseur. Brise les charges à l'arme tranchante." },
    hoplite:    { nom: "Hoplite", lieu: "caserne", att: 16, type: "t", def: { c: 18, t: 12, j: 7 }, vit: 6, butin: 8, pop: 1, cout: [0, 75, 150], min: 23, requis: { caserne: 4 }, tech: "hoplite", texte: "Polyvalent. Attaque bien et arrête la cavalerie." },
    cavalier:   { nom: "Cavalier", lieu: "caserne", att: 60, type: "c", def: { c: 18, t: 1, j: 24 }, vit: 22, butin: 72, pop: 3, cout: [240, 120, 360], min: 72, requis: { caserne: 8 }, tech: "equitation", texte: "Rapide, frappe fort et rapporte beaucoup de butin." },
    char:       { nom: "Char de guerre", lieu: "caserne", att: 56, type: "t", def: { c: 76, t: 16, j: 56 }, vit: 18, butin: 64, pop: 4, cout: [200, 440, 320], min: 96, requis: { caserne: 12 }, tech: "char", texte: "Solide en attaque comme en défense, mais coûteux." },
    catapulte:  { nom: "Catapulte", lieu: "caserne", att: 100, type: "j", def: { c: 30, t: 30, j: 30 }, vit: 2, butin: 400, pop: 15, cout: [700, 700, 700], min: 360, requis: { caserne: 15 }, tech: "catapulte", siege: 0.25, texte: "Abat le rempart. Quatre catapultes retirent un niveau." },
    transport:  { nom: "Navire de transport", lieu: "port", mer: 1, att: 0, defMer: 0, vit: 8, places: 26, pop: 7, cout: [500, 500, 400], min: 160, requis: { port: 1 }, texte: "Embarque jusqu'à 26 habitants de troupes." },
    bireme:     { nom: "Birème", lieu: "port", mer: 1, att: 24, defMer: 160, vit: 15, pop: 8, cout: [800, 700, 180], min: 165, requis: { port: 1 }, tech: "bireme", texte: "Garde le port et coule les flottes ennemies." },
    eperon:     { nom: "Bateau-feu", pluriel: "Bateaux-feux", lieu: "port", mer: 1, att: 200, defMer: 60, vit: 13, pop: 10, cout: [1300, 300, 800], min: 240, requis: { port: 5 }, tech: "bateaufeu", texte: "Ouvre la route aux transports en éperonnant les défenseurs." },
    // sacrifice : chaque navire détruit un navire de guerre ennemi et coule avec lui, après la bataille navale ; ne peut pas attaquer
    brulot:     { nom: "Navire incendiaire", pluriel: "Navires incendiaires", lieu: "port", mer: 1, sacrifice: 1, att: 0, defMer: 0, vit: 5, pop: 8, cout: [500, 750, 150], min: 66.67, requis: { port: 8 }, tech: "brulot", texte: "Défense seulement. Après la bataille, chacun coule un navire de guerre ennemi et sombre avec lui." },
    rapide:     { nom: "Transport rapide", pluriel: "Transports rapides", lieu: "port", mer: 1, att: 0, defMer: 0, vit: 15, places: 10, pop: 5, cout: [800, 0, 400], min: 120, requis: { port: 5 }, tech: "rapide", texte: "Embarque jusqu'à 10 habitants de troupes, presque deux fois plus vite que le transport." },
    triere:     { nom: "Trière", lieu: "port", mer: 1, att: 250, defMer: 250, vit: 15, pop: 16, cout: [2000, 1300, 1300], min: 240, requis: { port: 10 }, tech: "triere", texte: "Attaque et défend aussi bien, mais occupe beaucoup d'habitants." },
    colon:      { nom: "Navire de colons", lieu: "port", mer: 1, att: 0, defMer: 0, vit: 3, pop: 40, cout: [2000, 2000, 2000], min: 1080, requis: { port: 1 }, tech: "colonisation", texte: "Fonde une ville sur un terrain libre. Prix, port et académie exigés montent à chaque ville. Après une attaque victorieuse, il assiège la cité : s'il tient 24 heures, elle devient tienne." },
    // ---------- Unités mythiques ----------
    envoye:     { nom: "Envoyé divin", pluriel: "Envoyés divins", lieu: "caserne", dieu: "tous", faveur: 12, att: 45, type: "c", def: { c: 40, t: 40, j: 40 }, vit: 16, butin: 5, pop: 3, cout: [0, 0, 0], min: 7, requis: { temple: 1, caserne: 1 }, texte: "Ne coûte que de la faveur. Toutes les divinités l'accordent." },
    minotaure:  { nom: "Minotaure", lieu: "caserne", dieu: "zeus", faveur: 180, att: 650, type: "c", def: { c: 750, t: 330, j: 640 }, vit: 10, butin: 480, pop: 30, cout: [2500, 1050, 5450], min: 90, requis: { temple: 5, caserne: 5 }, texte: "Force brute. Aussi redoutable à l'assaut que sur les remparts." },
    manticore:  { nom: "Manticore", lieu: "caserne", dieu: "zeus", faveur: 270, vol: 1, att: 1010, type: "t", def: { c: 170, t: 225, j: 505 }, vit: 22, butin: 360, pop: 45, cout: [5500, 3750, 4250], min: 146, requis: { temple: 12, caserne: 10 }, texte: "Fond sur les îles voisines sans aucun navire." },
    cyclope:    { nom: "Cyclope", lieu: "caserne", dieu: "poseidon", faveur: 240, att: 1035, type: "j", def: { c: 1050, t: 10, j: 1450 }, vit: 8, butin: 320, pop: 40, cout: [3000, 5000, 4000], min: 129, requis: { temple: 5, caserne: 8 }, texte: "Lance des rochers. Seules les armes tranchantes en viennent à bout." },
    hydre:      { nom: "Hydre", lieu: "port", mer: 1, dieu: "poseidon", faveur: 300, att: 1310, defMer: 1400, vit: 6, pop: 50, cout: [6750, 3500, 4750], min: 158, requis: { temple: 12, port: 8 }, texte: "Monstre marin : attaque et garde le port mieux qu'une escadre." },
    harpie:     { nom: "Harpie", lieu: "caserne", dieu: "hera", faveur: 85, vol: 1, att: 295, type: "c", def: { c: 105, t: 70, j: 1 }, vit: 28, butin: 340, pop: 14, cout: [2000, 500, 1700], min: 48, requis: { temple: 5, caserne: 5 }, texte: "Vole vite et loin, et rapporte un énorme butin." },
    meduse:     { nom: "Méduse", lieu: "caserne", dieu: "hera", faveur: 110, att: 425, type: "t", def: { c: 480, t: 345, j: 290 }, vit: 6, butin: 400, pop: 18, cout: [1100, 2700, 1600], min: 62, requis: { temple: 12, caserne: 8 }, texte: "Son regard change en pierre assaillants et défenseurs." },
    centaure:   { nom: "Centaure", lieu: "caserne", dieu: "athena", faveur: 70, att: 134, type: "j", def: { c: 195, t: 585, j: 80 }, vit: 18, butin: 200, pop: 12, cout: [2300, 400, 900], min: 42, requis: { temple: 5, caserne: 5 }, texte: "Archer rapide, excellent contre les armes tranchantes." },
    pegase:     { nom: "Pégase", lieu: "caserne", dieu: "athena", faveur: 120, vol: 1, att: 100, type: "t", def: { c: 750, t: 275, j: 275 }, vit: 35, butin: 160, pop: 20, cout: [4000, 1300, 700], min: 68, requis: { temple: 12, caserne: 8 }, texte: "Rapide : renforce une cité lointaine sans navire." },
    cerbere:    { nom: "Cerbère", lieu: "caserne", dieu: "hades", faveur: 180, att: 210, type: "c", def: { c: 825, t: 300, j: 1575 }, vit: 4, butin: 240, pop: 30, cout: [1950, 2350, 4700], min: 96, requis: { temple: 5, caserne: 5 }, texte: "Gardien des Enfers. Aucun projectile ne le fait reculer." },
    erinye:     { nom: "Érinye", lieu: "caserne", dieu: "hades", faveur: 330, att: 1700, type: "j", def: { c: 460, t: 460, j: 595 }, vit: 10, butin: 440, pop: 55, cout: [3300, 6600, 6600], min: 180, requis: { temple: 12, caserne: 10 }, texte: "La vengeance même : une attaque dévastatrice." },
    sanglier:   { nom: "Sanglier de Calydon", lieu: "caserne", dieu: "artemis", faveur: 120, att: 180, type: "t", def: { c: 700, t: 700, j: 100 }, vit: 16, butin: 240, pop: 20, cout: [2900, 1500, 1600], min: 68, requis: { temple: 5, caserne: 5 }, texte: "Mur de défenses et de muscles, mais craint les projectiles." },
    griffon:    { nom: "Griffon", lieu: "caserne", dieu: "artemis", faveur: 230, vol: 1, att: 900, type: "c", def: { c: 320, t: 330, j: 100 }, vit: 18, butin: 350, pop: 35, cout: [4100, 2100, 5200], min: 129, requis: { temple: 12, caserne: 10 }, texte: "Frappe depuis le ciel, d'une île à l'autre." },
    // Ladon : 180 habitants selon l'aide officielle ; la page « Unités » du wiki en est restée à 85.
    // meute : +taux d'attaque par tranche de « pas » habitants que la défense a de plus que les ladons ; autres = bonus par ladon pour le reste de l'armée.
    ladon:      { nom: "Ladon", lieu: "caserne", dieu: "ares", faveur: 490, vol: 1, att: 2530, type: "j", def: { c: 2390, t: 1950, j: 2100 }, vit: 100, butin: 2200, pop: 180, cout: [21000, 21500, 20500], min: 236, requis: { temple: 12, caserne: 10 }, meute: { pas: 3000, taux: 0.06, max: 1.5, autres: 0.01, maxAutres: 0.1 }, texte: "Plus l'ennemi est nombreux, plus il frappe fort : +6 % par 3 000 habitants d'écart. +1 % d'attaque par ladon pour le reste de l'armée." },
    sparte:     { nom: "Sparte", lieu: "caserne", dieu: "ares", faveur: 60, att: 205, type: "c", def: { c: 100, t: 100, j: 150 }, vit: 16, butin: 275, pop: 10, bord: 1, cout: [1000, 975, 1025], min: 28, requis: { temple: 5, caserne: 5 }, texte: "Guerrier né des dents du dragon. N'occupe qu'une place à bord des transports." },
    satyre:     { nom: "Satyre", lieu: "caserne", dieu: "aphrodite", faveur: 95, att: 385, type: "t", def: { c: 55, t: 105, j: 170 }, vit: 136, butin: 335, pop: 16, cout: [1450, 750, 2600], min: 51, requis: { temple: 5, caserne: 5 }, texte: "Rapide comme le vent. Attaque et pille avant même d'être annoncé." },
    sirene:     { nom: "Sirène", lieu: "port", mer: 1, dieu: "aphrodite", faveur: 110, att: 180, defMer: 170, vit: 22, pop: 16, elan: { par: 0.02, max: 1 }, cout: [1700, 1300, 2200], min: 51, requis: { temple: 12, port: 8 }, texte: "Chaque sirène accélère de 2 % tous les navires qui l'accompagnent, jusqu'à 100 %." },
  },

  // Recherches de Grepolis. aca = niveau d'académie, cout = bois, pierre, argent, min = durée en minutes.
  // Tes cités paient cout, ou reglages.savoirParRecherche point de savoir au choix, pour la même durée ; les rivaux, sans quêtes, paient toujours cout.
  // Niveaux, points, prix et effets : aide officielle de Grepolis. Durées : publiées pour instructeur, charpentier naval, conscription,
  // phalange, bélier et sélection divine ; les autres sont estimées à partir de celles-là.
  // attente = sans effet tant que le jeu n'a pas ce qu'il faut : la recherche est montrée mais ne se paie pas.
  recherches: {
    fronde:       { nom: "Frondeur", aca: 1, cout: [300, 500, 200], min: 20, texte: "Débloque le frondeur." },
    archerie:     { nom: "Archer", aca: 1, cout: [550, 100, 400], min: 20, texte: "Débloque l'archer." },
    garde:        { nom: "Garde de la ville", aca: 1, cout: [400, 300, 300], min: 20, texte: "+5 miliciens par niveau de ferme." },
    hoplite:      { nom: "Hoplite", aca: 4, cout: [600, 200, 850], min: 45, texte: "Débloque l'hoplite." },
    diplomatie:   { nom: "Diplomatie", aca: 4, cout: [100, 400, 200], min: 45, texte: "+15 % de ressources sur les demandes et les pillages dans les villages." },
    meteo:        { nom: "Météorologie", aca: 4, cout: [2500, 1700, 6500], min: 45, texte: "Les troupes de la caserne se déplacent 10 % plus vite." },
    espionnage:   { nom: "Espionnage", aca: 7, cout: [900, 900, 1100], min: 90, texte: "Tes espions sont 20 % plus forts." },
    butin:        { nom: "Butin", aca: 7, cout: [1200, 1200, 1200], min: 90, texte: "8 demandes et 8 pillages au choix dans les villages, au lieu de 4." },
    ceramique:    { nom: "Céramique", aca: 7, cout: [700, 1500, 900], min: 90, texte: "L'entrepôt contient 2 500 de plus de chaque ressource." },
    loyaute:      { nom: "Loyauté des villageois", aca: 7, cout: [1300, 1300, 1300], min: 90, texte: "+115 % de ressources sur les demandes et les pillages, mais les villages mettent deux fois plus de temps à se remettre." },
    equitation:   { nom: "Cavalier", aca: 10, cout: [1400, 700, 1800], min: 150, texte: "Débloque le cavalier." },
    architecture: { nom: "Architecture", aca: 10, cout: [1900, 2100, 1300], min: 150, texte: "Les bâtiments coûtent 15 % de ressources en moins." },
    instructeur:  { nom: "Instructeur", aca: 10, cout: [800, 1300, 1600], min: 150, texte: "Troupes de la caserne formées 10 % plus vite, sauf les unités mythiques." },
    colonisation: { nom: "Navire de colonisation", aca: 4, cout: [7500, 7500, 9500], min: 300, texte: "Débloque le navire de colons, qui fonde des villes sur les terrains libres." },
    bireme:       { nom: "Birème", aca: 13, cout: [2800, 1300, 2200], min: 300, texte: "Débloque la birème." },
    grue:         { nom: "Grue", aca: 13, cout: [3000, 1800, 1400], min: 300, texte: "Constructions 15 % plus rapides." },
    chantier:     { nom: "Charpentier naval", aca: 13, cout: [5000, 2000, 3900], min: 400, texte: "Navires construits 10 % plus vite, sauf les unités mythiques." },
    char:         { nom: "Char de guerre", aca: 16, cout: [3700, 1900, 2800], min: 400, texte: "Débloque le char de guerre." },
    bateaufeu:    { nom: "Bateau-feu", aca: 16, cout: [4400, 2000, 2400], min: 400, texte: "Débloque le bateau-feu, le navire d'attaque." },
    conscription: { nom: "Conscription", aca: 16, cout: [3800, 4200, 6000], min: 400, texte: "Les troupes de la caserne coûtent 10 % de ressources en moins, sauf les unités mythiques." },
    brulot:       { nom: "Navire incendiaire", aca: 19, cout: [5300, 2600, 2700], min: 600, texte: "Débloque le navire incendiaire." },
    catapulte:    { nom: "Catapulte", aca: 19, cout: [5500, 2900, 3600], min: 600, texte: "Débloque la catapulte." },
    cryptographie:{ nom: "Cryptographie", aca: 19, cout: [2500, 3000, 5100], min: 600, texte: "La grotte résiste 10 % mieux aux espions ennemis." },
    democratie:   { nom: "Démocratie", aca: 19, cout: [3100, 3100, 4100], min: 600, texte: "Il faut 10 % de temps en plus pour renverser la ville.", attente: "Une ville se prend en une seule bataille, sans siège : rien à rallonger" },
    rapide:       { nom: "Transport rapide", aca: 22, cout: [6500, 2800, 3200], min: 850, texte: "Débloque le transport rapide." },
    charrue:      { nom: "Charrue", aca: 22, cout: [3000, 3300, 2100], min: 850, texte: "La ferme nourrit 200 habitants de plus." },
    couchettes:   { nom: "Couchettes", aca: 22, cout: [8900, 5200, 7800], min: 850, texte: "Chaque navire de transport embarque 6 habitants de plus." },
    triere:       { nom: "Trière", aca: 25, cout: [6500, 3800, 4700], min: 1200, texte: "Débloque la trière." },
    phalange:     { nom: "Phalange", aca: 25, cout: [4000, 4000, 15000], min: 1200, texte: "Les troupes à terre sont 10 % plus fortes, en attaque et en défense, sauf les unités mythiques." },
    percee:       { nom: "Percée", aca: 25, cout: [8000, 8000, 9000], min: 1200, texte: "Permet d'attaquer par percée : même si la bataille navale est perdue, une partie des transports passe. Les navires se battent alors deux fois moins bien." },
    maths:        { nom: "Mathématiques", aca: 25, cout: [7100, 4400, 8600], min: 1200, texte: "Les navires coûtent 10 % de ressources en moins, sauf les unités mythiques." },
    belier:       { nom: "Bélier", aca: 28, cout: [7900, 9200, 14000], min: 1650, texte: "Les navires sont 10 % plus forts, en attaque et en défense, sauf les unités mythiques." },
    cartographie: { nom: "Cartographie", aca: 28, cout: [10000, 6700, 12500], min: 1650, texte: "Les navires se déplacent 10 % plus vite." },
    conquete:     { nom: "Conquête", aca: 28, cout: [12000, 12000, 16000], min: 1650, texte: "Permet d'assiéger la cité d'un autre joueur avec un navire de colons. Les villes tenues par un personnage, comme Phorbas, se prennent sans elle." },
    grele:        { nom: "Grêle de pierres", aca: 31, cout: [8500, 5900, 6600], min: 1900, texte: "Après une victoire, chaque catapulte survivante ajoute 10 % de chances d'abattre un niveau d'un bâtiment." },
    pillage:      { nom: "Pillage de temple", aca: 31, cout: [9200, 5300, 10000], min: 1900, texte: "Après une victoire, chaque unité mythique survivante vole 5 de faveur, sauf l'hydre." },
    divine:       { nom: "Sélection divine", aca: 31, cout: [10000, 8000, 12000], min: 1900, texte: "Les unités mythiques sont 10 % plus fortes, en attaque et en défense." },
    experience:   { nom: "Expérience de combat", aca: 34, cout: [9800, 11400, 14200], min: 2200, texte: "Un point de combat en plus pour 10 unités perdues contre un autre joueur." },
    vin:          { nom: "Vin fort", aca: 34, cout: [8000, 6500, 11000], min: 2200, texte: "Les festivals de la ville durent un sixième de temps en moins." },
    voiles:       { nom: "Mettre les voiles", aca: 34, cout: [13000, 9700, 15500], min: 2200, texte: "Les navires de colons se déplacent 10 % plus vite." },
  },
  // Forces des recherches : tout se règle ici.
  effetsRecherche: { milice: 1.5, diplomatie: 0.15, loyaute: { gain: 1.15, delai: 2 }, marche: 0.1, espion: 1.2, contreEspion: 1.1, entrepot: 2500, prixBatiment: 0.85, dureeBatiment: 0.85,
    formation: 0.9, prixUnite: 0.9, population: 200, places: 6, force: 1.1, percee: 0.5, experience: 0.1, festival: 5 / 6, grele: 0.1, faveurParMythe: 5 },
  // Parties d'avant les recherches de Grepolis : ancienne étude → nouvelle
  anciennesRecherches: { fronde: "fronde", archerie: "archerie", garde: "garde", phalange: "hoplite", charpente: "bireme", charrue: "charrue", equitation: "equitation", pillage: "butin", eperonnage: "bateaufeu", maconnerie: "grue", discipline: "instructeur", charrerie: "char", forge: "phalange", siege: "catapulte", colonisation: "colonisation" },

  // ---------- Dieux et sorts (partie et simulateur), héros (simulateur seulement) ----------
  // Prix et effets du wiki de Grepolis. Durées en heures de jeu (monde x1).
  // faveur : prix. fureur : part de la fureur consommée en plus (Arès).
  // cible : où il se lance, une ou plusieurs parmi
  //   "attaque" = une de ses attaques en route ; "assaut" = une attaque ennemie en route vers soi ; "ville" = sa cité ; "rival" = une cité ennemie ; "troupes" = une unité de la cité.
  // ville : effet sur une cité. heures = durée ; caserne, port = multiplicateurs de temps ; production = part de la production de base, en plus ou en moins ; le reste agit tout de suite.
  // coup : pertes immédiates infligées à une attaque ou à une cité, [min, max] ; tirées au hasard au lancement.
  // effet : effet dans la bataille, pour le camp (att ou def) du lanceur : terre / mer = bonus ; ennemiTerre / ennemiMer = malus adverse ; jet = unités de jet ;
  //   retour = part des morts à terre qui reviennent ; soif = bonus tiré de la fureur ; troupes, flotte, mur = moyenne d'un sort à hasard (simulateur seulement, moyenne: 1).
  // passif : actif en permanence tant que la divinité est vénérée. attente : sans effet pour l'instant, et pourquoi.
  dieux: { zeus: "Zeus", poseidon: "Poséidon", hera: "Héra", athena: "Athéna", hades: "Hadès", artemis: "Artémis", aphrodite: "Aphrodite", ares: "Arès" },
  devises: { // fenêtre du Temple : la phrase en gras, puis la présentation
    zeus: ["Zeus est le maître du ciel et de la foudre.", "Il a pris le trône de l'Olympe à son propre père, Chronos. Quand sa colère descend sur la terre, ses éclairs réduisent en cendres ce que les hommes ont bâti."],
    poseidon: ["Poséidon est le dieu des mers.", "Il vit dans un palais de cristal, au fond de l'océan. De bonne humeur, il calme les flots. En colère, il plante son trident dans la terre, brise les murs et engloutit les flottes."],
    hera: ["Héra est la déesse de la famille.", "Épouse de Zeus, elle a bon cœur : elle donne force et courage aux habitants, protège les mariages et veille sur les fermiers pendant les jours froids de l'hiver."],
    athena: ["Athéna est la déesse de la sagesse.", "Fille de Zeus et protectrice des cités, elle reste auprès des guerriers quand l'ennemi est aux portes de la ville, et fait de leurs rangs un mur que rien ne traverse."],
    hades: ["Hadès est le maître des Enfers.", "Il règne sur le royaume des morts et garde ses trésors. Il sème la maladie sur son passage, et Cerbère, le chien à trois têtes, veille à l'entrée de son domaine."],
    artemis: ["Artémis est la déesse de la chasse.", "Sévère et sauvage, elle se méfie des hommes et règne sur les animaux. Elle guide les flèches des archers, trouble l'esprit de ses ennemis et efface leurs sortilèges."],
    aphrodite: ["Aphrodite est la déesse de l'amour et de la beauté.", "Son charme attire les habitants et fait grandir la ville. Sur le champ de bataille, il envoûte l'ennemi et affaiblit sa défense."],
    ares: ["Arès est le dieu de la guerre.", "Des armées entières tremblent devant lui. Le sang versé en son nom nourrit sa fureur, qui rend ses sorts plus puissants."] },
  sorts: {
    signe:        { dieu: "zeus", nom: "Signe divin", faveur: 50, cible: ["ville"], ville: { don: { char: 1 } }, texte: "La ville reçoit un char de guerre." },
    eclair:       { dieu: "zeus", nom: "Éclair", faveur: 200, cible: ["rival"], temples: 4, ville: { batiment: 1 }, texte: "Retire un niveau à un bâtiment pris au hasard. Il faut 4 niveaux de temples de Zeus." },
    vent:         { dieu: "zeus", nom: "Un vent favorable", faveur: 250, cible: ["attaque"], camp: "att", effet: { mer: 0.1 }, texte: "+10 % de puissance pour les navires qui attaquent." },
    colere:       { dieu: "zeus", nom: "La colère de Zeus", faveur: 300, cible: ["assaut"], camp: "def", coup: [0.1, 0.3], moyenne: 1, effet: { troupes: 0.2 }, texte: "Détruit 10 à 30 % des unités terrestres qui attaquent." },
    cadeau:       { dieu: "poseidon", nom: "Cadeau de la mer", faveur: 25, cible: ["ville"], ville: { res: { b: 800 } }, texte: "La ville reçoit 800 de bois." },
    appel:        { dieu: "poseidon", nom: "L'appel de la mer", faveur: 60, cible: ["ville"], ville: { heures: 12, port: 0.5 }, texte: "Navires commandés pendant 12 h : construits deux fois plus vite." },
    seisme:       { dieu: "poseidon", nom: "Tremblement de terre", court: "Tremblement", faveur: 350, cible: ["rival"], camp: "att", ville: { rempart: [1, 3] }, moyenne: 1, effet: { mur: 2 }, texte: "Les remparts perdent 1 à 3 niveaux." },
    tempete:      { dieu: "poseidon", nom: "Tempête maritime", court: "Tempête", faveur: 280, cible: ["assaut", "rival"], coup: [0.1, 0.3], flotte: 1, moyenne: 1, effet: { flotte: 0.2 }, texte: "Détruit 10 à 30 % des navires, sauf les transports. Peut frapper plusieurs fois la même attaque." },
    mariage:      { dieu: "hera", nom: "Mariage", faveur: 30, cible: ["ville"], ville: { res: { b: 200, p: 200, a: 200 } }, texte: "La ville reçoit 200 de bois, de pierre et d'argent." },
    satisfaction: { dieu: "hera", nom: "Satisfaction", faveur: 120, cible: ["ville"], ville: { heures: 12, production: 0.5 }, texte: "+50 % de la production de base pendant 12 h." },
    naissances:   { dieu: "hera", nom: "Augmentation des naissances", faveur: 80, cible: ["ville"], ville: { heures: 12, caserne: 0.5 }, texte: "Troupes commandées à la caserne pendant 12 h : formées deux fois plus vite." },
    nostalgie:    { dieu: "hera", nom: "Nostalgie", faveur: 140, cible: ["assaut"], camp: "def", effet: { ennemiTerre: -0.1, ennemiMer: -0.1 }, texte: "Les unités terrestres et navales qui attaquent sont 10 % plus faibles." },
    deesse:       { dieu: "athena", nom: "Déesse protectrice", faveur: 60, cible: ["ville"], ville: { hasard: 5 }, texte: "La ville reçoit 5 unités terrestres au hasard." },
    sagesse:      { dieu: "athena", nom: "Sagesse", faveur: 140, cible: ["assaut"], vision: 1, texte: "Rapport d'espionnage sur une troupe ennemie en route." },
    protection:   { dieu: "athena", nom: "Protection de la ville", faveur: 130, cible: ["ville"], ville: { heures: 12, bouclier: 1 }, texte: "Aucun sort ne peut plus toucher la ville pendant 12 h, pas même les tiens." },
    force:        { dieu: "athena", nom: "Force héroïque", faveur: 200, cible: ["attaque"], camp: "att", effet: { terre: 0.1 }, texte: "+10 % de force pour les unités terrestres et mythiques, dans la prochaine bataille." },
    peste:        { dieu: "hades", nom: "Peste", faveur: 250, cible: ["rival"], ville: { heures: 6, production: -0.5 }, texte: "Production de base réduite de 50 % pendant 6 h." },
    enfers:       { dieu: "hades", nom: "Retour des Enfers", faveur: 400, cible: ["attaque"], camp: "att", effet: { retour: 0.1 }, texte: "10 % des unités terrestres perdues au combat reviennent." },
    tresor:       { dieu: "hades", nom: "Trésor des Enfers", faveur: 30, cible: ["ville"], ville: { res: { a: 500 } }, texte: "La ville reçoit 500 pièces d'argent." },
    casque:       { dieu: "hades", nom: "Casque d'invisibilité", faveur: 120, cible: ["attaque"], cache: 0.1, texte: "Les troupes sont invisibles pendant les premiers 10 % du trajet : le rival ne réagit pas. Sans effet au-delà." },
    nature:       { dieu: "artemis", nom: "Cadeau de la nature", faveur: 30, cible: ["ville"], ville: { res: { p: 650 } }, texte: "La ville reçoit 650 de pierre." },
    chasse:       { dieu: "artemis", nom: "Concentration de la chasseresse", court: "Concentration", faveur: 100, cible: ["attaque"], camp: "att", effet: { jet: 0.15 }, texte: "+15 % de dégâts pour les unités de combat à distance." },
    illusion:     { dieu: "artemis", nom: "Illusion", faveur: 260, cible: ["rival"], illusion: 15, texte: "Le rival voit arriver une armée qui n'existe pas : il garde ses troupes chez lui et gaspille sa faveur." },
    purification: { dieu: "artemis", nom: "Purification", faveur: 200, cible: ["ville", "rival", "assaut"], purge: 1, texte: "Lève tous les sorts qui agissent sur une ville ou une troupe, sauf si Athéna la protège." },
    narcisse:     { dieu: "aphrodite", nom: "Narcissisme", faveur: 350, cible: ["rival"], camp: "att", ville: { heures: 12 }, effet: { ennemiTerre: -0.1, ennemiMer: -0.1 }, texte: "Les unités qui défendent la ville sont 10 % moins efficaces pendant 12 h." },
    festival:     { dieu: "aphrodite", nom: "Festival caritatif", faveur: 130, cible: ["ville"], marche: { parSort: 0.02, max: 0.2 }, texte: "Prochaine marche de la victoire de la ville : 2 % de points de combat en moins par sort actif sur elle, 20 % au plus. Ne se cumule pas." },
    hymne:        { dieu: "aphrodite", nom: "Hymne à Aphrodite", faveur: 140, cible: ["ville"], ville: { heures: 2, tribut: { base: 0.2, parSort: 0.015, max: 0.5 } }, texte: "Demandes et pillages dans les villages : +20 %, et +1,5 % par sort actif sur la ville, pendant 2 h." },
    pygmalion:    { dieu: "aphrodite", nom: "Pygmalion", faveur: 0, cible: [], passif: { popFerme: 5 }, texte: "+5 de population maximale par niveau de ferme, tant que la ville vénère Aphrodite." },
    sacrifice:    { dieu: "ares", nom: "Le sacrifice d'Arès", faveur: 100, cible: ["troupes"], sacrifice: { pop: 50, fureur: 2 }, texte: "Sacrifie jusqu'à 50 habitants de troupes non mythiques : 2 points de fureur par habitant." },
    armee:        { dieu: "ares", nom: "L'armée d'Arès", faveur: 380, fureur: 1, cible: ["attaque"], renfort: { unite: "sparte", par: 10 }, texte: "Consume toute la fureur : un sparte rejoint l'attaque pour chaque tranche de 10." },
    soif:         { dieu: "ares", nom: "Soif de sang", faveur: 100, fureur: 0.5, cible: ["attaque"], camp: "att", effet: { soif: { base: 0.05, par: 200 } }, rendu: 0.5, texte: "+5 % d'attaque, et +1 % par 200 de fureur. La moitié de la population perdue devient de la fureur." },
    entrainement: { dieu: "ares", nom: "Entraînement spartiate", faveur: 80, fureur: 0.1, cible: ["ville"], ville: { heures: 6, elan: { base: 0.7, par: 100 } }, texte: "Caserne accélérée de 70 %, et de 1 % par 100 de fureur, pendant 6 h." },
  },
  // Un héros renforce une unité, en attaque comme en défense.
  heros: { niveauMax: 20, base: 0.1, parNiveau: 0.01, liste: {
    hector: ["Hector", "epeiste"], persee: ["Persée", "frondeur"], philoctete: ["Philoctète", "archer"], leonidas: ["Léonidas", "hoplite"],
    bellerophon: ["Bellérophon", "cavalier"], achille: ["Achille", "char"], ulysse: ["Ulysse", "bireme"], jason: ["Jason", "eperon"],
  } },

  // ---------- Villages de paysans ----------
  // Relevé sur les captures de Grepolis, pour un village de niveau 3 : les quatre premières demandes, le pillage qui rapporte le double, l'humeur perdue,
  // les unités, l'échange à 1,25, les 19 200 ressources du niveau 4 et le plafond de 35 000 ressources par jour. Tout le reste est choisi.
  // min : repos du village ; gain : de chaque ressource, au niveau 3 ; humeur : perdue en cas de pillage ; tech : à étudier d'abord.
  tributs: [{ min: 5, gain: 56, humeur: 6 }, { min: 20, gain: 125, humeur: 12 }, { min: 90, gain: 273, humeur: 24 }, { min: 240, gain: 533, humeur: 48 },
    { min: 10, gain: 80, humeur: 9, tech: "butin" }, { min: 40, gain: 180, humeur: 17, tech: "butin" }, { min: 180, gain: 430, humeur: 38, tech: "butin" }, { min: 480, gain: 850, humeur: 70, tech: "butin" }],
  village: {
    max: 6, parNiveau: [0.45, 0.72, 1, 1.3, 1.65, 2.05], // rendement selon le niveau
    pillage: 2, parJour: 35000,                          // ressources en tout, par village, jusqu'à minuit
    humeurParHeure: 2,
    // Révolte : un pillage ou une demande d'unités qui laisse l'humeur sous « seuil » peut soulever le village. risque : chance en plus par point sous le seuil.
    // Le village redevient libre, garde son niveau et prend les armes : garde = [par niveau, par niveau au-delà du premier].
    revolte: { seuil: 25, risque: 0.02, garde: { epeiste: [5, 0], archer: [0, 3] } },
    niveaux: [0, 2400, 7800, 19200, 36000, 60000],       // ressources à envoyer pour atteindre chaque niveau
    // nombre : selon le niveau du village
    unites: [{ u: "epeiste", nombre: [1, 1, 1, 2, 2, 3], min: 120, humeur: 12 }, { u: "frondeur", nombre: [2, 3, 4, 6, 8, 10], min: 720, humeur: 40 },
      { u: "archer", nombre: [1, 1, 1, 2, 2, 3], min: 120, humeur: 12 }, { u: "hoplite", nombre: [2, 3, 4, 6, 8, 10], min: 720, humeur: 40 }],
    // Le taux baisse à chaque échange, puis remonte. baisse : pour 100 ressources données.
    echange: { min: 100, taux: 1.25, plancher: 0.5, baisse: 0.01, parHeure: 0.05 },
  },

  // La carte, du bord vers le centre. Positions : carte.js, écrit par outils/placer_carte.py.
  // depart : petite île réservée à un seul joueur, trois villes au plus, attribuée au début de la partie. grande : ouverte à tous.
  // evenement : îles des divinités. centre : île de l'événement de fin du monde, dont les règles restent à écrire.
  iles: [
    { nom: "Aulis", genre: "depart" },
    { nom: "Méandre", genre: "depart" },
    { nom: "Thalie", genre: "depart" },
    { nom: "Corvane", genre: "depart" },
    { nom: "Ismène", genre: "depart" },
    { nom: "Orphée", genre: "depart" },
    { nom: "Dorina", genre: "depart" },
    { nom: "Séléné", genre: "depart" },
    { nom: "Phocas", genre: "depart" },
    { nom: "Anthèle", genre: "depart" },
    { nom: "du Styx", genre: "grande", pouvoir: "styx" },
    { nom: "d'Éole", genre: "grande", pouvoir: "eole" },
    { nom: "de l'Oracle", genre: "grande", pouvoir: "oracle" },
    { nom: "du Colosse", genre: "grande", pouvoir: "colosse" },
    { nom: "des Sirènes", genre: "grande", pouvoir: "sirenes" },
    // bonus : pour toutes les villes de l'île. production, faveur = part en plus ; formation, prix = multiplicateurs de la durée et du prix des unités.
    { nom: "de Déméter", genre: "evenement", bonus: { production: 0.2 } },
    { nom: "d'Hadès", genre: "evenement", bonus: { formation: 0.7, prix: 0.8 } },
    { nom: "des Dieux", genre: "evenement", bonus: { faveur: 0.5 } },
    { nom: "centrale", genre: "centre" },
  ].map((l, i) => ({ ...l, x: CARTE.iles[i].pos[0], y: CARTE.iles[i].pos[1] })),
  // Une capitale par joueur, toi d'abord. Les îles sont tirées au sort ; les rivaux les plus faibles (force) sont tes voisins.
  cites: [
    { nom: "Kalyra", joueur: true },
    { nom: "Ostrane", force: 2, profil: "defense", dieu: "hera" },
    { nom: "Myrkos", force: 4, profil: "attaque", dieu: "artemis" },
    { nom: "Pelagne", force: 5, profil: "marine", dieu: "poseidon" },
    { nom: "Théros", force: 5, profil: "attaque", dieu: "zeus" },
    { nom: "Corydée", force: 6, profil: "defense", dieu: "athena" },
    { nom: "Ildramon", force: 8, profil: "marine", dieu: "aphrodite" },
    { nom: "Lysarque", force: 9, profil: "attaque", dieu: "hades" },
    { nom: "Varethis", force: 11, profil: "defense", dieu: "ares" },
    { nom: "Éleusis", force: 4, profil: "defense", dieu: "hera" },
  ],
  monuments: [
    { cle: "offrandes", nom: "Autel de Déméter", titre: "Île de Déméter", ile: 15, dx: 10, dy: 14 },
    { cle: "hades", nom: "Cité d'Hadès", titre: "Île d'Hadès", ile: 16, dx: 4, dy: 19 },
    { cle: "dieux", nom: "Sanctuaire des Dieux", titre: "Île des Dieux", ile: 17, dx: 16, dy: 16 },
  ],
  centre: { nom: "Île centrale", ile: 18, dx: -28, dy: 4 },
  // Emplacements de ville. Îles de départ : le premier est celui de la capitale.
  terrains: [
    ...["Karpos Aloé Sitéa Moisson", "Achéron Léthé Cocyte Asphodèle", "Ambroisie Nectaria Idalie Pythos"].flatMap((noms, i) => noms.split(" ").map((nom, k) => emplacement(nom, 15 + i, k))), // îles des divinités
    ...["Aulis Alcyon Pharée", "Méandre Néréa Pyrgos", "Thalie Lindare Oréa", "Corvane Samélie Tarse", "Ismène Halia Corinne", "Orphée Égide Mélas", "Dorina Philée Ormène", "Séléné Naxia Zéphyre", "Phocas Calydre Héliée", "Anthèle Thessa Lykos", "Asterion Cressida Hylée Damaste Euphore Kallisto", "Brysée Ithome Lacène Pélion Rhodane Sciathe", "Kéos Lérina Mégaride Oléna Psara Tinéa", "Argylle Bérénice Cydonie Épirote Gortyne Hermione", "Iolcos Létée Milète Olynthe Phrygie Trézène"].flatMap((noms, i) => noms.split(" ").map((nom, k) => emplacement(nom, i, k))),
  ],
  villages: ["Aulne Brisants Hautpré", "Roselière Pierrefont Oliveraie", "Figuier Sablon Grisgrotte", "Romarin Galets Vieux-Puits", "Cyprès Lagune Belvédère", "Genêt Falaise Moulin-Bas", "Laurier Cormoran Combe-Verte", "Asphodèles Ancrage Bois-Clair", "Thymaie Récif Terrasses", "Amandier Goélands Hautbois", "Selve Fontclaire Ravine", "Pierrelame Vignoble Rochebrune", "Grisroc Chênaie Marelle", "Ventôse Tourbière Longpré", "Cendrelle Palmeraie Escarpe"].flatMap((noms, i) => noms.split(" ").map((nom, k) => ({
    nom: nom.replace("-", " "), ile: i, dx: CARTE.iles[i].villages[k][0], dy: CARTE.iles[i].villages[k][1], niv: i < 10 ? [1, 1, 2][k] : [2, 3, 3][k],
    garde: [{ epeiste: 5 }, { epeiste: 8, archer: 5 }, { epeiste: 15, archer: 15, hoplite: 10 }, { epeiste: 25, hoplite: 25 }, { epeiste: 40, archer: 40, hoplite: 40 }, { epeiste: 50, archer: 50, hoplite: 50 }][i < 10 ? k : k + 3],
  }))),
  profils: {
    attaque: { frondeur: 5, hoplite: 5, cavalier: 2, epeiste: 2, transport: 0.4, eperon: 0.2 },
    defense: { epeiste: 5, archer: 5, hoplite: 3, bireme: 0.3 },
    marine:  { epeiste: 3, archer: 2, frondeur: 3, bireme: 0.6, eperon: 0.4, transport: 0.4 },
  },
  planIA: { conseil: 1, scierie: 1.1, carriere: 1.1, mine: 1.1, ferme: 1.15, entrepot: 0.9, caserne: 0.8, muraille: 0.6, academie: 0.8, marche: 0.4, cachette: 0.3, port: 0.6, temple: 0.5 },

  // ---------- « Les bandits de l'île » ----------
  // Quête d'île : des bandits s'installent sur un terrain libre de ton île, attaquent, puis perdent leur ville. Règles : section « Récit » de moteur.js (S.recit).
  // Étapes guide : même conduite que le tutoriel (rien d'autre ne répond) ; les autres se jouent librement, avec leur fiche dans le journal.
  // apres : niveaux que la première ville doit tous atteindre. garde : garnison de la ville ; assaut : bandits qui attaquent, trajet : secondes de marche ; la milice seule les repousse toujours, même de nuit et avec la pire chance (vérifié par les tests). troupe : habitants de troupes à terre demandés, qui gagnent toujours contre la garnison.
  // Siège : pret : birèmes de Velerios, rendues après la bataille ; soutien : secondes de mer pour rejoindre le navire de colons ; flotte : pirates payés par Phorbas, que les birèmes prêtées repoussent toujours, seules (vérifié par les tests) ; large : d'où ils arrivent, à cette distance de la ville.
  // Récompense, une fois l'étape accomplie : gain (de chaque ressource), savoir, or. « dit » est le texte de la voix (voix/<voix>.mp3 ; E : l'éclaireur, B : Phorbas, C : le capitaine, V : le paysan, A : l'architecte, M : Velerios, 15 : le conseiller) : garder les mêmes mots, sans valeur qui change.
  // consigne : {ville} : la ville des bandits ; {cite} : ta capitale ; {troupe} : habitants demandés.
  recit: {
    nom: "Les bandits de l'île", chef: "Phorbas", troupe: 60, trajet: 20, pret: { bireme: 15 }, soutien: 12, flotte: { eperon: 7, transport: 2, epeiste: 50 }, large: [170, 95],
    apres: { conseil: 10, ferme: 8, entrepot: 6, caserne: 5, academie: 5, muraille: 1, marche: 1, cachette: 1, port: 1, temple: 1 },
    niv: { conseil: 5, scierie: 5, carriere: 5, mine: 5, ferme: 6, entrepot: 5, caserne: 2, muraille: 1 }, garde: { epeiste: 8, archer: 4 }, assaut: { epeiste: 30, frondeur: 5 },
    etapes: [
      { cle: "feux", nom: "Des feux dans la nuit", qui: "eclaireur", voix: "E01", guide: true, vue: "carte", dit: "J'ai couru sans m'arrêter. Des feux brûlent de l'autre côté de l'île. Des hommes y ont pris une ville, et ce ne sont pas des voisins venus nous saluer.", bouton: "Continuer" },
      { cle: "menace", nom: "Le chef des bandits", qui: "chef", voix: "B01", guide: true, vue: "carte", dit: "Belle cité. Dommage qu'elle soit si mal gardée. Je suis Phorbas, et cette île est à moi, maintenant. Mes hommes sont en route. Ouvrez les portes, on gagnera du temps.", bouton: "Continuer" },
      { cle: "milice", nom: "Aux fourches !", qui: "capitaine", voix: "C17", guide: true, vue: "cite", dit: "Nos soldats ne suffiront pas. Il nous faut tous les bras de la cité. Va à la ferme et lève la milice. Une fourche, ça pique aussi bien qu'une lance." },
      { cle: "assaut", nom: "Tenez bon !", qui: "capitaine", voix: "C18", guide: true, vue: "carte", dit: "Les voilà ! Restez derrière les remparts, épaule contre épaule. Laissez-les venir, et frappez ensemble !" },
      { cle: "victoire", nom: "Ils s'enfuient", qui: "paysan", voix: "V01", guide: true, vue: "cite", dit: "Regardez-les courir ! Quarante ans que je plante des fèves, je n'avais jamais planté un bandit. Bon. Et maintenant, qui va rentrer la moisson ?", bouton: "Recevoir la récompense", gain: 1000, savoir: 1, or: 15 },
      { cle: "troupe", nom: "Préparer la contre-attaque", qui: "capitaine", voix: "C19", dit: "Ils reviendront, et plus nombreux. Alors ne les attendons pas. Rassemble une vraie troupe, des soldats de métier. La milice défend nos murs, mais elle ne les quitte jamais.", consigne: "Réunis {troupe} épéistes à {cite}, ou des troupes à terre de même population.", bouton: "Aller à la caserne", gain: 1500, savoir: 1, or: 15 },
      { cle: "navire", nom: "Des familles à bord", qui: "architecte", voix: "A01", dit: "Chasser ces bandits ne suffira pas. Une ville vide se perd aussi vite qu'elle se gagne. Il faut des familles pour l'habiter, et un navire pour les porter. Celui-ci sera simple à bâtir. Mais chaque nouveau navire de colons est plus difficile que le précédent : un port plus grand, plus de savoir, plus de bois, plus de tout.", consigne: "Construis un navire de colons au port de {cite}.", bouton: "Aller au port", gain: 1200, savoir: 1, or: 15 },
      { cle: "conquete", nom: "Reprendre l'île", qui: "capitaine", voix: "C20", dit: "Tout est prêt. Les soldats montent dans les navires de transport, et les colons suivent. Compte bien les places à bord : je ne laisserai personne sur le quai. Fais-les partir ensemble, et nous prendrons les remparts.", consigne: "Attaque {ville} avec tes troupes, assez de navires de transport ({places} soldats par navire) et le navire de colons.", bouton: "Préparer l'attaque" },
      { cle: "siege", nom: "Le siège commence", qui: "capitaine", voix: "C21", guide: true, vue: "carte", dit: "Les remparts sont tombés, mais la ville n'est pas encore à nous. Il faut un jour entier aux colons pour s'y installer. Jusque-là, tout repose sur leur navire, là, devant le port. S'il coule, nous aurons fait tout ça pour rien. Alors on le défend.", info: "Un siège dure 24 heures.", bouton: "Continuer" },
      { cle: "complot", nom: "Des voiles noires", qui: "eclaireur", voix: "E02", guide: true, vue: "carte", dit: "Phorbas a vidé ses coffres ! Il a payé des pirates, je les ai vus embarquer. Ils viennent couler le navire des colons. Et nous, nous n'avons presque rien pour les arrêter en mer.", bouton: "Continuer" },
      { cle: "pret", nom: "Quinze birèmes", qui: "marchand", voix: "M09", guide: true, vue: "carte", dit: "Encore ces pirates ! Ils vident mes cales, ils font fuir mes clients, et maintenant ils se font payer pour ça ? C'est mauvais pour le commerce. Prends mes quinze birèmes. Je te les prête, j'ai bien dit prête. Et envoie-moi ces gens par le fond.", bouton: "Accepter les birèmes" },
      { cle: "soutien", nom: "Protéger les colons", qui: "capitaine", voix: "C22", guide: true, vue: "carte", dit: "Nos soldats tiennent la ville, mais contre des navires, ils ne peuvent rien. Les birèmes, elles, sont faites pour ça. Envoie-les en soutien auprès des colons, avant que les pirates n'arrivent." },
      { cle: "bataille", nom: "Personne ne passe !", qui: "capitaine", voix: "C23", guide: true, vue: "carte", dit: "Les voilà ! Birèmes, en ligne devant le navire des colons ! Qu'ils viennent, on les attend. Personne ne passe !" },
      { cle: "fuite", nom: "Phorbas cède la ville", qui: "chef", voix: "B02", guide: true, vue: "carte", dit: "Coulés ? Tous ? J'avais payé d'avance ! Bon. Ça suffit. Je n'ai plus d'or, plus de pirates, et tes familles me regardent déjà comme si j'étais le jardinier. Garde-la, ta ville, je te la cède. Elle est humide, de toute façon.", bouton: "Continuer" },
      { cle: "lecon", nom: "Ce n'étaient que des bandits", qui: "conseiller", voix: "15", guide: true, vue: "carte", dit: "Une ville de plus. Ton père serait fier. Mais ne t'y trompe pas : tu n'avais devant toi que des bandits, et leur chef a cédé avant la fin. Un autre peuple ne cédera rien. Il aura une vraie armée, de vrais remparts, et il fera tout pour couler ton navire, un jour entier. Il te faudra plus de savoir, et bien plus de doigté.", info: "Pour la cité d'un joueur, il faut étudier «\u00a0Conquête\u00a0» à l'académie, puis tenir le siège 24 heures.", bouton: "Recevoir la récompense", gain: 1900, savoir: 1, or: 50 },
    ],
  },

  // ---------- Tutoriel ----------
  // Première heure guidée. Règles : section « Tutoriel » de moteur.js (S.tuto) ; carte, flèche et cibles : même section dans interface.js.
  // troupe : épéistes demandés ; garde : défense du premier village ; trajet : secondes de marche vers lui, aller comme retour ; chantier : durée maximale, en secondes, d'un chantier lancé pendant le tutoriel ; demande : la demande courte, qui n'existe que pendant le tutoriel (secondes, gain de chaque ressource).
  // bonus : récompense finale (production et vitesse de formation, en plus). Étapes : bouton = le joueur passe à la suite lui-même ; bat, niv : bâtiment demandé, lancer = la commande suffit ; gain : ressources reçues une fois l'étape accomplie.
  // Le conseiller dit tout, sans jamais parler du jeu lui-même (ni bouton, ni clic) : l'anneau et la flèche montrent seuls quoi toucher. « dit » est le texte de la voix (voix/01.mp3 à 14.mp3, dans l'ordre) : garder les mêmes mots, sans valeur qui change. info : ce que l'étape donne, écrit sous le texte. {cite} dans « nom » : nom de la cité.
  tutoriel: {
    qui: "conseiller",
    troupe: 8, garde: { epeiste: 1 }, trajet: 12, chantier: 3, demande: { sec: 10, gain: 20 }, bonus: { heures: 6, production: 0.5, formation: 0.5 },
    etapes: [
      { cle: "accueil", nom: "Bienvenue à {cite}", dit: "Te voilà enfin. Cette cité est modeste, mais elle est à toi désormais. J'ai conseillé ton père, je te conseillerai aussi. Viens, le travail nous attend.", info: "En suivant le conseiller : +50 % de production et de vitesse de formation, pendant 6 heures", bouton: "Commencer", passer: "Jouer sans tutoriel" },
      { cle: "senat", nom: "Le Sénat", dit: "Voici le Sénat. Ici, les anciens débattent, et toi, tu décides. Rien ne se bâtit dans la cité sans ta parole." },
      { cle: "visite", nom: "Le Sénat", dit: "Regarde ces plans. Chaque ouvrage demande du bois, de la pierre, de l'argent, et surtout de la patience. Plus le Sénat sera grand, plus nos ouvriers iront vite.", bouton: "Continuer" },
      { cle: "ferme", nom: "Du pain d'abord", dit: "Commençons par le pain. Un peuple qui a faim ne bâtit rien et ne se bat pour personne. Agrandissons la ferme.", bat: "ferme", niv: 2, lancer: true },
      { cle: "conseil", nom: "Un Sénat plus grand", dit: "Pendant que les paysans labourent, les maçons s'ennuient. Donnons-leur du travail : le Sénat a besoin de nouveaux murs.", bat: "conseil", niv: 2 },
      { cle: "caserne", nom: "La caserne", dit: "Les greniers se remplissent et les anciens sont avec toi. Il est temps de penser à nous défendre. Bâtissons une caserne.", bat: "caserne", niv: 1, gain: [800, 100, 720] },
      { cle: "troupe", nom: "Tes premiers soldats", dit: "Des volontaires attendent devant les portes. Ils ont du courage, il ne leur manque que des épées. Fais-en des soldats." },
      { cle: "accelerer", nom: "Au pas de course", dit: "D'ordinaire, il faut du temps pour former un guerrier. Mais je connais un vieux maître d'armes qui me doit un service.", action: "accelererTuto", bouton2: "Appeler le maître d'armes" },
      { cle: "attaque", nom: "Le premier village", dit: "Tu vois ce village, sur la colline ? Un seul homme le garde. Prends-le avant qu'un autre ne le fasse. Que tes soldats marchent !" },
      { cle: "demande", nom: "Une demande", dit: "Le village est à toi. Ces gens te doivent protection, et toi, tu peux compter sur leurs récoltes. Demande-leur une part, avec respect." },
      { cle: "pillage", nom: "Un pillage", dit: "Il existe une autre manière, plus brutale. Tes soldats peuvent se servir eux-mêmes. Tu prendras le double, mais regarde bien leurs visages ensuite." },
      { cle: "humeur", nom: "L'humeur du village", dit: "Tu vois cette colère dans leurs yeux ? Laisse-leur du temps, et elle passera. Mais si tu les écrases sans relâche, ils prendront les armes, et il faudra tout reconquérir.", bouton: "J'ai compris", gain: [100, 100, 100] },
      { cle: "ameliorer", nom: "Faire grandir le village", dit: "Un bon chef sait aussi donner. Envoie-leur du bois et de la pierre. Un village qui prospère te le rendra au centuple." },
      { cle: "fin", nom: "La ville est lancée", dit: "Je sens à présent le regard des dieux posé sur toi. Ils t'offrent leur faveur, mais elle ne durera pas. Fais-en bon usage.", info: "+50 % de production et de vitesse de formation, pendant 6 heures", bouton: "Recevoir la récompense" },
    ],
  },

  // ---------- Rites du temple ----------
  // Suite guidée de « Le regard des dieux » : elle commence quand le joueur reçoit la récompense du temple. Même conduite que le tutoriel (anneau, voix, rien d'autre ne répond). Règles : section « Rites du temple » de moteur.js (S.rites).
  // L'étape « faveur » complète la réserve : de quoi payer le sort sur la ville, puis celui sur le rival. pret : sort prêté, gratuit, quand la divinité choisie n'a rien à lancer sur un rival avec un petit temple. gain, faveur : récompense finale.
  // Voix : P01 à P03 pour la quête (académie, temple à bâtir, temple bâti), puis P04 à P10 pour ces étapes, dans l'ordre. Garder les mêmes mots, sans valeur qui change (ni divinité choisie, ni nom de rival).
  rites: {
    qui: "pretresse", pret: "eclair", gain: [300, 300, 300], faveur: 50,
    etapes: [
      { cle: "seuil", nom: "Le seuil", dit: "Entre sans crainte. Le marbre est encore tiède. Et ce silence que tu entends, ce sont eux qui t'écoutent." },
      { cle: "dieux", nom: "Huit divinités", dit: "Huit divinités règnent sur ces îles. Zeus tient la foudre, Poséidon la mer, Hadès les morts. Chacune a ses sorts et ses créatures. Prends le temps de les regarder.", bouton: "Continuer" },
      { cle: "choix", nom: "Un seul choix", dit: "Une cité n'honore qu'une divinité à la fois. Si tu la quittes un jour, elle reprendra ce qu'elle t'a donné. Écoute ton cœur, et choisis." },
      { cle: "faveur", nom: "La faveur", dit: "Sens-tu cette chaleur ? C'est la faveur. Elle grandit d'heure en heure, et chaque sort en consomme. J'ai prié toute la nuit : tu en as assez pour commencer.", bouton: "Continuer" },
      { cle: "ville", nom: "Un présent du ciel", dit: "Demande d'abord pour les tiens. Un sort peut nourrir une cité, la protéger, ou lui donner des bras. Lève les mains, et parle." },
      { cle: "rival", nom: "La colère du ciel", dit: "Les dieux savent aussi punir. Loin d'ici, un rival dort derrière ses murs et se croit à l'abri. Tourne ton regard vers sa cité, et frappe." },
      { cle: "fin", nom: "Les dieux t'écoutent", dit: "Il sait désormais que les dieux t'écoutent. Reviens quand ta faveur aura grandi : les créatures des légendes viennent à ceux qui savent attendre.", bouton: "Recevoir la récompense" },
    ],
  },

  // ---------- Le prix de la mer ----------
  // Suite guidée du premier port : elle commence quand le joueur reçoit la dernière récompense de la série du Port. Même conduite que le tutoriel. Règles : section « Le prix de la mer » de moteur.js (S.voyage). Jusqu'à la fin, ni raid ordinaire, ni visite ordinaire du marchand (S.large.attend).
  // echange : premier troc (taux, quantité), hors limite d'entrepôt ; navires : offerts pour de bon ; pret : flotte et hommes prêtés pour la bataille, rendus ensuite ; equipage : bateau de Skiron. Avec le prêt et les navires offerts, la victoire est sûre, même de nuit et avec la pire chance (vérifié par les tests) ; vainqueur ou vaincu, le joueur ne perd personne.
  // trajet : secondes de mer, aller comme retour ; fuite : secondes que met Skiron à rejoindre son île ; visibles : heures pendant lesquelles les cités pirates restent au moins, une fois montrées. gain, or : récompense finale.
  // Étapes : vue = vue ouverte en arrivant ; quai = le Phénicien est au port ; repaire = lieu montré. « dit » est le texte de la voix (voix/<voix>.mp3 ; M : Velerios, K : Skiron, C : le capitaine) : garder les mêmes mots, sans valeur qui change. « cinq » est écrit en toutes lettres : navires.transport.
  voyage: {
    nom: "Le prix de la mer", bateau: "La Barbe noire", echange: { taux: 2, stock: 300 }, navires: { transport: 5 }, pret: { eperon: 4, hoplite: 60 }, equipage: { epeiste: 15, archer: 10, bireme: 1 },
    trajet: 15, fuite: 40, visibles: 24, gain: [500, 500, 500], or: 20,
    etapes: [
      { cle: "quai", nom: "Une voile pourpre", qui: "marchand", voix: "M01", vue: "cite", quai: true, dit: "Un port tout neuf ! On sent encore la résine. Je suis Velerios, marchand de Tyr. Monte à bord, je ne mords que les mauvais payeurs." },
      { cle: "etal", nom: "Les trésors de Tyr", qui: "marchand", voix: "M02", quai: true, dit: "Des guerriers contre de l'argent, et des échanges où tu repars avec plus que tu n'as donné. Comment je gagne ma vie ? Mauvaise question.", bouton: "Continuer" },
      { cle: "echange", nom: "Un premier échange", qui: "marchand", voix: "M03", quai: true, dit: "Donne-moi un peu de ce qui déborde chez toi. Je te rends le double de ce qui te manque. Un prix d'ami, pour une première fois." },
      { cle: "cadeau", nom: "Cinq coques solides", qui: "marchand", voix: "M04", vue: "cite", quai: true, dit: "Un port sans navires, c'est une écurie sans chevaux. Prends ces cinq bateaux de transport, je te les offre. Ils ont connu des tempêtes, et ils flottent encore.", bouton: "Accepter les navires" },
      { cle: "depart", nom: "La marée n'attend pas", qui: "marchand", voix: "M05", vue: "cite", quai: true, dit: "La marée descend, il faut que je file. Un conseil d'ami : si tu vois une voile noire, ne va pas l'accueillir sur le quai.", bouton: "Saluer Velerios" },
      { cle: "raid", nom: "Les voiles noires", qui: "pirate", voix: "K01", vue: "cite", dit: "Quel joli port, et personne pour le garder ! Je suis Skiron, roi des pirates. Ton bois, ta pierre, ton argent : je prends tout. Ne te dérange pas, je connais la sortie.", bouton: "Continuer" },
      { cle: "pret", nom: "Velerios fait demi-tour", qui: "marchand", voix: "M06", vue: "cite", quai: true, dit: "J'ai croisé leurs voiles et j'ai fait demi-tour. On ne vole pas mes clients ! Prends mes navires de guerre et mes meilleurs hommes. Tu me les rendras après.", bouton: "Prendre le commandement" },
      { cle: "poursuite", nom: "À la mer !", qui: "capitaine", voix: "C12", dit: "Ils sont chargés jusqu'au bord, ils se traînent. On peut encore les rattraper. Nos bateaux portent les hommes, les siens ouvrent la route. À la mer !" },
      { cle: "fuite", nom: "Skiron prend la fuite", qui: "pirate", voix: "K02", vue: "carte", dit: "Mes voiles ! Mes belles voiles ! Reprends ton bois et tes cailloux, je n'en voulais pas. Viens donc me chercher chez moi, si tu l'oses !", bouton: "Continuer" },
      { cle: "retour", nom: "Tout est là", qui: "marchand", voix: "M07", vue: "cite", quai: true, dit: "Regarde-les rentrer. Ton bois, ta pierre, ton argent : tout y est, j'ai compté deux fois. Je reprends mes hommes et mes navires de guerre. Les cinq autres sont à toi.", bouton: "Rendre ses hommes" },
      { cle: "brume", nom: "Derrière la brume", qui: "capitaine", voix: "C13", vue: "carte", repaire: "ile", dit: "J'ai fait suivre Skiron. Voilà où il se cache : trois repaires en pleine mer. La brume les couvre pendant des jours, puis elle se lève. Allons les voir de plus près.", bouton: "Continuer" },
      { cle: "avantposte", nom: "L'avant-poste", qui: "capitaine", voix: "C14", repaire: "avantposte", dit: "D'abord, leur avant-poste. Une poignée d'hommes, pas de murs, et un trésor à leur taille. C'est par là qu'il faudra commencer." },
      { cle: "garde", nom: "Le poste de garde", qui: "capitaine", voix: "C15", repaire: "garde", dit: "Plus loin, le poste de garde. Là, il y a des murs, des navires, et des hommes qui ne dorment pas. Mais le butin est bien plus gros." },
      { cle: "ile", nom: "L'antre de Skiron", qui: "capitaine", voix: "C16", repaire: "ile", dit: "Et voici l'antre de Skiron. Tout ce qu'il a volé dort derrière ces remparts. N'y va pas sans une vraie armée." },
      { cle: "fin", nom: "Le prix de la mer", qui: "marchand", voix: "M08", vue: "cite", quai: true, dit: "Tu as un port, des bateaux et un ennemi : te voilà vraiment marin. Je reviendrai souvent, garde un peu d'argent pour moi. Skiron reviendra aussi. Garde tes remparts pour lui.", bouton: "Recevoir la récompense" },
    ],
  },

  // ---------- Quêtes de construction ----------
  // La première, « Lancer la production », montre les bâtiments de base ; les autres (apres) s'ouvrent une fois la série nommée terminée : une par bâtiment à débloquer. « Ruée vers l'argent ! » réunit les améliorations de production et mène à la Grotte, puis ouvre celle du Port. Chaque étape rapproche des conditions de « requis ». Aucun point de savoir.
  // Étape : [nom, bâtiment ou liste de bâtiments, niveau, gain (bois, pierre, argent), or]. L'or est facultatif. Numéro de l'étape en cours : S.quetes, comme les voies.
  // Une étape { cle } est une scène jouée sur la carte (« La discipline d'abord ») : règles dans la section « Discipline » de moteur.js. dit : avant ; reussi : une fois accomplie ; attente : consigne quand aucun village ne convient. {village}, {soldats}, {frondeurs}, {garde} : remplacés à l'affichage, dans consigne seulement. dit et reussi sont lus par la voix du capitaine (voix/C01.mp3 à C11.mp3 : avant puis après pour chaque scène, puis un par chantier) : garder les mêmes mots, sans valeur qui change, comme le nom d'un village ; « six » et « trente » sont écrits en toutes lettres dans les textes.
  // Réglages des scènes. soldats : renfort minimal au village encerclé ; frondeurs : ceux qui se rendent ; garde : défense du deuxième village ; trajet : durée maximale de la marche, en secondes, aller comme retour.
  discipline: { serie: "s_academie", soldats: 5, frondeurs: 6, garde: { frondeur: 30 }, trajet: 30 },
  // Espionnage (règles de l'aide officielle de Grepolis, articles 3305 et 3554). mise : somme minimale ; parNiveau : argent que garde la grotte à chaque niveau, sans limite au dernier.
  // Série de l'éclaireur, « La cachette pirate » : argent : mise demandée et trésor de la cachette, la même somme ; trajet : durée maximale de la marche et de l'espion, en secondes ; places : où la cachette apparaît sur chaque île de départ, dans l'ordre de « iles », loin des villes et des villages de carte.js.
  espionnage: { mise: 1000, parNiveau: 1000, serie: "s_espion", nom: "Cachette pirate", argent: 3000, trajet: 30, places: [[-42.2, 32.5], [55.3, -27.5], [-0.2, 26.6], [-28.1, 9.1], [2.8, 21.4], [-5.6, -25.5], [42.8, 32.5], [34.4, -35.9], [-57.2, -27.5], [0.3, 13.9]] },
  series: [
    { id: "s_production", nom: "Lancer la production", etapes: [
      ["De la place pour demain", "entrepot", 2, [200, 180, 140]],
      ["Le bois, la pierre, l'argent", ["mine", "carriere", "scierie"], 2, [350, 300, 280]],
      ["Des champs jusqu'à la colline", "ferme", 4, [420, 340, 280]],
      ["La voix des anciens", "conseil", 4, [600, 460, 430], 10],
    ], dit: [
      "Avant de produire davantage, il faut savoir où ranger. L'entrepôt garde tout ce que la cité possède : s'il est plein, le reste est perdu.",
      "Le bois vient de la scierie, la pierre de la carrière, l'argent de la mine. Tout ce que je bâtis commence là. Fais-les grandir ensemble.",
      "Chaque maçon et chaque soldat mange à ta table. La ferme décide du nombre de bras de la cité.",
      "Un grand Sénat presse les chantiers et ouvre la voie à de nouveaux bâtiments. Ensuite, nous verrons plus grand.",
    ] },
    { id: "s_argent", nom: "Ruée vers l'argent !", bat: "cachette", apres: "s_production", etapes: [
      ["Du bruit dans la vallée", ["scierie", "carriere", "mine"], 5, [1050, 850, 800]],
      ["Les greniers débordent", "entrepot", 7, [350, 650, 250]],
      ["Le Sénat voit grand", "conseil", 10, [550, 750, 450], 10],
      ["Le marché ne désemplit plus", "marche", 4, [400, 550, 450]],
      ["Au fond de la grotte", "cachette", 1, [300, 500, 500], 10],
    ], dit: [
      "On a trouvé un filon ! Toute la vallée veut sa part. Fais grandir la mine, la carrière et la scierie ensemble, et la richesse suivra.",
      "Tout arrive en même temps : le bois, la pierre, l'argent. Il me faut un entrepôt plus grand avant ce soir.",
      "Une ville riche attire les ambitieux. Il lui faut un Sénat solide pour décider où va chaque pièce.",
      "Tant de ressources qui dorment, c'est du gâchis. Agrandis le marché, et faisons-les circuler.",
      "Tout le monde sait que nous sommes riches, maintenant. J'ai trouvé une grotte sèche, avec une seule entrée. Mettons l'argent à l'abri.",
    ] },
    { id: "s_espion", nom: "La cachette pirate", apres: "s_argent", qui: "eclaireur", etapes: [
      { cle: "magot", nom: "Le prix du silence", gain: [300, 300, 0], consigne: "Entrepose {argent} pièces d'argent dans ta grotte.", bouton: "Aller à la grotte",
        reussi: ["Trois mille pièces, bien rangées dans le noir. J'ai trouvé quelqu'un qui connaît l'entrée de la cachette, et il adore ce bruit-là."] },
      { cle: "espion", nom: "Une ombre chez les pirates", gain: [300, 300, 0], or: 10, consigne: "Espionne la cachette pirate avec {argent} pièces d'argent.", bouton: "Voir la cachette",
        reussi: ["Personne ! Ils sont tous partis en mer. Et au fond, sous une bâche, il y a trois mille pièces d'argent. Tout pile.", "Lis le rapport : un espion te dit combien ils sont, ce qu'ils ont bâti et ce qu'ils possèdent. Plus jamais tu n'attaqueras les yeux fermés."] },
      { cle: "pillage", nom: "La porte est ouverte", gain: [600, 600, 0], or: 20, consigne: "Pille la cachette pirate : personne ne la défend.", bouton: "Préparer le pillage",
        reussi: ["Trois mille pièces dépensées, trois mille pièces reprises. L'espion ne t'a rien coûté, et les pirates ont payé la leçon.", "Chez un vrai rival, l'espion ne passe que si tu mises plus que ce qu'il garde dans sa grotte. Alors garde toujours la tienne bien remplie."] },
    ], dit: [
      "Des pirates se cachent sur notre île ! J'ai vu leur drapeau, mais pas ce qu'il y a derrière. Un espion coûte cher : mets trois mille pièces dans la grotte, et je m'occupe du reste.",
      "La cachette est juste là, sur la carte. Donne-moi les trois mille pièces. J'y entre de nuit, je compte, et je reviens.",
      "Ils seront rentrés demain. Envoie des soldats ce soir, même une poignée : il n'y a qu'à se baisser pour ramasser.",
    ] },
    { id: "s_marche", bat: "marche", apres: "s_production", etapes: [
      ["De la place pour les stocks", "entrepot", 3, [200, 200, 100]],
      ["Les étals s'installent", "marche", 1, [240, 160, 120], 10],
    ], dit: [
      "Les marchands veulent voir des réserves avant de venir. Montrons-leur.",
      "Les tentes sont tissées et la place est balayée. Il ne manque que les étals.",
    ] },
    { id: "s_muraille", bat: "muraille", apres: "s_production", etapes: [
      ["Le premier rempart", "muraille", 1, [290, 260, 200], 10],
    ], dit: [
      "J'ai tracé la ligne à la craie tout autour de la ville. Posons la première pierre.",
    ] },
    { id: "s_academie", nom: "La discipline d'abord", bat: "academie", apres: "s_production", qui: "capitaine", etapes: [
      { cle: "siege", nom: "Des frondes dans la nuit", gain: [100, 100, 100], consigne: "Envoie au moins {soldats} soldats à {village}.", attente: "Tiens un village de ton île.", bouton: "Envoyer les soldats",
        reussi: ["Ils ont vu nos boucliers et ils ont posé leurs frondes. Ce sont six déserteurs, affamés.", "Ils demandent à servir sous ton drapeau. Prends-les : un homme qui sait viser, ça ne se refuse pas."] },
      { cle: "assaut", nom: "Six contre trente", gain: [250, 250, 250], consigne: "Attaque {village}, gardé par {garde} frondeurs, avec tes {frondeurs} frondeurs.", attente: "Tous les villages de ton île sont déjà à toi.", bouton: "Préparer l'attaque",
        dit: ["Regarde-les tirer. Un seul frondeur frappe plus fort que quatre épéistes. Mais il ne porte ni casque ni bouclier : si l'ennemi l'atteint, il tombe. Je vais te montrer !"],
        reussi: ["Six contre trente, et le village est à nous ! Un frondeur est fait pour attaquer. En défense, il ne vaut presque rien.", "Il serait malin de former nos propres frondeurs. Mais la fronde s'apprend, et pour l'apprendre, il nous faut une académie."] },
      ["Un toit pour les recrues", "caserne", 2, [230, 130, 200]],
      ["Des instructeurs exigeants", "caserne", 3, [260, 160, 230]],
      ["Une ville qui s'agrandit", "ferme", 6, [320, 260, 200], 10],
      ["Débattre jusqu'à l'aube", "conseil", 7, [420, 320, 230]],
      ["Des soldats qui savent lire", "caserne", 5, [420, 290, 360]],
      ["Le Sénat fait venir les maîtres", "conseil", 8, [460, 460, 320]],
      ["Les portes s'ouvrent", "academie", 1, [520, 520, 390], 20],
    ], dit: [
      "Des hommes armés encerclent notre village ! Les paysans se sont enfermés chez eux. Envoie nos soldats avant que les granges ne brûlent.",
      "Regarde-les tirer. Un seul frondeur frappe plus fort que quatre épéistes, mais il ne porte ni casque ni bouclier.",
      "Avant l'académie, la discipline. Des recrues qui dorment dehors n'écoutent personne : agrandis la caserne.",
      "J'ai vu les recrues viser un tonneau. Le tonneau va très bien. Il leur faut de vrais instructeurs, et de la place.",
      "Un frondeur qui a faim lance de travers. Remplis les assiettes, je m'occupe du reste.",
      "J'ai demandé une académie au Sénat. La moitié des anciens ont d'autres priorités, l'autre parle fort. Donne-leur une salle plus grande, qu'on en finisse.",
      "Un officier qui lit une carte vaut dix hommes qui la tiennent à l'envers. Les maîtres n'enseigneront qu'à des soldats sérieux.",
      "Le vote est passé, de deux voix. Faisons venir les maîtres avant qu'ils ne changent d'avis.",
      "Les bancs sont prêts, l'encre aussi. Ouvre les portes : la première leçon sera la fronde, et nous aurons enfin nos propres frondeurs.",
    ] },
    { id: "s_port", bat: "port", apres: "s_argent", etapes: [
      ["Du bois de charpente", "scierie", 10, [550, 750, 500], 10],
      ["Parler d'une seule voix", "conseil", 12, [600, 900, 700]],
      ["De quoi payer les équipages", "cachette", 3, [600, 700, 900]],
      ["La première coque", "port", 1, [580, 460, 390], 20],
    ], dit: [
      "Les quais, les pontons, les coques : j'ai fait le compte. Il me faut du bois droit, sans nœuds, et beaucoup.",
      "Les pêcheurs veulent un port, les bergers n'en veulent pas. Au Sénat de trancher.",
      "Un équipage se paie d'avance, et en argent. Creuse la grotte plus profond, qu'on ait de quoi tenir.",
      "La mer est à cent pas. Il est temps de la toucher.",
    ], fini: { 3: "Le quai tient bon, et le bois craque comme il faut. Regarde au large : une voile pourpre. On vient déjà nous voir." }, bouton: "Aller sur le quai" },
    { id: "s_temple", nom: "Le regard des dieux", bat: "temple", apres: "s_academie", qui: "pretresse", etapes: [
      ["Lire dans le ciel", "academie", 3, [1100, 1200, 880], 10],
      ["La maison des dieux", "temple", 1, [580, 580, 580], 20],
    ], dit: [
      "J'ai vu ton académie s'ouvrir, et les dieux l'ont vue aussi. Mais on ne bâtit pas leur maison sans savoir. Fais-la grandir : tes savants doivent apprendre à lire le ciel.",
      "Tes savants ont compris les étoiles. Ils savent maintenant où poser la première pierre, face au soleil levant. Bâtis le temple, et je viendrai y veiller.",
    ], fini: { 1: "Le feu est allumé et les portes sont ouvertes. Viens, je vais te présenter à ceux qui nous regardent." }, bouton: "Suivre la prêtresse" },
  ],

  // ---------- Quêtes ----------
  // Six voies suivies en parallèle : la quête en cours de chaque voie est offerte en même temps que les autres.
  // Chaque quête donne reglages.savoirParQuete point de savoir, reglages.orParQuete or, et « gain » de chaque ressource.
  // Une voie avec « port » s'ouvre au premier port ; qui : personnage qui parle ; dit : sa phrase.
  // but : [mesure, valeur] ou [mesure, précision, valeur]. Mesures : « mesurer » dans moteur.js. voir : bouton qui mène au bon endroit.
  voies: [
    { id: "cite", nom: "Bâtisseur", icone: "bat_conseil", qui: "architecte", quetes: [
      { nom: "Premières poutres", texte: "Termine 5 chantiers.", dit: "Une ville qui grandit, ça s'entend : des scies, des marteaux, des ordres criés. Fais-moi du bruit.", but: ["stat", "chantiers", 5], gain: 100, voir: "ouvrir:conseil" },
      { nom: "Un nom sur la carte", texte: "Atteins 150 points au classement.", dit: "Les cartographes passent sans s'arrêter. Donnons-leur une raison de tremper leur plume.", but: ["points", 150], gain: 150, voir: "page:rang" },
      { nom: "Ni trop, ni trop peu", texte: "Porte la scierie, la carrière et la mine d'argent au niveau 7 dans une même cité.", dit: "Trop de bois et pas de pierre, et le chantier s'arrête. Garde tes trois sources au même pas.", but: ["trio", 7], gain: 350, voir: "ouvrir:conseil" },
      { nom: "Des réserves pour l'hiver", texte: "Améliore l'entrepôt au niveau 10.", dit: "L'été rend les gens insouciants. Moi, je compte les jarres.", but: ["bat", "entrepot", 10], gain: 500 },
      { nom: "La voix du peuple", texte: "Atteins 600 points au classement.", dit: "Quand la ville est belle, on en parle au marché. Et quand on en parle, on y vient.", but: ["points", 600], gain: 600, voir: "page:rang" },
      { nom: "Derrière les murs", texte: "Élève les remparts au niveau 5.", dit: "Personne ne remercie un mur en temps de paix. On le bénit au premier assaut.", but: ["bat", "muraille", 5], gain: 900 },
      { nom: "L'appel du large", texte: "Améliore le port au niveau 2.", dit: "Mes charpentiers regardent la mer en mangeant. Il est temps de leur donner un vrai quai.", but: ["bat", "port", 2], gain: 1200 },
      { nom: "Une cité qui compte", texte: "Atteins 2 000 points au classement.", dit: "On m'écrit de loin pour savoir qui a dessiné tes rues. Je réponds que nous n'avons pas fini.", but: ["points", 2000], gain: 1800, voir: "page:rang" },
      { nom: "Le marteau ne dort jamais", texte: "Termine 150 chantiers dans toutes tes cités.", dit: "Quand un maçon pose son outil, un autre le ramasse. C'est ainsi qu'on bâtit un royaume.", but: ["stat", "chantiers", 150], gain: 2500, voir: "ouvrir:conseil" },
      { nom: "Métropole", texte: "Atteins 5 000 points au classement.", dit: "J'ai commencé avec une cabane et un plan taché de vin. Regarde ce que nous pouvons en faire.", but: ["points", 5000], gain: 5000, voir: "page:rang" },
    ] },
    { id: "armee", nom: "Stratège", icone: "bat_caserne", qui: "capitaine", quetes: [
      { nom: "Le bruit des armes", texte: "Réunis 3 épéistes.", dit: "Trois hommes et trois épées, c'est peu. Mais toute armée commence par là.", but: ["unite", "epeiste", 3], gain: 200 },
      { nom: "Mur de boucliers", texte: "Réunis 15 épéistes.", dit: "Seul, un épéiste se bat. À quinze, côte à côte, ils tiennent une route.", but: ["unite", "epeiste", 15], gain: 250 },
      { nom: "La guerre sur le sable", texte: "Essaie une bataille au simulateur de l'agora.", dit: "Avant de verser du sang, on trace des lignes dans le sable. Les erreurs y coûtent moins cher.", but: ["stat", "simulations", 1], gain: 250, voir: "ouvrir:agora" },
      { nom: "Fourches et faux", texte: "Lève la milice depuis la ferme. Elle divise la production par deux pendant quelques heures.", dit: "Un paysan en colère vaut un soldat, pour quelques heures. Ensuite, il faut rentrer la moisson.", but: ["stat", "milices", 1], gain: 500, voir: "ouvrir:ferme" },
      { nom: "Pluie de pierres", texte: "Réunis 30 frondeurs.", dit: "Une fronde ne coûte presque rien. Elle a pourtant couché plus d'un géant.", but: ["unite", "frondeur", 30], gain: 700 },
      { nom: "Chacun son arme", texte: "Réunis 3 sortes de troupes terrestres dans ton armée.", dit: "L'épée, la pierre, la lance : chacune a son ennemi. Ne marche jamais avec une seule.", but: ["sortes", 3], gain: 900, voir: "page:armee" },
      { nom: "Deux cents gaillards", texte: "Une armée qui occupe 200 habitants, navires compris.", dit: "Je veux entendre le sol trembler quand ils passent la porte.", but: ["armee", 200], gain: 1200, voir: "page:armee" },
      { nom: "Au galop", texte: "Réunis 15 cavaliers.", dit: "Un bon cheval arrive avant la nouvelle de son départ.", but: ["unite", "cavalier", 15], gain: 1800 },
      { nom: "Maître des flots", texte: "Réunis 5 birèmes.", dit: "Celui qui tient la mer choisit l'heure du combat.", but: ["unite", "bireme", 5], gain: 2500 },
      { nom: "La grande armée", texte: "Une armée qui occupe 1 000 habitants, navires compris.", dit: "J'ai servi trois rois. Aucun n'avait une armée pareille.", but: ["armee", 1000], gain: 4000, voir: "page:armee" },
    ] },
    { id: "conquete", nom: "Conquérant", icone: "bat_muraille", qui: "eclaireur", quetes: [
      { nom: "Premier drapeau", texte: "Conquiers un village de ton île.", dit: "Il y a un village au bout du sentier. Bonnes terres, peu de gardes. Je t'y mène ?", but: ["villages", 1], gain: 300, voir: "page:villages" },
      { nom: "Des yeux partout", texte: "Réussis un espionnage contre une cité rivale. L'argent des espions se dépose dans la grotte.", dit: "Donne-moi une bourse et une nuit sans lune. Je te dirai combien ils sont.", but: ["stat", "espions", 1], gain: 500, voir: "ouvrir:cachette" },
      { nom: "Maître de l'île", texte: "Tiens 3 villages.", dit: "J'ai fait le tour de l'île à pied. Il reste des villages qui n'ont pas de maître.", but: ["villages", 3], gain: 700, voir: "page:villages" },
      { nom: "Sans frapper à la porte", texte: "Gagne une attaque contre une cité rivale. Elles sont toutes sur d'autres îles : il faut des navires de transport.", dit: "J'ai repéré une crique, de l'autre côté de l'eau. Ils ne surveillent que la route.", but: ["stat", "victoires", 1], gain: 1000, voir: "vue:carte" },
      { nom: "Les cales pleines", texte: "Rapporte 5 000 ressources pillées.", dit: "Une victoire, c'est bien. Une victoire qui remplit les cales, c'est mieux.", but: ["stat", "butin", 5000], gain: 1300, voir: "vue:carte" },
      { nom: "La terreur des voisins", texte: "Gagne 5 attaques contre des cités rivales.", dit: "Dans les tavernes d'en face, on baisse la voix quand on dit ton nom.", but: ["stat", "victoires", 5], gain: 1800, voir: "vue:carte" },
      { nom: "Par le fond", texte: "Gagne une bataille navale contre une flotte ennemie.", dit: "Leurs navires dorment au mouillage. Dommage pour eux.", but: ["stat", "navales", 1], gain: 2500, voir: "vue:carte" },
      { nom: "Une troisième patrie", texte: "Règne sur trois cités, fondées ou conquises.", dit: "Je connais une terre où le vent sent le thym. Il n'y manque que ton drapeau.", but: ["cites", 3], gain: 4000, voir: "vue:carte" },
      { nom: "Aux portes des Enfers", texte: "Prends la Cité d'Hadès.", dit: "J'ai vu la porte des Enfers. Elle est ouverte, et elle n'attend que toi.", but: ["stat", "hades", 1], gain: 5000, voir: "ouvrir:m1" },
      { nom: "Quatre couronnes", texte: "Règne sur quatre cités.", dit: "Trois villes, c'est une chance. Quatre, c'est un royaume.", but: ["cites", 4], gain: 7000, voir: "vue:carte" },
    ] },
    { id: "commerce", nom: "Marchand", icone: "bat_marche", qui: "paysan", quetes: [
      { nom: "Place au commerce", texte: "Échange 100 ressources au marché.", dit: "J'ai plus de bois que de feu pour le brûler. Tu n'aurais pas un peu de pierre ?", but: ["stat", "echanges", 100], gain: 200, voir: "ouvrir:marche" },
      { nom: "La part du maître", texte: "Fais 3 demandes de ressources dans tes villages. Les pillages comptent aussi.", dit: "Nous donnons volontiers à qui nous protège. Demande, mais laisse-nous de quoi semer.", but: ["stat", "tributs", 3], gain: 300, voir: "page:villages" },
      { nom: "Bois contre argent", texte: "Échange 500 ressources au marché.", dit: "Au marché, celui qui a trop rencontre celui qui n'a rien. Tout le monde rentre content.", but: ["stat", "echanges", 500], gain: 400, voir: "ouvrir:marche" },
      { nom: "Un bas de laine", texte: "Dépose 1 000 pièces d'argent dans la grotte.", dit: "Mon père cachait ses pièces sous une dalle. Personne ne les a jamais trouvées. Pas même moi.", but: ["stat", "depots", 1000], gain: 600, voir: "ouvrir:cachette" },
      { nom: "Bon seigneur", texte: "Fais gagner un niveau à un village que tu tiens, en y envoyant des ressources.", dit: "Le pont est cassé et le puits est à sec. Aide-nous, et nous te le rendrons au centuple.", but: ["stat", "ameliorations", 1], gain: 700, voir: "page:villages" },
      { nom: "L'abondance", texte: "Produis 2 500 ressources par heure, tout compris.", dit: "Quand les greniers débordent, les enfants grandissent plus vite. C'est ma mère qui le dit.", but: ["production", 2500], gain: 1000, voir: "ouvrir:conseil" },
      { nom: "Un impôt régulier", texte: "Fais 25 demandes ou pillages dans tes villages.", dit: "Un peu, souvent : c'est comme ça qu'on trait une chèvre.", but: ["stat", "tributs", 25], gain: 1500, voir: "page:villages" },
      { nom: "Fin négociant", texte: "Échange 10 000 ressources au marché.", dit: "On dit que tu vendrais du sable à un pêcheur. Prouve-le.", but: ["stat", "echanges", 10000], gain: 2200, voir: "ouvrir:marche" },
      { nom: "Un village prospère", texte: "Porte un village au niveau 5.", dit: "Avant, on quittait ce village. Maintenant, on y revient.", but: ["village", 5], gain: 3000, voir: "page:villages" },
      { nom: "D'une rive à l'autre", texte: "Mène à bon port 3 convois entre tes cités.", dit: "Mon cousin vit dans ton autre cité. Il jure que le vin y manque.", but: ["stat", "convois", 3], gain: 4000, voir: "ouvrir:marche" },
    ] },
    { id: "dieux", nom: "Fidèle", icone: "bat_temple", qui: "pretresse", quetes: [
      { nom: "Le panier de Déméter", texte: "Dépose 300 ressources à l'autel de Déméter. Il faut un marché.", dit: "Déméter ne demande pas beaucoup. Un panier plein, et un cœur sincère.", but: ["stat", "offrandes", 300], gain: 400, voir: "ouvrir:m0" },
      { nom: "Un toit pour les dieux", texte: "Améliore le temple au niveau 2.", dit: "La pluie tombe sur l'autel. Les dieux sont patients, mais pas à ce point.", but: ["bat", "temple", 2], gain: 700 },
      { nom: "Sous leur regard", texte: "Choisis la divinité d'une de tes cités.", dit: "Ils te regardent tous. Il est temps de dire vers qui tu lèves les yeux.", but: ["dieu", 1], gain: 700, voir: "ouvrir:temple" },
      { nom: "Une prière exaucée", texte: "Lance un premier sort.", dit: "Prier, c'est parler. Lancer un sort, c'est obtenir une réponse.", but: ["stat", "sorts", 1], gain: 900, voir: "temple:sorts" },
      { nom: "L'envoyé du ciel", texte: "Obtiens une unité mythique, à la caserne ou au port.", dit: "J'ai rêvé d'une créature qui cherchait ta porte. Prépare-lui une place.", but: ["mythes", 1], gain: 1200, voir: "ouvrir:caserne" },
      { nom: "Le prix de la dévotion", texte: "Offre 150 de faveur au Sanctuaire des Dieux.", dit: "Ce qu'on donne aux dieux n'est jamais perdu. Ils ont bonne mémoire.", but: ["stat", "dons", 150], gain: 1500, voir: "ouvrir:m2" },
      { nom: "Sur le podium", texte: "Gagne un point de victoire sur l'une des îles des divinités.", dit: "Trois îles leur sont consacrées. Sur chacune, ils comptent ceux qui les honorent.", but: ["victoire", 1], gain: 2000, voir: "ouvrir:olympe" },
      { nom: "Grand prêtre", texte: "Lance 10 sorts.", dit: "Ta voix porte plus loin que la mienne, à présent. L'Olympe a tourné la tête.", but: ["stat", "sorts", 10], gain: 2500, voir: "temple:sorts" },
      { nom: "Des colonnes de marbre", texte: "Améliore le temple au niveau 12.", dit: "Le marbre garde la fraîcheur, le silence et les secrets.", but: ["bat", "temple", 12], gain: 3500 },
      { nom: "Aimé de l'Olympe", texte: "Gagne 20 points de victoire.", dit: "Je t'ai vu dans la fumée de l'autel, à leur table. Il restait un siège.", but: ["victoire", 20], gain: 5000, voir: "ouvrir:olympe" },
    ] },
    { id: "savoir", nom: "Savant", icone: "bat_academie", qui: "philosophe", quetes: [
      { nom: "Les bancs de l'école", texte: "Termine une recherche.", dit: "Assieds-toi. La première leçon est gratuite : tu ne sais rien, et moi non plus.", but: ["stat", "etudes", 1], gain: 500, voir: "ouvrir:academie" },
      { nom: "Prendre goût à l'étude", texte: "Termine 2 recherches.", dit: "Une question en appelle une autre. C'est une maladie dont on ne guérit pas.", but: ["stat", "etudes", 2], gain: 500, voir: "ouvrir:academie" },
      { nom: "Élève appliqué", texte: "Améliore l'académie au niveau 4.", dit: "Mes élèves s'assoient par terre, et les plus grands restent dehors. Il nous faut des murs.", but: ["bat", "academie", 4], gain: 800 },
      { nom: "Trois rouleaux", texte: "Termine 3 recherches.", dit: "Un rouleau se lit. Deux se comparent. Trois commencent à se contredire.", but: ["stat", "etudes", 3], gain: 900, voir: "ouvrir:academie" },
      { nom: "Les maîtres arrivent", texte: "Améliore l'académie au niveau 10.", dit: "Des maîtres de Milet voudraient enseigner ici. Ils demandent seulement un toit et du vin.", but: ["bat", "academie", 10], gain: 1500 },
      { nom: "Esprit curieux", texte: "Termine 8 recherches.", dit: "Tu poses maintenant les questions que j'évitais. C'est bon signe.", but: ["stat", "etudes", 8], gain: 1800, voir: "ouvrir:academie" },
      { nom: "Le savoir des bâtisseurs", texte: "Étudie l'architecture.", dit: "Une colonne tient debout grâce au calcul. La beauté vient après.", but: ["tech", "architecture", 1], gain: 2000, voir: "ouvrir:academie" },
      { nom: "Les secrets de la mer", texte: "Améliore l'académie au niveau 16.", dit: "Les étoiles ne bougent pas pour les marins. Encore faut-il savoir les lire.", but: ["bat", "academie", 16], gain: 2800 },
      { nom: "Bibliothèque vivante", texte: "Termine 15 recherches.", dit: "On vient de loin copier nos rouleaux. Surveille les plus jeunes, ils tachent.", but: ["stat", "etudes", 15], gain: 3500, voir: "ouvrir:academie" },
      { nom: "Digne d'Athéna", texte: "Termine 22 recherches.", dit: "Athéna elle-même s'arrêterait à notre porte. Laisse une lampe allumée.", but: ["stat", "etudes", 22], gain: 5000, voir: "ouvrir:academie" },
    ] },
    { id: "phenicien", nom: "Phénicien", port: true, qui: "marchand", quetes: [
      { nom: "La voile pourpre revient", texte: "Rends visite au marchand phénicien lors de 2 passages différents.", dit: "Je t'avais dit que je reviendrais. As-tu gardé un peu d'argent pour moi ?", but: ["stat", "visitesM", 2], gain: 600, voir: "marchand" },
      { nom: "Marché conclu", texte: "Échange des ressources avec lui 3 fois.", dit: "Ton marché te prend un quart de tout ? Chez moi, tu repars avec plus que tu n'apportes.", but: ["stat", "trocsM", 3], gain: 800, voir: "marchand" },
      { nom: "Des bras venus de loin", texte: "Achète-lui 5 unités, à terre ou en mer.", dit: "Ces guerriers cherchent un maître. Ils sont prêts à te suivre dès ce soir.", but: ["stat", "unitesM", 5], gain: 1000, voir: "marchand" },
      { nom: "Un quai digne de ce nom", texte: "Améliore le port au niveau 3.", dit: "Ma coque racle ton ponton. Agrandis-le, et je viendrai plus chargé.", but: ["bat", "port", 3], gain: 1200 },
      { nom: "La route de la pourpre", texte: "Donne-lui 5 000 ressources en échange d'autres.", dit: "À Tyr, on parle déjà de toi. On dit que tu paies bien.", but: ["stat", "volumeM", 5000], gain: 1600, voir: "marchand" },
      { nom: "Fidèle client", texte: "Fais affaire avec lui lors de 3 visites différentes.", dit: "Je mets toujours de côté quelque chose pour mes amis.", but: ["stat", "affairesM", 3], gain: 2000, voir: "marchand" },
      { nom: "Une flotte d'occasion", texte: "Achète-lui 3 navires.", dit: "Peu servis, je te le jure. Le trou, là ? Une simple aération.", but: ["stat", "naviresM", 3], gain: 2600, voir: "marchand" },
      { nom: "La légion étrangère", texte: "Achète-lui 60 unités en tout.", dit: "Dans tes rangs, on parle maintenant sept langues.", but: ["stat", "unitesM", 60], gain: 3200, voir: "marchand" },
      { nom: "Escale renommée", texte: "Améliore le port au niveau 10. Il pourra alors t'amener des créatures mythiques.", dit: "J'ai quelque chose en cale qui mord. Il me faut un quai solide pour le débarquer.", but: ["bat", "port", 10], gain: 4000 },
      { nom: "L'ami de Tyr", texte: "Donne-lui 40 000 ressources en échange d'autres.", dit: "Mon roi te salue. Mon port est le tien, comme le tien est le mien.", but: ["stat", "volumeM", 40000], gain: 6000, voir: "marchand" },
    ] },
    { id: "pirates", nom: "Chasseur de pirates", port: true, qui: "pirate", quetes: [
      { nom: "Des voiles noires", texte: "Porte à 70 la défense d'une de tes cités. Chaque habitant de tes troupes compte pour 1, et les remparts ajoutent 5 % par niveau.", dit: "Ton port me plaît toujours. Mes hommes repasseront vider tes entrepôts. Signé : Skiron.", but: ["defense", 70], gain: 600, voir: "ouvrir:muraille" },
      { nom: "Connaître l'ennemi", texte: "Essaie au simulateur un combat contre un bateau ou un repaire pirate.", dit: "Tu comptes mes navires ? Compte aussi les tiens, ce sera plus rapide.", but: ["stat", "essaisPirates", 1], gain: 800, voir: "page:pirates" },
      { nom: "Les mains vides", texte: "Fais repartir un raid pirate sans qu'il emporte rien : assez de défenseurs, ou tout à l'abri.", dit: "Je t'envoie un équipage. Prépare les caisses, il est pressé.", but: ["stat", "repousses", 1], gain: 1000, voir: "page:pirates" },
      { nom: "Le nid le plus proche", texte: "Prends un repaire pirate. L'avant-poste est le plus facile.", dit: "Un avant-poste ? Garde-le. J'en ai d'autres.", but: ["stat", "repaires", 1], gain: 1300, voir: "page:pirates" },
      { nom: "Du feu sur l'eau", texte: "Réunis 2 bateaux-feux.", dit: "Tes charpentiers travaillent tard. Tu crois me faire peur ?", but: ["unite", "eperon", 2], gain: 1700 },
      { nom: "Par-dessus bord", texte: "Coule un bateau pirate.", dit: "Aucun de mes navires n'a jamais coulé. Aucun.", but: ["stat", "pirates", 1], gain: 2100, voir: "page:pirates" },
      { nom: "Rendre aux volés", texte: "Reprends 10 000 ressources aux pirates, dans leurs cales ou leurs repaires.", dit: "Voleur ! Cet or, je l'avais volé honnêtement !", but: ["stat", "butinPirate", 10000], gain: 2700, voir: "page:pirates" },
      { nom: "La garde tombe", texte: "Prends le poste de garde pirate.", dit: "Mes meilleurs guetteurs dorment donc debout...", but: ["stat", "pris_garde", 1], gain: 3400, voir: "page:pirates" },
      { nom: "Terreur des voiles noires", texte: "Coule 5 bateaux pirates.", dit: "Mes capitaines refusent de prendre la mer. Qu'as-tu fait ?", but: ["stat", "pirates", 5], gain: 4200, voir: "page:pirates" },
      { nom: "L'antre de Skiron", texte: "Prends l'île pirate.", dit: "Viens donc me chercher sur mon île. Personne n'en est revenu.", but: ["stat", "pris_ile", 1], gain: 6000, voir: "page:pirates" },
    ] },
  ],
  personnages: { marchand: "Velerios, marchand phénicien", pirate: "Skiron, roi des pirates", architecte: "Ton architecte", capitaine: "Ton capitaine", eclaireur: "Ton éclaireur", paysan: "Un paysan de l'île", pretresse: "La prêtresse", philosophe: "Le philosophe" },
};
if (typeof module !== "undefined") module.exports = DONNEES;
