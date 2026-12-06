// v10.1 · SOLO EN MVD: interiores amueblados con identidad (uno distinto por local), desorden de apocalipsis, la calle con vida
// (autos chocados, el ómnibus de CUTCSA, barricadas, fogatas, carteles) y los comerciantes. Todo son cajas pintadas que se UNEN
// en las mallas que ya existían (interior de cada local, calle, gente): no suma llamadas por local.
import * as THREE from 'https://esm.sh/three@0.160.0';
import { aMundo, muestras, piso } from './world.js';

const Y = new THREE.Vector3(0, 1, 0), _m = new THREE.Matrix4(), _r = new THREE.Matrix4();
let sem = 1234;
const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
export function pint(g, hex, k = 1) { g = g.index ? g.toNonIndexed() : g; const c = new THREE.Color(hex).multiplyScalar(k), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; }
export const caja = (w, h, d, x, y, z, hex, k) => pint(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), hex, k);
const cil = (r, h, x, y, z, hex, n = 8) => pint(new THREE.CylinderGeometry(r, r, h, n).translate(x, y + h / 2, z), hex);
// grupo de piezas armado en el origen, girado y puesto en (x, y, z)
const poner = (gs, x, z, ry = 0, y = 0, rx = 0, rz = 0) => { _m.makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z); return gs.map(g => g.applyMatrix4(_m)); };
export function marcoCalle(i, d, ry = 0) { const m = muestras[Math.round(i)], t = m.t.clone().normalize(), n = m.n.clone().normalize(), o = aMundo(i, d); return new THREE.Matrix4().makeBasis(t, Y, n).setPosition(o.x, piso(d), o.z).multiply(_r.makeRotationY(ry)); }

// ---------- utilería ----------
const PROD = [0xd83a2a, 0xf2c200, 0x2a6ad8, 0x3aa84a, 0xf2f2e8, 0xe87a20, 0x8a3ad8, 0xc8a070];
function productos(x0, x1, z, ys, frente = -1, alto = 0.28) { const g = []; for (const y of ys) { let x = x0; while (x < x1 - 0.12) { const w = 0.1 + rnd() * 0.16, h = alto * (0.6 + rnd() * 0.5); if (rnd() > 0.18) g.push(caja(w * 0.9, h, 0.18, x + w / 2, y, z + frente * 0.0, PROD[(rnd() * PROD.length) | 0], 0.85 + rnd() * 0.3)); x += w; } } return g; }
function sangre(x, z, s = 1, y = 0.012) { const g = []; for (let k = 0; k < 6; k++) { const r = (0.2 + rnd() * 0.45) * s; g.push(caja(r, 0.004, r * (0.5 + rnd()), x + (rnd() - 0.5) * s * 0.9, y + k * 0.0006, z + (rnd() - 0.5) * s * 0.9, 0x4a0606, 0.8 + rnd() * 0.5)); } return g; }
function vidrios(x, z, n = 9) { const g = []; for (let k = 0; k < n; k++) g.push(...poner([caja(0.08 + rnd() * 0.12, 0.006, 0.05 + rnd() * 0.1, 0, 0.014, 0, 0xbfe0ea, 1.1)], x + (rnd() - 0.5) * 1.2, z + (rnd() - 0.5) * 0.9, rnd() * 3)); return g; }
function papeles(x, z, n = 7, s = 1.4) { const g = []; for (let k = 0; k < n; k++) g.push(...poner([caja(0.21, 0.004, 0.29, 0, 0.016, 0, 0xe8e2cc, 0.8 + rnd() * 0.3)], x + (rnd() - 0.5) * s, z + (rnd() - 0.5) * s, rnd() * 3)); return g; }
function silla(x, z, ry, volcada, hex = 0x6a4a2a) { const g = [caja(0.42, 0.05, 0.42, 0, 0.44, 0, hex), caja(0.42, 0.45, 0.05, 0, 0.47, 0.19, hex)]; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.push(caja(0.04, 0.44, 0.04, a * 0.18, 0, b * 0.18, hex, 0.7)); return volcada ? poner(g, x, z, ry, 0.21, Math.PI / 2) : poner(g, x, z, ry); }
function mesaRedonda(x, z, hex = 0x5a3a22) { return [cil(0.42, 0.04, x, 0.72, z, hex, 10), cil(0.05, 0.72, x, 0, z, 0x2a2a2a, 6), cil(0.25, 0.03, x, 0, z, 0x2a2a2a, 8)]; }
function bandera(x, y, z, ry, w = 1.2) { const h = w * 0.66, g = []; for (let k = 0; k < 9; k++) g.push(caja(w, h / 9, 0.02, 0, y + h - (k + 1) * h / 9, 0, k % 2 ? 0x2a5ab8 : 0xf4f4f4)); g.push(caja(w * 0.36, h * 5 / 9, 0.025, -w * 0.32, y + h * 4 / 9, 0.004, 0xf4f4f4), pint(new THREE.CylinderGeometry(w * 0.09, w * 0.09, 0.03, 10).rotateX(Math.PI / 2).translate(-w * 0.32, y + h * 0.72, 0.02), 0xf2c200)); return poner(g, x, z, ry); }
function rayas(x, y, z, ry, w, h, c1, c2, n = 6) { const g = []; for (let k = 0; k < n; k++) g.push(caja(w / n, h, 0.02, -w / 2 + (k + 0.5) * w / n, y, 0, k % 2 ? c2 : c1)); return poner(g, x, z, ry); }

