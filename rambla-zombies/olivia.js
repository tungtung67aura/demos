// v14 · LA OLIVIA: la lancha del Tano Ferreyra. Casco de verdad (cuadernas con astilla muerta, arrufo, proa lanzada y espejo de popa),
// antiincrustante rojo, línea de flotación azul, regala de madera, cabina de timonel abierta atrás, fuera de borda, defensas,
// salvavidas, cañas, bidones y el nombre pintado a mano en las amuras y el espejo. Todo en vertex colors (mismo programa que el barrio).
// Coordenadas propias: línea de flotación en y = 0, proa hacia +z, eslora 7,8 m, manga 2,6 m.
import * as THREE from 'https://esm.sh/three@0.160.0';
import { pint, caja } from './mvd2.js';

export const ESLORA = 7.8, CUB = 0.36; // altura de la cubierta de la bañera sobre el agua
// dónde va cada uno al zarpar (marco de la lancha): el Tano al timón y hasta tres en los bancos de popa
export const PUESTOS_OLIVIA = {
  timon: { x: 0.32, y: CUB, z: -0.2, yaw: 0, pose: 'apoyado' },
  bancos: [{ x: -0.78, y: CUB, z: -2.5, yaw: Math.PI / 2 }, { x: 0.78, y: CUB, z: -2.1, yaw: -Math.PI / 2 }, { x: -0.78, y: CUB, z: -1.4, yaw: Math.PI / 2 }]
};
const L2 = ESLORA / 2;
const zT = t => -L2 + ESLORA * t;
const manga = t => t < 0.45 ? 1.16 + 0.14 * Math.sin(t / 0.45 * Math.PI / 2) : 1.3 * Math.pow(Math.max(0, Math.cos((t - 0.45) / 0.55 * Math.PI / 2)), 0.75);
const arrufo = t => 0.92 + 0.42 * Math.pow(t, 2.4);
const quilla = t => t < 0.65 ? -0.5 + 0.06 * t : -0.461 + Math.pow((t - 0.65) / 0.35, 1.8) * 0.85;
// la cuaderna en t: de la quilla a la regala (media sección, x >= 0)
function cuaderna(t) {
  const hb = manga(t), sh = arrufo(t), yk = quilla(t), c = hb * 0.86, dr = Math.min(0.3 + 0.3 * t, Math.max(0.02, sh - yk - 0.1)), ch = yk + dr;
  return [[0, yk], [c * 0.5, yk + dr * 0.42], [c, ch], [hb * 0.94, ch + (sh - ch) * 0.3], [hb * 0.985, ch + (sh - ch) * 0.65], [hb, sh]];
}
// ancho del casco a la altura y (para pegar franjas, letras y defensas sobre la piel)
export function anchoEn(t, y) {
  const s = cuaderna(t); if (y <= s[0][1]) return 0; if (y >= s[s.length - 1][1]) return s[s.length - 1][0];
  for (let j = 0; j < s.length - 1; j++) { const a = s[j], b = s[j + 1]; if (y >= a[1] && y <= b[1]) return a[0] + (b[0] - a[0]) * ((y - a[1]) / Math.max(1e-6, b[1] - a[1])); }
  return s[s.length - 1][0];
}
// malla de filas (rows[i][j] = Vector3), normales suaves, orientada hacia "afuera" según fn(punto) -> vector
function rejilla(rows, afuera) {
  const nI = rows.length, nJ = rows[0].length, pos = [], idx = [];
  for (const r of rows) for (const p of r) pos.push(p.x, p.y, p.z);
  for (let i = 0; i < nI - 1; i++) for (let j = 0; j < nJ - 1; j++) { const a = i * nJ + j, b = (i + 1) * nJ + j, c = (i + 1) * nJ + j + 1, d = i * nJ + j + 1; idx.push(a, b, c, a, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  // ¿hacia dónde mira? se prueba en el medio y se da vuelta si hace falta
  const i0 = (nI >> 1) - 0, j0 = Math.max(0, (nJ >> 1) - 1), A = rows[i0][j0], B = rows[Math.min(nI - 1, i0 + 1)][j0], C = rows[Math.min(nI - 1, i0 + 1)][j0 + 1];
  const n = new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3().subVectors(C, A));
  if (n.dot(afuera(A)) < 0) { for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; } g.setIndex(idx); }
  g.computeVertexNormals(); return g.toNonIndexed();
}
// color por triángulo según su centro
function colorear(g, fn) {
  const p = g.attributes.position, n = p.count, a = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < n; i += 3) { const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3; c.set(fn(y, z)); for (let k = 0; k < 3; k++) { a[(i + k) * 3] = c.r; a[(i + k) * 3 + 1] = c.g; a[(i + k) * 3 + 2] = c.b; } }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _q = new THREE.Quaternion();
