// v11 · Barrio cerrado de Solo en MVD (estilo Ciudad Vieja / Cordón).
// Cuadrícula irregular de 8 manzanas, coordenadas cartesianas. El origen del barrio
// está lejos de la rambla (z = 2500) para no mezclar colisiones ni llamadas de dibujo.
import * as THREE from 'https://esm.sh/three@0.160.0';
import { pint, caja } from './mvd2.js';

export const OX = 0, OZ = 2500, PISO_B = 1.2;
export const AZOTEA = 3.66; // techo visible de casa/conventillo (losa 3.40–3.65)
export const X0 = -58, X1 = 58, Z0 = -84, Z1 = 54; // v15: el barrio sigue al sur (Av. 18 de Julio + una fila de manzanas): antes Z0 = -52
export const Z0_V14 = -52;
// v12: calles anchas. El barrio se diseñó en "coords de barrio" (u) con calles de 6.5–7 m
// (calzada de 4 m y veredas de 1.15 m). Ahora cada banda de calle se estira a ~12.5–13 m en el
// mundo (calzada de 7–8 m y veredas de 2.6 m) sin deformar las manzanas: fuera de las bandas
// la escala es 1 y adentro de cada banda los primeros/últimos 1.5 m también (lo pegado a la
// fachada no se mueve). El centro del barrio queda en su lugar.
export const BANDAS_X = [[-41.25, -34.75], [-7.25, -0.75], [26.75, 33.25]];
export const BANDAS_Z = [[-58.5, -52], [-37.5, -30.5], [-5.5, 1.5], [26.5, 33.5]]; // v15: 18 de Julio (la primera)
export const ANCHO_X = 12.5, ANCHO_Z = 13, VEREDA = 2.6, VEREDA_C = 1.15;
const MG = 1.5;
function estirador(B, W, kc = 1) {
  const E = B.map(([a, b]) => W - (b - a));
  let C = E[kc] / 2; for (let i = 0; i < kc; i++) C += E[i]; // el centro de la banda kc no se mueve (v15: en z es la 2, así lo de la v14 queda donde estaba)
  const f = u => {
    let off = 0;
    for (let i = 0; i < B.length; i++) {
      const [a, b] = B[i], w = b - a;
      if (u <= a) break;
      if (u >= b) { off += E[i]; continue; }
      const t = u - a;
      const d = t <= MG ? t : t >= w - MG ? W - (w - t) : MG + (t - MG) * (W - 2 * MG) / (w - 2 * MG);
      return a + off + d - C;
    }
    return u + off - C;
  };
  const inv = X => {
    let off = 0; X += C;
    for (let i = 0; i < B.length; i++) {
      const [a, b] = B[i], w = b - a, A = a + off;
      if (X <= A) break;
      if (X >= A + W) { off += E[i]; continue; }
      const d = X - A;
      const t = d <= MG ? d : d >= W - MG ? w - (W - d) : MG + (d - MG) * (w - 2 * MG) / (W - 2 * MG);
      return a + t;
    }
    return X - off;
  };
  return { f, inv };
}
const SX = estirador(BANDAS_X, ANCHO_X, 1), SZ = estirador(BANDAS_Z, ANCHO_Z, 2);
export const wx = x => OX + SX.f(x), wz = z => OZ + SZ.f(z);
export const ux = xw => SX.inv(xw - OX), uz = zw => SZ.inv(zw - OZ); // mundo → barrio
// coordenada pegada al cordón: si u cae en el margen de una banda, va al borde de la vereda ancha
const cordonDe = (u, B, f, k = VEREDA - 0.35) => {
  for (const [a, b] of B) {
    if (u >= a - 0.01 && u <= a + MG) return f(a) + k;
    if (u <= b + 0.01 && u >= b - MG) return f(b) - k;
  }
  return f(u);
};
export const cx_ = (u, k) => OX + cordonDe(u, BANDAS_X, SX.f, k), cz_ = (u, k) => OZ + cordonDe(u, BANDAS_Z, SZ.f, k);

const Y = new THREE.Vector3(0, 1, 0);
let sem = 31011;
const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
const cil = (r, h, x, y, z, hex, n = 8) => pint(new THREE.CylinderGeometry(r, r, h, n).translate(x, y + h / 2, z), hex);

export function marcoXZ(x, z, ry = 0, y = PISO_B) {
  return new THREE.Matrix4().makeRotationY(ry).setPosition(wx(x), y, wz(z));
}

// manzanas (pads, sin la calzada). plaza y patios van huecos.
export const MANZANAS = [
  { id: 'nw', nombre: 'El conventillo', x0: -58, x1: -41.25, z0: 33.5, z1: 54, color: 0xb9a48a },
  { id: 'n', nombre: 'La escuela', x0: -34.75, x1: -7.25, z0: 33.5, z1: 54, color: 0xc8b89a },
  { id: 'ne', nombre: 'La seccional', x0: -0.75, x1: 58, z0: 33.5, z1: 54, color: 0x9aa8b8 },
  { id: 'dep', nombre: 'El depósito', x0: 33.25, x1: 58, z0: 1.5, z1: 26.5, color: 0x8a7a5a, caliente: true },
  { id: 'w', nombre: 'Calle Yi', x0: -58, x1: -41.25, z0: 1.5, z1: 26.5, color: 0xd8c39a },
  { id: 'e', nombre: 'La policlínica', x0: 14.6, x1: 26.75, z0: 1.5, z1: 26.5, color: 0xe8ece8, caliente: true },
  { id: 'sw', nombre: 'El Hacha', x0: -58, x1: -7.25, z0: -52, z1: -37.5, color: 0x7a3a2a },
  { id: 'c', nombre: 'Soriano', x0: -58, x1: 58, z0: -30.5, z1: -5.5, color: 0xc8b070 },
  { id: 'se', nombre: 'Pasaje 214', x0: -0.75, x1: 58, z0: -52, z1: -37.5, color: 0xb8a890 },
  // v15 · la fila nueva al sur de 18 de Julio (cada una con su malla y su culling)
  { lejos: 62, id: 'sw2', nombre: 'La Confitería', x0: -58, x1: -41.25, z0: -84, z1: -58.5, color: 0xc9b79c },
  { lejos: 62, id: 'se2', nombre: 'El Palacio', x0: -0.75, x1: 26.75, z0: -84, z1: -58.5, color: 0xd0c2a4 },
  { lejos: 62, id: 'e2', nombre: 'Las galerías', x0: 33.25, x1: 58, z0: -84, z1: -58.5, color: 0xa8a092 },
  { lejos: 62, id: 'av18', nombre: 'Av. 18 de Julio', x0: -58, x1: 58, z0: -84, z1: -52, color: 0x8a8680 } // calzada, plaza y cosas de la franja (no rellena)
];
// cuadras reales (entre calles): veredas, cordón y minimapa
const COLS = [[-58, -41.25], [-34.75, -7.25], [-0.75, 26.75], [33.25, 58]];
const FILAS = [[-52, -37.5], [-30.5, -5.5], [1.5, 26.5], [33.5, 54], [-84, -58.5]]; // v15: la última es la fila nueva
export const CUADRAS = [];
COLS.forEach((c, a) => FILAS.forEach((f, b) => {
  if (b === 2 && a === 1) return; // plaza
  if (b === 4 && a === 1) return; // v15: Plaza Cagancha
  if (b === 2 && a === 2) { CUADRAS.push({ x0: 14.6, x1: c[1], z0: f[0], z1: f[1] }); return; } // plaza + callejón
  if (b === 1 && a === 2) { CUADRAS.push({ x0: c[0], x1: 11.4, z0: f[0], z1: f[1] }, { x0: 14.6, x1: c[1], z0: f[0], z1: f[1] }); return; }
  CUADRAS.push({ x0: c[0], x1: c[1], z0: f[0], z1: f[1] });
}));
// v12: veredas en mundo (las que dan a una calle miden 2.6 m; al callejón o al borde, 1.15)
const ladoAncho = (eje, pos, s) => {
  for (const [a, b] of (eje === 'z' ? BANDAS_Z : BANDAS_X)) if ((s < 0 && Math.abs(pos - b) < 0.05) || (s > 0 && Math.abs(pos - a) < 0.05)) return VEREDA;
  return VEREDA_C;
};
export const VEREDAS_W = [], CORDONES_W = [];
for (const M of CUADRAS.concat([{ x0: -34.75, x1: 11.4, z0: 1.5, z1: 26.5 }, { x0: -34.75, x1: -7.25, z0: -84, z1: -58.5 }])) {
  const x0 = wx(M.x0), x1 = wx(M.x1), z0 = wz(M.z0), z1 = wz(M.z1);
  const L = ladoAncho('x', M.x0, -1), R = ladoAncho('x', M.x1, 1), D = ladoAncho('z', M.z0, -1), U = ladoAncho('z', M.z1, 1);
  VEREDAS_W.push({ x0: x0 - L, z0: z0 - D, x1: x1 + R, z1: z0, ancha: D > 2 }, { x0: x0 - L, z0: z1, x1: x1 + R, z1: z1 + U, ancha: U > 2 },
    { x0: x0 - L, z0, x1: x0, z1, ancha: L > 2 }, { x0: x1, z0, x1: x1 + R, z1, ancha: R > 2 });
  const c = 0.16;
  CORDONES_W.push({ x0: x0 - L, z0: z0 - D, x1: x1 + R, z1: z0 - D + c }, { x0: x0 - L, z0: z1 + U - c, x1: x1 + R, z1: z1 + U },
    { x0: x0 - L, z0: z0 - D, x1: x0 - L + c, z1: z1 + U }, { x0: x1 + R - c, z0: z0 - D, x1: x1 + R, z1: z1 + U });
}
export const ZONAS = [
  { id: 'plaza', nombre: 'Plazoleta Yi', x0: -34.75, x1: 11.4, z0: 1.5, z1: 26.5, caliente: true },
  { id: 'e', nombre: 'La policlínica', x0: 11.4, x1: 26.75, z0: 1.5, z1: 26.5, caliente: true },
  { id: 'dep', nombre: 'El depósito', x0: 30, x1: 58, z0: 1.5, z1: 26.5, caliente: true },
  { id: 'nw', nombre: 'El conventillo', x0: -58, x1: -41.25, z0: 30, z1: 54 },
  { id: 'n', nombre: 'La escuela', x0: -34.75, x1: -7.25, z0: 30, z1: 54 },
  { id: 'ne', nombre: 'La seccional', x0: -0.75, x1: 26.75, z0: 30, z1: 54 },
  { id: 'w', nombre: 'Calle Yi', x0: -58, x1: -38, z0: 1.5, z1: 26.5 },
  { id: 'cj', nombre: 'El callejón', x0: 11.4, x1: 14.6, z0: -30.5, z1: 1.5 },
  { id: 'sw', nombre: 'El Hacha', x0: -58, x1: -41.25, z0: -52, z1: -30.5 },
  { id: 's', nombre: 'Taller y ferretería', x0: -34.75, x1: -7.25, z0: -52, z1: -30.5 },
  { id: 'sur', nombre: 'Calle Ciudadela', x0: -58, x1: 58, z0: -37.6, z1: -30.4 },
  { id: 'cagancha', nombre: 'Plaza Cagancha', x0: -34.75, x1: -7.25, z0: -84, z1: -58.5, caliente: true },
  { id: 'av18', nombre: 'Av. 18 de Julio', x0: -58, x1: 58, z0: -58.6, z1: -51.9 },
  { id: 'sw2', nombre: 'La Confitería', x0: -58, x1: -41.25, z0: -84, z1: -58.5 },
  { id: 'se2', nombre: 'El Palacio', x0: -0.75, x1: 26.75, z0: -84, z1: -58.5 },
  { id: 'e2', nombre: 'Las galerías', x0: 33.25, x1: 58, z0: -84, z1: -58.5 }
];
// v15 · Plaza Cagancha: la Columna de la Paz al medio y el puesto sanitario del Ejército (botín, custodiado)
export const CAGANCHA = { x0: -34.75, x1: -7.25, z0: -84, z1: -58.5, cx: -21, cz: -71.25 };
export const PUESTO15 = { x: -14.2, z: -77.2, ry: Math.PI + 0.08 }; // la boca de la carpa mira a la plaza

