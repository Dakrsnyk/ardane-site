// Page d'accueil d'ardane.app : un iPhone 3D qui suit le défilement, change de style en faisant un tour, et se sépare en couches.
import * as THREE from "three";
import { iphone, studio, panel, net } from "./iphone.js";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
// Appareil réglé sur « réduire les animations » : page calme, avec un bouton pour les activer quand même.
const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches; let force = false; try { force = localStorage.getItem("anime") === "1"; } catch (e) {}
const calme = reduit && !force;
const root = document.documentElement; if (calme) root.classList.add("calme");
const V = "?v=4";

/* ---------- langue ---------- */
// /fr/index.html (écrite par src/fr.py) arrive déjà en français, avec l'anglais dans data-en.
const pageFr = root.lang === "fr", TR = $$("[data-fr]").map((e) => [e, e.dataset.en ?? e.innerHTML, e.dataset.fr]);
let langue = "en";
function lang(l) {
  langue = l; root.lang = l; TR.forEach(([e, en, fr]) => { e.innerHTML = l === "fr" ? fr : en; });
  $$("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === l)));
  $$("[data-href]").forEach((a) => { a.href = a.dataset.href + "#" + l; });
  document.title = root.getAttribute("data-title-" + l);
  $$("[data-only]").forEach((e) => { e.hidden = e.dataset.only !== l; });
  try { localStorage.setItem("lang", l); } catch (e) {}
  nomDuStyle();
}

/* ---------- styles ---------- */
// f : fond de page, t : texte, s : texte secondaire, c : métal de l'iPhone
const LOOKS = {
  burgundy: { f: "#4A0C18", t: "#FCEBDD", s: "#E6BFAE", c: "#7d2432", en: "Burgundy", fr: "Bordeaux" },
  violet: { f: "#2B1F42", t: "#F3ECFF", s: "#C9B8E6", c: "#4a3d63", en: "Violet and black", fr: "Violet et noir" },
  aurora: { f: "#0B4A3C", t: "#E8FBF3", s: "#A9DCC8", c: "#23584a", en: "Green aurora", fr: "Aurore verte" },
  lavender: { f: "#BCA6E2", t: "#20123A", s: "#46345F", c: "#a792cf", en: "Lavender", fr: "Lavande" },
  clouds: { f: "#303034", t: "#F6F6F7", s: "#BDBDC4", c: "#55555b", en: "Starry clouds", fr: "Nuages étoilés" },
  gold: { f: "#1A1611", t: "#F4DB9C", s: "#CBB588", c: "#8f7236", en: "Black and gold", fr: "Noir et or" },
  lace: { f: "#EBC2CA", t: "#3A121E", s: "#6A3442", c: "#d59aa6", en: "Pink lace", fr: "Dentelle rose" },
  night: { f: "#14264F", t: "#EDF3FF", s: "#B4C6EC", c: "#30477c", en: "Night waves", fr: "Vagues de nuit" },
};
const APPS = {
  nutrition: { f: "#5A2F0C", t: "#FFEEDC", s: "#EBC6A2", c: "#8a5a2c" }, fitness: { f: "#6A1526", t: "#FFE9EA", s: "#F0BABF", c: "#8f2c3d" },
  planning: { f: "#123A72", t: "#EAF2FF", s: "#B3CCF0", c: "#355f9c" }, budget: { f: "#0C4635", t: "#E6FAF1", s: "#A6DBC6", c: "#2a7a60" },
};
let look = "burgundy", couleur = null;
function nomDuStyle() { const n = $("#look-name"); if (n) n.textContent = LOOKS[look][langue]; }
// Safari peint ses barres et le rebond avec la couleur de la page : elle suit l'iPhone tant qu'il est à l'écran
const meta = $("meta[name=theme-color]"); let couleurPage = "#4A0C18", dedans = true;
function peau(f) { if (f) couleurPage = f; document.body.style.backgroundColor = dedans ? couleurPage : ""; if (meta) meta.content = dedans ? couleurPage : getComputedStyle(root).getPropertyValue("--bg").trim(); }
function teinte(k, x, y, doux) {
  const c = LOOKS[k] || APPS[k]; if (couleur === k) return; couleur = k;
  peau(c.f); root.style.setProperty("--t", c.t); root.style.setProperty("--s", c.s); root.style.setProperty("--l", c.f);
  const fond = $(".fond"), w = document.createElement("div"); w.className = "vague"; w.style.background = c.f; fond.append(w);
  const fin = () => { fond.style.background = c.f; while (fond.firstChild && fond.firstChild !== w) fond.firstChild.remove(); w.remove(); };
  if (calme || !w.animate) { fin(); return; }
  if (doux) { w.animate({ opacity: [0, 1] }, { duration: 900, easing: "ease-in-out", fill: "forwards" }).onfinish = fin; return; }
  w.animate({ clipPath: [`circle(0% at ${x}% ${y}%)`, `circle(145% at ${x}% ${y}%)`] }, { duration: 1200, easing: "cubic-bezier(.5,0,.15,1)", fill: "forwards" }).onfinish = fin;
}

/* ---------- scène ---------- */
const cv = $("#scene"); let gl;
try { gl = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" }); } catch (e) { gl = null; }
const DEG = Math.PI / 180, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p;
const lisse = (p) => p * p * (3 - 2 * p), io = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

const LUM = [
  { at: [-420, 260, 620], w: 46, h: 700, power: 0.09, soft: 0.35, roll: 14 },
  { at: [560, 140, 300], w: 60, h: 600, power: 0.8, soft: 0.2, roll: -8 },
  { at: [0, 700, -260], w: 420, h: 90, power: 1.4, soft: 0.2 },
];
const ST = ["luxe-noir-or", "riche-nuit-opale", "ballet-rose", "synth", "luxe-or-blanc", "riche-emeraude-or", "blanc", "riche-velours", "cb", "menthe-douce", "prime-carte-noire", "givre", "riche-marbre", "liquid-ios"];

function demarre() {
  root.classList.add("en3d");
  gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05;
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(25.5, 1, 40, 2000); cam.position.z = 420;
  sc.environment = studio(gl, [...LUM, { at: [-300, -80, -520], w: 90, h: 420, power: 1.6 }, { at: [260, 200, -560], w: 60, h: 420, power: 1.2 }, { at: [-160, 220, 900], w: 330, h: 300, power: 0.5 }], "#2a2a2e");
  const tel = iphone(LUM), pose = new THREE.Group(); pose.add(tel.root); sc.add(pose);

  /* textures : deux jeux au plus en mémoire de la carte graphique */
  const jeux = new Map(), img = (u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u + V; });
  // une seule image envoyée à la carte graphique à la fois : pas d'à-coup pendant le mouvement
  let file_ = Promise.resolve(); const creneau = () => (file_ = file_.then(() => new Promise((r) => { const s = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(s); r(); }); })));
  // image décodée et retournée hors du fil principal quand le navigateur sait le faire (vérifié sur une image de deux points)
  const direct = (async () => { try { const c = document.createElement("canvas"); c.width = 1; c.height = 2; const g = c.getContext("2d", { willReadFrequently: true }); g.fillStyle = "#f00"; g.fillRect(0, 0, 1, 1); g.fillStyle = "#00f"; g.fillRect(0, 1, 1, 1); const b = await createImageBitmap(c, { imageOrientation: "flipY", premultiplyAlpha: "none" }); g.clearRect(0, 0, 1, 2); g.drawImage(b, 0, 0); return g.getImageData(0, 0, 1, 1).data[2] > 200; } catch (e) { return false; } })();
  const regle = (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(16, gl.capabilities.getMaxAnisotropy()); t.needsUpdate = true; };
  const tex = async (u, pre = false) => {
    if (await direct) try { const r = await fetch(u + V); if (!r.ok) throw 0; const b = await createImageBitmap(await r.blob(), { imageOrientation: "flipY", premultiplyAlpha: pre ? "premultiply" : "none" }); await creneau(); const t = new THREE.Texture(b); t.flipY = false; regle(t); gl.initTexture(t); b.close(); return t; } catch (e) {} const i = await img(u); try { await i.decode(); } catch (e) {} const tourne = creneau(), t = new THREE.Texture(i); t.premultiplyAlpha = pre; regle(t); await tourne; gl.initTexture(t); return t; };
  const fichiers = (k) => (LOOKS[k] ? ["wall", "icons", "widgets"].map((n) => `img/3d/${k}-${n}.webp`) : [`img/app-${k.slice(0)}-${langue}.webp`]);
  const cle = (k) => (LOOKS[k] ? k : k + langue);
  const jeu = (k) => { const c = cle(k); if (!jeux.has(c)) jeux.set(c, Promise.all(fichiers(k).map((u, i) => tex(u, i > 0)))); return jeux.get(c); };
  let pose3 = null;
  const pose_ = (k, ts) => {
    tel.couches.forEach((m, i) => { m.visible = !!ts[i]; if (ts[i]) { if (!m.material.map) m.material.needsUpdate = true; m.material.map = ts[i]; } });
    const c = cle(k); pose3 = c; for (const [n, p] of [...jeux]) if (n !== c && jeux.size > 3) { jeux.delete(n); p.then((a) => a.forEach((t) => t.dispose())); }
  };
  const metal = new THREE.Color(LOOKS[look].c), metalA = metal.clone(), metalB = metal.clone(); tel.corps(metal);

  /* tour complet : le nouvel écran apparaît quand on voit le dos */
  let tour = null, voulu = look, montre = null, saut = 0, sens = 1;
  async function vers(k) {
    voulu = k; if (tour || (montre === k && pose3 === cle(k))) return;
    const ts = await jeu(k).catch(() => null); if (!ts || voulu !== k || tour) return;
    metalA.copy(metal); metalB.set((LOOKS[k] || APPS[k]).c); sens = -sens;
    if (calme || !montre) { pose_(k, ts); montre = k; metal.copy(metalB); tel.corps(metal); sale = true; return; }
    tour = { t: 0, k, ts, fait: false };
  }

  /* anneau de widgets : le même widget, 14 styles */
  const anneau = new THREE.Group(), tuile = panel(27, 27, 5.6), tuiles = ST.map((n, i) => { const m = new THREE.Mesh(tuile, net(new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, side: THREE.DoubleSide, opacity: 0, depthWrite: false }))); m.renderOrder = 6; anneau.add(m); return m; });
  anneau.visible = false; sc.add(anneau); let anneauPret = false;
  const chargeAnneau = () => { if (anneauPret) return; anneauPret = true; ST.forEach((n, i) => tex(`img/w-${n}.webp`).then((t) => { tuiles[i].material.map = t; tuiles[i].material.needsUpdate = true; tuiles[i].userData.ok = true; sale = true; })); };

  /* taille */
  let W = 0, H = 0, mob = false, vis = 0; const PPM = Math.min(devicePixelRatio || 1, Math.min(screen.width, screen.height) < 600 ? 3 : 2); let dpr = PPM;
  const taille = () => { const w = cv.clientWidth, h = cv.clientHeight; if (w === W && Math.abs(h - H) < 2) return; W = w; H = h; mob = W / H < 0.95; gl.setPixelRatio(dpr); gl.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); sale = true; mesure(); };
  new ResizeObserver(taille).observe(cv);

  /* poses de chaque passage : x, y, z (mm), lacet, tangage, roulis (degrés), couches levées, anneau */
  // format vertical : l'iPhone est cadré et centré par le calcul (contour réel, couches comprises) dans l'espace laissé libre par les textes
  let B = null, Q = null; const FOV = Math.tan((25.5 / 2) * Math.PI / 180), eul = new THREE.Euler(), pv = new THREE.Vector3();
  const boite = (x, y0, y1, z) => [[-x, y0, z], [x, y0, z], [-x, y1, z], [x, y1, z]], CORPS = [...boite(36.6, -75, 75, 4.4), ...boite(36.6, -75, 75, -5)], LEVE = [...CORPS, ...boite(29.4, -38, 58, 60), ...boite(30.8, -71, 50, 30)];
  const mesure = () => {
    if (!H) return; geo();
    if (mob) { const b = (s) => $(s).getBoundingClientRect(), co = b(".colle"), ap = etapes.map((e) => { const x = e.querySelector(".texte"); return x.offsetTop - e.offsetTop + x.offsetHeight; });
      B = { hero: [$(".titre").offsetTop + $(".titre").offsetHeight + 12, $(".hero .looks").offsetTop - 20], couches: [b(".couches h2").bottom - co.top + 22, b(".couches ul").top - co.top - 20], styles: b(".styles .texte").height + 22, apps: Math.max(...ap) + 18 }; }
    const h = $(".hero"), r = mob ? B.hero : [h.offsetHeight * 0.13, h.offsetHeight * 0.87]; h.style.setProperty("--rt", (r[0] + r[1]) / 2 + "px"); h.style.setProperty("--rh", Math.max(60, (r[1] - r[0]) * 0.96) + "px");
    Q = null; sale = true;
  };
  const cale = ([a, b], o) => {
    const pts = o.lift ? LEVE : CORPS, m = 14 / W; let x = 0, y = 0, D = 500; eul.set(o.pit * DEG, o.yaw * DEG, o.rol * DEG);
    const tx = 1 - 2 * m - (o.marge || 0), ty = (b - a) / H, cy = 1 - (a + b) / H;
    for (let n = 0; n < 12; n++) {
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      for (const p of pts) { pv.set(...p).applyEuler(eul); const d = (D - pv.z) * FOV, u = (pv.x + x) / (d * cam.aspect), v = (pv.y + y) / d; x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v); }
      const s = Math.max((x1 - x0) / 2 / tx, (y1 - y0) / 2 / ty); x -= ((x0 + x1) / 2) * D * FOV * cam.aspect; y += (cy - (y0 + y1) / 2) * D * FOV; D *= s;
    }
    return { ring: 0, ...o, x, y, z: 420 - D };
  };
  const poses = () => (mob && B ? [
    cale(B.hero, { yaw: -14, pit: 3, rol: 2, lift: 0 }),
    cale(B.couches, { yaw: -36, pit: 14, rol: 5, lift: 1 }),
    cale([B.styles, vis - 30], { yaw: 12, pit: 5, rol: 0, lift: 0, ring: 1, marge: 0.44 }),
    cale([B.apps, vis - 22], { yaw: 13, pit: 3, rol: -1.5, lift: 0 }),
  ] : [
    { x: 0, y: -4, z: 0, yaw: -17, pit: 4, rol: 3, lift: 0, ring: 0 },
    { x: 62, y: 0, z: -40, yaw: -46, pit: 17, rol: 7, lift: 1, ring: 0 },
    H < 500 ? { x: 0, y: -32, z: -150, yaw: 14, pit: 6, rol: 0, lift: 0, ring: 1 } : { x: 0, y: -23, z: -125, yaw: 14, pit: 6, rol: 0, lift: 0, ring: 1 },
    { x: 66, y: 0, z: 0, yaw: -24, pit: 3, rol: 3, lift: 0, ring: 0 },
  ]);

  /* défilement : position continue entre les passages */
  const scenes = $$(".pas"), etapes = $$(".app-pas"), hero = $(".hero"), couches = $$(".couche"), colles = scenes.map((s) => s.querySelector(".colle") || (s.matches(".styles") && s.querySelector(".texte"))), monde = $(".monde"); let cible = 0, pos = 0, frac = 0, app = -1, visible = true, sale = true, aLire = false;
  // positions relevées une fois : rien à recalculer pendant le défilement
  let G = null; const geo = () => { const y = scrollY, r = (e) => { const b = e.getBoundingClientRect(); return { top: b.top + y, height: b.height }; }; G = { s: scenes.map(r), e: etapes.map(r), m: r(monde) }; };
  const lit = () => {
    aLire = false; if (!G) return; const h = H, y = scrollY, r = G.s.map((s) => ({ top: s.top - y, height: s.height })); let p = 0;
    for (let i = 1; i < r.length; i++) p += lisse(clamp((h * 0.95 - r[i].top) / (h * 0.9)));
    // téléphone : un titre n'apparaît qu'arrivé à sa place et s'efface avant de repartir, il ne passe jamais sur l'iPhone
    colles.forEach((e, i) => { if (e) e.style.opacity = mob ? Math.min(lisse(clamp((h * 0.14 - r[i].top) / (h * 0.13))), lisse(clamp((r[i].top + r[i].height - h * 0.8) / (h * 0.18)))).toFixed(3) : ""; });
    cible = p;
    frac = clamp((h - r[1].top - h * 0.75) / (r[1].height - h * 0.55)); // avancée des couches
    hero.style.setProperty("--p", clamp(-r[0].top / (h * 0.75)).toFixed(3));
    const d = y < G.m.top + G.m.height - h * 0.3; if (d !== dedans) { dedans = d; peau(); }
    let a = -1; if (r[3].top < h * 0.45) G.e.forEach((e, i) => { if (e.top - y < h * 0.6) a = i; });
    if (mob) etapes.forEach((e, i) => e.classList.toggle("vu", i === a && G.e[i].top - y < h * 0.14));
    if (r[2].top < h * 1.6) chargeAnneau();
    if (a !== app) { app = a; const k = a < 0 ? look : etapes[a].dataset.app; if (!mob) etapes.forEach((e, i) => e.classList.toggle("vu", i === a)); vers(k); teinte(k, 50, 55, true); if (a >= 0 && etapes[a + 1]) jeu(etapes[a + 1].dataset.app); }
    couches.forEach((e, i) => e.classList.toggle("vu", frac > i * 0.27 && cible > 0.6));
    sale = true;
  };
  document.fonts?.ready.then(() => mesure());
  addEventListener("scroll", () => { aLire = true; }, { passive: true }); addEventListener("resize", () => { taille(); mesure(); aLire = true; }); addEventListener("load", () => { mesure(); aLire = true; });

  /* souris et glisser */
  let mx = 0, my = 0, sx = 0, sy = 0, prise = null, libre = 0, vit = 0;
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { mx = (e.clientX / innerWidth) * 2 - 1; my = (e.clientY / innerHeight) * 2 - 1; } if (prise !== null) { const d = e.clientX - prise; prise = e.clientX; libre += d * 0.55; vit = d * 0.55; } });
  cv.addEventListener("pointerdown", (e) => { prise = e.clientX; vit = 0; root.classList.add("tient"); });
  const lache = () => { if (prise === null) return; prise = null; root.classList.remove("tient"); };
  addEventListener("pointerup", lache); addEventListener("pointercancel", lache);

  /* image */
  const finesse = () => { gl.setPixelRatio(dpr); gl.setSize(W, H, false); };
  let posee = false, avant = 0, moy = 0.016, essai = 0, attente = 4000, fige = false, entree = calme ? 1 : 0, rot = 0; const L = [0, 0, 0];
  function image(t) {
    requestAnimationFrame(image); if (aLire) lit(); if (!visible || document.hidden || !montre) { avant = t; return; }
    const dt = Math.min(0.05, (t - avant) / 1000 || 0.016); avant = t; if (calme && !sale) return; sale = false;
    // appareil lent : on baisse la finesse plutôt que la fluidité
    // (en économie d'énergie, l'iPhone limite tout à 30 images : baisser la finesse n'y change rien, on la remet et on n'y touche plus)
    moy += (dt - moy) * 0.04;
    if (!fige && t > attente && entree >= 1) {
      if (essai) { if (moy > essai * 0.85) { dpr = Math.min(PPM, dpr + 0.5); fige = true; } essai = 0; attente = t + 2500; finesse(); }
      else if (moy > 0.026 && dpr > (mob ? 2 : 1)) { essai = moy; dpr -= 0.5; attente = t + 2500; finesse(); }
    }
    const v = Math.min(H, innerHeight); if (Math.abs(v - vis) > 0.5) { vis = calme || !vis ? v : vis + (v - vis) * (1 - Math.exp(-dt * 8)); if (Math.abs(v - vis) <= 0.5) vis = v; Q = null; }
    if (!Q) Q = poses();
    const k = calme ? 1 : 1 - Math.exp(-dt * 7); pos += (cible - pos) * k; sx += (mx - sx) * k * 0.6; sy += (my - sy) * k * 0.6;
    entree = Math.min(1, entree + dt / 1.5); const en = 1 - Math.pow(1 - entree, 4);
    if (prise === null) { libre += vit; vit *= Math.exp(-dt * 3.2); const r = Math.round(libre / 360) * 360; libre += (r - libre) * (1 - Math.exp(-dt * (Math.abs(vit) < 1.5 ? 3.5 : 0.3))); }
    let ty = 0, tz = 0;
    if (tour) {
      if (window.__gel) tour.t = window.__gel; else tour.t += dt / 1.5; const p = clamp(tour.t), e = mix(lisse(p), io(p), 0.35); ty = 360 * e * sens; tz = -(1 - Math.cos(2 * Math.PI * p)) * 15;
      if (!tour.fait && p >= 0.5) { tour.fait = true; pose_(tour.k, tour.ts); montre = tour.k; saut = 1; }
      metal.copy(metalA).lerp(metalB, lisse(clamp((p - 0.12) / 0.6))); tel.corps(metal);
      if (p >= 1) { tour = null; ty = 0; if (voulu !== montre || pose3 !== cle(voulu)) vers(voulu); }
    } else saut = Math.max(0, saut - dt / 0.9);
    const i = Math.min(Q.length - 2, Math.floor(pos)), f = pos - i, A = Q[i], B = Q[i + 1], q = (n) => mix(A[n], B[n], f), flot = calme ? 0 : 1;
    pose.position.set(q("x"), q("y") + Math.sin(t / 1500) * 1.6 * flot - (1 - en) * (posee ? 0 : 60), q("z") + tz);
    pose.rotation.set((q("pit") + sy * 5) * DEG, (q("yaw") + sx * 9 + Math.sin(t / 2300) * 2 * flot + ty + libre - (1 - en) * (posee ? q("yaw") : 200)) * DEG, (q("rol") + Math.sin(t / 1900) * 0.7 * flot) * DEG);
    // couches : fond, icônes, widgets. Un petit rebond des widgets à la fin de chaque tour
    const lf = q("lift"), rebond = tour ? (tour.fait ? 1 : 0) : saut * saut;
    [0, mix(0.35, 1, clamp(frac * 3 - 0.7)) * 26, mix(0.35, 1, clamp(frac * 3)) * 56].forEach((z, n) => { L[n] = lf * z + rebond * [0, 3, 9][n]; const m = tel.couches[n]; m.position.z = tel.front + 0.14 + n * 0.02 + L[n]; m.renderOrder = L[n] > 1.2 ? 5 + n : 1 + n; });
    // anneau
    const rg = q("ring"); anneau.visible = rg > 0.02;
    if (anneau.visible) {
      rot += dt * 0.16 * flot; anneau.position.copy(pose.position); anneau.rotation.set(mob ? 0.3 : 0.2, 0, mob ? -0.1 : -0.12); const R = mix(30, mob ? Math.min(74, (420 - pose.position.z) * FOV * cam.aspect - 15) : 128, lisse(rg)), N = mob ? 9 : ST.length;
      tuiles.forEach((m, n) => { m.visible = n < N; if (!m.visible) return; const a = (n / N) * Math.PI * 2 + rot + pos * 1.5, s = Math.sin(a), c = Math.cos(a); m.position.set(s * R, Math.sin(a * 2 + n) * 5, c * R * (mob ? 1 : 0.8)); m.rotation.set(0, s * 0.55, 0); m.scale.setScalar((mob ? 0.95 : 1.35) * lisse(clamp(rg * 1.6 - (n % 5) * 0.12))); m.material.opacity = m.userData.ok ? clamp(rg * 1.8 - 0.3) : 0; m.renderOrder = c > 0 ? 8 : 0; });
    }
    gl.render(sc, cam);
  }
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; }, { rootMargin: "80px" }).observe(cv);

  /* choix du style */
  const choisit = (k, ev) => { if (k === look && app < 0 && montre === k) { vit += 26; return; } look = k; nomDuStyle(); const b = ev && ev.target.closest("label"), r = b && b.getBoundingClientRect(); teinte(k, r ? ((r.left + r.width / 2) / innerWidth) * 100 : 50, r ? ((r.top + r.height / 2) / H) * 100 : 50); vers(k); };
  $$(".looks input").forEach((r) => r.addEventListener("change", (e) => choisit(r.value, e)));
  $$("[data-lang]").forEach((b) => b.addEventListener("click", () => { mesure(); if (app >= 0) { voulu = null; vers(etapes[app].dataset.app); } }));
  taille(); jeu(look).then(async (ts) => { pose_(look, ts); montre = look; mesure(); lit(); pos = cible; posee = +getComputedStyle($(".repli")).opacity > 0.05; root.classList.add("pret"); setTimeout(() => root.classList.add("vu3d"), 500); requestAnimationFrame(image); setTimeout(() => Object.keys(LOOKS).forEach((k) => fichiers(k).forEach((u) => { new Image().src = u + V; })), 1500); }).catch(() => root.classList.remove("en3d"));
  if (/[?&]essai/.test(location.search)) window.__ardane = { etat: () => ({ pos, app, montre, tour: !!tour, dpr, fige, moy: +(moy * 1000).toFixed(1), tri: gl.info.render.triangles, appels: gl.info.render.calls, tex: gl.info.memory.textures }) };
}

