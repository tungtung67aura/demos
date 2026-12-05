// v14 · EL PUERTO: la Rambla 25 de Agosto, el Mercado del Puerto y la peatonal Pérez Castellano.
// Segundo barrio de Solo en MVD. Se genera recién la primera vez que cruzás por la Puerta de la Ciudadela (carga por zonas)
// y expone la MISMA api que crearMVD, así game.js lo maneja igual que al barrio. Todo en coordenadas de mundo (OZ = 3200),
// con los mismos materiales del barrio (mismos programas: no compila nada nuevo) y mallas fusionadas por sector.
import * as THREE from 'https://esm.sh/three@0.160.0';
import { pint, caja } from './mvd2.js';
import { acabar } from './acabados.js';
import { geoOlivia } from './olivia.js';

export const OXB = 0, OZB = 3200, PISO = 1.2;
const ALTO = 3.4, GR = 0.25;
// rectángulos caminables (coords locales): el puerto y la escollera
export const BOUNDS_B = { x0: -55, x1: 55, z0: -47, z1: 39.5 };
export const ESCOLLERA = { x0: -47.2, x1: -42.8, z0: 39, z1: 66 };
export const MERCADO = { x0: -22, x1: 22, z0: -6, z1: 16, cx: 0, cz: 5 };
export const LLEGADA = { x: 0, z: -43.2, yaw: Math.PI };  // al cruzar la Puerta de la Ciudadela, mirando al norte
export const PASAJE_B = { x: 0, z: -45.6 };                 // volver al barrio
export const LANCHA = { x: -41.0, z: 59.6, sube: { x: -43.6, z: 60.5 } };
const W = (x, z, out = new THREE.Vector3()) => out.set(OXB + x, 0, OZB + z);

// locales con interior: frente = -Z local (ry: 0 mira a -z, π a +z, -π/2 a +x, π/2 a -x)
export const LOCALES_B = [
  { id: 'gallego', nombre: 'Bar El Gallego', x: -9.9, z: -30, w: 8, p: 7, ry: -Math.PI / 2, color: 0xd8b878, toldo: 0x1a5a3a },
  { id: 'pescaderia', nombre: 'Pescadería Doña Rosa', x: -9.4, z: -40, w: 7, p: 6, ry: -Math.PI / 2, color: 0x9ac4c8, toldo: 0x2a6aa8 },
  { id: 'recuerdos', nombre: 'Recuerdos del Puerto', x: 9.4, z: -29.75, w: 7.5, p: 6, ry: Math.PI / 2, color: 0xe0a890, toldo: 0xa83a2a },
  { id: 'aduana', nombre: 'Administración del Puerto', x: -36, z: 5, w: 10, p: 9, ry: -Math.PI / 2, color: 0xc8c0a8, toldo: 0x2a3a5a },
  { id: 'camara', nombre: 'Cámara de frío', x: -19.3, z: -2.4, w: 4.2, p: 4.2, ry: -Math.PI / 2, color: 0xd8dcd8, toldo: 0x5a6a7a, sinCartel: true }
].map((L, i) => ({ ...L, sem: 100 + i }));
for (const L of LOCALES_B) { L.M = new THREE.Matrix4().makeRotationY(L.ry).setPosition(OXB + L.x, PISO, OZB + L.z); L.Mi = L.M.clone().invert(); L.centro = new THREE.Vector3(OXB + L.x, 0, OZB + L.z); }
const aW = (M, x, z, out = new THREE.Vector3()) => out.set(x, 0, z).applyMatrix4(M).setY(0);
// para la gente del Puerto: dónde va cada uno sin tener que generar el barrio
export function aLocalB(id, x, z) { const L = LOCALES_B.find(l => l.id === id); return L ? { p: aW(L.M, x, z), L } : null; }
export function aMundoB(x, z) { return W(x, z); }
export function enPuerto(xw, zw) { const x = xw - OXB, z = zw - OZB; return (x >= BOUNDS_B.x0 && x <= BOUNDS_B.x1 && z >= BOUNDS_B.z0 && z <= BOUNDS_B.z1) || (x >= ESCOLLERA.x0 && x <= ESCOLLERA.x1 && z >= ESCOLLERA.z0 && z <= ESCOLLERA.z1); }
export const ZONAS_B = [
  { id: 'escollera', nombre: 'La escollera', x0: -48, x1: -42, z0: 39, z1: 67, caliente: true },
  { id: 'mercado', nombre: 'Mercado del Puerto', x0: -22, x1: 22, z0: -6, z1: 16, caliente: true },
  { id: 'muelle', nombre: 'El muelle', x0: -55, x1: 55, z0: 29, z1: 40, caliente: false },
  { id: 'terminal', nombre: 'Terminal de contenedores', x0: 24, x1: 55, z0: -6, z1: 18, caliente: true },
  { id: 'rambla', nombre: 'Rambla 25 de Agosto', x0: -55, x1: 55, z0: 16, z1: 29, caliente: false },
  { id: 'aduana', nombre: 'Administración del Puerto', x0: -55, x1: -22, z0: -6, z1: 16, caliente: false },
  { id: 'peatonal', nombre: 'Peatonal Pérez Castellano', x0: -6, x1: 6, z0: -48, z1: -18, caliente: false },
  { id: 'piedras', nombre: 'Calle Piedras', x0: -55, x1: 55, z0: -18, z1: -6, caliente: false }
].map(q => ({ ...q, x0: OXB + q.x0, x1: OXB + q.x1, z0: OZB + q.z0, z1: OZB + q.z1 }));
export function zonaB(xw, zw) { for (const q of ZONAS_B) if (xw >= q.x0 && xw <= q.x1 && zw >= q.z0 && zw <= q.z1) return q; return { id: 'puerto', nombre: 'El Puerto', caliente: false }; }
// la ropa de los finados según dónde estaban (zombis-arte: atuendoLugar)
export function lugarDeB(xw, zw) { const z = zonaB(xw, zw).id; return { mercado: 'mercado', escollera: 'muelle', muelle: 'muelle', terminal: 'terminal', rambla: 'peatonal', peatonal: 'peatonal', piedras: 'peatonal', aduana: 'terminal' }[z] || 'peatonal'; }

let sem = 1;
const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
const cil = (r, h, x, y, z, hex, n = 10, r2 = r) => pint(new THREE.CylinderGeometry(r2, r, h, n).translate(x, y + h / 2, z), hex);
const mix = (a, k) => new THREE.Color(a).multiplyScalar(k).getHex();

// ======================================================================================================================
// notas del Puerto: se agregan al final de NOTAS (game.js); [dónde ('@x,z' del Puerto o id de local), x, z, título, texto]
export const NOTAS_B = [
  ['aduana', 3.0, 2.4, 'Libreta del Tano Ferreyra', 'La OLIVIA tiene el tanque seco. Bidón grande: contenedor azul abierto de la terminal, al lado del autoelevador. La llave la tiene el Rulo del Palenquito, que me la pidió "para ir a pescar el domingo" y nunca me la devolvió. Si el Rulo sigue en el Mercado, que Dios nos ayude.'],
  ['@-11.2,-1.6', 0, 0, 'Pizarrón del Palenquito (borroneado)', 'ASADO DE TIRA · VACÍO · CHORIZO. Abajo, con otra letra: "El Rulo no se despega de la parrilla desde el martes. Ya no habla. Come crudo. Cerramos los portones y nos fuimos por el muelle. No entren al Mercado".'],
  ['@-43.6,44', 0, 0, 'Escrito con tiza en la escollera', 'LA OLIVIA SALE AL AMANECER. TRAIGAN NAFTA Y LA LLAVE. HAY LUGAR PARA TRES MÁS. — T.'],
  ['recuerdos', 1.2, -0.8, 'Diario de una turista', 'Día 2 en Montevideo. El crucero zarpó sin nosotros: dijeron por altoparlante que nadie más subía. Mi marido fue a buscar agua al Mercado y no volvió. Desde la vidriera veo al cocinero grandote dando vueltas alrededor del reloj. No es un cocinero. Ya no.'],
  ['pescaderia', -1.6, 0.4, 'Carta de Doña Rosa', 'Facundo: si volvés, esperame en la pescadería. Yo no me muevo de acá. Tu padre decía que en la terminal hay una garita con radio. Si la encontrás, avisá que acá quedamos vivos. Cuidate de los del casco amarillo, eran compañeros de él.'],
  ['@40,20.5', 0, 0, 'Volante de la Intendencia', 'EVACUACIÓN POR AGUA: se suspende. EVACUACIÓN AÉREA: plaza de la Aduana, con bengala roja. Mantenga la calma. Al dorso, en birome: "lanchas particulares en la escollera, la del Tano todavía flota".']
];

