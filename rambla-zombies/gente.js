// v12 · La gente del barrio (Solo en MVD): sobrevivientes de carne y hueso.
// Usan el mismo esqueleto que los zombis (crearZombi) y se dibujan con la misma Horda instanciada, pero con piel, cara y ropa
// de vivos (vestirHumano) y animaciones propias: respiran, te miran, saludan, hablan con las manos, se asustan con los tiros,
// atienden el mostrador, se sientan, se quejan si están heridos, apuntan si desconfían.
// Diálogos con opciones y consecuencias reales (plata, vida, munición, pistas, zonas marcadas, gente que se va, que se convierte
// o que se sube al furgón). El juego pasa un objeto G con lo que necesitan (ver crearGente).
import * as THREE from 'https://esm.sh/three@0.160.0';
import { crearZombi, prepararZombi } from './zombis.js';
import { vestirHumano } from './zombis-arte.js';

// donde: { calle: id } = puesto de la calle (lo arma mvd2.crearCalle) · { local, x, z, ry } = adentro de un local (coords del local; ry 0 = mira a la puerta)
// · { b: [x, z], ry } = coords de barrio (ry en mundo, 0 = mira al norte +Z)
export const GENTE = [
  { id: 'ruben', nombre: 'Rubén', titulo: 'el kiosquero', rol: 'comerciante', pose: 'mostrador', donde: { calle: 'ruben' },
    look: { piel: 0xd8a882, pelo: 0x2a1a10, remera: 0x2a5ab8, pant: 0x2a2a3a, cuerpo: 'gordo', bigote: true, gorra: 0xf4f4f4, termo: true } },
  { id: 'negra', nombre: 'La Negra', titulo: 'del conventillo', rol: 'comerciante', pose: 'mostrador', donde: { calle: 'negra' },
    look: { piel: 0x5a3622, pelo: 0x111111, remera: 0xd83a8a, pant: 0x1a2a4a, cuerpo: 'comun', mujer: true, delantal: 0xe8e8e8, rodete: true } },
  { id: 'pocho', nombre: 'El Pocho', titulo: 'taller ambulante', rol: 'comerciante', pose: 'trabaja', donde: { calle: 'pocho' },
    look: { piel: 0xc89870, pelo: 0x6a6a6a, remera: 0x5a6a7a, pant: 0x2a3a5a, cuerpo: 'gordo', bigote: true, gorra: 0x1a3a7a, viejo: true, overol: true } },
  { id: 'chela', nombre: 'Doña Chela', titulo: 'la de la parada', rol: 'mision', pose: 'sentada', donde: { calle: 'chela' },
    look: { piel: 0xe0b898, pelo: 0xd8d8d8, remera: 0x8a3a6a, pant: 0x3a2a3a, cuerpo: 'viejo', mujer: true, viejo: true, rodete: true, bufanda: 0x6a2a4a } },
  { id: 'facu', nombre: 'Facu', titulo: 'el gurí', rol: 'mision', pose: 'asustado', donde: { calle: 'facu' }, chico: 0.74,
    look: { piel: 0xe0b090, pelo: 0x5a3a1a, remera: 0x2a4ab8, pant: 0x3a3a3a, cuerpo: 'pibe', nac: true } },
  { id: 'marta', nombre: 'Marta', titulo: 'la farmacéutica', rol: 'herida', pose: 'herida', donde: { local: 'farmacia', x: 1.25, z: 1.25, ry: 0.35 },
    look: { piel: 0xe8c0a0, pelo: 0x6a3a1a, remera: 0xf2f2f2, pant: 0x3a4a6a, cuerpo: 'flaco', mujer: true, melena: true, tunica: true } },
  { id: 'walter', nombre: 'Walter', titulo: 'el ferretero', rol: 'hostil', pose: 'parado', donde: { local: 'ferreteria', x: 0.6, z: 1.7, ry: 0 }, arma: 'escopeta',
    look: { piel: 0xc8906a, pelo: 0x3a2a18, remera: 0x6a5a3a, pant: 0x2a2a2a, cuerpo: 'alto', barba: true, chaleco: 0x2a3a2a } },
  { id: 'silvia', nombre: 'La maestra Silvia', titulo: 'Escuela Nº 17', rol: 'refugiado', pose: 'parado', donde: { local: 'escuela', x: -0.9, z: -1.2, ry: -0.2 },
    look: { piel: 0xe8c4a8, pelo: 0x2a1a10, remera: 0xf4f4f0, pant: 0x2a2a4a, cuerpo: 'comun', mujer: true, melena: true, tunica: true, lentes: true } },
  { id: 'lucia', nombre: 'Lucía', titulo: 'alumna de 4º', rol: 'refugiado', pose: 'nene', donde: { local: 'escuela', x: -3.6, z: 1.8, ry: 0.5 }, chico: 0.66,
    look: { piel: 0xd8a882, pelo: 0x1a1410, remera: 0xf4f4f0, pant: 0x2a3a6a, cuerpo: 'pibe', mujer: true, rodete: true, tunica: true, mona: true } },
  { id: 'mateo', nombre: 'Mateo', titulo: 'alumno de 4º', rol: 'refugiado', pose: 'nene', donde: { local: 'escuela', x: 3.4, z: 1.6, ry: -0.6 }, chico: 0.68,
    look: { piel: 0x8a5a3a, pelo: 0x0a0806, remera: 0xf4f4f0, pant: 0x2a3a6a, cuerpo: 'pibe', tunica: true, mona: true } },
  { id: 'ferreira', nombre: 'El cabo Ferreira', titulo: 'Seccional 10ª', rol: 'informante', pose: 'radio', donde: { local: 'comisaria', x: 0.9, z: -0.1, ry: 0.2 },
    look: { piel: 0xb8845a, pelo: 0x1a1410, remera: 0x1c2a4a, pant: 0x1c2440, cuerpo: 'comun', bigote: true, gorra: 0x1c2a4a, policia: true } },
  // v12 · los negocios que faltaban: el almacén (trueque), el kiosco (alguien que necesita ayuda), la policlínica (un atrapado)
  { id: 'tito', nombre: 'Don Tito', titulo: 'el almacenero', rol: 'trueque', pose: 'mostrador', donde: { local: 'almacen', x: -3.9, z: -0.85, ry: 0 },
    look: { piel: 0xd8a888, pelo: 0xc8c8c0, remera: 0xe8e2d0, pant: 0x3a3428, cuerpo: 'gordo', viejo: true, bigote: true, delantal: 0xe8e8e8, lentes: true } },
  { id: 'nati', nombre: 'Nati', titulo: 'la hija de Rubén', rol: 'ayuda', pose: 'asustado', donde: { local: 'kiosco', x: 0.3, z: 1.6, ry: 0 },
    look: { piel: 0xd8a882, pelo: 0x2a1a10, remera: 0x8a3a8a, pant: 0x2a2a3a, cuerpo: 'flaco', mujer: true, melena: true, buzo: true } },
  { id: 'iglesias', nombre: 'El doctor Iglesias', titulo: 'médico de guardia', rol: 'atrapado', pose: 'asustado', donde: { local: 'policlinica', x: 3.4, z: 2.45, ry: 0 },
    look: { piel: 0xe0b898, pelo: 0x5a5a5a, remera: 0xf4f4f4, pant: 0x2a3a4a, cuerpo: 'alto', tunica: true, lentes: true, barba: true } },
  { id: 'chueco', nombre: 'El Chueco', titulo: 'saqueador', rol: 'hostil', pose: 'apoyado', donde: { b: [-45.6, -36.3], ry: Math.PI * 0.85 }, arma: 'revolver', soloDia: true,
    look: { piel: 0xb07850, pelo: 0x1a1410, remera: 0x3a3a3a, pant: 0x26304a, cuerpo: 'flaco', gorra: 0x161616, buzo: true, barba: true } },
  // el boliche: el dueño, afuera de su propio boliche con una botella, porque adentro quedó encerrado su cuñado convertido (dilema)
  { id: 'hacha', nombre: 'El Hacha', titulo: 'dueño del boliche', rol: 'dilema', pose: 'botella', donde: { b: [-51.9, -36.75], ry: 0.2 }, prop: 'botella',
    look: { piel: 0xc08a64, pelo: 0x2a2420, remera: 0x8a1c1c, pant: 0x22222a, cuerpo: 'gordo', barba: true, delantal: 0x1c1c1c } },
  // v14 · la gente del Puerto: el bar del Gallego (vende con plata), Doña Rosa y su nieto Facundo, y el Tano Ferreyra, patrón de la lancha
  { id: 'gallego', nombre: 'Manolo', titulo: 'el Gallego del bar', rol: 'comerciante', pose: 'parado', donde: { barrio: 'B', local: 'gallego', x: -0.35, z: 2.0, ry: 0.35 },
    look: { piel: 0xe0b090, pelo: 0x8a8a84, remera: 0xf2f2ee, pant: 0x1c1c22, cuerpo: 'gordo', viejo: true, bigote: true, delantal: 0x1a3a26 } },
  { id: 'rosa', nombre: 'Doña Rosa', titulo: 'la de la pescadería', rol: 'mision', pose: 'parado', donde: { barrio: 'B', local: 'pescaderia', x: -0.2, z: 1.55, ry: -0.2 },
    look: { piel: 0xd8a888, pelo: 0xcfcfcf, remera: 0x2a6aa8, pant: 0x2a2a3a, cuerpo: 'viejo', mujer: true, viejo: true, rodete: true, delantal: 0xeef4f4 } },
  { id: 'facundo', nombre: 'Facundo', titulo: 'estibador, mordido', rol: 'dilema', pose: 'herida', donde: { barrio: 'B', b: [27.95, 10.4], ry: Math.PI / 2 },
    look: { piel: 0xc8946a, pelo: 0x1a1410, remera: 0x3a4a5a, pant: 0x2a3a5a, cuerpo: 'flaco', chaleco: 0xe8a020, gorra: 0xe8d020 } },
  { id: 'tano', nombre: 'El Tano Ferreyra', titulo: 'patrón de la OLIVIA', rol: 'informante', pose: 'apoyado', donde: { barrio: 'B', b: [-43.6, 57.2], y: 0.29, ry: Math.PI },
    look: { piel: 0xb07a52, pelo: 0xe8e8e8, remera: 0x1c2a4a, pant: 0x2a2a2a, cuerpo: 'alto', viejo: true, barba: true, gorra: 0x1c2a4a, buzo: true } }
];

