// v13 · EL REFUGIO: el garaje del Pocho, donde te despertás, se vuelve tu base.
// Catre (dormir y guardar), banco de trabajo (craftear), radio (la historia por días), huerta (comida cada mañana) y la
// barricada de la cortina (aguanta las hordas). Cada mejora se ve: piezas armadas a mano con cajas, cilindros y gemas
// pintadas por vértice, unidas en una malla por nivel y colgadas de la malla del interior del garaje (se apagan con ella).
// Los vecinos que rescatás se vienen a vivir acá (ver LUGARES_VECINOS) y cada mañana aportan algo.
import * as THREE from 'https://esm.sh/three@0.160.0';
import { pint, caja } from './mvd2.js';

const _m = new THREE.Matrix4(), _e = new THREE.Euler();
const cil = (r1, r2, h, x, y, z, hex, n = 10, k) => pint(new THREE.CylinderGeometry(r1, r2, h, n).translate(x, y + h / 2, z), hex, k);
const gema = (r, x, y, z, hex, k, d = 0) => pint(new THREE.IcosahedronGeometry(r, d).translate(x, y, z), hex, k);
// gira y ubica un grupo de piezas armado en el origen
const R = (gs, x, z, ry = 0, y = 0, rx = 0, rz = 0) => { _m.makeRotationFromEuler(_e.set(rx, ry, rz, 'YXZ')).setPosition(x, y, z); for (const g of gs) g.applyMatrix4(_m); return gs; };
let sem = 4242; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;

// puestos del refugio (coords del garaje: x a lo ancho, z de la cortina (−4.5) al fondo (+4.5)); f = dónde parás para usarlo
export const PUESTOS = {
  catre:     { x: -4.05, z: 0.25, f: [-3.0, 0.25], nombre: 'el catre' },
  banco:     { x: 4.3, z: 0.6, f: [3.15, 0.6], nombre: 'el banco de trabajo' },
  radio:     { x: 2.2, z: 3.95, f: [2.2, 2.85], nombre: 'la radio' },
  huerta:    { x: -4.1, z: -2.85, f: [-2.85, -2.85], nombre: 'la huerta' },
  barricada: { x: 0, z: -4.5, f: [-1.4, -3.3], nombre: 'la barricada' }
};
// dónde se ubican los vecinos que se vienen a vivir (x, z, ry: 0 = mira a la cortina)
export const LUGARES_VECINOS = [[-2.15, 1.35, 0.6], [1.15, 1.7, -0.5], [-0.85, 2.75, 0.2], [2.95, -0.55, -1.2], [-2.45, -1.55, 0.9], [0.55, 3.05, -0.1]];