// locales: x,z = centro en coords de barrio; ry gira el frente (local −Z).
// puerta en z local = −p/2.
export const LOCALES_POS = {
  casa:        { x: -45.25,z: 46.0, ry: -Math.PI / 2,w: 9,  p: 8,   nombre: 'CASA DE LOS MÉNDEZ', color: 0xb9a48a, toldo: 0x5a4a3a, pisos: 2 },
  conventillo: { x: -49.6, z: 37.5, ry: 0,           w: 10, p: 8,   nombre: 'CONVENTILLO YI 214', color: 0xc4a882, toldo: 0x6a3a2a, pisos: 2 },
  escuela:     { x: -21.0, z: 38.3, ry: 0,           w: 14, p: 9,   nombre: 'ESCUELA Nº 17', color: 0xd2c4a0, toldo: 0x3a5a8a },
  comisaria:   { x: 13.0,  z: 38.2, ry: 0,           w: 12, p: 9,   nombre: 'SECCIONAL 10ª', color: 0x9aa8b8, toldo: 0x1a3a7a },
  deposito:    { x: 41.25, z: 10.4, ry: Math.PI / 2, w: 14, p: 16, nombre: 'DEPÓSITO ADUANERO', color: 0x8a7a5a, toldo: 0x4a3a20, cerrado: 'rompible' },
  almacen:     { x: -45.25,z: 14.0, ry: -Math.PI / 2,w: 10, p: 8,  nombre: 'ALMACÉN DON TITO', color: 0xd8c39a, toldo: 0x2a7a3a },
  kiosco:      { x: -43.5, z: 6.2,  ry: -Math.PI / 2,w: 5,  p: 4.5, nombre: 'KIOSCO LA ESQUINA', color: 0xe0b040, toldo: 0xc83a2a },
  farmacia:    { x: 18.2,  z: 8.0,  ry: Math.PI / 2, w: 8,  p: 7,   nombre: 'FARMACIA YI', color: 0xe8ece8, toldo: 0x2a9a5a },
  policlinica: { x: 19.1,  z: 18.4, ry: Math.PI / 2, w: 10, p: 9,   nombre: 'POLICLÍNICA CORAZÓN DE MARÍA', color: 0xe8f0ee, toldo: 0x1a7a5a, cerrado: 'llave-poli' },
  boliche:     { x: -49.6, z: -41.6, ry: Math.PI,    w: 10, p: 8,   nombre: 'BOLICHE EL HACHA', color: 0x7a3a2a, toldo: 0x1a1a1a },
  ferreteria:  { x: -27.0, z: -41.6, ry: Math.PI,    w: 9,  p: 8,   nombre: 'FERRETERÍA EL TORNILLO', color: 0xc8b070, toldo: 0xd08a20 },
  garaje:      { x: -12.0, z: -42.1, ry: Math.PI,    w: 10, p: 9,   nombre: 'GARAJE EL POCHO', color: 0x8a7a66, toldo: 0x3a3a3a },
  parada:      { x: -9.4,  z: -29.8, ry: 0,          w: 6,  p: 2.4, nombre: 'PARADA 121 · CIUDADELA', color: 0x8a9aa8, toldo: 0x3a6a9a, abierta: true },
  confiteria:  { x: -49.6, z: -62.6, ry: Math.PI,    w: 10, p: 8,   nombre: 'CONFITERÍA LA PAZ', color: 0xd8c8a8, toldo: 0x7a1a2a } // v15 · 18 de Julio
};

export const NPC_POS = {
  ruben: { x: -38.6, z: 8.2, ry: Math.PI / 2 },
  negra: { x: -54.6, z: 32.2, ry: 0 },
  pocho: { x: -18.5, z: -32.2, ry: 0.15 },
  facu:  { x: 13.0, z: -8.4, ry: 0 },
  chela: { x: -9.0, z: -28.6, ry: 0 }
};

export const SPAWN_J = { x: -12, z: -42.4, yaw: Math.PI }; // v11.1: te despertás en el garaje del Pocho, mirando la cortina // calle Ciudadela, mira al norte (comercios a la izquierda, plaza al fondo)
export const ESCAPE = { x: -4, z: 51.2, ry: 0 };

// huecos (patios, plaza, pasajes) que NO se rellenan con macizo
const HUECOS = [
  { x0: -34.75, x1: 11.4, z0: 1.5, z1: 26.5 },           // plaza
  { x0: 11.4, x1: 14.6, z0: -30.5, z1: 26.5 },           // callejón
  { x0: 33.25, x1: 56.0, z0: 18.6, z1: 26.5 },           // playa de contenedores del depósito
  { x0: -54.0, x1: -45.0, z0: -49.2, z1: -46.2 },        // patio del Hacha (fondo)
  { x0: -7.25, x1: -0.75, z0: 13, z1: 16 },              // pasaje corto (si quedara)
  { x0: -34.75, x1: -7.25, z0: -84, z1: -58.5 }          // v15: Plaza Cagancha
];

// las calzadas nunca se rellenan con macizo (aunque una manzana las roce)
const CALLES = [
  { x0: X0 - 4, x1: X1 + 4, z0: -58.6, z1: -51.9 },   // v15: 18 de Julio
  { x0: X0 - 4, x1: X1 + 4, z0: -37.6, z1: -30.4 },
  { x0: X0 - 4, x1: X1 + 4, z0: -5.6,  z1: 1.6 },
  { x0: X0 - 4, x1: X1 + 4, z0: 26.4,  z1: 33.6 },
  { x0: -41.35, x1: -34.65, z0: Z0 - 4, z1: Z1 + 4 },
  { x0: -7.35,  x1: -0.65,  z0: Z0 - 4, z1: Z1 + 4 },
  { x0: 26.65,  x1: 33.35,  z0: Z0 - 4, z1: Z1 + 4 }
];

function enHueco(x, z) {
  for (const h of HUECOS) if (x >= h.x0 && x <= h.x1 && z >= h.z0 && z <= h.z1) return true;
  for (const h of CALLES) if (x >= h.x0 && x <= h.x1 && z >= h.z0 && z <= h.z1) return true;
  return false;
}
function cruzaVia(x0, z0, x1, z1) {
  for (const h of HUECOS.concat(CALLES)) {
    if (Math.max(0, Math.min(x1, h.x1) - Math.max(x0, h.x0)) > 0.3 && Math.max(0, Math.min(z1, h.z1) - Math.max(z0, h.z0)) > 0.3) return true;
  }
  return false;
}

