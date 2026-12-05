// Armas v12 "Rambla: Zona Cero": arsenal de fuego reconstruido con modelado procedural de verdad.
// Perfiles laterales con esquinas redondeadas (Shape con filetes) extruidos y biselados, piezas de torno (Lathe) para cañones, bocas,
// tambores y miras telescópicas, cápsulas para los dedos, y el mismo atlas/material de armas-modelos.js (ampliado en v12 con
// parkerizado, polímero granulado, nogal cuadrillado, anodizado, pavonado, FDE y lente) para que las skins sigan andando y cada arma
// siga siendo 3-6 draw calls. Convención: metros reales, origen en la empuñadura, el caño hacia -Z, userData.punta en la boca.
// Piezas animables (con name): corredera, cerrojo, manija, cargador, tambor, martillo, bomba, canos, cartucho, garrafa, bolsa, manoIzq.
import * as THREE from 'https://esm.sh/three@0.160.0';
import { HERR, materialArmas } from './armas-modelos.js';
const { enCelda, REG: R, caja, cil, esfera, aro, hornear, pieza, malla, uvLargo, uvCaja2 } = HERR;
const PI = Math.PI;
// uv por proyección de caja (cada triángulo elige el plano según su normal): las extrusiones dejan de estirar la textura en los costados y biseles
function uvCajaTri(geo, reg) {
  const P = geo.attributes.position, uv = geo.attributes.uv; geo.computeBoundingBox(); const bb = geo.boundingBox, mn = bb.min, ex = bb.getSize(new THREE.Vector3());
  const veta = reg === R.madera || reg === R.maderaCl || reg === R.nogal, ou = HERR.rnd(), ov = HERR.rnd(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), n = new THREE.Vector3();
  const sc = a => Math.max(ex.getComponent(a), 0.004), D = 2.1; // D: densidad (la celda cubre ~20 cm)
  for (let i = 0; i < P.count; i += 3) {
    A.fromBufferAttribute(P, i); B.fromBufferAttribute(P, i + 1); C.fromBufferAttribute(P, i + 2); n.subVectors(C, B).cross(A.clone().sub(B)); const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    let [a, b] = ax >= ay && ax >= az ? [2, 1] : ay >= az ? [2, 0] : [0, 1]; if (veta && a === 2) [a, b] = [b, a]; // madera: la veta a lo largo del arma
    for (let k = 0; k < 3; k++) { const v = [A, B, C][k]; const [x, y] = enCelda((v.getComponent(a) - mn.getComponent(a)) / sc(a), (v.getComponent(b) - mn.getComponent(b)) / sc(b), reg, sc(a) * D, sc(b) * D, ou, ov); uv.setXY(i + k, x, y); }
  }
}

// ------------------------------------------------------------ herramientas v12 ------------------------------------------------------------
// contorno [z, y, radio?] → Shape (x = -z) con filetes en cada vértice
function contorno(pts, r0, P = THREE.Shape) {
  const sh = new P(), n = pts.length, v = pts.map(p => new THREE.Vector2(-p[0], p[1]));
  for (let i = 0; i < n; i++) {
    const V = v[i], A = v[(i + n - 1) % n], B = v[(i + 1) % n], r = pts[i][2] !== undefined ? pts[i][2] : r0;
    const da = V.distanceTo(A), db = V.distanceTo(B), ra = Math.min(r, da * 0.45), rb = Math.min(r, db * 0.45);
    const p1 = V.clone().add(A.clone().sub(V).multiplyScalar(ra / (da || 1))), p2 = V.clone().add(B.clone().sub(V).multiplyScalar(rb / (db || 1)));
    if (i === 0) sh.moveTo(p1.x, p1.y); else sh.lineTo(p1.x, p1.y);
    if (r > 0) sh.quadraticCurveTo(V.x, V.y, p2.x, p2.y); else sh.lineTo(p2.x, p2.y);
  }
  sh.closePath(); return sh;
}
// perfil lateral (z, y) suavizado, extruido a lo ancho (x) y centrado en x0
function perf(reg, pts, ancho, r = 0.004, bisel = 0.0016, agujeros = [], x0 = 0) {
  const sh = contorno(pts, r); for (const a of agujeros) sh.holes.push(contorno(a, r * 0.8, THREE.Path));
  const b = Math.min(bisel, ancho * 0.3);
  let g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.0004, ancho - b * 2), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 5 });
  g.translate(0, 0, -ancho / 2 + b); g.rotateY(PI / 2); uvCajaTri(g.index ? (g = g.toNonIndexed()) : g, reg); const m = malla(g, x0, 0, 0); return m;
}
// sección (x, y) suavizada extruida a lo largo de -Z desde z0
function secc(reg, pts, largo, z0, r = 0.003, bisel = 0.0015) {
  const sh = contorno(pts.map(p => [-p[0], p[1], p[2]]), r), b = Math.min(bisel, largo * 0.2);
  let g = new THREE.ExtrudeGeometry(sh, { depth: largo - b * 2, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 5 });
  g.translate(0, 0, z0 - largo + b); if (g.index) g = g.toNonIndexed(); uvCajaTri(g, reg); return malla(g, 0, 0, 0);
}
// pieza de torno a lo largo de Z: pts = [[radio, z], ...] (z creciente hacia atrás), en (x, y)
function torno(reg, pts, x = 0, y = 0, seg = 18, fase = 0) {
  const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(0.0001, p[0]), -p[1])), seg, fase);
  g.rotateX(-PI / 2); let rm = 0; for (const p of pts) rm = Math.max(rm, p[0]);
  uvLargo(g, reg, PI * 2 * rm, Math.abs(pts[pts.length - 1][1] - pts[0][1]) + 0.01); return malla(g, x, y, 0);
}
// caja con esquinas redondeadas (perfil en z-y)
function bloque(reg, w, h, d, r, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = perf(reg, [[d / 2, -h / 2], [-d / 2, -h / 2], [-d / 2, h / 2], [d / 2, h / 2]], w, r, Math.min(r, w * 0.3));
  const g = new THREE.Group(); g.add(m); g.position.set(x, y, z); g.rotation.set(rx, ry, rz); return g;
}
// cápsula entre dos puntos (dedos, varillas, resortes)
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0);
function capsula(reg, a, b, r, seg = 8) {
  _a.set(...a); _b.set(...b); const L = Math.max(0.0001, _a.distanceTo(_b));
  const g = new THREE.CapsuleGeometry(r, L, 2, seg); uvLargo(g, reg, PI * 2 * r, L + r * 2);
  const m = malla(g, (_a.x + _b.x) / 2, (_a.y + _b.y) / 2, (_a.z + _b.z) / 2);
  _q.setFromUnitVectors(_up, _b.clone().sub(_a).normalize()); m.quaternion.copy(_q); return m;
}
function cadena(g, reg, pts, radios, seg = 7) { for (let i = 0; i < pts.length - 1; i++) g.add(capsula(reg, pts[i], pts[i + 1], radios[Math.min(i, radios.length - 1)], seg)); }
// ranuras / estrías: tiras finas y oscuras apenas hundidas en una cara
function estrias(g, n, x, y, z0, paso, h, ancho = 0.0012, prof = 0.0016, inclin = 0, reg = R.cinta) { for (let k = 0; k < n; k++) g.add(caja(reg, prof, h, ancho, x, y, z0 + k * paso, inclin, 0, 0)); }
// punto de mira (luminoso: hueso)
const punto = (x, y, z, r = 0.0016) => esfera(R.hueso, r, x, y, z, 1, 1, 1, 6);
// tornillo / remache visto de costado
const tornillo = (x, y, z, r = 0.0026, reg = R.acero) => cil(reg, r, r, 0.0016, x, y, z, 0, 0, PI / 2, 8);