function catre(nivel) {
  const g = [];
  if (nivel === 0) {
    // catre de lona del ejército: dos largueros, patas en tijera, lona verde que se hunde un poco, almohada y frazada a rayas
    for (const s of [-1, 1]) g.push(...R([cil(0.022, 0.022, 1.92, 0, -0.96, 0, 0x4a4e3a, 8)], s * 0.36, 0, 0, 0.42, Math.PI / 2));
    for (const zz of [-0.78, 0, 0.78]) g.push(...R([caja(0.72, 0.025, 0.025, 0, 0, 0, 0x3a3e2e)], 0, zz, 0, 0.13));
    for (const zz of [-0.78, 0, 0.78]) g.push(...R([caja(0.03, 0.49, 0.03, 0, -0.245, 0, 0x3a3e2e)], -0.13, zz, 0, 0.21, 0, 0.55), ...R([caja(0.03, 0.49, 0.03, 0, -0.245, 0, 0x3a3e2e)], 0.13, zz, 0, 0.21, 0, -0.55));
    g.push(caja(0.7, 0.03, 0.9, 0, 0.38, -0.47, 0x5d6a3e), caja(0.7, 0.03, 0.9, 0, 0.38, 0.47, 0x56623a), caja(0.68, 0.02, 0.1, 0, 0.36, 0, 0x4e5a34));
    g.push(...R([caja(0.52, 0.11, 0.32, 0, 0, 0, 0xe2dccb)], 0.02, 0.72, 0.08, 0.41), ...R([caja(0.5, 0.03, 0.3, 0, 0, 0, 0xd2cbb8)], 0.02, 0.72, 0.08, 0.515));
    for (let k = 0; k < 5; k++) g.push(...R([caja(0.74, 0.045, 0.09, 0, 0, 0, k % 2 ? 0x2a2e5a : 0x8a2424)], 0, -0.62 + k * 0.09, -0.04, 0.41));
    g.push(...R([caja(0.6, 0.02, 0.85, 0, 0, 0, 0x7a2020, 0.9)], 0.03, -0.12, 0.05, 0.405, 0, 0.02));
    // mesita: un cajón de cerveza dado vuelta con una vela en una botella, el mate y una foto
    g.push(...R([caja(0.42, 0.34, 0.32, 0, 0, 0, 0xc8a020), caja(0.43, 0.04, 0.33, 0, 0.3, 0, 0xa88010), caja(0.3, 0.12, 0.012, 0, 0.12, -0.165, 0x8a1a1a)], 0.25, -1.3, 0.1));
    g.push(cil(0.035, 0.04, 0.2, 0.18, 0.34, -1.32, 0x2a5a2a, 8), cil(0.012, 0.012, 0.06, 0.18, 0.54, -1.32, 0xf0ead8, 6), gema(0.012, 0.18, 0.615, -1.32, 0xffd070, 1.4));
    g.push(cil(0.045, 0.035, 0.09, 0.34, 0.34, -1.24, 0x6a4a2a, 10), cil(0.008, 0.008, 0.12, 0.36, 0.42, -1.24, 0xc8c8c8, 4));
    g.push(...R([caja(0.12, 0.16, 0.012, 0, 0, 0, 0x2a2018), caja(0.1, 0.13, 0.014, 0, 0.015, 0, 0xc8b8a0)], 0.32, -1.42, 0.5, 0.34, -0.2));
  } else {
    // colchón de verdad sobre palets, dos frazadas y una almohada con funda
    for (const zz of [-0.5, 0.5]) { g.push(caja(0.95, 0.03, 1.0, 0, 0.0, zz, 0x9a7a52), caja(0.95, 0.03, 1.0, 0, 0.11, zz, 0x9a7a52)); for (const xx of [-0.4, 0, 0.4]) g.push(caja(0.09, 0.08, 1.0, xx, 0.03, zz, 0x8a6a44)); }
    g.push(caja(0.92, 0.16, 1.95, 0, 0.14, 0, 0xd8d0c0), caja(0.94, 0.02, 1.97, 0, 0.3, 0, 0xc8bea8));
    g.push(...R([caja(0.9, 0.05, 1.2, 0, 0, 0, 0x3a4a7a)], 0, -0.32, 0.03, 0.31, 0, 0.01), ...R([caja(0.9, 0.035, 0.32, 0, 0, 0, 0x2a3a6a)], 0, 0.3, 0, 0.35));
    g.push(...R([caja(0.6, 0.13, 0.36, 0, 0, 0, 0xf4f0e6)], 0, 0.72, -0.05, 0.32));
  }
  return g;
}

