// v11 · Barrio cerrado de Solo en MVD (estilo Ciudad Vieja / Cordón).
// Cuadrícula irregular de 8 manzanas, coordenadas cartesianas. El origen del barrio
// está lejos de la rambla (z = 2500) para no mezclar colisiones ni llamadas de dibujo.
import * as THREE from 'https://esm.sh/three@0.160.0';
import { pint, caja } from './mvd2.js';

export const OX = 0, OZ = 2500, PISO_B = 1.2;
export const AZOTEA = 3.66; // techo visible de casa/conventillo (losa 3.40–3.65)
export const X0 = -58, X1 = 58, Z0 = -52, Z1 = 54;
export const wx = x => OX + x, wz = z => OZ + z;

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
  { id: 'se', nombre: 'Pasaje 214', x0: -0.75, x1: 58, z0: -52, z1: -37.5, color: 0xb8a890 }
];
// cuadras reales (entre calles): veredas, cordón y minimapa
const COLS = [[-58, -41.25], [-34.75, -7.25], [-0.75, 26.75], [33.25, 58]];
const FILAS = [[-52, -37.5], [-30.5, -5.5], [1.5, 26.5], [33.5, 54]];
export const CUADRAS = [];
COLS.forEach((c, a) => FILAS.forEach((f, b) => {
  if (b === 2 && a === 1) return; // plaza
  if (b === 2 && a === 2) { CUADRAS.push({ x0: 14.6, x1: c[1], z0: f[0], z1: f[1] }); return; } // plaza + callejón
  if (b === 1 && a === 2) { CUADRAS.push({ x0: c[0], x1: 11.4, z0: f[0], z1: f[1] }, { x0: 14.6, x1: c[1], z0: f[0], z1: f[1] }); return; }
  CUADRAS.push({ x0: c[0], x1: c[1], z0: f[0], z1: f[1] });
}));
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
  { id: 'sur', nombre: 'Calle Ciudadela', x0: -58, x1: 58, z0: -37.6, z1: -30.4 }
];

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
  parada:      { x: -9.4,  z: -29.8, ry: 0,          w: 6,  p: 2.4, nombre: 'PARADA 121 · CIUDADELA', color: 0x8a9aa8, toldo: 0x3a6a9a, abierta: true }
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
  { x0: -7.25, x1: -0.75, z0: 13, z1: 16 }               // pasaje corto (si quedara)
];