// ------------------------------------------------------------ manos ------------------------------------------------------------
// Mano derecha en una empuñadura: marco local con el eje de la empuñadura en -Y, el frente en -Z y el costado derecho en +X.
// Guantes de dedos cortos (palma y primera falange en goma), dedos en piel, manga de campera hasta la cámara.
function manoDer(g, { x = 0, y = 0, z = 0, incl = 0.3, ancho = 0.015, frente = 0.022, gatillo = [0.004, -0.004, -0.05], manga = [0.17, -0.34, 0.62] } = {}) {
  const h = new THREE.Group(); h.position.set(x, y, z); h.rotation.x = -incl; g.add(h);
  const w = ancho + 0.006, f = frente + 0.006;
  h.add(bloque(R.guante, 0.022, 0.08, 0.05, 0.012, w + 0.004, -0.04, 0.012)); // palma y dorso (del lado derecho y la espalda)
  h.add(bloque(R.guante, 0.03, 0.03, 0.02, 0.009, 0.004, -0.008, 0.03)); // la membrana entre pulgar e índice, sobre el lomo
  for (let k = 0; k < 3; k++) { // mayor, anular y meñique envolviendo el frente
    const yy = -0.026 - k * 0.019, s = k === 2 ? 0.86 : 1;
    cadena(h, R.guante, [[w + 0.002, yy, -0.004], [w * 0.75, yy, -f + 0.002], [-0.002, yy - 0.002, -f - 0.001], [-w * 0.8, yy - 0.002, -f * 0.55]], [0.0094 * s, 0.0088 * s, 0.0078 * s]);
    h.add(esfera(R.guante, 0.0098 * s, w + 0.003, yy, -0.004, 1, 1, 1, 7));
  }
  cadena(h, R.guante, [[w + 0.002, -0.006, -0.006], [w * 0.7, -0.008, -f - 0.006], gatillo], [0.0092, 0.0084]); // índice al gatillo
  h.add(esfera(R.guante, 0.0098, w + 0.003, -0.006, -0.006, 1, 1, 1, 7));
  cadena(h, R.guante, [[0.008, -0.004, 0.034], [-w - 0.002, 0.004, 0.012], [-w - 0.004, 0.002, -0.016]], [0.0108, 0.0094]); // pulgar por el costado izquierdo
  const mu = [w + 0.006, -0.06, 0.04];
  h.add(capsula(R.piel, [w + 0.002, -0.05, 0.03], mu, 0.022, 10)); // muñeca
  const mg = new THREE.Group(); g.add(mg); // manga en coordenadas del arma: va hacia la cámara
  const p0 = new THREE.Vector3(...mu).applyEuler(h.rotation).add(h.position);
  mg.add(capsula(R.manga, [p0.x, p0.y, p0.z + 0.02], manga, 0.042, 12), capsula(R.manga, [p0.x, p0.y - 0.003, p0.z + 0.012], [p0.x + 0.004, p0.y - 0.006, p0.z + 0.04], 0.047, 12));
  return h;
}
// Mano izquierda bajo un guardamanos de eje Z (radio rg, a la altura y): palma abajo, dedos por el lado derecho, pulgar por el izquierdo.
function manoIzqGuard(destino, { y = 0, z = -0.25, rg = 0.024, manga = [-0.4, -0.32, 0.5], pieza: nom = 'manoIzq' } = {}) {
  const p = nom ? pieza(nom, 0, y, z) : new THREE.Group(); if (!nom) p.position.set(0, y, z); destino.add(p);
  p.add(bloque(R.guante, 0.05, 0.022, 0.07, 0.01, -0.006, -rg - 0.012, 0.0));
  for (let k = 0; k < 4; k++) { const zz = -0.026 + k * 0.018, s = k === 3 ? 0.85 : 1;
    cadena(p, R.guante, [[0.016, -rg - 0.008, zz], [rg + 0.004, -rg * 0.4, zz - 0.002], [rg * 0.8, rg * 0.45, zz - 0.004]], [0.0092 * s, 0.0082 * s]); }
  cadena(p, R.guante, [[-0.024, -rg - 0.006, 0.02], [-rg - 0.006, -rg * 0.2, -0.004], [-rg * 0.8, rg * 0.35, -0.03]], [0.0105, 0.009]);
  p.add(capsula(R.piel, [-0.022, -rg - 0.014, 0.03], [-0.04, -rg - 0.03, 0.07], 0.021, 10));
  p.add(capsula(R.manga, [-0.042, -rg - 0.034, 0.08], [manga[0], manga[1] - y, manga[2] - z], 0.041, 12), capsula(R.manga, [-0.04, -rg - 0.03, 0.074], [-0.05, -rg - 0.04, 0.1], 0.046, 12));
  return p;
}
// Mano izquierda de apoyo en una pistola (agarre de dos manos, pulgares adelante)
function manoIzqPistola(g, { y = -0.05, z = 0.0, incl = 0.3 } = {}) {
  const p = pieza('manoIzq', -0.004, y, z); p.rotation.x = -incl; g.add(p);
  p.add(bloque(R.guante, 0.024, 0.07, 0.05, 0.012, -0.034, -0.004, 0.006));
  for (let k = 0; k < 4; k++) { const yy = 0.012 - k * 0.018, s = k === 3 ? 0.85 : 1;
    cadena(p, R.guante, [[-0.036, yy, -0.016], [-0.02, yy, -0.04], [0.008, yy - 0.002, -0.044], [0.026, yy - 0.003, -0.03]], [0.0094 * s, 0.0088 * s, 0.008 * s]); }
  cadena(p, R.guante, [[-0.03, 0.03, 0.0], [-0.024, 0.044, -0.03], [-0.022, 0.046, -0.06]], [0.0108, 0.0094]);
  p.add(capsula(R.piel, [-0.04, -0.03, 0.02], [-0.06, -0.05, 0.05], 0.021, 10));
  p.add(capsula(R.manga, [-0.06, -0.052, 0.06], [-0.3, -0.26, 0.56], 0.041, 12), capsula(R.manga, [-0.058, -0.05, 0.052], [-0.07, -0.06, 0.078], 0.046, 12));
  return p;
}

// cartucho de escopeta (vaina roja con culote de latón) a lo largo de Z
function cartucho(g, x, y, z, eje = 'z') { const c = new THREE.Group(); c.position.set(x, y, z);
  c.add(torno(R.rojo, [[0.0, -0.034], [0.0098, -0.034], [0.0102, -0.03], [0.0102, 0.0], [0.0, 0.0]], 0, 0, 12), torno(R.laton, [[0.0, -0.004], [0.0104, -0.004], [0.0112, 0.0], [0.0112, 0.004], [0.0, 0.004]], 0, 0, 12));
  if (eje === 'y') c.rotation.x = PI / 2; g.add(c); return c; }
// bala con vaina de latón (para cargadores abiertos y el tambor)
function bala(g, x, y, z, r = 0.0046, L = 0.03) { g.add(torno(R.laton, [[0.0001, -L], [r * 0.5, -L + 0.002], [r * 0.95, -L * 0.62], [r, -L * 0.55], [r, 0], [0.0001, 0]], x, y, 10)); g.children[g.children.length - 1].position.z = z; }

