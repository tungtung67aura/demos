// v11 · SOLO EN MVD: barrio cerrado (Ciudad Vieja / Cordón). Locales con interiores
// amueblados, comerciantes, misiones y el furgón del Flaco en el portón norte.
// Una malla de calle + una por manzana (culling) + una por interior (se apaga de lejos).
import * as THREE from 'https://esm.sh/three@0.160.0';
import { amueblar, crearCalle, COMERCIANTES, MISIONES, piezasMueble } from './mvd2.js';
import { crearRefugio, PUESTOS } from './refugio.js';
import { acabar } from './acabados.js';
import { crearBarrio, marcoXZ, LOCALES_POS, pisoBarrio, zonaEn, sueloCalle, candidatosArboles, PISO_B, wx, wz, OX, OZ, PUESTO15 } from './mvd3.js';
export { COMERCIANTES, MISIONES, PISO_B, OX, OZ };

// compat: otros modos no usan esto, pero game.js todavía importa los nombres
export const PIER_I = 0, MVD_I0 = 0, MVD_I1 = 0;

const ALTO = 3.4, PISO = PISO_B, GR = 0.25;

export const LOCALES = Object.entries(LOCALES_POS).map(([id, L], i) => ({ id, sem: i + 1, ...L }));

// cosas para revisar: [local, x, z, tipo de mueble, botín]
const C = [
  ['almacen', -3.8, 2.6, 'estante', 'comida'], ['almacen', 0, 2.6, 'estante', 'comida'], ['almacen', 3.6, 0.2, 'heladera', 'comida'], ['almacen', -3.6, -1.6, 'mostrador', 'plata', 'tito'],
  ['farmacia', -2.6, 2.2, 'estante', 'botiquin'], ['farmacia', 2.6, 2.2, 'estante', 'botiquin'], ['farmacia', 0, -0.3, 'mostrador', 'llave:llave-poli'],
  ['casa', -3.1, 2.6, 'cama', 'nada'], ['casa', 3.2, 2.8, 'ropero', 'balas'], ['casa', 3.3, -1.8, 'heladera', 'comida'], ['casa', -0.8, -0.6, 'mesa', 'nota'],
  ['kiosco', 0, 1.2, 'mostrador', 'petardos'], ['kiosco', -1.6, 1.4, 'heladera', 'comida'],
  ['comisaria', -4.6, 3.4, 'locker', 'pieza:llave'], ['comisaria', -3.4, 3.4, 'locker', 'balas'], ['comisaria', 0, -1.2, 'escritorio', 'arma:revolver'], ['comisaria', -4.6, -0.6, 'armero', 'arma:metralleta'], ['comisaria', 2.2, 3.4, 'cajon', 'balas'],
  ['boliche', -3.8, 2.8, 'barra', 'molotov'], ['boliche', -1.2, 2.8, 'barra', 'molotov'], ['boliche', 3.8, 2.6, 'heladera', 'comida'], ['boliche', 2.6, -1.4, 'mesa', 'plata'],
  ['ferreteria', -3.4, 2.6, 'estante', 'materiales'], ['ferreteria', 0, 2.6, 'estante', 'materiales'], ['ferreteria', 3.4, 2.6, 'estante', 'pieza:nafta'], ['ferreteria', -3.4, -1.6, 'mostrador', 'arma:machete'],
  ['escuela', -4.6, 2.6, 'escritorio', 'pieza:carta'], ['escuela', 0, 2.6, 'estante', 'comida'], ['escuela', 4.6, 2.6, 'cajon', 'balas'],
  ['garaje', -3.0, 2.4, 'estante', 'materiales'], ['garaje', 3.6, 2.8, 'cajon', 'balas'], ['garaje', 2.2, -2.0, 'mostrador', 'molotov'],
  ['conventillo', -3.2, 2.4, 'cama', 'nada'], ['conventillo', 3.6, 2.6, 'cajon', 'plata'], ['conventillo', 0, -0.2, 'mesa', 'comida'],
  ['policlinica', -3.4, 3.2, 'estante', 'botiquin'], ['policlinica', 3.4, 3.2, 'estante', 'botiquin'], ['policlinica', 0, -1.6, 'escritorio', 'arma:escopeta'], ['policlinica', 4.0, -2.6, 'locker', 'botiquin'],
  ['deposito', -5, 5, 'estante', 'materiales'], ['deposito', 5, 5, 'estante', 'balas'], ['deposito', 0, -6.4, 'mostrador', 'molotov'], ['deposito', 5, 0, 'cajon', 'alijo'],
  // v15 · Confitería La Paz (18 de Julio): al final de la lista, así los id de la v14 no cambian
  ['confiteria', 3.6, 2.6, 'heladera', 'comida'], ['confiteria', 2.4, -1.0, 'mostrador', 'plata'], ['confiteria', -3.9, 2.6, 'estante', 'balas'], ['confiteria', 4.2, -2.2, 'cajon', 'molotov']
];
export const NOTAS = [
  ['almacen', 1.5, -0.8, 'Libreta de fiado de Don Tito', 'Gómez, 2 yerbas. La de Yi, fiambre y pan. El Flaco del portón: nafta para el furgón, dice que paga el lunes. No va a haber lunes. Yo me encierro y que sea lo que Dios quiera.'],
  ['farmacia', -1, -2.3, 'Papelito pegado en la caja', 'No hay más ibuprofeno. No hay más nada. Si sos de los vivos: los que te muerden no tienen cura, no pierdas tiempo acá. La policlínica de al lado está peor. La llave la dejó la doctora acá en el mostrador; si entrás, que sea con todo.'],
  ['casa', -0.8, -0.6, 'Carta de Marisa (1/4)', 'Flaco: si leés esto, estoy viva. Me fui de la casa cuando reventaron la puerta del conventillo. Voy a la seccional, dicen que la policía junta gente. Vos tenés el furgón en el portón norte. No te vayas sin mí, hermano.'],
  ['kiosco', 0.9, -0.6, 'Ticket del kiosco', 'Al dorso, en birome: "La radio de los Méndez todavía anda. Debajo de la cama. Se escucha a los del portón." Y abajo: "fuegos del 31, quedan dos cajas".'],
  ['parada', 0, 0.2, 'Horario del 121 (tachado)', 'Alguien escribió encima: EL BONDI NO VIENE MÁS. EL 121 TAPÓ LA CIUDADELA. CAMINEN POR EL CALLEJÓN, POR LA PLAZA TE COMEN.'],
  ['comisaria', 1.5, -2.2, 'Parte policial', 'Sector Ciudadela: se requisa llave de furgón "Flaco" a su propietario (detenido por disturbios). Queda en locker de evidencia, fila de la izquierda. Firmado: Sgto. Pereyra.'],
  ['comisaria', -2, 1.8, 'Carta de Marisa (2/4)', 'Llegué a la seccional. No había nadie vivo. El Flaco estuvo preso acá, encontré su campera. La llave del furgón la tienen en evidencia. Ahora sé adónde ir: el portón norte. Pero sin nafta esa kombi no sale.'],
  ['boliche', 0.6, 1.2, 'Servilleta del boliche', 'Ronda de grappa miel para todos los que quedamos. Si se arma,prendan las botellas: arde que da miedo. — El Hacha. PD: el chaleco del cuidacoches quedó en el baño, que alguien lo use.'],
  ['ferreteria', 1.2, -1.6, 'Lista del Tornillo', 'Bidones de nafta: estante del fondo, a la derecha. Machete en el mostrador. Clavos y tablas para tapiar: todo lo que quieran, total ya no cobro.'],
  ['escuela', 1.2, -1.8, 'Carta de Marisa (3/4)', 'Tengo la llave y la nafta. Me falta el salvoconducto: sin la carta no me dejan pasar el portón. El Flaco la guardaba en el escritorio de la maestra Silvia, Escuela Nº 17. Hay una niebla en la plaza que no se ve la fuente.'],
  ['@-6.4,46', 0, 0, 'Carta de Marisa (4/4)', 'Si alguien encuentra esto: el furgón marrón está en el portón norte, contra las barricadas. Con la llave, la nafta y el salvoconducto, sale. Yo no llegué. Vos sí podés. Dale.'],
  ['@-40,8', 0, 0, 'Grafiti en la medianera', '"EL TANO ESCONDIÓ SUS COSAS DETRÁS DEL KIOSCO. LO VI." — y una flecha mal pintada que apunta al kiosco de Yi.'],
  ['@-16.6,14', 0, 0, 'Diario de un vecino', 'Día 3. De la plaza salen más de los que entran. Al mediodía se calman; de noche ni te asomes a la fuente. Si tenés que caminar, caminá de día. Los del depósito no duermen nunca.']
];
export const SECRETOS = [
  ['tano', 'kiosco', -1.4, -1.2, 'El escondite del Tano', 'En la trastienda del kiosco, debajo de unas chapas: una escopeta, cartuchos y dos molotov.'],
  ['obdulio', '@-46.2,49.4', 0, 0, 'El mate de oro', 'Un mate de oro en la azotea de los Méndez, al lado de la antena. Lo tomás y te sentís como en el 50: +25 de vida máxima.'],
  ['radio', 'casa', -3.1, 2.6, 'La radio de los Méndez', 'Debajo de la cama, una radio a pilas: "...el furgón del Flaco sigue en el portón norte... llave en la seccional, nafta en el Tornillo, salvoconducto en la escuela...". Las piezas quedan en el mapa.'],
  ['plata', 'comisaria', 4.6, 3.6, 'El facón de plata', 'En la celda del fondo, envuelto en un poncho: un facón con cabo de plata. Nueva apariencia de arma: "Plata del Cerro".'],
  ['cuidacoches', 'boliche', 4.2, -2.6, 'El chaleco del cuidacoches', 'En el baño del boliche, el chaleco flúo del cuidacoches de la esquina. Para las balas no sé, para las mordidas sí: blindaje lleno.']
];
export const PIEZAS = { llave: 'la llave del furgón', nafta: 'el bidón de nafta', carta: 'el salvoconducto' };

