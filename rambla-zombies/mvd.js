// v10 · SOLO EN MVD: modo mundo abierto. Locales donde se entra (cajas de paredes con puerta, adentro muebles y cosas para revisar),
// notas de sobrevivientes, secretos, tres piezas para irse en el pesquero del Buceo. Todo se arma UNA vez con la costa de siempre:
// una malla por local (cáscara) + una por interior (se apaga de lejos), luces y carteles en mallas compartidas. Colisiones: círculos
// encadenados en las paredes (los usan jugador, zombis, balas y ragdolls sin tocar la física).
import * as THREE from 'https://esm.sh/three@0.160.0';
import { aMundo, muestras, NM } from './world.js';

export const PIER_I = NM * 0.5 + 102; // el muelle del Buceo (world.js crearPuerto)
export const MVD_I0 = 46, MVD_I1 = 588;
const ALTO = 3.4, PISO = 1.3, GR = 0.25;

// ---------- locales ----------
// i: muestra, w: ancho (frente), p: fondo, dF: dónde arranca la fachada (d), tipo, nombre, color de fachada, toldo
export const LOCALES = [
  { id: 'almacen', i: 108, w: 10, p: 8, dF: 22, nombre: 'ALMACÉN DON TITO', color: 0xd8c39a, toldo: 0x2a7a3a },
  { id: 'farmacia', i: 140, w: 8, p: 7, dF: 22, nombre: 'FARMACIA POCITOS', color: 0xe8ece8, toldo: 0x2a9a5a },
  { id: 'apto', i: 172, w: 9, p: 8, dF: 22, nombre: 'APTO 1B · BENITO BLANCO', color: 0xb9a48a, toldo: 0x5a4a3a },
  { id: 'kiosco', i: 214, w: 5, p: 4.5, dF: 22, nombre: 'KIOSCO LA ESQUINA', color: 0xe0b040, toldo: 0xc83a2a },
  { id: 'comisaria', i: 286, w: 12, p: 9, dF: 22, nombre: 'SECCIONAL 10ª', color: 0x9aa8b8, toldo: 0x1a3a7a },
  { id: 'boliche', i: 330, w: 10, p: 8, dF: 22, nombre: 'BOLICHE EL HACHA', color: 0x7a3a2a, toldo: 0x1a1a1a },
  { id: 'ferreteria', i: 386, w: 9, p: 8, dF: 22, nombre: 'FERRETERÍA EL TORNILLO', color: 0xc8b070, toldo: 0xd08a20 },
  { id: 'club', i: 520, w: 8, p: 6, dF: 22, nombre: 'CLUB DE PESCA PUNTA CARRETAS', color: 0x5a7a8a, toldo: 0x2a4a6a },
  { id: 'parada', i: 250, w: 6, p: 2.4, dF: 13, nombre: 'PARADA 121 · CIUDADELA', color: 0x8a9aa8, toldo: 0x3a6a9a, abierta: true }
];
// cosas para revisar: [local, x, z, tipo de mueble, botín]   (x, z en el plano del local: x a lo ancho, z de la puerta (−) al fondo (+))
const C = [
  ['almacen', -3.8, 2.6, 'estante', 'comida'], ['almacen', 0, 2.6, 'estante', 'comida'], ['almacen', 3.6, 0.2, 'heladera', 'comida'], ['almacen', -3.6, -1.6, 'mostrador', 'plata'],
  ['farmacia', -2.6, 2.2, 'estante', 'botiquin'], ['farmacia', 2.6, 2.2, 'estante', 'botiquin'], ['farmacia', 0, -0.3, 'mostrador', 'botiquin'],
  ['apto', -3.1, 2.6, 'cama', 'nada'], ['apto', 3.2, 2.8, 'ropero', 'balas'], ['apto', 3.3, -1.8, 'heladera', 'comida'], ['apto', -0.8, -0.6, 'mesa', 'nota'],
  ['kiosco', 0, 1.2, 'mostrador', 'petardos'], ['kiosco', -1.6, 1.4, 'heladera', 'comida'],
  ['comisaria', -4.6, 3.4, 'locker', 'pieza:llave'], ['comisaria', -3.4, 3.4, 'locker', 'balas'], ['comisaria', 0, -1.2, 'escritorio', 'arma:revolver'], ['comisaria', -4.6, -0.6, 'armero', 'arma:metralleta'], ['comisaria', 2.2, 3.4, 'cajon', 'balas'],
  ['boliche', -3.8, 2.8, 'barra', 'molotov'], ['boliche', -1.2, 2.8, 'barra', 'molotov'], ['boliche', 3.8, 2.6, 'heladera', 'comida'], ['boliche', 2.6, -1.4, 'mesa', 'plata'],
  ['ferreteria', -3.4, 2.6, 'estante', 'materiales'], ['ferreteria', 0, 2.6, 'estante', 'materiales'], ['ferreteria', 3.4, 2.6, 'estante', 'pieza:nafta'], ['ferreteria', -3.4, -1.6, 'mostrador', 'arma:machete'],
  ['club', -2.8, 1.8, 'cajon', 'pieza:carta'], ['club', 2.8, 1.8, 'estante', 'balas'], ['club', 0, -0.6, 'mesa', 'comida']
];
// notas: [dónde (local o 'i,d'), x, z, título, texto]
export const NOTAS = [
  ['almacen', 1.5, -0.8, 'Libreta de fiado de Don Tito', 'Gómez, 2 yerbas. La de Benito Blanco, fiambre y pan. El Flaco del Buceo: nafta para el bote, dice que paga el lunes. No va a haber lunes. Yo me encierro y que sea lo que Dios quiera.'],
  ['farmacia', -1, -2.3, 'Papelito pegado en la caja', 'No hay más ibuprofeno. No hay más nada. Si sos de los vivos: los que te muerden no tienen cura, no pierdas tiempo acá. Andá al agua, que al agua no se meten tanto.'],
  ['apto', -0.8, -0.6, 'Carta de Marisa (1/4)', 'Flaco: si leés esto, estoy viva. Me fui del apartamento cuando reventaron la puerta del 2B. Voy a la seccional, dicen que la policía junta gente. Vos tenés el bote en el Buceo. No te vayas sin mí, hermano.'],
  ['kiosco', 0.9, -0.6, 'Ticket del kiosco', 'Al dorso, en birome: "La radio de la 1B todavía anda. Debajo de la cama. Se escucha a los del puerto." Y abajo: "fuegos del 31, quedan dos cajas".'],
  ['parada', 0, 0.2, 'Horario del 121 (tachado)', 'Alguien escribió encima: EL BONDI NO VIENE MÁS. CAMINEN POR LA RAMBLA, POR LA CALLE TE COMEN.'],
  ['comisaria', 1.5, -2.2, 'Parte policial', 'Sector Buceo: se requisa llave de embarcación "Flaco Uno" a su propietario (detenido por disturbios). Queda en locker de evidencia, fila de la izquierda. Firmado: Sgto. Pereyra.'],
  ['comisaria', -2, 1.8, 'Carta de Marisa (2/4)', 'Llegué a la seccional. No había nadie vivo. El Flaco estuvo preso acá, encontré su campera. La llave del bote la tienen en evidencia. Ahora sé adónde ir: al Buceo. Pero sin nafta ese bote no sale.'],
  ['boliche', 0.6, 1.2, 'Servilleta del boliche', 'Ronda de grappa miel para todos los que quedamos. Si se arma, prendan las botellas: arde que da miedo. — El Hacha. PD: el chaleco del cuidacoches quedó en el baño, que alguien lo use.'],
  ['ferreteria', 1.2, -1.6, 'Lista del Tornillo', 'Bidones de nafta: estante del fondo, a la derecha. Machete en el mostrador. Clavos y tablas para tapiar: todo lo que quieran, total ya no cobro.'],
  ['club', 1.2, -1.8, 'Carta de Marisa (3/4)', 'Tengo la llave y la nafta. Me falta la carta del río: sin la carta no paso los bancos de arena. El Flaco la guardaba en el cajón del club. Hay tanta niebla en Punta Carretas que no veo ni el faro.'],
  ['520,-6', 0, 0, 'Carta de Marisa (4/4)', 'Si alguien encuentra esto: el pesquero rojo está al final del muelle del Buceo. Con la llave, la nafta y la carta, sale. Yo no llegué. Vos sí podés. Dale.'],
  ['300,-6', 0, 0, 'Grafiti en la baranda', '"EL TANO ESCONDIÓ SUS COSAS DETRÁS DEL KIOSCO. LO VI." — y una flecha mal pintada que apunta para Pocitos.'],
  ['140,-6', 0, 0, 'Diario de un guardavidas', 'Día 3. Del agua salen más de los que entran. Al mediodía se calman; de noche ni te asomes a la arena. Si tenés que caminar, caminá de día.']
];
// secretos: [id, dónde, x, z, título, texto]
export const SECRETOS = [
  ['tano', 'kiosco', 0, 3.4, 'El escondite del Tano', 'Detrás del kiosco, debajo de unas chapas: una escopeta, cartuchos y dos molotov.'],
  ['obdulio', '566,-9', 0, 0, 'El mate de oro', 'Un mate de oro entre las rocas del faro. Lo tomás y te sentís como en el 50: +25 de vida máxima.'],
  ['radio', 'apto', -3.1, 2.6, 'La radio de la 1B', 'Debajo de la cama, una radio a pilas: "...el Flaco Uno sigue en el muelle... llave en la seccional, nafta en el Tornillo, carta en el club...". Las piezas quedan en el mapa.'],
  ['plata', 'comisaria', 4.6, 3.6, 'El facón de plata', 'En la celda del fondo, envuelto en un poncho: un facón con cabo de plata. Nueva apariencia de arma: "Plata del Cerro".'],
  ['cuidacoches', 'boliche', 4.2, -2.6, 'El chaleco del cuidacoches', 'En el baño del boliche, el chaleco flúo del cuidacoches de la esquina. Para las balas no sé, para las mordidas sí: blindaje lleno.']
];
export const PIEZAS = { llave: 'la llave del Flaco Uno', nafta: 'el bidón de nafta', carta: 'la carta del río' };