// las calzadas nunca se rellenan con macizo (aunque una manzana las roce)
const CALLES = [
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

export function crearBarrio(ctx) {
  sem = 31011;
  const geo = ctx.geo, edif = ctx.edif; // edif[id] = []
  for (const M of MANZANAS) edif[M.id] = edif[M.id] || [];
  const I = new THREE.Matrix4(); // identidad: bloque() en coords mundo (x,z ya en mundo)
  const Mw = (x, z, ry = 0) => marcoXZ(x, z, ry);

  const pisoCaja = (w, h, d, x, z, hex, y = 0) => geo.push(caja(w, h, d, wx(x), PISO_B + y, wz(z), hex));
  const bloqueW = (x, z, w, d, top) => ctx.bloque(I, wx(x), wz(z), w, d, top);

  // ----- suelo: calzada, veredas, plaza, patios -----
  pisoCaja(X1 - X0 + 8, 0.06, Z1 - Z0 + 8, 0, 1, 0x3a3a3c, -0.06); // losa base
  // calles H
  for (const z of [-34, -2, 30]) pisoCaja(X1 - X0 + 2, 0.04, 7.2, 0, z, 0x2c2c2e);
  // calles V
  for (const x of [-38, -4, 30]) pisoCaja(6.7, 0.04, Z1 - Z0, x, 1, 0x2c2c2e);
  // callejón
  pisoCaja(3.4, 0.04, 58, 13, -2, 0x353330);
  // veredas alrededor de cada manzana (anillo de 1.3 m)
  for (const M of CUADRAS.concat([{ x0: -34.75, x1: 11.4, z0: 1.5, z1: 26.5 }])) {
    const p = 1.15;
    pisoCaja(M.x1 - M.x0 + p * 2, 0.07, p, (M.x0 + M.x1) / 2, M.z0 - p / 2, 0x8a8680);
    pisoCaja(M.x1 - M.x0 + p * 2, 0.07, p, (M.x0 + M.x1) / 2, M.z1 + p / 2, 0x8a8680);
    pisoCaja(p, 0.07, M.z1 - M.z0, M.x0 - p / 2, (M.z0 + M.z1) / 2, 0x8a8680);
    pisoCaja(p, 0.07, M.z1 - M.z0, M.x1 + p / 2, (M.z0 + M.z1) / 2, 0x8a8680);
  }
  // plaza: damero
  for (let a = 0; a < 10; a++) for (let b = 0; b < 6; b++) {
    const x = -34.75 + 2.3 * a + 1.15, z = 1.5 + 2.08 * b + 1.04;
    if (x < 11.2) pisoCaja(2.2, 0.05, 2.0, x, z, (a + b) % 2 ? 0x9a9488 : 0xb0aa9a);
  }
  // patio conventillo y patio boliche
  pisoCaja(22.7, 0.05, 7.9, 44.6, 22.55, 0x4a4842); // playa del depósito
  pisoCaja(8.5, 0.05, 2.8, -49.5, -47.7, 0x5a4a3a);

  // cordón (visual, bajo)
  const cordon = (x0, z0, x1, z1) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2));
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
      geo.push(caja(Math.abs(x1 - x0) > Math.abs(z1 - z0) ? L / n : 0.14, 0.12, Math.abs(z1 - z0) > Math.abs(x1 - x0) ? L / n : 0.14, wx(x), PISO_B, wz(z), 0xb8b0a4));
    }
  };
  for (const M of CUADRAS) {
    cordon(M.x0, M.z0, M.x1, M.z0); cordon(M.x0, M.z1, M.x1, M.z1);
    cordon(M.x0, M.z0, M.x0, M.z1); cordon(M.x1, M.z0, M.x1, M.z1);
  }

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
      const P = (u, y, ww, hh, dd, hex, k = 1, sal = 0) => { const off = pos + s * (dd / 2 + sal); g.push(eje === 'z' ? caja(ww, hh, dd, wx(u), PISO_B + y, wz(off), hex, k) : caja(dd, hh, ww, wx(off), PISO_B + y, wz(u), hex, k)); };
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
  barricada(X0 + 0.9, -2, Math.PI / 2, 7.6); escombro(X0 + 2.6, -3.4, 2.4); auto(X0 + 3.6, 0.2, 1.2, 0x5a5a5a, 1);
  bus(X1 - 1.4, -2, 0.12, '185'); bus(X1 - 1.4, 30, -0.06, '21');
  contenedor(X1 - 1.6, -34, 0, 0x8a3a2a); barricada(X1 - 3.4, -36.6, Math.PI / 2, 2.4); barricada(X1 - 3.4, -31.4, Math.PI / 2, 2.4);
  bus(-38, Z0 + 1.4, Math.PI / 2 + 0.06, '185'); bus(-4, Z0 + 1.4, Math.PI / 2 - 0.05, '121'); bus(30, Z0 + 1.4, Math.PI / 2, '21');
  bus(-38, Z1 - 1.4, Math.PI / 2 - 0.08, '64');
  contenedor(30, Z1 - 1.6, Math.PI / 2, 0x2a6a8a); escombro(27.8, Z1 - 4, 2.2); barricada(32.6, Z1 - 4.2, 0, 1.8);
  // portón norte: el furgón en el medio y barricadas a los costados
  barricada(-6.2, 52.6, 0, 2.4); barricada(-1.8, 52.6, 0, 2.4);
  for (const [x, z] of [[46, -36.4], [-24, 31.6], [20, 28.4], [-36.4, -12], [31.8, -20]]) escombro(x, z, 1.4);

  // autos en las calles
  const AUTOS = [
    [-8, -34, 0.4, 0x2a5ab8], [-30, -33, -0.5, 0xe8e4da, 1], [10, -35, 1.1, 0x8a1a1a],
    [30, -20, Math.PI / 2 + 0.3, 0x3a6a3a], [31, 8, -Math.PI / 2, 0xd8b030], [28, 40, 0.6, 0x6a6a7a, 1],
    [-36, -10, Math.PI / 2, 0x1a1a1a], [-39, 18, -0.2 + Math.PI / 2, 0xb83a2a],
    [-20, 29, 0.3, 0x2a3a5a], [8, 31, -0.8, 0xd8d0b8], [-4, 18, 0.2, 0xe8e4da],
    [13, -20, 0.15, 0x4a4a8a], [44, -2, -0.4, 0x8a3a2a]
  ];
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
    const M = Mw(x, z, rnd() * 1);
    geo.push(caja(1.15, 1.15, 0.85, wx(x), PISO_B, wz(z), hex).applyMatrix4(new THREE.Matrix4().makeRotationY(rnd())));
    bloqueW(x, z, 1.15, 0.85, 1.15);
  };
  for (const [x, z, h] of [[-32, -31, 0x2a5a3a], [-14.4, -30.6, 0x4a4a4a], [16, -31, 0x2a5a3a], [-32, 2, 0x3a3a3a], [16, 28, 0x2a5a3a], [32, 14, 0x4a4a48], [-42, 28, 0x2a5a3a], [8, -2, 0x3a3a3a]]) tacho(x, z, h);

  // cables entre manzanas (tirantes finos)
  const cable = (x0, z0, x1, z1, y = 5.4) => {
    const L = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(x1 - x0, z1 - z0);
    const M = Mw((x0 + x1) / 2, (z0 + z1) / 2, ang);
    geo.push(caja(0.04, 0.04, L, 0, y - PISO_B, 0, 0x1a1a1a).applyMatrix4(M));
  };
  cable(-41, 26, -35, 33, 5.8); cable(-8, 26, -8, 33, 6.0); cable(14, 26, 26, 33, 5.6);
  cable(-41, 2, -35, -5, 5.5); cable(14, 2, 26, -5, 5.7); cable(-41, -37, -35, -31, 5.4);
  cable(11, 20, 15, 20, 5.2); cable(-20, 26, -20, 33, 6.2);

  // faroles de calle (emisivos en ctx.luz + halo)
  const farol = (x, z) => {
    const M = Mw(x, z);
    geo.push(caja(0.12, 4.6, 0.12, 0, 0, 0, 0x4a4a4a).applyMatrix4(M));
    const lam = caja(0.35, 0.25, 0.35, 0, 4.55, 0, 0xffe8b0);
    ctx.luz.push(lam.applyMatrix4(M));
    ctx.halo(wx(x), PISO_B + 4.7, wz(z)); if (ctx.farol) ctx.farol(wx(x), PISO_B + 4.45, wz(z));
    bloqueW(x, z, 0.25, 0.25, 4.6);
  };
  for (const [x, z] of [[-35.2, -31.2], [-1.2, -31.2], [32.8, -31.2], [-35.2, 0.8], [-1.2, 0.8], [32.8, 0.8], [-35.2, 32.8], [-1.2, 32.8], [32.8, 32.8], [14.8, -10], [14.8, 18], [-20, 14], [4, 14]]) farol(x, z);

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
    [-34.4, -34, Math.PI / 2, 'BVAR. ARTIGAS'], [12, 14, Math.PI / 2, 'PASAJE 214']
  ]) {
    const M = Mw(x, z, ry);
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
  const Z = [];
  const addZ = (x, z, tipo, modo, extra) => Z.push({ x: wx(x), z: wz(z), tipo, modo, ...(extra || {}) });
  // plaza (caliente)
  const plazaZ = ['normal', 'normal', 'corredor', 'normal', 'tanque', 'normal', 'corredor', 'normal', 'normal', 'gateador', 'normal', 'corredor'];
  plazaZ.forEach((t, i) => { const a = i / plazaZ.length * 6.28, r = 3.5 + (i % 4) * 2.2; addZ(-12 + Math.cos(a) * r, 14 + Math.sin(a) * r, t, i % 5 === 0 ? 'tirado' : 'deambula', { caliente: 'plaza' }); });
  // policlínica: el callejón y la esquina; dos encerrados adentro (puerta con llave)
  [[13, 8, 'normal'], [12.4, 12, 'corredor'], [13.6, 16, 'normal'], [12.8, 21, 'normal'], [13.2, 24.6, 'gateador'], [24, 29, 'normal'], [18, -0.6, 'normal'], [28.6, 20, 'corredor']].forEach(p => addZ(p[0], p[1], p[2], p[2] === 'gateador' ? 'tirado' : 'deambula', { caliente: 'e' }));
  addZ(19.1, 18.4, 'normal', 'encerrado', { local: 'policlinica', caliente: 'e' });
  addZ(19.8, 16.8, 'corredor', 'encerrado', { local: 'policlinica', caliente: 'e' });
  // depósito: la playa de contenedores y el frente; dos encerrados adentro (puerta rompible)
  [[36, 21, 'tanque'], [35, 19.6, 'normal'], [48.6, 24.6, 'normal'], [55, 24.6, 'gateador'], [37.4, 25.8, 'normal'], [31.4, 11, 'corredor'], [31.6, 6, 'normal'], [50.4, 19.4, 'corredor']].forEach(p => addZ(p[0], p[1], p[2], p[2] === 'gateador' ? 'tirado' : 'deambula', { caliente: 'dep' }));
  addZ(41.25, 10.4, 'normal', 'encerrado', { local: 'deposito', caliente: 'dep' });
  addZ(43, 12.4, 'normal', 'encerrado', { local: 'deposito', caliente: 'dep' });
  // calles y callejones
  [[-4, -12, 'normal'], [-31, -35, 'normal'], [6, -33, 'corredor'], [-38, -20, 'normal'],
   [13, -16, 'gateador'], [13, 4, 'normal'], [13, 22, 'normal'],
   [-37, 14, 'normal'], [-14, 31, 'corredor'], [20, 30, 'normal'], [-4, 36, 'normal'],
   [30, -8, 'normal'], [-50, -34, 'gateador'], [40, -34, 'normal'], [-8, 4, 'tirado']].forEach(p => addZ(p[0], p[1], p[2] === 'tirado' ? 'normal' : p[2], p[2] === 'gateador' || p[2] === 'tirado' ? 'tirado' : 'deambula'));
  // encerrados en almacén y boliche
  addZ(-45.25, 14, 'normal', 'encerrado', { local: 'almacen' });
  addZ(-49.6, -41.6, 'corredor', 'encerrado', { local: 'boliche' });

  return {
    manzanas: MANZANAS.map(m => ({ ...m, x0: wx(m.x0), x1: wx(m.x1), z0: wz(m.z0), z1: wz(m.z1) })),
    zonas: ZONAS.map(m => ({ ...m, x0: wx(m.x0), x1: wx(m.x1), z0: wz(m.z0), z1: wz(m.z1) })),
    pisos, rampas, cuadras: CUADRAS.map(m => ({ x0: wx(m.x0), x1: wx(m.x1), z0: wz(m.z0), z1: wz(m.z1) })),
    zombis: Z,
    refuerzos,
    autosAlarma,
    spawn: { x: wx(SPAWN_J.x), z: wz(SPAWN_J.z), yaw: SPAWN_J.yaw },
    escape: { x: wx(ESCAPE.x), z: wz(ESCAPE.z), ry: ESCAPE.ry },
    bounds: { x0: wx(X0 + 0.5), x1: wx(X1 - 0.5), z0: wz(Z0 + 0.5), z1: wz(Z1 - 0.5) } // detrás de los ómnibus y barricadas; nunca se ve el borde
  };
}


