// ============================================================
// PLAN : où se posent les images. Tout se règle ici, en pixels.
// ============================================================
const PLAN = {
  // Niveaux à partir desquels un bâtiment change d'image (5 stades) : villes de la carte et bâtiments sans image du wiki.
  stades: [1, 3, 7, 12, 18],
  // Bâtiments dessinés avec les images du wiki, et leurs niveaux de changement d'image (ceux du wiki ;
  // ramenés au niveau maximal du jeu pour l'entrepôt, le marché et la ferme). L'image 0 est le chantier du premier niveau.
  wiki: { conseil: [1, 8, 16], academie: [1, 8, 16, 32], entrepot: [1, 7, 14, 21], marche: [1, 5, 10], mine: [1, 14, 28], scierie: [1, 14, 28], muraille: [1, 8, 16], ferme: [1, 9, 19, 27], carriere: [1, 14, 28], caserne: [1, 10, 20], port: [1, 8, 16] },

  // Ville : positions sur le décor de 1920 x 1200.
  ville: {
    taille: [1920, 1200], centre: [1130, 610],
    batiments: {
      conseil: [1122, 535], entrepot: [1031, 625], marche: [1250, 590], ferme: [1285, 500], academie: [1064, 445], caserne: [886, 530],
      cachette: [885, 245], scierie: [1125, 745], carriere: [800, 650], mine: [775, 420], port: [960, 740], muraille: [1438, 640], temple: [1478, 486],
    },
    agora: [1154, 600], // la place à l'obélisque, peinte sur le décor
    // Décalage de l'étiquette par rapport au bâtiment, si [0, 40] ne convient pas.
    etiquettes: { conseil: [40, 42], muraille: [0, 34], cachette: [0, 34], scierie: [0, 34], mine: [0, 26], academie: [-96, 22], marche: [10, 40], ferme: [52, 34], entrepot: [-104, 14], carriere: [-30, 26], caserne: [-20, 36], port: [0, 46], temple: [0, 48] },
    // [image, x, y, niveau de port nécessaire]
    bateaux: [["barque_seule", 760, 905, 0], ["barque_petite", 300, 760, 0], ["barques_paire", 1050, 1010, 1], ["voilier_seul", 1130, 985, 1], ["voilier_avec_barque", 1370, 1015, 5], ["voilier_seul", 990, 890, 10], ["voilier_avec_barque", 820, 1050, 15]],
    marchand: [792, 796], // bateau du marchand phénicien, quand il est à quai
    fermier: [1330, 350], bucheron: [1085, 765],
  },

  // Carte : positions des îles, des villes et des villages dans carte.js, écrit par outils/placer_carte.py.
};
if (typeof module !== "undefined") module.exports = PLAN;