const _m = new THREE.Matrix4(), _v = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
function marco(L) { // matriz local → mundo del local: x a lo largo de la costa, z hacia la ciudad, origen en el centro del piso
  const m = muestras[Math.round(L.i)], t = m.t.clone().normalize(), n = m.n.clone().normalize(), o = aMundo(L.i, L.dF + L.p / 2);
  return new THREE.Matrix4().makeBasis(t, Y, n).setPosition(o.x, PISO, o.z);
}
function pint(g, hex, k = 1) { g = g.index ? g.toNonIndexed() : g; const c = new THREE.Color(hex).multiplyScalar(k), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; }
function unir(gs) {
  let n = 0; for (const g of gs) n += g.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), Cc = new Float32Array(n * 3); let o = 0;
  for (const g of gs) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); Cc.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); r.computeBoundingSphere(); return r;
}
const caja = (w, h, d, x, y, z, hex, k) => pint(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), hex, k);
// muebles: [w, h, d, color]
const MUEBLE = { estante: [2.4, 2.0, 0.5, 0x8a6a4a], heladera: [0.9, 1.9, 0.8, 0xdadada], mostrador: [2.6, 1.05, 0.7, 0x6a4a30], cama: [1.4, 0.55, 2.0, 0x8a3a3a], ropero: [1.4, 2.1, 0.6, 0x5a3a24], mesa: [1.2, 0.78, 0.8, 0x7a5a3a],
  locker: [0.9, 1.9, 0.5, 0x5a6a7a], escritorio: [1.8, 0.8, 0.9, 0x4a3a2a], armero: [0.6, 1.9, 1.6, 0x3a4a3a], cajon: [1.0, 0.7, 0.7, 0x7a6a4a], barra: [2.4, 1.1, 0.7, 0x4a2418] };