const _v = new THREE.Vector3();
function marco(L) { return marcoXZ(L.x, L.z, L.ry, PISO); }
function pint(g, hex, k = 1) { g = g.index ? g.toNonIndexed() : g; const c = new THREE.Color(hex).multiplyScalar(k), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; }
export function unir(gs) {
  if (!gs.length) return new THREE.BufferGeometry();
  let n = 0; for (const g of gs) n += g.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), Cc = new Float32Array(n * 3); let o = 0;
  for (const g of gs) { P.set(g.attributes.position.array, o * 3); if (g.attributes.normal) N.set(g.attributes.normal.array, o * 3); Cc.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); r.computeBoundingSphere(); return r;
}
const caja = (w, h, d, x, y, z, hex, k) => pint(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), hex, k);
const MUEBLE = { estante: [2.4, 2.0, 0.5, 0x8a6a4a], heladera: [0.9, 1.9, 0.8, 0xdadada], mostrador: [2.6, 1.05, 0.7, 0x6a4a30], cama: [1.4, 0.55, 2.0, 0x8a3a3a], ropero: [1.4, 2.1, 0.6, 0x5a3a24], mesa: [1.2, 0.78, 0.8, 0x7a5a3a],
  locker: [0.9, 1.9, 0.5, 0x5a6a7a], escritorio: [1.8, 0.8, 0.9, 0x4a3a2a], armero: [0.6, 1.9, 1.6, 0x3a4a3a], cajon: [1.0, 0.7, 0.7, 0x7a6a4a], barra: [2.4, 1.1, 0.7, 0x4a2418] };