function banco(nivel) {
  const g = [];
  if (nivel === 0) {
    // banco de madera gruesa con morsa, tablero de herramientas en la pared, botellas de grappa con trapo (las molotov) y un farol
    g.push(caja(0.78, 0.07, 2.2, 0, 0.86, 0, 0x7a5634), caja(0.8, 0.02, 2.22, 0, 0.93, 0, 0x6a4a2c, 0.9));
    for (const [a, b] of [[-0.33, -1.0], [0.33, -1.0], [-0.33, 1.0], [0.33, 1.0]]) g.push(caja(0.08, 0.86, 0.08, a, 0, b, 0x5a3e24));
    g.push(caja(0.72, 0.04, 2.0, 0, 0.22, 0, 0x6a4a2c));
    for (let k = 0; k < 5; k++) g.push(cil(0.06, 0.06, 0.14, -0.15 + (k % 2) * 0.22, 0.26, -0.8 + k * 0.38, [0x8a8a8a, 0xc83a2a, 0x2a6ab8, 0x8a8a8a, 0xd8b020][k], 10));
    // la morsa (mordaza, husillo y manija)
    g.push(caja(0.2, 0.12, 0.16, -0.22, 0.93, -0.95, 0x3a4a5a), caja(0.05, 0.14, 0.16, -0.12, 0.93, -0.95, 0x4a5a6a), caja(0.05, 0.14, 0.16, -0.32, 0.93, -0.95, 0x4a5a6a));
    g.push(...R([cil(0.012, 0.012, 0.34, 0, -0.17, 0, 0xb0b0b0, 6)], -0.22, -0.95, 0, 1.0, 0, Math.PI / 2));
    // tablero perforado con siluetas de herramientas
    g.push(caja(0.03, 0.9, 1.9, 0.43, 1.12, 0, 0xc8b48a));
    const herr = [[0.0, -0.65, 0.04, 0.32, 0x8a8a8a], [0.0, -0.4, 0.04, 0.26, 0x6a4a2a], [0.0, -0.1, 0.04, 0.36, 0xa0a0a8], [0.0, 0.25, 0.06, 0.22, 0xd83a2a], [0.0, 0.55, 0.035, 0.4, 0x8a8a8a]];
    for (const [, zz, w, h, c] of herr) g.push(caja(0.02, h, w, 0.41, 1.3, zz, c));
    g.push(caja(0.02, 0.05, 0.16, 0.41, 1.58, -0.4, 0x6a6a6a), caja(0.02, 0.1, 0.24, 0.41, 1.22, 0.85, 0xb8b8b8), caja(0.02, 0.06, 0.12, 0.41, 1.36, 0.85, 0x3a3a3a));
    // botellas con trapo
    for (let k = 0; k < 4; k++) { const zz = 0.35 + k * 0.13; g.push(cil(0.038, 0.04, 0.2, -0.1 + (k % 2) * 0.05, 0.93, zz, 0x2f5a2a, 8, 0.9 + rnd() * 0.2), cil(0.014, 0.016, 0.07, -0.1 + (k % 2) * 0.05, 1.13, zz, 0x2f5a2a, 6), caja(0.03, 0.09, 0.025, -0.1 + (k % 2) * 0.05, 1.17, zz, 0xe8e0c8)); }
    // farol a querosén y un embudo
    g.push(cil(0.06, 0.07, 0.03, 0.15, 0.93, -0.35, 0x2a2a2a, 10), cil(0.045, 0.045, 0.14, 0.15, 0.96, -0.35, 0xffd890, 10, 1.3), cil(0.06, 0.03, 0.04, 0.15, 1.1, -0.35, 0x2a2a2a, 10));
    g.push(cil(0.09, 0.012, 0.12, 0.2, 0.93, 0.0, 0x9a9a9a, 10));
  } else {
    // prensa de recarga atornillada al banco, cajas de balas y una lata de pólvora
    g.push(caja(0.18, 0.04, 0.18, -0.1, 0.93, -0.2, 0x2a2a2a), cil(0.03, 0.03, 0.45, -0.1, 0.97, -0.2, 0x5a6a7a, 8), caja(0.22, 0.08, 0.1, -0.1, 1.38, -0.2, 0x3a5a8a), ...R([cil(0.012, 0.012, 0.32, 0, 0, 0, 0xc0c0c0, 6)], -0.1, -0.2, 0, 1.42, 0.9));
    for (let k = 0; k < 4; k++) g.push(caja(0.16, 0.08, 0.1, 0.12, 0.93 + (k > 1 ? 0.08 : 0), -0.62 + (k % 2) * 0.12, [0x2a6a3a, 0xc88a20, 0x2a6a3a, 0x8a2a2a][k]));
    g.push(cil(0.07, 0.07, 0.16, -0.18, 0.93, 0.15, 0x8a2a1a, 12), cil(0.072, 0.072, 0.02, -0.18, 1.09, 0.15, 0x2a2a2a, 12));
  }
  return g;
}

