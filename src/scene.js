// Page d'accueil d'ardane.app : un iPhone 3D qui suit le défilement, change de style en faisant un tour, et se sépare en couches.
import * as THREE from "three";
import { iphone, studio, panel } from "./iphone.js";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
// Appareil réglé sur « réduire les animations » : page calme, avec un bouton pour les activer quand même.
const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches; let force = false; try { force = localStorage.getItem("anime") === "1"; } catch (e) {}
const calme = reduit && !force;
const root = document.documentElement; if (calme) root.classList.add("calme");
const V = "?v=3";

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
function teinte(k, x, y) {
  const c = LOOKS[k] || APPS[k]; if (couleur === k) return; couleur = k;
  root.style.setProperty("--t", c.t); root.style.setProperty("--s", c.s); root.style.setProperty("--l", c.f);
  const fond = $(".fond"), w = document.createElement("div"); w.className = "vague"; w.style.background = c.f; fond.append(w);
  const fin = () => { fond.style.background = c.f; while (fond.firstChild && fond.firstChild !== w) fond.firstChild.remove(); w.remove(); };
  if (calme || !w.animate) { fin(); return; }
  w.animate({ clipPath: [`circle(0% at ${x}% ${y}%)`, `circle(145% at ${x}% ${y}%)`] }, { duration: 1150, easing: "cubic-bezier(.65,0,.2,1)", fill: "forwards" }).onfinish = fin;
}