export function crearMVD(scene) {
  const col = [], halos = [], interiores = [], lamparas = [], cosas = [], puertas = [];
  const matV = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  // v11.1: textura de detalle en coordenadas de mundo (revoque, mugre al pie de las paredes, baldosas en las veredas). Sin UV, sin draw calls extra
  const cvD = document.createElement('canvas'); cvD.width = cvD.height = 256; { const g = cvD.getContext('2d'); const im = g.createImageData(256, 256); let s = 7;
    const rr = () => (s = (s * 16807) % 2147483647) / 2147483647; const v = new Float32Array(256 * 256);
    for (const [cel, amp] of [[32, 0.5], [16, 0.28], [4, 0.22]]) { const n = 256 / cel, gr = []; for (let i = 0; i <= n; i++) { gr[i] = []; for (let j = 0; j <= n; j++) gr[i][j] = rr(); } for (let i = 0; i <= n; i++) { gr[i][n] = gr[i][0]; gr[n] = gr[0]; }
      for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const fx = x / cel, fy = y / cel, i = fx | 0, j = fy | 0, u = fx - i, w = fy - j, su = u * u * (3 - 2 * u), sw = w * w * (3 - 2 * w);
        v[y * 256 + x] += amp * ((gr[i][j] * (1 - su) + gr[i + 1][j] * su) * (1 - sw) + (gr[i][j + 1] * (1 - su) + gr[i + 1][j + 1] * su) * sw); } }
    for (let k = 0; k < v.length; k++) { const c = Math.max(0, Math.min(255, v[k] * 255)); im.data[k * 4] = im.data[k * 4 + 1] = im.data[k * 4 + 2] = c; im.data[k * 4 + 3] = 255; } g.putImageData(im, 0, 0); }
  const texD = new THREE.CanvasTexture(cvD); texD.wrapS = texD.wrapT = THREE.RepeatWrapping; texD.anisotropy = 4;
  matV.onBeforeCompile = sh => {
    sh.uniforms.detalle = { value: texD };
    sh.vertexShader = 'varying vec3 vWp; varying vec3 vWn;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz; vWn = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = 'uniform sampler2D detalle; varying vec3 vWp; varying vec3 vWn;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { bool arriba = vWn.y > 0.5; vec2 uvD = arriba ? vWp.xz * 0.21 : vec2(vWp.x + vWp.z, vWp.y) * 0.27;
        float d = texture2D(detalle, uvD).r; diffuseColor.rgb *= 0.74 + 0.5 * d;
        if (!arriba && vWn.y > -0.5) { float pie = smoothstep(1.2, 2.5, vWp.y); diffuseColor.rgb *= mix(0.62, 1.0, pie); diffuseColor.rgb *= 1.0 + 0.07 * smoothstep(6.0, 12.0, vWp.y); }
        if (arriba && abs(vWp.y - 1.27) < 0.006) { vec2 b = vWp.xz * 2.6; vec2 f = fract(b); float j = step(0.07, f.x) * step(0.07, f.y);
          float h = fract(sin(dot(floor(b), vec2(12.9898, 78.233))) * 43758.5453); diffuseColor.rgb *= mix(0.62, 0.92 + 0.16 * h, j); }
        if (arriba && abs(vWp.y - 1.24) < 0.006) { float m = texture2D(detalle, vWp.xz * 0.045).r; diffuseColor.rgb *= 0.8 + 0.35 * m; } }`);
  };
  matV.customProgramCacheKey = () => 'mvdDetalle';
  const matLuz = new THREE.MeshBasicMaterial({ vertexColors: true });
  const matI = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, emissive: 0x2a2014, emissiveIntensity: 1 });
  const mvdG = new THREE.Group(); mvdG.name = 'mvd-barrio'; scene.add(mvdG);
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 64 * 32; const g2 = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const pintarCarteles = () => LOCALES.forEach((L, k) => { const y = k * 64; g2.fillStyle = '#' + new THREE.Color(L.toldo).getHexString(); g2.fillRect(0, y, 1024, 64); g2.strokeStyle = '#f2ead8'; g2.lineWidth = 4; g2.strokeRect(4, y + 4, 1016, 56); g2.fillStyle = '#f8f0dc'; g2.font = 'bold 36px Bangers, Impact, sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText(L.nombre, 512, y + 34, 990); tex.needsUpdate = true; });
  const extra = [];
  const pintarExtra = () => extra.forEach(([txt, fondo, tinta], k) => { const y = (LOCALES.length + k) * 64; g2.fillStyle = fondo; g2.fillRect(0, y, 1024, 64); g2.strokeStyle = tinta; g2.globalAlpha = 0.5; g2.lineWidth = 3; g2.strokeRect(5, y + 5, 1014, 54); g2.globalAlpha = 1; g2.fillStyle = tinta; g2.font = 'bold 36px Bangers, Impact, sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText(txt, 512, y + 34, 990); tex.needsUpdate = true; });
  const pintarTodo = () => { pintarCarteles(); pintarExtra(); };
  const cartelExtra = (txt, fondo, tinta, w, h, x, y, z, ry, M) => { let k = extra.findIndex(e => e[0] === txt); if (k < 0) { if (LOCALES.length + extra.length >= 32) return; extra.push([txt, fondo, tinta]); k = extra.length - 1; }
    const fila = LOCALES.length + k, cg = new THREE.PlaneGeometry(w, h).rotateY(ry); const uv = cg.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setY(q, 1 - (fila + 1 - uv.getY(q)) / 32); uv.needsUpdate = true;
    cg.translate(x, y, z); cartelGeos.push(cg.applyMatrix4(M)); };
  pintarCarteles(); if (document.fonts) document.fonts.load('36px Bangers').then(() => pintarTodo()).catch(() => {});
  const cartelGeos = [];
  const muro = (M, x0, z0, x1, z1, top = PISO + ALTO) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / 0.5));
    for (let k = 0; k <= n; k++) { _v.set(x0 + (x1 - x0) * k / n, 0, z0 + (z1 - z0) * k / n).applyMatrix4(M); col.push({ x: _v.x, z: _v.z, r: 0.3, rb: 0.3, top, mvd: true }); }
  };
  const bloque = (M, x, z, w, d, top) => {
    const nx = Math.max(1, Math.round(w / 0.7)), nz = Math.max(1, Math.round(d / 0.7)), r = Math.max(w / nx, d / nz) * 0.62;
    for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { _v.set(x - w / 2 + (a + 0.5) * w / nx, 0, z - d / 2 + (b + 0.5) * d / nz).applyMatrix4(M); col.push({ x: _v.x, z: _v.z, r, rb: r, top: PISO + top, mvd: true }); }
  };
  const aW = (M, x, z, out = new THREE.Vector3()) => out.set(x, 0, z).applyMatrix4(M);

  const calle = [], gente = [], fuegos = [], edif = {}, faroles = [];
  const barrio = crearBarrio({ geo: calle, edif, bloque, farol: (x, y, z) => faroles.push([x, y, z]), halo: (x, y, z) => halos.push(new THREE.Vector3(x, y, z), 1), fuego: (x, y, z) => fuegos.push(new THREE.Vector3(x, y, z)), cartel: (t, f, ti, w2, h2, x, y, z, ry, M) => cartelExtra(t, f, ti, w2, h2, x, y, z, ry, M), luz: lamparas });

  LOCALES.forEach((L, k) => {
    const M = marco(L); L.M = M; L.Mi = M.clone().invert(); const w = L.w, p = L.p, hw = w / 2, hp = p / 2, puerta = L.abierta ? w - 1 : 1.7, ph = 2.4;
    const sh = [], it = [];
    if (L.abierta) {
      sh.push(caja(w, 0.12, p, 0, 2.6, 0, 0x6a7a88), caja(w, 2.2, 0.08, 0, 0.3, hp - 0.05, 0x9ab4c8, 0.8), caja(0.1, 2.6, 0.1, -hw + 0.1, 0, -hp + 0.1, 0x5a5a5a), caja(0.1, 2.6, 0.1, hw - 0.1, 0, -hp + 0.1, 0x5a5a5a), caja(w * 0.7, 0.45, 0.4, 0, 0, hp - 0.4, 0x4a4a4a));
      muro(M, -hw, hp, hw, hp, PISO + 2.2); bloque(M, 0, hp - 0.4, w * 0.7, 0.4, 0.45);
      L.ent = aW(M, 0, -hp - 0.6); L.centro = aW(M, 0, 0);
      amueblar(L, { it, luz: [], bloque() {}, muro() {}, cartel: (t, f, ti, w2, h2, x, y, z, ry) => cartelExtra(t, f, ti, w2, h2, x, y, z, ry, M), halo() {} });
    } else {
      sh.push(caja(w, 0.06, p, 0, -0.04, 0, 0x4a4440));
      sh.push(caja(w, 0.25, p + 0.3, 0, ALTO, 0.15, L.color, 0.8));
      sh.push(caja(w, ALTO, GR, 0, 0, hp, L.color, 0.9), caja(GR, ALTO, p, -hw, 0, 0, L.color, 0.85), caja(GR, ALTO, p, hw, 0, 0, L.color, 0.85));
      const lado = (w - puerta) / 2;
      sh.push(caja(lado, ALTO, GR, -hw + lado / 2, 0, -hp, L.color), caja(lado, ALTO, GR, hw - lado / 2, 0, -hp, L.color), caja(puerta, ALTO - ph, GR, 0, ph, -hp, L.color));
      sh.push(caja(w + 0.6, 0.12, 1.2, 0, ph + 0.35, -hp - 0.6, L.toldo));
      if (lado > 1.6) for (const s of [-1, 1]) sh.push(caja(lado - 0.9, 1.2, 0.06, s * (hw - lado / 2), 0.9, -hp - 0.14, 0x16222e));
      sh.push(caja(puerta + 0.2, 0.08, 0.3, 0, ph, -hp - 0.05, 0x2a2420));
      // v12: piso, paredes por dentro, cielorraso y desgaste propios de cada local (acabados.js); si no tiene, el damero de antes
      if (!acabar(L, it, { alto: ALTO, grosor: GR, puerta })) {
        for (let a = 0; a < Math.ceil(w); a++) for (let b = 0; b < Math.ceil(p); b++) if ((a + b) % 2) it.push(caja(Math.min(1, w - a), 0.01, Math.min(1, p - b), -hw + a + 0.5, 0.02, -hp + b + 0.5, 0x8a8478));
        it.push(caja(w - 0.5, 0.18, 0.04, 0, 0, hp - 0.15, 0x2a2420), caja(0.04, 0.18, p - 0.5, -hw + 0.15, 0, 0, 0x2a2420), caja(0.04, 0.18, p - 0.5, hw - 0.15, 0, 0, 0x2a2420));
      }
      muro(M, -hw, hp, hw, hp); muro(M, -hw, -hp, -hw, hp); muro(M, hw, -hp, hw, hp);
      muro(M, -hw, -hp, -hw + lado - 0.15, -hp); muro(M, hw - lado + 0.15, -hp, hw, -hp);
      L.ent = aW(M, 0, -hp - 1.0); L.adentro = aW(M, 0, -hp + 1.2); L.centro = aW(M, 0, 0);
      { const luz = []; amueblar(L, { it, luz, bloque: (x, z, w2, d2, top) => bloque(M, x, z, w2, d2, top), muro: (a, b, c, d2) => muro(M, a, b, c, d2), cartel: (t, f, ti, w2, h2, x, y, z, ry) => cartelExtra(t, f, ti, w2, h2, x, y, z, ry, M), halo: (x, y, z) => halos.push(new THREE.Vector3(x, y, z).applyMatrix4(M), 0) }); for (const g of luz) lamparas.push(g.applyMatrix4(M)); }
      if (L.id === 'comisaria') { for (let q = 0; q < 3; q++) it.push(caja(0.05, 2.4, 0.05, 3.1 + q * 0.45, 0, 2.6, 0x6a6a70)); it.push(caja(2.4, 0.5, 0.8, 4.6 - 0.6, 0, 3.8, 0x5a5a5a)); muro(M, 3.0, 2.6, 4.0, 2.6, PISO + 2.4); it.push(caja(0.6, 1.0, 0.6, -1.6, 0, -1.4, 0x3a3a3a)); }
      if (L.id === 'boliche') { it.push(caja(0.5, 0.75, 0.5, -0.6, 0, 0.6, 0x5a2a18), caja(0.5, 0.75, 0.5, 1.0, 0, 0.8, 0x5a2a18)); it.push(caja(0.08, ALTO, 0.8, 3.0, 0, -2.0, 0x4a2418)); muro(M, 3.0, -1.6, 3.0, -2.4); }
      if (L.id === 'casa') { it.push(caja(0.08, ALTO, 3.0, 1.0, 0, hp - 1.5, L.color, 0.7)); muro(M, 1.0, hp - 3.0, 1.0, hp); it.push(caja(1.8, 0.8, 0.8, -2.6, 0, -2.4, 0x3a5a7a)); bloque(M, -2.6, -2.4, 1.8, 0.8, 0.8); }
      if (L.cerrado) {
        const dg = caja(puerta - 0.05, ph, 0.1, 0, 0, -hp, 0x4a3a28);
        const mP = new THREE.Mesh(dg.applyMatrix4(M), matV); mvdG.add(mP);
        const pta = aW(M, 0, -hp);
        puertas.push({ id: L.id, L, mesh: mP, abierto: false, tipo: L.cerrado, p: aW(M, 0, -hp - 0.55), y: PISO + 1.2, cx: pta.x, cz: pta.z, r: 1.05 });
      }
    }
    { const cg = new THREE.PlaneGeometry(Math.min(w, 9), 0.7).rotateY(Math.PI); const uv = cg.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setY(q, 1 - (k + 1 - uv.getY(q)) / 32); uv.needsUpdate = true;
      cg.translate(0, L.abierta ? 3.0 : ph + 0.85, -hp - (L.abierta ? 0.06 : 0.17)); cartelGeos.push(cg.applyMatrix4(M)); }
    // cáscara a la manzana más cercana
    const mid = (barrio.manzanas.find(m => L.centro.x >= m.x0 && L.centro.x <= m.x1 && L.centro.z >= m.z0 && L.centro.z <= m.z1) || barrio.manzanas[0]).id;
    (edif[mid] || (edif[mid] = [])).push(...sh.map(gg => gg.applyMatrix4(M)));
    if (it.length) { const mI = new THREE.Mesh(unir(it.map(gg => gg.applyMatrix4(M))), matI); mvdG.add(mI); interiores.push({ m: mI, L }); }
    L.muebles = [];
  });

  // v13: el refugio en el garaje del Pocho (piezas por nivel colgadas de la malla del interior: se apagan con él)
  const LG = LOCALES.find(l => l.id === 'garaje'), refugio = crearRefugio(LG.M, matI, unir, interiores.find(I => I.L === LG).m);
  for (const [k, w, d, top] of [['catre', 0.8, 1.95, 0.45], ['banco', 0.8, 2.2, 0.95], ['radio', 1.1, 0.55, 0.8], ['huerta', 1.1, 1.4, 0.4]]) bloque(LG.M, PUESTOS[k].x, PUESTOS[k].z, w, d, top);
  for (const k in PUESTOS) cosas.push({ id: 'r-' + k, tipo: 'refugio', r: k, L: LG, p: aW(LG.M, PUESTOS[k].f[0], PUESTOS[k].f[1]), y: PISO + 0.9, abierto: false });

  const geoMueble = [];
  C.forEach(([lid, x, z, tipo, botin, dueno], q) => {
    const L = LOCALES.find(l => l.id === lid), [w, h, d, hex] = MUEBLE[tipo];
    if (!L) return;
    geoMueble.push(caja(w, h, d, x, 0, z, hex).applyMatrix4(L.M)); bloque(L.M, x, z, w, d, h);
    const frente = aW(L.M, x, z - d / 2 - 0.55); cosas.push({ id: 'c' + q, tipo: 'cont', mueble: tipo, botin, dueno, L, p: frente, y: PISO + Math.min(h, 1.2), abierto: false });
  });

  // v13: el cajón rojo de bengalas de la Aduana (la historia del helicóptero), delante de los cajones del depósito
  { const L = LOCALES.find(l => l.id === 'deposito'), x = -5, z = -1.3; geoMueble.push(caja(1.0, 0.55, 0.62, x, 0, z, 0xb8261a), caja(1.02, 0.06, 0.64, x, 0.55, z, 0x8a1a12), caja(0.5, 0.12, 0.01, x, 0.25, z - 0.315, 0xf2e8d0)); bloque(L.M, x, z, 1.0, 0.62, 0.6);
    cosas.push({ id: 'bengalas13', tipo: 'cont', mueble: 'el cajón de bengalas', botin: 'bengala', L, p: aW(L.M, x, z - 0.31 - 0.55), y: PISO + 0.6, abierto: false }); }
  const comerciantes = crearCalle({ geo: calle, luz: lamparas, gente, bloque, halo: (x, y, z) => halos.push(new THREE.Vector3(x, y, z), 1), fuego: (x, y, z) => fuegos.push(new THREE.Vector3(x, y, z)), cartel: (t, f, ti, w2, h2, x, y, z, ry, M) => cartelExtra(t, f, ti, w2, h2, x, y, z, ry, M), marco: marcoXZ });
  const mC = new THREE.Mesh(unir(calle), matV); mvdG.add(mC);
  pintarExtra();

  const nH = halos.length / 2 + fuegos.length, gH = new THREE.BufferGeometry(), hP = new Float32Array(nH * 3), hC = new Float32Array(nH * 3);
  { let k = 0; for (let q = 0; q < halos.length; q += 2) { const v = halos[q], c = halos[q + 1] ? [0.9, 0.7, 0.4] : [0.55, 0.45, 0.3]; hP.set([v.x, v.y, v.z], k * 3); hC.set(c, k * 3); k++; } for (const v of fuegos) { hP.set([v.x, v.y, v.z], k * 3); hC.set([1, 0.45, 0.12], k * 3); k++; } }
  gH.setAttribute('position', new THREE.BufferAttribute(hP, 3)); gH.setAttribute('color', new THREE.BufferAttribute(hC, 3));
  const cvH = document.createElement('canvas'); cvH.width = cvH.height = 64; { const gh = cvH.getContext('2d'), gr = gh.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); gh.fillStyle = gr; gh.fillRect(0, 0, 64, 64); }
  const matHalo = new THREE.PointsMaterial({ size: 2.4, map: new THREE.CanvasTexture(cvH), vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
  const mHalos = new THREE.Points(gH, matHalo); mvdG.add(mHalos);

  const manzanaM = [];
  for (const Mz of barrio.manzanas) {
    const gs = edif[Mz.id]; if (!gs || !gs.length) continue;
    const m = new THREE.Mesh(unir(gs), matV); m.geometry.computeBoundingSphere(); mvdG.add(m);
    manzanaM.push({ m, M: Mz });
  }
  { const mM = new THREE.Mesh(unir(geoMueble), matV); mvdG.add(mM); interiores.push({ m: mM, L: null, todos: true }); }
  const luces13 = [mHalos]; // v13: lo que se apaga en el apagón
  if (lamparas.length) { const mLuz = new THREE.Mesh(unir(lamparas), matLuz); mvdG.add(mLuz); luces13.push(mLuz); }
  const cartelMat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
  if (cartelGeos.length) { const gg = new THREE.BufferGeometry(); const cns = cartelGeos.map(c => c.index ? c.toNonIndexed() : c); let n = 0; for (const c of cns) n += c.attributes.position.count; const P = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0; for (const cn of cns) { P.set(cn.attributes.position.array, o * 3); U.set(cn.attributes.uv.array, o * 2); o += cn.attributes.position.count; } gg.setAttribute('position', new THREE.BufferAttribute(P, 3)); gg.setAttribute('uv', new THREE.BufferAttribute(U, 2)); mvdG.add(new THREE.Mesh(gg, cartelMat)); }

  const lugar = (donde, x, z) => {
    if (donde.startsWith('@')) { const [a, b] = donde.slice(1).split(',').map(Number); return new THREE.Vector3(wx(a), 0, wz(b)); }
    const L = LOCALES.find(l => l.id === donde); return aW(L.M, x, z);
  };
  NOTAS.forEach(([donde, x, z], q) => { const p = lugar(donde, x, z); cosas.push({ id: 'n' + q, tipo: 'nota', n: q, p, L: LOCALES.find(l => l.id === donde && Math.abs(x) < l.w / 2 && Math.abs(z) < l.p / 2), y: PISO + (donde.startsWith('@') ? 0.5 : 0.95), abierto: false }); });
  SECRETOS.forEach(([id, donde, x, z], q) => { const p = lugar(donde, x, z); cosas.push({ id: 's' + id, tipo: 'secreto', s: id, n: q, p, L: LOCALES.find(l => l.id === donde && Math.abs(x) < l.w / 2 && Math.abs(z) < l.p / 2), y: (donde.startsWith('@') ? PISO + 0.8 : PISO) + 0.3, abierto: false }); });
  for (const c of cosas) if ((c.tipo === 'nota' || c.tipo === 'secreto') && !c.L) { const yp = pisoBarrio(c.p.x, c.p.z, barrio.pisos, barrio.rampas, PISO, 99); c.yPiso = yp; if (yp > PISO + 1) c.y += yp - PISO; }
  const bote = { id: 'bote', tipo: 'bote', p: new THREE.Vector3(barrio.escape.x, 0, barrio.escape.z - 3.2), y: PISO + 1.4, abierto: false }; cosas.push(bote);
  cosas.push({ id: 'pasajeA', tipo: 'pasaje', dest: 'B', p: new THREE.Vector3(barrio.pasaje.x, 0, barrio.pasaje.z), y: PISO + 1.6, abierto: false }); // v14: al Puerto
  for (const C of comerciantes) cosas.push({ id: 'm' + C.id, tipo: 'npc', npc: C, p: C.p, y: PISO + 1.9, abierto: false });
  for (const Q of MISIONES) { const [donde, x, z] = Q.donde; const p = lugar(donde, x, z); const L = donde.startsWith('@') ? null : LOCALES.find(l => l.id === donde);
    cosas.push({ id: Q.id, tipo: 'mision', m: Q, L, p, y: PISO + 0.2, abierto: false, visible: false }); }
  cosas.push({ id: 'alijo1', tipo: 'cont', mueble: 'el alijo de la plaza', botin: 'alijo', p: new THREE.Vector3(wx(-12), 0, wz(10.9)), y: PISO + 0.5, abierto: false, visible: false });
  { const P = marcoXZ(PUESTO15.x, PUESTO15.z, PUESTO15.ry), f = new THREE.Vector3(0, 0, 0.9 - 0.35 - 0.6).applyMatrix4(P); // v15 · el cajón del puesto del Ejército (Plaza Cagancha)
    cosas.push({ id: 'ejercito15', tipo: 'cont', mueble: 'el cajón del Ejército', botin: 'arma:fal', p: f, y: PISO + 0.7, abierto: false });
    const b = new THREE.Vector3(1.6, 0, 0.7 - 1.0).applyMatrix4(P); cosas.push({ id: 'ejercito15b', tipo: 'cont', mueble: 'el botiquín de campaña', botin: 'botiquin', p: b, y: PISO + 0.6, abierto: false }); }
  cosas.push({ id: 'alijo2', tipo: 'cont', mueble: 'la valija del contrabandista', botin: 'alijo', p: new THREE.Vector3(wx(34.4), 0, wz(24.2)), y: PISO + 0.6, abierto: false });
  const n15 = cosas.filter(c => c.id.startsWith('ejercito15') || (c.L && c.L.id === 'confiteria')).length; // v15: lo nuevo no corre los id de la v14 (partidas guardadas)
  for (const A of barrio.autosAlarma) cosas.push({ id: 'alarma' + (cosas.length - n15), tipo: 'alarma', p: A.p, y: PISO + 1, abierto: false });
  for (const P of puertas) cosas.push({ id: 'puerta-' + P.id, tipo: 'puerta', puerta: P, p: P.p, y: P.y, abierto: false, L: P.L });

  // v11.1: plátanos en las veredas (mergeados, una sola malla) y conos de luz sodio con charco en el piso (una malla aditiva)
  { const arb = [], evitar = [];
    for (const c of cosas) evitar.push([c.p.x, c.p.z, 3.2]);
    for (const L of LOCALES) evitar.push([L.ent.x, L.ent.z, 4.2]);
    evitar.push([barrio.spawn.x, barrio.spawn.z, 3]);
    let sa = 99; const ra = () => (sa = (sa * 16807) % 2147483647) / 2147483647;
    for (const [x, z] of candidatosArboles()) {
      if (evitar.some(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 < r * r)) continue;
      if (col.some(c => (c.x - x) ** 2 + (c.z - z) ** 2 < (c.r + (c.top > PISO + 4.5 ? 0.25 : 0.8)) ** 2)) continue;
      const h = 3.0 + ra() * 0.8, M = new THREE.Matrix4().makeRotationY(ra() * 6.28).setPosition(x, PISO + 0.07, z);
      arb.push(pint(new THREE.CylinderGeometry(0.13, 0.2, h, 6).translate(0, h / 2, 0), 0x6a5a44).applyMatrix4(M));
      arb.push(pint(new THREE.CylinderGeometry(0.05, 0.09, 1.4, 4).rotateZ(0.7).translate(0.45, h - 0.2, 0), 0x5a4a38).applyMatrix4(M));
      for (let k = 0; k < 5; k++) { const r = 0.95 + ra() * 0.6, a = k * 1.7 + ra(), d = k ? 0.9 : 0;
        arb.push(pint(new THREE.IcosahedronGeometry(r, 0).scale(1, 0.75, 1).translate(Math.cos(a) * d, h + 0.5 + ra() * 0.9, Math.sin(a) * d), [0x4a6a2c, 0x5a7a34, 0x3e5e26, 0x6a7a30][(ra() * 4) | 0], 0.85 + ra() * 0.3).applyMatrix4(M)); }
      col.push({ x, z, r: 0.28, rb: 0.28, top: PISO + h, mvd: true });
    }
    if (arb.length) mvdG.add(new THREE.Mesh(unir(arb), matV));
  }
  const matCono = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  { const gs = [];
    for (const [x, y, z] of faroles) {
      const hc = y - PISO - 0.1, cono = new THREE.CylinderGeometry(0.2, 1.7, hc, 10, 1, true).translate(x, PISO + 0.1 + hc / 2, z).toNonIndexed();
      const pc = cono.attributes.position, cc = new Float32Array(pc.count * 3);
      for (let i = 0; i < pc.count; i++) { const k = (pc.getY(i) - PISO) / hc, a = 0.025 + 0.09 * k; cc[i * 3] = a; cc[i * 3 + 1] = a * 0.62; cc[i * 3 + 2] = a * 0.25; }
      cono.setAttribute('color', new THREE.BufferAttribute(cc, 3)); cono.deleteAttribute('uv'); gs.push(cono);
      const piso = new THREE.CircleGeometry(2.9, 16).rotateX(-Math.PI / 2).translate(x, PISO + 0.095, z).toNonIndexed();
      const pp = piso.attributes.position, pcC = new Float32Array(pp.count * 3);
      for (let i = 0; i < pp.count; i++) { const d = Math.hypot(pp.getX(i) - x, pp.getZ(i) - z) / 2.9, a = 0.34 * (1 - d) * (1 - d); pcC[i * 3] = a; pcC[i * 3 + 1] = a * 0.6; pcC[i * 3 + 2] = a * 0.24; }
      piso.setAttribute('color', new THREE.BufferAttribute(pcC, 3)); piso.deleteAttribute('uv'); gs.push(piso);
    }
    if (gs.length) { const m = new THREE.Mesh(unir(gs.map(g => { if (!g.attributes.normal) g.computeVertexNormals(); return g; })), matCono); m.renderOrder = 3; mvdG.add(m); luces13.push(m); }
  }

  // marcas
  const nM = 104, gM = new THREE.BufferGeometry(), pM = new Float32Array(nM * 3), cM = new Float32Array(nM * 3);
  gM.setAttribute('position', new THREE.BufferAttribute(pM, 3)); gM.setAttribute('color', new THREE.BufferAttribute(cM, 3));
  const matMarcas = new THREE.PointsMaterial({ size: 0.35, vertexColors: true, depthWrite: false, transparent: true, opacity: 0.9 }), marcas = new THREE.Points(gM, matMarcas); mvdG.add(marcas);
  const geoPapel = new THREE.BoxGeometry(0.22, 0.04, 0.3), matPapel = new THREE.MeshBasicMaterial({ color: 0xf2ead8 }), papel = new THREE.InstancedMesh(geoPapel, matPapel, 24);
  papel.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mvdG.add(papel);
  const _im = new THREE.Matrix4();
  function refrescar(t = 0) {
    let k = 0;
    for (const c of cosas) {
      if (c.abierto && c.tipo !== 'bote' && c.tipo !== 'npc') continue;
      if (c.visible === false) continue;
      if (c.tipo === 'puerta' && c.puerta.abierto) continue;
      if (c.tipo === 'npc') continue; // v12: la gente se ve sola, sin luz flotante encima
      pM[k * 3] = c.p.x; pM[k * 3 + 1] = (c.y || PISO + 1.2) + 0.15 + Math.sin(t * 3 + k) * 0.04; pM[k * 3 + 2] = c.p.z;
      const colr = c.tipo === 'npc' ? [0.25, 0.85, 1] : c.tipo === 'mision' ? [1, 1, 1] : c.tipo === 'bote' ? [1, 0.3, 0.15] : c.tipo === 'puerta' ? [0.9, 0.7, 0.2] : c.tipo === 'alarma' ? [1, 0.4, 0.1] : c.tipo === 'refugio' ? [0.45, 1, 0.55] : [1, 0.85, 0.3];
      cM.set(colr, k * 3); k++; if (k >= nM) break;
    }
    for (let i = k; i < nM; i++) pM[i * 3 + 1] = -99;
    gM.attributes.position.needsUpdate = true; gM.attributes.color.needsUpdate = true;
    let pk = 0;
    for (const c of cosas) if (c.tipo === 'nota' && !c.abierto && pk < 24) { _im.makeTranslation(c.p.x, c.y, c.p.z); papel.setMatrixAt(pk++, _im); }
    for (let i = pk; i < 24; i++) { _im.makeTranslation(0, -99, 0); papel.setMatrixAt(i, _im); }
    papel.count = 24; papel.instanceMatrix.needsUpdate = true;
  }
  refrescar();

  const B = barrio.bounds;
  const api = {
    mats: { matV, matI, matLuz, matCono, matHalo, cartelMat, matMarcas, geoPapel, matPapel }, piezas: piezasMueble,
    // v14: al cruzar al Puerto el barrio suelta sus buffers de la GPU (se vuelven a subir solos al volver)
    liberarGPU() { mvdG.traverse(o => { if (o.geometry && o.geometry !== geoPapel) o.geometry.dispose(); }); }, // v14: el Puerto usa los mismos materiales (mismos programas, sin compilar nada nuevo)
    colisiones: col, cosas, refugio, apagon(on) { for (const m of luces13) m.visible = !on; }, locales: LOCALES, bote, comerciantes, puertas, barrio, aMundo: (x, z) => new THREE.Vector3(wx(x), 0, wz(z)), aLocal: (id, x, z) => { const L = LOCALES.find(l => l.id === id); return L ? { p: aW(L.M, x, z), L } : null; },
    spawn: barrio.spawn, zombis: barrio.zombis, refuerzos: barrio.refuerzos,
    pisoEn(x, z, cy) { return pisoBarrio(x, z, barrio.pisos, barrio.rampas, PISO, cy); },
    sueloEn(x, z, cy) {
      const OFF = 0.014;
      const L = api.adentroDe(x, z);
      if (L && (cy === undefined || cy < PISO + 2.2)) return PISO + 0.03 + OFF; // baldosas del interior
      return pisoBarrio(x, z, barrio.pisos, barrio.rampas, sueloCalle(x, z), cy) + OFF;
    },
    enBarrio(x, z) { return x >= B.x0 && x <= B.x1 && z >= B.z0 && z <= B.z1; },
    zona(x, z) { return zonaEn(x, z, barrio.zonas); },
    choca(x, z, r = 0.45) { for (const P of puertas) { if (P.abierto) continue; const dx = x - P.cx, dz = z - P.cz; if (dx * dx + dz * dz < (P.r + r) * (P.r + r)) return true; } return false; },
    abrirPuerta(id) { const P = puertas.find(q => q.id === id); if (!P || P.abierto) return false; P.abierto = true; if (P.mesh) P.mesh.visible = false; const c = cosas.find(q => q.tipo === 'puerta' && q.puerta === P); if (c) c.abierto = true; refrescar(); return true; },
    setActivo(a) { mvdG.visible = a; marcas.visible = papel.visible = a; },
    adentroDe(x, z) { for (const L of LOCALES) { if (L.abierta) continue; _v.set(x, 0, z).applyMatrix4(L.Mi); if (Math.abs(_v.x) < L.w / 2 && Math.abs(_v.z) < L.p / 2) return L; } return null; },
    cercana(x, z, r = 1.7, cy) { let mejor = null, md = r * r; for (const c of cosas) { if (c.yPiso !== undefined && cy !== undefined && Math.abs(cy - c.yPiso) > 1.6) continue; if (c.L && c.yPiso === undefined && cy !== undefined && cy > PISO + 2) continue; if (c.abierto && c.tipo !== 'bote' && c.tipo !== 'npc') continue; if (c.visible === false) continue; if (c.tipo === 'puerta' && c.puerta.abierto) continue; if (c.L && !c.L.abierta && api.adentroDe(x, z) !== c.L && c.tipo !== 'puerta') continue; const d = ((c.p.x - x) ** 2 + (c.p.z - z) ** 2) * (c.tipo === 'npc' ? 0.45 : 1); if (d < md) { md = d; mejor = c; } } return mejor; }, // v12: la gente tiene prioridad sobre un mueble al lado
    refrescar,
    update(t, dt, jx, jz, noche) {
      if (!mvdG.visible) return;
      for (const I of interiores) { if (I.todos) continue; const c = I.L.centro; I.m.visible = (c.x - jx) ** 2 + (c.z - jz) ** 2 < 36 * 36; } // v12: 36 m (los acabados suman detalle que de más lejos no se ve por la puerta)
      for (const q of manzanaM) {
        const M = q.M, cx = (M.x0 + M.x1) / 2, cz = (M.z0 + M.z1) / 2;
        const dx = Math.max(M.x0 - jx, 0, jx - M.x1), dz = Math.max(M.z0 - jz, 0, jz - M.z1);
        const R = M.lejos || 72; q.m.visible = dx * dx + dz * dz < R * R; // v15: la franja de 18 de Julio se apaga antes (62 m)
      }
      refrescar(t);
      const n = noche ? 1 : 0;
      matHalo.size = (2.15 + n * 1.35) + Math.sin(t * 9) * 0.25 + Math.sin(t * 23) * 0.12;
      matHalo.opacity = 0.62 + n * 0.32;
      matI.emissiveIntensity = 0.75 + n * 0.45;
      matCono.opacity = n ? 1 : 0; matCono.visible = !!n;
    }
  };
  api.setActivo(false);
  return api;
}