// v12: qué ropa tiene un finado según dónde está (el oficio del lugar más cercano)
const LUGAR_LOCAL = { confiteria: 'boliche', farmacia: 'salud', policlinica: 'salud', garaje: 'taller', ferreteria: 'taller', comisaria: 'poli', boliche: 'boliche', almacen: 'boliche', kiosco: 'boliche', escuela: 'escuela', deposito: 'deposito' };
export function lugarDe(x, z) {
  let mejor = 'barrio', dm = 13 * 13;
  for (const id in LOCALES_POS) { const L = LOCALES_POS[id], d = (L.x - x) ** 2 + (L.z - z) ** 2; if (d < dm && LUGAR_LOCAL[id]) { dm = d; mejor = LUGAR_LOCAL[id]; } }
  if (x > 11.4 && x < 14.6 && z > 1.5 && z < 26.5) mejor = 'salud'; // el callejón de la policlínica
  if (z < -52.5 && mejor === 'barrio') mejor = (x - PUESTO15.x) ** 2 + (z - PUESTO15.z) ** 2 < 14 * 14 ? 'poli' : 'avenida'; // v15: 18 de Julio (oficinistas, turistas) y el puesto (milicos/policías)
  return mejor;
}
export function crearBarrio(ctx) {
  sem = 31011;
  const geo = ctx.geo, edif = ctx.edif; // edif[id] = []
  for (const M of MANZANAS) edif[M.id] = edif[M.id] || [];
  const I = new THREE.Matrix4(); // identidad: bloque() en coords mundo (x,z ya en mundo)
  const Mw = (x, z, ry = 0) => marcoXZ(x, z, ry);

  const pisoCaja = (w, h, d, x, z, hex, y = 0) => geo.push(caja(w, h, d, wx(x), PISO_B + y, wz(z), hex));
  const bloqueW = (x, z, w, d, top) => ctx.bloque(I, wx(x), wz(z), w, d, top);

  // ----- suelo (v12, en coords de mundo): calzada ancha, veredas de 2.6 m con cordón, cebras -----
  const rectW = (x0, z0, x1, z1, h, hex, y = 0, k = 1) => geo.push(caja(x1 - x0, h, z1 - z0, (x0 + x1) / 2, PISO_B + y, (z0 + z1) / 2, hex, k));
  rectW(wx(X0 - 4), wz(Z0 - 4), wx(X1 + 4), wz(Z1 + 4), 0.06, 0x3a3a3c, -0.06); // losa base
  for (const [a, b] of BANDAS_Z) rectW(wx(X0 - 1), wz(a) - 0.1, wx(X1 + 1), wz(b) + 0.1, 0.04, 0x2c2c2e); // calles H
  for (const [a, b] of BANDAS_X) rectW(wx(a) - 0.1, wz(Z0), wx(b) + 0.1, wz(Z1), 0.04, 0x2c2c2e);     // calles V
  rectW(wx(11.3), wz(-31), wx(14.7), wz(27), 0.04, 0x353330);                                          // callejón
  // parches de asfalto viejo y manchas de aceite (rompen el gris parejo de la calzada ancha)
  for (const [a, b] of BANDAS_Z) for (let x = X0 + 6; x < X1 - 6; x += 9 + rnd() * 8) {
    const zc = (wz(a) + wz(b)) / 2 + (rnd() - 0.5) * 5, L = 1.5 + rnd() * 3, A = 0.8 + rnd() * 1.6;
    rectW(wx(x) - L / 2, zc - A / 2, wx(x) + L / 2, zc + A / 2, 0.006, rnd() < 0.5 ? 0x29292b : 0x303032, 0.04);
  }
  for (const [a, b] of BANDAS_X) for (let z = Z0 + 6; z < Z1 - 6; z += 9 + rnd() * 8) {
    const xc = (wx(a) + wx(b)) / 2 + (rnd() - 0.5) * 5, L = 1.5 + rnd() * 3, A = 0.8 + rnd() * 1.6;
    rectW(xc - A / 2, wz(z) - L / 2, xc + A / 2, wz(z) + L / 2, 0.006, rnd() < 0.5 ? 0x29292b : 0x303032, 0.04);
  }
  // veredas (anillo por cuadra; ancho según dé a una calle o al callejón/borde) + cordón
  for (const V of VEREDAS_W) rectW(V.x0, V.z0, V.x1, V.z1, 0.07, 0x8a8680);
  for (const C of CORDONES_W) rectW(C.x0, C.z0, C.x1, C.z1, 0.09, 0xb4ada2);
  // juntas de las baldosas de la vereda (líneas finas cada 1.6 m, solo en las anchas)
  for (const V of VEREDAS_W) if (V.ancha) {
    const largoX = V.x1 - V.x0 > V.z1 - V.z0;
    if (largoX) for (let x = V.x0 + 1.6; x < V.x1 - 0.4; x += 1.6) rectW(x - 0.03, V.z0, x + 0.03, V.z1, 0.004, 0x6e6a64, 0.07);
    else for (let z = V.z0 + 1.6; z < V.z1 - 0.4; z += 1.6) rectW(V.x0, z - 0.03, V.x1, z + 0.03, 0.004, 0x6e6a64, 0.07);
  }
  // cebras en cada cruce y línea punteada al medio de cada calle
  const BLANCO = 0xd6d2c6, yP = 0.04;
  for (const [xa, xb] of BANDAS_X) for (const [za, zb] of BANDAS_Z) {
    const X0w = wx(xa) + VEREDA + 0.3, X1w = wx(xb) - VEREDA - 0.3, Z0w = wz(za) + VEREDA + 0.3, Z1w = wz(zb) - VEREDA - 0.3;
    for (const zc of [wz(za) - 2.2, wz(zb) + 2.2]) for (let x = X0w + 0.25; x < X1w; x += 1.0) rectW(x - 0.25, zc - 1.4, x + 0.25, zc + 1.4, 0.006, BLANCO, yP, 0.8 + rnd() * 0.25);
    for (const xc of [wx(xa) - 2.2, wx(xb) + 2.2]) for (let z = Z0w + 0.25; z < Z1w; z += 1.0) rectW(xc - 1.4, z - 0.25, xc + 1.4, z + 0.25, 0.006, BLANCO, yP, 0.8 + rnd() * 0.25);
  }
  const enCruce = (x, z) => BANDAS_X.some(([a, b]) => x > wx(a) - 4.5 && x < wx(b) + 4.5) && BANDAS_Z.some(([a, b]) => z > wz(a) - 4.5 && z < wz(b) + 4.5);
  for (const [a, b] of BANDAS_Z) { const zc = (wz(a) + wz(b)) / 2; for (let x = wx(X0 + 3); x < wx(X1 - 3); x += 6) if (!enCruce(x, zc)) rectW(x - 1.1, zc - 0.07, x + 1.1, zc + 0.07, 0.006, BLANCO, yP, 0.6 + rnd() * 0.3); }
  for (const [a, b] of BANDAS_X) { const xc = (wx(a) + wx(b)) / 2; for (let z = wz(Z0 + 3); z < wz(Z1 - 3); z += 6) if (!enCruce(xc, z) && !(z > wz(1.5) && z < wz(26.5) && a < 0 && a > -10)) rectW(xc - 0.07, z - 1.1, xc + 0.07, z + 1.1, 0.006, BLANCO, yP, 0.6 + rnd() * 0.3); }
  // plaza: damero completo (baldosas de 2.2 × 2.0 en todo el rectángulo)
  { const x0 = wx(-34.75), x1 = wx(11.4), z0 = wz(1.5), z1 = wz(26.5);
    const na = Math.round((x1 - x0) / 2.3), nb = Math.round((z1 - z0) / 2.08), pa = (x1 - x0) / na, pb = (z1 - z0) / nb;
    for (let a = 0; a < na; a++) for (let b = 0; b < nb; b++) { const x = x0 + pa * (a + 0.5), z = z0 + pb * (b + 0.5); rectW(x - pa / 2 + 0.05, z - pb / 2 + 0.05, x + pa / 2 - 0.05, z + pb / 2 - 0.05, 0.05, (a + b) % 2 ? 0x9a9488 : 0xb0aa9a); }
  }
  // v15 · Plaza Cagancha: baldosa roja y gris en damero, con un anillo claro alrededor de la columna
  { const x0 = wx(-34.75), x1 = wx(-7.25), z0 = wz(-84), z1 = wz(-58.5);
    const na = Math.round((x1 - x0) / 2.3), nb = Math.round((z1 - z0) / 2.08), pa = (x1 - x0) / na, pb = (z1 - z0) / nb;
    for (let a = 0; a < na; a++) for (let b = 0; b < nb; b++) { const x = x0 + pa * (a + 0.5), z = z0 + pb * (b + 0.5); rectW(x - pa / 2 + 0.05, z - pb / 2 + 0.05, x + pa / 2 - 0.05, z + pb / 2 - 0.05, 0.05, (a + b) % 2 ? 0x9a6a5a : 0xa8a49a); }
  }
  // patios: playa del depósito y patio del Hacha
  rectW(wx(33.25), wz(18.6), wx(55.95), wz(26.5), 0.05, 0x4a4842);
  rectW(wx(-53.75), wz(-49.1), wx(-45.25), wz(-46.3), 0.05, 0x5a4a3a);

  // ----- macizos: rellenan la manzana menos locales y huecos -----
  function macizo(id, x0, z0, x1, z1, h, color) {
    if (x1 - x0 < 1.4 || z1 - z0 < 1.4) return;
    if (enHueco((x0 + x1) / 2, (z0 + z1) / 2)) return;
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const g = edif[id] || geo;
    g.push(caja(w, h, d, wx(cx), PISO_B, wz(cz), color));
    // techo chapa
    g.push(caja(w + 0.3, 0.12, d + 0.3, wx(cx), PISO_B + h, wz(cz), 0x4a4a50, 0.85));
    // cornisa
    g.push(caja(w + 0.4, 0.28, d + 0.4, wx(cx), PISO_B + h - 0.45, wz(cz), new THREE.Color(color).multiplyScalar(0.78).getHex()));
    // fachadas: solo las caras que dan a una calle, plaza o patio (las medianeras no se ven)
    const filas = Math.max(1, Math.floor((h - 3.2) / 2.7));
    const fachada = (eje, pos, a0, a1, s) => {
      // eje 'z': cara en z = pos, se extiende en x (a0..a1); s = hacia afuera (+1/-1)
      const L = a1 - a0; if (L < 2.2) return;
      const afuera = eje === 'z' ? [(a0 + a1) / 2, pos + s * 1.8] : [pos + s * 1.8, (a0 + a1) / 2];
      if (!enHueco(afuera[0], afuera[1])) return;
      // v15: la cara de atrás de las manzanas de la v14 que ahora da a 18 de Julio va a la malla de la avenida (culling propio)
      const gF = eje === 'z' && s < 0 && Math.abs(pos - Z0_V14) < 0.01 ? (edif.av18 || (edif.av18 = [])) : g;
      const P = (u, y, ww, hh, dd, hex, k = 1, sal = 0) => { const off = pos + s * (dd / 2 + sal); gF.push(eje === 'z' ? caja(ww, hh, dd, wx(u), PISO_B + y, wz(off), hex, k) : caja(dd, hh, ww, wx(off), PISO_B + y, wz(u), hex, k)); };
      const n = Math.max(1, Math.round(L / 3.1)), paso = L / n;
      // planta baja: zócalo oscuro, cortinas metálicas o puertas, pintadas y afiches
      P((a0 + a1) / 2, 0, L, 0.9, 0.06, new THREE.Color(color).multiplyScalar(0.55).getHex());
      for (let i = 0; i < n; i++) {
        const u = a0 + (i + 0.5) * paso, r = rnd();
        if (r < 0.45) { P(u, 0.05, Math.min(2.4, paso - 0.5), 2.3, 0.08, 0x6a6c70, 0.8 + rnd() * 0.3); for (let k = 0; k < 6; k++) P(u, 0.3 + k * 0.36, Math.min(2.4, paso - 0.5), 0.03, 0.1, 0x4a4c50); }
        else if (r < 0.75) { P(u, 0, 1.1, 2.2, 0.08, 0x3a2a1c); P(u, 2.2, 1.4, 0.18, 0.14, 0x8a8478); }
        else { P(u, 0.9, 1.3, 1.2, 0.07, 0x1a222c); for (let k = 0; k < 4; k++) P(u - 0.5 + k * 0.33, 0.9, 0.04, 1.2, 0.1, 0x2a2a2a); }
        if (rnd() < 0.3) P(u + (rnd() - 0.5) * paso * 0.5, 0.4 + rnd() * 0.6, 0.6 + rnd() * 1.2, 0.4 + rnd() * 0.5, 0.02, [0xc83a2a, 0x2a6ac8, 0xe8d040, 0x30a050, 0xe8e2cc][rnd() * 5 | 0], 0.8, 0.06);
      }
      // pisos altos: ventanas con marco, algunas prendidas, otras tapiadas, balcones
      for (let f = 0; f < filas; f++) for (let i = 0; i < n; i++) {
        const u = a0 + (i + 0.5) * paso, y = 3.4 + f * 2.7, r = rnd();
        P(u, y - 0.12, 1.2, 0.1, 0.16, 0xb0a898);           // alféizar
        // marco de la ventana (todas)
        P(u, y - 0.08, 1.12, 0.08, 0.08, 0x3a342c); P(u, y + 1.25, 1.12, 0.08, 0.08, 0x3a342c);
        P(u - 0.52, y, 0.08, 1.25, 0.08, 0x3a342c); P(u + 0.52, y, 0.08, 1.25, 0.08, 0x3a342c);
        if (r < 0.16) {
          const hex = [0xffc070, 0xffd090, 0xffa050, 0xe8c878, 0xffb060][rnd() * 5 | 0];
          const q = eje === 'z' ? caja(0.95, 1.25, 0.04, wx(u), PISO_B + y, wz(pos + s * 0.04), hex) : caja(0.04, 1.25, 0.95, wx(pos + s * 0.04), PISO_B + y, wz(u), hex);
          ctx.luz.push(q);
        } else if (r < 0.28) { for (let k = 0; k < 3; k++) P(u, y + 0.15 + k * 0.38, 1.1, 0.26, 0.08, 0x7a5a38, 0.8 + rnd() * 0.3); }
        else { P(u, y, 0.95, 1.25, 0.06, 0x141a22, 0.7 + rnd() * 0.4); if (rnd() < 0.45) { P(u, y + 0.6, 0.95, 0.04, 0.07, 0x2a2a2a); P(u, y, 0.04, 1.25, 0.07, 0x2a2a2a); } }
        if (f === 0 && rnd() < 0.32) {
          P(u, y - 0.25, 1.6, 0.1, 0.7, 0x8a8478); P(u, y - 0.15, 1.6, 0.06, 0.04, 0x2a2a2a, 1, 0.66); P(u, y + 0.75, 1.6, 0.05, 0.04, 0x2a2a2a, 1, 0.66);
          if (rnd() < 0.55) { // ropa tendida en el balcón
            const colR = [0x3a4a8a, 0x8a2a2a, 0xc8c0b0, 0x2a5a3a, 0x6a3a6a][rnd() * 5 | 0];
            P(u - 0.25, y - 0.15, 0.35, 0.55, 0.04, colR, 1, 0.35);
            if (rnd() < 0.6) P(u + 0.3, y - 0.1, 0.3, 0.45, 0.04, [0xd8d0c0, 0x4a4a8a, 0x8a3a2a][rnd() * 3 | 0], 1, 0.3);
          }
        }
      }
      if (rnd() < 0.5) P(a0 + 0.25, 0, 0.12, h - 0.3, 0.12, 0x4a4a4a); // caño de bajada
    };
    fachada('z', z0, x0, x1, -1); fachada('z', z1, x0, x1, 1);
    fachada('x', x0, z0, z1, -1); fachada('x', x1, z0, z1, 1);
    bloqueW(cx, cz, w, d, h + 0.2);
  }

  // rastros de locales para no taparlos
  const huellas = Object.values(LOCALES_POS).map(L => {
    const c = Math.cos(L.ry), s = Math.sin(L.ry);
    // AABB con margen (frente es -Z local)
    const hw = L.w / 2 + 0.6, hp = L.p / 2 + 0.8;
    const xs = [], zs = [];
    for (const [lx, lz] of [[-hw, -hp], [hw, -hp], [-hw, hp], [hw, hp]]) {
      xs.push(L.x + c * lx + s * lz); zs.push(L.z - s * lx + c * lz);
    }
    return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
  });
  const tapaLocal = (x0, z0, x1, z1) => {
    for (const h of huellas) {
      const ox = Math.max(0, Math.min(x1, h.x1) - Math.max(x0, h.x0));
      const oz = Math.max(0, Math.min(z1, h.z1) - Math.max(z0, h.z0));
      if (ox > 0.4 && oz > 0.4) return true;
    }
    return false;
  };

  function rellenar(M) {
    const paso = 5.2;
    for (let x = M.x0; x < M.x1 - 0.8; x += paso) for (let z = M.z0; z < M.z1 - 0.8; z += paso) {
      const x1 = Math.min(M.x1, x + paso - 0.15), z1 = Math.min(M.z1, z + paso - 0.15);
      if (enHueco((x + x1) / 2, (z + z1) / 2) || cruzaVia(x, z, x1, z1)) continue;
      const h = 5.6 + ((Math.abs(x * 13 + z * 7) | 0) % 5) * 1.15 + (M.id === 'dep' ? 2 : 0);
      const col = new THREE.Color(M.color).offsetHSL(0, 0, ((x + z) % 3) * 0.02 - 0.04).getHex();
      // pegado a un local: se parte en pedazos para no dejar baldíos detrás
      const trozo = (a0, b0, a1, b1) => {
        if (!tapaLocal(a0, b0, a1, b1)) { macizo(M.id, a0, b0, a1, b1, h, col); return; }
        if (a1 - a0 < 2.6 && b1 - b0 < 2.6) return;
        const am = (a0 + a1) / 2, bm = (b0 + b1) / 2;
        trozo(a0, b0, am, bm); trozo(am, b0, a1, bm); trozo(a0, bm, am, b1); trozo(am, bm, a1, b1);
      };
      trozo(x, z, x1, z1);
    }
  }
  // se rellena por cuadra (nunca cruza una calle) y la malla va a la manzana que la contiene
  for (const Q of CUADRAS) { const cx = (Q.x0 + Q.x1) / 2, cz = (Q.z0 + Q.z1) / 2, Mz = MANZANAS.find(m => cx >= m.x0 && cx <= m.x1 && cz >= m.z0 && cz <= m.z1) || MANZANAS[7]; rellenar({ ...Q, id: Mz.id, color: Mz.color }); }

  // ----- plaza: fuente, bancos, faroles, sangre -----
  { const g = geo;
    g.push(cil(2.1, 0.45, wx( -12), PISO_B, wz(14), 0xb0aaa0, 14));
    g.push(cil(1.5, 0.7, wx(-12), PISO_B, wz(14), 0x8a9aa8, 12));
    g.push(cil(0.35, 1.6, wx(-12), PISO_B + 0.7, wz(14), 0xc8c0b0, 8));
    bloqueW(-12, 14, 4.2, 4.2, 1.1);
    // bancos
    for (const [x, z, ry] of [[-20, 8, 0], [-20, 20, Math.PI], [-5, 8, 0], [-5, 20, Math.PI], [-24, 14, Math.PI / 2], [0, 14, -Math.PI / 2]]) {
      const M = Mw(x, z, ry);
      const b = [caja(1.8, 0.12, 0.5, 0, 0.42, 0, 0x6a5a3a), caja(0.12, 0.42, 0.5, -0.8, 0, 0, 0x4a4a4a), caja(0.12, 0.42, 0.5, 0.8, 0, 0, 0x4a4a4a)];
      for (const q of b) g.push(q.applyMatrix4(M));
      ctx.bloque(M, 0, 0, 1.8, 0.5, 0.5);
    }
    // árbol seco (plaza)
    for (const [x, z] of [[-28, 22], [6, 22], [-28, 6], [6, 6]]) {
      g.push(cil(0.22, 3.4, wx(x), PISO_B, wz(z), 0x4a3a28, 6));
      g.push(caja(1.6, 0.5, 0.7, wx(x), PISO_B + 3.2, wz(z), 0x3a4a2a, 0.6));
      bloqueW(x, z, 0.5, 0.5, 3.4);
    }
  }

  // ----- bordes: barricadas, ómnibus, escombros (cierres reales) -----
  const auto = (x, z, ry, hex, volcado) => {
    const M = Mw(x, z, ry), g = [caja(1.8, 0.7, 4.2, 0, 0.3, 0, hex), caja(1.6, 0.6, 2.0, 0, 1.0, 0.2, hex, 0.85), caja(1.5, 0.45, 0.05, 0, 1.05, -0.82, 0x1a2a3a), caja(1.5, 0.45, 0.05, 0, 1.05, 1.22, 0x1a2a3a)];
    for (const [a, b] of [[-1, -1.3], [1, -1.3], [-1, 1.3], [1, 1.3]]) g.push(pint(new THREE.CylinderGeometry(0.33, 0.33, 0.22, 10).rotateZ(Math.PI / 2).translate(a * 0.85, 0.33, b), 0x111111));
    g.push(caja(1.7, 0.12, 0.25, 0, 0.4, -2.15, 0x8a8a8a), caja(0.3, 0.14, 0.04, -0.6, 0.6, -2.11, 0xfff2c0), caja(0.3, 0.14, 0.04, 0.6, 0.6, -2.11, 0xfff2c0));
    for (const q of (volcado ? g.map(gg => { const m = new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0.9, 0); return gg.applyMatrix4(m); }) : g)) geo.push(q.applyMatrix4(M));
    ctx.bloque(M, 0, 0, volcado ? 1.8 : 1.8, volcado ? 1.8 : 4.2, volcado ? 1.8 : 1.6);
    return M;
  };
  const bus = (x, z, ry, linea) => {
    const M = Mw(x, z, ry), g = [caja(2.5, 2.6, 11.5, 0, 0.35, 0, 0xf0f0ec), caja(2.52, 0.35, 11.52, 0, 0.9, 0, 0xc8202a), caja(2.52, 0.12, 11.52, 0, 1.35, 0, 0x2a4a9a), caja(2.54, 0.85, 10.2, 0, 1.75, 0.4, 0x1a2a3a)];
    for (const b of [-3.6, 3.6]) for (const a of [-1, 1]) g.push(pint(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 12).rotateZ(Math.PI / 2).translate(a * 1.2, 0.5, b), 0x111111));
    g.push(caja(2.3, 0.85, 0.05, 0, 1.75, -5.77, 0x1a2a3a));
    for (const q of g) geo.push(q.applyMatrix4(M));
    ctx.cartel('CUTCSA · ' + linea, '#1a1a1a', '#ffb020', 1.8, 0.3, 0, 2.7, -5.8, Math.PI, M);
    for (let zz = -5; zz <= 5; zz += 1.25) ctx.bloque(M, 0, zz, 2.5, 1.25, 2.95);
    return M;
  };
  const barricada = (x, z, ry, largo = 4) => {
    const M = Mw(x, z, ry), g = [];
    for (let t = -largo / 2 + 0.3; t < largo / 2; t += 0.6) {
      g.push(caja(0.58, 0.28, 0.42, t, 0, 0, 0xa89a6a, 0.85 + rnd() * 0.2));
      g.push(caja(0.58, 0.28, 0.42, t + 0.15, 0.28, 0, 0xb8a87a, 0.8 + rnd() * 0.2));
    }
    g.push(caja(largo * 0.8, 0.08, 0.2, 0, 0.7, -0.05, 0x8a6a3a));
    for (const t of [-largo / 2 - 0.4, largo / 2 + 0.4]) g.push(pint(new THREE.TorusGeometry(0.32, 0.12, 6, 10).rotateX(Math.PI / 2).translate(t, 0.14, 0.1), 0x151515));
    for (const q of g) geo.push(q.applyMatrix4(M));
    for (let t = -largo / 2; t <= largo / 2 + 0.01; t += 0.7) ctx.bloque(M, t, 0, 0.7, 0.5, 0.7);
    return M;
  };
  const escombro = (x, z, s = 2) => {
    const M = Mw(x, z, rnd() * 6);
    for (let k = 0; k < 5; k++) geo.push(caja(0.4 + rnd() * 0.8, 0.25 + rnd() * 0.7, 0.35 + rnd() * 0.7, wx(x) + (rnd() - 0.5) * s, PISO_B, wz(z) + (rnd() - 0.5) * s, rnd() > 0.5 ? 0x6a6a68 : 0x8a7a6a));
    bloqueW(x, z, s, s, 1.1);
  };
  const contenedor = (x, z, ry, hex) => {
    const M = Mw(x, z, ry);
    const g = [caja(2.4, 2.5, 6.0, 0, 0, 0, hex), caja(2.42, 0.08, 6.02, 0, 2.5, 0, 0x3a3a3a)];
    for (const q of g) geo.push(q.applyMatrix4(M));
    ctx.bloque(M, 0, 0, 2.4, 6.0, 2.5);
  };

  // perímetro: cada boca de calle que da al borde se cierra con algo físico
  // H (x = ±borde) y V (z = ±borde). El portón norte (x = -4) lo tapa el furgón.
  bus(X0 + 1.4, -34, 0.08, '121'); bus(X0 + 1.4, 30, -0.1, '64');
  barricada(X0 + 0.9, -2, Math.PI / 2, 12.2); escombro(X0 + 2.6, -3.4, 2.4); auto(X0 + 3.6, 0.2, 1.2, 0x5a5a5a, 1);
  bus(X1 - 7.2, -4.35, Math.PI / 2 + 0.05, '185'); bus(X1 - 1.4, 30, -0.06, '21'); // v14: el 185 quedó estacionado de costado y dejó libre el pasaje al Puerto
  contenedor(X1 - 1.6, -34, 0, 0x8a3a2a); barricada(X1 - 3.4, -36.6, Math.PI / 2, 2.4); barricada(X1 - 3.4, -31.4, Math.PI / 2, 2.4);
  bus(-38, Z0 + 1.4, Math.PI / 2 + 0.06, '185'); bus(-4, Z0 + 1.4, Math.PI / 2 - 0.05, '121'); bus(30, Z0 + 1.4, Math.PI / 2, '21');
  bus(-38, Z1 - 1.4, Math.PI / 2 - 0.08, '64');
  contenedor(30, Z1 - 1.6, Math.PI / 2, 0x2a6a8a); escombro(27.8, Z1 - 4, 2.2); barricada(32.6, Z1 - 4.2, 0, 1.8);
  // portón norte: el furgón en el medio y barricadas a los costados
  { const a = wx(-7.25) + 0.25, b = wx(-0.75) - 0.25, va = wx(ESCAPE.x) - 1.2, vb = wx(ESCAPE.x) + 1.2;
    barricada(ux((a + va) / 2), 52.6, 0, va - a - 0.9); barricada(ux((vb + b) / 2), 52.6, 0, b - vb - 0.9); }
  // v12: con las calles anchas, detrás de cada cierre va una fila de New Jersey de borde a borde
  const jersey = (X, Z, ry, largo) => {
    const M = new THREE.Matrix4().makeRotationY(ry).setPosition(X, PISO_B, Z), g = [];
    for (let t = -largo / 2 + 0.6; t < largo / 2; t += 1.25) {
      const k = 0.85 + rnd() * 0.25;
      g.push(caja(1.2, 0.35, 0.62, t, 0, 0, 0x9a968e, k), caja(1.2, 0.5, 0.34, t, 0.35, 0, 0xa8a49a, k), caja(1.2, 0.12, 0.2, t, 0.85, 0, 0xa8a49a, k));
      if (rnd() < 0.5) g.push(caja(0.5, 0.1, 0.35, t, 0.5, -0.01, 0xc8302a, 0.9));
    }
    for (const q of g) geo.push(q.applyMatrix4(M));
    ctx.bloque(M, 0, 0, largo, 0.7, 1.0);
  };
  for (const [a, b] of BANDAS_Z) for (const X of [wx(X0) - 0.5, wx(X1) + 0.5]) { if (a === -5.5 && X > 0) continue; jersey(X, (wz(a) + wz(b)) / 2, Math.PI / 2, wz(b) - wz(a) + 0.4); }
  // v14 · el pasaje al Puerto: New Jersey corridos, el portón de chapa abierto y un callejón con la luz del puerto al fondo
  { const XE = wx(X1) + 0.5, za = wz(-5.5), zg0 = wz(-1.7), zg1 = wz(1.5) + 0.2;
    jersey(XE, (za + zg0) / 2, Math.PI / 2, zg0 - za + 0.4);
    const MP = new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(XE + 0.3, PISO_B, (zg0 + zg1) / 2), gw = zg1 - zg0, g = [];
    for (const sd of [-1, 1]) { g.push(caja(0.22, 3.3, 0.22, sd * gw / 2, 0, 0, 0x3a3a3a));
      const hoja = new THREE.Matrix4().makeRotationY(sd * 1.15).setPosition(sd * gw / 2, 0, 0);
      for (let k = 0; k < 8; k++) g.push(caja(gw / 2 / 8 - 0.01, 2.6, 0.04, -sd * (gw / 2 / 8) * (k + 0.5), 0.1, 0.0, k % 2 ? 0x7a8a8a : 0x6a7a7a, 0.9).applyMatrix4(hoja));
      g.push(caja(gw / 2, 0.08, 0.06, -sd * gw / 4, 1.3, 0, 0x4a4a4a).applyMatrix4(hoja)); }
    g.push(caja(gw + 0.5, 0.5, 0.06, 0, 3.0, 0, 0x2a3a5a));
    for (const q of g) geo.push(q.applyMatrix4(MP));
    ctx.cartel('AL PUERTO · MERCADO →', '#2a3a5a', '#f2ead8', gw, 0.4, 0, 3.25, -0.05, Math.PI, MP);
    for (const z of [zg0 - 0.2, zg1 + 0.2]) geo.push(caja(9, 4.2, 0.3, XE + 5, PISO_B, z, 0x5a524a));            // las paredes del callejón
    geo.push(caja(9, 0.04, zg1 - zg0 + 0.6, XE + 5, PISO_B, (zg0 + zg1) / 2, 0x3a3836), caja(0.3, 4.2, zg1 - zg0 + 0.6, XE + 9.5, PISO_B, (zg0 + zg1) / 2, 0x4a4440));
    ctx.luz.push(caja(0.5, 0.25, 0.25, XE + 6, PISO_B + 3.3, zg0 + 0.05, 0xffd890), caja(1.6, 2.2, 0.05, XE + 9.3, PISO_B + 0.6, (zg0 + zg1) / 2, 0x9ab0b8));
    ctx.halo(XE + 6, PISO_B + 3.1, zg0 + 0.4);
    ctx.bloque(MP, 0, 0.6, gw + 0.4, 0.4, 3.0);
  }
  for (const [a, b] of BANDAS_X) for (const Z of [wz(Z0) - 0.5, wz(Z1) + 0.5]) jersey((wx(a) + wx(b)) / 2, Z, 0, wx(b) - wx(a) + 0.4);
  for (const [x, z] of [[46, -36.4], [-24, 31.6], [20, 28.4], [-36.4, -12], [31.8, -20]]) escombro(x, z, 1.4);

  // ----- v15 · la franja de 18 de Julio: Plaza Cagancha, cierres, autos, la parada y el puesto del Ejército -----
  { const g = geo, C = CAGANCHA;
    // la Columna de la Paz: escalinata, pedestal con placas, fuste de mármol y la estatua de bronce arriba
    g.push(cil(3.0, 0.3, wx(C.cx), PISO_B, wz(C.cz), 0xb8b2a6, 16), cil(2.4, 0.3, wx(C.cx), PISO_B + 0.3, wz(C.cz), 0xc8c2b4, 16));
    g.push(caja(2.6, 2.4, 2.6, wx(C.cx), PISO_B + 0.6, wz(C.cz), 0xd8d2c4), caja(2.9, 0.3, 2.9, wx(C.cx), PISO_B + 3.0, wz(C.cz), 0xc0baac));
    for (const [dx, dz, w, d] of [[0, -1.31, 1.4, 0.03], [0, 1.31, 1.4, 0.03], [-1.31, 0, 0.03, 1.4], [1.31, 0, 0.03, 1.4]]) g.push(caja(w, 0.8, d, wx(C.cx) + dx, PISO_B + 1.3, wz(C.cz) + dz, 0x6a5a3a));
    g.push(cil(0.62, 9.5, wx(C.cx), PISO_B + 3.3, wz(C.cz), 0xe8e4dc, 14), cil(0.8, 0.5, wx(C.cx), PISO_B + 12.8, wz(C.cz), 0xd0cabc, 14));
    g.push(cil(0.32, 1.7, wx(C.cx), PISO_B + 13.3, wz(C.cz), 0x5a6a4a, 8), caja(1.6, 0.14, 0.2, wx(C.cx), PISO_B + 14.6, wz(C.cz), 0x5a6a4a), cil(0.22, 0.35, wx(C.cx), PISO_B + 15.0, wz(C.cz), 0x5a6a4a, 8));
    bloqueW(C.cx, C.cz, 5.6, 5.6, 0.6); bloqueW(C.cx, C.cz, 2.8, 2.8, 15.4);
    // bancos de plaza, canteros con plátanos y faroles de pie
    for (const [x, z, ry] of [[-29, -66, Math.PI / 2], [-29, -76, Math.PI / 2], [-13, -66, -Math.PI / 2], [-21, -63.5, Math.PI], [-26, -80.5, 0]]) {
      const M = Mw(x, z, ry);
      for (const q of [caja(1.8, 0.12, 0.5, 0, 0.42, 0, 0x6a5a3a), caja(1.8, 0.5, 0.08, 0, 0.5, 0.22, 0x6a5a3a), caja(0.12, 0.42, 0.5, -0.8, 0, 0, 0x2a2a2a), caja(0.12, 0.42, 0.5, 0.8, 0, 0, 0x2a2a2a)]) g.push(q.applyMatrix4(M));
      ctx.bloque(M, 0, 0, 1.8, 0.6, 0.6);
    }
    for (const [x, z] of [[-32, -61], [-10, -61], [-32, -81.5], [-24, -61], [-18, -81.5]]) {
      g.push(caja(1.6, 0.35, 1.6, wx(x), PISO_B, wz(z), 0x8a8478), caja(1.4, 0.05, 1.4, wx(x), PISO_B + 0.35, wz(z), 0x3a2a1a));
      g.push(cil(0.2, 3.6, wx(x), PISO_B + 0.35, wz(z), 0x6a5a44, 6));
      for (let k = 0; k < 4; k++) g.push(pint(new THREE.IcosahedronGeometry(1.1 + rnd() * 0.5, 0).scale(1, 0.75, 1).translate(wx(x) + Math.cos(k * 1.7) * (k ? 0.9 : 0), PISO_B + 4.2 + rnd() * 0.8, wz(z) + Math.sin(k * 1.7) * (k ? 0.9 : 0)), [0x4a6a2c, 0x5a7a34, 0x3e5e26][k % 3], 0.85 + rnd() * 0.3));
      bloqueW(x, z, 1.6, 1.6, 0.4); bloqueW(x, z, 0.5, 0.5, 4);
    }
    // el puesto sanitario del Ejército: carpa verde con la cruz, catres, sacos de arena y el cajón con el botín
    { const P = PUESTO15, M = Mw(P.x, P.z, P.ry), VE = 0x6a7a48;
      for (const q of [caja(5.4, 0.1, 4.2, 0, 2.4, 0, VE), caja(5.4, 2.4, 0.06, 0, 0, 2.08, VE, 0.85), caja(0.06, 2.4, 4.2, -2.68, 0, 0, VE, 0.9), caja(0.06, 2.4, 4.2, 2.68, 0, 0, VE, 0.9),
        caja(1.6, 0.06, 4.3, -1.9, 2.5, 0, VE, 1.1), caja(1.6, 0.06, 4.3, 1.9, 2.5, 0, VE, 1.1), caja(1.2, 0.3, 0.02, 0, 1.9, -2.13, 0xf2f2ee), caja(0.3, 1.0, 0.02, 0, 1.55, -2.13, 0xf2f2ee),
        caja(0.6, 0.3, 0.025, 0, 1.9, -2.14, 0xc81a1a), caja(0.2, 0.6, 0.025, 0, 1.75, -2.14, 0xc81a1a),
        caja(0.8, 0.45, 1.9, -1.6, 0, 0.6, 0x5a6a42), caja(0.8, 0.45, 1.9, 1.6, 0, 0.6, 0x5a6a42), caja(0.75, 0.08, 1.5, 1.6, 0.47, 0.7, 0xd8d0c0)]) g.push(q.applyMatrix4(M));
      for (const t of [-2.68, 2.68]) for (const u of [-2.08, 2.08]) g.push(caja(0.08, 2.5, 0.08, t, 0, u, 0x3a3a2a).applyMatrix4(M));
      ctx.bloque(M, 0, 2.08, 5.4, 0.3, 2.4); ctx.bloque(M, -2.68, 0, 0.3, 4.2, 2.4); ctx.bloque(M, 2.68, 0, 0.3, 4.2, 2.4); ctx.bloque(M, -1.6, 0.6, 0.8, 1.9, 0.5); ctx.bloque(M, 1.6, 0.6, 0.8, 1.9, 0.5);
      // el cajón (botín: lo pone mvd.js) y el botiquín grande
      for (const q of [caja(1.3, 0.6, 0.7, 0, 0, 0.9, 0x4a5228), caja(1.32, 0.06, 0.72, 0, 0.6, 0.9, 0x3a4220), caja(0.5, 0.14, 0.01, 0, 0.3, 0.54, 0xe8e0c0)]) g.push(q.applyMatrix4(M));
      ctx.bloque(M, 0, 0.9, 1.3, 0.7, 0.66);
      ctx.luz.push(caja(0.22, 0.3, 0.22, 0, 2.05, 0.2, 0xffe0a0).applyMatrix4(M)); { const h = new THREE.Vector3(0, 2.0, 0.2).applyMatrix4(M); ctx.halo(h.x, h.y, h.z); } // farol a querosén colgado
      ctx.cartel('PUESTO SANITARIO · EJÉRCITO NACIONAL', '#3a4a2a', '#f2ead8', 3.6, 0.36, 0, 2.95, -2.15, Math.PI, M);
      barricada(P.x - 5.0, P.z + 1.0, Math.PI / 2 + 0.1, 3.2); barricada(P.x + 4.4, P.z + 3.6, 0.3, 2.6); barricada(P.x + 4.2, P.z - 2.6, Math.PI / 2, 2.4);
    }
    // otra fogata y una fuente seca en la otra punta de la plaza
    { const M = Mw(-28.6, -71.2); for (const q of [cil(0.32, 0.35, 0, 0, 0, 0x3a3a3a, 10), cil(0.33, 0.04, 0, 0.3, 0, 0x6a2a1a, 10)]) g.push(q.applyMatrix4(M)); ctx.bloque(M, 0, 0, 0.66, 0.66, 0.9);
      for (const q of [caja(0.42, 0.18, 0.42, 0, 0.85, 0, 0xff6a10), caja(0.26, 0.32, 0.26, 0.04, 0.95, -0.03, 0xffa020)]) ctx.luz.push(q.applyMatrix4(M)); const pf = new THREE.Vector3(0, 1.4, 0).applyMatrix4(M); ctx.fuego(pf.x, pf.y, pf.z); }
  }
  // la avenida: refugio de parada del trolebús, kiosco de diarios, un ómnibus cruzado y autos abandonados
  { const MP = Mw(-0.2, -57.5, Math.PI), g = geo;
    for (const q of [caja(4.2, 0.1, 1.5, 0, 2.5, 0, 0x5a6a7a), caja(4.2, 2.1, 0.06, 0, 0.3, 0.72, 0x9ab4c8, 0.8), caja(0.1, 2.5, 0.1, -2.0, 0, -0.6, 0x4a4a4a), caja(0.1, 2.5, 0.1, 2.0, 0, -0.6, 0x4a4a4a), caja(3.0, 0.45, 0.4, 0, 0, 0.45, 0x4a4a4a)]) g.push(q.applyMatrix4(MP));
    ctx.cartel('PARADA · 18 DE JULIO', '#1a3a6a', '#f2ead8', 2.6, 0.3, 0, 2.75, 0, Math.PI, MP); ctx.bloque(MP, 0, 0.6, 4.2, 0.4, 2.5);
    const MK = Mw(18.5, -60.4, 0.05);
    for (const q of [caja(2.4, 2.2, 1.6, 0, 0, 0, 0x2a5a3a), caja(2.7, 0.12, 1.9, 0, 2.2, 0, 0x1a3a2a), caja(2.2, 0.8, 0.05, 0, 0.9, -0.83, 0xe8e0c8, 0.9)]) g.push(q.applyMatrix4(MK));
    ctx.cartel('DIARIOS Y REVISTAS', '#1a3a2a', '#f2ead8', 2.2, 0.28, 0, 2.0, -0.84, Math.PI, MK); ctx.bloque(MK, 0, 0, 2.4, 1.6, 2.3);
  }
  // el fondo del patio del Hacha ahora da a la avenida: tapia de ladrillo con portón de chapa y pintadas
  { const z = -51.75, T = (x0, x1) => { pisoCaja(x1 - x0, 2.7, 0.3, (x0 + x1) / 2, z, 0x8a4a36); pisoCaja(x1 - x0 + 0.1, 0.12, 0.42, (x0 + x1) / 2, z, 0xa89a8a, 2.7); bloqueW((x0 + x1) / 2, z, x1 - x0, 0.3, 2.8); };
    T(-56.6, -51.2); T(-48.6, -43.4); pisoCaja(2.6, 2.4, 0.08, -49.9, z - 0.02, 0x6a7a7a, 0.05); bloqueW(-49.9, z, 2.6, 0.2, 2.5);
    pisoCaja(2.2, 0.9, 0.02, -54, z - 0.16, 0x2a6ac8, 0.8); pisoCaja(1.6, 0.6, 0.02, -45.6, z - 0.16, 0xe8d040, 1.1); }
  bus(4, -55.6, Math.PI / 2 + 0.22, '181'); // el 181 quedó cruzado en la avenida (deja pasar por los dos lados)
  bus(X0 + 1.4, -55.25, 0.06, 'D10'); barricada(X1 - 3.4, -57.6, Math.PI / 2, 2.4); barricada(X1 - 3.4, -52.9, Math.PI / 2, 2.4); contenedor(X1 - 1.6, -55.25, 0, 0x2a6a3a); // cierres de las puntas
  for (const [x, z, ry, hex, v] of [[-30, -54, 0.5 + Math.PI / 2, 0x8a8a8a], [24, -56.8, -0.3 + Math.PI / 2, 0x1a3a6a], [44, -53.6, 0.2, 0xd8d0b8, 1], [-50, -56.6, Math.PI / 2 - 0.1, 0x6a2a2a], [30, -70, 0.1, 0xe8e4da], [-38, -76, -0.4, 0x3a5a3a]]) auto(x, z, ry, hex, v);
  for (const [x, z] of [[-48, -54], [40, -57.4], [-4, -70], [30.4, -62]]) escombro(x, z, 1.4);
  // autos en las calles
  const AUTOS = [
    [-8, -34, 0.4, 0x2a5ab8], [-30, -33, -0.5, 0xe8e4da, 1], [10, -35, 1.1, 0x8a1a1a],
    [30, -20, Math.PI / 2 + 0.3, 0x3a6a3a], [31, 8, -Math.PI / 2, 0xd8b030], [28, 40, 0.6, 0x6a6a7a, 1],
    [-36, -10, Math.PI / 2, 0x1a1a1a], [-39, 18, -0.2 + Math.PI / 2, 0xb83a2a],
    [-20, 29, 0.3, 0x2a3a5a], [8, 31, -0.8, 0xd8d0b8], [-4, 18, 0.2, 0xe8e4da],
    [13, -20, 0.15, 0x4a4a8a], [44, -2, -0.4, 0x8a3a2a]
  ];
  // v12: autos estacionados contra el cordón (la calle ancha deja lugar para estacionar)
  { const P = [], hx = [0x6a2a2a, 0x2a3a4a, 0xc8c0a8, 0x3a5a3a, 0x8a8a8a, 0x1a1a1a, 0x5a4a8a, 0xb88a3a, 0x2a5a8a, 0x8a1a1a, 0xd8d4c8, 0x4a3a2a];
    const ladoZ = (i, x, norte) => { const [a, b] = BANDAS_Z[i + 1]; P.push([wx(x), norte ? wz(b) - VEREDA - 1.15 : wz(a) + VEREDA + 1.15, Math.PI / 2 + (rnd() - 0.5) * 0.08]); };
    const ladoX = (i, z, este) => { const [a, b] = BANDAS_X[i]; P.push([este ? wx(b) - VEREDA - 1.15 : wx(a) + VEREDA + 1.15, wz(z), (rnd() - 0.5) * 0.08]); };
    ladoZ(0, 18, false); ladoZ(0, 52, true); ladoZ(1, -24, true); ladoZ(1, 20, false); ladoZ(2, -50, false); ladoZ(2, 44, true); ladoZ(-1, -20, true); ladoZ(-1, 40, false); ladoZ(-1, 12, false); // v15: -1 = 18 de Julio
    ladoX(0, -20, true); ladoX(0, 44, false); ladoX(1, -16, false); ladoX(1, 40, true); ladoX(2, -44, false); ladoX(2, 22, true);
    P.forEach((p, i) => auto(ux(p[0]), uz(p[1]), p[2], hx[i % hx.length]));
  }
  const autosAlarma = [];
  AUTOS.forEach((a, i) => {
    const M = auto(a[0], a[1], a[2], a[3], a[4]);
    if (i === 2 || i === 6 || i === 12) autosAlarma.push({ x: wx(a[0]), z: wz(a[1]), p: new THREE.Vector3(wx(a[0]), PISO_B + 1, wz(a[1])) });
  });

  // contenedores junto al depósito
  contenedor(40, 23.8, Math.PI / 2 + 0.05, 0x2a6a8a);
  contenedor(52.6, 22.2, 0.04, 0x8a3a2a);
  contenedor(46.2, 20.6, Math.PI / 2 - 0.04, 0xc8a020);

  // ----- utilería de supervivencia: tachos, cables, faroles, basura, alcantarillas -----
  const tacho = (x, z, hex = 0x2a5a3a) => {
    // v13: contenedor de la IM (antes se rotaba alrededor del origen del mundo y terminaba a 2 km: no se veía y además
    // inflaba la malla de la calle, que nunca se podía recortar por cámara). Cuerpo, tapa, ruedas, pedal y franja reflectiva.
    const M = Mw(x, z, (rnd() - 0.5) * 0.5);
    const g = [caja(1.7, 1.12, 1.05, 0, 0.2, 0, hex), caja(1.76, 0.07, 1.12, 0, 1.32, 0.02, 0x1c2a20), caja(1.7, 0.1, 0.03, 0, 0.95, -0.54, 0xe8e2c8),
      caja(1.2, 0.05, 0.12, 0, 0.12, -0.6, 0x3a3a3a)];
    for (const [qx, qz] of [[-0.7, -0.4], [0.7, -0.4], [-0.7, 0.4], [0.7, 0.4]]) g.push(caja(0.08, 0.2, 0.2, qx, 0, qz, 0x161616));
    for (const q of g) geo.push(q.applyMatrix4(M));
    bloqueW(x, z, 1.7, 1.05, 1.35);
  };
  for (const [x, z, h] of [[-32, -31, 0x2a5a3a], [-14.4, -30.6, 0x4a4a4a], [16, -31, 0x2a5a3a], [-32, 2, 0x3a3a3a], [16, 28, 0x2a5a3a], [32, 14, 0x4a4a48], [-42, 28, 0x2a5a3a], [8, -2, 0x3a3a3a]]) tacho(x, z, h);

  // cables entre manzanas (tirantes finos)
  const cable = (x0, z0, x1, z1, y = 5.4) => {
    const X0w = wx(x0), Z0w = wz(z0), X1w = wx(x1), Z1w = wz(z1);
    const L = Math.hypot(X1w - X0w, Z1w - Z0w), ang = Math.atan2(X1w - X0w, Z1w - Z0w);
    const M = new THREE.Matrix4().makeRotationY(ang).setPosition((X0w + X1w) / 2, PISO_B, (Z0w + Z1w) / 2);
    geo.push(caja(0.04, 0.04, L, 0, y - PISO_B, 0, 0x1a1a1a).applyMatrix4(M));
  };
  cable(-41, 26, -35, 33, 5.8); cable(-8, 26, -8, 33, 6.0); cable(14, 26, 26, 33, 5.6);
  cable(-41, 2, -35, -5, 5.5); cable(14, 2, 26, -5, 5.7); cable(-41, -37, -35, -31, 5.4);
  cable(11, 20, 15, 20, 5.2); cable(-20, 26, -20, 33, 6.2);

  // faroles de calle (emisivos en ctx.luz + halo)
  const farol = (x0, z0) => {
    const x = cx_(x0, VEREDA - 0.45), z = cz_(z0, VEREDA - 0.45), M = new THREE.Matrix4().setPosition(x, PISO_B, z);
    geo.push(caja(0.12, 4.6, 0.12, 0, 0, 0, 0x4a4a4a).applyMatrix4(M));
    const lam = caja(0.35, 0.25, 0.35, 0, 4.55, 0, 0xffe8b0);
    ctx.luz.push(lam.applyMatrix4(M));
    ctx.halo(x, PISO_B + 4.7, z); if (ctx.farol) ctx.farol(x, PISO_B + 4.45, z);
    ctx.bloque(I, x, z, 0.25, 0.25, 4.6);
  };
  for (const [x, z] of [[-35.2, -31.2], [-1.2, -31.2], [32.8, -31.2], [-35.2, 0.8], [-1.2, 0.8], [32.8, 0.8], [-35.2, 32.8], [-1.2, 32.8], [32.8, 32.8], [14.8, -10], [14.8, 18], [-20, 14], [4, 14],
    [-35.2, -52.7], [-1.2, -52.7], [32.8, -52.7], [-35.2, -57.8], [32.8, -57.8], [-26, -64], [-16, -79]]) farol(x, z); // v15: 18 de Julio y la plaza

  const fogata = (x, z) => {
    const M = Mw(x, z);
    geo.push(cil(0.32, 0.35, 0, 0, 0, 0x3a3a3a, 10).applyMatrix4(M), cil(0.33, 0.04, 0, 0.3, 0, 0x6a2a1a, 10).applyMatrix4(M));
    ctx.bloque(M, 0, 0, 0.66, 0.66, 0.9);
    for (const q of [caja(0.42, 0.18, 0.42, 0, 0.85, 0, 0xff6a10), caja(0.26, 0.32, 0.26, 0.04, 0.95, -0.03, 0xffa020), caja(0.12, 0.3, 0.12, -0.05, 1.15, 0.05, 0xffd860)]) ctx.luz.push(q.applyMatrix4(M));
    const p = new THREE.Vector3(0, 1.4, 0).applyMatrix4(M); ctx.fuego(p.x, p.y, p.z);
  };
  for (const [x, z] of [[-24, -31], [18, -34], [-28, 8], [8, 24], [30, 18], [-16, -2]]) fogata(x, z);

  // carteles de calle (IM, verdes)
  for (const [x, z, ry, txt] of [
    [-36, -30.8, 0, 'CIUDADELA'], [-6, -30.8, 0, 'YI'], [28, -30.8, 0, 'ANDES'],
    [-36, 1.8, 0, 'SORIANO'], [16, 1.8, 0, 'CONVENCIÓN'],
    [-36, 27.2, Math.PI, 'SAN JOSÉ'], [-6, 27.2, Math.PI, 'YI'],
    [-34.4, -34, Math.PI / 2, 'BVAR. ARTIGAS'], [12, 14, Math.PI / 2, 'PASAJE 214'],
    [-36, -52.3, 0, '18 DE JULIO'], [28, -52.3, 0, '18 DE JULIO'], [-6, -58.2, Math.PI, 'PLAZA CAGANCHA'], [-42, -58.2, Math.PI, 'EJIDO']
  ]) {
    const M = new THREE.Matrix4().makeRotationY(ry).setPosition(cx_(x, VEREDA - 0.5), PISO_B, cz_(z, VEREDA - 0.5));
    geo.push(caja(0.08, 2.6, 0.08, 0, 0, 0, 0x5a5a5a).applyMatrix4(M));
    ctx.cartel(txt, '#1a6a3a', '#ffffff', 1.4, 0.26, 0, 2.5, -0.05, Math.PI, M);
    ctx.bloque(M, 0, 0, 0.2, 0.2, 2.6);
  }

  // basura de vereda: bolsas, cubiertas, cajas, vidrios (visual, sin colisión)
  for (const Q of CUADRAS) {
    const per = 2 * (Q.x1 - Q.x0 + Q.z1 - Q.z0), n = Math.round(per / 9);
    for (let k = 0; k < n; k++) {
      let u = rnd() * per, x, z;
      if (u < Q.x1 - Q.x0) { x = Q.x0 + u; z = Q.z0 - 0.6; } else if ((u -= Q.x1 - Q.x0) < Q.z1 - Q.z0) { x = Q.x1 + 0.6; z = Q.z0 + u; }
      else if ((u -= Q.z1 - Q.z0) < Q.x1 - Q.x0) { x = Q.x0 + u; z = Q.z1 + 0.6; } else { u -= Q.x1 - Q.x0; x = Q.x0 - 0.6; z = Q.z0 + u; }
      if (!enHueco(x, z)) continue;
      const r = rnd(), M = Mw(x, z, rnd() * 6.28);
      if (r < 0.45) for (let q = 0; q < 1 + (rnd() * 3 | 0); q++) geo.push(pint(new THREE.SphereGeometry(0.32, 6, 4).scale(1, 0.75, 1).translate((rnd() - 0.5) * 0.8, 0.22, (rnd() - 0.5) * 0.8), rnd() < 0.6 ? 0x1a1c1a : 0x2a4a2a).applyMatrix4(M));
      else if (r < 0.65) geo.push(pint(new THREE.TorusGeometry(0.3, 0.11, 5, 10).rotateX(Math.PI / 2).translate(0, 0.11, 0), 0x141414).applyMatrix4(M));
      else if (r < 0.85) geo.push(caja(0.6, 0.4, 0.45, 0, 0, 0, 0x9a7a4a, 0.8 + rnd() * 0.3).applyMatrix4(M));
      else for (let q = 0; q < 4; q++) geo.push(caja(0.12, 0.004, 0.08, (rnd() - 0.5) * 0.6, 0.02, (rnd() - 0.5) * 0.6, 0x9ab8c8).applyMatrix4(M));
    }
  }
  // rastros de sangre largos (arrastres)
  for (const [x0, z0, x1, z1] of [[-6, -14, -2, -6], [12.6, -12, 13.4, -2], [-30, 10, -24, 16], [34, 14, 38, 20], [-40, 30, -36, 34], [8, 30, 12, 26]]) {
    for (let k = 0; k < 9; k++) { const tt = k / 8; geo.push(caja(0.35 + rnd() * 0.3, 0.006, 0.5 + rnd() * 0.3, wx(x0 + (x1 - x0) * tt + (rnd() - 0.5) * 0.3), PISO_B + 0.025, wz(z0 + (z1 - z0) * tt), 0x3a0505, 0.8 + rnd() * 0.4)); }
  }
  // sangre y papeles en el piso (visual, en la malla de calle)
  const mancha = (x, z, s, hex) => {
    for (let k = 0; k < 5; k++) geo.push(caja((0.2 + rnd() * 0.5) * s, 0.006, (0.15 + rnd() * 0.4) * s, wx(x) + (rnd() - 0.5) * s, PISO_B + 0.02, wz(z) + (rnd() - 0.5) * s, hex, 0.8 + rnd() * 0.4));
  };
  for (const [x, z, s] of [[-12, 10, 2.2], [-8, 18, 1.6], [16, 12, 1.8], [-4, -20, 1.2], [13, -4, 1.4], [40, 20, 2], [-48, 14, 1], [-20, -40, 1.3], [4, 40, 1.1]]) mancha(x, z, s, 0x4a0606);
  for (const [x, z] of [[-10, 6], [0, 20], [13, 4], [-30, -36], [20, -32], [-40, 20]]) mancha(x, z, 1.1, 0xe8e2cc);

  // alcantarillas (puntos de refuerzo)
  const refuerzos = [];
  const alcantarilla = (x, z) => {
    geo.push(caja(1.1, 0.05, 1.1, wx(x), PISO_B + 0.03, wz(z), 0x1a1a1c));
    geo.push(caja(0.9, 0.02, 0.08, wx(x), PISO_B + 0.06, wz(z), 0x3a3a3a));
    refuerzos.push({ x: wx(x), z: wz(z), tipo: 'alcantarilla' });
  };
  for (const [x, z] of [[-26, -35.6], [16, -2], [-14, 30], [31.6, 16], [-8, 4], [13, -24]]) alcantarilla(x, z);
  refuerzos.push({ x: wx(-38), z: wz(-47.5), tipo: 'porton' }, { x: wx(54), z: wz(-2), tipo: 'porton' }, { x: wx(-54), z: wz(30), tipo: 'porton' }, { x: wx(30), z: wz(49.5), tipo: 'porton' });

  // furgón de escape (visual; la interacción la pone mvd.js)
  { const M = Mw(ESCAPE.x, ESCAPE.z, ESCAPE.ry);
    const g = [caja(2.1, 2.2, 5.4, 0, 0.3, 0, 0x6a3a2a), caja(2.05, 0.9, 0.08, 0, 1.4, -2.72, 0x1a2a3a), caja(2.12, 0.3, 5.42, 0, 0.9, 0, 0x2a2a2a)];
    for (const [a, b] of [[-1, -1.6], [1, -1.6], [-1, 1.6], [1, 1.6]]) g.push(pint(new THREE.CylinderGeometry(0.4, 0.4, 0.28, 10).rotateZ(Math.PI / 2).translate(a * 1.0, 0.4, b), 0x111111));
    for (const q of g) geo.push(q.applyMatrix4(M));
    ctx.bloque(M, 0, 0.4, 2.1, 4.2, 2.4);
    ctx.cartel('EL FLACO · SALE CON NAFTA', '#2a1a10', '#ffd040', 2.0, 0.28, 0, 2.5, -2.75, Math.PI, M);
  }

  // ----- v12: lo que dejó el desastre (emergencia, saqueo, cosas tiradas, carteles pintados a mano) -----
  { const MW = (X, Zw, ry = 0) => new THREE.Matrix4().makeRotationY(ry).setPosition(X, PISO_B, Zw);
    const pon = (M, g) => { for (const q of g) geo.push(q.applyMatrix4(M)); };
    // patrullero abandonado frente a la Seccional, con la barra de luces prendida y bolsas de arena en la puerta
    { const X = wx(8.6), Zw = wz(33.5) - VEREDA - 1.5;
      const M = auto(ux(X), uz(Zw), Math.PI / 2 + 0.35, 0xe8e8ec);
      pon(M.clone(), [caja(1.82, 0.16, 1.2, 0, 0.62, 0.4, 0x1c2a6a), caja(1.82, 0.16, 1.0, 0, 0.62, -1.4, 0x1c2a6a), caja(1.0, 0.08, 0.25, 0, 1.32, 0.15, 0x2a2a2a)]);
      for (const [x, hex] of [[-0.28, 0xff2a2a], [0.28, 0x2a5aff]]) ctx.luz.push(caja(0.42, 0.12, 0.22, x, 1.38, 0.15, hex).applyMatrix4(M));
      const Zp = wz(33.5) - 1.1; barricada(ux(wx(9.6)), uz(Zp), 0, 2.6); barricada(ux(wx(16.4)), uz(Zp), 0, 2.6);
    }
    // ambulancia con las puertas de atrás abiertas, la camilla tirada y el reguero, frente a la policlínica
    { const X = wx(26.75) + VEREDA + 1.5, Zw = wz(11.5), M = MW(X, Zw, 0.12), BL = 0xf2f2ee;
      pon(M.clone(), [caja(2.1, 2.3, 5.6, 0, 0.45, 0, BL), caja(2.12, 0.28, 5.62, 0, 1.25, 0, 0xe86a10), caja(1.9, 0.75, 0.06, 0, 1.75, -2.82, 0x1a2a3a),
        caja(2.0, 0.85, 1.6, 0, 0.45, -2.0, BL), caja(0.06, 0.6, 1.0, 1.06, 1.6, -1.6, 0x1a2a3a), caja(0.06, 0.6, 1.0, -1.06, 1.6, -1.6, 0x1a2a3a),
        caja(1.0, 2.1, 0.06, -1.45, 0.5, 2.86, BL).applyMatrix4(new THREE.Matrix4().makeRotationY(-1.2).setPosition(-0.55, 0, 3.15).multiply(new THREE.Matrix4().makeTranslation(0.95, 0, -2.86))),
        caja(1.0, 2.1, 0.06, 1.45, 0.5, 2.86, BL).applyMatrix4(new THREE.Matrix4().makeRotationY(1.3).setPosition(0.55, 0, 3.15).multiply(new THREE.Matrix4().makeTranslation(-0.95, 0, -2.86)))]);
      for (const [a, b] of [[-1, -1.9], [1, -1.9], [-1, 1.8], [1, 1.8]]) geo.push(pint(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 10).rotateZ(Math.PI / 2).translate(a * 0.98, 0.42, b), 0x111111).applyMatrix4(M));
      for (const [x, hex] of [[-0.6, 0xff2a2a], [0.6, 0xff2a2a], [0, 0xffffff]]) ctx.luz.push(caja(0.36, 0.14, 0.2, x, 2.78, -2.4, hex).applyMatrix4(M));
      ctx.bloque(M, 0, 0, 2.1, 5.6, 2.75);
      const Mc = MW(X - 0.4, Zw + 4.4, 0.9); // camilla volcada
      pon(Mc, [caja(0.6, 0.08, 1.9, 0, 0.55, 0, 0x8a8a90), caja(0.55, 0.1, 1.7, 0, 0.63, 0, 0x2a5a8a), caja(0.04, 0.55, 0.04, -0.26, 0, -0.8, 0x6a6a70), caja(0.04, 0.55, 0.04, 0.26, 0, 0.8, 0x6a6a70), caja(0.04, 0.55, 0.04, 0.26, 0, -0.8, 0x6a6a70)]);
      for (let k = 0; k < 7; k++) geo.push(caja(0.4 + rnd() * 0.4, 0.006, 0.3 + rnd() * 0.3, X - 0.6 + (rnd() - 0.5) * 1.2, PISO_B + 0.045, Zw + 3 + k * 0.6, 0x3a0505, 0.8 + rnd() * 0.3));
    }
    // obra en el cruce de Yi y Soriano: tapa levantada, conos con cinta y un caballete de DESVÍO
    { const cx = (wx(-7.25) + wx(-0.75)) / 2 + 2.2, cz = (wz(-5.5) + wz(1.5)) / 2 - 1.8, R = 1.9;
      geo.push(caja(1.1, 0.03, 1.1, cx, PISO_B + 0.04, cz, 0x050505), caja(1.0, 0.05, 1.0, cx + 1.0, PISO_B + 0.04, cz + 0.6, 0x2a2a2c));
      const conos = [[-R, -R], [R, -R], [R, R], [-R, R]].map(([a, b]) => [cx + a, cz + b]);
      for (const [x, z] of conos) { geo.push(pint(new THREE.ConeGeometry(0.2, 0.7, 8).translate(x, PISO_B + 0.39, z), 0xf06010), caja(0.4, 0.04, 0.4, x, PISO_B + 0.04, z, 0xf06010), pint(new THREE.CylinderGeometry(0.115, 0.135, 0.1, 8).translate(x, PISO_B + 0.42, z), 0xf0f0f0)); }
      for (let k = 0; k < 4; k++) { const [x0, z0] = conos[k], [x1, z1] = conos[(k + 1) % 4], L = Math.hypot(x1 - x0, z1 - z0); geo.push(caja(0.02, 0.07, L, 0, 0, 0, k % 2 ? 0xe8d020 : 0xd8c018).applyMatrix4(MW((x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(x1 - x0, z1 - z0)).multiply(new THREE.Matrix4().makeTranslation(0, 0.62, 0)))); }
      ctx.bloque(I, cx, cz, R * 2, R * 2, 0.8);
      const Md = MW(cx - R - 1.4, cz, Math.PI / 2);
      pon(Md.clone(), [caja(1.6, 0.32, 0.05, 0, 0.7, 0, 0xf0f0f0), caja(0.06, 1.05, 0.06, -0.7, 0, 0.12, 0x8a8a8a), caja(0.06, 1.05, 0.06, 0.7, 0, 0.12, 0x8a8a8a), caja(0.06, 1.05, 0.06, -0.7, 0, -0.12, 0x8a8a8a), caja(0.06, 1.05, 0.06, 0.7, 0, -0.12, 0x8a8a8a)]);
      for (let k = 0; k < 4; k++) geo.push(caja(0.2, 0.3, 0.06, -0.6 + k * 0.4, 0.71, 0.001, 0xd02020).applyMatrix4(Md));
      ctx.cartel('DESVÍO', '#f0f0f0', '#c81e1e', 1.0, 0.22, 0, 0.86, -0.04, Math.PI, Md);
    }
    // auto quemado (Ciudadela, oeste): carrocería negra, mancha de hollín y vidrios
    { const X = wx(-47), Zw = wz(-37.5) + VEREDA + 2.2, M = auto(ux(X), uz(Zw), 1.9, 0x161412);
      geo.push(caja(4.6, 0.006, 3.2, X, PISO_B + 0.043, Zw, 0x0c0b0a, 0.9));
      for (let k = 0; k < 12; k++) geo.push(caja(0.08, 0.004, 0.06, X + (rnd() - 0.5) * 3.4, PISO_B + 0.048, Zw + (rnd() - 0.5) * 2.4, 0x9ab8c8));
      const p = new THREE.Vector3(0, 0.9, 0.4).applyMatrix4(M); ctx.fuego(p.x, p.y, p.z);
    }
    // saqueo: la farmacia con la persiana forzada, cajas y blisters tirados en el callejón
    { const X = wx(14.6) - 1.0, Zw = wz(8.0);
      for (let k = 0; k < 6; k++) geo.push(caja(0.45, 0.3, 0.35, 0, 0, 0, 0x9a7a4a, 0.75 + rnd() * 0.3).applyMatrix4(MW(X + (rnd() - 0.5) * 1.6, Zw + (rnd() - 0.5) * 3.2, rnd() * 6)));
      for (let k = 0; k < 22; k++) geo.push(caja(0.1, 0.012, 0.06, X + (rnd() - 0.5) * 2.2, PISO_B + 0.05, Zw + (rnd() - 0.5) * 4, rnd() < 0.5 ? 0xe8e8f0 : 0x5ac88a));
    }
    // valijas, un carrito de súper y una bici tirada (la gente se fue corriendo)
    { const val = (X, Zw, ry, hex) => pon(MW(X, Zw, ry), [caja(0.7, 0.5, 0.24, 0, 0, 0, hex), caja(0.24, 0.04, 0.05, 0, 0.5, 0, 0x1a1a1a), caja(0.72, 0.03, 0.26, 0, 0.25, 0, 0x2a2a2a)]);
      val(wx(-14) , wz(-30.5) - 1.1, 0.4, 0x6a2a3a); val(wx(-13.2), wz(-30.5) - 1.4, 1.6, 0x2a3a5a);
      const Mc = MW(wx(-41.25) + 1.3, wz(11.5), 0.5), A = 0x9aa0a8, cc = [];
      for (const z of [-0.45, 0.45]) cc.push(caja(0.55, 0.5, 0.03, 0, 0.45, z, A, 0.7)); for (const x of [-0.27, 0.27]) cc.push(caja(0.03, 0.5, 0.9, x, 0.45, 0, A, 0.7));
      cc.push(caja(0.55, 0.03, 0.9, 0, 0.45, 0, A), caja(0.5, 0.04, 0.04, 0, 0.98, -0.55, 0xc82a2a));
      for (const [x, z] of [[-0.22, -0.38], [0.22, -0.38], [-0.22, 0.38], [0.22, 0.38]]) cc.push(caja(0.04, 0.42, 0.04, x, 0.03, z, A), caja(0.06, 0.08, 0.08, x, 0, z, 0x1a1a1a));
      for (let k = 0; k < 4; k++) cc.push(caja(0.18, 0.2, 0.14, -0.15 + (k % 2) * 0.3, 0.5, -0.2 + (k >> 1) * 0.35, [0xd8b040, 0xc83a2a, 0x2a7a3a, 0xe8e2cc][k]));
      pon(Mc, cc);
      const Mb = MW(wx(22), wz(-5.5) + 1.6, 0.3);
      pon(Mb, [pint(new THREE.TorusGeometry(0.33, 0.03, 5, 14).rotateX(Math.PI / 2).translate(-0.5, 0.03, 0), 0x111111), pint(new THREE.TorusGeometry(0.33, 0.03, 5, 14).rotateX(Math.PI / 2).translate(0.5, 0.03, 0), 0x111111),
        caja(1.0, 0.03, 0.04, 0, 0.04, 0, 0x2a6ab8), caja(0.6, 0.03, 0.04, 0.05, 0.05, 0.25, 0x2a6ab8).applyMatrix4(new THREE.Matrix4().makeRotationY(0.5)), caja(0.4, 0.03, 0.08, -0.6, 0.06, 0.3, 0x1a1a1a)]);
    }
    // carteles pintados a mano (tablas): cuentan lo que pasó sin decir nada
    const tabla = (txt, X, Zw, ry, y = 2.4, w = 2.2) => { const M = MW(X, Zw, ry); geo.push(caja(w + 0.2, 0.5, 0.04, 0, y - 0.25, 0.0, 0x6a5034).applyMatrix4(M)); ctx.cartel(txt, '#6a5034', '#f0ece0', w, 0.36, 0, y, -0.03, Math.PI, M); };
    tabla('HAY VIVOS ADENTRO', wx(-25.5), wz(33.8) - 0.05, 0);
    tabla('NO ENTRAR · INFECTADOS', wx(26.75) + 0.05, wz(21), -Math.PI / 2, 2.6, 2.6);
    tabla('CERRADO X FIN DEL MUNDO', wx(-41.25) + 0.05, wz(17.5), -Math.PI / 2, 2.6, 2.6);
    tabla('EL FLACO → PORTÓN NORTE', wx(-10.5), wz(33.5) - 0.05, 0, 2.2, 2.6);
  }

  // ----- azoteas (casa + conventillo, unidas) con escalera de hierro a la calle -----
  const pisos = [], rampas = [];
  const AZ = PISO_B + AZOTEA;
  const rect = (x0, z0, x1, z1, y) => pisos.push({ x0: wx(x0), z0: wz(z0), x1: wx(x1), z1: wz(z1), y });
  rect(-49.25, 41.5, -41.25, 50.5, AZ);   // casa
  rect(-54.6, 33.5, -44.6, 41.5, AZ);     // conventillo
  // escalera exterior pegada a la fachada de la casa (sube hacia el norte)
  const ex0 = -41.15, ex1 = -39.85, ez0 = 47.0, ez1 = 50.4;
  rampas.push({ x0: wx(ex0), z0: wz(ez0), x1: wx(ex1), z1: wz(ez1), y0: PISO_B, y1: AZ, eje: 'z' });
  rampas.push({ x0: wx(ex0 - 0.2), z0: wz(ez1), x1: wx(ex1), z1: wz(ez1 + 0.9), y0: AZ, y1: AZ, eje: 'z' }); // descanso
  for (let k = 0; k < 9; k++) { const z = ez0 + (k + 0.5) * (ez1 - ez0) / 9, y = (k + 1) * (AZ - PISO_B) / 9; geo.push(caja(1.3, 0.1, (ez1 - ez0) / 9 + 0.04, wx((ex0 + ex1) / 2), PISO_B + y - 0.1, wz(z), 0x4a4a50)); }
  geo.push(caja(1.4, 0.12, 0.9, wx((ex0 + ex1) / 2), AZ - 0.12, wz(ez1 + 0.45), 0x4a4a50));
  geo.push(caja(0.06, 1.0, ez1 - ez0 + 0.9, wx(ex1 + 0.02), PISO_B + 1.4, wz((ez0 + ez1 + 0.9) / 2), 0x2a2a2a, 0.8));
  for (const [z, h] of [[ez0 + 0.1, 0.9], [ez1 + 0.8, AZ - PISO_B + 0.9]]) geo.push(caja(0.08, h, 0.08, wx(ex1 + 0.02), PISO_B, wz(z), 0x2a2a2a));
  // parapetos (solo visual: caerse de la azotea se puede)
  const parapeto = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0); geo.push(caja(Math.abs(x1 - x0) > 0.1 ? L : 0.14, 0.55, Math.abs(z1 - z0) > 0.1 ? L : 0.14, wx((x0 + x1) / 2), AZ, wz((z0 + z1) / 2), 0x8a8478)); };
  parapeto(-49.25, 50.5, -41.25, 50.5); parapeto(-49.25, 41.5, -49.25, 50.5); parapeto(-41.25, 41.5, -41.25, 47.0);
  parapeto(-54.6, 33.5, -44.6, 33.5); parapeto(-54.6, 33.5, -54.6, 41.5); parapeto(-44.6, 33.5, -44.6, 41.5); parapeto(-54.6, 41.5, -49.25, 41.5);
  // tanque de agua y antenas en la azotea
  geo.push(cil(0.8, 1.4, wx(-51.5), AZ, wz(36.4), 0x7a8a9a, 10), caja(0.06, 2.2, 0.06, wx(-46), AZ, wz(49), 0x3a3a3a), caja(1.4, 0.04, 0.04, wx(-46), AZ + 2.0, wz(49), 0x3a3a3a));

  // ----- zombis pre-colocados -----
  // v12: reparto con criterio. Sueltos que deambulan solos por las calles, grupitos de 2–4 donde pasó algo
  // (un choque, la puerta de la escuela), manadas solo en las zonas calientes marcadas, y nada de racimos:
  // distancia mínima entre puntos. Cada uno trae el día desde el que aparece (el barrio se llena de a poco)
  // y el "lugar" que decide la ropa (oficios del barrio: enfermeras en la policlínica, mecánicos en el taller…).
  const Z = [], usados = [];
  const addZ = (x, z, tipo, modo, extra) => { const e = { x: wx(x), z: wz(z), tipo, modo, dia: 1, lugar: lugarDe(x, z), ...(extra || {}) }; Z.push(e); usados.push([e.x, e.z]); return e; };
  const libreDe = (X, Zw, d) => usados.every(p => (p[0] - X) ** 2 + (p[1] - Zw) ** 2 >= d * d);
  const PROTEGIDOS = [...Object.values(NPC_POS).map(p => [p.x, p.z, 11]), [-45.6, -36.3, 9], [SPAWN_J.x, SPAWN_J.z + 2, 15], [ESCAPE.x, ESCAPE.z, 8]];
  const protegido = (x, z) => PROTEGIDOS.some(([a, b, r]) => (wx(a) - wx(x)) ** 2 + (wz(b) - wz(z)) ** 2 < r * r);
  const puntoCalle = (x, z) => enHueco(x, z) && !tapaLocal(x - 0.5, z - 0.5, x + 0.5, z + 0.5) && !protegido(x, z) && x > X0 + 3 && x < X1 - 3 && z > Z0 + 3 && z < Z1 - 3;
  // --- manadas (zonas calientes): repartidas en todo el rectángulo, separadas, no en ronda ---
  const manada = (zona, n, tipos, minD, evita, dia = 1) => {
    const q = ZONAS.find(o => o.id === zona); let k = 0, intentos = 0;
    while (k < n && intentos++ < 600) {
      const x = q.x0 + 1 + rnd() * (q.x1 - q.x0 - 2), z = q.z0 + 1 + rnd() * (q.z1 - q.z0 - 2);
      if (!enHueco(x, z) || (evita && evita(x, z)) || !libreDe(wx(x), wz(z), minD)) continue;
      const t = tipos[k % tipos.length]; addZ(x, z, t === 'tirado' ? 'normal' : t, t === 'gateador' || t === 'tirado' ? 'tirado' : 'deambula', { caliente: zona, dia }); k++;
    }
  };
  const fuera = (x, z) => (x + 12) ** 2 + (z - 14) ** 2 < 12; // la fuente
  manada('plaza', 9, ['normal', 'normal', 'corredor', 'normal', 'tanque', 'tirado', 'normal', 'corredor', 'gateador'], 3.6, fuera);
  manada('plaza', 3, ['normal', 'corredor', 'normal'], 3.6, fuera, 3);
  manada('e', 6, ['normal', 'corredor', 'normal', 'normal', 'gateador', 'corredor'], 3.0, (x, z) => x > 14.6 && z > 1.5); // callejón y esquina, no adentro de la manzana
  manada('dep', 6, ['tanque', 'normal', 'normal', 'gateador', 'normal', 'corredor'], 3.2, (x, z) => !(z > 18.6 || x < 33.25));
  manada('dep', 2, ['corredor', 'normal'], 3.2, (x, z) => !(z > 18.6 || x < 33.25), 2);
  { const col15 = (x, z) => (x - CAGANCHA.cx) ** 2 + (z - CAGANCHA.cz) ** 2 < 16; // v15: la plaza nueva y el puesto (la columna no)
    manada('cagancha', 7, ['normal', 'corredor', 'normal', 'tirado', 'normal', 'tanque', 'normal'], 3.4, col15);
    manada('cagancha', 3, ['corredor', 'normal', 'normal'], 3.4, col15, 3);
    manada('av18', 4, ['normal', 'normal', 'corredor', 'normal'], 6, null, 2); }
  addZ(19.1, 18.4, 'normal', 'encerrado', { local: 'policlinica', caliente: 'e', atuendo: 'enfermera', cuerpo: 'comun' }); // la enfermera de guardia
  addZ(19.8, 16.8, 'corredor', 'encerrado', { local: 'policlinica', caliente: 'e', atuendo: 'oficinista', cuerpo: 'flaco' }); // el administrativo
  addZ(41.25, 10.4, 'normal', 'encerrado', { local: 'deposito', caliente: 'dep', atuendo: 'chofer', cuerpo: 'gordo' }); // el camionero
  addZ(43, 12.4, 'normal', 'encerrado', { local: 'deposito', caliente: 'dep', atuendo: 'mecanico', cuerpo: 'alto' }); // el del autoelevador
  addZ(-49.6, -41.6, 'corredor', 'encerrado', { local: 'boliche', atuendo: 'cocinero', cuerpo: 'comun' }); // el parrillero del Hacha
  // --- grupitos de 2–4 donde pasó algo ---
  const GRUPOS = [[-30, -33.5, 3, 1], [10, -34.5, 2, 1], [31, 9.5, 3, 1], [-21, 31.2, 2, 1], [13, 31.5, 2, 1],
                  [44, -33, 3, 2], [-27, -36.2, 2, 2], [-50, -2.5, 3, 3], [-24, -2, 2, 3], [30, 44, 3, 3], [-38, -46, 2, 4], [40, -3, 2, 4]];
  for (const [gx, gz, n, dia] of GRUPOS) {
    let k = 0, intentos = 0;
    while (k < n && intentos++ < 80) {
      const a = rnd() * 6.28, r = k === 0 ? rnd() * 0.6 : 1.4 + rnd() * 1.3, x = gx + Math.cos(a) * r, z = gz + Math.sin(a) * r;
      if (!puntoCalle(x, z) || !libreDe(wx(x), wz(z), 1.3)) continue;
      addZ(x, z, rnd() < 0.2 ? 'corredor' : 'normal', rnd() < 0.15 ? 'tirado' : 'deambula', { dia, grupo: gx + ',' + gz }); k++;
    }
  }
  // v13: especiales sueltos de día, de a uno y desde cierto día (contra-juego: el gordo se revienta de lejos,
  // al chillón se lo remata dormido antes de que grite, al escupidor se le corre de costado)
  const ESPECIALES = [[31, 9.5, 'griton', 2], [-27, -36.2, 'explosivo', 2], [44, -33, 'griton', 3], [-24, -2, 'explosivo', 3], [13, 31.5, 'escupidor', 3], [-50, -2.5, 'escupidor', 4], [40, -3, 'explosivo', 4]];
  for (const [gx, gz, tipo, dia] of ESPECIALES) {
    for (let intentos = 0; intentos < 60; intentos++) { const a = rnd() * 6.28, r = 2.5 + rnd() * 2.5, x = gx + Math.cos(a) * r, z = gz + Math.sin(a) * r;
      if (!puntoCalle(x, z) || !libreDe(wx(x), wz(z), 1.6)) continue; addZ(x, z, tipo, 'deambula', { dia, especial: true }); break; }
  }
  // --- sueltos: uno cada tanto por cada calle, lejos de todo lo demás ---
  const SUELTOS = { 1: 10, 2: 5, 3: 5, 4: 4 };
  const tramos = [];
  for (const [a, b] of BANDAS_Z) for (let x = X0 + 6; x < X1 - 6; x += 7) tramos.push([x, (a + b) / 2, 'z', a, b]);
  for (const [a, b] of BANDAS_X) for (let z = Z0 + 6; z < Z1 - 6; z += 7) tramos.push([(a + b) / 2, z, 'x', a, b]);
  for (let z = -28; z < 25; z += 7) tramos.push([13, z, 'c', 12, 14]);
  for (const dia of [1, 2, 3, 4]) {
    let k = 0, intentos = 0;
    while (k < SUELTOS[dia] && intentos++ < 900) {
      const T = tramos[rnd() * tramos.length | 0], lat = (rnd() - 0.5) * (T[4] - T[3]) * 0.8;
      const x = T[2] === 'x' || T[2] === 'c' ? T[0] + lat : T[0] + (rnd() - 0.5) * 6, z = T[2] === 'z' ? T[1] + lat : T[1] + (rnd() - 0.5) * 6;
      if (!puntoCalle(x, z) || !libreDe(wx(x), wz(z), dia === 1 ? 11 : 8)) continue;
      const r = rnd(), tipo = r < 0.14 ? 'corredor' : r < 0.22 ? 'gateador' : 'normal';
      addZ(x, z, tipo, tipo === 'gateador' || rnd() < 0.08 ? 'tirado' : 'deambula', { dia, suelto: true }); k++;
    }
  }

  // v15 · lo de la franja nueva (suelo, plaza, autos, cierres) va a su propia malla con culling: la malla de la calle de la v14 no crece
  { const zc = wz(Z0_V14) - 0.3, av = edif.av18 || (edif.av18 = []), out = [];
    for (const g of geo) { if (!g.boundingBox) g.computeBoundingBox(); (g.boundingBox.max.z < zc ? av : out).push(g); }
    geo.length = 0; for (const g of out) geo.push(g); }
  return {
    manzanas: MANZANAS.map(m => ({ ...m, x0: wx(m.x0), x1: wx(m.x1), z0: wz(m.z0), z1: wz(m.z1) })),
    zonas: ZONAS.map(m => ({ ...m, x0: wx(m.x0), x1: wx(m.x1), z0: wz(m.z0), z1: wz(m.z1) })),
    pisos, rampas, cuadras: CUADRAS.map(m => ({ x0: wx(m.x0), x1: wx(m.x1), z0: wz(m.z0), z1: wz(m.z1) })),
    zombis: Z,
    refuerzos,
    autosAlarma,
    // v12: puntos abiertos para los acontecimientos (cruces, medio de cuadra, plaza)
    eventos: [...BANDAS_X.flatMap(([a, b]) => BANDAS_Z.map(([c, d]) => ({ x: (wx(a) + wx(b)) / 2, z: (wz(c) + wz(d)) / 2 }))),
      ...BANDAS_Z.flatMap(([c, d]) => [-50, -21, 13, 45].map(x => ({ x: wx(x), z: (wz(c) + wz(d)) / 2 }))),
      ...BANDAS_X.flatMap(([a, b]) => [-45, -18, 14, 44].map(z => ({ x: (wx(a) + wx(b)) / 2, z: wz(z) }))),
      { x: wx(-30), z: wz(5) }, { x: wx(6), z: wz(23) }, { x: wx(-28), z: wz(23) }, { x: wx(6), z: wz(5) }],
    spawn: { x: wx(SPAWN_J.x), z: wz(SPAWN_J.z), yaw: SPAWN_J.yaw },
    escape: { x: wx(ESCAPE.x), z: wz(ESCAPE.z), ry: ESCAPE.ry },
    pasaje: { x: wx(X1) - 1.6, z: (wz(-1.7) + wz(1.5)) / 2 }, // v14: al Puerto
    bounds: { x0: wx(X0 + 0.5), x1: wx(X1 - 0.5), z0: wz(Z0 + 0.5), z1: wz(Z1 - 0.5) } // detrás de los ómnibus y barricadas; nunca se ve el borde
  };
}