/* ---------- scène ---------- */
const cv = $("#scene"); let gl;
try { gl = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" }); } catch (e) { gl = null; }
const DEG = Math.PI / 180, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p;
const lisse = (p) => p * p * (3 - 2 * p), io = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

const LUM = [
  { at: [-420, 260, 620], w: 46, h: 700, power: 0.34, soft: 0.35, roll: 14 },
  { at: [560, 140, 300], w: 60, h: 600, power: 1.7, soft: 0.2, roll: -8 },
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
  const tex = async (u) => { const i = await img(u); try { await i.decode(); } catch (e) {} const t = new THREE.Texture(i); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; gl.initTexture(t); return t; };
  const fichiers = (k) => (LOOKS[k] ? ["wall", "icons", "widgets"].map((n) => `img/3d/${k}-${n}.webp`) : [`img/app-${k.slice(0)}-${langue}.webp`]);
  const cle = (k) => (LOOKS[k] ? k : k + langue);
  const jeu = (k) => { const c = cle(k); if (!jeux.has(c)) jeux.set(c, Promise.all(fichiers(k).map(tex))); return jeux.get(c); };
  let pose3 = null;
  const pose_ = (k, ts) => {
    tel.couches.forEach((m, i) => { m.visible = !!ts[i]; if (ts[i]) { m.material.map = ts[i]; m.material.needsUpdate = true; } });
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
  const anneau = new THREE.Group(), tuile = panel(27, 27, 5.6), tuiles = ST.map((n, i) => { const m = new THREE.Mesh(tuile, new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, side: THREE.DoubleSide, opacity: 0 })); m.userData.a = (i / ST.length) * Math.PI * 2; m.renderOrder = 6; anneau.add(m); return m; });
  anneau.visible = false; sc.add(anneau); let anneauPret = false;
  const chargeAnneau = () => { if (anneauPret) return; anneauPret = true; ST.forEach((n, i) => tex(`img/w-${n}.webp`).then((t) => { tuiles[i].material.map = t; tuiles[i].material.needsUpdate = true; tuiles[i].userData.ok = true; sale = true; })); };

  /* taille */
  let W = 0, H = 0, mob = false, dpr = Math.min(devicePixelRatio || 1, 2);
  const taille = () => { const w = cv.clientWidth, h = cv.clientHeight; if (w === W && Math.abs(h - H) < 2) return; W = w; H = h; mob = W / H < 0.95; gl.setPixelRatio(dpr); gl.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); sale = true; mesure(); };
  new ResizeObserver(taille).observe(cv);

  /* poses de chaque passage : x, y, z (mm), lacet, tangage, roulis (degrés), couches levées, anneau */
  // format vertical : l'iPhone se cale dans l'espace laissé libre par les textes
  let B = [[0.2, 0.75], [0.2, 0.8], [0.25, 0.92], [0.25, 0.95]];
  const mesure = () => { if (!mob || !H) return; const b = (s) => $(s).getBoundingClientRect(), co = b(".colle"), st = b(".styles .texte"), ap = $$(".app-pas").map((e) => e.querySelector(".texte").offsetTop - e.offsetTop + e.querySelector(".texte").offsetHeight);
    B = [[$(".titre").offsetTop + $(".titre").offsetHeight + 14, $(".hero .looks").offsetTop - 12], [b(".couches h2").bottom - co.top + 26, b(".couches ul").top - co.top - 26], [st.height + 26, H - 40], [Math.max(...ap) + 22, H - 26]].map((x) => x.map((v) => v / H)); sale = true; };
  const cale = (i, o) => { const [a, b] = B[i], d = Math.max(158 / ((b - a) * 0.4525), (o.larg || 92) / (0.4525 * cam.aspect)); return { ...o, y: (0.5 - (a + b) / 2) * 0.4525 * d, z: 420 - d }; };
  const P = () => (mob ? [
    cale(0, { x: 0, yaw: -14, pit: 3, rol: 2, lift: 0, ring: 0 }),
    cale(1, { x: 8, yaw: -42, pit: 16, rol: 6, lift: 1, ring: 0, larg: 150 }),
    cale(2, { x: 0, yaw: 12, pit: 5, rol: 0, lift: 0, ring: 1, larg: 150 }),
    cale(3, { x: 0, yaw: 16, pit: 3, rol: -2, lift: 0, ring: 0 }),
  ] : [
    { x: 0, y: -4, z: 0, yaw: -17, pit: 4, rol: 3, lift: 0, ring: 0 },
    { x: 62, y: 0, z: -40, yaw: -46, pit: 17, rol: 7, lift: 1, ring: 0 },
    { x: 0, y: -23, z: -125, yaw: 14, pit: 6, rol: 0, lift: 0, ring: 1 },
    { x: 66, y: 0, z: 0, yaw: -24, pit: 3, rol: 3, lift: 0, ring: 0 },
  ]);

  /* défilement : position continue entre les passages */
  document.fonts?.ready.then(() => mesure());
  const scenes = $$(".pas"), etapes = $$(".app-pas"); let cible = 0, pos = 0, frac = 0, app = -1, visible = true, sale = true;
  const lit = () => {
    const h = innerHeight, r = scenes.map((s) => s.getBoundingClientRect()); let p = 0;
    for (let i = 1; i < r.length; i++) p += lisse(clamp((h * 0.95 - r[i].top) / (h * 0.9)));
    cible = p;
    frac = clamp((h - r[1].top - h * 0.75) / (r[1].height - h * 0.55)); // avancée des couches
    root.style.setProperty("--p", String(clamp(-r[0].top / (h * 0.75))));
    let a = -1; if (r[3].top < h * 0.45) etapes.forEach((e, i) => { if (e.getBoundingClientRect().top < h * 0.6) a = i; });
    if (r[2].top < h * 1.6) chargeAnneau();
    if (a !== app) { app = a; const k = a < 0 ? look : etapes[a].dataset.app; etapes.forEach((e, i) => e.classList.toggle("vu", i === a)); vers(k); teinte(k, mob ? 50 : 68, 55); if (a >= 0 && etapes[a + 1]) jeu(etapes[a + 1].dataset.app); }
    $$(".couche").forEach((e, i) => e.classList.toggle("vu", frac > i * 0.27 && cible > 0.6));
    sale = true;
  };
  addEventListener("scroll", lit, { passive: true }); addEventListener("resize", () => { taille(); lit(); });

  /* souris et glisser */
  let mx = 0, my = 0, sx = 0, sy = 0, prise = null, libre = 0, vit = 0;
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { mx = (e.clientX / innerWidth) * 2 - 1; my = (e.clientY / innerHeight) * 2 - 1; } if (prise !== null) { const d = e.clientX - prise; prise = e.clientX; libre += d * 0.55; vit = d * 0.55; } });
  cv.addEventListener("pointerdown", (e) => { prise = e.clientX; vit = 0; root.classList.add("tient"); });
  const lache = () => { if (prise === null) return; prise = null; root.classList.remove("tient"); };
  addEventListener("pointerup", lache); addEventListener("pointercancel", lache);

  /* image */
  let avant = 0, lent = 0, entree = calme ? 1 : 0, rot = 0; const L = [0, 0, 0];
  function image(t) {
    requestAnimationFrame(image); if (!visible || document.hidden || !montre) { avant = t; return; }
    const dt = Math.min(0.05, (t - avant) / 1000 || 0.016); avant = t; if (calme && !sale) return; sale = false;
    // appareil lent : on baisse la finesse plutôt que la fluidité
    if (dt > 0.03) { if (++lent > 30 && dpr > 1) { dpr = Math.max(1, dpr - 0.5); lent = 0; gl.setPixelRatio(dpr); gl.setSize(W, H, false); } } else lent = Math.max(0, lent - 0.5);
    const k = calme ? 1 : 1 - Math.exp(-dt * 7); pos += (cible - pos) * k; sx += (mx - sx) * k * 0.6; sy += (my - sy) * k * 0.6;
    entree = Math.min(1, entree + dt / 1.5); const en = 1 - Math.pow(1 - entree, 4);
    if (prise === null) { libre += vit; vit *= Math.exp(-dt * 3.2); const r = Math.round(libre / 360) * 360; libre += (r - libre) * (1 - Math.exp(-dt * (Math.abs(vit) < 1.5 ? 3.5 : 0.3))); }
    let ty = 0, tz = 0;
    if (tour) {
      if (window.__gel) tour.t = window.__gel; else tour.t += dt / 1.45; const p = clamp(tour.t), e = io(p); ty = 360 * e * sens; tz = -Math.sin(Math.PI * p) * 34;
      if (!tour.fait && p >= 0.5) { tour.fait = true; pose_(tour.k, tour.ts); montre = tour.k; saut = 1; }
      metal.copy(metalA).lerp(metalB, lisse(clamp((p - 0.12) / 0.6))); tel.corps(metal);
      if (p >= 1) { tour = null; ty = 0; if (voulu !== montre || pose3 !== cle(voulu)) vers(voulu); }
    } else saut = Math.max(0, saut - dt / 0.9);
    const Q = P(), i = Math.min(Q.length - 2, Math.floor(pos)), f = pos - i, A = Q[i], B = Q[i + 1], q = (n) => mix(A[n], B[n], f), flot = calme ? 0 : 1;
    pose.position.set(q("x"), q("y") + Math.sin(t / 1500) * 1.6 * flot - (1 - en) * 60, q("z") + tz);
    pose.rotation.set((q("pit") + sy * 5) * DEG, (q("yaw") + sx * 9 + Math.sin(t / 2300) * 2 * flot + ty + libre - (1 - en) * 200) * DEG, (q("rol") + Math.sin(t / 1900) * 0.7 * flot) * DEG);
    // couches : fond, icônes, widgets. Un petit rebond des widgets à la fin de chaque tour
    const lf = q("lift"), rebond = tour ? (tour.fait ? 1 : 0) : saut * saut;
    [0, mix(0.35, 1, clamp(frac * 3 - 0.7)) * 26, mix(0.35, 1, clamp(frac * 3)) * 56].forEach((z, n) => { L[n] = lf * z + rebond * [0, 3, 9][n]; const m = tel.couches[n]; m.position.z = tel.front + 0.14 + n * 0.02 + L[n]; m.renderOrder = L[n] > 1.2 ? 5 + n : 1 + n; });
    // anneau
    const rg = q("ring"); anneau.visible = rg > 0.02;
    if (anneau.visible) {
      rot += dt * 0.16 * flot; anneau.position.copy(pose.position); anneau.rotation.set(mob ? 0.3 : 0.2, 0, mob ? -0.1 : -0.12); const R = mix(30, mob ? 74 : 128, lisse(rg));
      tuiles.forEach((m, n) => { const a = m.userData.a + rot + pos * 1.5, s = Math.sin(a), c = Math.cos(a); m.position.set(s * R, Math.sin(a * 2 + n) * 5, c * R * (mob ? 1 : 0.8)); m.rotation.set(0, s * 0.55, 0); m.scale.setScalar((mob ? 1.05 : 1.35) * lisse(clamp(rg * 1.6 - (n % 5) * 0.12))); m.material.opacity = m.userData.ok ? clamp(rg * 1.8 - 0.3) : 0; m.renderOrder = c > 0 ? 8 : 0; });
    }
    gl.render(sc, cam);
  }
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; }, { rootMargin: "80px" }).observe(cv);

  /* choix du style */
  const choisit = (k, ev) => { if (k === look && app < 0 && montre === k) { vit += 26; return; } look = k; nomDuStyle(); const b = ev && ev.target.closest("label"), r = b && b.getBoundingClientRect(); teinte(k, r ? ((r.left + r.width / 2) / innerWidth) * 100 : 50, r ? ((r.top + r.height / 2) / innerHeight) * 100 : 50); vers(k); };
  $$(".looks input").forEach((r) => r.addEventListener("change", (e) => choisit(r.value, e)));
  $$("[data-lang]").forEach((b) => b.addEventListener("click", () => { mesure(); if (app >= 0) { voulu = null; vers(etapes[app].dataset.app); } }));
  taille(); jeu(look).then(async (ts) => { pose_(look, ts); montre = look; lit(); pos = cible; root.classList.add("pret"); requestAnimationFrame(image); setTimeout(() => Object.keys(LOOKS).forEach((k) => fichiers(k).forEach((u) => { new Image().src = u + V; })), 1500); }).catch(() => root.classList.remove("en3d"));
  if (/[?&]essai/.test(location.search)) window.__ardane = { etat: () => ({ pos, app, montre, tour: !!tour, dpr, lent, tri: gl.info.render.triangles, appels: gl.info.render.calls, tex: gl.info.memory.textures }) };
}