function tubo(a, b, r, hex, n = 6) { const L = a.distanceTo(b); const g = new THREE.CylinderGeometry(r, r, L, n, 1); _a.subVectors(b, a).normalize(); _q.setFromUnitVectors(_up, _a); g.applyQuaternion(_q); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return pint(g, hex); }
const bx = (w, h, d, x, y, z, hex, rx = 0, ry = 0, rz = 0) => pint(new THREE.BoxGeometry(w, h, d).rotateZ(rz).rotateX(rx).rotateY(ry).translate(x, y, z), hex);
// letras pintadas (alto 1, se apoyan en y = 0)
function letra(ch) {
  const s = new THREE.Shape(), P = (pts) => { s.moveTo(pts[0][0], pts[0][1]); for (const q of pts.slice(1)) s.lineTo(q[0], q[1]); s.closePath(); };
  let w = 0.6;
  if (ch === 'O') { s.absellipse(0.33, 0.5, 0.33, 0.5, 0, Math.PI * 2, false); const h = new THREE.Path(); h.absellipse(0.33, 0.5, 0.15, 0.32, 0, Math.PI * 2, true); s.holes.push(h); w = 0.66; }
  else if (ch === 'L') { P([[0, 0], [0.55, 0], [0.55, 0.2], [0.2, 0.2], [0.2, 1], [0, 1]]); w = 0.55; }
  else if (ch === 'I') { P([[0, 0], [0.2, 0], [0.2, 1], [0, 1]]); w = 0.2; }
  else if (ch === 'V') { P([[0, 1], [0.21, 0], [0.43, 0], [0.64, 1], [0.44, 1], [0.32, 0.3], [0.2, 1]]); w = 0.64; }
  else if (ch === 'A') { P([[0, 0], [0.2, 0], [0.26, 0.26], [0.46, 0.26], [0.52, 0], [0.72, 0], [0.46, 1], [0.26, 1]]); const h = new THREE.Path(); h.moveTo(0.3, 0.42); h.lineTo(0.36, 0.74); h.lineTo(0.42, 0.42); h.closePath(); s.holes.push(h); w = 0.72; }
  return { g: new THREE.ShapeGeometry(s, 10), w };
}
// el nombre sobre la piel curva: u a lo largo de la eslora (en metros, desde t0), v = altura
function nombreCasco(txt, t0, y0, alto, lado) {
  const out = []; let u = 0; const esp = 0.12 * alto;
  const ls = [...txt].map(letra); const total = ls.reduce((s, l) => s + l.w * alto, 0) + esp * (ls.length - 1);
  for (const l of ls) {
    const g = l.g.toNonIndexed(), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const uu = u + p.getX(i) * alto, v = y0 + p.getY(i) * alto;
      // babor (x<0): se lee hacia la proa; estribor: hacia la popa
      const zz = lado < 0 ? zT(t0) - total / 2 + uu : zT(t0) + total / 2 - uu, t = (zz + L2) / ESLORA;
      p.setXYZ(i, lado * (anchoEn(t, v) + 0.012), v, zz);
    }
    g.computeVertexNormals(); out.push(pint(g, 0x14305a)); u += l.w * alto + esp;
  }
  return out;
}
function nombreEspejo(txt, y0, alto) { // en el espejo de popa (plano), mirando a -z
  const out = []; const esp = 0.12 * alto, ls = [...txt].map(letra), total = ls.reduce((s, l) => s + l.w * alto, 0) + esp * (ls.length - 1); let u = 0;
  for (const l of ls) { const g = l.g.toNonIndexed(); g.scale(alto, alto, 1).rotateY(Math.PI).translate(total / 2 - u, y0, -L2 - 0.012); g.computeVertexNormals(); out.push(pint(g, 0x14305a)); u += l.w * alto + esp; }
  return out;
}