// altura visible del suelo en el barrio (sin interiores ni azoteas): calzada, vereda, plaza, patios
export function sueloCalle(xw, zw) {
  const x = ux(xw), z = uz(zw);
  // patios y playa (losa 0.05)
  if (x >= 33.25 && x <= 56.0 && z >= 18.6 && z <= 26.5) return PISO_B + 0.05;
  if (x >= -54.0 && x <= -45.0 && z >= -49.2 && z <= -46.2) return PISO_B + 0.05;
  // veredas (alto 0.07, en mundo) — antes que la calzada, que es más baja
  for (const V of VEREDAS_W) if (xw >= V.x0 && xw <= V.x1 && zw >= V.z0 && zw <= V.z1) return PISO_B + 0.07;
  // damero de la plaza
  if (x >= -34.75 && x <= 11.4 && z >= 1.5 && z <= 26.5) return PISO_B + 0.05;
  if (x >= -34.75 && x <= -7.25 && z >= -84 && z <= -58.5) return PISO_B + 0.05; // v15: Plaza Cagancha
  // callejón
  if (x >= 11.3 && x <= 14.7 && z >= -31 && z <= 27) return PISO_B + 0.04;
  // calzadas
  for (const h of CALLES) if (x >= h.x0 && x <= h.x1 && z >= h.z0 && z <= h.z1) return PISO_B + 0.04;
  return PISO_B;
}