function radio(nivel) {
  const g = [];
  if (nivel === 0) {
    // mesa chica, la radio a válvulas de los Méndez (o una igual), batería de auto, auriculares y un cuaderno de frecuencias
    g.push(caja(1.1, 0.04, 0.55, 0, 0.74, 0, 0x6a4a2c)); for (const [a, b] of [[-0.5, -0.22], [0.5, -0.22], [-0.5, 0.22], [0.5, 0.22]]) g.push(caja(0.05, 0.74, 0.05, a, 0, b, 0x5a3c22));
    g.push(caja(0.5, 0.3, 0.26, -0.15, 0.78, 0.05, 0x5a3a20), caja(0.46, 0.26, 0.012, -0.15, 0.8, -0.085, 0x3a2414), caja(0.2, 0.16, 0.014, -0.26, 0.85, -0.09, 0xc8b890), caja(0.16, 0.08, 0.014, -0.03, 0.9, -0.09, 0xe8c070, 1.3));
    for (const xx of [-0.04, 0.06]) g.push(...R([cil(0.022, 0.022, 0.03, 0, 0, 0, 0x1a1a1a, 10)], xx, -0.1, 0, 0.83, Math.PI / 2));
    g.push(caja(0.3, 0.2, 0.18, 0.3, 0.78, 0.04, 0x1a1a1a), caja(0.04, 0.03, 0.04, 0.22, 0.98, 0.04, 0xc83a2a), caja(0.04, 0.03, 0.04, 0.38, 0.98, 0.04, 0x2a2a2a));
    g.push(...R([new THREE.TorusGeometry(0.09, 0.012, 6, 14, Math.PI)].map(q => pint(q, 0x2a2a2a)), 0.05, 0.12, 0, 0.79, -Math.PI / 2));
    g.push(caja(0.2, 0.015, 0.26, 0.32, 0.76, -0.12, 0xe8e0c8), caja(0.18, 0.004, 0.24, 0.32, 0.776, -0.12, 0xd8d0b8));
    g.push(cil(0.004, 0.004, 0.9, -0.36, 1.08, 0.12, 0x9a9a9a, 4)); // la antena de alambre
  } else {
    // equipo de radioaficionado con lucecitas, micrófono de pie y el cable de la antena que sube al techo
    g.push(caja(0.42, 0.14, 0.28, -0.12, 1.08, 0.05, 0x2a2e34), caja(0.38, 0.08, 0.012, -0.12, 1.11, -0.09, 0x10141a));
    for (let k = 0; k < 5; k++) g.push(caja(0.025, 0.02, 0.012, -0.26 + k * 0.05, 1.135, -0.1, [0x40ff60, 0xffc030, 0x40ff60, 0xff4030, 0x40c0ff][k], 1.6));
    g.push(cil(0.05, 0.06, 0.02, 0.12, 0.76, -0.12, 0x2a2a2a, 10), cil(0.008, 0.008, 0.2, 0.12, 0.78, -0.12, 0x6a6a6a, 6), cil(0.025, 0.02, 0.07, 0.12, 0.98, -0.12, 0x1a1a1a, 10));
    g.push(cil(0.012, 0.012, 2.4, -0.4, 0.78, 0.2, 0x1a1a1a, 6));
  }
  return g;
}

