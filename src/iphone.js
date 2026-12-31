// iPhone 3D d'Ardane (châssis métal, vitre 2.5D, dos et objectifs), repris du modèle des vidéos. Unités : millimètres.
import * as THREE from "three";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
export const PH = { w: 71.9, h: 150, d: 8.75, r: 12.6 }, SC = { w: 67.3, h: 67.3 * (2622 / 1206), r: 10.4 };
const squircle = (w, h, r, S = THREE.Shape) => {
  const s = new S(), x = w / 2, y = h / 2, k = 1.28 * r, c = 0.36 * r;
  s.moveTo(-x + k, -y); s.lineTo(x - k, -y); s.bezierCurveTo(x - c, -y, x, -y + c, x, -y + k);
  s.lineTo(x, y - k); s.bezierCurveTo(x, y - c, x - c, y, x - k, y);
  s.lineTo(-x + k, y); s.bezierCurveTo(-x + c, y, -x, y - c, -x, y - k);
  s.lineTo(-x, -y + k); s.bezierCurveTo(-x, -y + c, -x + c, -y, -x + k, -y); return s;
};
const slab = (w, h, r, d, b, seg, cs = 20) => {
  const g = new THREE.ExtrudeGeometry(squircle(w - 2 * b, h - 2 * b, r - b), { depth: Math.max(0.01, d - 2 * b), bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: seg, curveSegments: cs });
  g.translate(0, 0, -(d - 2 * b) / 2); return toCreasedNormals(g, 0.7);
};
export const panel = (w, h, r) => {
  const g = new THREE.ShapeGeometry(squircle(w, h, r), 28), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return g;
};
// images nettes : niveau de détail un peu plus fin que celui choisi par la carte graphique ; bords sans liseré (couleurs prémultipliées)
export const net = (m) => { m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "#ifdef USE_MAP\n diffuseColor *= texture2D( map, vMapUv, -0.65 );\n#endif"); }; return m; };
const FONDU = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
const basis = (l) => { const o = new THREE.Object3D(); o.position.set(...l.at); o.lookAt(0, 0, 0); if (l.roll) o.rotateZ(l.roll * Math.PI / 180); o.updateMatrixWorld(); const u = new THREE.Vector3(), v = new THREE.Vector3(), n = new THREE.Vector3(); o.matrixWorld.extractBasis(u, v, n); return { c: o.position.clone(), u, v, n, q: o.quaternion.clone() }; };
export const studio = (gl, lights, ambient = "#1b1b1e") => {
  const env = new THREE.Scene(); env.background = new THREE.Color(ambient);
  for (const l of lights) { const b = basis(l), m = new THREE.Mesh(new THREE.PlaneGeometry(2 * l.w, 2 * l.h), new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff").multiplyScalar(l.power * 3), side: THREE.DoubleSide })); m.position.copy(b.c); m.quaternion.copy(b.q); env.add(m); }
  const g = new THREE.PMREMGenerator(gl), t = g.fromScene(env, 0.02, 1, 6000); g.dispose(); return t.texture;
};
const VERT = `varying vec3 vW; varying vec3 vN; varying float vZ; void main(){ vZ=normal.z; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`;
const FRAG = `varying vec3 vW; varying vec3 vN; varying float vZ;
uniform vec3 lc[3], lu[3], lv[3], ln[3], ls[3]; uniform float lp[3];
void main(){
  vec3 N=normalize(vN), V=normalize(vW-cameraPosition), R=reflect(V,N);
  float nv=dot(-V,N), c=clamp(nv,0.,1.), F=.045+.955*pow(1.-c,4.4), col=.02;
  for(int i=0;i<3;i++){ float dn=dot(R,ln[i]); if(abs(dn)<1e-4) continue; float t=dot(lc[i]-vW,ln[i])/dn; if(t<=0.) continue;
    vec3 p=vW+R*t-lc[i]; vec2 q=vec2(abs(dot(p,lu[i]))/ls[i].x, abs(dot(p,lv[i]))/ls[i].y); float s=ls[i].z;
    col+=lp[i]*((1.-smoothstep(1.-s,1.+s,q.x))*(1.-smoothstep(1.-s,1.+s,q.y))+exp(-1.6*(max(q.x-1.,0.)+max(q.y-1.,0.)))*.045); }
  float bord=smoothstep(.985,.9995,vZ), r=max(0.,col*F*smoothstep(0.,.2,nv)-.0045)*bord;
  gl_FragColor=vec4(vec3(r), clamp(F*.35*bord+r*.7,0.,.95));
  #include <colorspace_fragment>
}`;
export function iphone(lights) {
  const root = new THREE.Group(), front = (PH.d - 1.1) / 2, back = -front;
  const metal = new THREE.MeshPhysicalMaterial({ color: "#5a1a22", metalness: 1, roughness: 0.32, clearcoat: 0.25, clearcoatRoughness: 0.3 });
  const dos = new THREE.MeshPhysicalMaterial({ color: "#5a1a22", metalness: 0.55, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.16 });
  for (const m of [metal, dos]) m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight *= smoothstep(0.0, 0.2, dot(normalize(vNormal), normalize(vViewPosition)));\n#include <opaque_fragment>"); };
  const noir = new THREE.MeshBasicMaterial({ color: "#020203" }), tranche = new THREE.MeshBasicMaterial({ color: "#0b0b0d", side: THREE.DoubleSide });
  const bs = lights.map(basis), v = (k) => ({ value: bs.map((b) => b[k]) });
  const vitre = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, premultipliedAlpha: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { lc: v("c"), lu: v("u"), lv: v("v"), ln: v("n"), ls: { value: lights.map((l) => new THREE.Vector3(l.w, l.h, l.soft || 0.1)) }, lp: { value: lights.map((l) => l.power) } } });
  const add = (g, m, x = 0, y = 0, z = 0, ro = 0, p = root) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.renderOrder = ro; p.add(o); return o; };
  add(slab(PH.w, PH.h, PH.r, PH.d - 1.1, 1.15, 8), metal);
  for (const [s, y, l] of [[-1, 45, 3.5], [-1, 30.5, 9], [-1, 16.5, 9], [1, 27, 14]]) { const b = add(new THREE.CapsuleGeometry(1.25, l, 6, 14), metal, s * (PH.w / 2 - 0.55), y, 0); b.scale.z = 0.9; }
  const verre = slab(PH.w - 1.5, PH.h - 1.5, PH.r - 0.75, 1.5, 0.72, 8);
  const tour = squircle(PH.w - 1.7, PH.h - 1.7, PH.r - 0.85); tour.holes.push(squircle(PH.w - 3.6, PH.h - 3.6, PH.r - 1.8, THREE.Path));
  add(new THREE.ExtrudeGeometry(tour, { depth: 1.05, bevelEnabled: false, curveSegments: 28 }), tranche, 0, 0, front - 0.05);
  add(panel(PH.w - 2.6, PH.h - 2.6, PH.r - 1.3), noir, 0, 0, front + 0.06);
  // écran : trois couches qui peuvent se soulever
  const ecran = panel(SC.w, SC.h, SC.r), couches = [0, 1, 2].map((i) => add(ecran, net(new THREE.MeshBasicMaterial({ toneMapped: false, transparent: i > 0, depthWrite: i === 0, ...(i ? FONDU : {}) })), 0, 0, front + 0.14 + i * 0.02, 1 + i));
  const glace = add(verre, vitre, 0, 0, front + 0.62, 4);
  // dos : panneau de verre, plateau et objectifs
  const pan = add(slab(PH.w - 5, PH.h - 5, PH.r - 2.5, 1, 0.45, 5), dos, 0, 0, back - 0.05);
  const plat = add(slab(PH.w - 7, 37, 10.5, 3.2, 1.1, 6), metal, 0, PH.h / 2 - 23, back - 1.3);
  const bague = new THREE.TorusGeometry(7.1, 0.75, 14, 56), fut = new THREE.CylinderGeometry(7.1, 7.1, 2.2, 56), disque = new THREE.CircleGeometry(6.6, 56), iris = new THREE.CircleGeometry(3, 40), pt = new THREE.CircleGeometry(0.9, 20);
  const lent = new THREE.MeshPhysicalMaterial({ color: "#050609", metalness: 0.2, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.02 }), irisM = new THREE.MeshPhysicalMaterial({ color: "#141a38", metalness: 0.7, roughness: 0.12, clearcoat: 1 }), refl = new THREE.MeshBasicMaterial({ color: "#8fa3d8", transparent: true, opacity: 0.5 });
  for (const [x, y] of [[22, 9], [22, -8.6], [5.6, 0.2]]) { const g = new THREE.Group(); g.position.set(x, y + PH.h / 2 - 23, back - 3.6); g.rotation.y = Math.PI; root.add(g); const f = add(fut, metal, 0, 0, -0.6, 0, g); f.rotation.x = Math.PI / 2; add(bague, metal, 0, 0, 0.5, 0, g); add(disque, lent, 0, 0, 0.62, 0, g); add(iris, irisM, 0, 0, 0.66, 0, g); add(pt, refl, -1.5, 1.6, 0.7, 0, g); }
  const fl = add(new THREE.CircleGeometry(2.7, 32), new THREE.MeshStandardMaterial({ color: "#fff3dc", emissive: "#fff0d6", emissiveIntensity: 0.35, roughness: 0.5 }), -20, PH.h / 2 - 15, back - 2.95); fl.rotation.y = Math.PI;
  // logo Ardane au dos
  const A = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => s[i ? "lineTo" : "moveTo"]((x - 50) * 0.24, (52 - y) * 0.24)); return s; };
  const logo = add(new THREE.ShapeGeometry([A([[47.5, 19.3], [47.5, 55.4], [34, 86], [16, 86]]), A([[52.5, 19.3], [84, 86], [66, 86], [52.5, 55.4]])]), new THREE.MeshPhysicalMaterial({ color: "#ffffff", metalness: 1, roughness: 0.18 }), 0, -4, back - 0.62); logo.rotation.y = Math.PI;
  return { root, couches, glace, metal, dos, front, corps: (c) => { metal.color.copy(c); dos.color.copy(c).multiplyScalar(0.8); }, meubles: [pan, plat] };
}