export function crearPuerto(scene, base, unir, opts = {}) {
  sem = 7171;
  const { matV, matI, matLuz, matCono, matHalo } = base.mats;
  const col = [], cosas = [], puertas = [], interiores = [], halos = [], fuegos = [], faroles = [], lamparas = [], rejas = [];
  const G = new THREE.Group(); G.name = 'mvd-puerto'; scene.add(G);
  // mallas por sector (se recortan por distancia como las manzanas del barrio)
  const suelo = [], oeste = [], este = [], merc = [], mercIn = [], terminal = [], muelle = [], props = [], muebles = [];
  const _v = new THREE.Vector3(), I = new THREE.Matrix4();
  const X = x => OXB + x, Z = z => OZB + z;
  // ---- colisiones (mismo formato que el barrio: círculos con techo) ----
  const bloqueM = (M, x, z, w, d, top) => {
    const nx = Math.max(1, Math.round(w / 0.7)), nz = Math.max(1, Math.round(d / 0.7)), r = Math.max(w / nx, d / nz) * 0.62;
    for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { _v.set(x - w / 2 + (a + 0.5) * w / nx, 0, z - d / 2 + (b + 0.5) * d / nz).applyMatrix4(M); col.push({ x: _v.x, z: _v.z, r, rb: r, top: PISO + top, mvd: true, mvdB: true }); }
  };
  const bloque = (x, z, w, d, top) => bloqueM(I, X(x), Z(z), w, d, top);
  const muroM = (M, x0, z0, x1, z1, top = PISO + ALTO) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / 0.5)); for (let k = 0; k <= n; k++) { _v.set(x0 + (x1 - x0) * k / n, 0, z0 + (z1 - z0) * k / n).applyMatrix4(M); col.push({ x: _v.x, z: _v.z, r: 0.3, rb: 0.3, top, mvd: true, mvdB: true }); } };
  const muro = (x0, z0, x1, z1, top) => muroM(I, X(x0), Z(z0), X(x1), Z(z1), top);
  const poste = (x, z, r, top) => col.push({ x: X(x), z: Z(z), r, rb: r, top: PISO + top, mvd: true, mvdB: true });
  // ---- geometría: rect y caja en coords locales; M para piezas armadas en su propio marco ----
  const R = (g, x0, z0, x1, z1, h, hex, y = 0, k = 1) => g.push(caja(x1 - x0, h, z1 - z0, X((x0 + x1) / 2), PISO + y, Z((z0 + z1) / 2), hex, k));
  const B = (g, w, h, d, x, y, z, hex, k) => g.push(caja(w, h, d, X(x), PISO + y, Z(z), hex, k));
  const Mw = (x, z, ry = 0, y = PISO) => new THREE.Matrix4().makeRotationY(ry).setPosition(X(x), y, Z(z));
  const en = (g, M, ...gs) => { for (const q of gs) g.push(q.applyMatrix4(M)); };

  // ================= SUELO =================
  R(suelo, -62, -54, 62, 41, 0.06, 0x3a3a3c, -0.06);                                   // losa base
  // calle Piedras y la rambla: asfalto, veredas con cordón, línea punteada, cebras
  const calleH = (z0, z1) => {
    R(suelo, -60, z0, 60, z1, 0.04, 0x2c2c2e);
    for (let x = -56; x < 56; x += 9 + rnd() * 7) { const zc = (z0 + z1) / 2 + (rnd() - 0.5) * 4, L = 1.5 + rnd() * 3, A = 0.8 + rnd() * 1.4; R(suelo, x - L / 2, zc - A / 2, x + L / 2, zc + A / 2, 0.006, rnd() < 0.5 ? 0x29292b : 0x313133, 0.04); }
    for (let x = -54; x < 54; x += 6) if (Math.abs(x) > 5 && Math.abs(x - 28) > 4 && Math.abs(x + 28) > 4) R(suelo, x - 1.1, (z0 + z1) / 2 - 0.07, x + 1.1, (z0 + z1) / 2 + 0.07, 0.006, 0xd6d2c6, 0.04, 0.7 + rnd() * 0.25);
    for (const xc of [0, -28, 28]) for (let z = z0 + 0.6; z < z1 - 0.4; z += 1.0) R(suelo, xc - 1.6, z, xc + 1.6, z + 0.5, 0.006, 0xd6d2c6, 0.04, 0.75 + rnd() * 0.25);
  };
  calleH(-16, -9); calleH(19, 27);
  const vereda = (x0, z0, x1, z1, cordon) => { R(suelo, x0, z0, x1, z1, 0.07, 0x8a8680); if (cordon) R(suelo, ...cordon, 0.09, 0xb4ada2); };
  vereda(-60, -18.2, -6, -16, [-60, -16.18, -6, -16]); vereda(6, -18.2, 60, -16, [6, -16.18, 60, -16]);
  vereda(-60, 16, 60, 19, [-60, 18.82, 60, 19]); vereda(-60, 27, 60, 29.5, [-60, 27, 60, 27.18]);
  vereda(-60, -9, -24, -6.6, [-60, -9, -24, -8.82]); vereda(24, -9, 60, -6.6, [24, -9, 60, -8.82]);
  // peatonal Pérez Castellano y la explanada del Mercado: baldosas (y = PISO + 0.07: el material les pone las juntas)
  R(suelo, -6, -47.5, 6, -16, 0.07, 0x86786a);
  for (let z = -47; z < -16.5; z += 0.5) R(suelo, -5.9, z, 5.9, z + 0.46, 0.002, [0x7e7266, 0x8a7c6c, 0x766a5e, 0x84786a][rnd() * 4 | 0], 0.07, 0.95 + rnd() * 0.1);
  R(suelo, -0.07, -47, 0.07, -16.5, 0.004, 0x5e564c, 0.072);                          // la canaleta del medio
  R(suelo, -24, -9, 24, 16, 0.07, 0x9a9282);
  // estacionamiento de la Administración y patio de la terminal
  R(suelo, -55, -6.6, -24, 16, 0.045, 0x343436);
  for (let x = -52; x < -26; x += 2.8) R(suelo, x - 0.06, -5.6, x + 0.06, -0.4, 0.004, 0xd8d4c8, 0.045);
  R(suelo, 24, -6.6, 55, 16, 0.05, 0x6a6a64);
  for (let x = 27; x < 55; x += 6) R(suelo, x - 0.08, -6, x + 0.08, 15.5, 0.004, 0xd8b020, 0.05, 0.8);
  // el muelle: losas de hormigón con juntas, franja amarilla, borde de piedra, defensas y bolardos
  R(suelo, -60, 29.5, 60, 40, 0.06, 0x7a786e);
  for (let x = -56; x <= 56; x += 4) R(suelo, x - 0.03, 29.6, x + 0.03, 39.6, 0.003, 0x5a5850, 0.06);
  for (let z = 32; z < 40; z += 4) R(suelo, -60, z - 0.03, 60, z + 0.03, 0.003, 0x5a5850, 0.06);
  R(suelo, -60, 38.4, 60, 38.7, 0.004, 0xd8b020, 0.06, 0.85);
  R(suelo, -60, 39.55, 60, 40.05, 0.16, 0xb0aa9a);
  R(suelo, -62, 40, 62, 40.6, 2.4, 0x4a4a46, -2.4);                                   // la pared del muelle
  for (let x = -54; x <= 54; x += 6) {
    if (x > -48 && x < -42) continue;
    muelle.push(cil(0.2, 0.55, X(x), PISO + 0.06, Z(39.1), 0x1c1c1e, 10), cil(0.27, 0.1, X(x), PISO + 0.61, Z(39.1), 0x1c1c1e, 10));
    poste(x, 39.1, 0.28, 0.7);
    muelle.push(pint(new THREE.TorusGeometry(0.42, 0.16, 6, 12).translate(X(x + 3), PISO - 0.55, Z(40.65)), 0x161616));
  }
  // el agua: bahía hasta el horizonte (vertex colors: el material le pone variación con la textura de detalle)
  const agua = new THREE.Mesh(unir([pint(new THREE.PlaneGeometry(520, 260, 1, 1).rotateX(-Math.PI / 2).translate(X(0), PISO - 1.55, Z(170)), 0x1c3a44)]), matV);
  G.add(agua);
  // espuma contra la pared del muelle y las piedras
  for (let x = -60; x < 60; x += 3.2) R(muelle, x, 40.6, x + 2.6 + rnd(), 40.9 + rnd() * 0.3, 0.02, 0xc8d4d4, -1.54, 0.7 + rnd() * 0.3);
  // bordes del barrio: paredón de piedra del puerto al este y al oeste, y el fondo de la Ciudad Vieja al sur
  for (const xs of [-1, 1]) { R(suelo, xs * 55.6 - 0.5, -47.5, xs * 55.6 + 0.5, 29.5, 2.6, 0x7a7266); R(suelo, xs * 55.6 - 0.65, -47.5, xs * 55.6 + 0.65, 29.5, 0.3, 0x8a8278, 2.6); muro(xs * 55.4, -47, xs * 55.4, 29.4, PISO + 2.8); }
  for (const xs of [-1, 1]) for (let z = -46; z < 29; z += 8.5) { const h = 9 + rnd() * 8, c = [0xb8a890, 0xa8b0b8, 0xc8b8a0, 0x9aa4a0][rnd() * 4 | 0]; R(suelo, xs * 58.5 - 2.5, z, xs * 58.5 + 2.5, z + 7.6, h, c);
    const xf = xs * 58.5 - xs * 2.52; for (let y = 1.4; y < h - 1.5; y += 3) for (let k = 0; k < 3; k++) R(suelo, xf - 0.03, z + 0.7 + k * 2.4, xf + 0.03, z + 2.0 + k * 2.4, 1.5, rnd() < 0.15 ? 0x6a5a40 : 0x2a323a, y); // ventanas del fondo
    R(suelo, xs * 58.5 - 2.6, z - 0.1, xs * 58.5 + 2.6, z + 7.7, 0.3, mix(c, 0.8), h); }

  // ================= LA ESCOLLERA, EL FARO Y LA LANCHA =================
  R(muelle, ESCOLLERA.x0, 39.5, ESCOLLERA.x1, 66.4, 1.85, 0x8a8a84, -1.6);             // pasarela de hormigón sobre las piedras
  R(muelle, ESCOLLERA.x0 - 0.1, 39.5, ESCOLLERA.x0 + 0.25, 66.4, 0.12, 0xb0aa9a, 0.25); R(muelle, ESCOLLERA.x1 - 0.25, 39.5, ESCOLLERA.x1 + 0.1, 66.4, 0.12, 0xb0aa9a, 0.25);
  for (let z = 40; z < 69; z += 1.15) for (const lado of [-1, 1]) for (let f = 0; f < 2; f++) {
    if (lado > 0 && z > 54.6 && z < 64.8) { for (let q = 0; q < 8; q++) rnd(); continue; }
    const r = 0.75 + rnd() * 0.65, x = lado < 0 ? ESCOLLERA.x0 - 0.7 - f * 1.5 - rnd() * 0.5 : ESCOLLERA.x1 + 0.7 + f * 1.5 + rnd() * 0.5;
    const g = new THREE.IcosahedronGeometry(r, 0).scale(1.2, 0.8, 1).rotateY(rnd() * 6).rotateX(rnd() * 0.6).translate(X(x), PISO - 1.2 - f * 0.4 + rnd() * 0.3, Z(z + rnd() * 0.5));
    muelle.push(pint(g, [0x5a5a58, 0x6a6a66, 0x4e4e4c, 0x76746e][rnd() * 4 | 0], 0.85 + rnd() * 0.3));
  }
  for (let x = -49; x < -41; x += 1.2) { const g = new THREE.IcosahedronGeometry(0.8 + rnd() * 0.5, 0).scale(1.2, 0.8, 1).translate(X(x), PISO - 1.25, Z(67.3 + rnd() * 0.6)); muelle.push(pint(g, 0x5e5e5a, 0.9 + rnd() * 0.2)); }
  { const fx = -45, fz = 64.6; // el faro: base, torre a franjas, balcón, linterna y techo
    muelle.push(cil(1.25, 0.9, X(fx), PISO + 0.25, Z(fz), 0xe8e4da, 16));
    for (let k = 0; k < 6; k++) muelle.push(pint(new THREE.CylinderGeometry(0.62 - k * 0.025, 0.66 - k * 0.025, 1.1, 14).translate(X(fx), PISO + 1.15 + k * 1.1 + 0.55, Z(fz)), k % 2 ? 0xe8e4da : 0xb8261a));
    muelle.push(cil(0.95, 0.12, X(fx), PISO + 7.75, Z(fz), 0x2a2a2a, 16));
    for (let a = 0; a < 16; a++) muelle.push(caja(0.04, 0.6, 0.04, X(fx + Math.cos(a / 16 * 6.283) * 0.9), PISO + 7.87, Z(fz + Math.sin(a / 16 * 6.283) * 0.9), 0x2a2a2a));
    lamparas.push(pint(new THREE.CylinderGeometry(0.42, 0.42, 0.85, 12).translate(X(fx), PISO + 8.3, Z(fz)), 0xffe6a0));
    muelle.push(pint(new THREE.ConeGeometry(0.62, 0.7, 12).translate(X(fx), PISO + 9.07, Z(fz)), 0xb8261a), cil(0.03, 0.5, X(fx), PISO + 9.4, Z(fz), 0x2a2a2a, 4));
    halos.push(new THREE.Vector3(X(fx), PISO + 8.3, Z(fz)), 1);
    bloque(fx, fz, 2.4, 2.4, 9);
  }
  // la lancha del Tano: la OLIVIA (modelo en olivia.js), amarrada de babor contra la escollera
  const lancha = new THREE.Group(); lancha.name = 'lancha'; G.add(lancha); let cabos = null;
  { const m = new THREE.Mesh(unir(geoOlivia()), matV); m.name = 'olivia'; lancha.add(m);
    lancha.position.set(X(LANCHA.x), PISO - 1.55, Z(LANCHA.z)); lancha.rotation.y = 0.04;
    // cabo de amarre hasta el bolardo de la pasarela
    // dos bolardos y los cabos de proa y popa (con panza) hasta las cornamusas de la lancha; cubiertas viejas de defensa en el muro
    const cab = (x0, z0, x1, y1, z1) => { const a = new THREE.Vector3(X(x0), PISO + 0.62, Z(z0)), b = new THREE.Vector3(X(x1), y1, Z(z1)), m = a.clone().lerp(b, 0.5); m.y -= 0.35;
      for (const [p, q] of [[a, m], [m, b]]) { const L = p.distanceTo(q), g = new THREE.CylinderGeometry(0.028, 0.028, L, 5); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize())); g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2); cabosG.push(pint(g, 0xd8c890)); } };
    for (const z of [55.8, 63.0]) { muelle.push(cil(0.17, 0.42, X(-43.15), PISO + 0.25, Z(z), 0x1c1c1e, 10), cil(0.24, 0.08, X(-43.15), PISO + 0.67, Z(z), 0x1c1c1e, 10)); }
    const cabosG = []; cab(-43.15, 55.8, -42.0, PISO - 0.6, 56.0); cab(-43.15, 63.0, -41.95, PISO - 0.43, 61.0);
    cabos = new THREE.Mesh(unir(cabosG), matV); G.add(cabos);
    for (const z of [55.6, 58.2, 60.8, 63.4]) muelle.push(pint(new THREE.TorusGeometry(0.34, 0.13, 6, 12).rotateY(Math.PI / 2).translate(X(ESCOLLERA.x1 + 0.1), PISO - 0.75, Z(z)), 0x161616));
  }

  // ================= LA CIUDAD VIEJA: casonas con balcones de hierro, persianas verdes y cornisas =================
  const PASTEL = [0xd8b878, 0xe0a890, 0xe8dcc0, 0x9ac4c8, 0xc8b0d0, 0xe8c890, 0xb8c8a0, 0xd8a070];
  const PERSIANA = [0x2a5a3a, 0x3a6a4a, 0x1e4a5a, 0x5a3a24];
  // cara de una casona: eje 'z' = cara en z = pos que se extiende en x; s = +1/-1 hacia afuera
  function cara(g, eje, pos, a0, a1, s, h, color, pb = true) {
    const L = a1 - a0; if (L < 2) return;
    const P = (u, y, ww, hh, dd, hex, k = 1, sal = 0) => { const off = pos + s * (dd / 2 + sal); g.push(eje === 'z' ? caja(ww, hh, dd, X(u), PISO + y, Z(off), hex, k) : caja(dd, hh, ww, X(off), PISO + y, Z(u), hex, k)); };
    const oscuro = mix(color, 0.62), claro = new THREE.Color(color).lerp(new THREE.Color(0xf4efe4), 0.45).getHex();
    const n = Math.max(1, Math.round(L / 2.9)), paso = L / n, pisos = Math.max(1, Math.floor((h - 3.6) / 3.0));
    const yP = pb ? 0.75 : ALTO + 0.3;
    if (pb) P((a0 + a1) / 2, 0, L, 0.75, 0.08, 0x8a8478);                             // zócalo de piedra
    for (let f = 0; f < pisos; f++) P((a0 + a1) / 2, 3.55 + f * 3.0, L, 0.16, 0.12, claro); // líneas de entrepiso
    P((a0 + a1) / 2, h - 0.75, L + 0.1, 0.32, 0.3, claro); P((a0 + a1) / 2, h - 0.45, L + 0.2, 0.12, 0.42, claro); // cornisa
    for (let i = 0; i <= n; i++) P(a0 + i * paso, yP, 0.42, h - 0.75 - yP, 0.07, mix(color, 1.06));  // pilastras
    if (!pb) P((a0 + a1) / 2, ALTO + 0.25, L, 0.3, 0.16, claro);                     // repisa arriba del local
    for (let i = 0; i < n; i++) {
      const u = a0 + (i + 0.5) * paso, r = rnd();
      if (pb) { // planta baja: puerta alta con banderola, o ventana con reja
        if (r < 0.5) { P(u, 0, 1.25, 2.75, 0.1, [0x3a2a1c, 0x2a3a2a, 0x4a2a1a][rnd() * 3 | 0]); P(u, 2.75, 1.25, 0.5, 0.08, 0x1a222c); P(u, 2.72, 1.45, 0.1, 0.14, claro); P(u, 3.25, 1.45, 0.12, 0.14, claro); P(u, 1.3, 0.1, 0.1, 0.13, 0xc8a040); }
        else { P(u, 0.95, 1.1, 1.8, 0.07, 0x141a22); for (let k = 0; k < 5; k++) P(u - 0.44 + k * 0.22, 0.95, 0.035, 1.8, 0.12, 0x1a1a1a); P(u, 0.88, 1.3, 0.1, 0.16, claro); P(u, 2.8, 1.3, 0.14, 0.12, claro); }
        if (rnd() < 0.18) P(u + (rnd() - 0.5) * 0.8, 0.5 + rnd() * 0.7, 0.6 + rnd() * 0.8, 0.5 + rnd() * 0.4, 0.02, [0xc83a2a, 0x2a6ac8, 0xe8d040, 0xe8e2cc][rnd() * 4 | 0], 0.8, 0.09);
      }
      for (let f = 0; f < pisos; f++) {
        const y = 4.05 + f * 3.0, ab = rnd(), cp = PERSIANA[rnd() * 4 | 0];
        P(u, y - 0.1, 1.05, 2.15, 0.06, ab < 0.2 ? 0xffc878 : 0x141a22, ab < 0.2 ? 1 : 0.7 + rnd() * 0.3);
        if (ab < 0.2) { const q = eje === 'z' ? caja(0.95, 2.0, 0.04, X(u), PISO + y - 0.05, Z(pos + s * 0.05), 0xffc070) : caja(0.04, 2.0, 0.95, X(pos + s * 0.05), PISO + y - 0.05, Z(u), 0xffc070); lamparas.push(q); }
        P(u, y + 2.1, 1.35, 0.14, 0.16, claro); P(u, y + 2.24, 1.15, 0.1, 0.12, claro);  // moldura arriba de la ventana
        if (ab > 0.55) { for (const lado of [-1, 1]) P(u + lado * 0.39, y - 0.08, 0.27, 2.1, 0.06, cp, 0.9 + rnd() * 0.2, 0.04); } // persianas cerradas (dos hojas)
        else if (ab > 0.3) { for (const lado of [-1, 1]) P(u + lado * 0.78, y - 0.08, 0.5, 2.1, 0.05, cp, 0.9 + rnd() * 0.2, 0.02); } // abiertas contra la pared
        if (rnd() < 0.42) { // balcón de hierro: losa, baranda y barrotes
          const sal = 0.62; P(u, y - 0.2, 1.7, 0.12, sal, claro);
          P(u, y + 0.82, 1.7, 0.05, 0.05, 0x1a1a1a, 1, sal - 0.05); P(u, y - 0.08, 1.7, 0.04, 0.04, 0x1a1a1a, 1, sal - 0.05);
          for (let k = 0; k < 9; k++) P(u - 0.8 + k * 0.2, y - 0.08, 0.025, 0.9, 0.025, 0x1a1a1a, 1, sal - 0.05);
          for (const lado of [-1, 1]) P(u + lado * 0.83, y - 0.08, 0.025, 0.9, sal - 0.02, 0x1a1a1a, 1, 0.01);
          if (rnd() < 0.4) P(u - 0.3, y + 0.15, 0.4, 0.6, 0.04, [0x3a4a8a, 0x8a2a2a, 0xc8c0b0, 0x2a5a3a][rnd() * 4 | 0], 1, sal - 0.1); // ropa
          if (rnd() < 0.4) { P(u + 0.45, y - 0.08, 0.3, 0.25, 0.25, 0x9a5a3a, 1, sal - 0.3); P(u + 0.45, y + 0.17, 0.36, 0.3, 0.3, 0x4a7a3a, 1, sal - 0.32); } // maceta
        }
      }
    }
    if (rnd() < 0.6) P(a0 + 0.3, 0, 0.12, h - 0.6, 0.12, 0x4a4a4a);                  // caño de bajada
    if (rnd() < 0.4) P(a1 - 0.6, 3.1, 0.5, 0.35, 0.18, 0x6a6a6a);                     // aire acondicionado viejo
  }
  // casona: cuerpo, techo de azotea con pretil, y las caras pedidas ('N' +z, 'S' -z, 'E' +x, 'O' -x)
  function casona(g, x0, z0, x1, z1, h, color, caras, pb = true) {
    if (pb) R(g, x0, z0, x1, z1, h, color); else R(g, x0, z0, x1, z1, h - ALTO - 0.25, color, ALTO + 0.25);
    R(g, x0 - 0.05, z0 - 0.05, x1 + 0.05, z1 + 0.05, 0.1, 0x6a6660, h);
    R(g, x0, z0, x1, z0 + 0.2, 0.6, mix(color, 0.9), h); R(g, x0, z1 - 0.2, x1, z1, 0.6, mix(color, 0.9), h); R(g, x0, z0, x0 + 0.2, z1, 0.6, mix(color, 0.9), h); R(g, x1 - 0.2, z0, x1, z1, 0.6, mix(color, 0.9), h);
    if (rnd() < 0.5) { R(g, (x0 + x1) / 2 - 0.8, (z0 + z1) / 2 - 0.6, (x0 + x1) / 2 + 0.8, (z0 + z1) / 2 + 0.6, 1.2, 0x8a8a8a, h); } // tanque de agua
    for (const c of caras) {
      if (c === 'N') cara(g, 'z', z1, x0, x1, 1, h, color, pb); if (c === 'S') cara(g, 'z', z0, x0, x1, -1, h, color, pb);
      if (c === 'E') cara(g, 'x', x1, z0, z1, 1, h, color, pb); if (c === 'O') cara(g, 'x', x0, z0, z1, -1, h, color, pb);
    }
    if (pb) bloque((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, h + 0.2);
  }
  // manzana oeste (entre el borde y la peatonal): fila sobre Piedras y fila sobre la peatonal
  casona(oeste, -55, -26, -41, -18, 10, PASTEL[0], ['N']);
  casona(oeste, -41, -26, -29, -18, 12.6, PASTEL[1], ['N']);
  casona(oeste, -29, -26, -17, -18, 9.6, PASTEL[2], ['N']);
  casona(oeste, -17, -26, -6, -18, 11.2, PASTEL[3], ['N', 'E']);
  casona(oeste, -15, -47, -6, -43.5, 9.4, PASTEL[4], ['E']);
  casona(oeste, -15, -36.5, -6, -34, 10.4, PASTEL[5], ['E']);
  R(oeste, -55, -47, -15, -26, 8.2, 0x8a7a6a); R(oeste, -55.1, -47.1, -14.9, -25.9, 0.1, 0x5a5650, 8.2); bloque(-35, -36.5, 40, 21, 8.4);
  // manzana este
  casona(este, 6, -26, 18, -18, 11.4, PASTEL[6], ['N', 'O']);
  casona(este, 18, -26, 31, -18, 13.2, PASTEL[7], ['N']);
  casona(este, 31, -26, 43, -18, 9.8, PASTEL[2], ['N']);
  casona(este, 43, -26, 55, -18, 10.8, PASTEL[0], ['N']);
  casona(este, 6, -40, 15, -33.5, 10.2, PASTEL[1], ['O']);
  casona(este, 6, -47, 15, -40, 9.2, PASTEL[3], ['O']);
  R(este, 15, -47, 55, -26, 8.4, 0x8a7a6a); R(este, 14.9, -47.1, 55.1, -25.9, 0.1, 0x5a5650, 8.4); bloque(35, -36.5, 40, 21, 8.6);
  // la Puerta de la Ciudadela: el portón de piedra por donde entrás (pilares, arco, cornisa y frontón)
  { const PI = 0xc8b48a, PO = 0xa8946a;
    for (const xs of [-1, 1]) { R(oeste, xs < 0 ? -6 : 1.85, -49.2, xs < 0 ? -1.85 : 6, -45.6, 7.6, PI); bloque(xs * 3.92, -47.4, 4.15, 3.6, 7.8);
      for (const zf of [-45.45, -49.35]) { R(oeste, xs * 2.25 - 0.3, zf - 0.15, xs * 2.25 + 0.3, zf + 0.15, 6.4, PO, 0.6); R(oeste, xs * 5.3 - 0.3, zf - 0.15, xs * 5.3 + 0.3, zf + 0.15, 6.4, PO, 0.6); } }
    R(oeste, -1.85, -49.2, 1.85, -45.6, 2.8, PI, 4.8);
    for (let k = 0; k <= 8; k++) { const a = Math.PI * k / 8, x = -Math.cos(a) * 1.85, y = 3.0 + Math.sin(a) * 1.85; // dovelas del arco, de los dos lados
      for (const zf of [-45.5, -49.3]) en(oeste, new THREE.Matrix4().makeRotationZ(a - Math.PI / 2).setPosition(X(x), PISO + y, Z(zf)), caja(0.42, 0.6, 0.22, 0, -0.3, 0, PO)); }
    R(oeste, -1.85, -49.2, 1.85, -45.6, 0.08, 0x2a2622, 4.78);
    R(oeste, -6.4, -49.5, 6.4, -45.3, 0.45, PO, 7.6); R(oeste, -6.6, -49.7, 6.6, -45.1, 0.18, PI, 8.05);
    for (let k = 0; k < 6; k++) R(oeste, -4.5 + k * 0.75, -48.4, 4.5 - k * 0.75, -46.4, 0.32, k % 2 ? PI : PO, 8.23 + k * 0.32); // frontón escalonado
    R(oeste, -6, -60, 6, -49.2, 7, 0x2e2a26, -0.05); muro(-1.8, -49.3, 1.8, -49.3, PISO + 5);    // el pasaje sigue en sombra
  }

  // ---- carteles del Puerto (su propia textura de 32 filas; mismo programa que los del barrio) ----
  const cvC = document.createElement('canvas'); cvC.width = 1024; cvC.height = 64 * 32; const gC = cvC.getContext('2d');
  const texC = new THREE.CanvasTexture(cvC); texC.colorSpace = THREE.SRGBColorSpace; texC.anisotropy = 4;
  const filas = [], cartelGeos = [];
  const pintarFilas = () => { filas.forEach(([txt, fondo, tinta], k) => { const y = k * 64; gC.fillStyle = fondo; gC.fillRect(0, y, 1024, 64); gC.strokeStyle = tinta; gC.globalAlpha = 0.55; gC.lineWidth = 3; gC.strokeRect(5, y + 5, 1014, 54); gC.globalAlpha = 1; gC.fillStyle = tinta; gC.font = 'bold ' + (txt.length < 16 ? 50 : txt.length < 26 ? 42 : 36) + 'px Bangers, Impact, sans-serif'; gC.textAlign = 'center'; gC.textBaseline = 'middle'; gC.fillText(txt, 512, y + 34, 990); }); texC.needsUpdate = true; };
  const cartel = (txt, fondo, tinta, w, h, x, y, z, ry, M) => { // x,y,z en el marco M (o locales del Puerto si no hay M)
    let k = filas.findIndex(e => e[0] === txt); if (k < 0) { if (filas.length >= 32) return; filas.push([txt, fondo, tinta]); k = filas.length - 1; }
    const cg = new THREE.PlaneGeometry(w, h).rotateY(ry); const uv = cg.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setY(q, 1 - (k + 1 - uv.getY(q)) / 32); uv.needsUpdate = true;
    cg.translate(x, y, z); cartelGeos.push(M ? cg.applyMatrix4(M) : cg.translate(OXB, PISO, OZB));
  };

  // ================= EL MERCADO DEL PUERTO =================
  // muros de ladrillo revocado con arcadas vidriadas, cuatro portones de hierro (se bajan para la pelea), techo a dos aguas
  // de chapa con cabriadas de hierro y linterna, columnas de fundición, la torre del reloj y siete parrillas alrededor del ruedo
  const MX0 = MERCADO.x0, MX1 = MERCADO.x1, MZ0 = MERCADO.z0, MZ1 = MERCADO.z1, HM = 6.2, ENT = 2.5;
  const LADRILLO = 0xc08a52, CREMA = 0xece0c4, HIERRO = 0x2a3a34, VIDRIO = 0x1a2a30;
  const entradas = [ // id, eje del muro, posición, centro sobre el muro, s (afuera)
    { id: 'sur', eje: 'z', pos: MZ0, c: 0, s: -1 }, { id: 'norte', eje: 'z', pos: MZ1, c: 0, s: 1 },
    { id: 'oeste', eje: 'x', pos: MX0, c: 5, s: -1 }, { id: 'este', eje: 'x', pos: MX1, c: 5, s: 1 }];
  const MU = (g, eje, pos, u, y, ww, hh, dd, off, hex, k = 1) => { const o = pos + off; g.push(eje === 'z' ? caja(ww, hh, dd, X(u), PISO + y, Z(o), hex, k) : caja(dd, hh, ww, X(o), PISO + y, Z(u), hex, k)); };
  function muroMercado(eje, pos, a0, a1, s) {
    const tramos = []; let a = a0; for (const E of entradas.filter(e => e.eje === eje && e.pos === pos).sort((p, q) => p.c - q.c)) { tramos.push([a, E.c - ENT]); a = E.c + ENT; } tramos.push([a, a1]);
    for (const [t0, t1] of tramos) {
      if (t1 - t0 < 0.1) continue; const L = t1 - t0, um = (t0 + t1) / 2;
      MU(merc, eje, pos, um, 0, L, HM, 0.5, 0, LADRILLO);
      for (const sd of [s, -s]) MU(merc, eje, pos, um, 0, L, 0.9, 0.1, sd * 0.3, 0x8a8478);     // zócalo de piedra (de los dos lados)
      MU(merc, eje, pos, um, HM - 0.5, L + 0.2, 0.5, 0.8, 0, CREMA); MU(merc, eje, pos, um, HM, L + 0.3, 0.14, 0.95, 0, CREMA, 0.9); // cornisa
      if (eje === 'z') muro(t0, pos, t1, pos, PISO + HM + 0.3); else muro(pos, t0, pos, t1, PISO + HM + 0.3);
      const n = Math.max(1, Math.round(L / 4)), paso = L / n;
      for (let i = 0; i <= n; i++) for (const sd of [s, -s]) MU(merc, eje, pos, t0 + i * paso, 0.9, 0.55, HM - 1.4, 0.12, sd * 0.31, CREMA, 0.95); // pilastras
      for (let i = 0; i < n; i++) {
        const u = t0 + (i + 0.5) * paso;
        for (const sd of [s, -s]) { // ventanal en arco: paño oscuro, medio punto, parteluces de hierro y abanico
          MU(merc, eje, pos, u, 2.3, 2.3, 2.3, 0.04, sd * 0.27, VIDRIO, 0.9);
          const arco = new THREE.CircleGeometry(1.15, 12, 0, Math.PI); if (eje === 'z') arco.rotateY(sd > 0 ? 0 : Math.PI); else arco.rotateY(sd > 0 ? Math.PI / 2 : -Math.PI / 2);
          arco.translate(eje === 'z' ? X(u) : X(pos + sd * 0.272), PISO + 4.6, eje === 'z' ? Z(pos + sd * 0.272) : Z(u)); merc.push(pint(arco, VIDRIO, 0.9));
          for (const du of [-0.58, 0, 0.58]) MU(merc, eje, pos, u + du, 2.3, 0.06, 2.3 + (du ? 0.95 : 1.15), 0.06, sd * 0.3, HIERRO);
          MU(merc, eje, pos, u, 3.45, 2.3, 0.06, 0.06, sd * 0.3, HIERRO); MU(merc, eje, pos, u, 4.6, 2.3, 0.07, 0.07, sd * 0.3, HIERRO);
          for (let k = 1; k < 6; k++) { const a = Math.PI * k / 6, M = new THREE.Matrix4(); // rayos del abanico
            if (eje === 'z') M.makeRotationZ(a - Math.PI / 2).premultiply(new THREE.Matrix4().makeTranslation(X(u), PISO + 4.6, Z(pos + sd * 0.3)));
            else M.makeRotationX(-(a - Math.PI / 2)).premultiply(new THREE.Matrix4().makeTranslation(X(pos + sd * 0.3), PISO + 4.6, Z(u)));
            en(merc, M, caja(eje === 'z' ? 0.05 : 0.05, 1.12, 0.05, 0, 0, 0, HIERRO)); }
          MU(merc, eje, pos, u, 2.18, 2.6, 0.12, 0.16, sd * 0.3, CREMA);                  // alféizar
          MU(merc, eje, pos, u, 5.65, 0.42, 0.5, 0.16, sd * 0.3, CREMA);                  // clave del arco
        }
      }
    }
  }
  muroMercado('z', MZ0, MX0, MX1, -1); muroMercado('z', MZ1, MX0, MX1, 1); muroMercado('x', MX0, MZ0, MZ1, -1); muroMercado('x', MX1, MZ0, MZ1, 1);
  // portadas: pilares salientes, arco de dovelas, frontón con el nombre, y el portón enrollable de hierro
  for (const E of entradas) {
    const { eje, pos, c, s } = E;
    for (const lado of [-1, 1]) { MU(merc, eje, pos, c + lado * (ENT + 0.45), 0, 0.9, HM + 0.6, 1.1, s * 0.05, CREMA); MU(merc, eje, pos, c + lado * (ENT + 0.45), 0, 1.05, 1.0, 1.25, s * 0.05, 0x9a9488);
      if (eje === 'z') bloque(c + lado * (ENT + 0.45), pos, 0.9, 1.1, HM + 0.6); else bloque(pos, c + lado * (ENT + 0.45), 1.1, 0.9, HM + 0.6); }
    MU(merc, eje, pos, c, 4.7, ENT * 2, HM - 4.7, 0.5, 0, LADRILLO, 0.96);
    for (let k = 0; k <= 10; k++) { const a = Math.PI * k / 10, du = -Math.cos(a) * ENT, y = 4.7 - ENT * 0.55 + Math.sin(a) * ENT * 0.55; if (y < 3.4) continue;
      for (const sd of [s, -s]) MU(merc, eje, pos, c + du, y, 0.5, 0.42, 0.14, sd * 0.3, CREMA, k % 2 ? 1 : 0.92); }
    MU(merc, eje, pos, c, HM + 0.14, ENT * 2 + 2.6, 0.9, 0.7, s * 0.1, CREMA);
    for (let k = 0; k < 4; k++) MU(merc, eje, pos, c, HM + 1.04 + k * 0.28, ENT * 2 + 1.6 - k * 1.0, 0.28, 0.6, s * 0.1, k % 2 ? CREMA : LADRILLO);
    const ry = eje === 'z' ? (s > 0 ? 0 : Math.PI) : (s > 0 ? Math.PI / 2 : -Math.PI / 2);
    cartel(E.id === 'sur' || E.id === 'norte' ? 'MERCADO DEL PUERTO · 1868' : 'MERCADO DEL PUERTO', '#1e3a2e', '#e8d8a8', ENT * 2 + 1.2, 0.62, eje === 'z' ? c : pos + s * 0.47, HM + 0.6, eje === 'z' ? pos + s * 0.47 : c, ry);
    // el portón: barrotes con dos travesaños y punta; arranca levantado (se baja en la pelea)
    const gs = []; for (let k = 0; k <= 30; k++) { const u = -ENT + k * (ENT * 2 / 30); gs.push(eje === 'z' ? caja(0.05, 4.3, 0.05, u, 0, 0, HIERRO) : caja(0.05, 4.3, 0.05, 0, 0, u, HIERRO)); }
    for (const y of [0.4, 2.2, 4.1]) gs.push(eje === 'z' ? caja(ENT * 2, 0.1, 0.08, 0, y, 0, HIERRO) : caja(0.08, 0.1, ENT * 2, 0, y, 0, HIERRO));
    const mR = new THREE.Mesh(unir(gs), matV); const gx = eje === 'z' ? X(c) : X(pos), gz = eje === 'z' ? Z(pos) : Z(c);
    mR.position.set(gx, PISO + 4.4, gz); mR.visible = false; G.add(mR);
    rejas.push({ id: E.id, mesh: mR, eje, cx: gx, cz: gz, cerrada: false, k: 0 });
  }
  // el piso del Mercado: baldosas (las juntas las pone el material a 1.27) más oscuro bajo techo
  R(merc, MX0 + 0.25, MZ0 + 0.25, MX1 - 0.25, MZ1 - 0.25, 0.07, 0x7a6c5c, 0.001);
  // techo a dos aguas (cumbrera sobre z = 5) en chapa acanalada, con linterna vidriada; cabriadas por dentro
  { const zc = MERCADO.cz, yA = HM + 0.15, yC = HM + 3.4;
    for (const lado of [-1, 1]) {
      const z0 = lado < 0 ? MZ0 - 0.6 : MZ1 + 0.6, L = Math.hypot(zc - z0, yC - yA), ang = Math.atan2(yC - yA, Math.abs(zc - z0));
      for (let x = MX0 - 0.6; x < MX1 + 0.6; x += 0.5) {
        const M = new THREE.Matrix4().makeRotationX(lado < 0 ? -ang : ang).premultiply(new THREE.Matrix4().makeTranslation(X(x + 0.25), PISO + (yA + yC) / 2, Z((z0 + zc) / 2)));
        en(merc, M, caja(0.5, 0.06, L, 0, 0, 0, Math.round(x * 2) % 2 ? 0x7a8480 : 0x6a7470));
      }
      const Mi = new THREE.Matrix4().makeRotationX(lado < 0 ? -ang : ang).premultiply(new THREE.Matrix4().makeTranslation(X(0), PISO + (yA + yC) / 2 - 0.1, Z((z0 + zc) / 2)));
      en(mercIn, Mi, caja(MX1 - MX0 + 1.2, 0.04, L, 0, 0, 0, 0x4a4438));                                 // cara de abajo (tablas oscuras)
    }
    R(merc, MX0 - 0.6, zc - 1.6, MX1 + 0.6, zc + 1.6, 1.1, VIDRIO, HM + 3.2, 0.95);                        // linterna
    for (let x = MX0; x <= MX1; x += 1.4) R(merc, x - 0.05, zc - 1.62, x + 0.05, zc + 1.62, 1.1, HIERRO, HM + 3.2);
    R(merc, MX0 - 0.8, zc - 2.0, MX1 + 0.8, zc + 2.0, 0.12, 0x6a7470, HM + 4.3);
    R(merc, MX0 - 0.7, zc - 1.0, MX1 + 0.7, zc + 1.0, 0.25, 0x7a8480, HM + 4.42);
    for (let x = MX0 + 2; x < MX1; x += 4) { // cabriadas: tirante, pares, pendolón y diagonales
      R(mercIn, x - 0.07, MZ0 + 0.3, x + 0.07, MZ1 - 0.3, 0.16, HIERRO, HM - 0.2);
      for (const lado of [-1, 1]) { const z0 = lado < 0 ? MZ0 + 0.3 : MZ1 - 0.3, L = Math.hypot(zc - z0, yC - yA), ang = Math.atan2(yC - yA, Math.abs(zc - z0));
        en(mercIn, new THREE.Matrix4().makeRotationX(lado < 0 ? -ang : ang).premultiply(new THREE.Matrix4().makeTranslation(X(x), PISO + (yA + yC) / 2 - 0.3, Z((z0 + zc) / 2))), caja(0.12, 0.18, L, 0, 0, 0, HIERRO));
        for (const f of [0.33, 0.66]) { const zz = z0 + (zc - z0) * f, yy = yA + (yC - yA) * f - 0.3; R(mercIn, x - 0.04, zz - 0.04, x + 0.04, zz + 0.04, yy - (HM - 0.04), HIERRO, HM - 0.04);
          const zz2 = z0 + (zc - z0) * (f - 0.33), yy2 = HM; const dz = zz - zz2, dy = yy - yy2, LL = Math.hypot(dz, dy);
          en(mercIn, new THREE.Matrix4().makeRotationX(Math.atan2(-dy, dz)).premultiply(new THREE.Matrix4().makeTranslation(X(x), PISO + (yy + yy2) / 2, Z((zz + zz2) / 2))), caja(0.05, 0.05, LL, 0, 0, 0, HIERRO)); } }
      R(mercIn, x - 0.05, zc - 0.05, x + 0.05, zc + 0.05, yC - HM - 0.3, HIERRO, HM);
    }
    // faroles colgantes de hierro (luz cálida) a lo largo de la nave
    for (let x = MX0 + 4; x < MX1 - 2; x += 8) for (const z of [0, 10]) {
      R(mercIn, x - 0.015, z - 0.015, x + 0.015, z + 0.015, 1.9, 0x1a1a1a, HM - 1.9); R(mercIn, x - 0.3, z - 0.3, x + 0.3, z + 0.3, 0.12, HIERRO, HM - 2.05);
      lamparas.push(caja(0.36, 0.42, 0.36, X(x), PISO + HM - 2.5, Z(z), 0xffd890)); halos.push(new THREE.Vector3(X(x), PISO + HM - 2.35, Z(z)), 0);
    }
  }
  // columnas de fundición con capitel y basa (fuera del ruedo)
  for (const x of [-16.5, -10, 10, 16.5]) for (const z of [-1.2, 11.2]) { if (x === -16.5 && z < 0) continue; // (ahí está la cámara de frío)
    merc.push(cil(0.32, 0.5, X(x), PISO, Z(z), HIERRO, 10), cil(0.14, HM - 1.0, X(x), PISO + 0.5, Z(z), HIERRO, 10), cil(0.36, 0.25, X(x), PISO + HM - 0.5, Z(z), HIERRO, 10, 0.18));
    for (const d of [-1, 1]) en(mercIn, new THREE.Matrix4().makeRotationX(d * 0.75).premultiply(new THREE.Matrix4().makeTranslation(X(x), PISO + HM - 0.9, Z(z + d * 0.45))), caja(0.06, 1.0, 0.06, 0, -0.5, 0, HIERRO));
    poste(x, z, 0.3, HM);
  }
  // la torre del reloj: basamento de madera con molduras, cuatro columnas, cúpula y cuatro relojes
  { const cx = MERCADO.cx, cz = MERCADO.cz;
    B(merc, 2.6, 2.4, 2.6, cx, 0, cz, 0x5a3a24); B(merc, 2.8, 0.3, 2.8, cx, 0, cz, 0x3a2418); B(merc, 2.8, 0.16, 2.8, cx, 2.4, cz, 0x3a2418);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { for (let k = -1; k <= 1; k++) B(merc, b ? 0.7 : 0.04, 1.4, a ? 0.7 : 0.04, cx + a * 1.31 + (b ? k * 0.8 : 0), 0.5, cz + b * 1.31 + (a ? k * 0.8 : 0), 0x4a2e1c); }
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) merc.push(cil(0.12, 2.6, X(cx + a * 1.05), PISO + 2.56, Z(cz + b * 1.05), HIERRO, 8));
    B(merc, 2.6, 1.6, 2.6, cx, 5.1, cz, 0x2a4a3a); B(merc, 2.8, 0.14, 2.8, cx, 6.7, cz, CREMA);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ry = Math.atan2(a, b);
      const M = new THREE.Matrix4().makeRotationY(ry).premultiply(new THREE.Matrix4().makeTranslation(X(cx + a * 1.31), PISO + 5.9, Z(cz + b * 1.31)));
      en(merc, M, pint(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 20).rotateX(Math.PI / 2), 0xf4f0e0), pint(new THREE.TorusGeometry(0.64, 0.05, 4, 20), 0xc8a040), caja(0.05, 0.42, 0.03, 0, -0.05, 0.04, 0x111111), pint(new THREE.BoxGeometry(0.3, 0.05, 0.03).rotateZ(0.6).translate(0.1, 0.07, 0.05), 0x111111));
    }
    merc.push(pint(new THREE.SphereGeometry(1.35, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(X(cx), PISO + 6.84, Z(cz)), 0x5a7a6a), cil(0.06, 0.9, X(cx), PISO + 8.1, Z(cz), 0xc8a040, 6));
    lamparas.push(caja(1.6, 0.1, 1.6, X(cx), PISO + 2.5, Z(cz), 0xffe0a0)); halos.push(new THREE.Vector3(X(cx), PISO + 2.9, Z(cz)), 1);
    bloque(cx, cz, 2.7, 2.7, 4.8);
  }
  // ---- las parrillas: mostrador con banquetas, parrilla de ladrillo con campana y chimenea, leña, chorizos y pizarrón ----
  const { productos, sangre, vidrios, papeles, silla, mesaRedonda, poner } = base.piezas;
  const PUESTOS_B = [
    { nombre: 'EL PALENQUITO', x: -11.25, z: -4.0, w: 8.5, p: 3.2, ry: Math.PI, c: 0x8a2a1a },
    { nombre: 'CABAÑA VERO', x: 11.25, z: -4.0, w: 8.5, p: 3.2, ry: Math.PI, c: 0x1a4a7a },
    { nombre: 'EL FOGÓN', x: -11.25, z: 14.0, w: 8.5, p: 3.2, ry: 0, c: 0x2a5a2a },
    { nombre: 'LA CHACRA', x: 11.25, z: 14.0, w: 8.5, p: 3.2, ry: 0, c: 0x7a4a1a },
    { nombre: 'LO DE PACO', x: 19.6, z: -1.9, w: 7.0, p: 4.0, ry: Math.PI / 2, c: 0x5a1a3a },
    { nombre: 'EL RINCÓN', x: 19.6, z: 11.9, w: 7.0, p: 4.0, ry: Math.PI / 2, c: 0x3a3a6a },
    { nombre: 'LA PULPERÍA', x: -19.6, z: 11.9, w: 7.0, p: 4.0, ry: -Math.PI / 2, c: 0x6a5a1a }];
  const parrillas = [];
  // ry: 0 mira a -z (sur), π a +z (norte), π/2 a -x, -π/2 a +x  — el frente del puesto mira al ruedo
  PUESTOS_B.forEach((P, i) => {
    const M = Mw(P.x, P.z, P.ry), hw = P.w / 2, hp = P.p / 2, g = [], A = (...a) => g.push(caja(...a)), Ps = gs => g.push(...gs);
    sem = 900 + i * 37;
    // fondo de azulejo blanco con guarda, laterales de madera
    A(P.w, 3.0, 0.12, 0, 0, hp - 0.06, 0xe8ece8); for (let x = -hw + 0.3; x < hw; x += 0.3) A(0.012, 3.0, 0.13, x, 0, hp - 0.06, 0xb8c0c0);
    A(P.w, 0.16, 0.14, 0, 1.4, hp - 0.07, P.c);
    for (const sd of [-1, 1]) { A(0.12, 2.2, P.p, sd * (hw - 0.06), 0, 0, 0x6a4a2a); A(0.14, 0.1, P.p + 0.1, sd * (hw - 0.06), 2.2, 0, 0x4a3018); muroM(M, sd * (hw - 0.06), -hp, sd * (hw - 0.06), hp, PISO + 2.2); }
    muroM(M, -hw, hp - 0.06, hw, hp - 0.06, PISO + 3.0);
    // parrilla: fogón de ladrillo, brasero, parrilla inclinada, campana y chimenea hasta el techo
    const gx0 = -hw + 0.5, gx1 = hw - 2.3, gw = gx1 - gx0, gc = (gx0 + gx1) / 2, gz = hp - 0.62;
    A(gw, 0.85, 0.95, gc, 0, gz, 0x9a4a2a); for (let y = 0.1; y < 0.85; y += 0.14) A(gw + 0.01, 0.012, 0.96, gc, y, gz, 0xc8b8a0, 0.9);
    A(gw - 0.2, 0.05, 0.8, gc, 0.85, gz, 0x1a1a1a); for (let x = gx0 + 0.15; x < gx1 - 0.1; x += 0.06) Ps(poner([caja(0.015, 0.015, 0.8, 0, 0, 0, 0x5a5a5a)], x, gz, 0, 1.08, 0.12));
    for (let k = 0; k < 9; k++) A(0.14 + rnd() * 0.1, 0.06, 0.1 + rnd() * 0.08, gx0 + 0.3 + rnd() * (gw - 0.6), 0.9, gz - 0.25 + rnd() * 0.5, rnd() < 0.5 ? 0x2a2622 : 0x3a3430);
    for (let k = 0; k < 4; k++) A(0.3 + rnd() * 0.2, 0.05, 0.12, gx0 + 0.4 + rnd() * (gw - 0.8), 1.1, gz + (rnd() - 0.5) * 0.4, [0x5a1a10, 0x6a2a18, 0x4a1a12][k % 3]); // tiras y chorizos olvidados
    const campana = new THREE.CylinderGeometry(0.35, gw * 0.62, 0.9, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 0.9 / gw).translate(gc, 2.35, gz);
    g.push(pint(campana, 0x5a5a5a)); A(0.5, HM - 2.8, 0.5, gc, 2.8, gz, 0x4a4a4a);
    for (let k = 0; k < 7; k++) A(0.05, 0.45 + rnd() * 0.15, 0.05, gx0 + 0.25 + k * (gw - 0.5) / 6, 1.75, gz - 0.55, [0x6a1a12, 0x3a0a08, 0x7a2a18][k % 3]); A(gw, 0.03, 0.03, gc, 2.22, gz - 0.55, 0x3a3a3a);
    bloqueM(M, gc, gz, gw, 0.95, 0.95);
    parrillas.push({ p: aW(M, gc, gz - 0.9), w: gw, M, gc, gz, nombre: P.nombre });
    // leña apilada
    for (let k = 0; k < 14; k++) Ps(poner([pint(new THREE.CylinderGeometry(0.07, 0.07, 0.62, 6).rotateZ(Math.PI / 2), [0x6a4a2a, 0x5a3a1e, 0x7a5a36][k % 3])], hw - 1.3, gz - 0.1 + (k % 5) * 0.15 - 0.3, 0, 0.07 + Math.floor(k / 5) * 0.13));
    bloqueM(M, hw - 1.3, gz - 0.1, 0.65, 0.8, 0.5);
    // mostrador de madera con frente de azulejo y tapa de mármol, banquetas afuera; un hueco a la derecha para pasar
    const mL = P.w - 1.4, mc = -hw + 0.12 + mL / 2, mz = -hp + 0.45;
    A(mL, 1.05, 0.55, mc, 0, mz, 0x6a4a2a); A(mL, 0.6, 0.03, mc, 0.25, mz - 0.29, P.c, 0.95); for (let x = -hw + 0.3; x < -hw + mL; x += 0.3) A(0.015, 0.6, 0.04, x, 0.25, mz - 0.29, 0xe8e0d0, 0.9);
    A(mL + 0.1, 0.05, 0.68, mc, 1.05, mz - 0.05, 0xd8d4cc);
    bloqueM(M, mc, mz, mL, 0.55, 1.1);
    for (let x = -hw + 0.6; x < -hw + mL - 0.2; x += 0.85) { if (rnd() < 0.25) { Ps(poner([pint(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 10), 0x8a2a1a), caja(0.04, 0.7, 0.04, 0, -0.7, 0, 0x3a3a3a)], x + 0.2, mz - 0.9, 0, 0.18, Math.PI / 2)); continue; }
      g.push(pint(new THREE.CylinderGeometry(0.19, 0.19, 0.07, 10).translate(x, 0.74, mz - 0.62), 0x8a2a1a), pint(new THREE.CylinderGeometry(0.035, 0.035, 0.74, 5).translate(x, 0.37, mz - 0.62), 0x3a3a3a), pint(new THREE.TorusGeometry(0.15, 0.015, 4, 10).rotateX(Math.PI / 2).translate(x, 0.28, mz - 0.62), 0x3a3a3a)); }
    for (let k = 0; k < 6; k++) A(0.07, 0.28, 0.07, mc - mL / 2 + 0.4 + rnd() * (mL - 0.8), 1.1, mz - 0.1 + rnd() * 0.2, [0x2a4a1a, 0x6a1a1a, 0xd8c890][k % 3]); // botellas
    A(0.3, 0.03, 0.3, mc + 1, 1.1, mz, 0xe8e8e8); A(0.32, 0.02, 0.22, mc - 1.4, 1.1, mz, 0x8a6a4a);
    // estantes con botellas al fondo, pizarrón con precios, cartel arriba del frente
    A(2.0, 0.04, 0.25, hw - 1.3, 1.9, hp - 0.25, 0x5a3a24); for (let k = 0; k < 9; k++) A(0.08, 0.3, 0.08, hw - 2.2 + k * 0.22, 1.94, hp - 0.25, [0x2a5a2a, 0x7a1a1a, 0xc8a040, 0x2a2a2a][k % 4]);
    A(1.1, 0.8, 0.04, hw - 1.3, 2.25, hp - 0.14, 0x1e2a22); A(1.2, 0.05, 0.06, hw - 1.3, 2.2, hp - 0.14, 0x6a4a2a);
    for (let k = 0; k < 5; k++) A(0.4 + rnd() * 0.4, 0.035, 0.01, hw - 1.6 + rnd() * 0.2, 2.35 + k * 0.13, hp - 0.17, 0xd8d8c8, 0.9);
    for (const sd of [-1, 1]) A(0.12, 2.9, 0.12, sd * (hw - 0.1), 0, -hp + 0.1, 0x4a3018);
    A(P.w, 0.62, 0.1, 0, 2.55, -hp + 0.08, P.c); A(P.w + 0.1, 0.07, 0.16, 0, 3.17, -hp + 0.08, 0x3a2418);
    cartel(P.nombre, '#' + new THREE.Color(P.c).getHexString(), '#f4e6c0', Math.min(P.w - 0.6, 5.5), 0.5, 0, 2.86, -hp + 0.02, Math.PI, M);
    // saqueo: banquetas tiradas, sangre, papeles
    Ps(sangre(rnd() * 2 - 1, -hp - 1.2, 1.1)); Ps(papeles(rnd() * 3 - 1.5, -hp - 1.4, 4)); if (i % 2) Ps(vidrios(-1.5, -hp - 0.9));
    for (const q of g) mercIn.push(q.applyMatrix4(M));
    // un botín por puesto (detrás del mostrador)
    cosas.push({ id: 'bp' + i, tipo: 'cont', mueble: 'el mostrador de ' + P.nombre.split(' ').map(w => w[0] + w.slice(1).toLowerCase()).join(' '), botin: ['comida', 'molotov', 'plata', 'comida', 'nafta', 'balas', 'botiquin'][i], p: aW(M, -hw + 1.2, mz + 0.85), y: PISO + 1.1, abierto: false });
  });
  // el ruedo: mesas largas de los turistas corridas contra los puestos, sillas tiradas, una barricada vieja
  for (const [x, z, ry] of [[-4.5, -2.6, 0], [4.5, -2.6, 0], [-4.5, 12.6, 0], [4.5, 12.6, 0]]) {
    const M = Mw(x, z, ry), g = [caja(2.6, 0.06, 0.9, 0, 0.74, 0, 0x7a5a3a)]; for (const a of [-1.1, 1.1]) g.push(caja(0.08, 0.74, 0.7, a, 0, 0, 0x5a3a24));
    for (const d of [-0.75, 0.75]) g.push(caja(2.4, 0.05, 0.3, 0, 0.44, d, 0x6a4a2a), caja(0.06, 0.44, 0.25, -1.0, 0, d, 0x4a3018), caja(0.06, 0.44, 0.25, 1.0, 0, d, 0x4a3018));
    en(mercIn, M, ...g); bloqueM(M, 0, 0, 2.6, 0.9, 0.8);
  }
  for (let k = 0; k < 10; k++) { sem = 4000 + k; const a = rnd() * 6.28, r = 3.5 + rnd() * 6; en(mercIn, new THREE.Matrix4().makeTranslation(X(Math.cos(a) * r * 1.3), PISO + 0.07, Z(5 + Math.sin(a) * r * 0.5)), ...silla(0, 0, rnd() * 6, rnd() < 0.6, 0x7a5a3a)); }
  for (let k = 0; k < 6; k++) { sem = 4100 + k; en(mercIn, new THREE.Matrix4().makeTranslation(X(-8 + rnd() * 16), PISO + 0.065, Z(1 + rnd() * 8)), ...sangre(0, 0, 1.4)); }

  // ================= LOCALES DEL PUERTO: cáscara, acabados, muebles y botín =================
  const geoMueble = [];
  const MUEBLE_B = { estante: [2.2, 2.0, 0.45, 0x7a5a3a], heladera: [0.9, 1.9, 0.8, 0xdadada], mostrador: [2.4, 1.05, 0.7, 0x6a4a30], barra: [3.4, 1.1, 0.65, 0x4a2418], cajon: [1.0, 0.7, 0.7, 0x7a6a4a],
    escritorio: [1.7, 0.8, 0.85, 0x4a3a2a], locker: [0.9, 1.9, 0.5, 0x5a6a7a], archivo: [0.6, 1.4, 0.65, 0x6a6a62], vitrina: [1.8, 1.0, 0.7, 0x8aa8b0], tonel: [0.9, 1.1, 0.9, 0x6a4422], gancho: [1.4, 2.2, 0.5, 0x8a8a8a] };
  const CB = [ // [local, x, z, mueble, botín]
    ['gallego', -2.6, 2.95, 'barra', 'molotov'], ['gallego', 3.3, 2.9, 'heladera', 'comida'], ['gallego', -3.4, -2.6, 'tonel', 'plata'],
    ['pescaderia', -2.2, 2.4, 'vitrina', 'comida'], ['pescaderia', 2.6, 2.4, 'heladera', 'comida'], ['pescaderia', 2.7, -1.9, 'cajon', 'botiquin'],
    ['recuerdos', -2.3, 2.6, 'estante', 'comida'], ['recuerdos', 2.3, 2.6, 'estante', 'petardos'], ['recuerdos', 2.5, -1.4, 'mostrador', 'plata'],
    ['aduana', -3.6, 3.7, 'locker', 'balas'], ['aduana', -2.6, 3.7, 'locker', 'arma:escopeta'], ['aduana', 3.2, 2.2, 'escritorio', 'nafta'], ['aduana', 3.8, -2.4, 'archivo', 'balas'], ['aduana', -3.6, -2.6, 'escritorio', 'botiquin'],
    ['camara', -1.1, 1.5, 'gancho', 'comida'], ['camara', 1.2, 1.5, 'cajon', 'comida']
  ];
  LOCALES_B.forEach((L, k) => {
    const M = L.M, w = L.w, p = L.p, hw = w / 2, hp = p / 2, puerta = 1.7, ph = 2.4, sh = [], it = [], A = (...a) => it.push(caja(...a)), Ps = gs => it.push(...gs);
    sh.push(caja(w, 0.06, p, 0, -0.04, 0, 0x4a4440), caja(w, 0.25, p + 0.3, 0, ALTO, 0.15, L.color, 0.8));
    sh.push(caja(w, ALTO, GR, 0, 0, hp, L.color, 0.9), caja(GR, ALTO, p, -hw, 0, 0, L.color, 0.85), caja(GR, ALTO, p, hw, 0, 0, L.color, 0.85));
    const lado = (w - puerta) / 2;
    sh.push(caja(lado, ALTO, GR, -hw + lado / 2, 0, -hp, L.color), caja(lado, ALTO, GR, hw - lado / 2, 0, -hp, L.color), caja(puerta, ALTO - ph, GR, 0, ph, -hp, L.color));
    if (L.id !== 'camara') {
      sh.push(caja(w + 0.6, 0.12, 1.2, 0, ph + 0.35, -hp - 0.6, L.toldo));
      for (let q = 0; q < 6; q++) sh.push(caja((w + 0.6) / 6 - 0.02, 0.22, 0.03, -hw - 0.3 + (q + 0.5) * (w + 0.6) / 6, ph + 0.13, -hp - 1.2, q % 2 ? L.toldo : 0xf0e8d8)); // faldón a rayas
      if (lado > 1.6) for (const sd of [-1, 1]) { sh.push(caja(lado - 0.9, 1.3, 0.06, sd * (hw - lado / 2), 0.85, -hp - 0.14, 0x16222e)); sh.push(caja(lado - 0.7, 0.1, 0.2, sd * (hw - lado / 2), 0.78, -hp - 0.2, 0x8a8478)); }
    } else { sh.push(caja(puerta + 0.3, ph + 0.15, 0.08, 0, 0, -hp - 0.13, 0xb8c4c4, 0.95)); for (const sd of [-1, 1]) sh.push(caja(0.1, 0.4, 0.14, sd * 0.6, 1.0, -hp - 0.2, 0x8a8a8a)); }
    sh.push(caja(puerta + 0.2, 0.08, 0.3, 0, ph, -hp - 0.05, 0x2a2420));
    acabar(L, it, { alto: ALTO, grosor: GR, puerta });
    muroM(M, -hw, hp, hw, hp); muroM(M, -hw, -hp, -hw, hp); muroM(M, hw, -hp, hw, hp);
    muroM(M, -hw, -hp, -hw + lado - 0.15, -hp); muroM(M, hw - lado + 0.15, -hp, hw, -hp);
    L.ent = aW(M, 0, -hp - 1.0); L.adentro = aW(M, 0, -hp + 1.2);
    const lamp = (x, z) => { lamparas.push(caja(0.9, 0.05, 0.22, x, 3.25, z, 0xfff0c0).applyMatrix4(M)); halos.push(new THREE.Vector3(x, 3.1, z).applyMatrix4(M).setY(PISO + 3.1), 0); };
    const bl = (x, z, w2, d2, top) => bloqueM(M, x, z, w2, d2, top), cart = (t, f, ti, w2, h2, x, y, z, ry) => cartel(t, f, ti, w2, h2, x, y, z, ry, M);
    sem = 3000 + k * 101;
    if (L.id === 'gallego') { // bar gallego: barra con apoyapié de bronce, contrabarra con espejo, jamones, toneles, mesas, fotos de Galicia y del Nacional
      for (let x = -hw + 0.6; x < hw - 0.4; x += 0.27) for (const y of [1.25, 1.75]) A(0.08, 0.3 + rnd() * 0.08, 0.08, x, y, hp - 0.3, [0x2a5a2a, 0x6a1a1a, 0xc8a040, 0x2a2a2a, 0xd8d8c8][rnd() * 5 | 0]);
      A(w - 0.8, 0.04, 0.3, 0, 1.22, hp - 0.3, 0x4a2a18); A(w - 0.8, 0.04, 0.3, 0, 1.72, hp - 0.3, 0x4a2a18); A(3.0, 0.9, 0.03, 0, 2.15, hp - 0.15, 0x9ab0b8, 1.1); A(3.2, 1.0, 0.02, 0, 2.1, hp - 0.14, 0x6a4a2a);
      A(3.4, 0.04, 0.04, -2.6, 0.2, 2.4, 0xc8a040); for (const x of [-3.6, -2.6, -1.6]) A(0.03, 0.2, 0.03, x, 0, 2.4, 0xc8a040);
      for (const x of [-3.0, -2.2]) { A(0.08, 0.5, 0.08, x, 1.1, 2.95, 0xc8c8c8); A(0.05, 0.12, 0.2, x, 1.5, 2.85, 0x1a1a1a); } // canillas de cerveza
      for (let q = 0; q < 4; q++) { A(0.03, 0.25, 0.03, -1.4 + q * 0.8, 2.9, 1.4, 0x3a3a3a); Ps(poner([pint(new THREE.SphereGeometry(0.2, 8, 6).scale(0.7, 1.6, 0.7), 0x8a3a24)], -1.4 + q * 0.8, 1.4, 0, 2.55)); } // jamones
      for (const [x, z] of [[-0.8, -0.8], [1.4, 0.4], [1.0, -2.2]]) { Ps(mesaRedonda(x, z, 0x4a2a18)); Ps(silla(x - 0.6, z, Math.PI / 2, false)); Ps(silla(x + 0.6, z, -Math.PI / 2, rnd() < 0.5)); bl(x, z, 0.8, 0.8, 0.76); }
      for (const z of [-2.6, -1.6]) { A(0.75, 1.0, 0.75, -3.4, 0, z, 0x6a4422); A(0.8, 0.06, 0.8, -3.4, 0.25, z, 0x2a2a2a); A(0.8, 0.06, 0.8, -3.4, 0.75, z, 0x2a2a2a); } bl(-3.4, -2.1, 0.8, 1.8, 1.0);
      for (let q = 0; q < 4; q++) A(0.5, 0.38, 0.02, -hw + 0.14, 1.6, -2 + q * 0.9, [0x3a5a7a, 0x6a6a5a, 0x2a4a8a, 0x8a6a4a][q]); // fotos
      cart('CAFÉ · BAR · COMIDAS', '#1a3a2a', '#e8d8a8', 2.0, 0.28, 0, 3.0, hp - 0.16, Math.PI); cart('NACIONAL, DECANO', '#e8e8e8', '#1a3aa8', 1.2, 0.2, hw - 0.14, 2.3, 0, -Math.PI / 2);
      Ps(sangre(0.2, 0.6, 1.2)); Ps(vidrios(1.8, 1.8)); Ps(papeles(-1.2, -2.2, 4)); lamp(-2, 0.8); lamp(1.8, -0.8);
    } else if (L.id === 'pescaderia') { // pescadería: vitrina de hielo con pescados, balanza, tanques, cajones de pescado, ganchos, azulejo hasta arriba
      A(1.8, 0.06, 0.62, -2.2, 1.0, 2.4, 0xe8f0f4, 1.15); for (let q = 0; q < 10; q++) Ps(poner([pint(new THREE.SphereGeometry(0.12, 6, 4).scale(2.2, 0.5, 0.8), [0x9aa8b0, 0xc8b098, 0x7a8a90][q % 3])], -2.95 + (q % 5) * 0.36, 2.25 + Math.floor(q / 5) * 0.28, rnd() * 0.4 - 0.2, 1.07));
      A(1.8, 0.6, 0.03, -2.2, 1.06, 2.06, 0xbfe0ea, 1.1);
      for (const x of [-0.4, 0.6]) { A(0.8, 0.9, 0.5, x, 0, hp - 0.35, 0x3a6a8a); A(0.76, 0.5, 0.46, x, 0.9, hp - 0.35, 0x6ab0c8, 1.15); } bl(0.1, hp - 0.35, 1.8, 0.5, 1.4);
      for (let q = 0; q < 3; q++) { A(0.62, 0.3, 0.42, 2.5, q * 0.3, -2.0 + 0.0, 0x2a6aa8); A(0.56, 0.05, 0.38, 2.5, q * 0.3 + 0.3, -2.0, 0xd8dcd8); }
      A(2.4, 0.04, 0.04, 0, 2.6, 0.9, 0x8a8a8a); for (let q = 0; q < 5; q++) { A(0.02, 0.25, 0.02, -1 + q * 0.5, 2.35, 0.9, 0x5a5a5a); if (q % 2) Ps(poner([pint(new THREE.SphereGeometry(0.1, 6, 4).scale(0.8, 3.0, 0.5), 0x8a9aa0)], -1 + q * 0.5, 0.9, 0, 2.05)); }
      A(0.4, 0.3, 0.3, -0.6, 1.05, 2.4, 0xe8e8e8); A(0.3, 0.03, 0.3, -0.6, 1.36, 2.4, 0xc8c8c8);
      cart('PESCADO FRESCO DEL DÍA', '#2a6aa8', '#ffffff', 2.0, 0.28, 0, 3.0, hp - 0.16, Math.PI); cart('CORVINA · BROTOLA · PESCADILLA', '#f4f4f4', '#2a4a8a', 2.2, 0.2, -hw + 0.14, 2.2, 0, Math.PI / 2);
      Ps(sangre(-0.4, -0.6, 1.1)); Ps(sangre(1.4, 1.2, 0.6)); Ps(vidrios(-1.8, 1.4)); lamp(-1.5, 0); lamp(1.5, 0);
    } else if (L.id === 'recuerdos') { // recuerdos: mates, termos, camisetas celestes, postales, banderas, cuadros del puerto
      for (const x of [-2.3, 2.3]) for (const y of [0.45, 0.95, 1.45]) Ps(productos(x - 1.0, x + 1.0, 2.6 - 0.3, [y], -1, 0.2));
      for (let q = 0; q < 6; q++) { A(0.5, 0.62, 0.03, -2.6 + q * 1.0, 2.1, hp - 0.14, q % 2 ? 0x6ab0e0 : 0xf4f4f4); A(0.62, 0.08, 0.04, -2.6 + q * 1.0, 2.62, hp - 0.14, 0x6ab0e0); } // camisetas
      A(0.06, 1.8, 0.06, -0.5, 0, -1.0, 0x3a3a3a); for (let q = 0; q < 12; q++) Ps(poner([caja(0.14, 0.1, 0.01, 0, 0, 0.0, [0xe8d8a8, 0x6ab0e0, 0xe0a890, 0x9ac4c8][q % 4])], -0.5 + Math.cos(q * 1.57) * 0.14, -1.0 + Math.sin(q * 1.57) * 0.14, q * 1.57, 0.9 + Math.floor(q / 4) * 0.28)); // postales
      for (let q = 0; q < 8; q++) Ps(poner([pint(new THREE.CylinderGeometry(0.07, 0.05, 0.12, 8), 0x6a4a2a), caja(0.01, 0.12, 0.01, 0.02, 0.1, 0, 0xc8c8c8)], 2.0 + (q % 4) * 0.2, -1.5 + Math.floor(q / 4) * 0.2, 0, 1.05));
      cart('MONTEVIDEO · URUGUAY', '#6ab0e0', '#ffffff', 2.2, 0.3, 0, 3.0, hp - 0.16, Math.PI);
      Ps(papeles(0.4, 0.2, 6)); Ps(sangre(-1.0, -1.8, 0.8)); lamp(-1.5, 0.6); lamp(1.5, -0.6);
    } else if (L.id === 'aduana') { // administración: mostrador con vidrio, escritorios, archivos, lockers, el plano del puerto y el tablero de llaves
      A(w - 2.0, 1.05, 0.5, -0.6, 0, -1.2, 0x5a4a3a); A(w - 2.0, 0.9, 0.03, -0.6, 1.05, -1.2, 0xbfe0ea, 1.05); bl(-0.6, -1.2, w - 2.0, 0.5, 1.95);
      for (let q = 0; q < 4; q++) A(0.05, 0.9, 0.05, -0.6 - (w - 2) / 2 + q * (w - 2) / 3, 1.05, -1.2, 0x3a3a3a);
      A(2.6, 1.6, 0.03, 1.2, 1.0, hp - 0.14, 0x3a6a8a); A(2.4, 1.4, 0.02, 1.2, 1.1, hp - 0.12, 0xe8e0c8); for (let q = 0; q < 6; q++) A(0.3 + rnd() * 0.8, 0.05, 0.01, 0.4 + rnd() * 1.4, 1.3 + rnd() * 1.0, hp - 0.11, 0x2a5a8a); // plano del puerto
      A(0.9, 0.7, 0.04, -1.2, 1.4, hp - 0.14, 0x6a4a2a); for (let q = 0; q < 12; q++) A(0.03, 0.08, 0.02, -1.55 + (q % 4) * 0.22, 1.85 - Math.floor(q / 4) * 0.2, hp - 0.11, q === 6 ? 0x6a4a2a : 0xc8a040); // tablero de llaves (falta una)
      for (let q = 0; q < 5; q++) Ps(poner([caja(0.21, 0.004, 0.29, 0, 0.8, 0, 0xf2ead8)], 3.0 + rnd() * 0.6, 2.0 + rnd() * 0.4, rnd() * 3));
      Ps(silla(3.2, 3.0, Math.PI, false)); Ps(silla(-3.6, -1.8, 0.4, true)); A(0.4, 0.3, 0.35, 3.6, 0.8, 2.2, 0x2a2a2a);
      cart('ADMINISTRACIÓN NACIONAL DE PUERTOS', '#2a3a5a', '#e8e0c8', 3.6, 0.32, 0, 3.0, hp - 0.16, Math.PI); cart('PROHIBIDO EL PASO · PERSONAL AUTORIZADO', '#e8e0c8', '#8a1a1a', 2.4, 0.24, hw - 0.14, 2.3, 1.5, -Math.PI / 2);
      Ps(papeles(0.4, 1.2, 9, 2.2)); Ps(sangre(-1.5, 0.6, 1.0)); lamp(-2.4, 1.2); lamp(2.4, 1.2); lamp(0, -2.6);
    } else if (L.id === 'camara') { // cámara de frío: medias reses colgadas, cajones, escarcha
      A(3.2, 0.06, 0.06, 0, 2.7, 0.9, 0x8a8a8a); for (let q = 0; q < 3; q++) Ps(poner([pint(new THREE.SphereGeometry(0.3, 8, 6).scale(0.8, 2.4, 0.5), 0x9a3a2a), pint(new THREE.SphereGeometry(0.22, 6, 4).scale(0.9, 1.6, 0.4).translate(0, -0.6, 0.05), 0xe8d8c8)], -1.0 + q * 1.0, 0.9, q * 0.4, 1.8));
      for (let q = 0; q < 12; q++) A(0.3 + rnd() * 0.5, 0.01, 0.2 + rnd() * 0.4, -1.8 + rnd() * 3.6, 0.03, -1.8 + rnd() * 3.6, 0xe8f4f8, 1.1);
      lamp(0, -0.6);
    }
    CB.filter(c => c[0] === L.id).forEach(([lid, x, z, tipo, botin], q) => {
      const [mw, mh, md, hex] = MUEBLE_B[tipo]; geoMueble.push(caja(mw, mh, md, x, 0, z, hex).applyMatrix4(M)); bl(x, z, mw, md, mh);
      cosas.push({ id: 'cb-' + L.id + q, tipo: 'cont', mueble: { barra: 'la barra', heladera: 'la heladera', tonel: 'el tonel', vitrina: 'la vitrina', cajon: 'el cajón', estante: 'el estante', mostrador: 'el mostrador', locker: 'el locker', escritorio: 'el escritorio', archivo: 'el archivo', gancho: 'los ganchos' }[tipo], botin, L, p: aW(M, x, z - md / 2 - 0.55), y: PISO + Math.min(mh, 1.2), abierto: false });
    });
    if (L.id !== 'camara') cartel(L.nombre.toUpperCase(), '#' + new THREE.Color(L.toldo).getHexString(), '#f8f0dc', Math.min(w, 8), 0.7, 0, ph + 0.85, -hp - 0.17, Math.PI, M);
    (L.id === 'camara' ? mercIn : L.x < 0 ? oeste : este).push(...sh.map(q => q.applyMatrix4(M)));
    if (it.length) { const mI = new THREE.Mesh(unir(it.map(q => q.applyMatrix4(M))), matI); G.add(mI); interiores.push({ m: mI, L }); }
    L.muebles = [];
  });
  // pisos de arriba de los locales de la Ciudad Vieja y la Administración
  casona(oeste, -15, -34, -6.4, -26, 11.8, PASTEL[7], ['E'], false);
  casona(oeste, -15, -43.5, -6.4, -36.5, 10.2, PASTEL[6], ['E'], false);
  casona(este, 6.4, -33.5, 15, -26, 10.6, PASTEL[5], ['O'], false);
  { // la Administración del Puerto: edificio neoclásico de dos pisos, alas a los costados, mástil con la bandera
    const C0 = 0xd8d0b8;
    casona(oeste, -50, -4, -31.5, 0, 8.6, C0, ['E', 'S'], true); casona(oeste, -50, 10, -31.5, 14, 8.6, C0, ['E', 'N'], true);
    casona(oeste, -50, 0, -40.5, 10, 8.6, C0, [], true); casona(oeste, -40.5, 0, -31.5, 10, 8.6, C0, ['E'], false);
    R(oeste, -31.6, -4.2, -31.2, 14.2, 0.5, 0xe8e0c8, 8.6); for (let z = -3.5; z <= 13.5; z += 1.7) R(oeste, -31.5, z - 0.12, -31.1, z + 0.12, 0.35, 0xe8e0c8, 9.1);
    for (let k = 0; k < 4; k++) R(oeste, -31.5, 1 + k * 0.6, -31.1, 9 - k * 0.6, 0.3, 0xe8e0c8, 9.1 + k * 0.3);
    cartel('ADMINISTRACIÓN DEL PUERTO', '#e8e0c8', '#2a3a5a', 6.5, 0.5, -31.05, 8.05, 5, Math.PI / 2);
    props.push(cil(0.06, 7, X(-29.5), PISO, Z(-2.5), 0xd8d8d8, 6)); poste(-29.5, -2.5, 0.12, 7);
    for (let q = 0; q < 9; q++) props.push(caja(0.02, 0.12, 1.4, X(-29.5), PISO + 5.8 + q * 0.12, Z(-1.75), q % 2 ? 0x2a5ab8 : 0xf4f4f4));
    props.push(caja(0.025, 0.6, 0.5, X(-29.5), PISO + 6.24, Z(-1.3), 0xf4f4f4), pint(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 10).rotateZ(Math.PI / 2).translate(X(-29.48), PISO + 6.6, Z(-1.3)), 0xf2c200));
  }

  // ================= LA TERMINAL: alambrado, garita, contenedores acanalados, autoelevador y la grúa del muelle =================
  { const AL = 0x8a9090;
    const alambrado = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 2.5);
      for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n; terminal.push(cil(0.05, 2.6, X(x), PISO, Z(z), AL, 5)); }
      const ang = Math.atan2(z1 - z0, x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, M = new THREE.Matrix4().makeRotationY(-ang).setPosition(X(cx), PISO, Z(cz));
      en(terminal, M, caja(L, 2.2, 0.02, 0, 0.2, 0, 0x6a7272, 0.55), caja(L, 0.05, 0.05, 0, 2.4, 0, AL), caja(L, 0.05, 0.05, 0, 0.2, 0, AL));
      for (let k = 0; k < 3; k++) en(terminal, M, caja(L, 0.02, 0.02, 0, 2.62 + k * 0.12, 0.06 * (k - 1), 0x9a9a9a)); // alambre de púas
      muro(x0, z0, x1, z1, PISO + 2.6); };
    alambrado(24, -6.6, 24, 4); alambrado(24, 9, 24, 15.8); alambrado(24, 15.8, 38, 15.8); alambrado(43, 15.8, 55, 15.8); alambrado(24, -6.6, 55, -6.6);
    for (const [x, z, ry] of [[24, 4, 0], [38, 15.8, 1]]) { const M = Mw(x, z, ry ? Math.PI / 2 : 0); en(terminal, M, caja(0.08, 2.4, 0.08, 0, 0, 0, AL)); } // hojas del portón abiertas
    en(terminal, Mw(24.9, 3.2, -0.9), caja(0.05, 2.2, 2.2, 0, 0.2, 0, 0x6a7272, 0.6), caja(0.06, 0.06, 2.2, 0, 2.3, 0, AL)); en(terminal, Mw(37.2, 16.7, 0.7), caja(2.4, 2.2, 0.05, 0, 0.2, 0, 0x6a7272, 0.6));
    // garita del guardia con vidrios y barrera levantada
    B(terminal, 2.2, 2.6, 2.2, 26.3, 0, 10.6, 0xd8d4c8); B(terminal, 2.5, 0.15, 2.5, 26.3, 2.6, 10.6, 0x3a5a7a);
    for (const [a, b] of [[1, 0], [0, 1], [0, -1]]) B(terminal, b ? 1.6 : 0.03, 1.0, a ? 1.6 : 0.03, 26.3 + a * 1.11, 1.2, 10.6 + b * 1.11, 0x1a2a34);
    B(terminal, 0.4, 1.0, 0.4, 25.2, 0, 6.6, 0xd8b020); en(terminal, new THREE.Matrix4().makeRotationZ(1.2).setPosition(X(25.2), PISO + 1.0, Z(6.6)), caja(0.1, 4.2, 0.1, 0, 0, 0, 0xe8e8e8));
    for (let k = 0; k < 6; k++) en(terminal, new THREE.Matrix4().makeRotationZ(1.2).setPosition(X(25.2), PISO + 1.0, Z(6.6)), caja(0.11, 0.35, 0.11, 0, 0.4 + k * 0.7, 0, 0xc82a1a));
    bloque(26.3, 10.6, 2.2, 2.2, 2.8); cartel('TERMINAL · SOLO PERSONAL', '#d8b020', '#1a1a1a', 2.2, 0.3, 26.3, 2.2, 9.48, Math.PI);
    // contenedores: 6 m, acanalados, puertas con trabas, nombres de navieras inventadas
    const NAV = [['MONTEMAR', 0x8a3a24], ['RÍO DE LA PLATA LINES', 0x2a4a7a], ['ORIENTAL CARGO', 0x3a6a3a], ['ANCAP LOGÍSTICA', 0xc8b020], ['PAMPA SHIPPING', 0x6a6a6a], ['CABOTAJE SUR', 0xa86a2a]];
    const cont = (x, z, piso, i, ry = 0, abierto = false) => {
      const [nom, c] = NAV[i % NAV.length], M = Mw(x, z, ry, PISO + piso * 2.6), g = [];
      if (!abierto) g.push(caja(6.0, 2.55, 2.4, 0, 0, 0, c));
      else { g.push(caja(6.0, 0.1, 2.4, 0, 0, 0, mix(c, 0.6)), caja(6.0, 2.45, 0.08, 0, 0.1, -1.16, c), caja(6.0, 2.45, 0.08, 0, 0.1, 1.16, c), caja(6.0, 0.1, 2.4, 0, 2.45, 0, c), caja(0.08, 2.45, 2.4, -2.96, 0.1, 0, c), caja(5.8, 0.02, 2.2, 0, 0.11, 0, 0x3a3a34)); }
      for (let k = -2.7; k <= 2.7; k += 0.3) for (const sd of [-1, 1]) g.push(caja(0.12, 2.3, 0.05, k, 0.12, sd * 1.22, mix(c, 0.85)));
      for (const sd of [-1, 1]) g.push(caja(6.04, 0.14, 0.12, 0, 0, sd * 1.18, mix(c, 0.6)), caja(6.04, 0.14, 0.12, 0, 2.41, sd * 1.18, mix(c, 0.6)));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.push(caja(0.18, 0.18, 0.18, sx * 2.93, sz < 0 ? 0 : 2.37, sz * 1.13, 0x2a2a2a));
      if (!abierto) { g.push(caja(0.04, 2.3, 2.3, 3.01, 0.12, 0, mix(c, 0.92))); for (const zz of [-0.55, -0.2, 0.2, 0.55]) g.push(caja(0.06, 2.3, 0.04, 3.05, 0.12, zz, 0x5a5a5a)); }
      else for (const sd of [-1, 1]) g.push(...poner([caja(0.04, 2.3, 1.15, 0, 0.12, 0, mix(c, 0.92))], 3.0 + 0.5, sd * 1.7, sd * 1.2));
      en(terminal, M, ...g);
      if (!abierto) bloqueM(M, 0, 0, 6.0, 2.4, piso * 2.6 + 2.55 + 0.05); else { const t = PISO + 2.6; muroM(M, -3, -1.16, 3, -1.16, t); muroM(M, -3, 1.16, 3, 1.16, t); muroM(M, -2.96, -1.1, -2.96, 1.1, t); }
      if (piso === 0 || rnd() < 0.5) for (const sd of [-1, 1]) cartel(nom, '#' + new THREE.Color(mix(c, 0.92)).getHexString(), '#f4f0e4', 3.6, 0.45, 0, 1.6, sd * 1.25, sd > 0 ? 0 : Math.PI, M);
    };
    sem = 5150; let ci = 0;
    for (const [x, z, h, ry] of [[30, 0.8, 2, 0], [37, 0.8, 1, 0], [44, 0.8, 3, 0], [51.5, 0.8, 2, 0], [47, 6.5, 2, 0], [30, 12.6, 3, 0], [38, 12.6, 2, 0], [51.5, 12.6, 1, 0], [52.5, 6.5, 1, Math.PI / 2]])
      for (let piso = 0; piso < h; piso++) cont(x, z, piso, ci++, ry + (piso % 2 ? 0.04 : 0));
    cont(33, 6.5, 0, 1, 0, true);  // el contenedor azul abierto (adentro: el bidón grande para la lancha)
    { const M = Mw(32.2, 6.5, 0); en(terminal, M, caja(0.5, 0.75, 0.38, 0, 0.11, 0, 0xc82a1a), caja(0.12, 0.12, 0.08, 0.15, 0.86, 0, 0x1a1a1a), caja(0.46, 0.06, 0.06, 0, 0.92, 0, 0x1a1a1a));
      cosas.push({ id: 'bidonB', tipo: 'cont', mueble: 'el bidón grande del contenedor', botin: 'bidon14', p: new THREE.Vector3(X(33.0), 0, Z(6.5)), y: PISO + 0.8, abierto: false }); }
    // autoelevador amarillo
    { const M = Mw(41.2, 9.2, 0.6), g = [caja(1.2, 0.9, 2.2, 0, 0.3, 0, 0xe8b020), caja(1.1, 0.1, 1.0, 0, 1.2, -0.4, 0x1a1a1a), caja(0.6, 0.5, 0.6, 0, 1.2, 0.6, 0x2a2a2a)];
      for (const sx of [-0.5, 0.5]) { g.push(caja(0.06, 2.0, 0.06, sx, 0.3, -0.75, 0x1a1a1a), caja(0.06, 2.0, 0.06, sx, 0.3, 0.45, 0x1a1a1a), caja(0.12, 2.6, 0.1, sx * 0.6, 0, -1.2, 0x3a3a3a), caja(0.1, 0.06, 1.1, sx * 0.4, 0.12, -1.75, 0x3a3a3a)); }
      for (const [a, b] of [[-0.62, -0.6], [0.62, -0.6], [-0.62, 0.7], [0.62, 0.7]]) g.push(pint(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 10).rotateZ(Math.PI / 2).translate(a, 0.3, b), 0x161616));
      en(terminal, M, ...g); bloqueM(M, 0, -0.3, 1.3, 2.9, 2.3); }
    // la grúa pórtico del muelle: patas, viga, pluma sobre el agua, cabina y tensores
    { const Y = 0xd8a020, gx0 = 34, gx1 = 44, gz0 = 31, gz1 = 37, H = 17;
      for (const x of [gx0, gx1]) for (const z of [gz0, gz1]) { B(muelle, 0.8, H, 0.8, x, 0, z, Y); B(muelle, 1.4, 0.6, 1.4, x, 0, z, 0x3a3a3a); poste(x, z, 0.6, H); }
      for (const z of [gz0, gz1]) { B(muelle, gx1 - gx0 + 0.8, 1.2, 0.8, (gx0 + gx1) / 2, H, z, Y); B(muelle, gx1 - gx0, 0.6, 0.6, (gx0 + gx1) / 2, 5, z, Y); }
      for (const x of [gx0, gx1]) { B(muelle, 0.7, 1.0, gz1 - gz0, x, H - 1, (gz0 + gz1) / 2, Y); en(muelle, new THREE.Matrix4().makeRotationX(0.75).setPosition(X(x), PISO + 9, Z((gz0 + gz1) / 2)), caja(0.3, 9.5, 0.3, 0, -4.75, 0, Y)); }
      R(muelle, gx0 - 0.4, 18, gx1 + 0.4, 70, 1.4, Y, H + 1.2); R(muelle, gx0 + 2, 22, gx1 - 2, 30, 4, 0xe8e0c8, H + 2.6);
      for (let z = 20; z < 70; z += 2.5) en(muelle, new THREE.Matrix4().makeRotationX(z % 5 ? 0.7 : -0.7).setPosition(X(gx0 - 0.3), PISO + H + 1.9, Z(z)), caja(0.12, 1.6, 0.12, 0, -0.8, 0, Y));
      B(muelle, 2.4, 2.2, 2.6, (gx0 + gx1) / 2, H - 2.2, gz1 + 3, 0xe8e0c8); B(muelle, 2.0, 0.9, 0.05, (gx0 + gx1) / 2, H - 1.4, gz1 + 1.68, 0x1a2a34);
      for (const sd of [-1, 1]) { const x = (gx0 + gx1) / 2 + sd * 3; en(muelle, new THREE.Matrix4().makeRotationX(-1.2).setPosition(X(x), PISO + H + 6.6, Z(26)), caja(0.06, 0.06, 46, 0, 0, 23, 0x2a2a2a)); }
      R(muelle, 38.6, 45.5, 39.4, 46.3, 0.3, 0x2a2a2a, 6); en(muelle, new THREE.Matrix4().makeTranslation(X(39), PISO + 6.3, Z(45.9)), caja(0.03, H - 5.2, 0.03, 0, 0, 0, 0x2a2a2a));
      lamparas.push(caja(0.5, 0.3, 0.5, X(gx0), PISO + H + 2.7, Z(gz0), 0xff3020)); halos.push(new THREE.Vector3(X(gx0), PISO + H + 2.8, Z(gz0)), 0);
    }
  }

  // ================= LA RAMBLA Y LA EXPLANADA: palmeras, faroles de dos brazos, bancos, terrazas con sombrillas =================
  const palmera = (x, z, h) => { const M = Mw(x, z, rnd() * 6), g = [];
    for (let k = 0; k < 8; k++) g.push(pint(new THREE.CylinderGeometry(0.2 - k * 0.008, 0.24 - k * 0.008, h / 8, 7).translate(Math.sin(k * 0.4) * 0.06 * k, k * h / 8 + h / 16, 0), k % 2 ? 0x7a6a50 : 0x6a5a44));
    for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, f = new THREE.ConeGeometry(0.35, 2.6, 4).rotateZ(-Math.PI / 2).scale(1, 0.25, 1).translate(1.3, 0, 0).rotateZ(-0.35 - rnd() * 0.35).rotateY(a).translate(0.4, h, 0); g.push(pint(f, [0x4a6a2a, 0x3a5a24, 0x5a7a30][k % 3])); }
    en(props, M, ...g); poste(x, z, 0.25, h); };
  const farol = (x, z) => { props.push(cil(0.09, 4.6, X(x), PISO, Z(z), 0x1a2a2a, 8), cil(0.18, 0.5, X(x), PISO, Z(z), 0x1a2a2a, 8));
    for (const sd of [-1, 1]) { props.push(caja(0.9, 0.06, 0.06, X(x + sd * 0.45), PISO + 4.45, Z(z), 0x1a2a2a)); lamparas.push(pint(new THREE.SphereGeometry(0.2, 8, 6).translate(X(x + sd * 0.9), PISO + 4.3, Z(z)), 0xfff0c0)); halos.push(new THREE.Vector3(X(x + sd * 0.9), PISO + 4.3, Z(z)), 1); faroles.push([X(x + sd * 0.9), PISO + 4.3, Z(z)]); }
    poste(x, z, 0.15, 4.6); };
  const banco = (x, z, ry) => { const M = Mw(x, z, ry), g = []; for (let k = 0; k < 4; k++) g.push(caja(1.8, 0.05, 0.1, 0, 0.45, -0.18 + k * 0.12, 0x7a5a3a)); for (let k = 0; k < 3; k++) g.push(caja(1.8, 0.1, 0.04, 0, 0.6 + k * 0.14, 0.24, 0x7a5a3a)); for (const a of [-0.75, 0.75]) g.push(caja(0.06, 0.45, 0.5, a, 0, 0, 0x2a2a2a), caja(0.06, 0.45, 0.04, a, 0.45, 0.25, 0x2a2a2a)); en(props, M, ...g); bloqueM(M, 0, 0, 1.8, 0.5, 0.5); };
  sem = 6060;
  for (let x = -50; x <= 50; x += 9) { if (Math.abs(x) < 5) continue; palmera(x + 1.5, 17.6, 6.5 + rnd() * 2.5); }
  for (let x = -52; x <= 52; x += 13) { farol(x, 28.3); if (Math.abs(x) > 26) farol(x + 6, 17.4); }
  for (let x = -46; x <= 46; x += 13) if (Math.abs(x - 39) > 6 && Math.abs(x) > 4) banco(x + 3, 28.7, Math.PI);
  for (const x of [-20, -12, 12, 20]) farol(x, -7.8); for (const z of [-40, -32, -24]) { farol(-5.4, z); farol(5.4, z); }
  for (const [x, ry] of [[-15, 0], [-7.5, 0.3], [8, -0.2], [15.5, 0]]) { // terrazas de la explanada
    const M = Mw(x, -7.6, ry), g = []; g.push(cil(0.04, 2.3, 0, 0, 0, 0x2a2a2a, 6)); g.push(pint(new THREE.ConeGeometry(1.5, 0.55, 8, 1, true).translate(0, 2.5, 0), x < 0 ? 0xc83a2a : 0x2a6aa8), pint(new THREE.ConeGeometry(1.52, 0.04, 8).translate(0, 2.23, 0), 0xf0e8d8));
    for (const [a, b] of [[-0.8, 0], [0.8, 0]]) g.push(...poner(mesaRedonda(0, 0, 0xd8d8d8), a, b), ...silla(a, b - 0.6, 0, rnd() < 0.4, 0xd8d8d8));
    en(props, M, ...g); bloqueM(M, 0, 0, 2.3, 0.9, 0.8); }
  // macetones y bolardos de la peatonal, el puesto de diarios
  for (let z = -45; z < -18; z += 6.5) for (const xs of [-1, 1]) { props.push(cil(0.5, 0.7, X(xs * 4.6), PISO + 0.07, Z(z), 0x8a6a4a, 10), pint(new THREE.IcosahedronGeometry(0.6, 1).translate(X(xs * 4.6), PISO + 1.05, Z(z)), 0x3a6a2a)); poste(xs * 4.6, z, 0.5, 1.3); }
  // autos chocados en Piedras y el ómnibus de turismo en el estacionamiento
  const auto = (x, z, ry, c, taxi = false) => { const M = Mw(x, z, ry), g = [caja(1.75, 0.65, 4.1, 0, 0.3, 0, c), caja(1.55, 0.55, 2.1, 0, 0.95, -0.15, c), caja(1.5, 0.45, 2.0, 0, 1.0, -0.15, 0x1a2a34, 0.9)];
    for (const [a, b] of [[-0.82, 1.3], [0.82, 1.3], [-0.82, -1.3], [0.82, -1.3]]) g.push(pint(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 10).rotateZ(Math.PI / 2).translate(a, 0.32, b), 0x161616));
    g.push(caja(0.3, 0.12, 0.04, -0.6, 0.6, 2.06, 0xfff0c0), caja(0.3, 0.12, 0.04, 0.6, 0.6, 2.06, 0xfff0c0), caja(0.3, 0.12, 0.04, -0.6, 0.6, -2.06, 0xc81a1a), caja(0.3, 0.12, 0.04, 0.6, 0.6, -2.06, 0xc81a1a));
    if (taxi) g.push(caja(0.6, 0.2, 0.3, 0, 1.5, -0.1, 0xf2c200)); en(props, M, ...g); bloqueM(M, 0, 0, 1.8, 4.1, 1.5); return aW(M, 0, 0); };
  sem = 7070;
  const autosAlarma = [{ p: auto(-30, -13.2, 1.62, 0x8a2a2a) }, { p: auto(31, -11.6, -1.4, 0x2a4a7a) }];
  auto(-14, -11.4, 1.3, 0x1a1a1a, true); auto(17, -13.8, 2.0, 0xd8d8d8); auto(-44, 23.4, 1.57, 0x3a5a3a); auto(14, 24.6, -1.75, 0x1a1a1a, true);
  { const M = Mw(-42, 13.2, Math.PI / 2), g = [caja(2.5, 3.1, 12, 0, 0.35, 0, 0xe8e4dc), caja(2.52, 1.0, 11.2, 0, 1.75, 0.2, 0x1a2a34, 0.9), caja(2.54, 0.25, 12, 0, 1.0, 0, 0x2a6aa8), caja(2.3, 1.3, 0.05, 0, 1.6, 6.0, 0x1a2a34)];
    for (const b of [-4, 4]) for (const a of [-1.15, 1.15]) g.push(pint(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 12).rotateZ(Math.PI / 2).translate(a, 0.5, b), 0x161616));
    en(props, M, ...g); bloqueM(M, 0, 0, 2.5, 12, 3.5); cartel('MONTEVIDEO CITY TOUR', '#2a6aa8', '#ffffff', 6, 0.5, 1.27, 2.85, 0, Math.PI / 2, M); cartel('MONTEVIDEO CITY TOUR', '#2a6aa8', '#ffffff', 6, 0.5, -1.27, 2.85, 0, -Math.PI / 2, M); }
  // el cartel de la escollera
  { const M = Mw(-42.4, 41.2, -Math.PI / 2); en(muelle, M, caja(0.1, 2.0, 0.1, -0.7, 0, 0, 0x3a3a3a), caja(0.1, 2.0, 0.1, 0.7, 0, 0, 0x3a3a3a), caja(1.7, 0.9, 0.06, 0, 1.3, 0, 0xe8e0c8)); cartel('LANCHAS A COLONIA · SUSPENDIDAS', '#e8e0c8', '#8a1a1a', 1.6, 0.4, 0, 1.75, -0.04, Math.PI, M); }

  // ================= COSAS: pasaje, lancha, notas, refuerzos y eventos =================
  const n0 = opts.n0 ?? 0;
  cosas.push({ id: 'pasajeB', tipo: 'pasaje', dest: 'A', p: new THREE.Vector3(X(PASAJE_B.x), 0, Z(PASAJE_B.z + 0.4)), y: PISO + 1.6, abierto: false });
  const lanchaC = { id: 'lancha', tipo: 'lancha', p: new THREE.Vector3(X(LANCHA.sube.x + 0.4), 0, Z(LANCHA.sube.z)), y: PISO + 1.0, abierto: false }; cosas.push(lanchaC);
  NOTAS_B.forEach(([donde, x, z], q) => {
    let p, L = null; if (donde.startsWith('@')) { const [a, b] = donde.slice(1).split(',').map(Number); p = new THREE.Vector3(X(a), 0, Z(b)); } else { L = LOCALES_B.find(l => l.id === donde); p = aW(L.M, x, z); }
    cosas.push({ id: 'nb' + q, tipo: 'nota', n: n0 + q, p, L, y: PISO + (L ? 0.95 : donde === '@-43.6,44' ? 0.55 : 0.5), abierto: false });
  });
  for (const A of autosAlarma) cosas.push({ id: 'alarmaB' + cosas.length, tipo: 'alarma', p: A.p, y: PISO + 1, abierto: false });
  const refuerzos = [[-30, -12.5, 'alcantarilla'], [20, -12.5, 'alcantarilla'], [-20, 23, 'alcantarilla'], [30, 23, 'alcantarilla'], [54, 5, 'porton'], [-54, 34, 'porton'], [54, 34, 'porton']].map(([x, z, tipo]) => ({ x: X(x), z: Z(z), tipo }));
  const eventos = [[-28, -12.5], [0, -12.5], [28, -12.5], [-40, -12.5], [40, -12.5], [-30, 23], [0, 23], [30, 23], [-15, 34], [15, 34], [0, -30], [-30, 6], [-12, -7.6], [12, -7.6]].map(([x, z]) => ({ x: X(x), z: Z(z) }));

  // ================= ZOMBIS DEL PUERTO (con la ropa del lugar) =================
  const Zs = [], usados = [];
  const libreZ = (x, z, d) => { const xw = X(x), zw = Z(z); if (!enPuerto(xw, zw)) return false; for (const c of col) if ((c.x - xw) ** 2 + (c.z - zw) ** 2 < (c.r + 0.6) ** 2) return false; return usados.every(([a, b]) => (a - xw) ** 2 + (b - zw) ** 2 >= d * d); };
  const PROT = [[LLEGADA.x, LLEGADA.z, 12], [-9.9, -30, 7], [-9.4, -40, 6], [-44, 54, 10], [27.9, 10.4, 7], [MERCADO.cx, MERCADO.cz, 9]];
  const protegido = (x, z) => PROT.some(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 < r * r);
  const addZ = (x, z, tipo, modo, extra) => { const e = { x: X(x), z: Z(z), tipo, modo, dia: 1, lugar: lugarDeB(X(x), Z(z)), ...(extra || {}) }; Zs.push(e); usados.push([e.x, e.z]); return e; };
  const manadaB = (x0, z0, x1, z1, n, tipos, minD, dia = 1, caliente) => { let k = 0, it = 0; while (k < n && it++ < 700) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0); if (protegido(x, z) || !libreZ(x, z, minD)) continue; const t = tipos[k % tipos.length]; addZ(x, z, t === 'tirado' ? 'normal' : t, t === 'gateador' || t === 'tirado' ? 'tirado' : 'deambula', { dia, caliente }); k++; } };
  sem = 8181;
  manadaB(-20, -5, 20, 15, 5, ['normal', 'corredor', 'normal', 'tirado', 'normal'], 3.2, 1, 'mercado');          // el Mercado (los que quedaron del lado de afuera del ruedo)
  manadaB(25, -5.5, 54, 15, 7, ['normal', 'normal', 'tanque', 'corredor', 'normal', 'gateador', 'normal'], 3.0, 1, 'terminal');
  manadaB(25, -5.5, 54, 15, 2, ['corredor', 'normal'], 3.0, 2, 'terminal');
  manadaB(-54, 30, 54, 39, 6, ['normal', 'tirado', 'normal', 'corredor', 'normal', 'normal'], 5, 1, 'muelle');
  manadaB(-47, 41, -43, 62, 3, ['normal', 'tirado', 'normal'], 4, 1, 'escollera');
  manadaB(-54, 19, 54, 27, 5, ['normal', 'corredor', 'normal', 'normal', 'gateador'], 7, 1);
  manadaB(-54, -16, 54, -9, 6, ['normal', 'normal', 'corredor', 'normal', 'tirado', 'normal'], 7, 1);
  manadaB(-5, -44, 5, -19, 3, ['normal', 'normal', 'corredor'], 5, 2);
  manadaB(-30, -6, -23, 15, 3, ['normal', 'corredor', 'normal'], 3.5, 2);
  manadaB(-54, 19, 54, 39, 4, ['normal', 'corredor', 'normal', 'normal'], 6, 3);
  manadaB(-54, -16, 54, -6, 3, ['corredor', 'normal', 'normal'], 6, 4);
  addZ(9.4 + 0.5, -29, 'normal', 'encerrado', { local: 'recuerdos', atuendo: 'turista', cuerpo: 'gordo' });           // el marido de la turista (no volvió)
  addZ(-35.5, 7, 'normal', 'encerrado', { local: 'aduana', atuendo: 'oficinista', cuerpo: 'flaco' });
  addZ(-34, 2.5, 'corredor', 'encerrado', { local: 'aduana', atuendo: 'portuario', cuerpo: 'alto' });
  addZ(-19.6, -2.2, 'normal', 'encerrado', { local: 'camara', atuendo: 'cocinero', cuerpo: 'gordo' });
  for (const [gx, gz, tipo, dia] of [[0, 23, 'griton', 2], [40, 5, 'explosivo', 3], [-30, 34, 'escupidor', 3], [20, -12.5, 'griton', 3], [-30, 23, 'explosivo', 4]])
    for (let it = 0; it < 60; it++) { const a = rnd() * 6.28, r = 1 + rnd() * 3, x = gx + Math.cos(a) * r, z = gz + Math.sin(a) * r; if (protegido(x, z) || !libreZ(x, z, 1.6)) continue; addZ(x, z, tipo, 'deambula', { dia, especial: true }); break; }

  // ================= MALLAS: un puñado por sector =================
  const mallas = [];
  const malla = (gs, mat, culo) => { if (!gs.length) return null; const m = new THREE.Mesh(unir(gs.map(g => { if (!g.attributes.normal) g.computeVertexNormals(); return g; })), mat); m.geometry.computeBoundingBox(); G.add(m); mallas.push({ m, bb: m.geometry.boundingBox, culo }); return m; };
  const stats = {}; for (const [k, gs] of Object.entries({ suelo, oeste, este, merc, mercIn, terminal, muelle, props, geoMueble, lamparas })) stats[k] = gs.reduce((n, g) => n + g.attributes.position.count, 0);
  malla(suelo, matV, 0); malla(oeste, matV, 80); malla(este, matV, 80); malla(merc, matV, 0); malla(terminal, matV, 75); malla(muelle, matV, 0); malla(props, matV, 70);
  const mMercIn = malla(mercIn, matV, 46);
  if (geoMueble.length) { const mM = new THREE.Mesh(unir(geoMueble), matV); G.add(mM); interiores.push({ m: mM, L: null, todos: true }); }
  const luces = [];
  if (lamparas.length) { const mL = new THREE.Mesh(unir(lamparas.map(g => { if (!g.attributes.normal) g.computeVertexNormals(); return g; })), matLuz); G.add(mL); luces.push(mL); }
  // halos (mismo material de puntos del barrio)
  { const nH = halos.length / 2, gH = new THREE.BufferGeometry(), hP = new Float32Array(nH * 3), hC = new Float32Array(nH * 3);
    for (let q = 0, k = 0; q < halos.length; q += 2, k++) { const v = halos[q]; hP.set([v.x, v.y, v.z], k * 3); hC.set(halos[q + 1] ? [0.9, 0.7, 0.4] : [0.55, 0.45, 0.3], k * 3); }
    gH.setAttribute('position', new THREE.BufferAttribute(hP, 3)); gH.setAttribute('color', new THREE.BufferAttribute(hC, 3)); const mH = new THREE.Points(gH, matHalo); G.add(mH); luces.push(mH); }
  // conos de luz de los faroles (de noche) con su charco en el piso
  { const gs = [];
    for (const [x, y, z] of faroles) {
      const hc = y - PISO - 0.1, cono = new THREE.CylinderGeometry(0.2, 1.7, hc, 10, 1, true).translate(x, PISO + 0.1 + hc / 2, z).toNonIndexed();
      const pc = cono.attributes.position, cc = new Float32Array(pc.count * 3); for (let i = 0; i < pc.count; i++) { const k = (pc.getY(i) - PISO) / hc, a = 0.025 + 0.09 * k; cc[i * 3] = a; cc[i * 3 + 1] = a * 0.62; cc[i * 3 + 2] = a * 0.25; }
      cono.setAttribute('color', new THREE.BufferAttribute(cc, 3)); cono.deleteAttribute('uv'); gs.push(cono);
      const piso = new THREE.CircleGeometry(2.9, 16).rotateX(-Math.PI / 2).translate(x, PISO + 0.095, z).toNonIndexed(); const pp = piso.attributes.position, pcC = new Float32Array(pp.count * 3);
      for (let i = 0; i < pp.count; i++) { const d = Math.hypot(pp.getX(i) - x, pp.getZ(i) - z) / 2.9, a = 0.34 * (1 - d) * (1 - d); pcC[i * 3] = a; pcC[i * 3 + 1] = a * 0.6; pcC[i * 3 + 2] = a * 0.24; }
      piso.setAttribute('color', new THREE.BufferAttribute(pcC, 3)); piso.deleteAttribute('uv'); gs.push(piso);
    }
    if (gs.length) { const m = new THREE.Mesh(unir(gs.map(g => { if (!g.attributes.normal) g.computeVertexNormals(); return g; })), matCono); m.renderOrder = 3; G.add(m); luces.push(m); }
  }
  // carteles
  pintarFilas(); if (document.fonts) document.fonts.load('36px Bangers').then(pintarFilas).catch(() => {});
  const matCartel = new THREE.MeshBasicMaterial({ map: texC, side: THREE.DoubleSide });
  if (cartelGeos.length) { const gg = new THREE.BufferGeometry(); const cns = cartelGeos.map(c => c.index ? c.toNonIndexed() : c); let n = 0; for (const c of cns) n += c.attributes.position.count; const P = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0; for (const cn of cns) { P.set(cn.attributes.position.array, o * 3); U.set(cn.attributes.uv.array, o * 2); o += cn.attributes.position.count; } gg.setAttribute('position', new THREE.BufferAttribute(P, 3)); gg.setAttribute('uv', new THREE.BufferAttribute(U, 2)); G.add(new THREE.Mesh(gg, matCartel)); }
  // las piezas sueltas ya están fusionadas: se sueltan (si no, las closures las mantienen vivas y el heap se duplica)
  for (const arr of [suelo, oeste, este, merc, mercIn, terminal, muelle, props, geoMueble, lamparas, cartelGeos, halos, faroles]) arr.length = 0;
  // las mallas fijas del Puerto no se vuelven a subir nunca (al salir se tira todo y al volver se arma de nuevo):
  // apenas la GPU tiene los buffers, la copia en JS se suelta. Así el Puerto pesa en el heap lo mismo que el barrio
  const soltar = function () { this.array = null; };
  G.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !o.geometry) return; const gg = o.geometry; if (!gg.boundingSphere) gg.computeBoundingSphere(); if (!gg.boundingBox) gg.computeBoundingBox(); for (const k in gg.attributes) gg.attributes[k].onUpload(soltar); });
  // marcas sobre las cosas y papelitos de las notas (como en el barrio)
  const nM = 64, gM = new THREE.BufferGeometry(), pM = new Float32Array(nM * 3), cM = new Float32Array(nM * 3);
  gM.setAttribute('position', new THREE.BufferAttribute(pM, 3)); gM.setAttribute('color', new THREE.BufferAttribute(cM, 3));
  const marcas = new THREE.Points(gM, base.mats.matMarcas); G.add(marcas);
  const papel = new THREE.InstancedMesh(base.mats.geoPapel, base.mats.matPapel, 12); papel.instanceMatrix.setUsage(THREE.DynamicDrawUsage); G.add(papel);
  const _im = new THREE.Matrix4();
  function refrescar(t = 0) {
    let k = 0;
    for (const c of cosas) {
      if (c.abierto && c.tipo !== 'npc' && c.tipo !== 'lancha' && c.tipo !== 'pasaje') continue; if (c.visible === false || c.tipo === 'npc') continue;
      pM[k * 3] = c.p.x; pM[k * 3 + 1] = (c.y || PISO + 1.2) + 0.15 + Math.sin(t * 3 + k) * 0.04; pM[k * 3 + 2] = c.p.z;
      cM.set(c.tipo === 'lancha' ? [1, 0.3, 0.15] : c.tipo === 'pasaje' ? [0.5, 0.8, 1] : c.tipo === 'nota' ? [1, 1, 1] : c.tipo === 'alarma' ? [1, 0.4, 0.1] : c.tipo === 'puerta' ? [0.9, 0.7, 0.2] : [1, 0.85, 0.3], k * 3); k++; if (k >= nM) break;
    }
    for (let i = k; i < nM; i++) pM[i * 3 + 1] = -99;
    gM.attributes.position.needsUpdate = true; gM.attributes.color.needsUpdate = true;
    let pk = 0; for (const c of cosas) if (c.tipo === 'nota' && !c.abierto && pk < 12) { _im.makeTranslation(c.p.x, c.y, c.p.z); papel.setMatrixAt(pk++, _im); }
    for (let i = pk; i < 12; i++) { _im.makeTranslation(0, -99, 0); papel.setMatrixAt(i, _im); }
    papel.count = 12; papel.instanceMatrix.needsUpdate = true;
  }
  refrescar();

  // ================= API (la misma forma que crearMVD) =================
  const _p = new THREE.Vector3();
  const sueloB = (x, z) => { // altura de la superficie (para la sangre, la gente y las cosas)
    const lx = x - OXB, lz = z - OZB;
    if (lx >= ESCOLLERA.x0 && lx <= ESCOLLERA.x1 && lz > 39.5) return PISO + 0.25;
    if (lz > 29.5) return PISO + 0.06;
    if ((lz > -16 && lz < -9) || (lz > 19 && lz < 27)) return PISO + 0.04;
    if (lx < -24 && lz > -6.6 && lz < 16) return PISO + 0.045;
    if (lx > 24 && lz > -6.6 && lz < 16) return PISO + 0.05;
    return PISO + 0.072;
  };
  const LBs = LOCALES_B;
  const api = {
    puerto: true, stats, mats: base.mats, colisiones: col, cosas, refugio: null, locales: LBs, bote: lanchaC, comerciantes: [], puertas, interiores,
    apagon(on) { for (const m of luces) m.visible = !on; },
    barrio: { eventos, autosAlarma, zonas: ZONAS_B, pisos: [], rampas: [], manzanas: [],
      cuadras: [[-55, -47, -6, -18], [6, -47, 55, -18], [-50, -4, -31.5, 14], [MX0, MZ0, MX1, MZ1]].map(([a, b, c, d]) => ({ x0: X(a), z0: Z(b), x1: X(c), z1: Z(d) })),
      bounds: { x0: X(BOUNDS_B.x0), x1: X(BOUNDS_B.x1), z0: Z(BOUNDS_B.z0), z1: Z(BOUNDS_B.z1) },
      spawn: { x: X(LLEGADA.x), z: Z(LLEGADA.z), yaw: LLEGADA.yaw }, escape: { x: X(LANCHA.sube.x), z: Z(LANCHA.sube.z), ry: 0 }, refuerzos },
    aMundo: (x, z) => new THREE.Vector3(X(x), 0, Z(z)), aLocal: (id, x, z) => aLocalB(id, x, z),
    spawn: { x: X(LLEGADA.x), z: Z(LLEGADA.z), yaw: LLEGADA.yaw }, zombis: Zs, refuerzos,
    mercado: { ...MERCADO, x0: X(MX0), x1: X(MX1), z0: Z(MZ0), z1: Z(MZ1), cx: X(MERCADO.cx), cz: Z(MERCADO.cz) }, parrillas, rejas, lancha, cabos, LANCHA: { x: X(LANCHA.x), z: Z(LANCHA.z), sube: { x: X(LANCHA.sube.x), z: Z(LANCHA.sube.z) } },
    pisoEn(x, z) { const lx = x - OXB, lz = z - OZB; return (lx >= ESCOLLERA.x0 - 0.2 && lx <= ESCOLLERA.x1 + 0.2 && lz > 39.6) ? PISO + 0.25 : PISO; },
    sueloEn(x, z, cy) { const L = api.adentroDe(x, z); if (L && (cy === undefined || cy < PISO + 2.2)) return PISO + 0.044; return sueloB(x, z) + 0.014; },
    enBarrio(x, z) { return enPuerto(x, z); },
    zona(x, z) { return zonaB(x, z); },
    choca(x, z, r = 0.45) {
      for (const Rj of rejas) { if (!Rj.cerrada && Rj.k < 0.5) continue; const du = Rj.eje === 'z' ? x - Rj.cx : z - Rj.cz, dn = Rj.eje === 'z' ? z - Rj.cz : x - Rj.cx; if (Math.abs(du) < ENT + r && Math.abs(dn) < r + 0.15) return true; }
      return false;
    },
    abrirPuerta() { return false; },
    // los portones del Mercado: se bajan (pelea) o se suben (ganaste); animados en update
    rejasCerrar(si) { for (const Rj of rejas) { Rj.cerrada = si; if (si) Rj.mesh.visible = true; } },
    rejasCerradas() { return rejas.some(Rj => Rj.cerrada); },
    enMercado(x, z) { const lx = x - OXB, lz = z - OZB; return lx > MX0 + 0.3 && lx < MX1 - 0.3 && lz > MZ0 + 0.3 && lz < MZ1 - 0.3; },
    setActivo(a) { G.visible = a; },
    adentroDe(x, z) { for (const L of LBs) { _p.set(x, 0, z).applyMatrix4(L.Mi); if (Math.abs(_p.x) < L.w / 2 && Math.abs(_p.z) < L.p / 2) return L; } return null; },
    cercana(x, z, r = 1.7, cy) { let mejor = null, md = r * r; for (const c of cosas) { if (c.abierto && c.tipo !== 'npc' && c.tipo !== 'lancha' && c.tipo !== 'pasaje') continue; if (c.visible === false) continue; if (c.L && api.adentroDe(x, z) !== c.L) continue; const d = ((c.p.x - x) ** 2 + (c.p.z - z) ** 2) * (c.tipo === 'npc' ? 0.45 : 1); if (d < md) { md = d; mejor = c; } } return mejor; },
    refrescar,
    update(t, dt, jx, jz, noche) {
      if (!G.visible) return;
      for (const I of interiores) { if (I.todos) continue; const c = I.L.centro; I.m.visible = (c.x - jx) ** 2 + (c.z - jz) ** 2 < 36 * 36; }
      for (const q of mallas) { if (!q.culo) continue; const b = q.bb, dx = Math.max(b.min.x - jx, 0, jx - b.max.x), dz = Math.max(b.min.z - jz, 0, jz - b.max.z); q.m.visible = dx * dx + dz * dz < q.culo * q.culo; }
      // la lancha se mece; los portones bajan y suben con peso
      lancha.position.y = PISO - 1.55 + Math.sin(t * 1.3) * 0.05; lancha.rotation.z = Math.sin(t * 0.9) * 0.025; lancha.rotation.x = Math.sin(t * 1.1 + 1) * 0.015;
      for (const Rj of rejas) { const obj = Rj.cerrada ? 1 : 0; if (Rj.k !== obj) { Rj.k += Math.sign(obj - Rj.k) * Math.min(Math.abs(obj - Rj.k), dt * (Rj.cerrada ? 2.2 : 0.8)); Rj.mesh.position.y = PISO + 4.4 * (1 - Rj.k * Rj.k * (3 - 2 * Rj.k)) + 0.02; if (Rj.k <= 0) Rj.mesh.visible = false; } }
      refrescar(t);
      const n = noche ? 1 : 0;
      matHalo.size = (2.15 + n * 1.35) + Math.sin(t * 9) * 0.25 + Math.sin(t * 23) * 0.12; matHalo.opacity = 0.62 + n * 0.32;
      matI.emissiveIntensity = 0.75 + n * 0.45; matCono.opacity = n ? 1 : 0; matCono.visible = !!n;
    },
    // se va de memoria: buffers de la GPU, la textura de carteles y la escena (al volver al barrio)
    liberar() { G.traverse(o => { if (o.geometry && o.geometry !== base.mats.geoPapel) o.geometry.dispose(); }); texC.dispose(); matCartel.dispose(); scene.remove(G); }
  };
  api.setActivo(false);
  return api;
}