// ------------------------------------------------------------------ poses ------------------------------------------------------------------
// cada pose devuelve un blanco (rotaciones del esqueleto) y el rig se acerca suave: las transiciones nunca saltan
const T_BASE = { gy: 0, cy: 0.86, cx: 0, cz: 0, ry: 0, hx: 0, hy: 0, hz: 0, b0x: 0, b0z: -0.1, b1x: 0, b1z: 0.1, p0x: 0, p0z: 0, p1x: 0, p1z: 0, jaw: 0.02 };
const T0 = () => ({ gy: 0, cy: 0.86, cx: 0, cz: 0, ry: 0, hx: 0, hy: 0, hz: 0, b0x: 0, b0z: -0.1, b1x: 0, b1z: 0.1, p0x: 0, p0z: 0, p1x: 0, p1z: 0, jaw: 0.02 });
function pose(n, t, T) {
  // v15 · ARREGLO del NPC que gira sin parar (desde v12): cada cuadro se parte de la pose base. Antes no se reiniciaban hy, ry, hx,
  // hz, b0z/b1z, p0x/p1x ni jaw, y el seguimiento con la mirada (T.hy += …, T.ry += …) y los gestos (+=) se sumaban cuadro a cuadro:
  // la cabeza y el torso giraban cada vez más rápido, el doble a 120 Hz (iPhone). Ahora el objetivo queda acotado.
  Object.assign(T, T_BASE);
  const f = n.fase, res = Math.sin(t * 1.7 + f) * 0.012; // respiración
  T.cy = 0.86 + res; T.cx = 0.02 + res;
  const peso = Math.sin(t * 0.37 + f * 3); // cambia el peso de pierna cada tanto
  T.cz = peso * 0.035; T.p0z = -0.03 - Math.max(0, peso) * 0.04; T.p1z = 0.03 + Math.max(0, -peso) * 0.04;
  T.b0x = -0.08 + Math.sin(t * 0.9 + f) * 0.03; T.b1x = -0.06 - Math.sin(t * 0.9 + f) * 0.03;
  switch (n.pose) {
    case 'mostrador': // manos apoyadas, de vez en cuando limpia o acomoda
      T.cx = 0.16 + res; T.b0x = -0.95; T.b1x = -0.95; T.b0z = 0.12; T.b1z = -0.12;
      if (Math.sin(t * 0.21 + f) > 0.55) { T.b1x = -1.1 + Math.sin(t * 5) * 0.12; T.b1z = -0.2 + Math.cos(t * 5) * 0.18; T.hx = 0.3; }
      break;
    case 'trabaja': // metido en el motor
      T.cx = 0.62 + res * 2; T.hx = 0.25; T.b0x = -1.25 + Math.sin(t * 3.1 + f) * 0.18; T.b1x = -1.15 + Math.sin(t * 2.3) * 0.22; T.b0z = 0.15; T.b1z = -0.15; T.p0x = 0.12; T.p1x = -0.1;
      break;
    case 'sentada': // en el banco de la parada
      T.gy = -0.42; T.p0x = -1.15; T.p1x = -1.08; T.p0z = -0.05; T.p1z = 0.05; T.cx = -0.06 + res; T.b0x = -0.62; T.b1x = -0.7; T.b0z = 0.32; T.b1z = -0.3;
      if (n.mate) { T.b1x = -1.2 + Math.max(0, Math.sin(t * 0.5 + f)) * -0.6; T.b1z = -0.42; }
      break;
    case 'herida': // tirada contra el estante, una mano en la panza
      T.gy = -0.74; T.p0x = -1.5; T.p1x = -1.42; T.p0z = -0.12; T.p1z = 0.18; T.cx = -0.32 + res * 3; T.cz = 0.1; T.hx = 0.32 + Math.sin(t * 0.8 + f) * 0.05; T.hz = 0.25;
      T.b0x = -0.55; T.b0z = 0.62; T.b1x = 0.05; T.b1z = 0.32; T.jaw = 0.08 + Math.max(0, Math.sin(t * 1.3)) * 0.1;
      break;
    case 'asustado': // brazos cruzados, temblando
      T.cx = 0.12 + Math.sin(t * 24) * 0.012; T.b0x = -1.15; T.b1x = -1.2; T.b0z = 0.92; T.b1z = -0.95; T.hx = 0.18; T.hz = Math.sin(t * 0.6 + f) * 0.12;
      break;
    case 'nene': // inquieto: se balancea, mira para todos lados
      T.cz = Math.sin(t * 1.4 + f) * 0.06; T.hy = Math.sin(t * 0.5 + f) * 0.6; T.b0x = -0.2; T.b1x = -0.25 + Math.sin(t * 2 + f) * 0.15; T.b0z = -0.2; T.b1z = 0.2;
      break;
    case 'radio': // el handy en la oreja, vigilando la puerta
      T.b1x = -2.25; T.b1z = 0.95; T.hz = -0.18; T.b0x = -0.3; T.b0z = -0.35;
      if (Math.sin(t * 0.3 + f) > 0.4) { T.b1x = -0.2; T.b1z = 0.15; }
      break;
    case 'botella': { // borracho de pena: se balancea, la botella colgando del pico; cada tanto toma un trago y mira al boliche
      T.cz = Math.sin(t * 0.8 + f) * 0.07; T.cx = 0.05 + Math.sin(t * 0.55 + f) * 0.04; T.hz = Math.sin(t * 0.8 + f + 0.6) * 0.1;
      T.b0x = -0.12; T.b0z = 0.1; T.b1x = -0.25; T.b1z = 0.12;
      const tr = Math.sin(t * 0.42 + f);
      if (tr > 0.72) { T.b1x = -2.15; T.b1z = -0.6; T.hx = -0.4; T.cx = -0.08; }
      else if (tr < -0.8) { T.hy = 0.9; T.hx = 0.15; }
      break;
    }
    case 'apoyado': // contra la pared, una pierna cruzada
      T.cx = -0.1; T.cz = 0.08; T.p1x = -0.18; T.p1z = -0.12; T.b0x = -0.35; T.b1x = -0.35; T.b0z = 0.5; T.b1z = -0.5;
      break;
  }
  // arma: apuntando (desconfía u hostil) o colgando
  if (n.def.arma && (n.apunta > 0.01)) { const a = n.apunta; T.b0x += (-1.5 - T.b0x) * a; T.b1x += (-1.45 - T.b1x) * a; T.b0z += (0.38 - T.b0z) * a; T.b1z += (-0.12 - T.b1z) * a; T.hx += (0.12 - T.hx) * a; }
  // gestos: saludo, hablar, susto, disparo
  if (n.saluda > 0) { const k = Math.min(1, n.saluda * 2, (1.6 - n.saluda) * 3); T.b1x += (-2.7 - T.b1x) * k; T.b1z = T.b1z + (0.35 + Math.sin(t * 11) * 0.35 - T.b1z) * k; }
  if (n.habla > 0 && n.pose !== 'herida') { T.b0x += Math.sin(t * 3.3 + f) * 0.35 - 0.25; T.b1x += Math.sin(t * 2.7 + 1) * 0.3 - 0.2; T.b0z += Math.sin(t * 1.9) * 0.15; T.cz += Math.sin(t * 1.1) * 0.03; }
  if (n.habla > 0) T.jaw = 0.05 + Math.abs(Math.sin(t * 13 + Math.sin(t * 5) * 2)) * 0.2;
  if (n.susto > 0) { const k = Math.min(1, n.susto * 2); T.cx -= 0.2 * k; T.b0x += (-2.4 - T.b0x) * k * 0.6; T.b1x += (-2.4 - T.b1x) * k * 0.6; T.b0z += 0.5 * k; T.b1z -= 0.5 * k; T.hx += 0.25 * k; }
  if (n.tiro > 0) { const k = Math.min(1, n.tiro * 4); T.b1x += (-1.57 - T.b1x) * k; T.b1z += (0.05 - T.b1z) * k; T.ry = 0; }
}
const LERP = ['gy', 'cy', 'cx', 'cz', 'ry', 'hx', 'hy', 'hz', 'b0x', 'b0z', 'b1x', 'b1z', 'p0x', 'p0z', 'p1x', 'p1z', 'jaw'];
function aplicar(n, dt) {
  const z = n.z, A = n.A, T = n.T, k = 1 - Math.exp(-dt * 7);
  for (const key of LERP) A[key] += (T[key] - A[key]) * k;
  z.g.position.set(n.p.x, n.y + A.gy * n.esc, n.p.z); z.g.rotation.set(0, n.yaw, 0);
  z.cuerpo.position.y = A.cy; z.cuerpo.rotation.set(A.cx, A.ry, A.cz);
  z.cabeza.rotation.set(A.hx, A.hy, A.hz);
  z.hombros[0].rotation.set(A.b0x, 0, A.b0z); z.hombros[1].rotation.set(A.b1x, 0, A.b1z);
  z.caderas[0].rotation.set(A.p0x, 0, A.p0z); z.caderas[1].rotation.set(A.p1x, 0, A.p1z);
  z.mandibula.rotation.x = A.jaw; z.mOk = false;
}