/* ---------- sans 3D : l'image change simplement ---------- */
function simple() { $$(".looks input").forEach((r) => r.addEventListener("change", () => { look = r.value; nomDuStyle(); $(".repli img").src = `img/home-${look}.webp`; teinte(look, 50, 60); })); }

let debut = ""; try { debut = localStorage.getItem("lang") || ""; } catch (e) {}
if (location.hash === "#en" || location.hash === "#fr") debut = location.hash.slice(1); else if (pageFr) debut = "fr"; else if (!debut) debut = (navigator.language || "en").toLowerCase().startsWith("fr") ? "fr" : "en";
$$("[data-lang]").forEach((b) => b.addEventListener("click", () => { lang(b.dataset.lang); if (location.protocol !== "file:") history.replaceState(null, "", (langue === "fr" ? "/fr/" : "/") + location.search); }));
lang(debut === "fr" ? "fr" : "en"); teinte(look, 50, 50);
if (gl) demarre(); else simple();
const ba = $(".anim"); if (ba && gl && calme) { ba.hidden = false; ba.addEventListener("click", () => { try { localStorage.setItem("anime", "1"); } catch (e) {} location.reload(); }); }

/* apparition des blocs du bas */
if (!calme && "IntersectionObserver" in window) { root.classList.add("anime"); const o = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("vu"); o.unobserve(e.target); } }), { threshold: 0.25 }); $$(".monte").forEach((e) => o.observe(e)); }
