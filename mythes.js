// ============================================================
// MYTHES : images des dieux, des unités mythiques et des sorts (outils/preparer_mythes.py et preparer_dieux.py), et des autres unités (preparer_unites.py, preparer_navires.py).
// S'ajoute à Dessins (dessins.js).
// ============================================================
(() => {
  const PHOTOS = ["epeiste", "frondeur", "archer", "hoplite", "cavalier", "char", "catapulte", "transport", "bireme", "eperon", "brulot", "rapide", "triere", "colon"]; // seule la milice garde son dessin
  const image = (f, c, plus = "", dossier = "mythes") => `<svg viewBox="0 0 ${c} ${c}" ${plus} aria-hidden="true"><image href="${Scene.url(`${dossier}/${f}.webp`)}" width="${c}" height="${c}"/></svg>`;
  const sort = s => image("sort_" + s, 24, 'class="sort"'), dessine = Dessins.portrait;
  const portrait = u => DONNEES.unites[u].dieu ? image(u, 80, 'preserveAspectRatio="xMidYMid slice"') : PHOTOS.includes(u) ? image(u, 80, 'preserveAspectRatio="xMidYMid slice"', "unites") : dessine(u);
  // Portrait rond dans son cadre de pierre ; forme = sans la pierre, pour remplir un cadre du jeu, "rond" ou "carre"
  const dieu = (d, forme) => { const s = image("dieu_" + d, 288, 'class="dieu" preserveAspectRatio="xMidYMid slice"'); return forme ? s.replace('viewBox="0 0 288 288"', `viewBox="${forme === "rond" ? "38 38 212 212" : "62 50 164 164"}"`) : s.replace(" slice", " meet"); };
  Object.assign(Dessins, { dieu, sort, portrait });
})();