// una botella de grappa agarrada del pico (el cuerpo cuelga a lo largo del brazo; ver _q en el gestor)
let geoBot = null, matBot = null;
function botella() {
  if (!geoBot) {
    const cuerpo = new THREE.CylinderGeometry(0.042, 0.044, 0.2, 10).rotateX(Math.PI / 2).translate(0, 0, -0.4);
    const hombro = new THREE.CylinderGeometry(0.016, 0.042, 0.06, 10).rotateX(-Math.PI / 2).translate(0, 0, -0.27);
    const pico = new THREE.CylinderGeometry(0.014, 0.015, 0.1, 8).rotateX(Math.PI / 2).translate(0, 0, -0.19);
    const g = [cuerpo, hombro, pico].map(q => q.toNonIndexed()), n = g.reduce((a, q) => a + q.attributes.position.count, 0);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
    for (const q of g) { pos.set(q.attributes.position.array, o); nor.set(q.attributes.normal.array, o); o += q.attributes.position.array.length; }
    geoBot = new THREE.BufferGeometry(); geoBot.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geoBot.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geoBot.translate(0, 0, 0.18).scale(0.78, 0.78, 0.78).translate(0, 0, -0.16);
    matBot = new THREE.MeshStandardMaterial({ color: 0x2f5a2a, roughness: 0.18, metalness: 0.1, transparent: true, opacity: 0.88 });
  }
  const m = new THREE.Mesh(geoBot, matBot); m.frustumCulled = false; return m;
}