function huerta(nivel) {
  const g = [];
  // dos cajones de palet sobre ladrillos, tierra negra y una lámpara de cultivo colgada (luz rosada)
  for (const xx of [-0.3, 0.3]) {
    for (const zz of [-0.55, 0.55]) g.push(caja(0.2, 0.1, 0.12, xx, 0, zz, 0xa04a2a));
    g.push(caja(0.52, 0.04, 1.4, xx, 0.1, 0, 0x9a7a52), caja(0.52, 0.3, 0.03, xx, 0.1, -0.685, 0x8a6a44), caja(0.52, 0.3, 0.03, xx, 0.1, 0.685, 0x8a6a44), caja(0.03, 0.3, 1.4, xx - 0.245, 0.1, 0, 0x8a6a44), caja(0.03, 0.3, 1.4, xx + 0.245, 0.1, 0, 0x8a6a44));
    g.push(caja(0.46, 0.22, 1.34, xx, 0.14, 0, 0x2a2018));
  }
  g.push(caja(0.08, 0.04, 1.3, 0, 2.2, 0, 0x2a2a2a), caja(0.05, 0.015, 1.2, 0, 2.185, 0, 0xff60c0, 1.6), cil(0.004, 0.004, 0.6, 0, 2.24, -0.5, 0x6a6a6a, 4), cil(0.004, 0.004, 0.6, 0, 2.24, 0.5, 0x6a6a6a, 4));
  if (nivel >= 1) {
    // lechugas y acelga (rosetas de hojas), tomateras atadas a cañas
    sem = 99;
    for (const xx of [-0.3, 0.3]) for (let k = 0; k < 4; k++) {
      const zz = -0.5 + k * 0.33, tom = xx > 0 && k % 2 === 1;
      if (tom) {
        g.push(cil(0.008, 0.008, nivel >= 2 ? 0.75 : 0.45, xx, 0.36, zz, 0xa08a5a, 4));
        const n = nivel >= 2 ? 6 : 3; for (let q = 0; q < n; q++) g.push(gema(0.07 + rnd() * 0.03, xx + (rnd() - 0.5) * 0.14, 0.45 + q * 0.09, zz + (rnd() - 0.5) * 0.12, 0x3a7a2a, 0.8 + rnd() * 0.3));
        if (nivel >= 2) for (let q = 0; q < 4; q++) g.push(gema(0.03, xx + (rnd() - 0.5) * 0.16, 0.5 + rnd() * 0.4, zz + (rnd() - 0.5) * 0.14, q % 3 ? 0xd8301a : 0xe88a20, 1.1, 1));
      } else {
        const s = nivel >= 2 ? 1.35 : 1;
        for (let q = 0; q < 6; q++) { const a = q / 6 * 6.28 + rnd(); g.push(...R([gema(0.055 * s, 0, 0, 0, q % 2 ? 0x5aa83a : 0x7ac04a, 0.9 + rnd() * 0.2)], xx + Math.cos(a) * 0.05 * s, zz + Math.sin(a) * 0.05 * s, a, 0.39 + 0.02 * s, 0.5, 0).map(m => m.scale ? m : m)); }
        g.push(gema(0.04 * s, xx, 0.42 + 0.03 * s, zz, 0x9ad860, 1));
      }
    }
  }
  if (nivel >= 2) {
    // riego por goteo con una bidón de 5 L colgado y una regadera
    g.push(cil(0.09, 0.09, 0.3, -0.6, 1.3, -0.5, 0x9ad0e8, 10, 0.9), cil(0.03, 0.03, 0.05, -0.6, 1.6, -0.5, 0x2a6ab8, 8));
    g.push(cil(0.006, 0.006, 1.4, -0.3, 0.39, 0, 0x1a1a1a, 4).rotateX(0), ...R([cil(0.006, 0.006, 1.4, 0, -0.7, 0, 0x1a1a1a, 4)], 0.3, 0, 0, 0.39, Math.PI / 2), ...R([cil(0.006, 0.006, 1.4, 0, -0.7, 0, 0x1a1a1a, 4)], -0.3, 0, 0, 0.39, Math.PI / 2));
    g.push(cil(0.1, 0.12, 0.2, 0.75, 0, 0.55, 0x2a8a4a, 12), ...R([cil(0.015, 0.02, 0.3, 0, 0, 0, 0x2a8a4a, 6)], 0.85, 0.55, 0, 0.12, 0, -1.0));
  }
  return g;
}