// ---------- interiores: uno por local (x a lo ancho, z de la puerta (−) al fondo (+)) ----------
// ctx: { it: [], luz: [] (piezas que brillan, en coords del local), bloque(x, z, w, d, top), muro(x0, z0, x1, z1), cartel(txt, fondo, tinta, w, h, x, y, z, ry) }
export function amueblar(L, ctx) {
  sem = 777 + (L.sem || L.i || 0); const it = ctx.it, hw = L.w / 2, hp = L.p / 2, B = (...a) => it.push(caja(...a)), P = gs => it.push(...gs);
  const lampara = (x, z) => { ctx.luz.push(caja(0.9, 0.05, 0.22, x, 3.25, z, 0xfff0c0), caja(0.05, 0.12, 0.05, x, 3.3, z, 0x2a2a2a)); ctx.halo(x, 3.1, z); };
  const id = L.id;
  if (id === 'almacen') {
    // góndola del medio (con mercadería de los dos lados), heladera vitrina Conaprole, yerba, cajones de botellas, salames colgados
    B(2.0, 1.35, 0.6, 0.5, 0, 0.4, 0x9a8a6a); ctx.bloque(0.5, 0.4, 2.0, 0.6, 1.35);
    for (const y of [0.15, 0.6, 1.05]) { B(2.0, 0.03, 0.75, 0.5, y, 0.4, 0x6a5a4a); P(productos(-0.45, 1.45, 0.03, [y + 0.04])); P(productos(-0.45, 1.45, 0.77, [y + 0.04])); }
    for (const x of [-3.8, 0]) for (const y of [0.45, 0.95, 1.45]) P(productos(x - 1.15, x + 1.15, 2.6 - 0.32, [y]));
    B(0.85, 1.95, 0.9, 4.45, 0, 2.5, 0xe8e8e8); B(0.04, 1.4, 0.75, 4.0, 0.35, 2.5, 0x9ad8f0, 1.2); ctx.bloque(4.45, 2.5, 0.85, 0.9, 1.95);
    for (const y of [0.5, 0.9, 1.3]) P(poner(productos(-0.32, 0.32, 0, [0], -1, 0.2), 3.96, 2.5, Math.PI / 2, y));
    ctx.cartel('CONAPROLE', '#1a4aa8', '#ffffff', 0.8, 0.22, 4.0, 2.05, 2.5, -Math.PI / 2);
    for (let k = 0; k < 6; k++) B(0.32, 0.22, 0.2, 2.05 + (k % 3) * 0.33, ((k / 3) | 0) * 0.22, -3.35, 0xf2c200); ctx.bloque(2.4, -3.35, 1.0, 0.25, 0.44);
    ctx.cartel('YERBA CANARIAS', '#f2c200', '#1a6a2a', 1.0, 0.2, 2.38, 0.62, -3.47, Math.PI);
    for (const y of [0, 0.32]) B(0.7, 0.3, 0.5, 3.8, y, -3.3, 0x2a5a2a); P(productos(3.5, 4.1, -3.3, [0.62], -1, 0.3)); ctx.bloque(3.8, -3.3, 0.7, 0.5, 0.9);
    B(0.42, 0.24, 0.34, -3.9, 1.05, -1.6, 0x2a2a2a); B(0.5, 0.02, 0.4, -3.0, 1.05, -1.6, 0xb0b0b0); // registradora y balanza
    for (let k = 0; k < 5; k++) B(0.06, 0.45 + rnd() * 0.2, 0.06, -4.4 + k * 0.32, 2.5, -1.6, 0x6a1a12); B(1.8, 0.03, 0.03, -3.75, 3.1, -1.6, 0x3a3a3a);
    ctx.cartel('FIADO NO · HOY NO SE FÍA, MAÑANA SÍ', '#f2ead8', '#8a1a1a', 2.2, 0.3, -2.2, 2.2, 3.85, Math.PI);
    P(poner([caja(1.3, 0.3, 0.55, 0, 0, 0, 0x9a8a6a)], -1.2, -0.6, 0.6)); P(productos(-1.7, -0.7, -0.9, [0], -1, 0.12));
    P(sangre(0.4, -2.2, 1.2)); P(sangre(-2.2, 1.3, 0.8)); P(vidrios(0.2, -3.5)); P(papeles(2.2, -1.6, 5));
    lampara(-2.5, 0); lampara(2.5, 0);
  } else if (id === 'farmacia') {
    for (const s of [-1, 1]) { B(0.45, 1.8, 2.2, s * 3.55, 0, -0.5, 0xf2f2f2); ctx.bloque(s * 3.55, -0.5, 0.45, 2.2, 1.8); for (const y of [0.4, 0.85, 1.3]) P(poner(productos(-1.0, 1.0, 0, [0], -1, 0.18), s * 3.28, -0.5, -s * Math.PI / 2, y)); }
    for (const x of [-2.6, 2.6]) for (const y of [0.45, 0.95, 1.45]) P(productos(x - 1.1, x + 1.1, 2.2 - 0.32, [y], -1, 0.16));
    ctx.luz.push(caja(0.7, 0.22, 0.04, 0, 2.55, hp - 0.16, 0x30ff70), caja(0.22, 0.7, 0.04, 0, 2.31, hp - 0.16, 0x30ff70)); ctx.halo(0, 2.7, hp - 0.6);
    ctx.cartel('FARMACIA · DE TURNO', '#1a8a4a', '#ffffff', 2.0, 0.3, 0, 3.0, hp - 0.17, Math.PI);
    B(0.36, 0.22, 0.3, -0.7, 1.05, -0.3, 0x2a2a2a); for (let k = 0; k < 8; k++) B(0.08, 0.05, 0.05, 0.2 + rnd() * 0.9, 1.05, -0.4 + rnd() * 0.2, 0xffffff);
    B(0.4, 0.06, 0.4, 2.7, 0, -2.8, 0x6a6a6a); B(0.08, 1.1, 0.08, 2.7, 0.06, -2.65, 0x6a6a6a); B(0.3, 0.3, 0.1, 2.7, 1.1, -2.65, 0xe8e8e8); // balanza de pesarse
    P(poner([caja(1.6, 0.4, 0.45, 0, 0, 0, 0xf2f2f2)], -1.6, -1.6, -0.4)); for (let k = 0; k < 14; k++) B(0.09, 0.04, 0.06, -2.6 + rnd() * 2.2, 0.01, -2.4 + rnd() * 1.4, [0xffffff, 0x3a8ad8, 0xe84a3a][k % 3]);
    P(sangre(1.4, -1.6, 1.4)); P(sangre(1.9, -2.6, 0.6)); P(vidrios(-0.3, -3.2)); lampara(0, -1.2); lampara(0, 1.6);
  } else if (id === 'apto' || id === 'casa') {
    B(2.2, 0.01, 1.6, -0.8, 0.02, -0.6, 0x8a2a2a); B(1.6, 0.012, 1.2, -0.8, 0.025, -0.6, 0xb8863a); // alfombra
    P(silla(-0.8, -1.25, 0, false)); P(silla(0.1, -0.6, Math.PI / 2 + 0.3, true));
    B(0.15, 0.22, 0.15, -1.0, 0.78, -0.6, 0x6a4a1a); B(0.1, 0.3, 0.1, -0.7, 0.78, -0.5, 0xd0d0d0); // mate y termo
    B(0.45, 0.6, 1.3, -4.15, 0, -2.4, 0x4a3424); ctx.bloque(-4.15, -2.4, 0.45, 1.3, 0.6); B(0.12, 0.58, 0.95, -4.15, 0.6, -2.4, 0x111111); ctx.luz.push(caja(0.02, 0.48, 0.85, -4.08, 0.65, -2.4, 0x6a8aff));
    P(rayas(-3.1, 1.4, hp - 0.17, Math.PI, 1.4, 0.9, 0xf2c200, 0x111111, 9)); // bandera de Peñarol arriba de la cama
    ctx.cartel('CAMPEÓN DEL SIGLO', '#111111', '#f2c200', 1.2, 0.18, -3.1, 2.4, hp - 0.17, Math.PI);
    B(0.6, 0.45, 0.04, 2.6, 1.5, -hp + 0.16, 0x6a5a3a); B(0.5, 0.35, 0.02, 2.6, 1.55, -hp + 0.19, 0x3a6a8a); // cuadro (el puerto)
    for (let k = 0; k < 5; k++) P(poner([caja(0.5, 0.03, 0.4, 0, 0.02, 0, [0x3a5a8a, 0xd0c0a0, 0x8a3a3a, 0x2a2a2a, 0xe8e8e8][k])], 2.4 + rnd() * 1.4, 0.6 + rnd() * 1.6, rnd() * 3)); // ropa tirada
    P(poner([caja(1.0, 2.2, 0.06, 0, 0, 0, 0x6a4a2a)], 0.2, -hp + 0.35, 1.2)); // la puerta reventada (del 2B), tirada contra la pared
    P(sangre(0.5, -3.2, 1.0)); P(sangre(2.2, -0.8, 0.7)); P(papeles(-2.0, 0.6, 4)); lampara(-2.4, -1.2); lampara(2.8, 0.4);
  } else if (id === 'kiosco') {
    B(2.0, 0.9, 0.16, 0, 1.15, hp - 0.2, 0x5a3a24); P(productos(-0.95, 0.95, hp - 0.32, [1.2, 1.5, 1.8], -1, 0.12)); // cigarrillos
    for (let k = 0; k < 6; k++) B(0.14, 0.2, 0.14, -0.8 + k * 0.3, 1.05, 1.15, PROD[k], 1.2); // frascos de caramelos
    B(0.4, 1.2, 0.6, 1.9, 0, -1.2, 0x3a3a3a); ctx.bloque(1.9, -1.2, 0.4, 0.6, 1.2); for (let k = 0; k < 4; k++) B(0.04, 0.32, 0.24, 1.68, 0.2 + k * 0.26, -1.2, PROD[k + 2]); // revistero
    ctx.cartel('5 DE ORO · TÓMBOLA · QUINIELA', '#d83a2a', '#ffffff', 1.6, 0.26, -hw + 0.17, 2.3, 0, Math.PI / 2);
    P(papeles(0.4, -1.3, 6, 1.0)); P(sangre(-0.6, -0.9, 0.7)); P(vidrios(0, -1.9, 6)); lampara(0, 0);
  } else if (id === 'comisaria') {
    for (let q = 0; q < 2; q++) B(0.05, 2.4, 0.05, 5.7 + q * 0.2, 0, 2.6, 0x6a6a70); B(3.0, 0.06, 0.06, 4.5, 2.4, 2.6, 0x6a6a70); ctx.muro(5.6, 2.6, 6.0, 2.6);
    P(poner([caja(0.05, 2.3, 0.05, 0, 0, 0, 0x6a6a70), caja(0.05, 2.3, 0.05, 0.4, 0, 0, 0x6a6a70), caja(0.05, 2.3, 0.05, 0.8, 0, 0, 0x6a6a70), caja(0.85, 0.05, 0.05, 0.4, 2.2, 0, 0x6a6a70)], 4.05, 2.62, -1.2)); // reja de la celda, abierta
    B(1.6, 0.78, 0.8, 2.4, 0, -1.8, 0x4a3a2a); ctx.bloque(2.4, -1.8, 1.6, 0.8, 0.8); B(0.45, 0.4, 0.4, 2.2, 0.78, -1.8, 0xd8d0b8); B(0.4, 0.3, 0.02, 2.2, 0.82, -2.01, 0x1a2a1a);
    B(0.45, 0.4, 0.4, -0.3, 0.8, -1.2, 0xd8d0b8); ctx.luz.push(caja(0.36, 0.26, 0.02, -0.3, 0.86, -1.41, 0x3aff8a)); P(silla(0.1, -0.35, Math.PI, false, 0x2a2a2a)); P(silla(2.4, -1.05, Math.PI + 0.4, true, 0x2a2a2a));
    B(0.4, 0.45, 1.4, -5.55, 0, -2.9, 0x6a5a4a); ctx.bloque(-5.55, -2.9, 0.4, 1.4, 0.45); // banco de espera
    for (const x of [0.4, 1.15]) { B(0.7, 1.3, 0.5, x, 0, 4.0, 0x6a7a7a); ctx.bloque(x, 4.0, 0.7, 0.5, 1.3); }
    P(bandera(-1.6, 1.4, hp - 0.17, Math.PI, 1.3)); ctx.cartel('SECCIONAL 10ª · JEFATURA DE MONTEVIDEO', '#1a3a7a', '#ffffff', 2.6, 0.26, -1.6, 2.55, hp - 0.17, Math.PI);
    B(2.0, 0.5, 0.75, 4.6, 0, 3.75, 0x5a5a5a); B(1.8, 0.1, 0.6, 4.6, 0.5, 3.75, 0x6a4a3a); // cucheta (y el poncho)
    P(papeles(-1.5, -0.4, 12, 3)); P(sangre(-2.6, -2.8, 1.3)); P(sangre(3.8, 1.2, 0.9)); P(vidrios(0.2, -4.0)); lampara(-3, -1.5); lampara(2.5, -1.5); lampara(-1, 2.2);
  } else if (id === 'confiteria') { // v15 · Confitería La Paz (18 de Julio): vitrina de masas, espejos, mesas de mármol, la cafetera
    B(L.w - 0.6, 1.6, 0.04, 0, 1.0, hp - 0.16, 0x9aa8b0, 0.9); B(L.w - 0.4, 0.1, 0.08, 0, 2.62, hp - 0.18, 0x8a6a2a); // espejo con marco dorado
    B(2.0, 0.5, 0.55, -2.4, 1.05, 2.4 + 0.02, 0xd8e4e8, 0.85); for (let k = 0; k < 6; k++) B(0.26, 0.12, 0.26, -3.2 + k * 0.32, 1.1, 2.4, [0xc88a5a, 0xe8d0a0, 0x7a3a1a, 0xf2e8d8][k % 4]); // masas en la vitrina
    B(0.6, 0.55, 0.45, 2.8, 1.05, -1.4, 0x8a8a8a); B(0.14, 0.2, 0.14, 2.65, 1.6, -1.4, 0x2a2a2a); B(0.14, 0.2, 0.14, 2.95, 1.6, -1.4, 0x2a2a2a); // la cafetera sobre el mostrador
    ctx.cartel('CONFITERÍA LA PAZ · DESDE 1935', '#3a1a10', '#e8c878', 2.8, 0.26, 0, 2.95, hp - 0.17, Math.PI);
    for (const [x, z] of [[-2.6, -1.2], [0.2, 0.6], [-0.6, -2.4]]) { P([cil(0.42, 0.04, x, 0.74, z, 0xe8e4dc, 12), cil(0.05, 0.74, x, 0, z, 0x2a2a2a, 5)]); ctx.bloque(x, z, 0.8, 0.8, 0.76); P(silla(x - 0.65, z, Math.PI / 2, rnd() > 0.6)); P(silla(x + 0.65, z, -Math.PI / 2, false)); }
    P(poner([cil(0.42, 0.04, 0, 0, 0, 0xe8e4dc, 12), cil(0.05, 0.74, 0, 0.04, 0, 0x2a2a2a, 5)], 1.8, 1.4, 0, 0.42, Math.PI / 2)); // una mesa volcada
    for (let k = 0; k < 9; k++) P(poner([caja(0.12, 0.08, 0.12, 0, 0, 0, 0xf2f2ee)], -3.5 + rnd() * 6, -3 + rnd() * 4.5, rnd() * 3)); // tazas rotas
    P(vidrios(-0.8, -3.0, 10)); P(sangre(0.8, -0.8, 1.1)); P(papeles(-2.0, 0.8, 5)); lampara(-2, 0.4); lampara(2, -0.8);
  } else if (id === 'boliche') {
    B(4.6, 0.04, 0.32, -2.5, 1.3, hp - 0.2, 0x3a2418); B(4.6, 0.04, 0.32, -2.5, 1.85, hp - 0.2, 0x3a2418);
    for (const y of [1.34, 1.89]) for (let k = 0; k < 16; k++) B(0.08, 0.28 + rnd() * 0.1, 0.08, -4.6 + k * 0.28, y, hp - 0.2, [0x2a6a2a, 0x8a4a12, 0xd8c070, 0x6a1a1a, 0x3a3a8a][k % 5], 1.1);
    ctx.cartel('GRAPPAMIEL · MEDIO Y MEDIO · CHIVITO', '#1a1a1a', '#f2c200', 2.6, 0.26, -2.5, 2.45, hp - 0.17, Math.PI);
    for (const x of [-4.4, -3.2, -2.0, -0.8]) P([cil(0.18, 0.04, x, 0.72, 2.05, 0x8a2a1a, 8), cil(0.04, 0.72, x, 0, 2.05, 0x2a2a2a, 5)]);
    for (const [x, z] of [[-2.6, -0.5], [0.4, 0.2]]) { P(mesaRedonda(x, z)); ctx.bloque(x, z, 0.8, 0.8, 0.76); P(silla(x - 0.65, z, Math.PI / 2, false)); P(silla(x + 0.65, z, -Math.PI / 2, rnd() > 0.5)); }
    P(poner(mesaRedonda(0, 0), -3.8, -2.7, 0, 0.42, Math.PI / 2)); // mesa volcada
    B(0.12, 0.62, 1.0, hw - 0.18, 2.0, 0.8, 0x111111); ctx.luz.push(caja(0.02, 0.52, 0.9, hw - 0.25, 2.05, 0.8, 0x5aff6a)); // la tele (todavía da el partido)
    B(1.0, 0.85, 1.3, 4.4, 0, 0.6, 0x8a4a2a, 0.8); ctx.bloque(4.4, 0.6, 1.0, 1.3, 0.85); B(0.9, 0.03, 1.2, 4.4, 0.85, 0.6, 0x1a1a1a); B(0.5, 2.3, 0.5, 4.6, 1.0, 0.6, 0x5a3a24, 0.7); // parrilla + campana
    for (let k = 0; k < 5; k++) ctx.luz.push(caja(0.18, 0.04, 0.12, 4.15 + (k % 3) * 0.25, 0.75, 0.25 + k * 0.15, k % 2 ? 0xff6a20 : 0xffa030)); for (let k = 0; k < 3; k++) B(0.3, 0.05, 0.12, 4.2 + k * 0.2, 0.88, 0.6 + (k - 1) * 0.3, 0x6a1a10); ctx.halo(4.4, 1.1, 0.6);
    ctx.cartel('PARRILLA EL HACHA', '#6a1a10', '#f8e8c8', 1.2, 0.22, hw - 0.17, 2.75, 0.6, -Math.PI / 2);
    P(rayas(-hw + 0.17, 1.6, 0.6, Math.PI / 2, 1.2, 0.8, 0xffffff, 0x5ab4e8, 7)); // bandera celeste
    for (let k = 0; k < 7; k++) P(poner([caja(0.07, 0.24, 0.07, 0, 0, 0, 0x2a6a2a)], -1.0 + rnd() * 2.6, -2.5 + rnd() * 1.8, rnd() * 3, 0.035, Math.PI / 2));
    P(vidrios(-1.2, -1.6, 12)); P(sangre(-0.6, -2.4, 1.3)); P(sangre(-3.4, 1.6, 0.8)); lampara(-2.5, 0.6); lampara(1.5, -1.2);
  } else if (id === 'ferreteria') {
    B(0.04, 1.3, 2.2, hw - 0.17, 0.9, 0, 0xa08060); for (let k = 0; k < 10; k++) B(0.04, 0.3 + rnd() * 0.3, 0.06 + rnd() * 0.12, hw - 0.21, 1.0 + (k % 3) * 0.38, -0.9 + (k / 3 | 0) * 0.55, [0x3a3a3a, 0xc83a2a, 0xe8b830][k % 3]); // herramientas colgadas
    for (const [x, z] of [[3.6, -3.2], [3.1, -3.3], [3.6, -2.7]]) P([cil(0.17, 0.32, x, 0, z, [0xe8e8e8, 0x3a6ad8, 0xc83a2a][(rnd() * 3) | 0], 10), cil(0.17, 0.32, x, 0.32, z, 0xe8e8e8, 10)]); ctx.bloque(3.4, -3.05, 0.9, 0.8, 0.64);
    for (let k = 0; k < 3; k++) P([cil(0.32, 0.25, -1.4, k * 0.25, 0.6, 0x1a1a1a, 12)]); ctx.bloque(-1.4, 0.6, 0.7, 0.7, 0.75);
    P(poner([caja(0.05, 2.6, 0.05, -0.22, 0, 0, 0x9a9a9a), caja(0.05, 2.6, 0.05, 0.22, 0, 0, 0x9a9a9a), ...[0.4, 0.8, 1.2, 1.6, 2.0].map(y => caja(0.44, 0.04, 0.04, 0, y, 0, 0x9a9a9a))], -hw + 0.4, 0.8, Math.PI / 2, 0, 0, -0.18));
    for (let k = 0; k < 6; k++) P(poner([caja(0.2, 2.0, 0.03, 0, 0, 0, 0xc8a060, 0.9 + rnd() * 0.2)], -hw + 0.25, -0.9 + k * 0.12, Math.PI / 2, 0, 0, -0.12)); // tablas
    ctx.cartel('EL TORNILLO · TODO PARA LA OBRA', '#d08a20', '#1a1a1a', 2.4, 0.26, 0, 2.55, hp - 0.17, Math.PI);
    for (let k = 0; k < 20; k++) B(0.03, 0.01, 0.03, -1 + rnd() * 3, 0.01, -3 + rnd() * 2, 0xb0b0b0);
    P(sangre(1.2, -2.6, 1.0)); P(papeles(-2.6, -0.6, 5)); lampara(-2, 0); lampara(2, 0);
  } else if (id === 'club') {
    for (let k = 0; k < 4; k++) P(poner([caja(0.03, 2.6, 0.03, 0, 0, 0, 0x8a6a3a)], -1.6 + k * 0.3, hp - 0.16, 0, 0.3, 0, 0.35)); // cañas
    P(poner([caja(0.7, 0.14, 0.12, 0, 0.28, 0, 0xf06a10), caja(0.7, 0.14, 0.12, 0, -0.28, 0, 0xf06a10), caja(0.14, 0.7, 0.12, 0.28, -0.35, 0, 0xf06a10), caja(0.14, 0.7, 0.12, -0.28, -0.35, 0, 0xf06a10)], -hw + 0.18, -0.6, Math.PI / 2, 1.8)); // salvavidas
    B(0.02, 1.2, 1.8, hw - 0.16, 1.2, -1.2, 0x2a4a3a, 0.8); B(0.8, 0.35, 0.05, 1.0, 2.1, hp - 0.16, 0x6a5a3a); B(0.6, 0.16, 0.04, 1.0, 2.2, hp - 0.19, 0x8ab0c0); // red y la corvina disecada
    ctx.cartel('CLUB DE PESCA · FUNDADO 1952', '#2a4a6a', '#ffffff', 2.2, 0.24, -1.0, 2.6, hp - 0.17, Math.PI);
    B(0.6, 0.45, 0.4, -2.4, 0, -2.1, 0x2a6a9a); B(0.6, 0.1, 0.4, -2.4, 0.45, -2.1, 0xe8e8e8); ctx.bloque(-2.4, -2.1, 0.6, 0.4, 0.55); // conservadora
    P(silla(-0.7, -1.25, 0.2, false, 0xe8e8e8)); P(silla(0.75, -0.6, -Math.PI / 2, true, 0xe8e8e8));
    for (let k = 0; k < 6; k++) B(0.3, 0.2, 0.01, -3.2 + k * 0.5, 2.9, hp - 0.5, k % 2 ? 0x2a4a6a : 0xf2f2f2);
    P(sangre(1.6, -2.0, 0.9)); P(papeles(0.4, 0.4, 4)); lampara(0, 0);
  } else if (id === 'parada') {
    ctx.cartel('121 · CIUDADELA ↔ YI', '#3a6a9a', '#ffffff', 1.6, 0.3, 0, 1.6, hp - 0.17, Math.PI);
    P(papeles(0, -0.4, 5, 2));
  } else if (id === 'conventillo') {
    B(1.8, 0.55, 0.9, -3.2, 0, 2.4, 0x8a6a4a); ctx.bloque(-3.2, 2.4, 1.8, 0.9, 0.55);
    B(0.9, 1.6, 0.5, 3.6, 0, 2.6, 0x5a3a24); ctx.bloque(3.6, 2.6, 0.9, 0.5, 1.6);
    B(1.1, 0.75, 0.7, 0, 0, -0.2, 0x6a4a2a); ctx.bloque(0, -0.2, 1.1, 0.7, 0.75);
    P(silla(-0.8, -0.8, 0.4, false)); P(silla(0.8, -0.6, -0.4, true));
    ctx.cartel('SE ALQUILA · CONSULTAR', '#f2ead8', '#3a2a1a', 1.6, 0.24, 0, 2.3, hp - 0.17, Math.PI);
    for (let k = 0; k < 4; k++) B(0.7, 0.12, 0.5, -3.4 + k * 0.85, 2.5, 0.4, 0xc8b898);
    P(sangre(-1.2, 1.4, 1.1)); P(papeles(1.6, -1.2, 6)); P(vidrios(0, -hp + 0.4, 6));
    lampara(-2, 0); lampara(2, 1);
  } else if (id === 'escuela') {
    for (const x of [-4.6, 0, 4.6]) { B(3.4, 0.75, 0.7, x, 0, 2.6, 0x7a5a3a); ctx.bloque(x, 2.6, 3.4, 0.7, 0.75); B(3.4, 0.04, 0.55, x, 0.75, 2.55, 0xf2ead0); }
    B(1.6, 0.8, 0.7, 0, 0, -2.2, 0x4a3a2a); ctx.bloque(0, -2.2, 1.6, 0.7, 0.8);
    ctx.cartel('GRADO 4º · MAESTRA SILVIA', '#1a3a6a', '#ffffff', 2.2, 0.26, 0, 2.4, hp - 0.17, Math.PI);
    for (let k = 0; k < 8; k++) B(0.12, 0.55, 0.12, -5.5 + k * 1.4, 0, -1.0, 0x6a4a2a);
    P(silla(-1.2, -1.6, 0, false, 0x8a6a3a)); P(silla(1.4, -1.4, 0.3, true, 0x8a6a3a));
    P(papeles(-2, 1.2, 10, 3)); P(sangre(3.2, -2.6, 1.0)); P(vidrios(0, -hp + 0.3, 8));
    lampara(-4, 0); lampara(4, 0); lampara(0, 1);
  } else if (id === 'garaje') {
    B(2.4, 0.9, 1.2, -3.0, 0, 2.4, 0x4a4a4a); ctx.bloque(-3.0, 2.4, 2.4, 1.2, 0.9);
    for (const y of [0, 0.4, 0.8]) B(2.2, 0.08, 0.5, -3.0, y + 0.9, 2.4, 0x3a3a3a);
    B(0.8, 1.4, 0.6, 3.6, 0, 2.8, 0x6a5a3a); ctx.bloque(3.6, 2.8, 0.8, 0.6, 1.4);
    B(1.6, 0.7, 0.8, 2.2, 0, -2.0, 0x5a4a2a); ctx.bloque(2.2, -2.0, 1.6, 0.8, 0.7);
    for (let k = 0; k < 5; k++) B(0.08, 1.2, 0.08, -1.6 + k * 0.7, 0, 3.4, 0x7a7a7a);
    ctx.cartel('NO ESTACIONAR · TALLER', '#c8202a', '#ffffff', 2.0, 0.26, 0, 2.6, hp - 0.17, Math.PI);
    P(sangre(-0.4, -1.2, 1.2)); P(papeles(1, 1, 4));
    lampara(-2, 0); lampara(2, 0);
  } else if (id === 'policlinica') {
    for (const x of [-3.4, 0, 3.4]) { B(2.6, 1.9, 0.5, x, 0, 3.2, 0xe8e8e8); ctx.bloque(x, 3.2, 2.6, 0.5, 1.9); }
    B(1.8, 0.85, 0.7, 0, 0, -1.6, 0x8aa8a8); ctx.bloque(0, -1.6, 1.8, 0.7, 0.85);
    B(0.9, 1.1, 0.6, 4.0, 0, -2.6, 0xd0d8d8); ctx.bloque(4.0, -2.6, 0.9, 0.6, 1.1);
    ctx.cartel('SALA DE ESPERA · NO ENTRAR', '#1a7a5a', '#ffffff', 2.4, 0.26, 0, 2.5, hp - 0.17, Math.PI);
    P(silla(-2.2, -2.4, 0.2, false, 0xe8e8e8)); P(silla(-1.0, -2.6, -0.1, true, 0xe8e8e8)); P(silla(2.0, -2.2, 0.4, false, 0xe8e8e8));
    P(sangre(-1.6, 1.4, 2.0)); P(sangre(2.8, 0.4, 1.4)); P(vidrios(0, -hp + 0.3, 10)); P(papeles(0, 0, 8, 3));
    lampara(-3, 0); lampara(3, 0);
  } else if (id === 'deposito') {
    for (const [x, z] of [[-5, 5], [0, 5], [5, 5], [-5, 0], [5, 0], [-5, -4], [5, -4]]) {
      B(2.4, 1.8, 1.2, x, 0, z, [0x2a6a8a, 0x8a3a2a, 0xc8a020][(Math.abs(x) + Math.abs(z | 0)) % 3]);
      ctx.bloque(x, z, 2.4, 1.2, 1.8);
    }
    B(2.0, 0.9, 0.8, 0, 0, -6.4, 0x5a4a2a); ctx.bloque(0, -6.4, 2.0, 0.8, 0.9);
    ctx.cartel('ADUANA · PROHIBIDO PASAR', '#2a2a2a', '#ffd040', 2.6, 0.28, 0, 2.6, hp - 0.17, Math.PI);
    P(sangre(2, -2, 1.6)); P(papeles(-3, -5, 6, 2)); P(vidrios(0, -hp + 0.4, 8));
    lampara(-4, 2); lampara(4, 2); lampara(0, -3);
  }
}

