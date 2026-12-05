// v14 · La Yumbo del Pocho: una 110 de calle (modelo con vertex colors, ruedas y horquilla que se mueven) y su física arcade.
// El modelo mira a -z (como la cámara). La física no sabe nada del juego: recibe valida(x, z, y) y piso(x, z, y) y devuelve choques.
import * as THREE from 'https://esm.sh/three@0.160.0';

function pint(g, hex, k = 1) { g = g.index ? g.toNonIndexed() : g; const c = new THREE.Color(hex).multiplyScalar(k), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; }
function unir(gs) {
  let n = 0; for (const g of gs) n += g.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
  for (const g of gs) { if (!g.attributes.normal) g.computeVertexNormals(); P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); C.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setAttribute('color', new THREE.BufferAttribute(C, 3)); r.computeBoundingSphere(); return r;
}
const caja = (w, h, d, x, y, z, hex, rx = 0, ry = 0, rz = 0) => pint(new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z), hex);
// tubo entre dos puntos
function tubo(a, b, r, hex, seg = 6) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const g = new THREE.CylinderGeometry(r, r, L, seg); g.translate(0, L / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(A.x, A.y, A.z); return pint(g, hex);
}
const ROJO = 0xb0181c, NEGRO = 0x161618, CROMO = 0xc8ccd0, GRIS = 0x5a5e64, ALU = 0x9aa0a6;

function rueda() { // cubierta con dibujo, llanta de rayos, maza y disco/tambor
  const gs = [pint(new THREE.TorusGeometry(0.255, 0.058, 8, 22).rotateY(Math.PI / 2), 0x141414)];
  for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; gs.push(caja(0.1, 0.02, 0.03, 0, Math.sin(a) * 0.31, Math.cos(a) * 0.31, 0x1c1c1c, a)); } // tacos
  gs.push(pint(new THREE.TorusGeometry(0.2, 0.014, 5, 22).rotateY(Math.PI / 2), CROMO));
  gs.push(pint(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 10).rotateZ(Math.PI / 2), ALU));
  gs.push(pint(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 12).rotateZ(Math.PI / 2).translate(0.05, 0, 0), GRIS));
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, s = i % 2 ? 0.04 : -0.04; gs.push(tubo([s, 0, 0], [0, Math.sin(a + 0.25) * 0.2, Math.cos(a + 0.25) * 0.2], 0.0045, CROMO, 3)); }
  return unir(gs);
}