// altura visible del suelo en el barrio (sin interiores ni azoteas): calzada, vereda, plaza, patios
export function sueloCalle(xw, zw) {
  const x = xw - OX, z = zw - OZ, p = 1.15;
  // patios y playa (losa 0.05)
  if (x >= 33.25 && x <= 56.0 && z >= 18.6 && z <= 26.5) return PISO_B + 0.05;
  if (x >= -54.0 && x <= -45.0 && z >= -49.2 && z <= -46.2) return PISO_B + 0.05;
  // veredas (anillo de 1.15 m, alto 0.07) — antes que la calzada, que es más baja
  const veredas = CUADRAS.concat([{ x0: -34.75, x1: 11.4, z0: 1.5, z1: 26.5 }]);
  for (const M of veredas) {
    if (x >= M.x0 - p && x <= M.x1 + p && z >= M.z0 - p && z <= M.z1 + p &&
        !(x >= M.x0 && x <= M.x1 && z >= M.z0 && z <= M.z1)) return PISO_B + 0.07;
  }
  // damero de la plaza
  if (x >= -34.75 && x <= 11.4 && z >= 1.5 && z <= 26.5) return PISO_B + 0.05;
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
        const u = a0 + 2.5 + (L - 5) * (n ? i / n : 0.5), o = pos + s * 0.85, f = pos + s * 3.2;
        const [x, z] = eje === 'z' ? [u, o] : [o, u], [fx, fz] = eje === 'z' ? [u, f] : [f, u];
        if (!enHueco(fx, fz)) continue;
        if (x > 11 && x < 15 && z > -31 && z < 27) continue; // callejón: angosto
        r.push([wx(x), wz(z)]);
      }
    }
  }
  return r;
}