export function geoOlivia() {
  const gs = [], N = 34, T = [];
  for (let i = 0; i <= N; i++) T.push(i / N);
  // ---- casco: las dos bandas ----
  const blanco = 0xf0eee6, rojo = 0x8a2a1c, crema = 0xe4e0d4;
  for (const lado of [-1, 1]) {
    const rows = T.map(t => cuaderna(Math.min(t, 0.999)).map(([x, y]) => V(lado * x, y, zT(t))));
    gs.push(colorear(rejilla(rows, p => V(lado, -0.3, 0)), (y) => y < -0.04 ? rojo : blanco));
    // franja de flotación azul y la mugre del agua justo arriba
    const banda = (y0, y1, hex, off) => { const rr = []; for (const t of T) { if (t > 0.985) continue; const x0 = anchoEn(t, y0), x1 = anchoEn(t, y1); if (x1 <= 0.001) continue; rr.push([V(lado * (x0 + off), Math.max(y0, quilla(t)), zT(t)), V(lado * (x1 + off), Math.max(y1, quilla(t)), zT(t))]); } if (rr.length > 1) gs.push(pint(rejilla(rr, () => V(lado, 0, 0)), hex)); };
    banda(-0.02, 0.13, 0x1a4a8a, 0.01); banda(0.13, 0.2, 0xcac6b6, 0.006);
    // verduguete de madera a lo largo de la regala (cara y canto)
    const rr = [], rt = []; for (const t of T) { const sh = arrufo(t), x = anchoEn(t, sh - 0.1); rr.push([V(lado * (x + 0.04), sh - 0.1, zT(t)), V(lado * (anchoEn(t, sh) + 0.04), sh + 0.02, zT(t))]); rt.push([V(lado * (anchoEn(t, sh) + 0.04), sh + 0.02, zT(t)), V(lado * Math.max(0, anchoEn(t, sh) - 0.06), sh + 0.03, zT(t))]); }
    gs.push(pint(rejilla(rr, () => V(lado, 0.2, 0)), 0x7a4a26), pint(rejilla(rt, () => V(0, 1, 0)), 0x8a5a32));
    // la cara de adentro de la borda (bañera y cabina): se ve desde la escollera
    const ri = []; for (const t of T) { if (t > 0.6) break; const sh = arrufo(t); ri.push([V(lado * (anchoEn(t, CUB) - 0.06), CUB, zT(t)), V(lado * (anchoEn(t, sh) - 0.06), sh + 0.03, zT(t))]); }
    gs.push(pint(rejilla(ri, () => V(-lado, 0, 0)), crema));
    // imbornales y chorreaduras de óxido
    for (const t of [0.08, 0.22, 0.38]) { const x = anchoEn(t, CUB + 0.08); gs.push(bx(0.02, 0.06, 0.16, lado * (x + 0.006), CUB + 0.08, zT(t), 0x1a1a1a)); const g = new THREE.PlaneGeometry(0.06, 0.32).rotateY(lado * Math.PI / 2).translate(lado * (anchoEn(t, CUB - 0.1) + 0.014), CUB - 0.1, zT(t)); gs.push(pint(g, 0x8a5a3a)); }
    // el nombre en las amuras
    gs.push(...nombreCasco('OLIVIA', 0.8, arrufo(0.8) - 0.42, 0.26, lado));
    // luces de navegación (roja a babor, verde a estribor)
    gs.push(bx(0.05, 0.08, 0.14, lado * (anchoEn(0.7, arrufo(0.7) - 0.05) + 0.03), arrufo(0.7) - 0.04, zT(0.7), lado < 0 ? 0xff2a1a : 0x1aff4a));
  }
  // espejo de popa: abanico con antiincrustante abajo
  { const s = cuaderna(0), pts = [...s.map(([x, y]) => V(x, y, -L2)), ...s.slice().reverse().map(([x, y]) => V(-x, y, -L2))], c = V(0, 0.3, -L2), pos = [];
    for (let k = 0; k < pts.length - 1; k++) pos.push(c.x, c.y, c.z, pts[k + 1].x, pts[k + 1].y, pts[k + 1].z, pts[k].x, pts[k].y, pts[k].z);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); if (g.attributes.normal.getZ(0) > 0) { for (let k = 0; k < pos.length; k += 9) for (let q = 0; q < 3; q++) { const t = pos[k + 3 + q]; pos[k + 3 + q] = pos[k + 6 + q]; pos[k + 6 + q] = t; } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); }
    gs.push(colorear(g, y => y < -0.04 ? rojo : y < 0.13 ? 0x1a4a8a : blanco));
    gs.push(...nombreEspejo('OLIVIA', 0.42, 0.22));
  }
  // ---- cubiertas ----
  { const rows = []; for (let t = 0.01; t <= 0.6; t += 0.03) { const w = anchoEn(t, CUB) - 0.06; rows.push([V(-w, CUB, zT(t)), V(w, CUB, zT(t))]); }
    gs.push(pint(rejilla(rows, () => V(0, 1, 0)), 0x9a6a3a));
    for (let x = -0.9; x <= 0.91; x += 0.18) gs.push(bx(0.012, 0.006, 4.4, x, CUB + 0.003, -1.55, 0x5a3a1e)); // juntas de la teca
    const rf = []; for (let t = 0.58; t <= 1.0001; t += 0.03) { const tt = Math.min(t, 0.995), y = arrufo(tt) - 0.03, w = Math.max(0, anchoEn(tt, y) - 0.05); rf.push([V(-w, y, zT(tt)), V(w, y, zT(tt))]); }
    gs.push(pint(rejilla(rf, () => V(0, 1, 0)), 0xd8d4c8));
  }
  // ---- cabina del timonel (abierta atrás) ----
  { const z0 = 0.15, z1 = 1.95, hw = 0.82, y0 = CUB, yv = y0 + 0.95, yt = y0 + 1.62, cab = 0xeceae2, vid = 0x16242e, mar = 0xd0ccc4;
    for (const s of [-1, 1]) {
      gs.push(bx(0.05, 0.95, z1 - z0, s * hw, y0 + 0.475, (z0 + z1) / 2, cab));                  // pared baja
      gs.push(bx(0.03, 0.56, z1 - z0 - 0.3, s * (hw - 0.005), yv + 0.3, (z0 + z1) / 2 + 0.05, vid)); // ventanas
      for (const z of [z0 + 0.02, (z0 + z1) / 2, z1 - 0.32]) gs.push(bx(0.06, 0.62, 0.06, s * hw, yv + 0.31, z, mar)); // parantes
      gs.push(bx(0.06, 0.08, z1 - z0, s * hw, yt - 0.04, (z0 + z1) / 2, cab));
    }
    gs.push(bx(hw * 2, 0.95, 0.05, 0, y0 + 0.475, z1, cab));                                        // frente
    gs.push(bx(hw * 2 - 0.1, 0.72, 0.03, 0, yv + 0.32, z1 - 0.16, vid, -0.42));                     // parabrisas inclinado
    for (const x of [-hw + 0.04, 0, hw - 0.04]) gs.push(bx(0.05, 0.76, 0.05, x, yv + 0.32, z1 - 0.16, mar, -0.42));
    gs.push(bx(hw * 2 + 0.16, 0.08, 2.75, 0, yt + 0.04, z0 + 0.38, 0xf4f2ec));                     // techo con alero atrás
    gs.push(bx(hw * 2 + 0.2, 0.04, 2.8, 0, yt, z0 + 0.38, 0x2a4a7a));                               // filete azul del techo
    for (const s of [-1, 1]) gs.push(tubo(V(s * (hw - 0.02), y0, z0 - 0.95), V(s * (hw - 0.02), yt, z0 - 0.95), 0.03, 0xc8ccd0)); // parantes de popa
    // consola, rueda, compás y acelerador
    gs.push(bx(0.9, 0.86, 0.36, 0.25, y0 + 0.43, z0 + 0.25, 0x7a4a26), bx(0.92, 0.04, 0.4, 0.25, y0 + 0.88, z0 + 0.25, 0x5a3418));
    const rueda = new THREE.TorusGeometry(0.2, 0.022, 6, 16).rotateX(-0.35).translate(0.32, y0 + 1.05, z0 + 0.04); gs.push(pint(rueda, 0x5a3418));
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; gs.push(tubo(V(0.32, y0 + 1.05, z0 + 0.04), V(0.32 + Math.cos(a) * 0.2, y0 + 1.05 + Math.sin(a) * 0.2 * Math.cos(0.35), z0 + 0.04 + Math.sin(a) * 0.2 * Math.sin(0.35)), 0.01, 0x5a3418, 4)); }
    gs.push(pint(new THREE.CylinderGeometry(0.07, 0.08, 0.1, 10).translate(0.0, y0 + 0.95, z0 + 0.3), 0x1a1a1a), pint(new THREE.SphereGeometry(0.06, 8, 6).translate(0.0, y0 + 1.02, z0 + 0.3), 0x2a3a2a));
    gs.push(bx(0.04, 0.2, 0.04, 0.62, y0 + 0.98, z0 + 0.2, 0x1a1a1a, 0.4), bx(0.07, 0.05, 0.07, 0.62, y0 + 1.08, z0 + 0.16, 0xc8261a));
    gs.push(bx(0.6, 0.45, 0.4, -0.4, y0 + 0.225, z0 + 0.4, 0xd8d4c8));                                  // asiento / pañol
    // mástil: radar, antena, farol de tope y bocina
    const ym = yt + 0.08; gs.push(tubo(V(0, ym, 0.4), V(0, ym + 1.0, 0.4), 0.035, 0xc8ccd0), bx(0.7, 0.04, 0.04, 0, ym + 0.7, 0.4, 0xc8ccd0));
    gs.push(pint(new THREE.CylinderGeometry(0.26, 0.26, 0.16, 16).translate(0, ym + 0.12, 1.1), 0xf0f0ea), pint(new THREE.SphereGeometry(0.06, 8, 6).translate(0, ym + 1.05, 0.4), 0xfff8e0));
    gs.push(tubo(V(0.6, ym, -0.4), V(0.75, ym + 2.0, -0.55), 0.012, 0x1a1a1a, 4), pint(new THREE.CylinderGeometry(0.05, 0.08, 0.22, 8).rotateX(Math.PI / 2).translate(-0.3, ym + 0.75, 0.5), 0xc8ccd0));
    gs.push(pint(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 10).rotateX(Math.PI / 2).translate(0.5, ym + 0.1, 1.6), 0x1a1a1a), pint(new THREE.CircleGeometry(0.08, 10).translate(0.5, ym + 0.1, 1.675), 0xfff0c0)); // reflector
    // salvavidas en la pared de babor (el lado de la escollera) con cintas blancas
    const sv = new THREE.TorusGeometry(0.26, 0.065, 8, 18).rotateY(Math.PI / 2).translate(-hw - 0.09, y0 + 0.62, (z0 + z1) / 2); gs.push(pint(sv, 0xe8601a));
    for (let k = 0; k < 4; k++) gs.push(pint(new THREE.TorusGeometry(0.26, 0.07, 8, 3, 0.3).rotateZ(k * Math.PI / 2 + 0.6).rotateY(Math.PI / 2).translate(-hw - 0.09, y0 + 0.62, (z0 + z1) / 2), 0xf4f2ec));
  }
  // ---- proa: púlpito de acero, ancla, cornamusas, adujas ----
  { const yr = t => arrufo(t) + 0.45, ts = [0.76, 0.84, 0.91, 0.96]; const pt = (t, s) => V(s * Math.max(0.05, anchoEn(t, arrufo(t)) - 0.08), yr(t), zT(t));
    for (const s of [-1, 1]) { for (const t of ts) gs.push(tubo(V(pt(t, s).x, arrufo(t), pt(t, s).z), pt(t, s), 0.018, 0xc8ccd0, 5)); for (let k = 0; k < ts.length - 1; k++) gs.push(tubo(pt(ts[k], s), pt(ts[k + 1], s), 0.018, 0xc8ccd0, 5)); }
    gs.push(tubo(pt(0.96, -1), pt(0.96, 1), 0.018, 0xc8ccd0, 5));
    gs.push(bx(0.16, 0.12, 0.5, 0, arrufo(0.98) + 0.02, zT(0.98) + 0.1, 0x8a8e92));                                  // roldana del ancla
    const yA = arrufo(0.88) - 0.02; gs.push(bx(0.06, 0.05, 0.55, 0, yA + 0.03, zT(0.88), 0x3a3a3a), bx(0.4, 0.05, 0.06, 0, yA + 0.03, zT(0.88) - 0.25, 0x3a3a3a, 0, 0, 0)); // ancla en cubierta
    gs.push(pint(new THREE.TorusGeometry(0.2, 0.05, 6, 14).rotateX(Math.PI / 2).translate(0.35, arrufo(0.72) + 0.02, zT(0.72)), 0xc8b880));
    gs.push(pint(new THREE.TorusGeometry(0.12, 0.045, 6, 12).rotateX(Math.PI / 2).translate(0.35, arrufo(0.72) + 0.08, zT(0.72)), 0xc8b880));
    for (const [t, s] of [[0.66, -1], [0.66, 1], [0.04, -1], [0.04, 1]]) gs.push(bx(0.06, 0.05, 0.22, s * (anchoEn(t, arrufo(t)) - 0.12), arrufo(t) + 0.06, zT(t), 0x9a9ea2));
  }
  // ---- bañera de popa: bancos, conservadora, bidones, cañas, red, balde ----
  { for (const s of [-1, 1]) { gs.push(bx(0.4, 0.42, 2.6, s * 0.86, CUB + 0.21, -2.1, 0xe4e0d4), bx(0.44, 0.05, 2.64, s * 0.86, CUB + 0.445, -2.1, 0x8a5a32)); }
    gs.push(bx(0.62, 0.42, 0.42, 0, CUB + 0.21, -2.9, 0xf2f2f0), bx(0.64, 0.06, 0.44, 0, CUB + 0.45, -2.9, 0x2a6aa8));            // conservadora
    for (const [x, z] of [[-0.3, -3.5], [0.05, -3.55]]) gs.push(bx(0.24, 0.36, 0.16, x, CUB + 0.18, z, 0xc8261a), bx(0.12, 0.05, 0.03, x, CUB + 0.39, z, 0x8a1a12)); // bidones
    gs.push(pint(new THREE.CylinderGeometry(0.15, 0.12, 0.28, 10).translate(0.45, CUB + 0.14, -3.45), 0xe8c81a));                 // balde
    const red = new THREE.IcosahedronGeometry(0.42, 1).scale(1.2, 0.35, 0.9).translate(0, CUB + 0.12, -1.6); gs.push(pint(red, 0x2a4a3a));
    for (const s of [-1, 1]) for (const k of [0, 1]) { const b = V(s * 0.95, CUB + 0.5, -3.6 + k * 0.7), a = V(s * 1.5, CUB + 2.6, -4.4 + k * 0.5); gs.push(tubo(V(b.x, b.y - 0.25, b.z), b, 0.03, 0xc8ccd0, 5), tubo(b, a, 0.012, 0x1a1a1a, 4)); gs.push(pint(new THREE.CylinderGeometry(0.05, 0.05, 0.07, 8).rotateZ(Math.PI / 2).translate(b.x + s * 0.05, b.y + 0.35, b.z - 0.1), 0x8a8e92)); }
  }
  // ---- fuera de borda en el espejo ----
  { const z = -L2 - 0.28, c = 0x1a1a1a;
    gs.push(bx(0.3, 0.2, 0.12, 0, 0.82, -L2 - 0.06, 0x3a3a3a));                         // soporte
    gs.push(bx(0.26, 0.4, 0.38, 0, 0.58, z, c));                                           // pata superior
    gs.push(bx(0.5, 0.52, 0.66, 0, 1.02, z - 0.04, c), pint(new THREE.SphereGeometry(0.3, 12, 8).scale(0.85, 0.42, 1.12).translate(0, 1.28, z - 0.04), c)); // capot
    for (const s of [-1, 1]) gs.push(bx(0.01, 0.08, 0.5, s * 0.255, 1.06, z - 0.06, 0x9a9ea2), bx(0.01, 0.05, 0.18, s * 0.255, 1.16, z + 0.12, 0xc8261a));
    gs.push(bx(0.14, 1.0, 0.22, 0, -0.05, z + 0.02, 0x2a2a2a), bx(0.36, 0.03, 0.46, 0, 0.1, z - 0.02, 0x2a2a2a)); // pata y placa
    gs.push(pint(new THREE.CylinderGeometry(0.06, 0.07, 0.36, 8).rotateX(Math.PI / 2).translate(0, -0.48, z - 0.02), 0x2a2a2a));
    for (let k = 0; k < 3; k++) gs.push(bx(0.06, 0.24, 0.02, 0, -0.48, z - 0.21, 0x6a6e72, 0, 0, k * Math.PI * 2 / 3));
    gs.push(tubo(V(0, 1.0, z + 0.3), V(0.3, CUB + 0.5, -L2 + 0.6), 0.015, 0x1a1a1a, 4));     // cables de comando
  }
  // ---- defensas colgadas a babor (contra la escollera) ----
  for (const t of [0.2, 0.42, 0.62]) { const y = arrufo(t) - 0.45, x = -(anchoEn(t, y) + 0.12); gs.push(pint(new THREE.CapsuleGeometry(0.11, 0.36, 4, 10).translate(x, y, zT(t)), 0xf4f2ec)); gs.push(tubo(V(x, y + 0.29, zT(t)), V(-(anchoEn(t, arrufo(t)) - 0.02), arrufo(t) + 0.03, zT(t)), 0.012, 0xd8c890, 4)); }
  for (const g of gs) if (!g.attributes.normal) g.computeVertexNormals();
  return gs;
}