export function crearMoto(scene) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 });
  const g = new THREE.Group(); g.name = 'moto'; const lean = new THREE.Group(); g.add(lean);
  const R0 = 0.31, EJE_T = 0.6, EJE_D = -0.62;
  // cuerpo: cuadro tubular, tanque rojo con franja, asiento, tapas laterales, motor horizontal, caño de escape, guardabarros, parrilla, faro trasero, patente
  const b = [];
  b.push(tubo([0, 0.88, -0.44], [0, 0.42, 0.05], 0.03, ROJO), tubo([0, 0.88, -0.44], [0, 0.78, 0.2], 0.026, ROJO), tubo([0, 0.78, 0.2], [0, 0.82, 0.62], 0.022, ROJO));
  b.push(tubo([0, 0.42, 0.05], [0, 0.36, 0.3], 0.025, ROJO), tubo([0.07, 0.4, 0.22], [0.07, R0, EJE_T], 0.018, NEGRO), tubo([-0.07, 0.4, 0.22], [-0.07, R0, EJE_T], 0.018, NEGRO)); // basculante
  for (const s of [-1, 1]) b.push(tubo([s * 0.085, 0.75, 0.42], [s * 0.075, R0 + 0.02, EJE_T - 0.05], 0.022, CROMO)); // amortiguadores
  // tanque: elipsoide aplastado
  b.push(pint(new THREE.SphereGeometry(0.2, 12, 8).scale(0.78, 0.62, 1.25).translate(0, 0.9, -0.22), ROJO));
  b.push(pint(new THREE.SphereGeometry(0.2, 12, 8).scale(0.8, 0.2, 1.1).translate(0, 0.86, -0.22), 0xf0f0ea)); // franja
  b.push(pint(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 10).translate(0, 1.025, -0.28), CROMO)); // tapa
  b.push(caja(0.24, 0.09, 0.56, 0, 0.88, 0.24, NEGRO), caja(0.2, 0.03, 0.5, 0, 0.94, 0.24, 0x26262a)); // asiento
  b.push(caja(0.03, 0.04, 0.5, 0, 0.98, 0.25, 0x0e0e0e));
  for (const s of [-1, 1]) b.push(caja(0.03, 0.17, 0.26, s * 0.11, 0.72, 0.16, 0xe8e8e2)); // tapas laterales
  b.push(caja(0.22, 0.22, 0.3, 0, 0.36, -0.12, GRIS), caja(0.24, 0.05, 0.2, 0, 0.47, -0.12, ALU), caja(0.12, 0.18, 0.12, 0, 0.52, -0.28, ALU, -0.9)); // motor y cilindro
  for (let i = 0; i < 4; i++) b.push(caja(0.2, 0.012, 0.14, 0, 0.5 + i * 0.03, -0.31 - i * 0.012, ALU, -0.9));
  b.push(pint(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 12).rotateZ(Math.PI / 2).translate(0.12, 0.33, -0.08), ALU)); // tapa de embrague
  b.push(tubo([0.04, 0.46, -0.32], [0.12, 0.22, -0.24], 0.024, CROMO), tubo([0.12, 0.22, -0.24], [0.15, 0.26, 0.42], 0.026, CROMO));
  b.push(pint(new THREE.CylinderGeometry(0.045, 0.04, 0.36, 10).rotateX(Math.PI / 2 - 0.1).translate(0.15, 0.3, 0.5), CROMO)); // silenciador
  b.push(caja(0.05, 0.05, 0.42, -0.1, 0.32, 0.33, NEGRO)); // cubrecadena
  b.push(tubo([-0.17, 0.26, -0.05], [-0.28, 0.25, -0.05], 0.014, NEGRO), tubo([0.17, 0.26, -0.05], [0.28, 0.25, -0.05], 0.014, NEGRO)); // pedalines
  b.push(pint(new THREE.TorusGeometry(R0 + 0.06, 0.06, 3, 12, 1.6).scale(1, 1, 1).rotateY(Math.PI / 2).rotateX(-0.6).translate(0, R0, EJE_T), 0x1a1a1a)); // guardabarro trasero
  b.push(caja(0.2, 0.02, 0.24, 0, 0.84, 0.66, CROMO), caja(0.16, 0.12, 0.012, 0, 0.66, 0.86, 0xf2f2f0)); // parrilla y patente
  b.push(caja(0.13, 0.05, 0.05, 0, 0.78, 0.82, 0xd81810), caja(0.14, 0.03, 0.04, 0, 0.74, 0.8, NEGRO)); // faro trasero
  for (const s of [-1, 1]) b.push(caja(0.04, 0.03, 0.05, s * 0.12, 0.76, 0.8, 0xe88a10)); // giros
  const cuerpo = new THREE.Mesh(unir(b), mat); cuerpo.castShadow = false; lean.add(cuerpo);
  const geoR = rueda();
  const rT = new THREE.Mesh(geoR, mat); rT.position.set(0, R0, EJE_T); lean.add(rT);
  // horquilla: gira sobre la pipa con 25° de lanzamiento
  const pipa = new THREE.Group(); pipa.position.set(0, 0.92, -0.47); pipa.rotation.x = 0.44; lean.add(pipa);
  const dir = new THREE.Group(); pipa.add(dir);
  const L = Math.hypot(0.92 - R0, EJE_D + 0.47) + 0.05, f = [];
  for (const s of [-1, 1]) { f.push(tubo([s * 0.075, 0.12, 0], [s * 0.075, -L * 0.5, 0], 0.024, CROMO), tubo([s * 0.075, -L * 0.5, 0], [s * 0.075, -L, 0], 0.03, ALU)); }
  f.push(caja(0.2, 0.05, 0.08, 0, 0.1, 0, NEGRO), caja(0.2, 0.04, 0.08, 0, -0.08, 0, NEGRO));
  f.push(tubo([-0.34, 0.24, 0.1], [0.34, 0.24, 0.1], 0.013, CROMO), tubo([-0.1, 0.13, 0.02], [-0.14, 0.24, 0.1], 0.013, CROMO), tubo([0.1, 0.13, 0.02], [0.14, 0.24, 0.1], 0.013, CROMO)); // manubrio
  for (const s of [-1, 1]) { f.push(tubo([s * 0.24, 0.24, 0.1], [s * 0.36, 0.24, 0.1], 0.02, NEGRO)); f.push(tubo([s * 0.2, 0.25, 0.08], [s * 0.31, 0.25, 0.0], 0.006, ALU)); f.push(tubo([s * 0.2, 0.25, 0.1], [s * 0.26, 0.5, 0.14], 0.006, ALU)); f.push(pint(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 10).rotateX(Math.PI / 2 - 0.2).translate(s * 0.27, 0.53, 0.14), 0x3a3e44)); } // puños, palancas, espejos
  f.push(pint(new THREE.CylinderGeometry(0.06, 0.055, 0.05, 14).rotateX(-0.5).translate(0, 0.25, 0.05), 0x101010)); // velocímetro
  f.push(pint(new THREE.CylinderGeometry(0.05, 0.05, 0.004, 14).rotateX(-0.5).translate(0, 0.277, 0.065), 0xe8e4d4));
  f.push(pint(new THREE.SphereGeometry(0.09, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).translate(0, 0.02, -0.06), CROMO)); // faro
  f.push(pint(new THREE.TorusGeometry(R0 + 0.05, 0.05, 3, 10, 1.4).rotateY(Math.PI / 2).rotateX(0.9).translate(0, -L + 0.0, 0.02), ROJO)); // guardabarro delantero
  const hz = new THREE.Mesh(unir(f), mat); dir.add(hz);
  const lente = new THREE.Mesh(new THREE.CircleGeometry(0.078, 14), new THREE.MeshBasicMaterial({ color: 0xfff4d0 })); lente.position.set(0, 0.02, -0.09); lente.rotation.y = Math.PI; dir.add(lente);
  const aguja = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.04, 0.003), new THREE.MeshBasicMaterial({ color: 0xd82010 })); aguja.position.set(0, 0.28, 0.068); aguja.rotation.x = -0.5; dir.add(aguja);
  const rD = new THREE.Mesh(geoR, mat); rD.position.set(0, -L, 0); dir.add(rD);
  // pata de apoyo (se ve estacionada)
  const pata = new THREE.Mesh(unir([tubo([-0.1, 0.3, 0.05], [-0.26, 0.0, 0.12], 0.014, NEGRO)]), mat); lean.add(pata);
  g.visible = false; scene.add(g);
  return {
    g, lean, rT, rD, dir, aguja, lente, pata, R0,
    // pose: posición, rumbo, inclinación, giro del manubrio, rodar de las ruedas
    pose(x, y, z, yaw, inc, giro, rodar, vel, estacionada) {
      g.position.set(x, y, z); g.rotation.y = yaw; lean.rotation.z = estacionada ? -0.16 : inc; dir.rotation.y = giro;
      rT.rotation.x = rD.rotation.x = -rodar / R0; aguja.rotation.z = -0.4 - Math.min(1, vel / 18) * 2.4; pata.visible = !!estacionada;
    }
  };
}

