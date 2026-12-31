// Nouvelle version en ligne : le navigateur garde les fichiers quelques minutes, et une page laissée ouverte garde les siens toute la journée. Ici, chaque fichier du jeu est comparé à celui du site.
// Version périmée à l'ouverture, ou au retour sur l'onglet : la page se recharge seule. En pleine partie : un bouton le propose. La partie est enregistrée en quittant la page.
(() => {
  const L = [...document.querySelectorAll("script[src],link[rel=stylesheet]")].map(e => e.src || e.href).filter(u => u.startsWith(location.origin + "/"));
  if (!/^http/.test(location.protocol) || !L.length) return; L.push(location.origin + location.pathname); // jeu en un seul fichier : rien à surveiller
  const marque = (u, cache) => fetch(u, { cache }).then(r => r.ok ? (r.headers.get("etag") || r.headers.get("last-modified") || "").replace(/^W\//, "") : null).catch(() => null), tout = cache => Promise.all(L.map(u => marque(u, cache)));
  const CLE = "archipel-maj"; let vues = null, dernier = 0, pret = null, encours = false;
  const recharger = seul => { // jamais deux fois seule pour la même version
    try { if (seul && sessionStorage.getItem(CLE) === pret) return false; sessionStorage.setItem(CLE, pret); } catch { if (seul) return false; } location.reload(); return true; };
  function proposer() {
    if (document.querySelector("#maj")) return; const b = document.createElement("button"); b.id = "maj"; b.type = "button"; b.className = "btn"; b.textContent = "Nouvelle version du jeu : recharger la page"; b.onclick = () => recharger(false); document.body.append(b);
  }
  async function verifier(seul) {
    if (encours || !vues) return; encours = true; dernier = Date.now(); const T = await tout("no-cache"); encours = false; // remplace aussi les fichiers gardés par le navigateur
    if (!T.some((t, i) => t && vues[i] && t !== vues[i])) return; pret = T.join(" "); if (!(seul && recharger(true))) proposer();
  }
  addEventListener("load", async () => { vues = await tout("force-cache"); await verifier(true); setInterval(() => { if (!document.hidden) verifier(false); }, 5 * 60000); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - dernier > 60000) verifier(true); });
})();