export function crearMVD(scene) {
  const col = [], cascaras = [], trozos = [], interiores = [], lamparas = [], cosas = [], puntos = [];
  const matV = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const matLuz = new THREE.MeshBasicMaterial({ vertexColors: true });
  // carteles: un solo lienzo, una fila por local
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 64 * 16; const g2 = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const pintarCarteles = () => LOCALES.forEach((L, k) => { const y = k * 64; g2.fillStyle = '#' + new THREE.Color(L.toldo).getHexString(); g2.fillRect(0, y, 1024, 64); g2.strokeStyle = '#f2ead8'; g2.lineWidth = 4; g2.strokeRect(4, y + 4, 1016, 56); g2.fillStyle = '#f8f0dc'; g2.font = 'bold 40px Bangers, Impact, sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText(L.nombre, 512, y + 34, 990); tex.needsUpdate = true; });
  pintarCarteles(); if (document.fonts) document.fonts.load('40px Bangers').then(pintarCarteles).catch(() => {});
  const cartelGeos = [];
  const muro = (M, x0, z0, x1, z1, top = PISO + ALTO) => { // colisión: círculos cada 0.5 m sobre el segmento (en el plano local)
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / 0.5));
    for (let k = 0; k <= n; k++) { _v.set(x0 + (x1 - x0) * k / n, 0, z0 + (z1 - z0) * k / n).applyMatrix4(M); col.push({ x: _v.x, z: _v.z, r: 0.3, rb: 0.3, top, mvd: true }); }
  };
  const bloque = (M, x, z, w, d, top) => { // mueble: círculos que cubren el rectángulo
    const nx = Math.max(1, Math.round(w / 0.7)), nz = Math.max(1, Math.round(d / 0.7)), r = Math.max(w / nx, d / nz) * 0.62;
    for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { _v.set(x - w / 2 + (a + 0.5) * w / nx, 0, z - d / 2 + (b + 0.5) * d / nz).applyMatrix4(M); col.push({ x: _v.x, z: _v.z, r, rb: r, top: PISO + top, mvd: true }); }
  };
  const aW = (M, x, z, out = new THREE.Vector3()) => out.set(x, 0, z).applyMatrix4(M);
  LOCALES.forEach((L, k) => {
    const M = marco(L); L.M = M; L.Mi = M.clone().invert(); const w = L.w, p = L.p, hw = w / 2, hp = p / 2, puerta = L.abierta ? w - 1 : 1.7, ph = 2.4;
    const sh = [], it = [];
    if (L.abierta) { // parada: techo y panel del fondo
      sh.push(caja(w, 0.12, p, 0, 2.6, 0, 0x6a7a88), caja(w, 2.2, 0.08, 0, 0.3, hp - 0.05, 0x9ab4c8, 0.8), caja(0.1, 2.6, 0.1, -hw + 0.1, 0, -hp + 0.1, 0x5a5a5a), caja(0.1, 2.6, 0.1, hw - 0.1, 0, -hp + 0.1, 0x5a5a5a), caja(w * 0.7, 0.45, 0.4, 0, 0, hp - 0.4, 0x4a4a4a));
      muro(M, -hw, hp, hw, hp, PISO + 2.2); bloque(M, 0, hp - 0.4, w * 0.7, 0.4, 0.45);
      L.ent = aW(M, 0, -hp - 0.6); L.centro = aW(M, 0, 0);
    } else {
      sh.push(caja(w, 0.06, p, 0, -0.04, 0, 0x4a4440)); // piso
      sh.push(caja(w, 0.25, p + 0.3, 0, ALTO, 0.15, L.color, 0.8)); // techo
      sh.push(caja(w, ALTO, GR, 0, 0, hp, L.color, 0.9), caja(GR, ALTO, p, -hw, 0, 0, L.color, 0.85), caja(GR, ALTO, p, hw, 0, 0, L.color, 0.85)); // fondo y costados
      const lado = (w - puerta) / 2; // frente con hueco de puerta
      sh.push(caja(lado, ALTO, GR, -hw + lado / 2, 0, -hp, L.color), caja(lado, ALTO, GR, hw - lado / 2, 0, -hp, L.color), caja(puerta, ALTO - ph, GR, 0, ph, -hp, L.color));
      sh.push(caja(w + 0.6, 0.12, 1.2, 0, ph + 0.35, -hp - 0.6, L.toldo)); // toldo
      if (lado > 1.6) for (const s of [-1, 1]) sh.push(caja(lado - 0.9, 1.2, 0.06, s * (hw - lado / 2), 0.9, -hp - 0.14, 0x16222e)); // vidrieras oscuras
      sh.push(caja(puerta + 0.2, 0.08, 0.3, 0, ph, -hp - 0.05, 0x2a2420)); // dintel
      // interior: piso de baldosa (damero), zócalo, lámpara y muebles
      for (let a = 0; a < Math.ceil(w); a++) for (let b = 0; b < Math.ceil(p); b++) if ((a + b) % 2) it.push(caja(Math.min(1, w - a), 0.01, Math.min(1, p - b), -hw + a + 0.5, 0.02, -hp + b + 0.5, 0x8a8478));
      it.push(caja(w - 0.5, 0.18, 0.04, 0, 0, hp - 0.15, 0x2a2420), caja(0.04, 0.18, p - 0.5, -hw + 0.15, 0, 0, 0x2a2420), caja(0.04, 0.18, p - 0.5, hw - 0.15, 0, 0, 0x2a2420));
      lamparas.push(caja(0.9, 0.06, 0.25, 0, ALTO - 0.08, 0, 0xfff0c0).applyMatrix4(M));
      muro(M, -hw, hp, hw, hp); muro(M, -hw, -hp, -hw, hp); muro(M, hw, -hp, hw, hp);
      muro(M, -hw, -hp, -hw + lado - 0.15, -hp); muro(M, hw - lado + 0.15, -hp, hw, -hp);
      L.ent = aW(M, 0, -hp - 1.0); L.adentro = aW(M, 0, -hp + 1.2); L.centro = aW(M, 0, 0);
      // decorado por tipo (sin botín)
      if (L.id === 'comisaria') { for (let q = 0; q < 3; q++) it.push(caja(0.05, 2.4, 0.05, 3.1 + q * 0.45, 0, 2.6, 0x6a6a70)); it.push(caja(2.4, 0.5, 0.8, 4.6 - 0.6, 0, 3.8, 0x5a5a5a)); muro(M, 3.0, 2.6, 4.0, 2.6, PISO + 2.4); it.push(caja(0.6, 1.0, 0.6, -1.6, 0, -1.4, 0x3a3a3a)); }
      if (L.id === 'boliche') { it.push(caja(0.5, 0.75, 0.5, -0.6, 0, 0.6, 0x5a2a18), caja(0.5, 0.75, 0.5, 1.0, 0, 0.8, 0x5a2a18)); it.push(caja(0.08, ALTO, 0.8, 3.0, 0, -2.0, 0x4a2418)); muro(M, 3.0, -1.6, 3.0, -2.4); }
      if (L.id === 'apto') { it.push(caja(0.08, ALTO, 3.0, 1.0, 0, hp - 1.5, L.color, 0.7)); muro(M, 1.0, hp - 3.0, 1.0, hp); it.push(caja(1.8, 0.8, 0.8, -2.6, 0, -2.4, 0x3a5a7a)); bloque(M, -2.6, -2.4, 1.8, 0.8, 0.8); }
      if (L.id === 'club') { it.push(caja(3.6, 0.08, 0.8, 0, 1.8, hp - 0.3, 0x7a5a3a), caja(0.4, 0.4, 0.4, -2.0, 0, -1.8, 0x2a6a9a), caja(0.04, 1.2, 1.4, hw - 0.2, 1.0, 0, 0xc8c8c8)); }
    }
    // cartel: plano con su fila del lienzo
    { const cg = new THREE.PlaneGeometry(Math.min(w, 9), 0.7).rotateY(Math.PI); const uv = cg.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setY(q, 1 - (k + 1 - uv.getY(q)) / 16); uv.needsUpdate = true;
      cg.translate(0, L.abierta ? 3.0 : ph + 0.85, -hp - (L.abierta ? 0.06 : 0.17)); cartelGeos.push(cg.applyMatrix4(M)); }
    const tr = L.i < 200 ? 0 : L.i < 360 ? 1 : 2; (trozos[tr] || (trozos[tr] = [])).push(...sh.map(gg => gg.applyMatrix4(M))); // cáscaras en 3 tandas: 3 llamadas en vez de 9
    if (it.length) { const mI = new THREE.Mesh(unir(it.map(gg => gg.applyMatrix4(M))), matV); scene.add(mI); interiores.push({ m: mI, L }); }
    L.muebles = [];
  });
  // muebles con botín
  const geoMueble = [];
  C.forEach(([lid, x, z, tipo, botin], q) => {
    const L = LOCALES.find(l => l.id === lid), [w, h, d, hex] = MUEBLE[tipo];
    geoMueble.push(caja(w, h, d, x, 0, z, hex).applyMatrix4(L.M)); bloque(L.M, x, z, w, d, h);
    const frente = aW(L.M, x, z - d / 2 - 0.55); cosas.push({ id: 'c' + q, tipo: 'cont', mueble: tipo, botin, L, p: frente, y: PISO + Math.min(h, 1.2), abierto: false });
  });
  for (const t of trozos) if (t) { const mS = new THREE.Mesh(unir(t), matV); mS.geometry.computeBoundingSphere(); scene.add(mS); cascaras.push(mS); }
  { const mM = new THREE.Mesh(unir(geoMueble), matV); scene.add(mM); interiores.push({ m: mM, L: null, todos: true }); }
  const mLuz = new THREE.Mesh(unir(lamparas), matLuz); scene.add(mLuz);
  const cartelMat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
  { const gg = new THREE.BufferGeometry(); const cns = cartelGeos.map(c => c.index ? c.toNonIndexed() : c); let n = 0; for (const c of cns) n += c.attributes.position.count; const P = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0; for (const cn of cns) { P.set(cn.attributes.position.array, o * 3); U.set(cn.attributes.uv.array, o * 2); o += cn.attributes.position.count; } gg.setAttribute('position', new THREE.BufferAttribute(P, 3)); gg.setAttribute('uv', new THREE.BufferAttribute(U, 2)); scene.add(new THREE.Mesh(gg, cartelMat)); }
  // notas, secretos, piezas: dónde quedan
  const lugar = (donde, x, z) => { if (donde.includes(',')) { const [i, d] = donde.split(',').map(Number); return aMundo(i, d); } const L = LOCALES.find(l => l.id === donde); return aW(L.M, x, z); };
  NOTAS.forEach(([donde, x, z], q) => { const p = lugar(donde, x, z); cosas.push({ id: 'n' + q, tipo: 'nota', n: q, p, L: LOCALES.find(l => l.id === donde && Math.abs(x) < l.w / 2 && Math.abs(z) < l.p / 2), y: PISO + (donde.includes(',') ? 0.5 : 0.95), abierto: false }); });
  SECRETOS.forEach(([id, donde, x, z], q) => { const p = lugar(donde, x, z); cosas.push({ id: 's' + id, tipo: 'secreto', s: id, n: q, p, L: LOCALES.find(l => l.id === donde && Math.abs(x) < l.w / 2 && Math.abs(z) < l.p / 2), y: (donde.includes(',') ? 2.0 : PISO) + 0.3, abierto: false }); });
  // el pesquero: la salida
  const _b0 = aMundo(PIER_I, -30), _b1 = aMundo(PIER_I + 1, -30), _bl = Math.hypot(_b1.x - _b0.x, _b1.z - _b0.z) || 1; // borde del muelle, al lado del pesquero rojo (world.js: casco en PIER_I+6, d -30)
  const bote = { id: 'bote', tipo: 'bote', p: new THREE.Vector3(_b0.x + (_b1.x - _b0.x) / _bl * 2.9, 0, _b0.z + (_b1.z - _b0.z) / _bl * 2.9), y: 1.6, abierto: false }; cosas.push(bote);
  // marcas que brillan sobre lo que se puede agarrar/revisar (un solo Points)
  const gp = new THREE.BufferGeometry(), pp = new Float32Array(cosas.length * 3), pc = new Float32Array(cosas.length * 3);
  gp.setAttribute('position', new THREE.BufferAttribute(pp, 3)); gp.setAttribute('color', new THREE.BufferAttribute(pc, 3));
  const brillo = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const marcas = new THREE.Points(gp, new THREE.PointsMaterial({ map: brillo, size: 0.55, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  marcas.frustumCulled = false; scene.add(marcas);
  const COL = { cont: new THREE.Color(1, 0.8, 0.3), nota: new THREE.Color(0.9, 0.95, 1), secreto: new THREE.Color(0.3, 1, 0.5), bote: new THREE.Color(1, 0.3, 0.2) };
  // papelitos de las notas (instanciados): se ven en el piso o en la mesa
  const papel = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.28, 0.36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf2ecd8 }), NOTAS.length + SECRETOS.length);
  scene.add(papel); papel.frustumCulled = false;
  const _o = new THREE.Object3D();
  function refrescar(t = 0) {
    let k = 0, kp = 0;
    for (const c of cosas) {
      const vis = !c.abierto && (c.tipo !== 'secreto' || c.visible !== false);
      pp[k * 3] = c.p.x; pp[k * 3 + 1] = vis ? c.y + 0.25 + Math.sin(t * 2 + k) * 0.05 : -999; pp[k * 3 + 2] = c.p.z;
      const cc = COL[c.tipo]; const a = c.tipo === 'secreto' ? 0.35 : 1; pc[k * 3] = cc.r * a; pc[k * 3 + 1] = cc.g * a; pc[k * 3 + 2] = cc.b * a; k++;
      if (c.tipo === 'nota' || c.tipo === 'secreto') { _o.position.set(c.p.x, c.abierto ? -999 : c.y - 0.28 + 0.02, c.p.z); _o.rotation.set(0, (kp * 1.7) % 6.28, 0); _o.scale.setScalar(c.tipo === 'secreto' ? 1.3 : 1); _o.updateMatrix(); papel.setMatrixAt(kp++, _o.matrix); }
    }
    gp.attributes.position.needsUpdate = true; gp.attributes.color.needsUpdate = true; papel.instanceMatrix.needsUpdate = true;
  }
  refrescar();
  // (antes había una PointLight acá: se sacó por rendimiento)
  /* sin PointLight propia (encarece todo el sombreado): adentro alcanza la linterna del jugador y las lámparas emisivas */
  let activo = false;
  const api = {
    colisiones: col, cosas, locales: LOCALES, bote,
    setActivo(a) { activo = a; marcas.visible = papel.visible = a; for (const I of interiores) if (!I.todos) I.m.visible = a; for (const c of cascaras) c.visible = true; },
    adentroDe(x, z) { for (const L of LOCALES) { if (L.abierta) continue; _v.set(x, 0, z).applyMatrix4(L.Mi); if (Math.abs(_v.x) < L.w / 2 && Math.abs(_v.z) < L.p / 2) return L; } return null; },
    cercana(x, z, r = 1.7) { let mejor = null, md = r * r; for (const c of cosas) { if (c.abierto && c.tipo !== 'bote') continue; if (c.tipo === 'secreto' && c.visible === false) continue; if (c.L && !c.L.abierta && api.adentroDe(x, z) !== c.L) continue; const d = (c.p.x - x) ** 2 + (c.p.z - z) ** 2; if (d < md) { md = d; mejor = c; } } return mejor; },
    refrescar,
    update(t, dt, jx, jz) {
      if (!activo) return;
      // LOD de interiores: de lejos no se dibujan los muebles ni el damero
      for (const I of interiores) { if (I.todos) continue; const c = I.L.centro; I.m.visible = (c.x - jx) ** 2 + (c.z - jz) ** 2 < 55 * 55; }
      for (const s of cascaras) s.visible = s.geometry.boundingSphere.center.distanceToSquared(_v.set(jx, PISO, jz)) < (s.geometry.boundingSphere.radius + 200) ** 2;
      refrescar(t);
    }
  };
  api.setActivo(false);
  return api;
}