/* ---------- sans 3D : l'image change simplement ---------- */
function simple() { $$(".looks input").forEach((r) => r.addEventListener("change", () => { look = r.value; nomDuStyle(); $(".repli img").src = `img/home-${look}.webp`; teinte(look, 50, 60); })); }

let debut = ""; try { debut = localStorage.getItem("lang") || ""; } catch (e) {}
if (location.hash === "#en" || location.hash === "#fr") debut = location.hash.slice(1); else if (pageFr) debut = "fr"; else if (!debut) debut = (navigator.language || "en").toLowerCase().startsWith("fr") ? "fr" : "en";
$$("[data-lang]").forEach((b) => b.addEventListener("click", () => { lang(b.dataset.lang); if (location.protocol !== "file:") history.replaceState(null, "", (langue === "fr" ? "/fr/" : "/") + location.search); }));
lang(debut === "fr" ? "fr" : "en"); teinte(look, 50, 50);
if (gl) demarre(); else { root.classList.remove("en3d"); simple(); }
const ba = $(".anim"); if (ba && gl && calme) { ba.hidden = false; ba.addEventListener("click", () => { try { localStorage.setItem("anime", "1"); } catch (e) {} location.reload(); }); }

/* apparition des blocs du bas */
if (!calme && "IntersectionObserver" in window) { root.classList.add("anime"); const o = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("vu"); o.unobserve(e.target); } }), { threshold: 0.25 }); $$(".monte").forEach((e) => o.observe(e)); }