// ---------------- física ----------------
export const MOTO = { vmax: 15.5, acel: 7.2, freno: 15, atras: 2.6, roce: 0.55, eje: 1.22, giroMax: 0.62, agarre: 7.5 };
// M: { x, z, y, yaw, v, vx, vz, giro, inc, rodar, nafta, dano }  in: { acel (-1..1), giro (-1..1) }
export function pasoMoto(M, inp, dt, valida, piso) {
  const K = MOTO, sinN = M.nafta <= 0 || M.dano >= 100;
  let a = inp.acel;
  if (sinN && a > 0) a = 0;
  // aceleración con caída cerca del tope, freno fuerte, marcha atrás lenta
  if (a > 0) M.v += K.acel * a * (1 - Math.max(0, M.v) / K.vmax * 0.85) * dt * (M.dano > 70 ? 0.7 : 1);
  else if (a < 0) { if (M.v > 0.3) M.v += K.freno * a * dt; else M.v = Math.max(-K.atras, M.v + K.acel * 0.5 * a * dt); }
  M.v -= M.v * K.roce * dt * (a === 0 ? 1.4 : 0.4); if (a === 0 && Math.abs(M.v) < 0.25) M.v = 0;
  M.v = Math.min(M.v, K.vmax * (M.dano > 70 ? 0.8 : 1));
  // dirección: el manubrio gira menos a más velocidad (radio de giro creíble)
  const gm = K.giroMax * (1 - Math.min(0.72, Math.abs(M.v) / K.vmax * 0.8));
  M.giro += (inp.giro * gm - M.giro) * Math.min(1, dt * 9);
  const w = M.v / K.eje * Math.tan(M.giro); M.yaw -= w * dt;
  if (Math.abs(M.v) < 1.2) M.yaw -= inp.giro * (1.2 - Math.abs(M.v)) * 0.9 * dt; // casi parada: la girás con los pies
  // derrape: la velocidad real sigue al rumbo con agarre finito (en curvas cerradas rápidas la cola se abre)
  const fx = -Math.sin(M.yaw), fz = -Math.cos(M.yaw);
  const ag = K.agarre * (inp.acel < -0.5 && M.v > 6 ? 0.45 : 1);
  M.vx += (fx * M.v - M.vx) * Math.min(1, dt * ag); M.vz += (fz * M.v - M.vz) * Math.min(1, dt * ag);
  M.derrape = Math.hypot(M.vx - fx * M.v, M.vz - fz * M.v);
  // inclinación en curva (centrípeta)
  const incObj = -Math.atan(M.v * w / 9.8) * 0.8; M.inc += (Math.max(-0.45, Math.min(0.45, incObj)) - M.inc) * Math.min(1, dt * 6);
  // movimiento con choque: probamos la rueda delantera y el centro; si falla, rebote
  let choque = 0; const sub = Math.max(1, Math.ceil(Math.hypot(M.vx, M.vz) * dt / 0.25));
  for (let s = 0; s < sub; s++) {
    const nx = M.x + M.vx * dt / sub, nz = M.z + M.vz * dt / sub, dl = Math.sign(M.v || 1) * 0.72;
    const ok = valida(nx, nz, M.y) && valida(nx + fx * dl, nz + fz * dl, M.y);
    if (ok) { M.x = nx; M.z = nz; continue; }
    // deslizar contra la pared si el ángulo es rasante
    if (valida(nx, M.z, M.y) && valida(nx + fx * dl, M.z + fz * dl * 0.3, M.y) && Math.abs(M.vx) > Math.abs(M.vz) * 0.6) { M.x = nx; M.vz *= -0.2; choque = Math.max(choque, Math.abs(M.vz) * 0.3); M.v *= 0.85; continue; }
    if (valida(M.x, nz, M.y) && valida(M.x + fx * dl * 0.3, nz + fz * dl, M.y) && Math.abs(M.vz) > Math.abs(M.vx) * 0.6) { M.z = nz; M.vx *= -0.2; choque = Math.max(choque, Math.abs(M.vx) * 0.3); M.v *= 0.85; continue; }
    choque = Math.max(choque, Math.abs(M.v)); M.v = -M.v * 0.22; M.vx = -M.vx * 0.22; M.vz = -M.vz * 0.22; break;
  }
  const yp = piso(M.x, M.z, M.y); M.y += (yp - M.y) * Math.min(1, dt * 14);
  M.rodar += M.v * dt;
  return choque;
}