// ------------------------------------------------------------------ gestor ------------------------------------------------------------------
// opts: { lugar(def) -> { x, z, y, yaw }, PISO, armaProp(id) -> Object3D | null, escena }
export function crearGente(opts) {
  const lista = [];
  GENTE.forEach((def, i) => {
    const z = crearZombi(); prepararZombi(z, 'normal');
    vestirHumano(z, def.look, def.chico || 1);
    const L = opts.lugar(def); if (!L) return;
    const n = { id: def.id, def, z, p: new THREE.Vector3(L.x, 0, L.z), y: L.y, yaw: L.yaw, yaw0: L.yaw, pose: def.pose, fase: i * 1.37, esc: z.g.scale.y,
      p0: new THREE.Vector3(L.x, 0, L.z), y0: L.y, pose0: def.pose, rol0: def.rol,
      A: T0(), T: T0(), habla: 0, saluda: 0, susto: 0, tiro: 0, apunta: 0, mira: 0, visto: false, visible: true, cerca: false, mate: def.id === 'chela', prop: null };
    if (def.prop === 'botella') { n.prop = botella(); n.prop.matrixAutoUpdate = false; opts.escena.add(n.prop); }
    if (def.arma && opts.armaProp) { const pr = opts.armaProp(def.arma); if (pr) { pr.matrixAutoUpdate = false; opts.escena.add(pr); n.prop = pr; } }
    pose(n, 0, n.T); Object.assign(n.A, n.T); aplicar(n, 1);
    lista.push(n);
  });
  const _m = new THREE.Matrix4(), _q = new THREE.Matrix4().makeRotationX(-Math.PI / 2).multiply(new THREE.Matrix4().makeTranslation(0, 0.02, 0.18));
  const dib = [];
  const api = {
    lista,
    get(id) { return lista.find(n => n.id === id); },
    // los que se dibujan este cuadro: visibles a menos de 44 m (los de adentro de un local, 24 m: están detrás de paredes)
    dibujables(jx, jz) {
      dib.length = 0;
      for (const n of lista) { if (!n.visible) continue; const d2 = (n.p.x - jx) ** 2 + (n.p.z - jz) ** 2; if (d2 < (n.def.donde.local ? 24 : 44) ** 2) dib.push(n.z); /* los de adentro de un local, solo de cerca (están detrás de paredes) */ }
      return dib;
    },
    cercano(x, z, r = 2.2) { let m = null, md = r * r; for (const n of lista) { if (!n.visible) continue; const d = (n.p.x - x) ** 2 + (n.p.z - z) ** 2; if (d < md) { md = d; m = n; } } return m; },
    // un tiro o una explosión cerca: todos se cubren un toque
    ruido(x, z, r = 18) { for (const n of lista) if (n.visible && (n.p.x - x) ** 2 + (n.p.z - z) ** 2 < r * r && n.pose !== 'herida') n.susto = Math.max(n.susto, 0.9); },
    disparo(id, x, z) { const n = api.get(id); if (!n) return; n.tiro = 0.55; n.mira = 1; n.miraX = x; n.miraZ = z; },
    update(dt, t, jx, jz, hablando) {
      for (const n of lista) {
        if (!n.visible) { if (n.prop) n.prop.visible = false; continue; }
        const dx = jx - n.p.x, dz = jz - n.p.z, d2 = dx * dx + dz * dz;
        if (!n.siempre && d2 > (n.def.donde.local ? 24 : 44) ** 2) { if (n.prop) n.prop.visible = false; continue; } // lejos: ni se anima ni se dibuja (tampoco el arma o la botella)
        n.saluda = Math.max(0, n.saluda - dt); n.susto = Math.max(0, n.susto - dt); n.tiro = Math.max(0, n.tiro - dt);
        n.habla = hablando === n ? 1 : Math.max(0, n.habla - dt);
        // la primera vez que te ve de cerca, saluda (los que pueden)
        if (!n.visto && d2 < 9 * 9) { n.visto = true; if (n.pose !== 'herida' && n.pose !== 'trabaja' && !(n.apunta > 0.5)) n.saluda = 1.6; }
        // te sigue con la mirada (y con el cuerpo si estás hablando con él)
        let ang = Math.atan2(dx, dz) - n.yaw; if (n.tiro > 0) ang = Math.atan2(n.miraX - n.p.x, n.miraZ - n.p.z) - n.yaw;
        ang = Math.atan2(Math.sin(ang), Math.cos(ang));
        const mirar = (d2 < 12 * 12 || n.tiro > 0) && n.pose !== 'trabaja';
        n.mira += ((mirar ? 1 : 0) - n.mira) * Math.min(1, dt * 3);
        const giroMax = n.pose === 'sentada' || n.pose === 'herida' ? 0.9 : 1.15;
        pose(n, t, n.T);
        const h = Math.max(-giroMax, Math.min(giroMax, ang)) * n.mira;
        n.T.hy += h * 0.65; n.T.ry += h * 0.35;
        if ((hablando === n || n.apunta > 0.5) && n.pose !== 'sentada' && n.pose !== 'herida' && Math.abs(ang) > 0.5) n.yaw += Math.sign(ang) * Math.min(Math.abs(ang) - 0.5, dt * 2.2);
        aplicar(n, dt);
        if (n.prop) { // el arma en la mano derecha (sigue la muñeca del esqueleto)
          n.z.g.updateMatrixWorld(true); n.prop.visible = true; n.prop.matrix.copy(n.z.manos[1].matrixWorld).multiply(_q); n.prop.matrixWorldNeedsUpdate = true;
        }
      }
    },
    // partida nueva o continuada: cada uno a su lugar (el juego después aplica lo guardado)
    reset() { for (const n of lista) { n.siempre = false; n.p.copy(n.p0); n.y = n.y0; n.yaw = n.yaw0; n.pose = n.pose0; n.def.rol = n.rol0; n.enFurgon = false; n.visto = false; n.apunta = 0; n.saluda = n.susto = n.tiro = n.habla = 0; } },
    estado() { return lista.map(n => ({ id: n.id, visible: n.visible, pose: n.pose, x: +n.p.x.toFixed(2), z: +n.p.z.toFixed(2) })); }
  };
  return api;
}