// ---------- persona (comerciantes, Doña Chela) ----------
function persona(c) { // c: { remera, pantalon, piel, pelo, gorro?, delantal?, sentada? }
  const g = [], s = c.sentada ? 0.45 : 0;
  if (!c.sentada) for (const x of [-0.11, 0.11]) g.push(caja(0.15, 0.82, 0.18, x, 0, 0, c.pantalon), caja(0.17, 0.08, 0.28, x, 0, -0.04, 0x1a1a1a));
  else for (const x of [-0.11, 0.11]) g.push(caja(0.15, 0.16, 0.5, x, 0.4, -0.2, c.pantalon), caja(0.15, 0.45, 0.16, x, 0, -0.42, c.pantalon));
  g.push(caja(0.44, 0.62, 0.26, 0, 0.82 - s, 0, c.remera)); if (c.delantal) g.push(caja(0.36, 0.6, 0.02, 0, 0.62 - s, -0.14, c.delantal));
  for (const x of [-0.29, 0.29]) g.push(caja(0.13, 0.58, 0.14, x, 0.86 - s, 0, c.remera, 0.9), caja(0.11, 0.12, 0.12, x, 0.74 - s, 0, c.piel));
  g.push(caja(0.12, 0.08, 0.12, 0, 1.44 - s, 0, c.piel), caja(0.26, 0.3, 0.28, 0, 1.5 - s, 0, c.piel), caja(0.28, 0.1, 0.3, 0, 1.76 - s, 0.01, c.pelo));
  g.push(caja(0.05, 0.04, 0.01, -0.06, 1.66 - s, -0.141, 0x111111), caja(0.05, 0.04, 0.01, 0.06, 1.66 - s, -0.141, 0x111111));
  if (c.bigote) g.push(caja(0.14, 0.035, 0.01, 0, 1.57 - s, -0.142, c.pelo));
  if (c.gorro) g.push(caja(0.3, 0.1, 0.32, 0, 1.8 - s, 0, c.gorro), caja(0.3, 0.03, 0.16, 0, 1.8 - s, -0.22, c.gorro));
  if (c.mate) g.push(caja(0.09, 0.12, 0.09, 0.3, 0.86 - s, -0.12, 0x6a4a1a), caja(0.08, 0.32, 0.08, -0.3, 0.6 - s, -0.1, 0xd0d0d0));
  return g;
}
// ---------- la calle: autos chocados, ómnibus, barricadas, fogatas, comerciantes ----------
// ctx: { geo: [] (calle), luz: [], gente: [], bloque(M, x, z, w, d, top), halo(xw, y, zw), cartel(txt, fondo, tinta, w, h, x, y, z, ry, M), fuego(xw, yw, zw) }
export const COMERCIANTES = [
  { id: 'ruben', x: -36.4, z: 19.6, ry: Math.PI / 2, nombre: 'Rubén, el kiosquero', titulo: 'Rubén · Se cambia todo', linea: '¿Qué hacés, botija? Acá no entran ni los finados ni los de la DGI. Tengo de todo, pero fiado no, eh. Mirá el cartel.' },
  { id: 'negra', x: -54.4, z: 32.2, ry: 0, nombre: 'La Negra del conventillo', titulo: 'La Negra · Pescado y pólvora', linea: 'Al patio no se meten, mi amor. Por las escaleras se caen solitos. Si querés irte en el furgón del Flaco, primero comprame algo, que la vida está cara.' },
  { id: 'pocho', x: -18.5, z: -32.2, ry: 0.15, nombre: 'El Pocho y su F-100', titulo: 'El Pocho · Taller ambulante', linea: 'La F-100 no arranca pero el taller anda. Traeme chatarra y te armo lo que quieras. Las molotov me salen bárbaras, son de grappa de la buena.' },
  { id: 'facu', x: 13.0, z: -8.4, ry: 0, nombre: 'Facu, el gurí', titulo: 'Facu', linea: '¡Shhh! Si gritás vienen. Estoy esperando a mi viejo acá atrás de la barricada. ¿Vos sos bueno, no? Tenés cara de bueno.' },
  { id: 'chela', x: -3.4, z: -29.0, ry: Math.PI, nombre: 'Doña Chela', titulo: 'Doña Chela', linea: 'Ay, m\'hijo, menos mal que no sos uno de esos. Mi nieto Brian se fue al almacén de Don Tito a buscar yerba y no volvió. Si encontrás su celular… algo sabré. Tengo cosas guardadas.' }
];
// misiones: quién la da, qué hay que traer y de dónde (local + x, z del local, o '@x,z' en el barrio)
export const MISIONES = [
  { id: 'brian', npc: 'chela', cosa: 'el celular de Brian', donde: ['almacen', 1.9, 1.5], lugar: 'el almacén de Don Tito',
    pide: 'Mi nieto Brian se fue al almacén de Don Tito a buscar yerba y no volvió. Si encontrás su celular… algo sabré. Tengo cosas guardadas.',
    espera: '¿Y, m\'hijo? En el almacén de Don Tito, atrás del mostrador capaz. Andá con cuidado.',
    trae: '¡Es el de Brian! «Me voy con los del portón norte»… ¡Está vivo! Tomá, llevate esto, que yo no lo voy a usar.',
    gracias: 'Dios te bendiga, m\'hijo. Si ves a mi Brian cerca del furgón, decile que la abuela lo espera con tortas fritas.', premio: '2 mates, $80, +30 de blindaje y dos pistas' },
  { id: 'termo', npc: 'ruben', cosa: 'el termo Stanley del viejo', donde: ['escuela', 1.8, -2.2], lugar: 'la Escuela Nº 17',
    pide: 'Se me perdió el termo Stanley del viejo. Lo dejé en la escuela, cuando fuimos a buscar tizas para la fogata. Sin termo no hay mate, botija.',
    espera: 'La Escuela Nº 17, al norte de la plazoleta. En el escritorio de la maestra, seguro.',
    trae: '¡El termo! Mirá que es de los caros. Tomá, esto te va a servir más a vos que a mí.',
    gracias: 'Ahora sí, un mate como la gente. Cuidate en la plaza, de noche se llena.', premio: 'un revólver y balas' },
  { id: 'red', npc: 'negra', cosa: 'la red del finado Washington', donde: ['deposito', 4.2, 4.8], lugar: 'el depósito aduanero',
    pide: 'Washington dejó una red en el depósito, la de pescar lisa. Traemela y te cuido yo, que esos de aduana no perdonan.',
    espera: 'El depósito de la aduana, al este. La puerta está trabada, vas a tener que echarla. Ahí adentro hay de todo, y de los malos también.',
    trae: 'La red de Washington… gracias, mi amor. Tomá, una cosa que a mí no me sirve más.',
    gracias: 'Con esta red no se pesca más, pero queda de recuerdo. Andá con Dios.', premio: '+20 de vida máxima' },
  { id: 'bateria', npc: 'pocho', cosa: 'la batería del 121', donde: ['@-4,-48.0', 0, 0], lugar: 'el 121 atravesado al fondo de Yi, en el borde sur',
    pide: 'Se me murió la batería de la F-100. En el 121 que tapó la calle Ciudadela, abajo, hay una que capaz anda. Traemela y te pinto el fierro.',
    espera: 'El bondi de CUTCSA, el que está atravesado al sur, contra las barricadas. Mirá de no hacer ruido, que la alarma de algún auto todavía anda.',
    trae: '¡Arranca! Bueno, arrancaría. Tomá la chapa y los molotov, te los ganaste.',
    gracias: 'Cuando salgamos de acá te llevo de acompañante, en la caja.', premio: '3 molotov y la skin «Chapa y pintura»' },
  { id: 'pelota', npc: 'facu', cosa: 'la pelota firmada por el Chino Recoba', donde: ['boliche', -4.2, -1.4], lugar: 'el boliche El Hacha',
    pide: 'Se me quedó la pelota en el Hacha. La firmó el Chino. Si me la traés te doy lo que junté, te lo juro.',
    espera: 'El Hacha queda al suroeste, al lado del patio. No entres si escuchás ruidos, hay uno adentro.',
    trae: '¡Es esa! Mirá la firma. Tomá, es todo lo que tengo. Y una pista que escuché.',
    gracias: 'Cuando vuelva mi viejo le voy a mostrar. Gracias, de verdad.', premio: 'una pista, $60 y petardos' }
];

