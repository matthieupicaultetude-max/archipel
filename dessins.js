// ============================================================
// DESSINS : portraits d'unités et icônes de combat, tracés en SVG.
// Lumière à gauche : face gauche claire, face droite à l'ombre.
// ============================================================
const Dessins = (() => {
  const P = (x, y, z = 0) => [(x - y) * .866, (x + y) * .5 - z];
  const f = n => Math.round(n * 10) / 10;
  const pts = a => a.map(p => f(p[0]) + "," + f(p[1])).join(" ");
  const poly = (a, c, plus = "") => `<polygon points="${pts(a)}" fill="${c}" ${plus}/>`;
  const C = { marbre: ["#fbf7ec", "#d3cbb8", "#fffdf6"], pierre: ["#d9cbb0", "#a8977b", "#e9dec7"], bois: ["#b27a45", "#7d4f2a", "#c99559"], brun: ["#8a5a33", "#5d3a20", "#a06d42"],
    tuile: ["#d9593a", "#a33c26", "#e87a58"], bleu: ["#2d7fa6", "#1c5877", "#4a9bc0"], roche: ["#c3b7a2", "#8d8272", "#d9cfbc"], argent: ["#b9c6cf", "#7f8f9b", "#dbe4ea"], sombre: ["#3c3a3f", "#26252b", "#55525a"], paille: ["#e6bf5c", "#b98f35", "#f1d27d"] };

  function boite(x, y, w, d, z, h, c) {
    return poly([P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)], c[0])
      + poly([P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)], c[1])
      + poly([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)], c[2]);
  }
  function toit(x, y, w, d, z, h, c = C.tuile, fronton = C.marbre[1], o = 5) { // faîte selon x, fronton à droite
    x -= o; y -= o; w += 2 * o; d += 2 * o; const m = y + d / 2; let s = "";
    s += poly([P(x, y, z), P(x + w, y, z), P(x + w, m, z + h), P(x, m, z + h)], c[1]);
    s += poly([P(x + w, y, z), P(x + w, y + d, z), P(x + w, m, z + h)], c[1]) + poly([P(x + w, y + 7, z + 2), P(x + w, y + d - 7, z + 2), P(x + w, m, z + h - 5)], fronton);
    s += poly([P(x, y + d, z), P(x + w, y + d, z), P(x + w, m, z + h), P(x, m, z + h)], c[0]);
    for (let i = 1; i < w / 14; i++) { const a = x + i * 14; s += `<path d="M${pts([P(a, y + d, z)])}L${pts([P(a, m, z + h)])}" stroke="${c[1]}" stroke-width="1.2" opacity=".55"/>`; }
    return s + `<path d="M${pts([P(x, m, z + h)])}L${pts([P(x + w, m, z + h)])}" stroke="${c[2]}" stroke-width="3" stroke-linecap="round"/>`;
  }
  const ombre = (x, y, w, d) => poly([P(x + 6, y - 4), P(x + w + 26, y - 4), P(x + w + 26, y + d - 4), P(x + w, y + d + 2), P(x, y + d + 2)], "#3b4a2a", 'opacity=".22"');
  const porte = (x, y, z, h = 20, w = 11, face = "g", c = "#4a2d1a") => face === "g" // y = plan avant gauche ; x = plan avant droit
    ? poly([P(x, y, z), P(x + w, y, z), P(x + w, y, z + h), P(x, y, z + h)], c) : poly([P(x, y, z), P(x, y + w, z), P(x, y + w, z + h), P(x, y, z + h)], c);
  function colonnes(x, y, w, d, z, h, n, m) {
    let s = ""; const col = (a, b, k) => { const [X, Y] = P(a, b, z); return `<rect x="${f(X - 3.4)}" y="${f(Y - h)}" width="6.8" height="${f(h)}" fill="${k}"/><rect x="${f(X + .8)}" y="${f(Y - h)}" width="2.6" height="${f(h)}" fill="#a99f8b" opacity=".6"/>`; };
    for (let i = 0; i < m; i++) s += col(x + w, y + d * i / (m - 1), "#e9e2d0");
    for (let i = 0; i < n; i++) s += col(x + w * i / (n - 1), y + d, "#fffdf6");
    return s;
  }
  function temple(x, y, w, d, h, c = C.tuile, z = 0) {
    return boite(x - 8, y - 8, w + 16, d + 16, z, 5, C.marbre) + boite(x - 3, y - 3, w + 6, d + 6, z + 5, 5, C.marbre)
      + boite(x + 8, y + 8, w - 16, d - 16, z + 10, h, ["#c9b48f", "#94805f", "#c9b48f"]) + porte(x + w - 8, y + d / 2 - 8, z + 10, h * .75, 16, "d")
      + colonnes(x + 3, y + 3, w - 6, d - 6, z + 10, h, Math.round(w / 15), Math.max(3, Math.round(d / 15)))
      + boite(x, y, w, d, z + 10 + h, 7, C.marbre) + toit(x, y, w, d, z + 17 + h, d * .3, c, "#e6d9bd", 3);
  }
  const maison = (x, y, w, d, h, c = C.tuile, mur = C.marbre, z = 0) => boite(x, y, w, d, z, h, mur) + porte(x + w * .4, y + d, z, h * .62, 9)
    + porte(x + w * .12, y + d, z + h * .5, 7, 6, "g", "#5b7f8c") + porte(x + w, y + d * .35, z + h * .45, 8, 7, "d", "#46606b") + toit(x, y, w, d, z + h, d * .3, c, mur[1]);
  function tour(x, y, r, h, z = 0, c = C.pierre, chapeau = 0) {
    const [X, Y] = P(x, y, z), k = r * .55; let s = `<path d="M${f(X - r)},${f(Y - h)}V${f(Y)}A${r},${k} 0 0 0 ${f(X + r)},${f(Y)}V${f(Y - h)}Z" fill="${c[0]}"/><path d="M${f(X + r * .2)},${f(Y - h)}V${f(Y + k * .97)}A${r},${k} 0 0 0 ${f(X + r)},${f(Y)}V${f(Y - h)}Z" fill="${c[1]}"/>`;
    if (chapeau) s += `<ellipse cx="${f(X)}" cy="${f(Y - h)}" rx="${r + 4}" ry="${k + 2}" fill="${C.tuile[1]}"/><path d="M${f(X - r - 4)},${f(Y - h)}L${f(X)},${f(Y - h - chapeau)}L${f(X + r + 4)},${f(Y - h)}A${r + 4},${k + 2} 0 0 1 ${f(X - r - 4)},${f(Y - h)}" fill="${C.tuile[0]}"/><path d="M${f(X)},${f(Y - h - chapeau)}L${f(X + r + 4)},${f(Y - h)}A${r + 4},${k + 2} 0 0 1 ${f(X + r * .3)},${f(Y - h + k + 2)}Z" fill="${C.tuile[1]}"/>`;
    else s += `<ellipse cx="${f(X)}" cy="${f(Y - h)}" rx="${r}" ry="${k}" fill="${c[2]}"/><ellipse cx="${f(X)}" cy="${f(Y - h)}" rx="${r * .7}" ry="${k * .7}" fill="${c[1]}"/>`;
    return s;
  }
  const cypres = (x, y, h = 46, z = 0) => { const [X, Y] = P(x, y, z); return `<ellipse cx="${f(X + 9)}" cy="${f(Y)}" rx="13" ry="4" fill="#3b4a2a" opacity=".25"/><path d="M${f(X)},${f(Y - h)}C${f(X + 13)},${f(Y - h * .5)} ${f(X + 10)},${f(Y)} ${f(X)},${f(Y)}C${f(X - 10)},${f(Y)} ${f(X - 13)},${f(Y - h * .5)} ${f(X)},${f(Y - h)}" fill="#4f7a3f"/><path d="M${f(X)},${f(Y - h)}C${f(X + 13)},${f(Y - h * .5)} ${f(X + 10)},${f(Y)} ${f(X)},${f(Y)}C${f(X + 4)},${f(Y - h * .4)} ${f(X + 3)},${f(Y - h * .7)} ${f(X)},${f(Y - h)}" fill="#345a31"/>`; };
  const olivier = (x, y, r = 15, z = 0, c = ["#8fa65a", "#6d8745", "#a9bd74"]) => { const [X, Y] = P(x, y, z); return `<ellipse cx="${f(X + 8)}" cy="${f(Y)}" rx="${r}" ry="${r * .35}" fill="#3b4a2a" opacity=".25"/><rect x="${f(X - 2)}" y="${f(Y - r)}" width="4" height="${r}" fill="#6b4a2c"/><circle cx="${f(X + r * .35)}" cy="${f(Y - r * 1.4)}" r="${f(r * .8)}" fill="${c[1]}"/><circle cx="${f(X - r * .3)}" cy="${f(Y - r * 1.5)}" r="${f(r * .8)}" fill="${c[0]}"/><circle cx="${f(X - r * .4)}" cy="${f(Y - r * 1.8)}" r="${f(r * .4)}" fill="${c[2]}"/>`; };
  const pin = (x, y, h = 52, z = 0) => { const [X, Y] = P(x, y, z); let s = `<ellipse cx="${f(X + 9)}" cy="${f(Y)}" rx="17" ry="5" fill="#2c3b20" opacity=".3"/><rect x="${f(X - 2.5)}" y="${f(Y - 14)}" width="5" height="14" fill="#6b4526"/>`; for (let i = 0; i < 3; i++) { const b = Y - 9 - i * h * .24, l = 18 - i * 4.5, t = b - h * .42; s += `<path d="M${f(X - l)},${f(b)}Q${f(X)},${f(b + 7)} ${f(X + l)},${f(b)}L${f(X)},${f(t)}Z" fill="#4d7d48"/><path d="M${f(X + 1)},${f(b + 3.4)}Q${f(X + l * .6)},${f(b + 3)} ${f(X + l)},${f(b)}L${f(X)},${f(t)}Z" fill="#2f5a37"/>`; } return s; };
  const rocher = (x, y, r = 22, h = 24, z = 0, c = C.roche) => { const [X, Y] = P(x, y, z); return `<path d="M${f(X - r)},${f(Y)}L${f(X - r * .7)},${f(Y - h * .7)}L${f(X - r * .1)},${f(Y - h)}L${f(X + r * .6)},${f(Y - h * .75)}L${f(X + r)},${f(Y)}Q${f(X)},${f(Y + r * .45)} ${f(X - r)},${f(Y)}" fill="${c[0]}"/><path d="M${f(X - r * .1)},${f(Y - h)}L${f(X + r * .6)},${f(Y - h * .75)}L${f(X + r)},${f(Y)}Q${f(X + r * .5)},${f(Y + r * .25)} ${f(X + r * .15)},${f(Y + r * .22)}Z" fill="${c[1]}"/><path d="M${f(X - r * .7)},${f(Y - h * .7)}L${f(X - r * .1)},${f(Y - h)}L${f(X + r * .6)},${f(Y - h * .75)}L${f(X)},${f(Y - h * .55)}Z" fill="${c[2]}"/>`; };
  const amphore = (x, y, z = 0, k = 1) => { const [X, Y] = P(x, y, z); return `<path transform="translate(${f(X)} ${f(Y)}) scale(${k})" d="M-2,0C-10,-8 -8,-16 -3,-19V-23H3V-19C8,-16 10,-8 2,0Z" fill="#c9683f"/><path transform="translate(${f(X)} ${f(Y)}) scale(${k})" d="M-7,-12H7" stroke="#3a1f16" stroke-width="2"/>`; };
  const drapeau = (x, y, z, h = 34, c = "#2d7fa6") => { const [X, Y] = P(x, y, z); return `<path d="M${f(X)},${f(Y)}V${f(Y - h)}" stroke="#5d3a20" stroke-width="2.5"/><path d="M${f(X)},${f(Y - h)}q9,-5 18,0t10,0v13q-9,5 -14,0t-14,0Z" fill="${c}"/>`; };
  const parterre = (x, y, w, d, c) => poly([P(x, y), P(x + w, y), P(x + w, y + d), P(x, y + d)], c);

  function navire(X, Y, k = 1, voile = "#fffaf0", signe = "#d2492a", rames = 5, eperon = false) {
    let r = ""; for (let i = 0; i < rames; i++) r += `<path d="M${-20 + i * 9},-3l-7,12" stroke="#7d4f2a" stroke-width="1.6"/>`;
    return `<g transform="translate(${f(X)} ${f(Y)}) scale(${k})"><ellipse cx="0" cy="7" rx="46" ry="6" fill="#083e52" opacity=".35"/>${eperon ? '<path d="M38,-2L60,3L38,6Z" fill="#d6a94a"/>' : ""}<path d="M-44,-20Q-46,-8 -34,4H30Q42,2 48,-16Q38,-9 28,-9H-28Q-38,-10 -44,-20Z" fill="#9a6236"/><path d="M-34,4H30Q38,2 43,-6H-40Q-38,0 -34,4Z" fill="#6d4223"/><path d="M-32,-7H34" stroke="#e6bf5c" stroke-width="2"/><circle cx="36" cy="-6" r="2.4" fill="#fff"/><path d="M0,-9V-62" stroke="#5d3a20" stroke-width="3"/><path d="M-23,-57H25Q32,-37 23,-18H-21Q-13,-38 -23,-57Z" fill="${voile}"/><path d="M8,-57H25Q32,-37 23,-18H8Q15,-38 8,-57Z" fill="#1a3a48" opacity=".13"/><circle cx="3" cy="-38" r="8.5" fill="none" stroke="${signe}" stroke-width="3.5"/>${r}</g>`;
  }

  // ---------- Portraits d'unités (cadre 100 × 110) ----------
  const peau = "#d99b6c", peau2 = "#b97a4e", bronze = "#d6a94a", bronze2 = "#a67a2a", noir = "#33211b";
  function soldat({ tunique = "#d2492a", tunique2 = "#a33c26", casque, cimier, cuirasse, dos = "", devant = "", brasG = "M39,50L27,64L33,73", brasD = "M61,50L74,60L77,48" }) {
    return `${dos}<path d="M43,78L40,98M57,78L60,98" stroke="${peau}" stroke-width="8" stroke-linecap="round"/><path d="M40,90L39,101H33M60,90L61,101H67" stroke="#7d4f2a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <path d="${brasD}" stroke="${peau2}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <path d="M37,46Q50,40 63,46L67,82Q50,88 33,82Z" fill="${tunique}"/><path d="M52,43Q60,44 63,46L67,82Q60,85 52,85.500Z" fill="${tunique2}"/>
    ${cuirasse ? `<path d="M37,45Q50,40 63,45L62,67Q50,71 38,67Z" fill="${bronze}"/><path d="M52,42.500Q60,43 63,45L62,67Q57,69 52,69.500Z" fill="${bronze2}"/><path d="M42,54Q46,58 49,54M51,54Q55,58 58,54" stroke="${bronze2}" stroke-width="1.800" fill="none"/>` : `<path d="M35.500,64Q50,69 64.500,64" stroke="${noir}" stroke-width="3.500" fill="none"/>`}
    <rect x="46" y="36" width="8" height="8" fill="${peau2}"/><ellipse cx="50" cy="28" rx="10.500" ry="12" fill="${peau}"/><path d="M44,28h3M53,28h3" stroke="${noir}" stroke-width="2.400" stroke-linecap="round"/><path d="M50,28v5" stroke="${peau2}" stroke-width="2"/><path d="M46.500,36.500h7" stroke="${noir}" stroke-width="1.600"/>
    ${cimier ? `<path d="M32,20Q36,0 58,4Q70,8 68,24Q62,12 50,12Q40,12 32,20Z" fill="${cimier}"/>` : ""}
    ${casque ? `<path d="M38,32Q36,13 50,13Q64,13 62,32L58,38L56,25H52L50,33L48,25H44L42,38Z" fill="${bronze}"/><path d="M52,13Q64,14 62,32L58,38L56,25H52Z" fill="${bronze2}"/>` : `<path d="M39,27Q38,14 50,14.500Q62,14 61,27Q57,20 50,20Q43,20 39,27Z" fill="${noir}"/>`}
    ${devant}<path d="${brasG}" stroke="${peau}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  }
  const bouclier = (x, y, r, c, signe) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${bronze}"/><circle cx="${x}" cy="${y}" r="${r - 3}" fill="${c}"/>${signe}`;
  const cheval = (x, y, k = 1, c = "#8a5a33", c2 = "#5d3a20") => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-22,10L-26,34M-14,12L-12,34M16,12L12,34M22,8L28,32" stroke="${c2}" stroke-width="6" stroke-linecap="round"/><path d="M-28,2Q-40,6 -36,26" stroke="${noir}" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M-28,-4Q-10,-10 12,-5Q20,-22 28,-30L33,-37L36,-30Q46,-22 47,-15L41,-11L33,-16Q28,-2 25,10Q10,17 -24,13Q-33,6 -28,-4Z" fill="${c}"/><path d="M12,-5Q20,-22 30,-33L26,-34Q12,-26 6,-6Z" fill="${noir}"/><circle cx="36" cy="-23" r="1.800" fill="${noir}"/></g>`;
  const roue = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#7d4f2a" stroke-width="4.500"/><path d="M${x - r},${y}H${x + r}M${x},${y - r}V${y + r}" stroke="#7d4f2a" stroke-width="3"/><circle cx="${x}" cy="${y}" r="3.500" fill="${bronze}"/>`;
  const PORTRAITS = {
    milice: () => soldat({ tunique: "#c8b283", tunique2: "#a08c5e", dos: `<path d="M78,14V96" stroke="#7d4f2a" stroke-width="4"/><path d="M69,8V22Q69,28 78,28Q87,28 87,22V8M78,6V28" stroke="#6b7a84" stroke-width="3.500" fill="none"/>`, brasD: "M61,50L73,64L78,56" }),
    epeiste: () => soldat({ tunique: "#2d7fa6", tunique2: "#1c5877", casque: 1, dos: `<path d="M77,48L88,14L82,12L73,45Z" fill="#dfe8ec"/><path d="M68,44L82,49" stroke="${bronze2}" stroke-width="4"/>`, devant: `<rect x="12" y="48" width="34" height="44" rx="9" fill="${bronze}"/><rect x="15.500" y="51.500" width="27" height="37" rx="6" fill="#d2492a"/><path d="M29,55V85M18,70H40" stroke="${bronze}" stroke-width="4"/>`, brasG: "M39,50L34,54" }),
    frondeur: () => soldat({ tunique: "#e6bf5c", tunique2: "#b98f35", dos: `<path d="M74,34Q100,20 82,6Q62,-2 60,10" stroke="#7d4f2a" stroke-width="2.500" fill="none"/><circle cx="60" cy="11" r="5.500" fill="#8d8272"/>`, brasD: "M61,50L74,48L74,34", devant: `<path d="M38,46L62,76" stroke="#7d4f2a" stroke-width="3.500"/><path d="M56,70h17v14q-8,6 -17,0Z" fill="#8a5a33"/>` }),
    archer: () => soldat({ tunique: "#6d8745", tunique2: "#4f6a34", dos: `<path d="M60,34L74,10L80,14L68,40Z" fill="#8a5a33"/><path d="M75,12l2,-9M79,14l4,-8" stroke="#fffaf0" stroke-width="3"/>`, brasG: "M39,50L20,52", brasD: "M61,50L68,58L46,52", devant: `<path d="M22,18Q2,52 22,88" stroke="#7d4f2a" stroke-width="4.500" fill="none"/><path d="M22,18L46,52L22,88" stroke="#fffaf0" stroke-width="1.500" fill="none"/><path d="M50,52H8" stroke="${noir}" stroke-width="2.500"/><path d="M8,52l-7,0l9,-5v10Z" fill="#6b7a84"/>` }),
    hoplite: () => soldat({ casque: 1, cimier: "#d2492a", cuirasse: 1, dos: `<path d="M79,4V102" stroke="#7d4f2a" stroke-width="4"/><path d="M79,-4L85,12H73Z" fill="#dfe8ec"/>`, brasD: "M61,50L74,62L79,52", devant: bouclier(29, 66, 23, "#fbf7ec", `<path d="M29,49L44,80H36L29,64L22,80H14Z" fill="#d2492a"/>`), brasG: "M39,50L36,51" }),
    cavalier: () => `<path d="M96,8L30,62" stroke="#7d4f2a" stroke-width="3.500"/><path d="M99,5l-11,3l5,6Z" fill="#dfe8ec"/>${cheval(46, 66, 1.05)}<g transform="translate(24 8) scale(.56)">${soldat({ casque: 1, cimier: "#2d7fa6", cuirasse: 1, tunique: "#2d7fa6", tunique2: "#1c5877" }).replace(/<path d="M43,78[^>]*>\s*<path d="M40,90[^>]*>/, "")}</g><path d="M46,56L54,78" stroke="${peau}" stroke-width="6" stroke-linecap="round"/>`,
    char: () => `<g transform="translate(-3 14) scale(.52)">${soldat({ casque: 1, cimier: "#d2492a", cuirasse: 1, dos: `<path d="M88,-6L70,96" stroke="#7d4f2a" stroke-width="6"/>` })}</g>${cheval(68, 64, .8, "#efe6d6", "#b7a98f")}<path d="M10,54Q8,78 14,80H40V62Q26,62 22,52Z" fill="#d2492a"/><path d="M10,54Q16,56 22,52M14,80H62" stroke="${bronze}" stroke-width="3.500" fill="none"/>${roue(26, 84, 14)}`,
    catapulte: () => `<path d="M12,80L58,20" stroke="#a96f3c" stroke-width="7" stroke-linecap="round"/><path d="M52,12Q66,10 68,24Q56,30 50,22Z" fill="#7d4f2a"/><circle cx="60" cy="13" r="8" fill="#8d8272"/><path d="M40,82L52,40L66,82" stroke="#7d4f2a" stroke-width="7" fill="none" stroke-linejoin="round"/><path d="M6,82H92" stroke="#8a5a33" stroke-width="9" stroke-linecap="round"/><path d="M84,80L50,42" stroke="#e2cf9f" stroke-width="2.500"/>${roue(24, 90, 12)}${roue(76, 90, 12)}`,
    transport: () => navire(50, 78, 1, "#fffaf0", "#6d8745", 3), bireme: () => navire(48, 78, .98, "#cfe6ee", "#1c5877", 6),
    eperon: () => navire(43, 78, .9, "#d2492a", "#fbf7ec", 7, true),
    brulot: () => navire(48, 80, .92, "#6b5a4a", "#33211b", 3) + `<path d="M24,72Q14,56 26,44Q26,54 33,54Q28,36 44,22Q42,38 52,44Q56,34 53,28Q70,44 62,60Q70,58 70,50Q80,64 68,74Z" fill="#e8641c"/><path d="M32,72Q28,60 38,52Q40,60 45,56Q44,48 50,42Q50,54 57,60Q62,66 58,73Z" fill="#ffd24a"/>`,
    rapide: () => navire(50, 78, .82, "#d9ecc4", "#6d8745", 5) + `<path d="M2,34H18M-2,46H14M2,58H12" stroke="#fffaf0" stroke-width="3" stroke-linecap="round"/>`,
    triere: () => navire(44, 80, .96, "#7a3f8f", "#f1d27d", 8, true) + `<path d="M8,71H78" stroke="#e6bf5c" stroke-width="2.500" stroke-dasharray="3 5"/>`, colon: () => navire(50, 80, 1.05, "#f1d27d", "#a33c26", 2) + maison(-14, 128, 14, 12, 10) .replace(/^/, '<g transform="translate(150 20)">') + "</g>",
  };
  const portrait = u => `<svg viewBox="-2 -8 106 118" aria-hidden="true">${PORTRAITS[u]()}</svg>`;

  // ---------- Icônes de ressources ----------
  const ICONES = {
    b: `<path d="M3,14L15,5l5,5L8,19Z" fill="#a96f3c"/><ellipse cx="5.500" cy="16.500" rx="3.300" ry="3.900" fill="#ecc98f" transform="rotate(-38 5.500 16.500)"/><circle cx="5.500" cy="16.500" r="1.200" fill="#a96f3c"/>`,
    p: `<path d="M3,9L12,5l9,4v8l-9,4l-9,-4Z" fill="#d3cbb8"/><path d="M12,13l9,-4v8l-9,4Z" fill="#9d927c"/><path d="M3,9L12,5l9,4l-9,4Z" fill="#fffdf6"/>`,
    a: `<circle cx="12" cy="12" r="9" fill="#8fa1ad"/><circle cx="11" cy="11" r="8.500" fill="#dbe4ea"/><path d="M7,14Q11,6 15,14M8.500,11.500h5" stroke="#6c7f8b" stroke-width="1.800" fill="none"/>`,
    pop: `<circle cx="12" cy="7.500" r="4.500" fill="#d99b6c"/><path d="M3.500,21Q4,12.500 12,12.500T20.500,21Z" fill="#d2492a"/>`,
    temps: `<circle cx="12" cy="12" r="9" fill="#fffdf6" stroke="#6c7f8b" stroke-width="2"/><path d="M12,7v5l4,2" stroke="#12262e" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    c: `<path d="M5,21L14,10" stroke="#7d4f2a" stroke-width="3" stroke-linecap="round"/><path d="M11,4l9,8l-4,4l-9,-8Z" fill="#6b7a84"/>`,
    t: `<path d="M8,16L19,3l2,2L10,18Z" fill="#8fa1ad"/><path d="M5,14l5,5M3,21l5,-5" stroke="#a67a2a" stroke-width="3" stroke-linecap="round"/>`,
    j: `<path d="M4,20L18,6" stroke="#7d4f2a" stroke-width="2.200"/><path d="M21,3l-2,8l-6,-6Z" fill="#6b7a84"/><path d="M3,17l4,4M5.500,14.500l4,4" stroke="#d2492a" stroke-width="2"/>`,
  };
  // ---------- Recherches qui ne débloquent pas d'unité (cadre 40 × 40) ----------
  const icone = i => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONES[i]}</svg>`;
  // Points de savoir : la chouette d'Athéna
  const savoir = () => `<svg class="ic savoir" viewBox="0 0 24 24" role="img" aria-label="Points de savoir"><circle cx="12" cy="12" r="11" fill="#2f6f9c" stroke="#f3c65f" stroke-width="1.500"/><path d="M6,5L9,7H15L18,5V14Q18,20 12,20.500Q6,20 6,14Z" fill="#f6efdc" stroke="#4a3620" stroke-width="1"/><circle cx="9.300" cy="10.500" r="2.700" fill="#ffd24a" stroke="#4a3620" stroke-width=".9"/><circle cx="14.700" cy="10.500" r="2.700" fill="#ffd24a" stroke="#4a3620" stroke-width=".9"/><circle cx="9.300" cy="10.500" r="1.100" fill="#1d140b"/><circle cx="14.700" cy="10.500" r="1.100" fill="#1d140b"/><path d="M11,12.500H13L12,14.800Z" fill="#c9762d"/><path d="M9.500,16.500L10.500,17.500L11.500,16.500M12.500,16.500L13.500,17.500L14.500,16.500" fill="none" stroke="#8d7a55" stroke-width=".9"/></svg>`;
  // Personnages de la quête scénarisée : le chef de guerre et une rescapée
  const PERSONNES = {
    chef: () => soldat({ casque: 1, cimier: "#2b2118", cuirasse: 1, tunique: "#4a2430", tunique2: "#2f141d", dos: `<path d="M34,44Q14,70 20,104H78Q84,70 66,44Z" fill="#5e1622"/><path d="M78,52L94,8L86,4L72,48Z" fill="#c9d3d8"/><path d="M68,46L84,53" stroke="${bronze2}" stroke-width="5"/>`, devant: bouclier(29, 68, 22, "#2b2118", `<path d="M20,60L38,76M38,60L20,76" stroke="#d9b04a" stroke-width="4" stroke-linecap="round"/><circle cx="29" cy="68" r="4" fill="#d9b04a"/>`), brasG: "M39,50L36,53" }),
    pirate: () => soldat({ tunique: "#2f3d4d", tunique2: "#1e2833", dos: `<path d="M26,48L10,10L17,6L36,44Z" fill="#c9d3d8"/>`, devant: `<path d="M31,25Q33,5 50,5Q67,5 69,25L67,28Q50,19 33,28Z" fill="#8f1d1a"/><path d="M68,22L82,30L79,36L67,27Z" fill="#6d1412"/><path d="M33,26L67,33" stroke="#1d140b" stroke-width="2.500"/><ellipse cx="58" cy="32" rx="5.500" ry="4.500" fill="#1d140b"/><path d="M37,42Q50,38 63,42Q62,60 50,62Q38,60 37,42Z" fill="#1d140b"/><path d="M45,45Q50,48 55,45" fill="none" stroke="#a8533c" stroke-width="2"/><circle cx="33" cy="41" r="3" fill="none" stroke="#f3c65f" stroke-width="1.600"/><path d="M34,60L68,86" stroke="#6b4a22" stroke-width="5"/>` }),
    rescape: () => soldat({ tunique: "#4f7f73", tunique2: "#376057", dos: `<path d="M36,30Q28,60 32,92H68Q72,60 64,30Q58,8 50,8Q42,8 36,30Z" fill="#6d4a63"/>`, devant: `<path d="M36,56L64,80" stroke="#6d4a63" stroke-width="6"/>` }),
  };
  const personne = k => `<svg viewBox="8 -4 84 92" aria-hidden="true">${PERSONNES[k]()}</svg>`;
  return { portrait, personne, icone, savoir, outils: { soldat, bouclier, peau, peau2, bronze, bronze2, noir, PORTRAITS } }; // outils : pour mythes.js
})();
