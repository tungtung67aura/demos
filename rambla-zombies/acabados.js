// v12 · Acabados de interiores (Solo en MVD): cada local con su piso, sus paredes y su desgaste.
// En la v11.1 todos los locales tenían el mismo damero gris y la cara interna de la pared era la misma que la de afuera.
// Acá cada uno tiene identidad propia (tablas de madera en la casa y el conventillo, baldosa calcárea en la escuela,
// linóleo en la policlínica y la seccional, cemento con manchas de aceite en el taller y el depósito, damero clásico en
// el almacén y el boliche), revestimiento interior con zócalo o azulejo y moldura, cielorraso, manchas de humedad,
// pintura descascarada y marcas del saqueo. Todo se agrega a la lista 'it' del local (una sola malla por local, que ya
// se apaga sola a más de 55 m), así que no suma llamadas de dibujo.
import * as THREE from 'https://esm.sh/three@0.160.0';

// piso: tipo + colores · pared: arriba, zócalo (alto) y moldura · desgaste: 0 (cuidado) a 1 (destruido)
export const ACABADO = {
  casa:        { piso: ['madera', 0x7a5434, 0x684628], pared: 0xd8c8a6, zocalo: [0x6a4a30, 0.9], moldura: 0x4a3420, desgaste: 0.45 },
  conventillo: { piso: ['madera', 0x5e4432, 0x4c372a], pared: 0xa8b89e, zocalo: [0x5a6a52, 1.2], moldura: 0x3a4436, desgaste: 0.8 },
  escuela:     { piso: ['calcarea', 0xcbb898, 0x8a5a48], pared: 0xece4cc, zocalo: [0x3a6a9a, 1.1], moldura: 0x2a4a6a, desgaste: 0.35 },
  comisaria:   { piso: ['lino', 0x8c8c86, 0x7e7e78], pared: 0xc8ccd0, zocalo: [0x2a3a5a, 1.0], moldura: 0x1c2a40, desgaste: 0.5 },
  deposito:    { piso: ['cemento', 0x6c6a64, 0x5a5852], pared: 0x9a9488, zocalo: [0x6a645a, 0.5], moldura: 0x4a463e, desgaste: 0.7, sinCielo: true },
  almacen:     { piso: ['damero', 0xd8d0c0, 0x3a3836], pared: 0xe8dcc0, zocalo: [0x2e6e44, 1.25, 'azulejo'], moldura: 0x1e4a2e, desgaste: 0.55 },
  kiosco:      { piso: ['damero', 0xe2dccc, 0x8a2a22], pared: 0xf0d890, zocalo: [0xc83a2a, 0.9], moldura: 0x8a2018, desgaste: 0.5 },
  farmacia:    { piso: ['lino', 0xd8dcd6, 0xcdd2cc], pared: 0xf4f4f0, zocalo: [0xd6e6de, 1.5, 'azulejo'], moldura: 0x2a9a5a, desgaste: 0.6 },
  policlinica: { piso: ['lino', 0xb8c4c0, 0xaebab6], pared: 0xdce8e4, zocalo: [0x5a9a8a, 1.2], moldura: 0x3a7a6a, desgaste: 0.75 },
  boliche:     { piso: ['damero', 0xbcac92, 0x2a2420], pared: 0x8a3a2a, zocalo: [0x3a2418, 1.1, 'madera'], moldura: 0x2a180e, desgaste: 0.6 },
  ferreteria:  { piso: ['cemento', 0x7a7468, 0x6a645a], pared: 0xd8c8a0, zocalo: [0x6a5a3a, 1.0], moldura: 0x4a3e28, desgaste: 0.5 },
  garaje:      { piso: ['cemento', 0x5c5a54, 0x4c4a44], pared: 0x8a8478, zocalo: [0x3a3a38, 1.0], moldura: 0x2a2a28, desgaste: 0.65 },
  // v14 · el Puerto
  gallego:     { piso: ['damero', 0xd8ccb4, 0x2a3a2e], pared: 0xe8d8b0, zocalo: [0x2a5a3a, 1.3, 'madera'], moldura: 0x1a3a26, desgaste: 0.55 },
  pescaderia:  { piso: ['calcarea', 0xd8dcd8, 0x4a7a9a], pared: 0xeef4f4, zocalo: [0x6ab0c8, 1.6, 'azulejo'], moldura: 0x2a6a8a, desgaste: 0.6 },
  recuerdos:   { piso: ['madera', 0x8a6040, 0x74502e], pared: 0xf0e0c8, zocalo: [0xa83a2a, 0.9], moldura: 0x6a2418, desgaste: 0.4 },
  aduana:      { piso: ['calcarea', 0xc8bca0, 0x6a3a2a], pared: 0xd8d4c4, zocalo: [0x5a4a3a, 1.2, 'madera'], moldura: 0x3a2e22, desgaste: 0.5 },
  camara:      { piso: ['cemento', 0x9aa0a0, 0x8a9090], pared: 0xd8e0e0, zocalo: [0xb8c4c4, 2.2, 'azulejo'], moldura: 0x8a9898, desgaste: 0.35, sinCielo: true }
};