function barricada(nivel) {
  const g = [];
  // (en coords del garaje, con la cortina en z = −4.5; el hueco de la puerta es x ∈ [−0.85, 0.85] y queda libre para pasar)
  const bolsa = (x, y, z, ry) => R([caja(0.5, 0.17, 0.3, 0, 0, 0, 0xb8a47a, 0.85 + rnd() * 0.2), caja(0.44, 0.03, 0.26, 0, 0.16, 0, 0xc8b488)], x, z, ry, y);
  sem = 7 + nivel;
  if (nivel === 1) {
    // tablones clavados arriba del hueco, bolsas de arena a los costados
    for (let k = 0; k < 3; k++) g.push(...R([caja(2.3, 0.14, 0.04, 0, 0, 0, 0x8a6a40, 0.85 + rnd() * 0.3)], 0, -4.38, 0, 2.08 + k * 0.17, 0, (rnd() - 0.5) * 0.12));
    for (const s of [-1, 1]) for (let f = 0; f < 3; f++) for (let c = 0; c < 2; c++) g.push(...bolsa(s * (1.25 + c * 0.52), f * 0.17, -4.15 + (f % 2) * 0.05, (rnd() - 0.5) * 0.2));
  } else if (nivel === 2) {
    // chapas atornilladas, dos neumáticos, puntales y más bolsas
    for (const s of [-1, 1]) {
      g.push(...R([caja(1.15, 2.2, 0.03, 0, 0, 0, 0x7a8a8a, 0.8 + rnd() * 0.2)], s * 1.55, -4.36, 0, 0, 0, s * 0.02));
      for (let q = 0; q < 5; q++) g.push(caja(1.12, 0.012, 0.035, s * 1.55, 0.2 + q * 0.45, -4.34, 0x5a6a6a));
      g.push(...R([caja(0.08, 2.4, 0.08, 0, 0, 0, 0x6a4a2a)], s * 1.0, -3.7, 0, 0, s * -0.0, 0).map(q => q.applyMatrix4(new THREE.Matrix4().makeRotationX(0))), ...R([caja(0.08, 1.6, 0.08, 0, 0, 0, 0x6a4a2a)], s * 1.1, -3.6, 0, 0, -0.55, 0));
      g.push(...R([new THREE.TorusGeometry(0.3, 0.12, 8, 16)].map(q => pint(q, 0x1e1e1e)), s * 2.4, -3.95, 0, 0.12, Math.PI / 2), ...R([new THREE.TorusGeometry(0.3, 0.12, 8, 16)].map(q => pint(q, 0x1a1a1a)), s * 2.4, -3.95, 0.3, 0.36, Math.PI / 2));
    }
    for (let k = 0; k < 3; k++) g.push(...R([caja(2.4, 0.16, 0.05, 0, 0, 0, 0x7a5a36)], 0, -4.38, 0, 2.05 + k * 0.17, 0, (rnd() - 0.5) * 0.1));
  } else if (nivel === 3) {
    // rejas soldadas con hierro de construcción y alambre de púas en rollo afuera, a los costados de la entrada
    for (let k = 0; k < 7; k++) g.push(cil(0.018, 0.018, 2.35, -1.95 - k * 0.42, 0, -4.32, 0x4a3a30, 6), cil(0.018, 0.018, 2.35, 1.95 + k * 0.42, 0, -4.32, 0x4a3a30, 6));
    for (const y of [0.4, 1.2, 2.0]) for (const s of [-1, 1]) g.push(caja(2.9, 0.04, 0.04, s * 3.2, y, -4.32, 0x3a2e26));
    for (const s of [-1, 1]) for (let q = 0; q < 6; q++) g.push(...R([new THREE.TorusGeometry(0.34, 0.012, 4, 14)].map(t => pint(t, 0x9a9a9a)), s * (1.2 + q * 0.16), -5.25, s * 0.1, 0.36, 0, 0));
    for (let k = 0; k < 3; k++) g.push(...R([caja(1.9, 0.1, 0.06, 0, 0, 0, 0x5a5a60)], 0, -4.4, 0, 2.1 + k * 0.12));
  }
  return g;
}

// arma las mallas por nivel; M = marco del garaje (local → mundo); devuelve { piezas: { catre: [m0, m1], ... }, poner(niveles) }
export function crearRefugio(M, mat, unir, padre) {
  const NIV = { catre: [catre(0), catre(1)], banco: [banco(0), banco(1)], radio: [radio(0), radio(1)], huerta: [[], huerta(1), huerta(2)], barricada: [[], barricada(1), barricada(2), barricada(3)] };
  const base = [], piezas = {};
  for (const k in NIV) {
    const P = PUESTOS[k]; _m.makeRotationY(k === 'catre' || k === 'huerta' ? 0 : k === 'banco' ? 0 : 0).setPosition(k === 'barricada' ? 0 : P.x, 0, k === 'barricada' ? 0 : P.z);
    const W = new THREE.Matrix4().multiplyMatrices(M, _m);
    piezas[k] = NIV[k].map((gs, i) => {
      if (!gs.length) return null;
      for (const g of gs) g.applyMatrix4(W);
      if (i === 0 && k !== 'huerta' && k !== 'barricada') { base.push(...gs); return null; } // el nivel básico va a la malla fija
      const m = new THREE.Mesh(unir(gs), mat); m.visible = false; m.name = 'refugio-' + k + i; padre.add(m); return m;
    });
  }
  const mB = new THREE.Mesh(unir(base), mat); mB.name = 'refugio-base'; padre.add(mB);
  return {
    piezas,
    poner(niv) { for (const k in piezas) piezas[k].forEach((m, i) => { if (m) m.visible = k === 'huerta' || k === 'barricada' ? i === (niv[k] || 0) : i <= (niv[k] || 0) && i > 0; }); }
  };
}
