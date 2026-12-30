// ============================================================
// COMPTES : identifiant, mot de passe et partie en ligne (Firebase, par ses adresses REST).
// Le mot de passe part chez Firebase en HTTPS et n'est gardé nulle part ici. L'écran est dans interface.js.
// ============================================================
const Compte = (() => {
  const C = COMPTES, ICI = "archipel-compte", essai = C.essai; // essai : émulateurs locaux, voir outils/essai_comptes.js
  const AUTH = `${essai ? `http://${essai.auth}/` : "https://"}identitytoolkit.googleapis.com/v1/accounts:`, JETON = `${essai ? `http://${essai.auth}/` : "https://"}securetoken.googleapis.com/v1/token`;
  const SERVEUR = (essai ? `http://${essai.base}` : "https://firestore.googleapis.com") + "/v1/", BASE = `projects/${C.projet}/databases/(default)/documents`, DOC = `${SERVEUR}${BASE}/parties/`;
  const page = Math.random().toString(36).slice(2), miens = new Set(); // envois faits par cette page
  let s = null, acces = null, fin = 0, maj = null; // session, jeton d'accès, version en ligne connue
  try { s = JSON.parse(localStorage.getItem(ICI)); } catch {}
  if (!C.projet || !C.cle || !s?.uid || !s.jeton) s = null;
  const garder = () => { try { s ? localStorage.setItem(ICI, JSON.stringify(s)) : localStorage.removeItem(ICI); if (s) localStorage.setItem("archipel-suivi-" + s.uid, JSON.stringify({ vu: s.vu, envois: s.envois })); } catch {} };
  const suivi = uid => { try { return JSON.parse(localStorage.getItem("archipel-suivi-" + uid)) || {}; } catch { return {}; } }; // survit à la déconnexion

  class Souci extends Error { constructor(code, texte) { super(texte); this.code = code; } }
  const TEXTES = {
    EMAIL_EXISTS: "Cet identifiant est déjà pris. Choisis-en un autre, ou connecte-toi si c'est le tien.",
    INVALID_LOGIN_CREDENTIALS: "Identifiant ou mot de passe incorrect.", EMAIL_NOT_FOUND: "Identifiant ou mot de passe incorrect.", INVALID_PASSWORD: "Identifiant ou mot de passe incorrect.",
    TOO_MANY_ATTEMPTS_TRY_LATER: "Trop d'essais. Attends quelques minutes avant de recommencer.", WEAK_PASSWORD: "Mot de passe trop simple. Choisis-en un plus long.", PASSWORD_DOES_NOT_MEET_REQUIREMENTS: "Mot de passe trop simple. Choisis-en un plus long.",
    USER_DISABLED: "Ce compte est désactivé.", OPERATION_NOT_ALLOWED: "La création de comptes n'est pas encore activée.",
  };
  async function appeler(url, o = {}) {
    let r, d; const stop = new AbortController(), t = setTimeout(() => stop.abort(), 15000);
    try { r = await fetch(url, { ...o, signal: stop.signal }); d = await r.json().catch(() => ({})); }
    catch { throw new Souci("RESEAU", "Pas de connexion à internet. Réessaie dans un instant."); } finally { clearTimeout(t); }
    if (r.ok) return d;
    const brut = d.error?.message || "", code = brut.split(/[ :]/)[0], etat = d.error?.status || "";
    throw new Souci(TEXTES[code] ? code : /^(TOKEN_EXPIRED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN|INVALID_ID_TOKEN|CREDENTIAL_TOO_OLD_LOGIN_AGAIN)$/.test(code) ? "SESSION" : etat || "HTTP" + r.status, TEXTES[code] || "Le service des comptes ne répond pas correctement. Réessaie plus tard.");
  }
  const json = (o, plus) => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(o), ...plus });

  // Firebase demande une adresse : on en fabrique une avec l'identifiant. Le domaine .example n'existe pas, aucun courrier ne part.
  const normal = nom => nom.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const verifierNom = nom => /^[a-z0-9_-]{3,20}$/.test(normal(nom)) ? "" : "L'identifiant doit avoir de 3 à 20 lettres, chiffres, tirets ou tirets bas.";
  const adresse = nom => `${normal(nom)}@joueurs.archipel.example`;
  function ouvrir(d, nom) { s = { uid: d.localId, nom, jeton: d.refreshToken, vu: 0, envois: [], ...suivi(d.localId) }; acces = d.idToken; fin = Date.now() + d.expiresIn * 1000; maj = null; miens.clear(); garder(); }
  const entrer = async (sorte, nom, mdp) => ouvrir(await appeler(`${AUTH}${sorte}?key=${C.cle}`, json({ email: adresse(nom), password: mdp, returnSecureToken: true })), nom.trim());
  async function jeton() {
    if (acces && Date.now() < fin - 300000) return acces;
    const moi = s, d = await appeler(`${JETON}?key=${C.cle}`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: s.jeton }) });
    if (s !== moi) throw new Souci("ABANDON", ""); // déconnecté entre-temps
    acces = d.id_token; fin = Date.now() + d.expires_in * 1000; s.jeton = d.refresh_token; garder(); return acces;
  }
  async function changerMdp(ancien, nouveau) {
    const nom = s.nom, garde = { vu: s.vu, envois: s.envois }, d = await appeler(`${AUTH}signInWithPassword?key=${C.cle}`, json({ email: adresse(nom), password: ancien, returnSecureToken: true }));
    const n = await appeler(`${AUTH}update?key=${C.cle}`, json({ idToken: d.idToken, password: nouveau, returnSecureToken: true }));
    s = { ...s, ...garde, jeton: n.refreshToken || d.refreshToken }; acces = n.idToken || d.idToken; fin = Date.now() + (n.expiresIn || d.expiresIn) * 1000; garder();
  }

  // ---------- Partie en ligne : un document par joueur, compressé ----------
  const b64 = o => { let t = ""; for (let i = 0; i < o.length; i += 8192) t += String.fromCharCode(...o.subarray(i, i + 8192)); return btoa(t); };
  const passer = async (o, flux) => new Uint8Array(await new Response(new Blob([o]).stream().pipeThrough(flux)).arrayBuffer());
  const tasser = async t => { const o = new TextEncoder().encode(t); return self.CompressionStream ? passer(o, new CompressionStream("gzip")) : o; };
  const etendre = async o => new TextDecoder().decode(o[0] === 31 && o[1] === 139 ? await passer(o, new DecompressionStream("gzip")) : o);
  async function lire() { // null si le compte n'a pas encore de partie
    const moi = s; let d;
    try { d = await appeler(DOC + s.uid, { headers: { Authorization: "Bearer " + await jeton() }, cache: "no-store" }); } catch (e) { if (e.code === "NOT_FOUND") return null; throw e; }
    if (s !== moi) throw new Souci("ABANDON", "");
    const f = d.fields, partie = JSON.parse(await etendre(Uint8Array.from(atob(f.partie.bytesValue), c => c.charCodeAt(0))));
    return { partie, sauve: +f.sauve.integerValue, envoi: f.envoi.stringValue, maj: d.updateTime };
  }
  const deCettePage = d => miens.has(d.envoi) || d.maj === maj, deCetAppareil = d => s.envois.includes(d.envoi);
  const suivre = d => { maj = d ? d.maj : null; }; // les prochains envois remplacent cette version, et elle seule
  async function envoyer(partie, sauve) { // code CONFLIT si un autre appareil a écrit depuis
    const moi = s, corps = b64(await tasser(JSON.stringify(partie))), a = await jeton(), envoi = `${page}-${Date.now().toString(36)}-${miens.size}`;
    if (s !== moi) throw new Souci("ABANDON", "");
    miens.add(envoi); s.envois = [...s.envois, envoi].slice(-8); garder();
    const body = JSON.stringify({ writes: [{ currentDocument: maj ? { updateTime: maj } : { exists: false }, update: { name: `${BASE}/parties/${s.uid}`, fields: { partie: { bytesValue: corps }, sauve: { integerValue: String(sauve) }, envoi: { stringValue: envoi } } } }] });
    try { const d = await appeler(`${SERVEUR}${BASE}:commit`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + a }, body, keepalive: body.length < 60000 }); if (s !== moi) return; maj = d.writeResults?.[0]?.updateTime || d.commitTime; s.vu = sauve; garder(); }
    catch (e) { if (/^(FAILED_PRECONDITION|ALREADY_EXISTS|ABORTED)$/.test(e.code)) e.code = "CONFLIT"; throw e; }
  }
  return {
    get actif() { return !!(C.projet && C.cle) && !self.claude; }, get session() { return s; }, page, verifierNom, lire, envoyer, suivre, deCettePage, deCetAppareil, changerMdp,
    creer: (n, m) => entrer("signUp", n, m), connecter: (n, m) => entrer("signInWithPassword", n, m),
    noter: t => { s.vu = t; garder(); }, quitter: () => { s = acces = maj = null; miens.clear(); garder(); },
  };
})();