function pint(g, hex, k = 1) { g = g.index ? g.toNonIndexed() : g; const c = new THREE.Color(hex).multiplyScalar(k), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
// losa horizontal (mira arriba o abajo) y paño vertical (mira hacia nx,nz): 2 triángulos cada uno
const losa = (w, d, x, y, z, hex, k = 1, abajo = false) => pint(new THREE.PlaneGeometry(w, d).rotateX(abajo ? Math.PI / 2 : -Math.PI / 2).translate(x, y, z), hex, k);
const pano = (w, h, x, y, z, ry, hex, k = 1) => pint(new THREE.PlaneGeometry(w, h).rotateY(ry).translate(x, y + h / 2, z), hex, k);
const tira = (w, h, d, x, y, z, hex, k = 1) => pint(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), hex, k);

// it: lista de geometrías del local (coords del local, piso en y=0, puerta en -z) · w, p: ancho y fondo · alto: altura de pared
// grosor: espesor del muro (centrado en el borde) · puerta: ancho del vano · rnd: aleatorio con semilla
export function acabar(L, it, { alto, grosor, puerta }) {
  const A = ACABADO[L.id]; if (!A) return false;
  let sem = 0; for (const ch of L.id) sem = (sem * 31 + ch.charCodeAt(0)) >>> 0; const rnd = () => ((sem = (sem * 1664525 + 1013904223) >>> 0) / 4294967296);
  const w = L.w, p = L.p, hw = w / 2, hp = p / 2, ix = hw - grosor / 2 - 0.012, iz = hp - grosor / 2 - 0.012, y0 = 0.022;
  const R = (a, b) => a + (b - a) * rnd(), var_ = (k0 = 0.93, k1 = 1.06) => R(k0, k1);
  // ---------------- piso
  const [tipo, c1, c2] = A.piso, ew = 2 * ix, ep = 2 * iz;
  if (tipo === 'madera') { // tablas de 18 cm, largos distintos y juntas trabadas, alguna levantada o quemada
    const ancho = 0.18; let fila = 0;
    for (let x = -ix; x < ix - 0.01; x += ancho, fila++) {
      const a = Math.min(ancho - 0.012, ix - x - 0.006); let z = -iz + (fila % 3) * 0.5 - (fila % 3 ? 1.0 : 0);
      while (z < iz - 0.01) { const z0 = Math.max(z, -iz), z1 = Math.min(z + R(1.2, 2.2), iz); if (z1 - z0 > 0.05) it.push(losa(a, z1 - z0 - 0.01, x + a / 2, y0, (z0 + z1) / 2, rnd() < 0.5 ? c1 : c2, var_(0.85, 1.12))); z = z1; }
    }
  } else if (tipo === 'calcarea' || tipo === 'damero') { // baldosas de 40 cm (calcárea con flor al centro y guarda) o damero de 50
    const t = tipo === 'calcarea' ? 0.4 : 0.5; it.push(losa(ew, ep, 0, y0 - 0.001, 0, c1, 0.92));
    for (let a = 0, x = -ix; x < ix - 0.01; x += t, a++) for (let b = 0, z = -iz; z < iz - 0.01; z += t, b++) {
      const sw = Math.min(t, ix - x) - 0.012, sd = Math.min(t, iz - z) - 0.012, cx = x + sw / 2 + 0.006, cz = z + sd / 2 + 0.006;
      const borde = a === 0 || b === 0 || x + t >= ix - 0.01 || z + t >= iz - 0.01;
      if (tipo === 'damero') { if ((a + b) % 2) it.push(losa(sw, sd, cx, y0, cz, c2, var_())); continue; }
      it.push(losa(sw, sd, cx, y0, cz, borde ? c2 : c1, var_(0.9, 1.05)));
      if (!borde && sw > 0.3 && sd > 0.3) { it.push(losa(0.16, 0.16, cx, y0 + 0.001, cz, c2, 0.95)); it.push(losa(0.06, 0.06, cx, y0 + 0.002, cz, 0xe8dcc0)); }
    }
  } else if (tipo === 'lino') { // linóleo en paños de 2 m con costura y una franja guía
    for (let x = -ix; x < ix - 0.01; x += 2) { const a = Math.min(2, ix - x) - 0.01; it.push(losa(a, ep, x + a / 2, y0, 0, rnd() < 0.5 ? c1 : c2, var_(0.96, 1.04))); }
    it.push(losa(0.12, ep * 0.8, -ix * 0.45, y0 + 0.001, 0.2, A.moldura, 0.9));
  } else { // cemento: losas de 2 m con juntas de dilatación y manchas de aceite
    it.push(losa(ew, ep, 0, y0, 0, c1));
    for (let x = -ix + 2; x < ix; x += 2) it.push(losa(0.02, ep, x, y0 + 0.001, 0, 0x2a2826));
    for (let z = -iz + 2; z < iz; z += 2) it.push(losa(ew, 0.02, 0, y0 + 0.001, z, 0x2a2826));
    for (let k = 0; k < 2 + w * 0.3; k++) { const r = R(0.2, 0.7); it.push(pint(new THREE.CircleGeometry(r, 9).rotateX(-Math.PI / 2).scale(1, 1, R(0.5, 1)).translate(R(-ix + r, ix - r), y0 + 0.002 + k * 0.0003, R(-iz + r, iz - r)), k % 2 ? 0x1c1a17 : 0x26231e, 1)); }
  }
  // ---------------- paredes por dentro: revestimiento, zócalo (o azulejo / friso de madera), moldura, humedad y descascarado
  const [cz, hz, estilo] = A.zocalo, lado = (w - puerta) / 2;
  // tramos: [x0, z0, x1, z1, ry] (ry = hacia dónde mira el paño, hacia adentro)
  const tramos = [[-ix, iz, ix, iz, Math.PI], [-ix, -iz, -ix, iz, Math.PI / 2], [ix, iz, ix, -iz, -Math.PI / 2], [-ix, -iz, -ix + lado - 0.125, -iz, 0], [ix - lado + 0.125, -iz, ix, -iz, 0]];
  for (const [x0, z0, x1, z1, ry] of tramos) {
    const largo = Math.hypot(x1 - x0, z1 - z0); if (largo < 0.2) continue; const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    const ux = (x1 - x0) / largo, uz = (z1 - z0) / largo;
    it.push(pano(largo, alto - hz, mx, hz, mz, ry, A.pared, var_(0.94, 1.0)));
    if (estilo === 'azulejo') { // azulejos de 15 cm: fondo + juntas
      it.push(pano(largo, hz, mx, 0, mz, ry, cz));
      const nx = Math.sin(ry) * 0.002, nz = Math.cos(ry) * 0.002;
      for (let y = 0.15; y < hz; y += 0.15) it.push(pano(largo, 0.012, mx + nx, y, mz + nz, ry, 0xf2f2ea, 0.9));
      for (let s = 0.15; s < largo; s += 0.15) it.push(pano(0.012, hz, x0 + ux * s + nx, 0, z0 + uz * s + nz, ry, 0xf2f2ea, 0.9));
    } else if (estilo === 'madera') { // friso de madera en listones verticales
      for (let s = 0; s < largo - 0.01; s += 0.12) { const a = Math.min(0.11, largo - s); it.push(pano(a, hz, x0 + ux * (s + a / 2), 0, z0 + uz * (s + a / 2), ry, cz, var_(0.85, 1.1))); }
    } else it.push(pano(largo, hz, mx, 0, mz, ry, cz, var_(0.95, 1.02)));
    // moldura (con relieve) arriba del zócalo y cornisa contra el techo
    const nx = Math.sin(ry), nz = Math.cos(ry), mw = Math.abs(ux) > 0.5 ? largo : 0.05, md = Math.abs(ux) > 0.5 ? 0.05 : largo;
    it.push(tira(mw, 0.06, md, mx + nx * 0.02, hz - 0.01, mz + nz * 0.02, A.moldura));
    it.push(tira(mw, 0.1, md, mx + nx * 0.03, alto - 0.12, mz + nz * 0.03, A.pared, 0.82));
    // humedad que sube desde el piso y manchas de pintura saltada (según el desgaste del local)
    const n = Math.round(largo * A.desgaste * 0.6);
    for (let k = 0; k < n; k++) {
      const s = R(0.4, largo - 0.4), hh = R(0.3, 0.9), ww = R(0.4, 1.4), off = 0.004 + k * 0.0005;
      it.push(pano(ww, hh, x0 + ux * s + nx * off, hz + 0.03, z0 + uz * s + nz * off, ry, A.pared, R(0.55, 0.72))); // humedad
      if (rnd() < 0.6) { const yy = R(hz + 0.2, alto - 0.6), a2 = R(0.15, 0.5); it.push(pano(a2, a2 * R(0.5, 1.2), x0 + ux * R(0.3, largo - 0.3) + nx * off, yy, z0 + uz * R(0.3, largo - 0.3) + nz * off, ry, 0xb8ac98, R(0.9, 1.05))); } // revoque a la vista
    }
  }
  // ---------------- cielorraso (con mancha de goteras) y el foco pelado si el local está muy roto
  if (!A.sinCielo) {
    it.push(losa(ew, ep, 0, alto - 0.015, 0, A.pared, 0.88, true));
    for (let k = 0; k < Math.round(2 * A.desgaste + 1); k++) it.push(pint(new THREE.CircleGeometry(R(0.3, 0.8), 10).rotateX(Math.PI / 2).translate(R(-ix + 0.8, ix - 0.8), alto - 0.02, R(-iz + 0.8, iz - 0.8)), 0x7a6a50, 0.8));
  }
  // ---------------- saqueo: escombros de revoque y basura contra las paredes
  for (let k = 0; k < Math.round(6 * A.desgaste); k++) {
    const pared = k % 3, s = R(-0.85, 0.85);
    const x = pared === 0 ? s * ix : (pared === 1 ? -ix + 0.25 : ix - 0.25), z = pared === 0 ? iz - 0.25 : s * iz;
    for (let q = 0; q < 4; q++) it.push(tira(R(0.04, 0.12), R(0.02, 0.05), R(0.04, 0.12), x + R(-0.3, 0.3), y0, z + R(-0.3, 0.3), 0xb8ac98, R(0.7, 1)));
  }
  return true;
}