export function crearCalle(ctx) {
  // la calle (autos, bondis, barricadas) la arma mvd3.crearBarrio; acá solo los puestos de los comerciantes
  const G = (M, gs) => { for (const g of gs) ctx.geo.push(g.applyMatrix4(M)); };
  const marco = (x, z, ry) => ctx.marco(x, z, ry);
  const barricada = (x, z, ry, largo = 4) => { const M = marco(x, z, ry), g = []; for (let t = -largo / 2 + 0.3; t < largo / 2; t += 0.6) { g.push(caja(0.58, 0.28, 0.42, t, 0, 0, 0xa89a6a, 0.85 + rnd() * 0.2), caja(0.58, 0.28, 0.42, t + 0.15, 0.28, 0, 0xb8a87a, 0.8 + rnd() * 0.2)); }
    g.push(caja(largo * 0.8, 0.08, 0.2, 0, 0.7, -0.05, 0x8a6a3a)); G(M, g); for (let t = -largo / 2; t <= largo / 2 + 0.01; t += 0.7) ctx.bloque(M, t, 0, 0.7, 0.5, 0.7); return M; };
  const out = [];
  for (const C of COMERCIANTES) {
    let M, cara, pie = null, pieRy = null;
    if (C.id === 'ruben') { M = marco(C.x, C.z, C.ry);
      G(M, [caja(3.2, 1.05, 0.6, 0, 0, -0.2, 0x8a6a3a), caja(3.4, 0.08, 2.6, 0, 2.4, 0.6, 0x9a9aa0), caja(0.08, 2.4, 0.08, -1.65, 0, -0.5, 0x5a5a5a), caja(0.08, 2.4, 0.08, 1.65, 0, -0.5, 0x5a5a5a), caja(3.3, 2.4, 0.08, 0, 0, 1.9, 0x9a9aa0, 0.8), caja(0.08, 2.4, 2.4, -1.65, 0, 0.7, 0x9a9aa0, 0.85), caja(0.08, 2.4, 2.4, 1.65, 0, 0.7, 0x9a9aa0, 0.85)]);
      G(M, productos(-1.4, 1.4, -0.2, [1.05], -1, 0.2)); for (let x = -1.5; x <= 1.5; x += 0.25) G(M, [caja(0.03, 1.3, 0.03, x, 1.05, -0.5, 0x3a3a3a)]);
      ctx.bloque(M, 0, 0.6, 3.4, 2.6, 2.4); ctx.cartel('RUBÉN · SE CAMBIA TODO', '#c83a2a', '#ffffff', 2.8, 0.36, 0, 2.6, -0.52, Math.PI, M);
      barricada(C.x - 2.2, C.z - 2.4, C.ry + 1.2, 3); barricada(C.x - 2.2, C.z + 2.4, C.ry - 1.2, 3); cara = [0, 0.6];
      pie = [0, 0.5];
    } else if (C.id === 'negra') { M = marco(C.x, C.z, C.ry);
      G(M, [caja(1.6, 0.9, 0.7, 0, 0, -0.1, 0x3a6a8a), caja(1.8, 0.05, 1.6, 0, 2.1, 0.3, 0xe8d8b8), caja(0.06, 2.1, 0.06, -0.85, 0, -0.4, 0x6a4a2a), caja(0.06, 2.1, 0.06, 0.85, 0, -0.4, 0x6a4a2a)]);
      for (let k = 0; k < 4; k++) G(M, [caja(0.32, 0.08, 0.12, -0.5 + k * 0.33, 0.92, -0.15, 0x8ab0c0)]); for (let k = 0; k < 3; k++) G(M, [caja(0.2, 0.3, 0.2, -0.5 + k * 0.5, 0.9, 0.15, 0xb83a2a)]);
      ctx.bloque(M, 0, 0.1, 1.6, 1.0, 1.0); ctx.cartel('LA NEGRA · PESCADO Y PÓLVORA', '#3a6a8a', '#ffffff', 1.6, 0.26, 0, 2.2, -0.45, Math.PI, M); cara = [0, 0.45];
      pie = [0, 0.45];
    } else if (C.id === 'pocho') { M = marco(C.x, C.z, C.ry);
      const g = [caja(2.0, 0.8, 5.0, 0, 0.35, 0, 0x7ab0c8), caja(1.9, 0.75, 1.6, 0, 1.15, -0.9, 0x7ab0c8, 0.9), caja(1.8, 0.5, 0.05, 0, 1.25, -1.72, 0x1a2a3a), caja(2.0, 0.5, 0.06, 0, 1.15, 2.45, 0x7ab0c8, 0.8), caja(1.9, 0.05, 2.6, 0, 1.15, 1.1, 0x6a5a4a)];
      for (const [a, b] of [[-1, -1.6], [1, -1.6], [-1, 1.6], [1, 1.6]]) g.push(pint(new THREE.CylinderGeometry(0.38, 0.38, 0.24, 10).rotateZ(Math.PI / 2).translate(a * 0.95, 0.38, b), 0x111111));
      for (let k = 0; k < 5; k++) g.push(caja(0.4, 0.3, 0.3, -0.6 + (k % 3) * 0.45, 1.2, 0.5 + (k / 3 | 0) * 0.4, [0x5a5a5a, 0x8a6a3a, 0x3a5a3a][k % 3]));
      G(M, g); ctx.bloque(M, 0, 0, 2.0, 5.0, 1.6); G(M, [caja(1.6, 0.85, 0.7, -2.2, 0, -0.5, 0x6a4a2a), caja(0.3, 0.2, 0.2, -2.5, 0.85, -0.5, 0xc83a2a), caja(0.4, 0.06, 0.1, -1.9, 0.85, -0.6, 0x9a9a9a)]); ctx.bloque(M, -2.2, -0.5, 1.6, 0.7, 0.9);
      ctx.cartel('EL POCHO · TALLER · SE ARMAN MOLOTOV', '#2a4a6a', '#f2c200', 2.2, 0.3, 0, 2.05, 2.5, 0, M); barricada(C.x + 3.2, C.z - 1.2, C.ry + 0.9, 3); cara = [-2.2, 0.15];
      pie = [0, -2.95]; pieRy = 0; // el Pocho metido en el motor de la F-100 (mira al capó)
    } else if (C.id === 'facu') { M = marco(C.x, C.z, C.ry); cara = [0, 0.4]; pie = [0, 0.4];
    } else if (C.id === 'chela') { M = marco(C.x, C.z, C.ry); cara = [0.6, 0.35]; pie = [0.6, 0.62];
    }
    const p = new THREE.Vector3(cara[0], 0, cara[1] - 1.25).applyMatrix4(M), centro = new THREE.Vector3(cara[0], 0, cara[1]).applyMatrix4(M);
    // v12: sin halo flotante ni persona de cartón: la gente animada (gente.js) se para en `pie` mirando hacia `yaw`
    const pw = new THREE.Vector3(pie[0], 0, pie[1]).applyMatrix4(M);
    out.push({ ...C, p, centro, pie: pw, yaw: pieRy !== null ? C.ry + pieRy : Math.atan2(p.x - pw.x, p.z - pw.z) });
  }
  return out;
}
// v14: el Puerto amuebla sus locales con las mismas piezas
export const piezasMueble = { productos, sangre, vidrios, papeles, silla, mesaRedonda, bandera, rayas, poner, cil };