export function pisoBarrio(x, z, pisos, rampas, base = PISO_B, cy) {
  let y = base;
  if (rampas) for (const r of rampas) {
    if (x < r.x0 || x > r.x1 || z < r.z0 || z > r.z1) continue;
    const t = r.eje === 'x' ? (x - r.x0) / (r.x1 - r.x0 || 1) : (z - r.z0) / (r.z1 - r.z0 || 1);
    y = Math.max(y, r.y0 + (r.y1 - r.y0) * Math.min(1, Math.max(0, t)));
  }
  if (pisos && cy !== undefined) for (const p of pisos) if (cy >= p.y - 0.9 && x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1) y = Math.max(y, p.y);
  return y;
}

export function zonaEn(x, z, zonas) {
  for (const q of zonas) if (x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1) return q;
  return { id: 'calle', nombre: 'El barrio', caliente: false };
}

// v11.1: candidatos para plátanos (borde de vereda que da a la calle, cada ~8 m)
export function candidatosArboles() {
  const r = [];
  for (const Q of CUADRAS) {
    const lados = [['z', Q.z0, Q.x0, Q.x1, -1], ['z', Q.z1, Q.x0, Q.x1, 1], ['x', Q.x0, Q.z0, Q.z1, -1], ['x', Q.x1, Q.z0, Q.z1, 1]];
    for (const [eje, pos, a0, a1, s] of lados) {
      const L = a1 - a0; if (L < 8) continue;
      const n = Math.floor((L - 5) / 8.5);
      for (let i = 0; i <= n; i++) {
        const u = a0 + 2.5 + (L - 5) * (n ? i / n : 0.5), f = pos + s * 3.2;
        const [fx, fz] = eje === 'z' ? [u, f] : [f, u];
        if (!enHueco(fx, fz)) continue;
        const ancha = ladoAncho(eje, pos, s);
        if (ancha < 2) continue; // callejón y bordes: angostos, sin árbol
        const o = (eje === 'z' ? wz(pos) : wx(pos)) + s * (ancha - 0.55); // contra el cordón (v12)
        r.push(eje === 'z' ? [wx(u), o] : [o, wz(u)]);
      }
    }
  }
  return r;
}