// ------------------------------------------------------------ modelos ------------------------------------------------------------
const MOD = {};
// 1) PISTOLA "Tala 9": armazón de polímero granulado, corredera parkerizada con estrías, miras de tres puntos, riel, cargador con base
MOD.pistola = (g, cm, u) => {
  const bo = 0.038; // altura del eje del caño
  // armazón: guardapolvo con riel, guardamonte cuadrado al frente, empuñadura inclinada 18°, cola de castor y brocal
  g.add(perf(R.grano, [[-0.152, 0.024, 0.002], [-0.152, 0.007, 0.004], [-0.078, 0.003, 0.004], [-0.072, -0.001, 0.003], [-0.07, -0.031, 0.006], [-0.064, -0.037, 0.006], [-0.02, -0.038, 0.008], [-0.004, -0.028, 0.01],
    [0.008, -0.058, 0.012], [0.02, -0.098, 0.006], [0.018, -0.104, 0.002], [0.064, -0.106, 0.002], [0.062, -0.1, 0.006], [0.05, -0.05, 0.02], [0.044, -0.012, 0.01], [0.06, 0.006, 0.006], [0.054, 0.016, 0.004], [0.036, 0.024, 0.003]],
    0.029, 0.004, 0.0022, [[[-0.063, -0.007], [-0.061, -0.029, 0.005], [-0.024, -0.031, 0.006], [-0.009, -0.022, 0.006], [-0.008, -0.006], [-0.02, -0.003]]]));
  for (const s of [-1, 1]) { g.add(perf(R.gomaN, [[0.01, -0.052], [0.02, -0.094], [0.056, -0.096], [0.048, -0.05], [0.042, -0.02], [0.018, -0.02]], 0.0012, 0.006, 0.0004, [], s * 0.0148)); } // paneles punteados
  for (let k = 0; k < 3; k++) g.add(caja(R.cinta, 0.022, 0.0026, 0.007, 0, 0.003, -0.13 + k * 0.016)); // ranuras del riel
  g.add(perf(R.parker, [[-0.008, 0.004], [-0.004, 0.002], [0.006, 0.006], [0.004, 0.009]], 0.003, 0.001, 0.0005, [], 0.0158)); // palanca de desarme
  g.add(perf(R.parker, [[-0.03, 0.02], [0.0, 0.019], [0.004, 0.023], [-0.03, 0.023]], 0.0026, 0.001, 0.0005, [], -0.0158)); // retén de corredera (izq)
  g.add(caja(R.acero, 0.0045, 0.012, 0.012, 0.0134, -0.014, 0.0)); // botón del cargador
  // gatillo curvo con aleta de seguro
  g.add(aro(R.acero, 0.016, 0.0024, 0, -0.021, -0.028, 0, PI / 2, PI * 0.62, PI * 0.42, 10), caja(R.parker, 0.0012, 0.008, 0.002, 0, -0.016, -0.036));
  // corredera (pieza): perfil con nariz biselada, ventana de expulsión, estrías de atrás y de adelante, miras y caño asomado
  const c = pieza('corredera', 0, 0, 0); g.add(c);
  c.add(perf(R.parker, [[-0.156, 0.022, 0.002], [-0.158, 0.046, 0.004], [-0.15, 0.054, 0.003], [0.038, 0.054, 0.003], [0.042, 0.048, 0.003], [0.04, 0.022, 0.002]], 0.0262, 0.003, 0.0022));
  c.add(perf(R.grabado, [[-0.12, 0.028], [-0.12, 0.04], [-0.06, 0.04], [-0.06, 0.028]], 0.0008, 0.001, 0.0002, [], 0.0136));
  estrias(c, 8, 0.0134, 0.038, 0.004, 0.0042, 0.024, 0.0014, 0.0012, 0.12); estrias(c, 8, -0.0134, 0.038, 0.004, 0.0042, 0.024, 0.0014, 0.0012, 0.12);
  estrias(c, 4, 0.0134, 0.04, -0.142, 0.0042, 0.02, 0.0014, 0.0012, 0.12); estrias(c, 4, -0.0134, 0.04, -0.142, 0.0042, 0.02, 0.0014, 0.0012, 0.12);
  c.add(caja(R.cinta, 0.002, 0.012, 0.04, 0.0128, 0.046, -0.03), caja(R.laton, 0.012, 0.006, 0.036, 0.004, 0.0505, -0.03)); // ventana y recámara de latón
  c.add(torno(R.acero, [[0.0, -0.159], [0.0068, -0.159], [0.0068, -0.15], [0.0, -0.15]], 0, bo, 14), torno(R.cinta, [[0.0, -0.1595], [0.0045, -0.1595], [0.0045, -0.158], [0.0, -0.158]], 0, bo, 12));
  c.add(perf(R.parker, [[0.018, 0.054], [0.03, 0.054], [0.032, 0.064], [0.016, 0.062]], 0.018, 0.0016, 0.0008, [], 0)); // alza en cola de milano
  c.add(caja(R.cinta, 0.004, 0.006, 0.014, 0, 0.0625, 0.024), punto(0.005, 0.061, 0.0175), punto(-0.005, 0.061, 0.0175));
  c.add(perf(R.parker, [[-0.146, 0.054], [-0.138, 0.054], [-0.139, 0.063], [-0.145, 0.063]], 0.0034, 0.0012, 0.0005, [], 0), punto(0, 0.061, -0.1465));
  // cargador (pieza): cuerpo de chapa con ventanas de testigo, cartucho asomado y base que sobresale; sale a lo largo de la empuñadura
  const car = pieza('cargador', 0, -0.104, 0.041); car.rotation.x = -0.31; g.add(car);
  car.add(perf(R.pavon, [[-0.015, 0.0], [-0.015, 0.1], [0.014, 0.1], [0.014, 0.0]], 0.022, 0.002, 0.001));
  for (let k = 0; k < 4; k++) car.add(cil(R.cinta, 0.0018, 0.0018, 0.0012, 0.0112, 0.02 + k * 0.016, 0.006, 0, 0, PI / 2, 6));
  car.add(perf(R.grano, [[-0.019, -0.008, 0.003], [-0.018, 0.002], [0.017, 0.002], [0.02, -0.008, 0.003]], 0.027, 0.003, 0.0015));
  bala(car, 0, 0.104, -0.006, 0.0045, 0.019);
  if (cm) { manoDer(g, { y: -0.002, z: 0.026, incl: 0.31, ancho: 0.0145, frente: 0.024, gatillo: [0.002, -0.006, -0.054] }); manoIzqPistola(g, { y: -0.055, z: 0.022, incl: 0.31 }); }
  u.punta.set(0, bo, -0.17); u.adsY = 0.0625; u.vista = { x: -0.05, y: 0.025, z: 0.1, rx: 0, ry: 0.28, rz: -0.04, esc: 1.15 }; u.casq = [0.012, 0.05, -0.03]; u.recargaMano = [0.0, -0.13, 0.05];
};
// 2) REVÓLVER .38 de caño corto: armazón pavonado con puente, tambor estriado de 6, martillo con espuela, cachas de nogal con medalla
MOD.revolver = (g, cm, u) => {
  const bo = 0.044, ty = bo - 0.0128;
  g.add(perf(R.pavon, [[0.03, 0.058, 0.006], [0.038, 0.05, 0.006], [0.036, 0.02, 0.008], [0.022, 0.004, 0.004], [-0.004, 0.002, 0.003], [-0.012, -0.02, 0.006], [-0.034, -0.022, 0.006], [-0.05, 0.004, 0.004],
    [-0.054, 0.022, 0.003], [-0.066, 0.026, 0.002], [-0.066, 0.058, 0.004], [-0.056, 0.061, 0.003]], 0.026, 0.004, 0.002,
    [[[0.018, 0.054], [0.022, 0.024, 0.004], [-0.026, 0.022, 0.004], [-0.03, 0.054]], [[-0.03, -0.004], [-0.014, -0.004, 0.004], [-0.01, -0.016, 0.004], [-0.03, -0.017, 0.004]]]));
  g.add(caja(R.cinta, 0.004, 0.0016, 0.07, 0, 0.0612, -0.01)); // canal de la mira en el puente
  // caño con tapa del extractor y rampa de mira
  g.add(torno(R.pavon, [[0.0, -0.13], [0.0074, -0.13], [0.0086, -0.127], [0.0086, -0.066], [0.0102, -0.062], [0.0102, -0.055], [0.0, -0.055]], 0, bo, 18));
  g.add(torno(R.cinta, [[0.0, -0.1305], [0.0046, -0.1305], [0.0046, -0.128], [0.0, -0.128]], 0, bo, 12));
  g.add(perf(R.pavon, [[-0.126, bo - 0.006], [-0.126, bo - 0.024, 0.006], [-0.066, bo - 0.026, 0.003], [-0.058, bo - 0.012], [-0.058, bo - 0.004]], 0.014, 0.004, 0.0015));
  g.add(perf(R.pavon, [[-0.124, bo + 0.006], [-0.118, bo + 0.017, 0.002], [-0.106, bo + 0.017], [-0.098, bo + 0.008]], 0.004, 0.002, 0.0008));
  g.add(perf(R.rojo, [[-0.112, bo + 0.012], [-0.108, bo + 0.016], [-0.104, bo + 0.016], [-0.104, bo + 0.012]], 0.0042, 0.0005, 0.0003)); // inserto rojo
  g.add(torno(R.acero, [[0.0, -0.125], [0.0026, -0.125], [0.0026, -0.064], [0.0, -0.064]], 0, ty - 0.014, 10)); // varilla del extractor
  // tambor (pieza): cuerpo torneado con chaflanes, 6 estrías, recámaras y culotes de latón, estrella del extractor
  const t = pieza('tambor', 0, ty, 0); g.add(t);
  t.add(torno(R.pavon, [[0.004, -0.025], [0.0158, -0.025], [0.0188, -0.022], [0.0188, 0.017], [0.0168, 0.0195], [0.004, 0.0195]], 0, 0, 24));
  for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2 + PI / 6, ax = Math.cos(a), ay = Math.sin(a);
    t.add(capsula(R.cinta, [ax * 0.0186, ay * 0.0186, -0.016], [ax * 0.0186, ay * 0.0186, 0.008], 0.0032, 6));
    const b = a - PI / 6; t.add(torno(R.cinta, [[0.0, -0.0252], [0.0042, -0.0252], [0.0042, -0.024], [0.0, -0.024]], Math.cos(b) * 0.0128, Math.sin(b) * 0.0128, 10));
    t.add(torno(R.laton, [[0.0, 0.0195], [0.0052, 0.0195], [0.0052, 0.0212], [0.0, 0.0212]], Math.cos(b) * 0.0128, Math.sin(b) * 0.0128, 10)); }
  t.add(torno(R.acero, [[0.0, -0.03], [0.0036, -0.03], [0.0036, -0.024], [0.0, -0.024]], 0, 0, 10));
  // martillo (pieza) con espuela estriada; pivota en la cola del armazón
  const m = pieza('martillo', 0, 0.046, 0.03); g.add(m);
  m.add(perf(R.acero, [[0.0, -0.006], [-0.008, 0.004], [-0.004, 0.02], [0.012, 0.024, 0.004], [0.016, 0.018], [0.006, 0.01], [0.006, -0.006]], 0.0065, 0.0016, 0.0008));
  estrias(m, 4, 0, 0.0232, 0.002, 0.003, 0.0016, 0.0012, 0.0068, 0, R.cinta);
  // gatillo y cachas de nogal cuadrillado con medallón
  g.add(aro(R.acero, 0.014, 0.0026, 0, -0.012, -0.018, 0, PI / 2, PI * 0.6, PI * 0.45, 10));
  g.add(perf(R.nogal, [[0.004, 0.004, 0.004], [0.0, -0.022, 0.008], [0.008, -0.056, 0.01], [0.016, -0.082, 0.008], [0.042, -0.086, 0.008], [0.046, -0.064, 0.01], [0.04, -0.028, 0.012], [0.038, 0.006, 0.008], [0.026, 0.012, 0.004]], 0.03, 0.006, 0.0035));
  for (const s of [-1, 1]) g.add(cil(R.laton, 0.0045, 0.0045, 0.0014, s * 0.0168, -0.034, 0.024, 0, 0, PI / 2, 12));
  g.add(tornillo(0.0168, -0.054, 0.028, 0.0018));
  if (cm) { manoDer(g, { y: 0.002, z: 0.022, incl: 0.2, ancho: 0.0165, frente: 0.022, gatillo: [0.002, -0.004, -0.046] }); manoIzqPistola(g, { y: -0.05, z: 0.02, incl: 0.2 }); }
  u.punta.set(0, bo, -0.135); u.adsY = 0.062; u.vista = { x: -0.05, y: 0.025, z: 0.1, rx: 0, ry: 0.28, rz: -0.04, esc: 1.15 }; u.recargaMano = [-0.03, -0.06, -0.02];
};
// 3) PISTOLA DE BENGALAS: polímero naranja nervado, caño de 26,5 mm que bascula, martillo exterior, guardamonte grande, anilla
MOD.bengalera = (g, cm, u) => {
  const bo = 0.045;
  g.add(perf(R.naranja, [[0.036, 0.03, 0.006], [0.044, 0.016, 0.006], [0.06, -0.09, 0.008], [0.058, -0.104, 0.006], [0.018, -0.104, 0.006], [0.006, -0.05, 0.012], [-0.002, -0.036, 0.008], [-0.068, -0.038, 0.012], [-0.074, -0.004, 0.006], [-0.07, 0.024, 0.004]], 0.03, 0.006, 0.003,
    [[[-0.064, -0.008], [-0.062, -0.03, 0.008], [-0.012, -0.032, 0.008], [-0.006, -0.012, 0.006], [-0.02, -0.006]]]));
  for (let k = 0; k < 6; k++) g.add(bloque(R.naranja, 0.032, 0.0045, 0.03, 0.002, 0, -0.04 - k * 0.011, 0.034 + k * 0.0026, -0.28)); // nervios de la empuñadura
  g.add(aro(R.acero, 0.008, 0.0016, 0, -0.108, 0.04, 0, 0, 0, PI * 2, 12)); // anilla para el cordón
  const ca = pieza('canos', 0, 0.026, -0.068); g.add(ca); // el caño bascula sobre el perno delantero
  ca.add(torno(R.naranja, [[0.0, -0.13], [0.0175, -0.13], [0.0195, -0.125], [0.0195, -0.11], [0.0178, -0.106], [0.0178, -0.03], [0.0196, -0.026], [0.0196, 0.096], [0.0, 0.096]].map(p => [p[0], p[1] - 0.02]), 0, bo - 0.026, 22));
  for (let k = 0; k < 7; k++) ca.add(torno(R.naranja, [[0.0, -0.034 - k * 0.011], [0.0203, -0.034 - k * 0.011], [0.0203, -0.029 - k * 0.011], [0.0, -0.029 - k * 0.011]], 0, bo - 0.026, 20));
  ca.add(torno(R.cinta, [[0.0, -0.1505], [0.0148, -0.1505], [0.0148, -0.14], [0.0, -0.14]], 0, bo - 0.026, 18));
  ca.add(perf(R.rojo, [[-0.1, bo - 0.026 - 0.004], [-0.1, bo - 0.026 + 0.004], [-0.06, bo - 0.026 + 0.004], [-0.06, bo - 0.026 - 0.004]], 0.0008, 0.001, 0.0002, [], 0.0203));
  ca.add(caja(R.naranja, 0.004, 0.006, 0.01, 0, bo - 0.026 + 0.022, -0.14)); // mira de lomo
  ca.add(cil(R.acero, 0.004, 0.004, 0.034, 0, -0.012, 0.004, 0, 0, PI / 2, 10)); // perno
  const m = pieza('martillo', 0, 0.044, 0.034); g.add(m);
  m.add(perf(R.acero, [[0.0, -0.006], [-0.006, 0.006], [0.004, 0.022, 0.003], [0.016, 0.022, 0.003], [0.012, 0.012], [0.006, -0.006]], 0.008, 0.002, 0.001)); estrias(m, 3, 0, 0.022, 0.006, 0.003, 0.0016, 0.0012, 0.0082, 0);
  g.add(aro(R.acero, 0.014, 0.0028, 0, -0.016, -0.03, 0, PI / 2, PI * 0.6, PI * 0.45, 10));
  if (cm) { manoDer(g, { y: 0.004, z: 0.03, incl: 0.3, ancho: 0.016, frente: 0.024, gatillo: [0.002, -0.006, -0.05] }); manoIzqPistola(g, { y: -0.055, z: 0.026, incl: 0.3 }); }
  u.punta.set(0, bo, -0.22); u.adsY = 0.072; u.vista = { x: -0.05, y: 0.02, z: 0.1, rx: 0, ry: 0.28, rz: -0.04, esc: 1.1 }; u.recargaMano = [0.0, 0.0, -0.12];
};
// 4) METRALLETA (subfusil compacto de chapa estampada): cajón con canal, cargador curvo, tubo de carga, mira de tambor, culata retráctil
MOD.metralleta = (g, cm, u) => {
  const bo = 0.052;
  g.add(secc(R.parker, [[-0.017, 0.03], [0.017, 0.03], [0.018, 0.052], [0.015, 0.066, 0.006], [0.008, 0.072, 0.006], [-0.008, 0.072, 0.006], [-0.015, 0.066, 0.006], [-0.018, 0.052]], 0.29, 0.08, 0.004, 0.002));
  for (const s of [-1, 1]) g.add(caja(R.cinta, 0.0014, 0.005, 0.22, s * 0.0182, 0.05, -0.04)); // canal estampado
  g.add(caja(R.cinta, 0.002, 0.016, 0.042, 0.018, 0.058, -0.035)); // ventana de expulsión
  g.add(torno(R.parker, [[0.0, -0.33], [0.011, -0.33], [0.011, -0.2], [0.0, -0.2]], 0, 0.074, 16)); // tubo de la manija
  g.add(perf(R.parker, [[-0.34, 0.074], [-0.34, 0.096, 0.004], [-0.326, 0.1, 0.004], [-0.31, 0.08]], 0.03, 0.004, 0.0015)); // base del guión
  g.add(aro(R.parker, 0.012, 0.0026, 0, 0.1, -0.33, 0, 0, 0, PI * 1.25, 14)); g.children[g.children.length - 1].rotation.set(0, PI / 2, -PI * 0.125); // capuchón
  g.add(caja(R.acero, 0.0024, 0.012, 0.0024, 0, 0.098, -0.33));
  g.add(cil(R.parker, 0.014, 0.014, 0.022, 0, 0.088, 0.055, 0, 0, PI / 2, 16), caja(R.parker, 0.02, 0.016, 0.03, 0, 0.076, 0.055)); // mira de tambor
  for (let k = 0; k < 4; k++) g.add(cil(R.cinta, 0.0026, 0.0026, 0.024, 0, 0.088 + Math.sin(k * PI / 2) * 0.01, 0.055 + Math.cos(k * PI / 2) * 0.01, 0, 0, PI / 2, 6));
  // guardamanos tropical de polímero con nervios de agarre
  g.add(perf(R.grano, [[-0.31, 0.06, 0.008], [-0.312, 0.03, 0.008], [-0.3, 0.018, 0.006], [-0.2, 0.014, 0.008], [-0.19, 0.03], [-0.19, 0.06]], 0.046, 0.006, 0.004));
  for (let k = 0; k < 5; k++) g.add(caja(R.cinta, 0.047, 0.002, 0.004, 0, 0.02, -0.215 - k * 0.019));
  // caño con traba de tres tetones y boca
  g.add(torno(R.parker, [[0.0, -0.385], [0.0074, -0.385], [0.0082, -0.38], [0.0082, -0.35], [0.011, -0.346], [0.011, -0.31], [0.0, -0.31]], 0, bo, 16));
  for (let k = 0; k < 3; k++) { const a = k / 3 * PI * 2 + PI / 2; g.add(caja(R.parker, 0.006, 0.006, 0.014, Math.cos(a) * 0.012, bo + Math.sin(a) * 0.012, -0.355)); }
  g.add(torno(R.cinta, [[0.0, -0.3855], [0.0046, -0.3855], [0.0046, -0.384], [0.0, -0.384]], 0, bo, 10));
  // armazón inferior: empuñadura con dedos, guardamonte, selector
  g.add(perf(R.grano, [[-0.062, 0.03, 0.003], [-0.058, 0.008, 0.006], [-0.054, -0.026, 0.008], [-0.02, -0.03, 0.006], [0.004, -0.024, 0.006], [0.01, -0.06, 0.006], [0.004, -0.066, 0.004], [0.012, -0.076, 0.004], [0.006, -0.084, 0.004],
    [0.016, -0.11, 0.006], [0.054, -0.114, 0.006], [0.048, -0.06, 0.012], [0.044, 0.004, 0.006], [0.06, 0.018], [0.06, 0.03]], 0.034, 0.004, 0.0022,
    [[[-0.05, 0.004], [-0.048, -0.02, 0.006], [-0.018, -0.022, 0.006], [-0.004, -0.012, 0.006], [-0.004, 0.004]]]));
  g.add(perf(R.acero, [[0.03, 0.018], [0.036, 0.024, 0.002], [0.05, 0.022, 0.002], [0.046, 0.014]], 0.0024, 0.001, 0.0005, [], 0.0186)); punto(0, 0, 0);
  g.add(cil(R.rojo, 0.0018, 0.0018, 0.001, 0.0186, 0.028, 0.03, 0, 0, PI / 2, 6), cil(R.hueso, 0.0018, 0.0018, 0.001, 0.0186, 0.03, 0.042, 0, 0, PI / 2, 6));
  g.add(aro(R.acero, 0.013, 0.0024, 0, -0.006, -0.022, 0, PI / 2, PI * 0.6, PI * 0.45, 10));
  // culata retráctil: dos varillas y cantonera de goma
  for (const s of [-1, 1]) g.add(torno(R.parker, [[0.0, 0.07], [0.0045, 0.07], [0.0045, 0.27], [0.0, 0.27]], s * 0.018, 0.04, 10));
  g.add(perf(R.gomaN, [[0.262, 0.064, 0.008], [0.282, 0.06, 0.008], [0.282, -0.03, 0.01], [0.262, -0.026, 0.006]], 0.05, 0.006, 0.004));
  g.add(aro(R.acero, 0.006, 0.0014, 0.0, 0.064, 0.29, PI / 2, 0, 0, PI * 2, 10));
  // cerrojo (pieza): frente del cerrojo visible en la ventana; manija (pieza) en el tubo
  const ce = pieza('cerrojo', 0, 0, 0); g.add(ce); ce.add(caja(R.acero, 0.003, 0.012, 0.03, 0.0172, 0.058, -0.035));
  const mj = pieza('manija', 0, 0, 0); g.add(mj); mj.add(cil(R.parker, 0.003, 0.003, 0.03, -0.024, 0.074, -0.29, 0, 0, PI / 2, 8), esfera(R.grano, 0.0058, -0.04, 0.074, -0.29, 1, 1, 1.4, 8));
  // cargador curvo con nervios
  const car = pieza('cargador', 0, 0.03, -0.11); g.add(car);
  const curva = []; for (let k = 0; k <= 8; k++) { const t = k / 8, a = t * 0.42; curva.push([-0.016 - Math.sin(a) * 0.17 * t * 0.6, -t * 0.175]); }
  const fr = curva.map(p => [p[0] - 0.003, p[1]]), at = curva.map(p => [p[0] + 0.034, p[1]]).reverse();
  car.add(perf(R.pavon, [...fr, ...at], 0.022, 0.003, 0.0012));
  for (let k = 2; k < 8; k += 2) car.add(caja(R.cinta, 0.0232, 0.0016, 0.03, 0, curva[k][1], curva[k][0] + 0.015, -0.2));
  car.add(bloque(R.pavon, 0.026, 0.008, 0.044, 0.003, 0, -0.178, curva[8][0] + 0.015, -0.22));
  bala(car, 0, 0.001, -0.004, 0.0042, 0.02);
  if (cm) { manoDer(g, { y: -0.004, z: 0.03, incl: 0.25, ancho: 0.016, frente: 0.022, gatillo: [0.002, -0.006, -0.05], manga: [0.17, -0.34, 0.62] }); manoIzqGuard(g, { y: 0.04, z: -0.255, rg: 0.024 }); }
  u.punta.set(0, bo, -0.39); u.adsY = 0.1; u.vista = { x: -0.05, y: 0.03, z: 0.06, rx: 0.1, ry: 0.18, rz: 0.03, esc: 1.05 }; u.casq = [0.02, 0.06, -0.035]; u.recargaMano = [0.0, -0.1, -0.11];
};
// 5) FUSIL FAL: cajón con tapa, asa de transporte, guardamanos con respiraderos, block de gases, orejas de guión, apagallamas de púas, culata de madera
MOD.fal = (g, cm, u) => {
  const bo = 0.058;
  g.add(perf(R.parker, [[-0.22, 0.032, 0.004], [-0.222, 0.07, 0.003], [0.12, 0.07, 0.003], [0.128, 0.06, 0.004], [0.13, 0.02, 0.004], [0.06, 0.014], [0.044, 0.0, 0.004], [-0.02, -0.004, 0.006], [-0.06, -0.01, 0.004], [-0.17, -0.012, 0.006], [-0.2, 0.012, 0.006]], 0.05, 0.004, 0.0022));
  g.add(perf(R.pavon, [[-0.2, 0.07], [-0.2, 0.086, 0.008], [-0.18, 0.09, 0.006], [0.1, 0.09, 0.008], [0.12, 0.082, 0.006], [0.12, 0.07]], 0.04, 0.008, 0.0025)); // tapa del cajón
  g.add(perf(R.grabado, [[-0.15, 0.022], [-0.15, 0.056], [-0.02, 0.056], [-0.02, 0.022]], 0.0008, 0.002, 0.0002, [], 0.0252));
  g.add(caja(R.cinta, 0.002, 0.024, 0.07, 0.0248, 0.055, -0.05)); // ventana de expulsión
  for (const p of [[0.08, 0.04], [-0.17, 0.05], [-0.1, 0.0]]) g.add(tornillo(0.0256, p[1], p[0], 0.003));
  g.add(perf(R.pavon, [[0.098, 0.09], [0.12, 0.09], [0.122, 0.116, 0.004], [0.112, 0.118], [0.1, 0.104]], 0.026, 0.003, 0.0012, [[[0.108, 0.1], [0.114, 0.1], [0.114, 0.11], [0.108, 0.11]]])); // alza de diópter
  // asa de transporte plegable
  g.add(cil(R.parker, 0.004, 0.004, 0.034, 0, 0.096, -0.12, 0, 0, PI / 2, 8)); g.add(aro(R.parker, 0.05, 0.0045, 0, 0.096, -0.07, 0, PI / 2, 0, PI, 12)); g.children[g.children.length - 1].rotation.set(0, PI / 2, PI);
  // guardamanos de madera con respiraderos (2 filas por lado)
  g.add(secc(R.madera, [[-0.026, 0.008], [0.026, 0.008], [0.03, 0.04, 0.008], [0.024, 0.074, 0.008], [-0.024, 0.074, 0.008], [-0.03, 0.04, 0.008]], 0.25, -0.222, 0.008, 0.003));
  for (let k = 0; k < 5; k++) for (const s of [-1, 1]) for (const yy of [0.03, 0.054]) g.add(bloque(R.cinta, 0.004, 0.009, 0.026, 0.003, s * 0.0292, yy, -0.25 - k * 0.042));
  g.add(torno(R.parker, [[0.0, -0.476], [0.031, -0.476], [0.033, -0.472], [0.033, -0.47], [0.0, -0.47]], 0, 0.042, 16));
  // block de gases, regulador, orejas y guión
  g.add(perf(R.parker, [[-0.53, bo - 0.02], [-0.53, bo + 0.034, 0.004], [-0.49, bo + 0.034, 0.004], [-0.476, bo + 0.01], [-0.476, bo - 0.02]], 0.034, 0.004, 0.002));
  g.add(cil(R.acero, 0.006, 0.006, 0.036, 0, bo + 0.02, -0.505, 0, 0, PI / 2, 10));
  for (const s of [-1, 1]) g.add(perf(R.parker, [[-0.53, bo + 0.034], [-0.525, bo + 0.07, 0.004], [-0.512, bo + 0.07, 0.004], [-0.506, bo + 0.034]], 0.004, 0.002, 0.001, [], s * 0.011));
  g.add(perf(R.acero, [[-0.522, bo + 0.034], [-0.52, bo + 0.062], [-0.515, bo + 0.062], [-0.513, bo + 0.034]], 0.004, 0.001, 0.0006));
  // caño y apagallamas de púas
  g.add(torno(R.pavon, [[0.0, -0.69], [0.0092, -0.69], [0.0098, -0.53], [0.0, -0.53]], 0, bo, 16));
  g.add(torno(R.parker, [[0.0, -0.765], [0.0118, -0.765], [0.0118, -0.756], [0.0128, -0.75], [0.0128, -0.7], [0.0112, -0.695], [0.0112, -0.685], [0.0, -0.685]], 0, bo, 18));
  for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2; g.add(caja(R.cinta, 0.0032, 0.003, 0.052, Math.cos(a) * 0.0122, bo + Math.sin(a) * 0.0122, -0.738, 0, 0, a)); }
  g.add(torno(R.cinta, [[0.0, -0.7655], [0.0075, -0.7655], [0.0075, -0.764], [0.0, -0.764]], 0, bo, 12));
  // empuñadura de polímero con dedos, guardamonte, selector, retén
  g.add(perf(R.grano, [[0.0, 0.0, 0.004], [0.012, -0.05, 0.008], [0.006, -0.06], [0.016, -0.072], [0.01, -0.082], [0.022, -0.12, 0.006], [0.06, -0.124, 0.006], [0.054, -0.07, 0.012], [0.048, 0.0, 0.004]], 0.034, 0.005, 0.0025));
  g.add(perf(R.parker, [[-0.07, -0.008], [-0.068, -0.03, 0.008], [-0.012, -0.034, 0.008], [0.004, -0.024, 0.006], [0.004, -0.006]], 0.024, 0.004, 0.0015, [[[-0.062, -0.012], [-0.06, -0.026, 0.005], [-0.014, -0.028, 0.006], [-0.006, -0.014]]]));
  g.add(aro(R.acero, 0.013, 0.0026, 0, -0.008, -0.03, 0, PI / 2, PI * 0.6, PI * 0.45, 10));
  g.add(perf(R.acero, [[0.02, 0.01], [0.028, 0.02, 0.003], [0.046, 0.016, 0.003], [0.04, 0.008]], 0.0028, 0.001, 0.0006, [], 0.0258));
  // culata de madera con cantonera y anilla
  g.add(perf(R.madera, [[0.126, 0.068, 0.004], [0.28, 0.062, 0.006], [0.47, 0.058, 0.006], [0.476, -0.104, 0.008], [0.44, -0.118, 0.01], [0.3, -0.06, 0.02], [0.18, -0.02, 0.01], [0.13, 0.016, 0.004]], 0.044, 0.008, 0.004));
  g.add(perf(R.parker, [[0.474, 0.06, 0.006], [0.488, 0.058, 0.006], [0.49, -0.11, 0.008], [0.474, -0.108, 0.006]], 0.048, 0.004, 0.002));
  g.add(aro(R.acero, 0.008, 0.0016, 0.0, -0.082, 0.4, PI / 2, 0, 0, PI * 2, 10));
  // cargador recto de 20 con nervios (pieza)
  const car = pieza('cargador', 0, 0.002, -0.1); g.add(car);
  car.add(perf(R.pavon, [[-0.044, 0.0], [-0.05, -0.15, 0.004], [0.026, -0.164, 0.004], [0.034, 0.0]], 0.03, 0.004, 0.0015));
  for (let k = 0; k < 3; k++) car.add(caja(R.cinta, 0.0312, 0.002, 0.07, 0, -0.04 - k * 0.035, -0.006 - k * 0.002, 0.08));
  car.add(bloque(R.pavon, 0.034, 0.01, 0.086, 0.003, 0, -0.164, -0.012, 0.08)); bala(car, 0, 0.004, -0.02, 0.0052, 0.034);
  // cerrojo (pieza) en la ventana y manija de carga plegable (pieza, lado izquierdo)
  const ce = pieza('cerrojo', 0, 0, 0); g.add(ce); ce.add(caja(R.acero, 0.004, 0.016, 0.05, 0.0236, 0.056, -0.05));
  const mj = pieza('manija', 0, 0, 0); g.add(mj); mj.add(perf(R.parker, [[-0.142, 0.05], [-0.152, 0.05], [-0.156, 0.066, 0.003], [-0.138, 0.066, 0.003]], 0.03, 0.003, 0.0012, [], -0.038));
  if (cm) { manoDer(g, { y: -0.004, z: 0.03, incl: 0.24, ancho: 0.016, frente: 0.022, gatillo: [0.002, -0.006, -0.05], manga: [0.17, -0.34, 0.62] }); manoIzqGuard(g, { y: 0.04, z: -0.33, rg: 0.03 }); }
  u.punta.set(0, bo, -0.77); u.adsY = 0.111; u.vista = { x: -0.05, y: 0.03, z: 0.04, rx: 0.12, ry: 0.16, rz: 0.03, esc: 1.0 }; u.casq = [0.026, 0.06, -0.05]; u.recargaMano = [0.0, -0.12, -0.1];
};
// 6) ESCOPETA de corredera: cajón de aluminio, caño con banda ventilada y punto de latón, tubo de cartuchos, bomba de nogal acanalada, culata con cantonera
MOD.escopeta = (g, cm, u) => {
  const bo = 0.052;
  g.add(perf(R.anod, [[-0.17, 0.072, 0.006], [-0.17, 0.004, 0.004], [0.06, 0.0, 0.004], [0.07, 0.03, 0.01], [0.064, 0.07, 0.01], [0.04, 0.078, 0.01], [-0.15, 0.078, 0.008]], 0.046, 0.006, 0.0025));
  g.add(perf(R.grabado, [[-0.14, 0.014], [-0.14, 0.058], [0.02, 0.058], [0.02, 0.014]], 0.0008, 0.003, 0.0002, [], 0.0232));
  g.add(caja(R.cinta, 0.002, 0.026, 0.07, 0.0232, 0.05, -0.08)); // ventana de expulsión
  g.add(caja(R.cinta, 0.03, 0.002, 0.08, 0, 0.002, -0.09)); // boca de carga
  g.add(caja(R.acero, 0.03, 0.006, 0.008, 0, 0.081, -0.0)); g.add(cil(R.rojo, 0.003, 0.003, 0.05, 0, 0.0, 0.02, 0, 0, PI / 2, 8)); // seguro de botón
  // caño con banda ventilada y punto
  g.add(torno(R.pavon, [[0.0, -0.74], [0.0108, -0.74], [0.0112, -0.735], [0.0118, -0.3], [0.0136, -0.17], [0.0, -0.17]], 0, bo, 18));
  g.add(torno(R.cinta, [[0.0, -0.7405], [0.0094, -0.7405], [0.0094, -0.738], [0.0, -0.738]], 0, bo, 12));
  g.add(caja(R.pavon, 0.008, 0.0024, 0.56, 0, bo + 0.02, -0.455)); for (let k = 0; k < 14; k++) g.add(caja(R.pavon, 0.004, 0.008, 0.006, 0, bo + 0.015, -0.19 - k * 0.04));
  g.add(esfera(R.laton, 0.0028, 0, bo + 0.024, -0.73, 1, 1, 1, 8));
  // tubo de cartuchos con tapa y anilla
  g.add(torno(R.pavon, [[0.0, -0.6], [0.011, -0.6], [0.011, -0.17], [0.0, -0.17]], 0, bo - 0.03, 16));
  g.add(torno(R.parker, [[0.0, -0.632], [0.0098, -0.632], [0.0122, -0.626], [0.0122, -0.6], [0.0, -0.6]], 0, bo - 0.03, 16));
  g.add(aro(R.acero, 0.008, 0.0016, 0, bo - 0.046, -0.62, 0, PI / 2, 0, PI * 2, 10));
  g.add(perf(R.pavon, [[-0.6, bo - 0.02], [-0.6, bo - 0.002], [-0.586, bo - 0.002], [-0.586, bo - 0.02]], 0.012, 0.002, 0.001));
  // bomba (pieza) de nogal acanalada con la mano izquierda encima
  const bm = pieza('bomba', 0, 0, -0.3); g.add(bm); bm.userData.z0 = -0.3;
  bm.add(torno(R.madera, [[0.0, -0.105], [0.016, -0.105], [0.021, -0.098], [0.022, 0.06], [0.018, 0.068], [0.0, 0.068]], 0, bo - 0.032, 18));
  for (let k = 0; k < 8; k++) bm.add(torno(R.cinta, [[0.0, -0.08 + k * 0.016], [0.0222, -0.08 + k * 0.016], [0.0222, -0.075 + k * 0.016], [0.0, -0.075 + k * 0.016]], 0, bo - 0.032, 16));
  const ce = pieza('cerrojo', 0, 0, 0); g.add(ce); ce.add(caja(R.acero, 0.003, 0.02, 0.04, 0.0222, 0.05, -0.08)); // el cerrojo va con la bomba
  // guardamonte, gatillo, empuñadura y culata de nogal cuadrillado con cantonera de goma
  g.add(perf(R.anod, [[-0.06, 0.004], [-0.058, -0.026, 0.008], [-0.008, -0.03, 0.008], [0.012, -0.02, 0.006], [0.012, 0.004]], 0.022, 0.004, 0.0015, [[[-0.052, 0.0], [-0.05, -0.02, 0.005], [-0.012, -0.022, 0.006], [0.002, -0.012], [0.002, 0.0]]]));
  g.add(aro(R.acero, 0.013, 0.0026, 0, -0.005, -0.026, 0, PI / 2, PI * 0.6, PI * 0.45, 10));
  g.add(perf(R.madera, [[0.066, 0.072, 0.006], [0.2, 0.06, 0.01], [0.42, 0.054, 0.008], [0.424, -0.108, 0.01], [0.39, -0.12, 0.012], [0.22, -0.054, 0.02], [0.13, -0.04, 0.02], [0.06, -0.11, 0.012], [0.022, -0.112, 0.01], [0.02, -0.07, 0.014], [0.03, 0.0, 0.008]], 0.042, 0.009, 0.0045));
  for (const s of [-1, 1]) g.add(perf(R.nogal, [[0.032, -0.02], [0.03, -0.09], [0.054, -0.094], [0.066, -0.04], [0.06, -0.01]], 0.0012, 0.01, 0.0004, [], s * 0.0214));
  g.add(perf(R.gomaN, [[0.422, 0.056, 0.006], [0.444, 0.056, 0.008], [0.448, -0.112, 0.01], [0.424, -0.11, 0.006]], 0.046, 0.006, 0.003));
  g.add(aro(R.acero, 0.007, 0.0016, 0, -0.08, 0.36, PI / 2, 0, 0, PI * 2, 10));
  // cartuchera lateral con cuatro cartuchos (izquierda)
  g.add(perf(R.grano, [[-0.15, 0.012], [-0.15, 0.066], [-0.04, 0.066], [-0.04, 0.012]], 0.008, 0.004, 0.002, [], -0.028));
  for (let k = 0; k < 4; k++) cartucho(g, -0.034, 0.039, -0.06 - k * 0.026, 'y');
  // cartucho (pieza) que se mete por la boca de carga en la recarga
  const ct = pieza('cartucho', 0, -0.02, -0.06); g.add(ct); cartucho(ct, 0, 0, 0.0); ct.visible = false;
  if (cm) { manoDer(g, { y: -0.006, z: 0.04, incl: 0.5, ancho: 0.017, frente: 0.022, gatillo: [0.002, -0.006, -0.048], manga: [0.17, -0.34, 0.62] }); manoIzqGuard(bm, { y: bo - 0.032, z: -0.02, rg: 0.024, pieza: null, manga: [-0.4, -0.32, 0.8] }); }
  u.punta.set(0, bo, -0.745); u.adsY = 0.0765; u.vista = { x: -0.05, y: 0.03, z: 0.04, rx: 0.12, ry: 0.16, rz: 0.03, esc: 1.0 }; u.casq = [0.026, 0.05, -0.08]; u.casqRojo = true; u.recargaMano = [0.0, -0.06, -0.08];
};
// 7) RECORTADA de dos caños yuxtapuestos: báscula grabada, dos martillos exteriores, palanca de apertura, caños cortados a sierra, culata de pistola encintada
MOD.recortada = (g, cm, u) => {
  const bo = 0.046;
  g.add(perf(R.grabado, [[-0.075, 0.018, 0.004], [-0.075, 0.064, 0.006], [0.02, 0.064, 0.006], [0.05, 0.076, 0.008], [0.06, 0.06, 0.006], [0.05, 0.018, 0.006], [0.0, 0.008, 0.006], [-0.06, 0.008]], 0.05, 0.006, 0.0025));
  g.add(perf(R.acero, [[0.034, 0.076], [0.04, 0.082, 0.002], [0.08, 0.07, 0.004], [0.078, 0.062], [0.05, 0.068]], 0.012, 0.002, 0.001)); // palanca de apertura
  for (const s of [-1, 1]) { const m = pieza(s > 0 ? 'martillo' : 'martillo2', s * 0.016, 0.062, 0.03); g.add(m);
    m.add(perf(R.acero, [[0.004, -0.008], [-0.006, 0.004], [-0.002, 0.026, 0.003], [0.018, 0.032, 0.004], [0.022, 0.026], [0.008, 0.016], [0.01, -0.008]], 0.0068, 0.0016, 0.0008)); estrias(m, 4, 0, 0.031, 0.004, 0.0034, 0.0016, 0.0012, 0.007, 0); }
  // caños (pieza) que basculan con el guardamanos
  const ca = pieza('canos', 0, 0.02, -0.07); g.add(ca);
  for (const s of [-1, 1]) { ca.add(torno(R.pavon, [[0.0, -0.33], [0.0114, -0.33], [0.0118, -0.326], [0.0124, -0.02], [0.0136, 0.0], [0.0, 0.0]], s * 0.0125, bo - 0.02, 18));
    ca.add(torno(R.acero, [[0.0, -0.3315], [0.0118, -0.3315], [0.0118, -0.326], [0.0, -0.326]], s * 0.0125, bo - 0.02, 14), torno(R.cinta, [[0.0, -0.332], [0.0098, -0.332], [0.0098, -0.33], [0.0, -0.33]], s * 0.0125, bo - 0.02, 12)); }
  ca.add(caja(R.pavon, 0.006, 0.006, 0.31, 0, bo - 0.02 + 0.012, -0.17), esfera(R.laton, 0.0024, 0, bo - 0.02 + 0.017, -0.322, 1, 1, 1, 6));
  ca.add(perf(R.madera, [[-0.2, bo - 0.03], [-0.19, bo - 0.052, 0.008], [-0.04, bo - 0.054, 0.008], [-0.01, bo - 0.04], [-0.01, bo - 0.03]], 0.034, 0.008, 0.004));
  ca.add(cil(R.cinta, 0.0005, 0.0005, 0.001, 0, 0, 0));
  for (const s of [-1, 1]) cartucho(ca, s * 0.0125, bo - 0.02, 0.034); // culotes asomando en la recámara
  // guardamonte con dos gatillos, empuñadura de pistola recortada con cinta
  g.add(perf(R.acero, [[-0.05, 0.008], [-0.048, -0.022, 0.008], [-0.004, -0.026, 0.008], [0.012, -0.016, 0.006], [0.012, 0.008]], 0.018, 0.004, 0.0012, [[[-0.042, 0.004], [-0.04, -0.016, 0.005], [-0.008, -0.018, 0.006], [0.002, -0.008], [0.002, 0.004]]]));
  for (const zz of [-0.03, -0.012]) g.add(aro(R.acero, 0.012, 0.0022, 0, -0.004, zz, 0, PI / 2, PI * 0.6, PI * 0.45, 10));
  g.add(perf(R.madera, [[0.05, 0.06, 0.006], [0.1, 0.05, 0.01], [0.12, 0.0, 0.01], [0.09, -0.11, 0.012], [0.05, -0.114, 0.01], [0.03, -0.06, 0.016], [0.02, 0.0, 0.008]], 0.04, 0.009, 0.004));
  for (let k = 0; k < 6; k++) g.add(bloque(R.cinta, 0.044, 0.008, 0.06, 0.004, 0, -0.026 - k * 0.012, 0.064 + k * 0.004, -0.2));
  // cartuchera de repuesto en la culata
  for (let k = 0; k < 3; k++) cartucho(g, 0.024, 0.02 - k * 0.0, 0.07 + k * 0.022, 'y');
  g.add(bloque(R.cuero, 0.006, 0.026, 0.08, 0.003, 0.022, 0.02, 0.092));
  const ct = pieza('cartucho', 0, 0.0, 0.0); g.add(ct); for (const s of [-1, 1]) cartucho(ct, s * 0.0125, 0, 0); ct.visible = false;
  if (cm) { manoDer(g, { y: -0.004, z: 0.04, incl: 0.4, ancho: 0.018, frente: 0.022, gatillo: [0.002, -0.006, -0.046], manga: [0.17, -0.34, 0.62] }); manoIzqGuard(g, { y: 0.026, z: -0.17, rg: 0.024 }); }
  u.punta.set(0, bo, -0.405); u.adsY = 0.071; u.vista = { x: -0.05, y: 0.03, z: 0.08, rx: 0.12, ry: 0.2, rz: 0.03, esc: 1.05 }; u.recargaMano = [0.0, 0.05, 0.02];
};
// 8) RIFLE DE CAZA a cerrojo con mira telescópica: culata Monte Carlo de madera con cuadrillado, cerrojo con bola, mira con torretas y lentes
MOD.rifle = (g, cm, u) => {
  const bo = 0.046;
  g.add(perf(R.madera, [[-0.5, 0.05, 0.006], [-0.5, 0.022, 0.008], [-0.46, 0.012, 0.01], [-0.06, 0.0, 0.02], [-0.02, -0.03, 0.01], [0.02, -0.03, 0.01], [0.03, -0.1, 0.01], [0.06, -0.106, 0.008], [0.08, -0.05, 0.02], [0.2, -0.05, 0.02],
    [0.44, -0.114, 0.01], [0.46, -0.112, 0.008], [0.46, 0.05, 0.008], [0.3, 0.06, 0.01], [0.2, 0.074, 0.016], [0.1, 0.05, 0.02], [0.06, 0.04, 0.006], [-0.04, 0.048, 0.004]], 0.046, 0.009, 0.005));
  for (const s of [-1, 1]) { g.add(perf(R.nogal, [[0.026, 0.02], [0.03, -0.088], [0.058, -0.094], [0.074, -0.04], [0.07, 0.02]], 0.0014, 0.012, 0.0005, [], s * 0.0232)); g.add(perf(R.nogal, [[-0.4, 0.04], [-0.4, 0.02], [-0.2, 0.012], [-0.2, 0.04]], 0.0014, 0.012, 0.0005, [], s * 0.0228)); }
  g.add(perf(R.gomaN, [[0.458, 0.05, 0.008], [0.482, 0.05, 0.01], [0.484, -0.116, 0.01], [0.458, -0.114, 0.008]], 0.048, 0.006, 0.003));
  for (const zz of [-0.42, 0.36]) g.add(aro(R.acero, 0.007, 0.0016, 0, zz < 0 ? 0.004 : -0.074, zz, PI / 2, 0, 0, PI * 2, 10));
  g.add(perf(R.pavon, [[-0.07, -0.002], [-0.068, -0.024, 0.008], [-0.012, -0.028, 0.008], [0.004, -0.016, 0.006], [0.004, -0.002]], 0.018, 0.004, 0.0012, [[[-0.06, -0.006], [-0.058, -0.018, 0.005], [-0.016, -0.02, 0.006], [-0.004, -0.01], [-0.004, -0.006]]]));
  g.add(aro(R.acero, 0.012, 0.0024, 0, -0.008, -0.03, 0, PI / 2, PI * 0.6, PI * 0.45, 10));
  g.add(caja(R.pavon, 0.02, 0.004, 0.08, 0, -0.002, -0.11)); // tapa del cargador
  // cajón y caño cónico
  g.add(torno(R.pavon, [[0.0, -0.17], [0.0158, -0.17], [0.0162, -0.165], [0.0162, 0.06], [0.012, 0.074], [0.0, 0.074]], 0, bo, 20));
  g.add(caja(R.cinta, 0.003, 0.014, 0.06, 0.0152, bo + 0.004, -0.04));
  g.add(torno(R.pavon, [[0.0, -0.72], [0.0084, -0.72], [0.0088, -0.715], [0.0098, -0.4], [0.0128, -0.18], [0.0136, -0.17], [0.0, -0.17]], 0, bo, 16));
  g.add(torno(R.cinta, [[0.0, -0.7205], [0.0046, -0.7205], [0.0046, -0.718], [0.0, -0.718]], 0, bo, 10));
  // mira telescópica: bases y anillas, tubo, campanas, torretas, anillo de aumento, lentes
  const sy = bo + 0.048;
  for (const zz of [-0.14, 0.03]) { g.add(caja(R.anod, 0.014, 0.018, 0.022, 0, bo + 0.024, zz)); g.add(torno(R.anod, [[0.0, zz - 0.009], [0.0152, zz - 0.009], [0.0152, zz + 0.009], [0.0, zz + 0.009]], 0, sy, 18)); g.add(tornillo(0.0156, sy, zz, 0.0022)); }
  g.add(torno(R.anod, [[0.0, -0.27], [0.0225, -0.27], [0.0225, -0.21], [0.0128, -0.17], [0.0128, 0.06], [0.0158, 0.075], [0.0206, 0.085], [0.0206, 0.13], [0.0, 0.13]], 0, sy, 22));
  for (let k = 0; k < 6; k++) g.add(torno(R.gomaN, [[0.0, 0.08 + k * 0.007], [0.0212, 0.08 + k * 0.007], [0.0212, 0.0835 + k * 0.007], [0.0, 0.0835 + k * 0.007]], 0, sy, 18));
  g.add(torno(R.lente, [[0.0, -0.2705], [0.02, -0.2705], [0.02, -0.268], [0.0, -0.268]], 0, sy, 18), torno(R.lente, [[0.0, 0.1295], [0.017, 0.1295], [0.017, 0.132], [0.0, 0.132]], 0, sy, 18));
  g.add(cil(R.anod, 0.0105, 0.0105, 0.018, 0, sy + 0.018, -0.055, 0, 0, 0, 16), cil(R.anod, 0.0105, 0.0105, 0.018, 0.018, sy, -0.055, 0, 0, PI / 2, 16));
  for (let k = 0; k < 10; k++) { const a = k / 10 * PI * 2; g.add(caja(R.cinta, 0.0012, 0.016, 0.0012, Math.cos(a) * 0.0106, sy + 0.018, -0.055 + Math.sin(a) * 0.0106)); }
  g.add(torno(R.anod, [[0.0, 0.035], [0.0155, 0.035], [0.0155, 0.055], [0.0, 0.055]], 0, sy, 18)); estrias(g, 6, 0.0156, sy, 0.036, 0.0034, 0.008, 0.0016, 0.0012);
  // cerrojo (pieza): cuerpo, manija acodada con bola, gatillo de seguro
  const ce = pieza('cerrojo', 0, bo, 0); g.add(ce);
  ce.add(torno(R.acero, [[0.0, -0.05], [0.0092, -0.05], [0.0092, 0.07], [0.0062, 0.084], [0.0, 0.084]], 0, 0, 14));
  ce.add(capsula(R.acero, [0.006, 0.0, 0.05], [0.034, -0.016, 0.06], 0.0032, 8), esfera(R.acero, 0.0074, 0.036, -0.018, 0.061, 1, 1, 1, 10));
  ce.add(caja(R.acero, 0.004, 0.006, 0.012, -0.006, 0.006, 0.075)); ce.userData.eje = true;
  if (cm) { manoDer(g, { y: -0.01, z: 0.05, incl: 0.55, ancho: 0.017, frente: 0.022, gatillo: [0.002, -0.006, -0.05], manga: [0.17, -0.34, 0.62] }); manoIzqGuard(g, { y: 0.024, z: -0.3, rg: 0.024 }); }
  u.punta.set(0, bo, -0.725); u.adsY = sy - bo + 0.046; u.vista = { x: -0.05, y: 0.03, z: 0.04, rx: 0.12, ry: 0.16, rz: 0.03, esc: 0.98 }; u.casq = [0.02, 0.05, -0.04]; u.recargaMano = [0.0, 0.08, -0.04];
};
// 9) GOMERA de bizcochos: horqueta de madera con mango encordado, gomas de látex, cuero y una medialuna cargada (pieza 'bolsa' que se estira)
MOD.gomera = (g, cm, u) => {
  g.add(capsula(R.maderaCl, [0, -0.08, 0.0], [0, 0.03, -0.01], 0.014, 10));
  for (const s of [-1, 1]) { g.add(capsula(R.maderaCl, [0, 0.03, -0.01], [s * 0.04, 0.09, -0.016], 0.0115, 10)); g.add(capsula(R.maderaCl, [s * 0.04, 0.09, -0.016], [s * 0.045, 0.118, -0.016], 0.0105, 10)); g.add(aro(R.cuero, 0.0112, 0.0026, s * 0.044, 0.108, -0.016, PI / 2, 0, 0, PI * 2, 10)); }
  for (let k = 0; k < 9; k++) g.add(aro(R.cuero, 0.0152, 0.0026, 0, -0.07 + k * 0.0095, -0.002, PI / 2, 0, 0, PI * 2, 12));
  const b = pieza('bolsa', 0, 0.1, 0.12); g.add(b); // la bolsa con el bizcocho; las gomas se estiran con ella (tanza)
  b.add(bloque(R.cuero, 0.04, 0.03, 0.014, 0.006, 0, 0, 0), esfera(R.bizcocho, 0.014, 0, 0.004, -0.012, 1.4, 0.8, 1, 10));
  for (const s of [-1, 1]) { const t = pieza(s > 0 ? 'gomaD' : 'gomaI', s * 0.045, 0.112, -0.016); g.add(t); t.add(capsula(R.goma, [0, 0, 0], [-s * 0.025, -0.012, 0.136], 0.0035, 6)); }
  if (cm) { manoDer(g, { y: -0.004, z: 0.0, incl: 0.0, ancho: 0.014, frente: 0.016, gatillo: [-0.012, -0.006, -0.02], manga: [0.07, -0.24, 0.07] });
    const pi = pieza('manoIzq', 0, 0.1, 0.14); g.add(pi); cadena(pi, R.guante, [[0.0, 0.0, 0.0], [-0.012, 0.01, -0.006]], [0.0095]); cadena(pi, R.guante, [[0.0, -0.014, 0.0], [-0.012, -0.004, -0.006]], [0.0105]);
    pi.add(bloque(R.guante, 0.03, 0.06, 0.05, 0.012, -0.03, -0.01, 0.02), capsula(R.manga, [-0.04, -0.03, 0.04], [-0.1, -0.2, 0.12], 0.038, 12)); }
  u.punta.set(0, 0.11, -0.03); u.adsY = 0.115; u.vista = { x: -0.05, y: -0.025, z: -0.02, rx: 0.1, ry: 0.06, rz: 0.03, esc: 1.25 };
};
// 10) LANZAGARRAFAS casero: caño de acero con cordones de soldadura y cinta, empuñaduras de madera, chispero, mira de clavo, apoyo de goma espuma y la garrafa naranja
MOD.lanzagarrafas = (g, cm, u) => {
  const bo = 0.07;
  g.add(torno(R.parker, [[0.054, -0.5], [0.06, -0.5], [0.06, 0.2], [0.054, 0.2], [0.054, 0.19], [0.05, 0.19], [0.05, -0.49], [0.054, -0.49]], 0, bo, 22));
  for (const zz of [-0.36, -0.06, 0.12]) { g.add(torno(R.acero, [[0.0, zz - 0.006], [0.062, zz - 0.006], [0.0635, zz], [0.062, zz + 0.006], [0.0, zz + 0.006]], 0, bo, 22)); }
  for (const zz of [-0.24, 0.0]) g.add(torno(R.cinta, [[0.0, zz - 0.03], [0.0616, zz - 0.03], [0.0616, zz + 0.03], [0.0, zz + 0.03]], 0, bo, 22));
  g.add(torno(R.cinta, [[0.0, 0.198], [0.051, 0.198], [0.051, 0.2], [0.0, 0.2]], 0, bo, 18));
  g.add(perf(R.gomaN, [[0.06, bo + 0.07, 0.02], [0.2, bo + 0.07, 0.02], [0.2, bo + 0.04], [0.06, bo + 0.04]], 0.07, 0.01, 0.006)); // apoyo de goma espuma
  g.add(perf(R.parker, [[-0.46, bo + 0.058], [-0.456, bo + 0.086, 0.002], [-0.448, bo + 0.086], [-0.446, bo + 0.058]], 0.004, 0.001, 0.0006)); // mira de clavo
  g.add(perf(R.parker, [[0.0, bo + 0.058], [0.004, bo + 0.08], [0.014, bo + 0.08], [0.018, bo + 0.058]], 0.022, 0.002, 0.001, [[[0.006, bo + 0.068], [0.012, bo + 0.068], [0.012, bo + 0.076], [0.006, bo + 0.076]]]));
  // empuñadura trasera (de taladro) con gatillo y chispero
  g.add(perf(R.parker, [[-0.06, 0.016], [-0.06, 0.004], [0.06, 0.004], [0.06, 0.016]], 0.03, 0.003, 0.0015));
  g.add(perf(R.madera, [[0.0, 0.008, 0.004], [0.012, -0.05, 0.008], [0.022, -0.12, 0.008], [0.06, -0.124, 0.008], [0.052, -0.06, 0.012], [0.046, 0.008, 0.004]], 0.034, 0.006, 0.003));
  g.add(aro(R.acero, 0.014, 0.0026, 0, -0.008, -0.03, 0, PI / 2, PI * 0.6, PI * 0.45, 10), aro(R.acero, 0.02, 0.003, 0, -0.008, -0.03, 0, PI / 2, PI * 0.9, PI * 0.1, 10));
  g.add(bloque(R.naranja, 0.03, 0.03, 0.04, 0.006, 0.04, 0.02, 0.0), cil(R.rojo, 0.006, 0.006, 0.01, 0.058, 0.024, 0.0, 0, 0, PI / 2, 10)); // chispero
  g.add(capsula(R.goma, [0.04, 0.02, 0.0], [0.03, 0.06, -0.04], 0.0025, 6));
  // empuñadura delantera de madera con abrazadera
  g.add(torno(R.acero, [[0.0, -0.31], [0.064, -0.31], [0.064, -0.29], [0.0, -0.29]], 0, bo, 22));
  g.add(capsula(R.madera, [0, bo - 0.06, -0.3], [0, bo - 0.15, -0.29], 0.018, 12));
  g.add(cil(R.acero, 0.006, 0.006, 0.07, 0, bo - 0.075, -0.3, 0, 0, PI / 2, 8));
  // garrafa (pieza): cuerpo torneado naranja con collarín, válvula y manija
  const ga = pieza('garrafa', 0, bo, -0.53); g.add(ga);
  ga.add(torno(R.naranja, [[0.0, 0.03], [0.034, 0.028], [0.044, 0.016], [0.046, -0.06], [0.04, -0.08], [0.026, -0.086], [0.0, -0.088]], 0, 0, 20));
  ga.add(torno(R.acero, [[0.0, -0.1], [0.012, -0.1], [0.012, -0.086], [0.0, -0.086]], 0, 0, 12), aro(R.acero, 0.018, 0.003, 0, 0.0, -0.11, 0, 0, 0, PI * 2, 12), torno(R.verde, [[0.0, -0.106], [0.008, -0.106], [0.008, -0.098], [0.0, -0.098]], 0, 0, 10));
  ga.add(torno(R.acero, [[0.0, 0.0], [0.047, 0.0], [0.047, 0.008], [0.0, 0.008]], 0, 0, 20));
  if (cm) { manoDer(g, { y: -0.004, z: 0.03, incl: 0.25, ancho: 0.016, frente: 0.022, gatillo: [0.002, -0.006, -0.05], manga: [0.17, -0.34, 0.62] });
    const pi = pieza('manoIzq', 0, bo - 0.1, -0.29); g.add(pi); pi.rotation.x = -0.1; pi.add(bloque(R.guante, 0.024, 0.06, 0.05, 0.012, -0.026, 0, 0.01));
    for (let k = 0; k < 4; k++) { const yy = 0.02 - k * 0.017; cadena(pi, R.guante, [[-0.028, yy, -0.014], [-0.012, yy, -0.032], [0.012, yy, -0.028], [0.022, yy, -0.008]], [0.0094, 0.0088, 0.008]); }
    pi.add(capsula(R.manga, [-0.04, -0.03, 0.03], [-0.2, -0.14, 0.62], 0.041, 12)); }
  u.punta.set(0, bo, -0.52); u.adsY = 0.178; u.vista = { x: -0.02, y: 0.0, z: 0.1, rx: 0.08, ry: 0.14, rz: 0, esc: 0.92 }; u.recargaMano = [0.0, 0.06, -0.3];
};

export const IDS_V12 = Object.keys(MOD);
export function modeloV12(id, conMano = true) {
  const f = MOD[id]; if (!f) return null;
  HERR.semilla(4000 + id.length * 131 + id.charCodeAt(0) * 7);
  const g = new THREE.Group(), u = g.userData; u.punta = new THREE.Vector3(0, 0.03, -0.4); u.v12 = true;
  f(g, conMano, u);
  hornear(g);
  g.traverse(o => { if (o.isMesh) { o.material = materialArmas(); o.castShadow = false; } });
  return g;
}
