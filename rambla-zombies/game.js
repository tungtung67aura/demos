// Rambla: Zona Cero — juego principal
import * as THREE from 'https://esm.sh/three@0.160.0';
import { crearMundo, local, aMundo, piso, NM, brilloTex, muestras, PUERTO_I0, unir, CLIMA } from './world.js';
import { crearFisica, rayoCaja, sacarPunto, adentro, crearGrillaDin, setPisoDe } from './fisica.js';
import { ARMAS, crearModelos, MATS_MANO } from './armas.js';
import { modeloArma, modeloPickup, materialArmas, materialSkin, texturaPatron, brilloSkins, SKINS } from './armas-modelos.js';
import { modeloV12 } from './armas-v12.js'; // v12: arsenal de fuego reconstruido
import { vestirZombi, atuendoLugar, OFICIO } from './zombis-arte.js';
import { crearGente } from './gente.js'; // v12: la gente del barrio (animada, con el rig de los zombis)
import { dialogo, estadoDe } from './dialogos.js';
import { animar12 } from './vista12.js';
import { crearRueda, categoriaDe, CATS } from './rueda.js'; // v12: rueda de armas estilo GTA
import { crearIconos, iconoLanzable } from './iconos.js';
import { RoomEnvironment } from 'https://esm.sh/three@0.160.0/examples/jsm/environments/RoomEnvironment.js'; // arte v8: modelos texturizados (null = usa el de armas.js)
import { Horda, crearZombi, prepararZombi, animarZombi, TIPOS } from './zombis.js';
import { iniciarAudio, sonido, volumen, musica } from './audio.js';
import { crearEfectos } from './efectos.js';
import { crearJefesFx, JEFES_INFO, ORDEN_JEFES } from './jefes.js';
import { crearClima, EVENTOS_OLA } from './clima.js';
import { MOD, SINERGIAS, RAREZA, calcular, ofrecer, cantidadInf, jefeInf, vidaInf, eventoInf, mezclaInf, EVENTOS } from './infinito.js';
import { MAPAS, ORDEN_MAPAS } from './mapas.js';
import { crearMando, glifo, tipoMando, BT } from './mando.js';
import { crearHistoria, CAPITULOS, ARMAS_HIST_INI } from './historia.js';
import { crearMVD, NOTAS, SECRETOS, PIEZAS, PIER_I, MVD_I0, MVD_I1, MISIONES, PISO_B, unir as unirMVD } from './mvd.js';
import { crearMoto, pasoMoto } from './moto.js'; // v14: la Yumbo del Pocho
import { PUESTOS_OLIVIA } from './olivia.js'; // v14: la lancha del Tano
import { crearPuerto, NOTAS_B, LOCALES_B, aLocalB, aMundoB, lugarDeB, OZB } from './puerto.js'; // v14: el segundo barrio (se arma recién al cruzar)
import { NOCHES, tipoNoche, RADIO_DIAS, VECINOS, RECETAS, MEJORAS_REF, BARR_HP, crearHelicoptero, crearBengala } from './v13.js'; // v13: refugio, noches, historia por días
import { LUGARES_VECINOS } from './refugio.js';
import { OLEADAS_TOTAL, mezcla, cantidad, JEFES, MEJORAS, precioMejora, EQUIPO, VENTAJAS, PESOS, LOGROS, cargarPerfil, guardarPerfil } from './datos.js';

const $ = id => document.getElementById(id);
const movil = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
if (movil) document.body.classList.add('es-movil');

// ---------- Ajustes ----------
const AJ = Object.assign({ gore: 'bestia', fps: 0, calidad: movil ? 'media' : 'alta', sens: 1, contador: false, volumen: 0.7, musica: 0.5, invertir: false,
  asistencia: true, apuntarAlt: movil, autoFuego: false, vibrar: true, botones: 1, modo: 'normal' }, JSON.parse(localStorage.getItem('rz-ajustes') || '{}'));
const CAL = {
  // rag: cuerpos simulados a la vez · cad: cadáveres en el piso · vidaCad: segundos antes de hundirse · charcos/gotas: sangre en el piso
  // decal: resolución de la textura de sangre por tramo de rambla (~20 m × 51 m)
  baja: { pr: 1, maxZ: 12, sangre: 160, olasLivianas: true, rag: 6, cad: 10, vidaCad: 12, charcos: 24, gotas: 48, decal: [256, 512], tramos: 8, vistaSangre: 55 },
  media: { pr: 1.5, maxZ: 16, sangre: 260, olasLivianas: true, rag: 9, cad: 14, vidaCad: 16, charcos: 40, gotas: 80, decal: [256, 512], tramos: 10, vistaSangre: 70 },
  alta: { pr: 2, maxZ: 22, sangre: 420, olasLivianas: false, rag: 12, cad: 20, vidaCad: 22, charcos: 64, gotas: 120, decal: [512, 1024], tramos: 12, vistaSangre: 90 }
};
const guardarAjustes = () => { try { localStorage.setItem('rz-ajustes', JSON.stringify(AJ)); } catch (e) { } };
const perfil = cargarPerfil();
const vibrar = ms => { if (AJ.vibrar && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { } };

// ---------- Render ----------
const renderer = new THREE.WebGLRenderer({ antialias: !movil, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.autoClear = false;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 2200);
camera.rotation.order = 'YXZ';
scene.add(camera);
const mundo = crearMundo(scene, CAL[AJ.calidad].olasLivianas);
const mvdA = crearMVD(scene); let mvd = mvdA, mvdB = null, barrioAct = 'A'; for (const c of mvdA.colisiones) mundo.colisiones.push(c); // v10 · v14: mvd = el barrio activo (A = el barrio de siempre, B = el Puerto)
const motoV = crearMoto(scene); // v14: la Yumbo (el estado acá arriba: lo usan reiniciar y moverJugador)
let asadorZ = null, cine14 = null; // v14: el jefe del Mercado
let enMoto = false, motoM = null, motoLook = 0, motoYaw0 = 0, motoRuidoT = 0, motoHumoT = 0, motoAvisoT = 0, motoRoll = 0, motoSonT = 0, hudMotoT = 0;
const N0B = NOTAS.length; NOTAS.push(...NOTAS_B); // v14: las notas del Puerto van al final de la lista
const barrioDe = (x, z) => z > OZB - 300 ? 'B' : 'A';
mundo.alSonarFuegos = () => { if (estado !== 'inicio') sonido.fuegoArtificial(); };
const ef = crearEfectos(scene);
const clima = crearClima(scene, movil); // v9.1: eventos de oleada
const jfx = crearJefesFx(scene); // v8: efectos telegrafiados de los jefes nuevos
const fis = crearFisica(scene, mundo.colisiones, { alGolpe: golpeCuerpo, alDormir: charcoCuerpo, cuerpos: () => zombis });
const luzJugador = new THREE.PointLight(0xffd8a8, 3.5, 16, 1.5); camera.add(luzJugador); // linterna tenue + fogonazo

// arma en primera persona: escena aparte para que nunca atraviese paredes
const vmScene = new THREE.Scene(), vmCam = new THREE.PerspectiveCamera(60, 1, 0.01, 10);
vmScene.add(new THREE.HemisphereLight(0xa0b0e0, 0x403020, 1.7)); // v12: menos relleno azul, el env map pone los reflejos
const vmLuz = new THREE.DirectionalLight(0xffd8b0, 2.2); vmLuz.position.set(1, 2, 1); vmScene.add(vmLuz);
const vmRelleno = new THREE.DirectionalLight(0x9ab4ff, 1.5); vmRelleno.position.set(-1.6, 0.7, 0.6); vmScene.add(vmRelleno); // luz de recorte fría del lado izquierdo: el arma no queda negra contra la noche
const vmFlashLuz = new THREE.PointLight(0xffb050, 0, 3); vmFlashLuz.position.set(0.2, 0, -0.8); vmScene.add(vmFlashLuz);
const soporte = new THREE.Group(); vmScene.add(soporte); soporte.scale.setScalar(0.8);
const modelos = crearModelos(id => modeloV12(id) || modeloArma(id));
// v12: reflejos del arma (solo la escena del arma). Se generan cuando el navegador está libre, no en la carga (en equipos lentos son segundos)
const envArma = () => { if (vmScene.environment) return; const pm = new THREE.PMREMGenerator(renderer); vmScene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); };
(window.requestIdleCallback || ((f, o) => setTimeout(f, 600)))(envArma, { timeout: 2500 });
const texFlash = brilloTex('rgba(255,200,90,1)');
// v12: texturas del fogonazo (lengua de costado y estrella de frente), pintadas una vez
function texFogonazo(estrella) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.globalCompositeOperation = 'lighter';
  if (estrella) { for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2 + 0.3, l = 40 + (k % 2) * 18; const g = x.createLinearGradient(64, 64, 64 + Math.cos(a) * l, 64 + Math.sin(a) * l); g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(1, 'rgba(255,120,20,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(64 + Math.cos(a + 1.4) * 9, 64 + Math.sin(a + 1.4) * 9); x.lineTo(64 + Math.cos(a) * l, 64 + Math.sin(a) * l); x.lineTo(64 + Math.cos(a - 1.4) * 9, 64 + Math.sin(a - 1.4) * 9); x.fill(); } }
  else { for (let k = 0; k < 3; k++) { const w = 26 - k * 7, g = x.createLinearGradient(0, 128, 0, 0); g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(0.35, 'rgba(255,190,80,0.9)'); g.addColorStop(1, 'rgba(255,90,10,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(64 - w, 128); x.quadraticCurveTo(64 - w * 1.4, 60, 64 + (k - 1) * 6, 4 + k * 10); x.quadraticCurveTo(64 + w * 1.4, 60, 64 + w, 128); x.fill(); } }
  const g = x.createRadialGradient(64, estrella ? 64 : 120, 0, 64, estrella ? 64 : 120, 30); g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const geoLengua = new THREE.PlaneGeometry(1, 1);
const matLengua = new THREE.MeshBasicMaterial({ map: texFogonazo(false), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, side: THREE.DoubleSide });
const matEstrella = new THREE.MeshBasicMaterial({ map: texFogonazo(true), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, side: THREE.DoubleSide });
function animarFogonazo(m, a) { const e = m.userData.estrella; if (!e) return; e.visible = flashT > 0; if (e.visible) { e.rotation.z = Math.random() * 6.28; const s = 0.75 + Math.random() * 0.5; e.scale.set(s, s, 0.8 + Math.random() * 0.6); } }
for (const a of ARMAS) {
  const m = modelos[a.id]; m.visible = false; soporte.add(m);
  if (a.tipo === 'fuego') {
    const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: texFlash, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    f.position.copy(m.userData.punta); f.scale.setScalar((a.id === 'escopeta' ? 0.5 : a.id === 'revolver' || a.id === 'rifle' ? 0.42 : 0.32) ); m.userData.flashE = f.scale.x; f.visible = false; m.add(f); m.userData.flash = f;
    if (m.userData.v12 && a.flash !== 0) { // v12: fogonazo en volumen: dos lenguas cruzadas a lo largo del caño + estrella de frente (aditivo, 3 quads)
      const e = new THREE.Group(); e.position.copy(m.userData.punta); e.visible = false; m.add(e); m.userData.estrella = e;
      const L = (a.perdigones > 1 ? 0.3 : a.id === 'fal' || a.id === 'rifle' ? 0.26 : a.id === 'metralleta' ? 0.16 : 0.18) * (a.flash || 1);
      for (const r of [0, Math.PI / 2]) { const q = new THREE.Mesh(geoLengua, matLengua); q.scale.set(L * 0.42, L, 1); q.rotation.set(-Math.PI / 2, 0, 0); const h = new THREE.Group(); h.rotation.z = r; h.add(q); q.position.z = -L * 0.45; e.add(h); }
      const fr = new THREE.Mesh(geoLengua, matEstrella); fr.scale.setScalar(L * 0.75); e.add(fr);
    }
  }
}

function aplicarCalidad() {
  fis.config(CAL[AJ.calidad]);
  renderer.setPixelRatio(Math.min(devicePixelRatio, CAL[AJ.calidad].pr));
  redimensionar(true);
}
// Tamaño de la vista: el CSS manda (canvas fijo a 100vw x 100dvh) y el buffer se ajusta a lo que mide el canvas.
// En iOS el 'resize' al girar el celular llega a veces con innerWidth viejo, así que se re-mide varias veces
// y además se chequea en cada cuadro (leer clientWidth es barato).
let aspecto = 1, vistaW = 0, vistaH = 0, fovBase = 70, fovAct = 0;
const lienzo = renderer.domElement;
function medida() {
  const w = lienzo.clientWidth || innerWidth, h = lienzo.clientHeight || innerHeight;
  return [Math.max(1, Math.round(w)), Math.max(1, Math.round(h))];
}
function redimensionar(forzar) {
  const [w, h] = medida();
  if (!forzar && w === vistaW && h === vistaH) return;
  vistaW = w; vistaH = h; aspecto = w / h;
  renderer.setSize(w, h, false); // false: no tocar el CSS del canvas
  // campo visual horizontal ~90°, también en vertical (celular parado)
  camera.fov = Math.min(95, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(45)) / aspecto)));
  camera.fov = Math.max(camera.fov, 62); fovBase = camera.fov; fovAct = 0;
  camera.aspect = aspecto; camera.updateProjectionMatrix();
  vmCam.aspect = aspecto; vmCam.updateProjectionMatrix();
  document.body.classList.toggle('apaisado', w > h && h < 560);
  revisarGiro();
}
function remedirLuego() {
  requestAnimationFrame(() => redimensionar());
  setTimeout(() => redimensionar(), 120);
  setTimeout(() => redimensionar(), 350);
  setTimeout(() => redimensionar(), 800);
}
addEventListener('resize', remedirLuego);
addEventListener('orientationchange', remedirLuego);
if (window.visualViewport) visualViewport.addEventListener('resize', remedirLuego);
if (window.ResizeObserver) new ResizeObserver(() => redimensionar()).observe(lienzo);

// ---------- Sangre (partículas en un solo Points) ----------
function gota() { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.arc(16, 16, 14, 0, 7); x.fill(); return new THREE.CanvasTexture(c); }
const NS = CAL.alta.sangre;
const sPos = new Float32Array(NS * 3).fill(-999), sVel = new Float32Array(NS * 3), sVida = new Float32Array(NS);
const gSangre = new THREE.BufferGeometry(); gSangre.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
gSangre.attributes.position.setUsage(THREE.DynamicDrawUsage);
const sangre = new THREE.Points(gSangre, new THREE.PointsMaterial({ color: 0x8a0606, size: 0.06, sizeAttenuation: true, map: gota(), transparent: true, alphaTest: 0.3, depthWrite: false }));
sangre.frustumCulled = false; scene.add(sangre);
let sIdx = 0;
function salpicar(x, y, z, n, fuerza = 3, dx = 0, dz = 0) {
  const lim = CAL[AJ.calidad].sangre;
  for (let k = 0; k < n; k++) {
    const i = sIdx = (sIdx + 1) % lim;
    sPos[i * 3] = x; sPos[i * 3 + 1] = y; sPos[i * 3 + 2] = z;
    sVel[i * 3] = (Math.random() - .5) * fuerza + dx; sVel[i * 3 + 1] = Math.random() * fuerza; sVel[i * 3 + 2] = (Math.random() - .5) * fuerza + dz;
    sVida[i] = 0.6 + Math.random() * 0.6;
  }
}
function simSangre(dt) {
  for (let i = 0; i < NS; i++) {
    if (sVida[i] <= 0) continue;
    sVida[i] -= dt;
    if (sVida[i] <= 0) { sPos[i * 3 + 1] = -999; continue; }
    sVel[i * 3 + 1] -= 14 * dt;
    sPos[i * 3] += sVel[i * 3] * dt; sPos[i * 3 + 1] += sVel[i * 3 + 1] * dt; sPos[i * 3 + 2] += sVel[i * 3 + 2] * dt;
  }
}

// ---------- Trazadoras (pool de líneas) ----------
const trazas = [];
for (let i = 0; i < 16; i++) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
  const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  l.frustumCulled = false; l.visible = false; scene.add(l); trazas.push({ l, t: 0 });
}
let tIdx = 0;
function trazar(a, b, color = 0xffe0a0) {
  const tr = trazas[tIdx = (tIdx + 1) % trazas.length], p = tr.l.geometry.attributes.position.array;
  p[0] = a.x; p[1] = a.y; p[2] = a.z; p[3] = b.x; p[4] = b.y; p[5] = b.z;
  tr.l.geometry.attributes.position.needsUpdate = true; tr.t = color === 0xffe0a0 ? 0.06 : 0.12; tr.l.visible = true; tr.l.material.color.setHex(color);
}

// ---------- Pickups (balas y chivitos que sueltan los zombis) — pool fijo, sin crear mallas en juego ----------
// Instanciados: 2 mallas (cajas de balas, chivitos) + 1 nube de puntos para el brillo, sin importar cuántos haya (antes 3-5 draw calls por pickup)
function geoPickup(tipo) {
  const pz = (w, h, d, y, hex) => { const g = new THREE.BoxGeometry(w, h, d).translate(0, y, 0).toNonIndexed(), c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  if (tipo === 'lanzable') return unir([pz(0.46, 0.22, 0.34, 0.11, 0x8a5a2a), pz(0.1, 0.32, 0.1, 0.38, 0x5c8a3a), pz(0.05, 0.1, 0.05, 0.58, 0xe8e0c8), pz(0.07, 0.26, 0.07, 0.35, 0xd8202a)]); // cajón con una botella y un petardo
  return tipo === 'chivito' ? unir([pz(0.5, 0.1, 0.32, 0.05, 0xd9a050), pz(0.46, 0.06, 0.3, 0.13, 0x6a3018), pz(0.2, 0.03, 0.2, 0.17, 0xfff6e0), pz(0.5, 0.1, 0.32, 0.23, 0xd9a050)])
    : unir([pz(0.5, 0.35, 0.5, 0.18, 0x3f6a2c), pz(0.52, 0.08, 0.52, 0.18, 0x222222)]);
}
const PICK_MAX = 6, matPick = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0x0a1400 });
const imPick = { balas: new THREE.InstancedMesh(geoPickup('balas'), matPick, PICK_MAX), chivito: new THREE.InstancedMesh(geoPickup('chivito'), matPick, PICK_MAX), lanzable: new THREE.InstancedMesh(geoPickup('lanzable'), matPick, 3) };
for (const k in imPick) { imPick[k].count = 0; imPick[k].frustumCulled = false; scene.add(imPick[k]); }
const glowPick = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(PICK_MAX * 6 + 9), 3)).setAttribute('color', new THREE.BufferAttribute(new Float32Array(PICK_MAX * 6 + 9), 3)),
  new THREE.PointsMaterial({ map: brilloTex('rgba(255,255,255,1)'), size: 2.2 / Math.tan(THREE.MathUtils.degToRad(35)), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
glowPick.frustumCulled = false; scene.add(glowPick);
const COL_GLOW = { balas: new THREE.Color(0.47, 1, 0.47), chivito: new THREE.Color(1, 0.35, 0.35), lanzable: new THREE.Color(1, 0.7, 0.2) };
function mallaPickup() { const g = new THREE.Object3D(); g.visible = false; return g; } // solo guarda posición/giro: se dibuja instanciado
function dibujarPickups() {
  const n = { balas: 0, chivito: 0, lanzable: 0 }, gp = glowPick.geometry.attributes.position, gc = glowPick.geometry.attributes.color; let q = 0;
  for (const p of poolPick) {
    if (!p.g.visible) continue;
    p.g.updateMatrix(); imPick[p.tipo].setMatrixAt(n[p.tipo]++, p.g.matrix);
    gp.setXYZ(q, p.g.position.x, p.g.position.y + 0.6, p.g.position.z); const c = COL_GLOW[p.tipo]; gc.setXYZ(q, c.r, c.g, c.b); q++;
  }
  for (const k in imPick) { imPick[k].count = n[k]; imPick[k].instanceMatrix.needsUpdate = true; }
  glowPick.geometry.setDrawRange(0, q); glowPick.visible = q > 0; gp.needsUpdate = gc.needsUpdate = true;
}
const poolPick = [];
for (let i = 0; i < PICK_MAX; i++) { poolPick.push({ g: mallaPickup('balas'), tipo: 'balas', t: 0 }); poolPick.push({ g: mallaPickup('chivito'), tipo: 'chivito', t: 0 }); }
for (let i = 0; i < 3; i++) poolPick.push({ g: mallaPickup('lanzable'), tipo: 'lanzable', t: 0 }); /* v9.1 */
function soltarPickup(tipo, x, z) {
  const p = poolPick.find(p => p.t <= 0 && p.tipo === tipo); if (!p) return;
  const l = local(x, z);
  p.g.position.set(x, piso(l.d), z); p.g.visible = true; p.t = 25;
}

// ---------- Estado del juego ----------
const MAXZ = 56; // vivos + cadáveres en el piso
const horda = new Horda(scene, MAXZ + 14);
const poolZ = []; for (let i = 0; i < MAXZ; i++) poolZ.push(crearZombi());
// v12 · la gente del barrio: se paran donde estaban los muñecos de los puestos, adentro de los locales o en la vereda
const gGente = new THREE.Group(); scene.add(gGente); // las armas en la mano de la gente (se ve solo en Solo en MVD)
const gente = crearGente({
  escena: gGente,
  armaProp: id => { let m = null; try { m = modeloV12(id, false) || modeloPickup(id); } catch (e) { m = null; } if (m) m.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); return m; },
  lugar(def) {
    const D = def.donde; let p, yaw;
    if (D.barrio === 'B') { // v14: la gente del Puerto (no hace falta que el Puerto esté armado: las posiciones salen de los datos)
      if (D.local) { const r = aLocalB(D.local, D.x, D.z); const f = new THREE.Vector3(0, 0, -1).transformDirection(r.L.M); return { x: r.p.x, z: r.p.z, y: PISO_B + 0.044, yaw: Math.atan2(f.x, f.z) + (D.ry || 0) }; }
      p = aMundoB(D.b[0], D.b[1]); return { x: p.x, z: p.z, y: D.y !== undefined ? PISO_B + D.y : PISO_B + 0.086, yaw: D.ry || 0 };
    }
    if (D.calle) { const C = mvd.comerciantes.find(q => q.id === D.calle); if (!C) return null; p = C.pie; yaw = C.yaw; }
    else if (D.local) { const r = mvdA.aLocal(D.local, D.x, D.z); if (!r) return null; p = r.p; const f = new THREE.Vector3(0, 0, -1).transformDirection(r.L.M); yaw = Math.atan2(f.x, f.z) + (D.ry || 0); }
    else { p = mvdA.aMundo(D.b[0], D.b[1]); yaw = D.ry || 0; }
    return { x: p.x, z: p.z, y: mvdA.sueloEn(p.x, p.z), yaw };
  }
});
for (const n of gente.lista) n.visible = false; // solo en Solo en MVD
// los de adentro de los locales y la vereda también se pueden hablar (los comerciantes ya tienen su 'npc' en mvd.cosas)
const genteCosasB = []; // v14: las cosas 'npc' de la gente del Puerto (entran en mvdB.cosas cuando se arma)
for (const n of gente.lista) {
  if (mvdA.cosas.some(c => c.tipo === 'npc' && c.npc.id === n.id)) continue;
  const d = n.def, f = 1.05, p = new THREE.Vector3(n.p.x + Math.sin(n.yaw) * f, 0, n.p.z + Math.cos(n.yaw) * f), enB = d.donde.barrio === 'B';
  const L = d.donde.local ? (enB ? LOCALES_B : mvdA.locales).find(l => l.id === d.donde.local) : null;
  (enB ? genteCosasB : mvdA.cosas).push({ id: 'g' + n.id, tipo: 'npc', npc: { id: n.id, nombre: d.nombre, titulo: d.nombre + ' · ' + d.titulo, linea: '', p, centro: n.p }, p, y: (enB ? PISO_B + 0.05 : mvdA.sueloEn(p.x, p.z)) + 1.6, L, abierto: false });
}
const _dibZ = [];
// v13: solo se dibuja lo que entra en cámara (más los de muy cerca, por los golpes y la sangre). Cada zombi son ~9.5 k vértices:
// los que quedan atrás o a los costados no se mandan a la placa.
const _frZ = new THREE.Frustum(), _mPV = new THREE.Matrix4(), _esfZ = new THREE.Sphere(new THREE.Vector3(), 1.5), _dibV = [];
function enCamara(lista) {
  camera.updateMatrixWorld(); _mPV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _frZ.setFromProjectionMatrix(_mPV);
  _dibV.length = 0;
  for (const z of lista) { const p = z.g.position; if ((p.x - J.pos.x) ** 2 + (p.z - J.pos.z) ** 2 < 9) { _dibV.push(z); continue; } _esfZ.center.set(p.x, p.y + 0.9, p.z); if (_frZ.intersectsSphere(_esfZ)) _dibV.push(z); }
  return _dibV;
}
function listaDibujo() { _dibZ.length = 0; for (const z of zombis) _dibZ.push(z); for (const z of gente.dibujables(J.pos.x, J.pos.z)) _dibZ.push(z); return _dibZ; }
let zombis = [];
const J = { pos: new THREE.Vector3(), yaw: 0, pitch: 0, vida: 100, vidaMax: 100, blindaje: 0, velY: 0, bob: 0, mov: 0, lento: 0 };
let dios = false, estado = 'inicio', oleada = 0, puntos = 0, pesos = 0, bajas = 0, porSalir = 0, spawnT = 0, descanso = 0, tiempo = 0;
let modoInf = false, armasInf = ['pistola', 'termo'], modsInf = {}, statsInf = {}, regenInf = 0, eventoInfAct = null, tiradasInf = 0, opcionesInf = [], modsHecho = false, explT = 0; /* Modo Infinito */
let modoPlay = false, cfgPlay = null; /* Modo Playground (sandbox) */
const colaExpl = [];
let armaSel = 'pistola', tiene = new Set(), cargador = {}, reserva = {}, niveles = {}, ventajas = new Set();
let cdArma = 0, recargaT = 0, recargaTotal = 1, cambioT = 0, swingT = 0, swingHecho = true, disparando = false, autoDisparo = false;
/* v9.1: lanzables */ const LANZ = { molotov: { nombre: 'Molotov', max: 3 }, petardo: { nombre: 'Petardos', max: 4 } }, LANZ_T = 0.55; let lanzSel = 'molotov', lanzT = 0, lanzTipo = null, lanzSalio = true; const lanzN = { molotov: 0, petardo: 0 }, ristras = []; let modoContra = false, contraT = 0, contraOla = 0, armeriaVer = null; /* v9: contrarreloj y armería */
let modoHist = false, mapaHist = null, hist = null, histCap = null, camEscV = null; /* v9: modo historia */
const _sodio = new THREE.Color(0x3a2a20), _cieloMVD = new THREE.Color(0x10121c);
let mvdEsc = null, mvdPlaza = null, mvdTiroT = 0, mvdNpcAviso = 0;
let modoMVD = false, mvdRun = null, mvdCerca = null, mvdHudT = 0, mvdGuardT = 0, mvdNoche = null, mvdZona = '', mvdLocal = null, mvdDesdeNota = false, mvdSpawnT = 0;
const MVD_CICLO = 240, MVD_NOCHE = 100; // arranca de noche; 100 s de noche, 140 s de día
const nocheDe = t => (t % MVD_CICLO) < MVD_NOCHE;
const diasDe = t => Math.floor(t / MVD_CICLO) + 1;
const ZONAS_MVD = [[46, 'Pocitos', 9], [190, 'Parque Rodó', 6], [230, 'Ciudad Vieja', 13], [366, 'Puerto del Buceo', 11], [428, 'Punta Brava', 6], [462, 'Punta Carretas', 8]];
const zonaMVD = i => { let z = ZONAS_MVD[0]; for (const q of ZONAS_MVD) if (i >= q[0]) z = q; return z; };
const enMuelle = l => modoMVD && Math.abs(l.i - PIER_I) < 1.6 && l.d > -47 && l.d < -10;
const OBJ = { activo: false, x: 0, z: 0, r: 1, vida: 1, vidaMax: 1, caja: null, rot: 0, golpeT: 0 }, _od = { x: 0, z: 0 };
let mandoActivo = false, mandoCorre = false, asistAng = 9, ayudaMandoT = 0, mandoMira = 0, imanT = 0, imanYaw = 0, imanPitch = 0, teleS = false, miraAds = false;
let swingTot = 0.5, comboPaso = 0, comboHasta = 0, cargaT = 0, cargaLista = false, apuntando = false, adsK = 0, adsAntes = false, motoT = 0, fuerzaMelee = 1; /* v9: combos, golpe cargado y apuntar con la mira */
const golpeAct = { anim: 'horiz', pesado: false, fin: false, frac: 0 };
const GOLPE_SIMPLE = { anim: 'horiz', pesado: false, fin: false, frac: 0 };
const PESADO_DEF = { anim: 'vert', dano: 2.2, empuje: 1.8 };
let mareoT = 0, armandoHinchada = false, eventoOla = null, ultEvento = null, forzarEvento = null, climaT = 0; /* v9.1 */
let parada = 0, lenta = 0, camGolpeP = 0, camGolpeR = 0; // hit-stop, cámara lenta, patada de cámara
let tirosN = 0, recN = 0, recVacio = false, inspT = 0, correS = 0; const INSP_T = 3.0; /* v12 */
let shake = 0, retroceso = 0, kick = 0, flashT = 0, hitT = 0, hitTipo = '', vineta = 0, flashDano = 0, swayX = 0, swayY = 0, lookDX = 0, lookDY = 0;
let jefe = null, jefePendiente = null, jefeT = 0, comboN = 0, comboT = 0, finT = 0, tiendaT = 0;
let S = {}; // estadísticas de la partida
const BASE = id => ARMAS.find(a => a.id === id);
const A = id => (modoInf && statsInf[id]) || BASE(id); /* en Infinito: estadísticas con mods */
const jefeDe = n => { if (!modoPlay) return modoInf ? jefeInf(n) : JEFES[n]; if (!cfgPlay.jefes) return null; const cada = cfgPlay.jefeCada || 3; if (n % cada) return null; const L = (cfgPlay.jefesTipos && cfgPlay.jefesTipos.length) ? cfgPlay.jefesTipos : ORDEN_JEFES; return L[(n / cada - 1) % L.length]; };
let LIM_I0 = NM / 2 - 70, LIM_I1 = NM / 2 + 128, MAPA = MAPAS.rambla;
const mapaLibre = M => modoPlay || (perfil.mejorOleada || 0) >= M.desbloq; /* U4: se suma el Puerto del Buceo */
const DIF_PLAY = { facil: { vida: 0.6, dano: 0.5, pesos: 1, vel: 0.85 }, normal: { vida: 1, dano: 1, pesos: 1, vel: 1 }, dificil: { vida: 1.6, dano: 1.5, pesos: 1, vel: 1.12 }, infierno: { vida: 2.6, dano: 2.2, pesos: 1, vel: 1.25 } };
const MODO_PES = { vida: 1.5, dano: 1.4, pesos: 1.25 }, MODO_NOR = { vida: 1, dano: 1, pesos: 1 }; // fijos: MODO() no crea objetos por llamada
const MODO = () => modoPlay ? DIF_PLAY[cfgPlay.dif] || DIF_PLAY.normal : AJ.modo === 'pesadilla' ? MODO_PES : MODO_NOR;

// stats de arma con mejoras y ventajas
const nv = (id, k) => (niveles[id] && niveles[id][k]) || 0;
const danoDe = a => a.dano * (1 + 0.2 * nv(a.id, 'dano')) * (a.tipo === 'cuerpo' && ventajas.has('garra') ? 1.35 : 1);
const cargMax = a0 => { const a = A(a0.id); return Math.round(a.cargador * (1 + 0.3 * nv(a.id, 'cargador'))); };
const resMax = a0 => { const a = A(a0.id); return a.reserva === Infinity ? Infinity : Math.round(a.reserva * (1 + 0.3 * nv(a.id, 'cargador'))); };
const tRecarga = a => a.recarga * (1 - 0.2 * nv(a.id, 'recarga')) * (ventajas.has('manos') ? 0.7 : 1);
const cadenciaDe = a => a.cadencia / (1 + 0.15 * nv(a.id, 'cadencia'));
const empujeDe = a => (a.empuje || 0) * (a.tipo === 'cuerpo' && ventajas.has('garra') ? 1.35 : 1);
const ZOOM = { pistola: 1.35, revolver: 1.45, escopeta: 1.25, recortada: 1.15, metralleta: 1.4, rifle: 3.4, fal: 1.9, gomera: 1.35, bengalera: 1.3, lanzagarrafas: 1.2 };
const zoomDe = a => a.zoom || ZOOM[a.id] || 1.3, TELE = { rifle: 1 }; /* v9: con el rifle de caza se apunta por la mira telescópica */
const CULATA = { id: 'culata', nombre: 'Culatazo', tipo: 'cuerpo', dano: 30, cadencia: 0.5, alcance: 2.3, empuje: 9, sonido: 'golpe', arco: 0.55 };
let culataT = 0, culataHecho = true;
const tCarga = a => 0.6 * (1 - 0.18 * nv(a.id, 'peso')) * (a.cargaRapida || 1); /* v9: tiempo del golpe cargado */
const setDe = a => a.set || (a.estocada ? ['estoc'] : a.engancha ? ['horiz'] : ['horiz', 'rev', 'vert']);

const _vm = new THREE.Vector3();
function reiniciar() {
  if (enMoto) bajarMoto(true); motoV.g.visible = false; // v14
  asadorZ = null; cine14 = null;
  for (const b of vallas) { b.vida = 0; b.g.visible = false; } vallasVivas = 0; vallasN = modoPlay ? 5 : 0;
  perro.activo = false; perro.g.visible = false; perro.bajas = 0; perro.obj = null; for (const s of marcas) s.visible = false;
  eventoOla = null; clima.set(null, J.pos); CLIMA.oscuro = 0; CLIMA.flash = 0;
  camVictoria = false;
  for (const z of zombis) poolZ.push(z); zombis = [];
  for (const p of poolPick) { p.t = 0; p.g.visible = false; }
  ef.limpiar(); jfx.limpiar(); fis.limpiar(); sVida.fill(0); sPos.fill(-999); parada = 0; lenta = 0;
  MAPA = MAPAS[mapaHist || (modoPlay ? cfgPlay.mapa : perfil.mapa)] || MAPAS.rambla; if (!modoPlay && !mapaHist && !mapaLibre(MAPA)) MAPA = MAPAS.rambla;
  if (modoMVD) MAPA = MAPAS.rambla;
  LIM_I0 = modoMVD ? MVD_I0 : MAPA.i0; LIM_I1 = modoMVD ? MVD_I1 : MAPA.i1; mundo.setAtmo(MAPA.atmo, modoMVD ? '*' : MAPA.id); mundo.setMVD(!!modoMVD); mvd.setActivo(modoMVD); setPisoDe(modoMVD ? (x, z) => mvd.pisoEn(x, z) : null); fis.sangre.setSuelo(modoMVD ? (x, z) => mvd.sueloEn(x, z, (x - J.pos.x) ** 2 + (z - J.pos.z) ** 2 < 144 ? J.pos.y : undefined) : null); $('mvd-hud').classList.toggle('oculto', !modoMVD); $('b-notas2').classList.toggle('oculto', !modoMVD);
  camera.far = MAPA.atmo.lejos || 2200; camera.updateProjectionMatrix();
  if (modoMVD) { const s = mvd.spawn; J.pos.x = s.x; J.pos.z = s.z; J.pos.y = mvd.pisoEn(s.x, s.z); J.yaw = s.yaw; }
  else { aMundo(MAPA.ini, MAPA.iniD ?? 2, J.pos); J.pos.y = piso(MAPA.iniD ?? 2); J.yaw = 0; }
  eventoPuerto = false; GRITO[2] = -1; mundo.puerto.cerrar();
  if (!modoMVD) { J.yaw = 0; J.pitch = -0.03; if (MAPA.mirar) { aMundo(MAPA.mirar[0], MAPA.mirar[1], _vm); J.yaw = Math.atan2(-(_vm.x - J.pos.x), -(_vm.z - J.pos.z)); J.pitch = 0.05; } } else J.pitch = -0.03;
  J.vidaMax = 100; J.vida = 100; J.blindaje = 0; J.lento = 0;
  oleada = 0; puntos = 0; pesos = 0; bajas = 0; porSalir = 0; descanso = 2.5; tiempo = 0; jefe = null; jefePendiente = null; tiendaT = 0; comboN = 0; comboT = 0;
  tiene = new Set(modoPlay ? cfgPlay.armas : modoInf ? armasInf : modoHist ? perfil.historia.armas : modoContra ? perfil.armasCamp : ['pistola', 'termo']); dios = modoPlay && cfgPlay.invencible; niveles = {}; ventajas = new Set();
  modsInf = {}; regenInf = 0; tiradasInf = 0; eventoInfAct = null; modsHecho = false; colaExpl.length = 0; scene.fog.density = MAPA.atmo.densidad; recalcInf();
  for (const a0 of ARMAS) if (a0.tipo === 'fuego') { const a = A(a0.id); cargador[a.id] = cargMax(a); reserva[a.id] = a.reserva === Infinity ? Infinity : a.cargador * 2; }
  if ((modoPlay && cfgPlay.municion) || modoContra) for (const a0 of ARMAS) if (a0.tipo === 'fuego') reserva[a0.id] = Infinity;
  if (modoPlay) pesos = 99999;
  S = { disparos: 0, aciertos: 0, cabezas: 0, recibido: 0, gastado: 0, porArma: {}, olaSinDano: true, explosionMax: 0, inicio: performance.now(), jefes: 0, logrosNuevos: [] };
  lanzN.molotov = modoContra ? 2 : 1; lanzN.petardo = modoContra ? 3 : 2; if (modoPlay) { lanzN.molotov = 3; lanzN.petardo = 4; } lanzT = 0; ristras.length = 0; hudLanz();
  armaSel = ''; elegirArma(tiene.has('pistola') ? 'pistola' : [...tiene][0], true); recargaT = 0; vineta = 0;
  mundo.setAlba(0); armarBarra(); hud();
}

// ---------- Armas ----------
function elegirArma(id, sinAnim) {
  if (!tiene.has(id) || (id === armaSel && !sinAnim)) return;
  inspT = 0; if (!sinAnim && sonido.mec && A(id).tipo === 'fuego') sonido.mec(id, 'sacar');
  armaSel = id; if (A(id).tipo === 'cuerpo') ultCuerpo = id; else ultFuego = id; recargaT = 0; swingT = 0; swingHecho = true; cargaT = 0; cargaLista = false; comboPaso = 0; culataT = 0;
  cambioT = sinAnim ? 0 : CAMBIO_T; cdArma = Math.max(cdArma, sinAnim ? 0 : 0.2);
  for (const a of ARMAS) modelos[a.id].visible = a.id === id;
  $('mira').className = A(id).tipo === 'fuego' ? 'fuego' : 'melee';
  if (!sinAnim) sonido.clic();
  hud();
}
const CAMBIO_T = 0.36;
function inspeccionar() { const a = A(armaSel); if (estado !== 'jugando' || recargaT > 0 || cambioT > 0 || swingT > 0 || adsK > 0.1) return; inspT = inspT > 0 ? 0 : INSP_T; }
function ciclarArma(dir) {
  const lista = ARMAS.filter(a => tiene.has(a.id));
  const i = lista.findIndex(a => a.id === armaSel);
  elegirArma(lista[(i + dir + lista.length) % lista.length].id);
}
function recargar() {
  const a = A(armaSel);
  if (a.tipo !== 'fuego' || recargaT > 0 || cargador[a.id] >= cargMax(a) || reserva[a.id] <= 0) return;
  recargaT = recargaTotal = tRecarga(a); recN = Math.min(cargMax(a) - cargador[a.id], reserva[a.id]); recVacio = cargador[a.id] <= 0; inspT = 0;
  if (sonido.mec) sonido.mec(a.id, 'inicio'); else sonido.recarga();
}
// v12: vaina expulsada por la ventana del arma (dy: atraso de altura para las largas) y humo de boca
let vainaPend = 0;
function vainaArma(tipo = false, extra = 0, n = 1, suelta = false) {
  ojoJugador(_o, _f, _r, _u);
  for (let k = 0; k < n; k++) {
    if (suelta) ef.vaina(_o.x + _r.x * 0.12 + _f.x * 0.3, _o.y - 0.25, _o.z + _r.z * 0.12 + _f.z * 0.3, (Math.random() - .5) * 0.8, -0.4 - Math.random() * 0.4, (Math.random() - .5) * 0.8, tipo);
    else ef.vaina(_o.x + _r.x * 0.22 + _f.x * 0.5, _o.y - 0.2 + extra * 0.1, _o.z + _r.z * 0.22 + _f.z * 0.5, _r.x * (2.2 + extra * 2) + _f.x * 0.3 + (Math.random() - .5) * 0.6, 1.2 + Math.random() * 0.7, _r.z * (2.2 + extra * 2) + _f.z * 0.3 + (Math.random() - .5) * 0.6, tipo);
  }
}
function humoBoca(a) {
  if (a.flash === 0) return; ojoJugador(_o, _f, _r, _u);
  const L = a.id === 'fal' || a.id === 'rifle' || a.id === 'escopeta' ? 0.95 : a.id === 'pistola' || a.id === 'revolver' || a.id === 'bengalera' ? 0.55 : 0.75;
  const x = _o.x + _f.x * L + _r.x * 0.14, y = _o.y - 0.12 + _f.y * L, z = _o.z + _f.z * L + _r.z * 0.14, fuerte = a.perdigones > 1 || a.proyectil ? 1.6 : 1;
  ef.humoBoca(x, y, z, _f.x * 0.6, _f.y * 0.6, _f.z * 0.6, a.perdigones > 1 ? 5 : 3, fuerte); if (a.id !== 'gomera') ef.chispaBoca(x, y, z, _f.x, _f.y, _f.z, a.perdigones > 1 ? 7 : 3);
}
function eventoArma(id, e) { // v12: momentos de la animación que suenan o sueltan algo
  if (sonido.mec) sonido.mec(id, e);
  if (e === 'expulsar') { if (id === 'revolver') vainaArma(false, 0, 6 - Math.min(6, cargador.revolver), true); else if (id === 'recortada') vainaArma('rojo', 0, 2, true); }
}

const _o = new THREE.Vector3(), _d = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3(), _fin = new THREE.Vector3(), _u2 = new THREE.Vector3(), _p = new THREE.Vector3();
// rayo contra las esferas de cada zombi (cabeza / torso / piernas; el gateador las tiene acostadas)
const poolGolpe = Array.from({ length: 128 }, () => ({ z: null, t: 0, cab: false, parte: 1 })), porT = (a, b) => a.t - b.t; let nGolpe = 0;
function rayo(o, d, alcance, out, extra = 1) {
  out.length = 0;
  for (const z of zombis) {
    if (!z.vivo) continue;
    const p = z.g.position, e = z.esc, fx = Math.sin(z.g.rotation.y), fz = Math.cos(z.g.rotation.y), H = z.T.hit;
    let mejor = Infinity, cab = false, parte = 1;
    for (let k = 0; k < 3; k++) {
      if (k === 0 && z.sinCabeza) continue;
      const h = H[k], cy = p.y + h[0] * e, r = h[1] * e * extra * (movil ? 1.15 : 1);
      const ox = p.x + fx * h[2] * e - o.x, oy = cy - o.y, oz = p.z + fz * h[2] * e - o.z;
      const tc = ox * d.x + oy * d.y + oz * d.z; if (tc < 0) continue;
      const d2 = ox * ox + oy * oy + oz * oz - tc * tc; if (d2 > r * r) continue;
      const t = tc - Math.sqrt(r * r - d2);
      if (t < mejor) { mejor = t; cab = k === 0; parte = k; }
    }
    if (mejor < alcance) { const h = poolGolpe[nGolpe++ & 127]; h.z = z; h.t = mejor; h.cab = cab; h.parte = parte; out.push(h); } /* sin crear objetos por tiro */
  }
  if (out.length > 1) out.sort(porT);
  return out;
}
// rayo contra autos, contenedores, bancos (cilindros con techo): devuelve la distancia o Infinity
// autos, ómnibus, contenedores y bancos usan su caja real (la bala que pasa por la esquina sigue de largo);
// palmeras y parada, cilindros. Deja la normal de la superficie para chispas y marcas.
const choque = { t: Infinity, c: null, nx: 0, ny: 1, nz: 0 }, _lr = {}, _nc = { x: 0, y: 0, z: 0 };
let rayoN = 0;
const bajoPiso = (o, d, t) => o.y + d.y * t < piso(local(o.x + d.x * t, o.z + d.z * t, _lr).d);
function rayoObstaculos(o, d, alcance) {
  choque.t = Infinity; choque.c = null; rayoN++;
  const a = d.x * d.x + d.z * d.z;
  if (a > 1e-8) for (const c of colisiones) {
    const rb = c.cajas ? c.rb : c.r;
    const ox = o.x - c.x, oz = o.z - c.z, b = ox * d.x + oz * d.z, cc = ox * ox + oz * oz - rb * rb;
    const disc = b * b - a * cc; if (disc < 0) continue;
    let t = (-b - Math.sqrt(disc)) / a; if (t < 0) { if (cc < 0) t = 0; else continue; }
    if (t > alcance || t >= choque.t) continue;
    if (c.cajas) {
      for (const k of c.cajas) {
        if (k.rayo === rayoN) continue; k.rayo = rayoN; // el ómnibus comparte su caja entre varios círculos
        const tk = rayoCaja(o.x, o.y, o.z, d.x, d.y, d.z, k, _nc);
        if (tk < choque.t && tk <= alcance) { choque.t = tk; choque.c = c; choque.nx = _nc.x; choque.ny = _nc.y; choque.nz = _nc.z; }
      }
      continue;
    }
    if (o.y + d.y * t > c.top) continue;
    choque.t = t; choque.c = c;
    const hx = o.x + d.x * t - c.x, hz = o.z + d.z * t - c.z, l = Math.hypot(hx, hz) || 1; choque.nx = hx / l; choque.ny = 0; choque.nz = hz / l;
  }
  // el piso y el muro también frenan (tiros hacia abajo): se marcha por el rayo y se afina con bisección
  if (d.y < -0.005) {
    const tMax = Math.min(alcance, choque.t, (o.y + 1.2) / -d.y);
    let tPrev = 0;
    for (let t = 0.5; t < tMax; t += 0.4) {
      if (bajoPiso(o, d, t)) {
        let lo = tPrev, hi = t;
        for (let k = 0; k < 7; k++) { const m = (lo + hi) * 0.5; if (bajoPiso(o, d, m)) hi = m; else lo = m; }
        choque.t = hi; choque.c = null;
        const dHi = local(o.x + d.x * hi, o.z + d.z * hi, _lr).d, iHi = _lr.i, fHi = piso(dHi);
        const dLo = local(o.x + d.x * lo, o.z + d.z * lo, _lr).d, fLo = piso(dLo);
        if (fHi > fLo + 0.05 && o.y + d.y * lo < fHi) { const n = muestras[iHi].n, sg = dLo > dHi ? 1 : -1; choque.nx = n.x * sg; choque.ny = 0; choque.nz = n.z * sg; } // costado del muro / cordón
        else { choque.nx = 0; choque.ny = 1; choque.nz = 0; }
        break;
      }
      tPrev = t;
    }
  }
  return choque;
}
// rayo contra cadáveres (pecho y cadera): se les puede seguir pegando y reaccionan
let cadT = Infinity;
function rayoCadaver(o, d, tMax) {
  let mejor = null; cadT = tMax;
  for (const z of zombis) {
    if (z.vivo || z.hundir) continue;
    const P = fis.puntos(z); if (!P) continue;
    for (let s = 0; s < 2; s++) {
      const i = s ? 0 : 6, cx = (P[i] + P[i + 3]) * 0.5, cy = (P[i + 1] + P[i + 4]) * 0.5, cz = (P[i + 2] + P[i + 5]) * 0.5, r = 0.27 * z.esc;
      const ox = cx - o.x, oy = cy - o.y, oz = cz - o.z, tc = ox * d.x + oy * d.y + oz * d.z; if (tc < 0) continue;
      const d2 = ox * ox + oy * oy + oz * oz - tc * tc; if (d2 > r * r) continue;
      const t = tc - Math.sqrt(r * r - d2); if (t < cadT) { cadT = t; mejor = z; }
    }
  }
  return mejor;
}
const _candG = new Array(24).fill(null);
const colisionarPunto = (P, r, yPrev) => { let res = 0; const n = fis.grilla.buscar(P[0], P[2], r, _candG); for (let q = 0; q < n; q++) res = sacarPunto(P, 0, r, yPrev, _candG[q]) || res; return res; };
// impacto: dónde pegó el golpe que mata (para repartir el empujón del ragdoll); perdigonesN: cuántos perdigones de la escopeta entraron
let impacto = null, perdigonesN = 1, nAcum = 0;
const poolAcum = []; for (let i = 0; i < 16; i++) poolAcum.push({ d: 0, cab: false, t: 0, parte: 1, n: 0, p: new THREE.Vector3() });
const _imp = new THREE.Vector3(), _px4 = new Uint8Array(4);
const golpes = [], danoAcum = new Map(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion();
function ojoJugador(o, f, r, u) {
  o.set(J.pos.x, J.pos.y + 1.65, J.pos.z);
  _q.setFromEuler(_e.set(J.pitch + retroceso * 0.5, J.yaw, 0));
  f.set(0, 0, -1).applyQuaternion(_q); r.set(1, 0, 0).applyQuaternion(_q); u.set(0, 1, 0).applyQuaternion(_q);
}
const sumaArma = (id, k, n = 1) => { const s = S.porArma[id] || (S.porArma[id] = { bajas: 0 }); s[k] = (s[k] || 0) + n; };

function disparar() {
  if (enMoto || cine14) return;
  const a = A(armaSel);
  if (cargador[a.id] <= 0) { if (reserva[a.id] > 0) recargar(); else { sonido.vacio(); aviso('¡Sin balas! Usá otra arma'); } cdArma = 0.25; return; }
  cargador[a.id]--; tirosN++; inspT = 0; cdArma = cadenciaDe(a); S.disparos++; oir(J.pos.x, J.pos.z, (a.id === 'rifle' ? 70 : a.id === 'escopeta' ? 55 : 45) * (a.ruido || 1) * (modoMVD && mvdRun && mvdRun.silenciador && a.id === 'pistola' ? 0.22 : 1)); // v13: silenciador de botella
  const suerte = a.suerte && cargador[a.id] === 0; /* Infinito: la última del tambor */
  ojoJugador(_o, _f, _r, _u); // la bala sale antes de que el retroceso levante la mira
  sonido[a.sonido](); flashT = 0.05; kick = 1 - 0.45 * adsK; retroceso += a.retroceso * (1 - 0.4 * adsK); shake = Math.max(shake, a.retroceso * 0.8 * (1 - 0.5 * adsK));
  { const fl = modelos[a.id].userData.flash; fl.scale.setScalar(fl.userData.e || (fl.userData.e = fl.scale.x)); fl.scale.multiplyScalar((0.8 + Math.random() * 0.45) * (a.flash ?? 1)); } // fogonazo distinto cada tiro
  humoBoca(a);
  if (a.proyectil) { dispararProyectil(a); return; }
  if (a.id !== 'revolver' && a.id !== 'recortada' && a.id !== 'rifle' && !a.sinVaina) vainaArma(a.id === 'escopeta' ? 'rojo' : false, a.id === 'escopeta' ? 0.25 : 0);
  if (a.id === 'rifle') vainaPend = 0.3 * cadenciaDe(a); // la del rifle sale cuando se abre el cerrojo
  if (a.id === 'escopeta' || a.id === 'rifle') vibrar(25);
  danoAcum.clear();
  let acerto = false, rebotes = 0, maderas = 0, piedras = 0;
  for (let p = 0; p < a.perdigones; p++) {
    const ang = Math.random() * Math.PI * 2, rad = a.disp * Math.sqrt(Math.random()) * (J.mov > 0.5 && adsK < 0.5 ? 1.5 : 1) * (1 - 0.72 * adsK); /* v9: apuntando, la bala va donde mirás */
    _d.copy(_f).addScaledVector(_r, Math.cos(ang) * rad).addScaledVector(_u, Math.sin(ang) * rad).normalize();
    rayo(_o, _d, a.alcance, golpes, movil && AJ.asistencia ? 1.2 : 1);
    const ob = rayoObstaculos(_o, _d, a.alcance);
    let fin = Math.min(a.alcance * 0.6, ob.t);
    const n = Math.min(golpes.length, a.atraviesa || 1);
    for (let k = 0; k < n; k++) {
      const h = golpes[k]; if (h.t > ob.t) break; // el auto se comió la bala
      const mult = (h.cab ? (a.perdigones > 1 ? 1.4 : 2.3) * (ventajas.has('ojo') ? 1.5 : 1) * (a.cabeza || 1) : 1) * (suerte ? 3 : 1);
      let prev = danoAcum.get(h.z);
      if (!prev) { prev = poolAcum[nAcum++ % poolAcum.length]; prev.d = 0; prev.cab = false; prev.t = h.t; prev.parte = h.parte; prev.n = 0; prev.p.copy(_o).addScaledVector(_d, h.t); danoAcum.set(h.z, prev); }
      prev.d += danoDe(a) * mult; prev.cab = prev.cab || h.cab; if (h.parte === 0) prev.parte = 0; prev.n++;
      fin = h.t; acerto = true;
      _fin.copy(_o).addScaledVector(_d, h.t);
      salpicar(_fin.x, _fin.y, _fin.z, h.cab ? 10 : 5, 3, _d.x * 3, _d.z * 3);
    }
    // ¿le pegó a un cadáver antes que a otra cosa? reacciona y salpica
    if (!n || golpes[0].t > ob.t) {
      const cz = rayoCadaver(_o, _d, Math.min(ob.t, a.alcance * 0.6));
      if (cz) {
        fin = cadT; _fin.copy(_o).addScaledVector(_d, cadT);
        salpicar(_fin.x, _fin.y, _fin.z, 6, 2.5, _d.x * 2, _d.z * 2);
        if (cz.tiro !== S.disparos) { cz.tiro = S.disparos; patearCadaver(cz, _d, a.id === 'escopeta' ? 3.5 : a.id === 'rifle' ? 2.5 : 1.4, _fin); if (Math.random() < 0.5) sonido.carne(); }
      }
    }
    if (fin === ob.t && ob.t < a.alcance && (!golpes.length || golpes[0].t > ob.t)) { // chispazo y marca contra el obstáculo
      _fin.copy(_o).addScaledVector(_d, ob.t);
      const c = ob.c, mat = c ? (c.metal ? 'metal' : c.madera ? 'madera' : 'piedra') : 'piedra';
      if (p % 3 === 0) {
        ef.impacto(_fin, ob.nx, ob.nz, mat, ob.ny, pisoEn(_fin.x + ob.nx * 0.3, _fin.z + ob.nz * 0.3));
        fis.marcas.marca(_fin, ob.nx, ob.ny, ob.nz, mat === 'metal' ? 0 : mat === 'madera' ? 1 : 2);
      }
      if (mat === 'metal') rebotes++; else if (mat === 'madera') maderas++; else piedras++;
    }
    if (p < 3) { _fin.copy(_o).addScaledVector(_d, fin); _u2.copy(_o).addScaledVector(_r, 0.15).addScaledVector(_u, -0.12).addScaledVector(_f, 0.5); trazar(_u2, _fin); }
  }
  if (rebotes) Math.random() < 0.5 ? sonido.rebote() : sonido.chapa();
  if (maderas) sonido.madera(); else if (piedras && !rebotes) sonido.piedra();
  if (acerto) S.aciertos++;
  danoAcum.forEach((v, z) => { impacto = v.p; perdigonesN = v.n; herir(z, v.d, v.cab, _f, a.empuje || (a.id === 'rifle' ? 2 : 0.6), false, a.id, v.parte); if (a.aturde && z.vivo && !z.T.jefe) { z.aturdido = Math.max(z.aturdido, a.aturde); z.prep = 0; } if (modoInf) { impacto = null; alPegar(z, a, v.p, suerte); } });
  impacto = null; perdigonesN = 1;
  if (cargador[a.id] === 0 && reserva[a.id] > 0) setTimeout(() => { if (armaSel === a.id && estado === 'jugando') recargar(); }, 250);
}

// v8: armas que tiran un proyectil (lanzagarrafas en arco, bengala casi recta): apunta a lo primero que cruza la mira
function dispararProyectil(a) {
  rayo(_o, _f, a.alcance, golpes, 1); const ob = rayoObstaculos(_o, _f, a.alcance);
  let t = Math.min(a.alcance, ob.t); if (golpes.length && golpes[0].t < t) t = golpes[0].t;
  t = Math.max(2.5, t);
  _fin.copy(_o).addScaledVector(_f, t); const yp = pisoEn(_fin.x, _fin.z); if (_fin.y < yp) _fin.y = yp;
  _u2.copy(_o).addScaledVector(_r, 0.14).addScaledVector(_u, -0.08).addScaledVector(_f, 0.7);
  const garrafa = a.proyectil === 'garrafa', vuelo = garrafa ? Math.max(0.35, t / 24) : Math.max(0.12, t / 42);
  const fd = danoDe(a) / (BASE(a.id).dano || 1); /* mods de daño también en bengala y garrafa */
  ef.lanzar(a.proyectil, _u2, _fin, vuelo, (garrafa ? 40 : 16) * fd, a.radio || 2.4, yp, true, garrafa ? 9 : 3);
  if (garrafa) vibrar(40);
  if (cargador[a.id] === 0 && reserva[a.id] > 0) setTimeout(() => { if (armaSel === a.id && estado === 'jugando') recargar(); }, 300);
}
function golpear(pesado = false, frac = 1) { if (enMoto) return; // cuerpo a cuerpo: arranca el swing, el impacto llega al 40% (v9: combo de 3 y golpe cargado)
  const a = A(armaSel), cad = cadenciaDe(a);
  if (pesado) {
    golpeAct.anim = (a.pesado || PESADO_DEF).anim; golpeAct.pesado = true; golpeAct.fin = false; golpeAct.frac = frac;
    swingTot = Math.max(0.42, Math.min(0.75, cad * 1.05)); cdArma = swingTot + 0.06; comboPaso = 0; sonido.swingPesado();
  } else {
    const set = setDe(a); if (tiempo > comboHasta) comboPaso = 0;
    golpeAct.anim = set[comboPaso % set.length]; golpeAct.pesado = false; golpeAct.frac = 0; golpeAct.fin = comboPaso === 2 && set.length > 1;
    swingTot = cad * (golpeAct.fin ? 1.15 : 1); cdArma = swingTot; comboPaso = (comboPaso + 1) % 3; comboHasta = tiempo + swingTot + 0.45; sonido.swing();
  }
  swingT = swingTot; swingHecho = false;
}
let interactuarFn = null; /* la historia engancha acá (E / botón de interactuar) */
function interactuar() { if (interactuarFn) interactuarFn(); }
function golpeRapido() { // v9: golpe rápido. Con un arma de fuego, culatazo; con una de cuerpo a cuerpo, golpe normal
  if (enMoto) return;
  if (estado !== 'jugando' || cambioT > 0) return;
  const a = A(armaSel);
  if (a.tipo === 'cuerpo') { if (cdArma <= 0 && cargaT <= 0 && !a.continuo) golpear(); return; }
  if (culataT > 0 || recargaT > 0) return;
  culataT = 0.5; culataHecho = false; cdArma = Math.max(cdArma, 0.5); sonido.swing();
}
function sierra(a) { // motosierra: mientras está apretado, un diente cada 0,09 s
  cdArma = cadenciaDe(a); golpeAct.anim = 'sierra'; golpeAct.pesado = false; golpeAct.fin = false; sonido.motosierra(); impactoMelee();
}
function impactoMelee(aOtra) {
  const a = aOtra || A(armaSel); oir(J.pos.x, J.pos.z, a.continuo ? 30 : agachK > 0.5 && modoMVD ? 3 : 12); // v13: agachado, el golpe casi no se oye
  _f.set(-Math.sin(J.yaw), 0, -Math.cos(J.yaw));
  const G = aOtra ? GOLPE_SIMPLE : golpeAct, P = G.pesado ? (a.pesado || PESADO_DEF) : null, fr = P ? 0.55 + 0.45 * G.frac : 1;
  const multD = P ? P.dano * fr * (1 + 0.3 * nv(a.id, 'peso')) : G.fin ? 1.35 : 1, multE = P ? P.empuje * fr : G.fin ? 1.5 : 1;
  const alc = a.alcance * (1 + 0.12 * nv(a.id, 'alcance')) + (P ? P.alcance || 0 : 0), arco = P && P.arco ? P.arco : a.arco + (G.fin && G.anim === 'giro' ? 0.45 : 0);
  const atrav = P && P.atraviesa ? P.atraviesa : a.atraviesa, aturde = P && P.aturde ? P.aturde : a.aturde, corta = a.corta || a.id === 'machete';
  let alguno = false, nGolpes = 0;
  const lista = atrav ? zombis.filter(z => z.vivo).sort((u, v) => u.g.position.distanceToSquared(J.pos) - v.g.position.distanceToSquared(J.pos)) : zombis; // el espeto: los más cercanos primero
  for (const z of lista) {
    if (!z.vivo) continue;
    const dx = z.g.position.x - J.pos.x, dz = z.g.position.z - J.pos.z, dist = Math.hypot(dx, dz);
    if (dist > alc + 0.35 * z.esc) continue;
    if ((dx * _f.x + dz * _f.z) / (dist || 1) < Math.cos(arco + 0.25)) continue;
    if (atrav && nGolpes++ >= atrav) break;
    _d.set(dx / (dist || 1), 0, dz / (dist || 1));
    const cab = (J.pitch > 0.15 && corta) || (z.tipo === 'gateador' && !corta && J.pitch < -0.3) || !!(P && P.degolla);
    const parte = z.tipo === 'gateador' ? (J.pitch < -0.3 ? 0 : 1) : J.pitch > 0.15 ? 0 : J.pitch < -0.32 ? 2 : 1;
    if (parte === 0 && a.id !== 'machete') sonido.crujido();
    impacto = _imp.set(z.g.position.x - _d.x * 0.25 * z.esc, z.g.position.y + (parte === 0 ? 1.65 : parte === 2 ? 0.5 : 1.15) * z.esc, z.g.position.z - _d.z * 0.25 * z.esc);
    const crit = a.critico && Math.random() < a.critico ? 3 : 1; if (crit > 1) flotante('¡CRÍTICO!');
    const remate = rematarSigilo(z); if (remate) { flotante('🗡 ¡Remate silencioso!'); mvdRun.remates = (mvdRun.remates || 0) + 1; }
    fuerzaMelee = multE; herir(z, remate ? 9999 : danoDe(a) * multD * crit, cab || remate, _d, empujeDe(a) * multE, true, a.id, parte); impacto = null; fuerzaMelee = 1;
    if (aturde && z.vivo && !z.T.jefe) { z.aturdido = Math.max(z.aturdido, aturde); z.prep = 0; }
    if (a.engancha && z.vivo && !z.T.jefe) { z.aturdido = Math.max(z.aturdido, 0.8); z.prep = 0; if (dist > 1.8) { z.kb.x -= _d.x * Math.min(9, (dist - 1.2) * 3.2); z.kb.z -= _d.z * Math.min(9, (dist - 1.2) * 3.2); } } // la caña: lo trae para vos
    if (modoInf) alPegar(z, a, _imp, false);
    salpicar(z.g.position.x, z.g.position.y + 1.3 * z.esc, z.g.position.z, P ? 22 : a.continuo ? 5 : 12, P ? 6 : 4, _d.x * 3, _d.z * 3);
    if (a.continuo && Math.random() < 0.3) sonido.carne();
    alguno = true;
  }
  if (P && P.onda) { // palazo al piso: onda que tumba a los que estén alrededor (aunque estén atrás)
    const R = P.onda * (a.ondaMult || 1); _imp.set(J.pos.x + _f.x * 1.6, J.pos.y + 0.05, J.pos.z + _f.z * 1.6); ef.golpeSuelo(_imp, R);
    for (const z of zombis) { if (!z.vivo || z.T.jefe) continue; const dx = z.g.position.x - _imp.x, dz = z.g.position.z - _imp.z, d = Math.hypot(dx, dz); if (d > R) continue;
      _d.set(dx / (d || 1), 0, dz / (d || 1)); fuerzaMelee = 1.6; herir(z, danoDe(a) * 0.6 * fr, false, _d, 9 * (1 - d / R) + 4, true, a.id, 2); fuerzaMelee = 1; if (z.vivo) { z.aturdido = Math.max(z.aturdido, 1.1); z.prep = 0; } alguno = true; }
    shake = Math.max(shake, 1); sonido.pisoton && sonido.pisoton();
  }
  if (alguno) {
    sonido[a.sonido] ? sonido[a.sonido]() : sonido.golpe(); shake = Math.max(shake, P ? 0.75 : a.continuo ? 0.18 : 0.35); kick = P ? 1 : 0.6; vibrar(P ? 70 : a.continuo ? 12 : 30); S.aciertos++;
    // golpe con peso: el juego se frena un instante y la cámara acompaña el impacto (más largo en el remate del combo y en el cargado)
    const pesada = a.id === 'sarten' || a.id === 'bate' || a.id === 'pala' || a.id === 'hacha' || a.id === 'remo' || a.id === 'hockey';
    parada = Math.max(parada, a.continuo ? 0.012 : P ? 0.07 + 0.04 * G.frac : G.fin ? 0.06 : pesada ? 0.05 : 0.035);
    const k = P ? 2 : G.fin ? 1.4 : 1, lado = G.anim === 'rev' ? -1 : 1;
    camGolpeR += (pesada ? 0.055 : 0.035) * k * lado * (a.continuo ? 0.2 : 1); camGolpeP -= (pesada ? 0.03 : 0.018) * k * (G.anim === 'vert' ? 1.8 : 1);
    if (P) { lenta = Math.max(lenta, 0.12); }
  } else if (P) shake = Math.max(shake, 0.25);
  S.disparos++;
}

const _gv = new THREE.Vector3();
const GM = () => AJ.gore === 'bestia' ? 1 : 0.4; // v9.1: nivel de gore
// ---- v9.1 gore: muñones que chorrean, trozos, manchas en paredes/autos, sangre en pantalla y en el arma ----
const _gs = new THREE.Vector3(), _gd = new THREE.Vector3(), _go = new THREE.Vector3();
const chorros = Array.from({ length: 10 }, () => ({ z: null, b: '', t: 0, gt: 0 }));
function chorrear(z, b, t = 1.5) {
  let c = chorros.find(x => x.t <= 0) || chorros[0]; c.z = z; c.b = b; c.t = t * (0.7 + GM() * 0.5); c.gt = 0;
}
function posMunon(z, b, out) {
  const n = b === 'c' ? z.cabeza : b[0] === 'b' ? z.hombros[+b[1]] : z.caderas[+b[1]];
  n.getWorldPosition(out); if (b[0] === 'b') out.y -= 0.1; else if (b[0] === 'p') out.y -= 0.15;
  return out;
}
function simChorros(dt) {
  for (const c of chorros) {
    if (c.t <= 0) continue; c.t -= dt; const z = c.z; if (!z || z.hundir || c.t <= 0) { c.t = 0; continue; }
    posMunon(z, c.b, _gs);
    const f = Math.min(1, c.t / 0.5), a = c.t * 7, n = AJ.gore === 'bestia' ? 2 : 1;
    salpicar(_gs.x, _gs.y, _gs.z, n, 2.6 * f, Math.sin(a) * 0.9, Math.cos(a) * 0.9);
    if ((c.gt -= dt) <= 0) { c.gt = 0.28; fis.sangre.gota(_gs.x + (Math.random() - .5) * 0.8, _gs.z + (Math.random() - .5) * 0.8, 0.14 + Math.random() * 0.14, z.cSangre); if (Math.random() < 0.5) manchaSup(_gs, Math.sin(a), Math.cos(a), 1); }
  }
}
// mancha de sangre en pared/auto: tira un rayo corto al lado y deja la marca (pool de fisica.marcas)
function manchaSup(p, dx, dz, n) {
  for (let k = 0; k < n; k++) {
    const a = Math.atan2(dz, dx) + (Math.random() - .5) * 2.2; _gd.set(Math.cos(a), (Math.random() - .35) * 0.6, Math.sin(a)).normalize();
    rayoObstaculos(p, _gd, 3.2);
    if (choque.t < 3.2 && choque.t > 0.05) { _go.copy(p).addScaledVector(_gd, choque.t); fis.marcas.marca(_go, choque.nx, choque.ny, choque.nz, 3); }
  }
}
function trozos(p, n, dir, z, vel = 5) {
  n = Math.round(n * GM()); const col = Math.random() < 0.6 ? z.cSangre : z.cPiel;
  for (let k = 0; k < n; k++) ef.gib(p, _gv.set(dir.x * vel * 0.6 + (Math.random() - .5) * vel, 2 + Math.random() * vel * 0.8, dir.z * vel * 0.6 + (Math.random() - .5) * vel), Math.random() < 0.6 ? z.cSangre : z.cPiel, false, 'trozo');
}
const sp = [...document.querySelectorAll('#sangre-pantalla i')]; let spI = 0;
function sangrePantalla(k) {
  if (!sp.length) return; const e = sp[spI = (spI + 1) % sp.length], s = (110 + Math.random() * 150) * k;
  e.style.transition = 'none'; e.style.opacity = Math.min(0.95, 0.5 + k * 0.4); e.style.width = e.style.height = s + 'px';
  e.style.left = (8 + Math.random() * 78) + '%'; e.style.top = (8 + Math.random() * 70) + '%'; e.style.transform = `translateY(0) rotate(${Math.random() * 360 | 0}deg)`;
  void e.offsetWidth; e.style.transition = 'opacity 3.2s ease-in 0.6s, transform 4s ease-in'; e.style.opacity = 0; e.style.transform = `translateY(${30 + Math.random() * 50}px) rotate(${Math.random() * 360 | 0}deg)`;
}
// sangre en el arma (viewmodel): manchitas oscuras que quedan hasta que se desvanecen
let sangreArma = 0; const bbArma = {}, _m4g = new THREE.Matrix4();
const texMancha = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#7a0606'; x.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, r = 9 + (i * 7 % 5) * 1.6; x.lineTo(16 + Math.cos(a) * r, 16 + Math.sin(a) * r); } x.fill(); x.fillStyle = '#b01010'; x.beginPath(); x.arc(14, 14, 4, 0, 7); x.fill(); return new THREE.CanvasTexture(c); })();
const manchasArma = Array.from({ length: 9 }, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: texMancha, depthTest: false, transparent: true, opacity: 0.95 })); m.renderOrder = 9; m.visible = false; m.userData.r = [Math.random(), Math.random(), Math.random(), 0.012 + Math.random() * 0.022]; return m; });
function ensuciarArma(k) { sangreArma = Math.min(1, sangreArma + k); }
function simSangreArma(dt) {
  if (sangreArma > 0) sangreArma = Math.max(0, sangreArma - dt * 0.012);
  const n = Math.ceil(sangreArma * manchasArma.length), mod = modelos[armaSel];
  let b = bbArma[armaSel];
  if (!b && n && mod && estado === 'jugando') { mod.updateWorldMatrix(true, true); b = bbArma[armaSel] = new THREE.Box3().setFromObject(mod).applyMatrix4(_m4g.copy(mod.matrixWorld).invert()); }
  for (let i = 0; i < manchasArma.length; i++) {
    const m = manchasArma[i]; m.visible = !!b && i < n && estado === 'jugando';
    if (m.visible) {
      if (m.parent !== mod) mod.add(m);
      const r = m.userData.r; m.position.set(b.min.x + (b.max.x - b.min.x) * (0.42 + r[0] * 0.16), b.min.y + (b.max.y - b.min.y) * (0.45 + r[1] * 0.2), b.min.z + (b.max.z - b.min.z) * (0.25 + r[2] * 0.5)); m.scale.setScalar(r[3] * (0.6 + sangreArma));
    }
  }
}
function cortarPierna(z, j, dir) {
  if (z.sinPierna[j] || z.tipo === 'gateador') return;
  z.sinPierna[j] = true; z.f['munP' + j] = true; z.f['hP' + j] = false;
  z.caderas[j].getWorldPosition(_fin); _fin.y -= 0.25;
  _gv.set(dir.x * 3 + (Math.random() - .5) * 3, 2.5 + Math.random() * 2, dir.z * 3 + (Math.random() - .5) * 3);
  ef.gib(_fin, _gv, z.cPiel, false, 'pierna');
  salpicar(_fin.x, _fin.y + 0.2, _fin.z, Math.round(16 * GM()), 4);
  fis.sangre.gota(_fin.x + dir.x * 0.4, _fin.z + dir.z * 0.4, 0.34, z.cSangre);
  trozos(_fin, 2, dir, z, 4); chorrear(z, 'p' + j); manchaSup(_fin, dir.x, dir.z, 2);
  if (z.sinPierna[1 - j]) { z.vida = 0; return; } // sin las dos piernas se desangra en el acto
  z.rengo = 1 + (j ? 1 : 0.1); z.velMult = Math.min(z.velMult, 0.1); z.tropiezo = 0.6; z.tropLado = j;
}
function heridaPermanente(z, parte, dir) {
  if (z.T.jefe) return;
  const f = z.f;
  if (parte === 1) { const k = ['hT1', 'hT2', 'hT3'][(Math.random() * 3) | 0]; f[k] = true; }
  else if (parte === 2) { const j = Math.random() < 0.5 ? 0 : 1; if (!z.sinPierna[j]) f['hP' + j] = true; }
  else if (parte === 0 && Math.random() < 0.3) f.ojoCol = true;
  else { const j = Math.random() < 0.5 ? 0 : 1; if (!z.sinBrazo[j]) f['hB' + j] = true; }
}
function volarCabeza(z, dir) {
  if (z.sinCabeza) return; z.sinCabeza = true; z.f.munC = true; z.f.ojoCol = false; z.cab.getWorldPosition(_p);
  ef.gib(_p, _gv.set(dir.x * 3 + (Math.random() - .5) * 2, 5, dir.z * 3 + (Math.random() - .5) * 2), z.cPiel, true);
  salpicar(_p.x, _p.y, _p.z, Math.round(30 * GM()) + 6, 5); sonido.crujido();
  fis.sangre.gota(_p.x + dir.x * 1.2, _p.z + dir.z * 1.2, 0.45, z.cSangre);
  trozos(_p, 3, dir, z, 4); chorrear(z, 'c', 1.8); manchaSup(_p, dir.x, dir.z, 3);
}
function cortarBrazo(z, j, dir) {
  if (z.sinBrazo[j]) return;
  z.sinBrazo[j] = true;
  z.manos[j].getWorldPosition(_p); z.hombros[j].getWorldPosition(_fin);
  _gv.set(dir.x * 4 + (Math.random() - .5) * 3, 3 + Math.random() * 2, dir.z * 4 + (Math.random() - .5) * 3);
  ef.gib(_fin.lerp(_p, 0.5), _gv, z.cPiel, false);
  salpicar(_fin.x, _fin.y, _fin.z, 14, 4);
  fis.sangre.gota(_fin.x + dir.x * 0.4, _fin.z + dir.z * 0.4, 0.3, z.cSangre);
  z.f['munB' + j] = true; z.f['hB' + j] = false; trozos(_fin, 2, dir, z, 4); chorrear(z, 'b' + j); manchaSup(_fin, dir.x, dir.z, 2);
}
function herir(z, dano, cab, dir, empuje, melee, arma, parte = cab ? 0 : 1) {
  if (!z.vivo) return;
  if (z.aturdido > 0 && z.tipo === 'patovica') dano *= 1.6; // golpeado contra un auto: punto débil
  if (z.tipo === 'garrafero' && z.cargaG > 0) z.rackDano += dano;
  if (z.enganche > 0) z.engDano += dano; // si le pegás mientras te arrastra, te suelta // con la carga prendida, las garrafas de la espalda son el punto débil
  if (z.aturdido > 0 && (z.tipo === 'garrafero' || z.tipo === 'lubolo')) dano *= 1.4;
  if (z.marcaT > tiempo) dano *= 1.25; // v9.1: marcado por Cimarrón
  z.vida -= dano; z.flash = 0.1;
  const jefeZ = z.T.jefe;
  z.velMult = jefeZ ? 0.8 : melee ? 0.1 : 0.45;
  z.flinch = Math.min(jefeZ ? 0.05 : 0.22, 0.05 + dano / z.vidaMax * 0.5);
  if (melee && !jefeZ && z.prep > 0 && empuje > 8) z.prep = 0; // un buen golpe interrumpe el ataque
  // reacción según dónde pegó (los jefes y el tanque casi ni se mueven)
  if (!z.sube) {
    const fuerza = Math.min(1, 0.35 + dano / Math.max(40, z.vidaMax * 0.6)), red = jefeZ ? 0.3 : z.tipo === 'tanque' ? 0.6 : 1;
    if (parte === 0) { z.snap = Math.min(1, z.snap + (0.55 + fuerza * 0.45) * red); z.snapDir.x = Math.random() < 0.5 ? -1 : 1; }
    else if (parte === 2 && !jefeZ) {
      z.tropiezo = 0.6 * red; z.tropLado = Math.random() < 0.5 ? 0 : 1; z.velMult = Math.min(z.velMult, 0.12);
      z.danoPiernas += dano; if (!z.rengo && z.tipo !== 'gateador' && z.danoPiernas > z.vidaMax * 0.3) z.rengo = 1 + Math.random();
    } else {
      const fx = Math.sin(z.g.rotation.y), fz = Math.cos(z.g.rotation.y);
      z.tamb = (0.2 + fuerza * 0.15) * red; z.tambLado = (fx * dir.z - fz * dir.x) > 0 ? 1 : -1;
    }
  }
  // la sangre queda en el piso, detrás del zombi
  if (!z.sube && Math.random() < (melee ? 0.9 : 0.55)) {
    const dl = Math.hypot(dir.x, dir.z) || 1, k = (melee ? 0.4 : 0.6) + Math.random() * (melee ? 0.6 : 1.2);
    fis.sangre.gota(z.g.position.x + dir.x / dl * k, z.g.position.z + dir.z / dl * k, (0.16 + Math.random() * 0.22) * Math.min(1.6, z.esc), z.cSangre);
  }
  const kbm = jefeZ ? 0.05 : z.tipo === 'tanque' ? 0.35 : 1;
  z.kb.x += dir.x * empuje * kbm; z.kb.z += dir.z * empuje * kbm;
  hitT = 0.12; hitTipo = cab ? 'cab' : '';
  if (!melee) cab ? sonido.cabeza() : sonido.carne();
  // desmembrar: escopetazo, rifle o machete pueden arrancar un brazo
  const bA = arma && melee ? A(arma) : null, cortaA = bA && bA.corta ? (arma === 'machete' ? 0.4 : bA.corta * (fuerzaMelee > 1.5 ? 2 : 1)) : arma === 'machete' ? 0.4 : 0;
  const gm = GM(), cerca = Math.hypot(z.g.position.x - J.pos.x, z.g.position.z - J.pos.z);
  if (!jefeZ && z.vida > 0 && !(z.cortaCD > tiempo)) {
    const pesada = !melee && (arma === 'escopeta' || arma === 'recortada') && cerca < 7;
    const pc = cortaA ? cortaA * (arma === 'motosierra' ? 1.6 : 1) : pesada ? 0.55 : dano >= 60 ? 0.3 : 0;
    if (pc && Math.random() < pc * gm * (z.postura === 0 ? 1 : 1)) {
      z.cortaCD = tiempo + (arma === 'motosierra' ? 0.3 : 0.08);
      if (parte === 0 && cortaA && Math.random() < 0.5) { volarCabeza(z, dir); z.vida = 0; cab = true; }
      else if (parte === 2) cortarPierna(z, Math.random() < 0.5 ? 0 : 1, dir);
      else cortarBrazo(z, Math.random() < 0.5 ? 0 : 1, dir);
    }
    if (pesada && z.vida > 0 && Math.random() < 0.45 * gm) trozos(_p.set(z.g.position.x, z.g.position.y + 1.1, z.g.position.z), 2, dir, z, 5);
  }
  if (!jefeZ && Math.random() < (melee ? 0.55 : 0.3) * gm) heridaPermanente(z, parte, dir);
  if (cerca < 3.2) { if (melee) ensuciarArma(0.22); else if (cerca < 4) ensuciarArma(0.07); if (melee || Math.random() < 0.3 * gm) sangrePantalla(melee ? 1 : 0.7); }
  if (melee || parte === 1) manchaSup(_p.set(z.g.position.x, z.g.position.y + 1.1, z.g.position.z), dir.x, dir.z, Math.random() < 0.5 * gm ? 1 : 0);
  if (jefeZ) { hudJefe(); }
  if (z.vida <= 0) matar(z, cab, dir, melee, arma, false, parte);
}
function matar(z, cab, dir, melee, arma, porExplosion, parte = cab ? 0 : 1) {
  z.vivo = false; z.muerteT = 0; hitT = 0.25; hitTipo = 'mata'; z.quemaT = 0;
  if (estado === 'jugando') { if (cab) diario('cabeza'); if (melee) diario('melee'); if (arma === 'molotov') diario('molotov'); if (arma === 'perro') diario('perro'); if (z.tipo === 'murguista') diario('murga'); if (z.tipo === 'surfista') diario('surf'); }
  if (modoInf && arma && statsInf[arma]) alMatar(z, statsInf[arma]);
  if (modoContra && estado === 'jugando') { const b = T_BONO(z, cab, melee); contraT += b; flotante('+' + b.toFixed(1) + ' s'); }
  const fx = Math.sin(z.g.rotation.y), fz = Math.cos(z.g.rotation.y);
  z.caida = (fx * dir.x + fz * dir.z) > 0 ? -1 : 1;
  const T = z.T;
  let p = T.puntos, txt = '';
  if (cab && !T.jefe) {
    p += 50; txt = '¡A la cabeza!'; S.cabezas++;
    if (z.tipo !== 'tanque' || Math.random() < 0.6) volarCabeza(z, dir);
  }
  if (melee) { p += 25; txt = ['¡A lo bestia!', '¡Tomá!', '¡Ta loco!', '¡De una!', '¡Al horno!'][Math.floor(Math.random() * 5)]; }
  if (porExplosion) { cortarBrazo(z, 0, dir); cortarBrazo(z, 1, dir); if (Math.random() < 0.7 * GM()) cortarPierna(z, Math.random() < 0.5 ? 0 : 1, dir); trozos(_p.set(z.g.position.x, z.g.position.y + 1, z.g.position.z), 8, dir, z, 7); }
  else if (!cab && !T.jefe && (arma === 'escopeta' || arma === 'recortada') && Math.hypot(z.g.position.x - J.pos.x, z.g.position.z - J.pos.z) < 4.5 && Math.random() < 0.6 * GM()) { z.f.hT1 = z.f.hT2 = true; trozos(_p.set(z.g.position.x, z.g.position.y + 1.1, z.g.position.z), 6, dir, z, 6); salpicar(z.g.position.x, z.g.position.y + 1.1, z.g.position.z, Math.round(20 * GM()), 5, dir.x * 3, dir.z * 3); manchaSup(_p, dir.x, dir.z, 3); }
  if (z.tipo === 'tanque') txt = '¡Cayó el grandote!';
  if (z.tipo === 'escupidor') ef.baba(_p.copy(z.g.position).setY(z.g.position.y + 1.4 * z.esc), 14);
  // combo: matar seguido multiplica
  comboN = comboT > 0 ? comboN + 1 : 1; comboT = 2.6;
  const mult = Math.min(5, 1 + Math.floor((comboN - 1) / 2));
  p *= mult;
  const plata = Math.round((PESOS[z.tipo] || 10) * MODO().pesos * (cab ? 1.5 : 1) * (melee ? 1.25 : 1) * (eventoOla ? EVENTOS_OLA[eventoOla].plata : 1));
  puntos += p; pesos += plata; bajas++; S.bajasRonda = (S.bajasRonda || 0) + 1;
  if (modoMVD && z.srcZ && mvdRun && mvdRun.muertosZ) { mvdRun.muertosZ.ids.push(z.srcZ); if (z.srcZ[0] === 'P') (P14().zm = P14().zm || []).push(z.srcZ); } // v14: los que mataste no vuelven a aparecer ese día (ni yendo y viniendo de barrio)
  if (arma) sumaArma(arma, 'bajas');
  flotante('+' + p + (mult > 1 ? ' ×' + mult : ''));
  feed(`${T.nombre}${cab ? ' (cabeza)' : ''}`, '+$' + plata);
  if (txt && !T.jefe) aviso(txt);
  sonido.plata(); $('pesos').classList.remove('pulso'); void $('pesos').offsetWidth; $('pesos').classList.add('pulso');
  if (mult > 1) { $('combo').textContent = 'COMBO ×' + mult; $('combo').style.opacity = 1; }
  if (z.tipo === 'explosivo' && !z.explotado) explotar(z, true);
  if (T.jefe) jefeMuerto(z);
  if (!z.explotado) iniciarCadaver(z, dir, arma, parte, cab, porExplosion);
  else {
    const r = Math.random();
    if (r < 0.1) soltarPickup('balas', z.g.position.x, z.g.position.z);
    else if (r < (J.vida < 50 ? 0.17 : 0.13)) soltarPickup('chivito', z.g.position.x, z.g.position.z);
  }
  if (Math.random() < (lanzN.molotov + lanzN.petardo < 2 ? 0.05 : 0.025)) soltarPickup('lanzable', z.g.position.x + 0.6, z.g.position.z); /* v9.1 */
  if (arma === 'molotov' && (S.porArma.molotov?.bajas || 0) >= 5) logro('asado');
  if (arma === 'perro' && ++perro.bajas >= 25) logro('perro');
  if (z.grupo) { const g = z.grupo; g.vivos--; if (g.vivos > 0) { if (g.furiaT < tiempo) aviso('¡La hinchada se calentó!'); g.furiaT = tiempo + 4; if (!g.t0) g.t0 = tiempo; sonido.pito(); } else { diario('hinchada'); if (tiempo - (g.t0 || tiempo) < 6) logro('hinchada'); } }
  logro('primera');
  if (perfil.bajas + bajas >= 100) logro('cien');
  if (S.cabezas >= 25) logro('cabezas');
  if ((S.porArma.sarten?.bajas || 0) >= 15) logro('sarten');
  if ((S.porArma.termo?.bajas || 0) >= 10) logro('termo');
  hud();
}

// ---------- Cadáveres ----------
// impulso de muerte por arma: [horizontal, vertical] en m/s
const IMPULSO = { pistola: [2.4, 0.7], metralleta: [2.0, 0.5], escopeta: [7.5, 2.6], rifle: [1.6, 0.2], termo: [3.6, 1.1], bate: [5.2, 1.6], machete: [2.4, 0.6], sarten: [8.5, 3.4], revolver: [4.2, 1.2], facon: [2.6, 0.6], llave: [4.4, 1.4], hockey: [6.0, 2.4], cadena: [4.8, 1.6], pala: [8.0, 3.0], hacha: [3.4, 0.9], remo: [7.2, 2.6], motosierra: [2.0, 0.4], espeto: [3.0, 0.8], cana: [3.2, 1.0] };
let fuerzaExpl = 1;
const _cHollin = new THREE.Color(0x0c0a08), _dc = new THREE.Vector3();
function iniciarCadaver(z, dir, arma, parte, cab, expl) {
  const I = IMPULSO[arma] || IMPULSO.pistola;
  let modo = 'normal', h = I[0], v = I[1];
  if (z.T.jefe) { modo = 'jefe'; h = 0; v = 0; }
  else if (expl || arma === 'explosion') { modo = 'explosion'; h = 0.6; v = 0.6; } // el empujón lo da fis.explosion (radial, para todos a la vez)
  else if (arma === 'escopeta') { // más perdigones adentro y más cerca = más empujón
    const d = Math.hypot(z.g.position.x - J.pos.x, z.g.position.z - J.pos.z), k = Math.max(0.45, 1.25 - d / 14) * (0.7 + 0.3 * Math.min(1, perdigonesN / 5)); h *= k; v *= k; }
  else if (arma === 'rifle' || (cab && arma !== 'sarten' && arma !== 'bate')) { modo = 'desplome'; h += 1; v = 0; } // el rifle y los tiros a la cabeza lo apagan en el lugar
  if (z.tipo === 'tanque') { h *= 0.55; v *= 0.5; }
  if (fuerzaMelee !== 1 && modo !== 'jefe') { h *= fuerzaMelee; v *= Math.sqrt(fuerzaMelee); } /* v9: golpe cargado / remate: el cuerpo vuela más */
  h *= 0.85 + Math.random() * 0.3;
  const l = Math.hypot(dir.x, dir.z) || 1;
  fis.iniciar(z, dir.x / l, dir.z / l, h, v, parte, modo, modo === 'explosion' || modo === 'jefe' ? null : impacto);
  z.muerteT = 0; z.arma = arma || (expl ? 'explosion' : null); z.charcoHecho = false;
  limitarCadaveres();
}
function patearCadaver(z, dir, h, punto, v = 0.6) {
  if (z.hundir || !z.yaRag) return;
  const l = Math.hypot(dir.x, dir.z) || 1;
  fis.patear(z, dir.x / l, dir.z / l, h, v, punto);
  z.muerteT = Math.min(z.muerteT, 2);
  if (punto) fis.sangre.gota(punto.x + dir.x / l * 0.5, punto.z + dir.z / l * 0.5, 0.18 + Math.random() * 0.15, z.cSangre);
}
// el pecho toca el piso por primera vez
function golpeCuerpo(z, x, y, zz, vel, pesado) {
  const dj = Math.hypot(x - J.pos.x, zz - J.pos.z);
  if (pesado) { // los jefes caen como un edificio
    ef.golpeSuelo(_dc.set(x, y - 0.3 * z.esc, zz), 6 + z.esc * 1.5); sonido.cae(true); shake = Math.max(shake, Math.max(0.5, 1.4 - dj / 30)); vibrar(160);
    fis.sangre.charco(x, zz, 0.9 * z.esc, z.cSangre, 0.2);
  } else if (vel > 2 && dj < 35) sonido.cae(false, vel);
}
// cuando el cuerpo se queda quieto, se le forma un charco abajo
function charcoCuerpo(z, P) {
  if (z.charcoHecho || estado === 'inicio') return; z.charcoHecho = true;
  const cx = (P[0] + P[3] + P[6] + P[9]) * 0.25, cz = (P[2] + P[5] + P[8] + P[11]) * 0.25;
  fis.sangre.charco(cx, cz, (0.5 + Math.random() * 0.35) * Math.min(2.2, z.esc), z.cSangre, z.T.jefe ? 0.12 : 0.3);
  if (z.sinCabeza) fis.sangre.charco(P[12], P[14], 0.38 * Math.min(2, z.esc), z.cSangre, 0.4);
}
function empezarHundir(z, rapido) {
  if (z.rag) fis.dormir(z.rag);
  fis.alHundir(z);
  z.hundir = true; z.hundirRapido = rapido; z.hundirT = rapido ? 0.8 : 2.8; z.mOk = false;
}
function limitarCadaveres() {
  let n = 0; for (const z of zombis) if (!z.vivo && !z.hundir && z.yaRag) n++;
  const cap = CAL[AJ.calidad].cad;
  while (n > cap) {
    let viejo = null; for (const z of zombis) if (!z.vivo && !z.hundir && z.yaRag && (!viejo || z.muerteT > viejo.muerteT)) viejo = z;
    if (!viejo) break; empezarHundir(viejo, true); n--;
  }
}
function quitarZombi(i) { const z = zombis[i]; fis.soltar(z); zombis.splice(i, 1); poolZ.push(z); }

// explosión: el zombi explosivo (cuando llega o cuando lo matan) daña a todos alrededor
function explotar(z, porJugador) {
  z.explotado = true; z.vivo = false; z.muerteT = 0; z.sinCabeza = true; z.sinBrazo[0] = z.sinBrazo[1] = true;
  const p = z.g.position, R = 4.2;
  ef.explosion(_p.copy(p), R * 1.4); sonido.explosion(); salpicar(p.x, p.y + 1, p.z, 40, 7);
  for (let k = 0; k < 2; k++) ef.gib(_fin.set(p.x, p.y + 1, p.z), _gv.set((Math.random() - .5) * 10, 6, (Math.random() - .5) * 10), z.cPiel, false);
  ef.gib(_fin.set(p.x, p.y + 1.6, p.z), _gv.set((Math.random() - .5) * 8, 8, (Math.random() - .5) * 8), z.cPiel, true);
  // quemado en el piso + salpicón alrededor
  fis.sangre.charco(p.x, p.z, 1.5, _cHollin, 6); fis.sangre.charco(p.x + (Math.random() - .5), p.z + (Math.random() - .5), 1.0, z.cSangre, 4);
  for (let k = 0; k < 5; k++) { const an = Math.random() * 6.28, dd = 1.2 + Math.random() * 2.5; fis.sangre.gota(p.x + Math.cos(an) * dd, p.z + Math.sin(an) * dd, 0.25 + Math.random() * 0.3, z.cSangre); }
  // el propio explosivo sale volando (el empujón se lo da fis.explosion, abajo)
  _d.set(Math.random() - .5, 0, Math.random() - .5).normalize(); iniciarCadaver(z, _d, 'explosion', 1, false, true);
  const dj = Math.hypot(J.pos.x - p.x, J.pos.z - p.z);
  shake = Math.max(shake, Math.max(0.3, 1.2 - dj / 12)); vibrar(dj < 8 ? 120 : 40);
  if (dj < R && estado === 'jugando') recibirDano(z.T.dano * (1 - dj / R * 0.6) * MODO().dano, p.x, p.z);
  let muertos = 0;
  for (const o of zombis) {
    if (!o.vivo || o === z) continue;
    const d = Math.hypot(o.g.position.x - p.x, o.g.position.z - p.z);
    if (d > R) continue;
    _d.set((o.g.position.x - p.x) / (d || 1), 0, (o.g.position.z - p.z) / (d || 1));
    const dano = 140 * (1 - d / R * 0.5);
    const iba = o.vivo;
    o.vida -= dano; o.flash = 0.15; o.kb.x += _d.x * 12; o.kb.z += _d.z * 12;
    if (o.T.jefe) hudJefe();
    if (iba && o.vida <= 0) { matar(o, false, _d, false, porJugador ? 'explosion' : null, true); muertos++; }
  }
  // un solo empujón radial para todos los cuerpos (los recién muertos, los que ya estaban tirados y los pedazos)
  fis.explosion(p.x, p.y + 0.35, p.z, R * 1.3, 7.5);
  ef.empujar(p.x, p.y + 0.35, p.z, R * 1.3, 9);
  if (porJugador) { S.explosionMax = Math.max(S.explosionMax, muertos); if (muertos >= 3) logro('explosion'); }
}

// ---------- Modo Infinito: efectos de los mods ----------
const _u3 = new THREE.Vector3(), _cand = [];
function alPegar(z, a, p, suerte) {
  if (a.fuego && z.vivo) { z.quemaT = 3; z.quemaD = Math.max(z.quemaD || 0, a.fuego); z.quemaArma = a.id; }
  if (a.rebote && Math.random() < a.rebote) rebotar(z, a, p);
  if (a.cadena && Math.random() < a.cadena) descarga(z, a, a.cadenaN || 3);
  if (suerte && colaExpl.length < 96) colaExpl.push(p.x, p.y, p.z, a.napalm ? 1 : 0);
}
function alMatar(z, a) {
  if (a.vampiro && estado === 'jugando') J.vida = Math.min(J.vidaMax, J.vida + a.vampiro);
  if (a.explos && Math.random() < a.explos && colaExpl.length < 96) colaExpl.push(z.g.position.x, z.g.position.y + 1, z.g.position.z, a.napalm ? 1 : 0);
}
function rebotar(z, a, p) { // la bala salta al zombi vivo más cercano (9 m)
  let best = null, bd = 81;
  for (const o of zombis) { if (!o.vivo || o === z) continue; const dx = o.g.position.x - p.x, dz = o.g.position.z - p.z, d = dx * dx + dz * dz; if (d < bd) { bd = d; best = o; } }
  if (!best) return;
  _u2.set(best.g.position.x, best.g.position.y + 1.2 * best.esc, best.g.position.z); trazar(p, _u2, 0xffc060);
  _d.set(_u2.x - p.x, 0, _u2.z - p.z).normalize(); impacto = _u2;
  herir(best, danoDe(a) * 0.6, false, _d, 0.8, false, a.id, 1); impacto = null;
  salpicar(_u2.x, _u2.y, _u2.z, 4, 2, _d.x * 2, _d.z * 2);
  if (a.fuego && best.vivo) { best.quemaT = 3; best.quemaD = Math.max(best.quemaD || 0, a.fuego); best.quemaArma = a.id; }
  if (a.tormenta) descarga(best, a, 2);
}
function descarga(z, a, n) { // rayo que salta a los n más cercanos (6 m) y los aturde
  const p = z.g.position; _u3.set(p.x, p.y + 1.2 * z.esc, p.z); _cand.length = 0;
  for (const o of zombis) if (o.vivo && o !== z && (o.g.position.x - p.x) ** 2 + (o.g.position.z - p.z) ** 2 < 36) _cand.push(o);
  if (!_cand.length) return;
  _cand.sort((u, v) => ((u.g.position.x - p.x) ** 2 + (u.g.position.z - p.z) ** 2) - ((v.g.position.x - p.x) ** 2 + (v.g.position.z - p.z) ** 2));
  ef.chispaAzul(_u3.x, _u3.y, _u3.z, 6); sonido.zap();
  for (let k = 0; k < Math.min(n, _cand.length); k++) {
    const o = _cand[k]; _u2.set(o.g.position.x, o.g.position.y + 1.2 * o.esc, o.g.position.z);
    trazar(_u3, _u2, 0x80c8ff); ef.chispaAzul(_u2.x, _u2.y, _u2.z, 5);
    if (!o.T.jefe) o.aturdido = Math.max(o.aturdido, 0.6);
    _d.set(_u2.x - _u3.x, 0, _u2.z - _u3.z).normalize(); herir(o, Math.max(12, danoDe(a) * 0.35), false, _d, 0.4, false, a.id, 1);
  }
}
function explosionMod(x, y, z, nap) { // bala explosiva: empuja cuerpos vivos y muertos (no lastima al jugador)
  const R = 3.2; _p.set(x, y - 1, z); ef.explosion(_p, R * 1.2); sonido.explosion();
  for (const o of zombis) {
    if (!o.vivo) continue;
    const d = Math.hypot(o.g.position.x - x, o.g.position.z - z); if (d > R) continue;
    _d.set((o.g.position.x - x) / (d || 1), 0, (o.g.position.z - z) / (d || 1));
    o.vida -= 90 * (1 - d / R * 0.5); o.flash = 0.15; o.kb.x += _d.x * 10; o.kb.z += _d.z * 10;
    if (nap) { o.quemaT = 3; o.quemaD = Math.max(o.quemaD || 0, 16); o.quemaArma = null; }
    if (o.T.jefe) hudJefe();
    if (o.vida <= 0) matar(o, false, _d, false, 'explosion', true);
  }
  fis.explosion(x, y - 0.65, z, R * 1.3, 6.5); ef.empujar(x, y - 0.65, z, R * 1.3, 8);
  const dj = Math.hypot(J.pos.x - x, J.pos.z - z); shake = Math.max(shake, Math.max(0.12, 0.6 - dj / 15));
}
function recalcInf() {
  statsInf = {};
  if (modoInf) for (const a of ARMAS) statsInf[a.id] = calcular(a, modsInf[a.id]);
  for (const a of ARMAS) vestirArma(a.id);
}
// lo que se ve de cada mod en el arma
const MM = {
  negro: new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.5, metalness: 0.3 }),
  oro: new THREE.MeshStandardMaterial({ color: 0xd8a830, roughness: 0.35, metalness: 0.35, emissive: 0x2a1800 }),
  rojo: new THREE.MeshStandardMaterial({ color: 0x501010, emissive: 0xff2010, emissiveIntensity: 0.7 }),
  naranja: new THREE.MeshStandardMaterial({ color: 0x3a1a08, emissive: 0xff6a10, emissiveIntensity: 0.9 }),
  azul: new THREE.MeshStandardMaterial({ color: 0x203040, emissive: 0x3090ff, emissiveIntensity: 0.9 }),
  gris: new THREE.MeshStandardMaterial({ color: 0xc8c8c8, roughness: 0.4, metalness: 0.5 }),
  azulR: new THREE.MeshStandardMaterial({ color: 0x1a4a90, emissive: 0x2a78d8, emissiveIntensity: 0.5 })
};
const modCaja = (g, w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); g.add(m); return m; };
const modCil = (g, r1, r2, h, mat, x, y, z, rx = Math.PI / 2, rz = 0) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 12), mat); m.position.set(x, y, z); m.rotation.x = rx; m.rotation.z = rz; g.add(m); return m; };
function vestirArma(id) {
  const m = modelos[id], s = A(id), u = m.userData;
  if (u.mods) { m.remove(u.mods); u.mods.traverse(o => o.geometry && o.geometry.dispose()); }
  const g = u.mods = new THREE.Group(); m.add(g);
  if (!u.punta0) u.punta0 = u.punta.clone();
  const p0 = u.punta0; let tip = p0.z;
  m.scale.setScalar(s.escala || 1);
  const car = m.getObjectByName('cargador');
  if (car) { if (car.userData.s0 === undefined) car.userData.s0 = car.scale.y; car.scale.y = car.userData.s0 * (s.cargExt ? 1 + 0.55 * s.cargExt : 1); }
  const tam = m.getObjectByName('tambor');
  if (tam) { if (!tam.userData.m0) tam.userData.m0 = tam.material; tam.material = s.dorado ? MM.oro : tam.userData.m0; }
  u.laser = !!s.laser; u.llamas = !!s.llamas || !!s.dragon; u.electro = !!s.electro;
  if (BASE(id).tipo === 'fuego') {
    if (s.silen) { modCil(g, 0.024, 0.024, 0.17, MM.negro, p0.x, p0.y, p0.z - 0.085); tip -= 0.17; }
    if (s.choke) modCil(g, 0.042, 0.036, 0.05, MM.negro, p0.x, p0.y, p0.z - 0.02);
    if (s.dragon) modCil(g, 0.03, 0.03, 0.14, MM.naranja, p0.x, p0.y, p0.z + 0.08);
    if (s.laser) { modCaja(g, 0.028, 0.028, 0.07, MM.negro, p0.x, p0.y - 0.05, p0.z + 0.1); modCil(g, 0.006, 0.006, 0.005, MM.rojo, p0.x, p0.y - 0.05, p0.z + 0.064); }
    if (s.tambor) modCil(g, 0.075, 0.075, 0.06, MM.negro, 0, -0.13, -0.12, 0, Math.PI / 2);
    if (s.estab) modCaja(g, 0.03, 0.09, 0.03, MM.negro, 0, -0.08, p0.z * 0.45);
    if (s.fuego && !s.dragon) modCaja(g, 0.052, 0.012, 0.03, MM.naranja, 0, 0.042, p0.z * 0.4);
    if (s.cadena) modCaja(g, 0.052, 0.012, 0.03, MM.azul, 0, 0.042, p0.z * 0.4 + 0.035);
    if (s.explos) modCaja(g, 0.052, 0.012, 0.03, MM.rojo, 0, 0.042, p0.z * 0.4 - 0.035);
    if (s.auto && (id === 'pistola' || id === 'fal')) modCaja(g, 0.02, 0.05, 0.1, MM.negro, 0, -0.03, 0.08);
  } else {
    const fino = FINOS.has(id);
    if (s.llamas) modCil(g, fino ? 0.012 : 0.036, fino ? 0.012 : 0.036, 0.5, MM.naranja, 0, 0.4, 0, 0);
    if (s.electro) modCil(g, fino ? 0.012 : 0.04, fino ? 0.012 : 0.04, 0.46, MM.azul, 0, 0.38, 0, 0);
    if (s.vampiro) modCaja(g, 0.06, 0.03, 0.06, MM.rojo, 0, 0.08, 0);
  }
  // todo mod que no tiene pieza propia igual se ve: una franja del color de su rareza (gris común, azul rara, oro legendaria)
  const ms = modsInf[id]; if (ms) {
    const fuego = BASE(id).tipo === 'fuego', fino = FINOS.has(id), yR = id === 'motosierra' ? 0.3 : id === 'pala' || id === 'remo' || id === 'hockey' ? 0.22 : 0.1; let k = 0;
    for (const mid in ms) {
      if (CON_PIEZA[mid] && CON_PIEZA[mid](fuego, id, m)) continue;
      const mat = MM[{ c: 'gris', r: 'azulR', l: 'oro' }[(MOD(mid) || {}).r] || 'gris'];
      for (let n = 0; n < ms[mid]; n++, k++) {
        if (fuego) { const rr = RADIO_ANILLO[id] || 0.024; modCil(g, rr, rr, 0.011, mat, p0.x, p0.y - (id === 'pistola' || id === 'revolver' ? 0.012 : 0), p0.z + 0.05 + 0.02 * k); } /* anillos en el caño, detrás de la boca */
        else { const rr = id === 'espeto' || id === 'cana' ? 0.013 : fino ? 0.021 : id === 'motosierra' ? 0.034 : 0.027; modCil(g, rr, rr, 0.014, mat, 0, yR + 0.024 * k, 0, 0); } /* anillos en el mango */
      }
    }
  }
  u.punta.set(p0.x, p0.y, tip); if (u.flash) u.flash.position.copy(u.punta);
}
const FINOS = new Set(['espeto', 'cana', 'facon', 'hockey']); /* mangos finos: anillos y llamas más chicos */
const RADIO_ANILLO = { pistola: 0.031, revolver: 0.027, bengalera: 0.03, lanzagarrafas: 0.06, recortada: 0.034, escopeta: 0.03 };
// mods que ya tienen su pieza o efecto propio en el arma
const CON_PIEZA = { silen: f => f, choke: f => f, dragon: () => true, laser: f => f, gomlaser: f => f, tambor: f => f, estab: f => f, incend: f => f, cadena: f => f, explos: f => f,
  rafaga: (f, id) => id === 'pistola', falauto: () => true, cargext: (f, id, m) => !!m.getObjectByName('cargador'), suerte: (f, id, m) => !!m.getObjectByName('tambor'), pesado: () => true, llamas: f => !f, brasa: f => !f, electro: f => !f, vampiro: f => !f,
  chivito: () => true, chaleco: () => true, mate: () => true };
// mira láser: un rayo en el mundo desde el arma hasta lo primero que toca, con un punto rojo
const laserRayo = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 1).translate(0, 0, -0.5), new THREE.MeshBasicMaterial({ color: 0xff2a20, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
const laserPunto = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilloTex('rgba(255,40,30,1)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
laserRayo.visible = laserPunto.visible = false; laserRayo.frustumCulled = false; laserPunto.scale.setScalar(0.22); scene.add(laserRayo, laserPunto);
const golpesL = [];
let llamaT = 0;
function efectosArma(dt) {
  const u = modelos[armaSel] && modelos[armaSel].userData, si = modoInf && u && estado === 'jugando' && cambioT <= 0 && recargaT <= 0;
  if (si && u.laser) {
    ojoJugador(_o, _f, _r, _u);
    const ob = rayoObstaculos(_o, _f, 60); rayo(_o, _f, 60, golpesL, 1);
    let t = Math.min(60, ob.t); if (golpesL.length && golpesL[0].t < t) t = golpesL[0].t;
    _u3.copy(_o).addScaledVector(_r, 0.13).addScaledVector(_u, -0.16).addScaledVector(_f, 0.45);
    _fin.copy(_o).addScaledVector(_f, t);
    laserRayo.position.copy(_u3); laserRayo.lookAt(_fin); laserRayo.rotateY(Math.PI); laserRayo.scale.z = Math.max(0.1, _u3.distanceTo(_fin));
    laserPunto.position.copy(_fin).addScaledVector(_f, -0.05); laserRayo.visible = laserPunto.visible = true;
  } else laserRayo.visible = laserPunto.visible = false;
  if (si && (u.llamas || u.electro) && (llamaT -= dt) <= 0) { // el arma prendida fuego / con chispas, vista desde afuera
    llamaT = u.electro ? 0.25 : 0.08; ojoJugador(_o, _f, _r, _u);
    _u3.copy(_o).addScaledVector(_r, 0.35).addScaledVector(_u, 0.05).addScaledVector(_f, 0.9);
    if (u.electro) ef.chispaAzul(_u3.x, _u3.y, _u3.z, 2); else if (BASE(armaSel).tipo === 'cuerpo') ef.llama(_u3.x, _u3.y, _u3.z);
  }
}
// ---------- Modo Infinito: taller de mods entre oleadas ----------
function abrirMods() {
  estado = 'tienda'; disparando = false; autoDisparo = false; recargaT = 0;
  if (document.pointerLockElement) document.exitPointerLock();
  opcionesInf = ofrecer(armasInf, modsInf, oleada);
  if (!opcionesInf.length) { modsHecho = true; abrirTienda(); return; }
  $('mods-sub').textContent = `Oleada ${oleada} superada · Elegí un mod (gratis)${jefeDe(oleada + 1) ? ' · ¡la próxima viene con jefe!' : ''}`;
  pintarMods(); mostrar('mods'); capaJuego(false); musica.set(0.1, false, true);
}
const precioTirada = () => 80 + tiradasInf * 60;
function pintarMods() {
  const L = $('mods-lista'); L.innerHTML = '';
  opcionesInf.forEach((o, k) => {
    const m = MOD(o.mod), R = RAREZA[m.r], dueno = o.arma === '*' ? 'Para vos' : BASE(o.arma).nombre, tengo = modsInf[o.arma] || {};
    const sin = SINERGIAS.find(g => g.req.includes(m.id) && !tengo[m.id] && g.req.every(r => r === m.id || tengo[r]));
    const b = document.createElement('button'); b.className = 'mod r-' + m.r; b.dataset.k = k;
    b.innerHTML = `<small class="rar">${R.nombre}</small><b>${m.nombre}</b><span class="arma">${dueno}${m.max > 1 ? ` · ${o.pilas + 1}/${m.max}` : ''}</span><small>${m.desc}</small>${sin ? `<small class="sin">★ Arma la sinergia ${sin.nombre}: ${sin.desc}</small>` : ''}`;
    b.addEventListener('click', () => elegirMod(o)); L.appendChild(b);
  });
  const pr = precioTirada(); $('b-mods-tirar').textContent = `Volver a tirar · $${pr}`; $('b-mods-tirar').disabled = pesos < pr;
  $('mods-plata').querySelector('span').textContent = pesos;
  $('mods-tengo').innerHTML = resumenMods() || '<i>Todavía no tenés mods. Elegí uno.</i>';
}
function resumenMods() {
  const out = [];
  for (const id in modsInf) {
    const t = modsInf[id], nom = id === '*' ? 'Vos' : BASE(id).nombre;
    const l = Object.keys(t).map(k => MOD(k).nombre + (t[k] > 1 ? ' ×' + t[k] : '')).join(', ');
    const sg = id !== '*' && statsInf[id] ? statsInf[id].sinergias.map(g => SINERGIAS.find(x => x.id === g).nombre) : [];
    out.push(`<b>${nom}:</b> ${l}${sg.length ? ` <span class="sinergia">★ ${sg.join(' · ')}</span>` : ''}`);
  }
  return out.join('<br>');
}
function elegirMod(o) {
  const m = MOD(o.mod); sonido.comprar(); vibrar(20);
  const t = modsInf[o.arma] || (modsInf[o.arma] = {}); t[m.id] = (t[m.id] || 0) + 1;
  const antes = o.arma !== '*' && statsInf[o.arma] ? statsInf[o.arma].sinergias.slice() : [];
  if (o.arma === '*') { if (m.id === 'chivito') { J.vidaMax += 20; J.vida = J.vidaMax; } else if (m.id === 'chaleco') J.blindaje = Math.min(200, J.blindaje + 50); else if (m.id === 'mate') regenInf += 1; }
  recalcInf();
  if (o.arma !== '*') {
    const a = A(o.arma);
    if (a.tipo === 'fuego') { cargador[a.id] = cargMax(a); if (reserva[a.id] !== Infinity) reserva[a.id] = Math.max(reserva[a.id], Math.round(resMax(a) * 0.5)); }
    const nuevas = a.sinergias.filter(g => !antes.includes(g));
    if (nuevas.length) { const g = SINERGIAS.find(x => x.id === nuevas[0]); setTimeout(() => mensaje('¡Sinergia: ' + g.nombre + '!', g.desc), 400); }
  }
  modsHecho = true; ocultar('mods'); abrirTienda(); hud();
}

// ---------- Oleadas ----------
function empezarOleada() {
  oleada++; porSalir = modoPlay ? cfgPlay.cantidad : modoInf ? cantidadInf(oleada) : cantidad(oleada); spawnT = 0.5; S.olaSinDano = true; S.vidaInicioOla = J.vida;
  const j = jefeDe(oleada);
  if (modoInf) {
    eventoInfAct = j ? null : eventoInf(oleada); scene.fog.density = eventoInfAct === 'niebla' ? 0.012 : MAPA.atmo.densidad;
    if (oleada > 5 && oleada % 5 === 1) { eventoPuerto = false; mundo.puerto.cerrar(); } // el contenedor del puerto se vuelve a cargar
    if (!j && !eventoInfAct && iniciarEventoOla()) { hud(); return; }
    if (!j) { const e = eventoInfAct && EVENTOS[eventoInfAct]; mensaje('Oleada ' + oleada, e ? e.nombre + ' · ' + e.sub : oleada < 8 ? 'Esto recién empieza' : 'Seguís vivo. Raro', !!e); sonido.oleada(); hud(); return; }
  }
  if (modoPlay && !j) { mensaje('Oleada ' + oleada, 'Playground · ' + MAPA.nombre); sonido.oleada(); hud(); return; }
  if (j) {
    mensaje(oleada === OLEADAS_TOTAL && !modoInf ? 'Última oleada' : 'Oleada ' + oleada, j === 'cerro' ? (modoInf ? 'Bajó el Zombi del Cerro. Y vino con amigos' : 'Bajó el Zombi del Cerro. Aguantá hasta que salga el sol') : 'Se viene ' + JEFES_INFO[j].nombre + '…', true);
    jefePendiente = j; jefeT = 2.2;
    sonido.jefe(); if (!modoInf) iniciarEventoOla(true);
  } else {
    if (iniciarEventoOla()) { hud(); return; }
    const subs = ['Del río y de la ciudad, atento', 'Ahora corren. Ojo', 'Algunos se arrastran y otros escupen', 'Cuidado con los que titilan', 'Vienen más grandes', 'No aflojes', 'Ya casi aclara'];
    mensaje('Oleada ' + oleada, subs[Math.min(subs.length - 1, oleada - 1)] || '');
    sonido.oleada();
  }
  hud();
}
function oleadaTerminada() {
  diario('oleadas');
  if (eventoOla) terminarEventoOla(true);
  if (modoPlay) {
    if (cfgPlay.olas > 0 && oleada >= cfgPlay.olas) {
      estado = 'fin'; disparando = false; autoDisparo = false;
      if (document.pointerLockElement) document.exitPointerLock();
      mundo.setAlba(1); sonido.victoria(); camVictoria = true;
      mensaje('¡Playground superado!', 'Completaste las ' + cfgPlay.olas + ' oleadas en ' + MAPA.nombre);
      cerrarPartida(true);
      $('fin').classList.add('victoria');
      $('fin-titulo').textContent = '¡Playground superado!';
      $('fin-sub').innerHTML = `Playground en ${MAPA.nombre}: completaste las <b>${cfgPlay.olas}</b> oleadas.`;
      musica.set(0, false, true);
      setTimeout(() => { mostrar('fin'); capaJuego(false); }, 2000); return;
    }
    mensaje('¡Oleada ' + oleada + ' superada!', 'La próxima arranca en unos segundos'); descanso = cfgPlay.pausa; sonido.oleada(); hud(); return;
  }
  const bonus = Math.round(oleada * 60 * MODO().pesos);
  pesos += bonus; puntos += oleada * 250;
  if (S.olaSinDano) { logro('perfecta'); pesos += 100; }
  if (oleada >= 5) logro('ola5');
  mundo.fuegos(3 + (oleada >= OLEADAS_TOTAL ? 5 : 0));
  if (oleada >= OLEADAS_TOTAL && !modoInf) { victoria(); return; }
  mensaje('¡Oleada ' + oleada + ' superada!', `+$${bonus} de premio${S.olaSinDano ? ' · +$100 por no recibir daño' : ''}`);
  // el cielo empieza a clarear de a poco
  mundo.setAlba(modoInf ? 0.12 * (oleada % 5) / 4 : Math.max(0, Math.min(0.55, (oleada - 3) / 11)));
  descanso = 0; tiendaT = 2.4; sonido.oleada();
  hud();
}
function elegirTipo() {
  if (modoPlay) { const L = cfgPlay.tipos; return L[Math.random() * L.length | 0] || 'normal'; }
  const m = modoInf ? mezclaInf(oleada, eventoInfAct) : mezcla(oleada); let total = 0;
  if (eventoOla === 'carnaval') { m.murguista = (m.murguista || 0) + 3 + oleada * 0.3; m.hincha = (m.hincha || 0) + 0.6; } // salió la murga
  for (const k in m) total += m[k];
  let r = Math.random() * total;
  for (const k in m) { r -= m[k]; if (r <= 0) return k; }
  return 'normal';
}
const _l = {};
// Aparición: anillo de 15-34 m alrededor del jugador, preferentemente fuera de la vista, en piso válido y sin props encima
// (antes podían salir a 40-50 m por la punta del mapa y había que ir a buscarlos)
const SPAWN_R0 = 15, SPAWN_R1 = 34;
function ubicar(z, cerca) {
  const pl = local(J.pos.x, J.pos.z, _l), fx = -Math.sin(J.yaw), fz = -Math.cos(J.yaw);
  z.sube = false; z.deambDesde = tiempo; z.trancado = 0; z.distPrev = undefined;
  let mejor = null;
  for (let intento = 0; intento < 18; intento++) {
    let i, d, sube = false;
    if (cerca) { i = pl.i + (Math.random() - .5) * 24; d = -8 + Math.random() * 26; }
    else if (Math.random() < 0.3) { i = pl.i + (Math.random() - .5) * 30; d = -31 - Math.random() * 3; sube = true; } // salen del río
    else {
      const an = Math.random() * 6.283, r = SPAWN_R0 + Math.random() * (SPAWN_R1 - SPAWN_R0);
      local(J.pos.x + Math.cos(an) * r, J.pos.z + Math.sin(an) * r, _l2); i = _l2.i; d = Math.max(-9.5, Math.min(29, _l2.d));
    }
    i = Math.max(LIM_I0 - 2, Math.min(LIM_I1 + 2, i));
    aMundo(i, d, _o);
    const dx = _o.x - J.pos.x, dz = _o.z - J.pos.z, lejos = Math.hypot(dx, dz) || 1;
    if (!libre(_o.x, _o.z, 0.6)) continue;
    if (cerca) { if (lejos > 8) { mejor = [_o.x, _o.z, d, sube]; break; } continue; }
    if (lejos < SPAWN_R0 - 1 || lejos > SPAWN_R1 + 4) continue;
    mejor = [_o.x, _o.z, d, sube];
    if (intento >= 10 || (fx * dx + fz * dz) / lejos < 0.6) break; // fuera del cono de visión (o ya probó bastante)
  }
  if (!mejor) { aMundo(Math.max(LIM_I0, Math.min(LIM_I1, pl.i + (Math.random() < .5 ? -1 : 1) * 20)), 2 + Math.random() * 8, _o); mejor = [_o.x, _o.z, null, false]; }
  const [x, q, d, sube] = mejor;
  z.sube = sube; z.g.position.set(x, sube ? -2.6 : piso(d === null ? local(x, q, _l2).d : d), q);
}
const _l2 = {};
// cuántos quedan en la oleada (vivos + por salir): cuando son pocos, todos vienen derecho al jugador
let quedanOla = 99;
const _candCol = new Array(64).fill(null);
// obstáculos cercanos por la grilla de la física (antes recorría los ~700 obstáculos en cada llamada)
function libre(x, z, r, y) { if (modoMVD && mvd.choca(x, z, r)) return false; const n = fis.grilla.buscar(x, z, r, _candCol); for (let k = 0; k < n; k++) { const c = _candCol[k], dx = c.x - x, dz = c.z - z, rr = c.r + r; if (y !== undefined && c.top !== undefined && c.top < y + 0.4) continue; if (dx * dx + dz * dz < rr * rr) return false; } return true; }
function spawn(tipo, cerca) {
  let z = poolZ.pop();
  if (!z) { // sin lugar: se recicla el cadáver más viejo
    let k = -1; for (let i = 0; i < zombis.length; i++) if (!zombis[i].vivo && (k < 0 || zombis[i].muerteT > zombis[k].muerteT)) k = i;
    if (k < 0) return null; z = zombis[k]; fis.alHundir(z); fis.soltar(z); zombis.splice(k, 1);
  }
  prepararZombi(z, tipo || elegirTipo()); z.alObj = false; z.atacaObj = false; z.marcaT = 0; z.grupo = null; z.lider = false; z.ritmoT = 0; z.pego = false;
  if (z.T.jefe) initJefe(z);
  ubicar(z, cerca);
  vestirNuevo(z);
  if (z.tipo === 'gateador') z.sube = false;
  if (z.sube && z.g.position.y > -2) z.sube = false;
  const m = (modoInf ? vidaInf(oleada) : 1 + (oleada - 1) * 0.07) * MODO().vida;
  z.vida *= m; z.vidaMax = z.vida;
  zombis.push(z);
  if (z.tipo === 'hincha' && !armandoHinchada) hinchada(z);
  return z;
}
function eventoContenedor() { /* U4: al entrar al puerto se abre un contenedor y sale parte de la oleada */
  if (!MAPA.puerto) return;
  const pu = mundo.puerto.puerta; if (!pu || local(J.pos.x, J.pos.z, _l).i < PUERTO_I0 + 8) return;
  eventoPuerto = true; mundo.puerto.abrir();
  const n = Math.min(5, porSalir); porSalir -= n;
  for (let k = 0; k < n; k++) {
    const z = spawn(k % 3 === 2 ? 'corredor' : 'normal', true); if (!z) break; z.sube = false;
    const t = 4 + (k >> 1) * 0.9, w = (k % 2 ? 0.6 : -0.6), x = pu.x + pu.c * t + pu.s * w, q = pu.z - pu.s * t + pu.c * w;
    z.g.position.set(x, piso(local(x, q, _l).d), q); z.alerta = 9; z.velMult = 0.3;
  }
  oir(pu.x, pu.z, 40); sonido.portazo(); mensaje('¡SE ABRIÓ UN CONTENEDOR!', 'Puerto del Buceo');
}
function spawnJefe(tipo) {
  const z = spawn(tipo); if (!z) return;
  z.vida = z.vidaMax = TIPOS[tipo].vida * MODO().vida * (modoInf ? 1 + Math.floor((oleada - 1) / 10) * 0.6 : 1); z.sube = false;
  // aparece del lado de la ciudad, de frente
  // el del anzuelo sube de la escollera (del lado del río); el resto, del lado de la ciudad
  const pl = local(J.pos.x, J.pos.z, _l), dJ = tipo === 'anzuelo' ? -9.5 : 18; aMundo(pl.i + (Math.random() - .5) * 10, dJ, _o); z.g.position.set(_o.x, piso(dJ), _o.z);
  jefe = z; z.rugidoT = 0.5; z.piedraT = 3; z.timerIA = 4; z.fase2 = false; z.fase3 = false; initJefe(z);
  $('jefe').classList.remove('oculto'); $('jefe-nombre').textContent = TIPOS[tipo].nombre; hudJefe(true);
  presentarJefe(tipo);
  shake = 0.8; vibrar([80, 60, 80]);
}
// v8: estado propio de cada jefe (timers de ataques y fases)
function initJefe(z) {
  z.t1 = 2.5 + Math.random(); z.t2 = 0; z.fase2 = false; z.fase3 = false; z.beatN = 0; z.beatT = 0; z.ganchoD = -1; z.enganche = 0; z.lances = 0;
  z.cargaG = 0; z.rackDano = 0; z.sinRack = false; z.saludoN = 0; z.saludoT = 0; z.saludoAng = 0; z.llamaT = 0; z.mandaT = 0; z.mandaCD = 6; if (z.tipo === 'cuidacoches') z.t2 = 7;
}
// tarjeta de presentación: nombre grande, apodo y cómo pelearle (3,4 s)
let introT = 0;
function presentarJefe(tipo) {
  const I = JEFES_INFO[tipo]; if (!I) return;
  $('ji-nombre').textContent = I.nombre; $('ji-epiteto').textContent = I.epiteto; $('ji-tip').textContent = I.tip;
  const el = $('jefe-intro'); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); introT = 3.4;
  ({ lubolo: () => sonido.tambor(1.2), tablado: () => sonido.murga(), bengala: () => sonido.pito(), cuidacoches: () => sonido.pito(), anzuelo: () => sonido.latigo(), garrafero: () => sonido.tubo(), asador: () => { sonido.fuego(); sonido.rugido(0.7); } }[tipo] || (() => { }))();
}
function jefeMuerto(z) {
  S.jefes++; jefe = null; $('jefe').classList.add('oculto'); jfx.tanza(null); z.enganche = 0;
  shake = 1.2; vibrar(200); sonido.rugido(z.tipo === 'cerro' ? 0.5 : 0.8);
  lenta = 1.1; // cámara lenta mientras se viene abajo; el golpe contra el piso lo pone golpeCuerpo()
  ef.explosion(_p.copy(z.g.position).setY(z.g.position.y + 1.2 * z.esc), 3);
  const FRASE = { cuidacoches: '¡Estacionamiento libre!', cerro: '¡Se cayó el Cerro!', patovica: '¡Patovica afuera!', anzuelo: '¡Don Anzuelo, a la bolsa!', garrafero: '¡Se quedó sin gas!', asador: '¡Se apagó la parrilla!', bengala: '¡Se apagó la tribuna!', lubolo: '¡Terminó la llamada!', tablado: '¡Bajó el telón!' };
  mensaje(FRASE[z.tipo] || '¡Jefe afuera!', '+$' + (PESOS[z.tipo] || 300) + ' para el almacén');
  if (z.tipo === 'asador') asadorMuerto(z); // v14: la llave de la lancha
  logro(z.tipo); diario('jefe');
  if (!modoPlay) { const v = perfil.jefesVistos || (perfil.jefesVistos = []); if (!v.includes(z.tipo)) v.push(z.tipo); if (ORDEN_JEFES.every(t => v.includes(t))) logro('barrio'); }
  mundo.fuegos(4);
  // los zombis chicos que quedaban se desarman
}
function hudJefe(reset) {
  if (!jefe) return;
  const k = Math.max(0, jefe.vida / jefe.vidaMax) * 100 + '%';
  $('jefe-rel').style.width = k; if (reset) $('jefe-dano').style.width = '100%'; else $('jefe-dano').style.width = k;
}

// ---------- Jugador ----------
const colisiones = mundo.colisiones;
function posValida(x, z, y) {
  if (vallasVivas) for (const b of vallas) if (b.vida > 0) { const t = Math.max(-1.1, Math.min(1.1, (x - b.x) * b.ux + (z - b.z) * b.uz)); if ((x - b.x - b.ux * t) ** 2 + (z - b.z - b.uz * t) ** 2 < 0.4) return false; }
  if (modoMVD) return mvd.enBarrio(x, z) && libre(x, z, 0.45, y);
  const l = local(x, z, _l);
  if (enMuelle(l)) return libre(x, z, 0.45);
  if (l.i < LIM_I0 || l.i > LIM_I1 || l.d < -10.4 || l.d > 20) return false;
  return libre(x, z, 0.45);
}
const teclas = {}, joy = { x: 0, y: 0 };
function moverJugador(dt) {
  if (cine14) return; // v14: la entrada del Asador
  if (enMoto) { moverMoto(dt); return; } // v14
  let mx = joy.x, mz = -joy.y;
  if (teclas.KeyW || teclas.ArrowUp) mz += 1; if (teclas.KeyS || teclas.ArrowDown) mz -= 1;
  if (teclas.KeyD || teclas.ArrowRight) mx += 1; if (teclas.KeyA || teclas.ArrowLeft) mx -= 1;
  const len = Math.hypot(mx, mz); if (len > 1) { mx /= len; mz /= len; }
  let vel = (teclas.ShiftLeft || teclas.ShiftRight || len > 0.95 && movil || mandoCorre && len > 0.3 ? 7.5 : 5.2) * (ventajas.has('mate') ? 1.15 : 1);
  if (adsK > 0.05) vel = Math.min(vel, 5.2) * (1 - 0.42 * adsK); else if (cargaT > 0) vel *= 0.8; /* v9: apuntando o cargando, más despacio */
  if (J.lento > 0) { vel *= 0.55; J.lento -= dt; }
  if (agachK > 0.3) vel = Math.min(vel, 5.2) * (1 - 0.48 * agachK); // v13: agachado
  const sy = Math.sin(J.yaw), cy = Math.cos(J.yaw);
  const vx = (cy * mx - sy * mz) * vel, vz = (-sy * mx - cy * mz) * vel;
  const nx = J.pos.x + vx * dt, nz = J.pos.z + vz * dt;
  const yv = modoMVD ? J.pos.y : undefined;
  if (posValida(nx, nz, yv)) { J.pos.x = nx; J.pos.z = nz; }
  else if (posValida(nx, J.pos.z, yv)) J.pos.x = nx;
  else if (posValida(J.pos.x, nz, yv)) J.pos.z = nz;
  J.mov = Math.min(1, Math.hypot(vx, vz) / 5.2);
  J.bob += dt * J.mov * 9;
  const l = local(J.pos.x, J.pos.z, _l);
  const yPiso = modoMVD ? mvd.pisoEn(J.pos.x, J.pos.z, J.pos.y) : (enMuelle(l) ? 1.25 : piso(l.d));
  J.pos.y += (yPiso - J.pos.y) * Math.min(1, dt * 12);
}
function empujarJugador(dx, dz, f) {
  const nx = J.pos.x + dx * f, nz = J.pos.z + dz * f;
  if (posValida(nx, nz)) { J.pos.x = nx; J.pos.z = nz; }
}
// daño al jugador: el chaleco frena el 60%, y aparece la flecha roja de dónde vino
const indicadores = [];
for (let i = 0; i < 4; i++) { const d = document.createElement('div'); d.className = 'ind'; $('indicadores').appendChild(d); indicadores.push({ d, t: 0, x: 0, z: 0 }); }
let indIdx = 0;
function recibirDano(cant, fx, fz) {
  if (dios || estado !== 'jugando') return;
  let resto = cant;
  if (J.blindaje > 0) { const abs = Math.min(J.blindaje, cant * 0.6); J.blindaje -= abs; resto -= abs; sonido.armadura(); }
  J.vida -= resto; S.recibido += cant; S.olaSinDano = false;
  vineta = Math.min(1, 0.5 + cant / 30); flashDano = 0.25; shake = Math.max(shake, 0.25 + cant / 60); sonido.dolor(); vibrar(cant > 20 ? 90 : 45);
  if (fx !== undefined) { const ind = indicadores[indIdx = (indIdx + 1) % 4]; ind.t = 1.3; ind.x = fx; ind.z = fz; }
  hud();
}

// ---------- Simulación (paso fijo: mismo ritmo a 60, 120 o 240 Hz) ----------
const PASO = 1 / 120;
let autoChequeo = 0;
const pisoEn = (x, z) => modoMVD ? mvd.pisoEn(x, z) : piso(local(x, z, _l).d);
const grillaZ = crearGrillaDin(MAXZ, 2), _vec = new Array(MAXZ).fill(null), _candZ = new Array(24).fill(null);
let escMax = 1;
function simular(dt) {
  tiempo += dt;
  // estado anterior, para dibujar interpolado entre pasos (120 Hz de física, cualquier Hz de pantalla)
  J.px = J.pos.x; J.py = J.pos.y; J.pz = J.pos.z;
  escMax = 1; grillaZ.limpiar();
  for (let i = 0; i < zombis.length; i++) {
    const z = zombis[i], p = z.g.position; z.ipx = p.x; z.ipy = p.y; z.ipz = p.z; z.iry = z.g.rotation.y; z.iOk = true;
    if (z.vivo) { grillaZ.poner(p.x, p.z, z); if (z.esc > escMax) escMax = z.esc; }
  }
  simSangre(dt);
  fis.sim(dt, J.pos.x, J.pos.z); fis.sangre.sim(dt); fis.marcas.sim(dt);
  ef.sim(dt, pisoEn, colisionarPunto);
  ef.simProy(dt, pisoEn, alCaerProyectil, choqueProyectil);
  jfx.sim(dt, J.pos.x, J.pos.z, golpeOnda, llamaFx, enFuego);
  if (introT > 0 && (introT -= dt) <= 0) $('jefe-intro').classList.remove('on');
  for (const tr of trazas) if (tr.t > 0) { tr.t -= dt; tr.l.material.opacity = Math.max(0, tr.t / 0.06) * 0.8; if (tr.t <= 0) tr.l.visible = false; }
  for (const p of poolPick) {
    if (p.t <= 0) continue;
    p.t -= dt; p.g.rotation.y += dt * 1.5;
    p.g.visible = p.t > 0 && (p.t > 5 || Math.sin(tiempo * 20) > 0);
    if (p.t > 0 && estado === 'jugando' && (p.g.position.x - J.pos.x) ** 2 + (p.g.position.z - J.pos.z) ** 2 < 2.4 ** 2) { agarrar(p); p.t = 0; p.g.visible = false; }
  }
  dibujarPickups();
  if (comboT > 0) { comboT -= dt; if (comboT <= 0) { comboN = 0; $('combo').style.opacity = 0; } }
  { let v = 0; for (const z of zombis) v += z.vivo; quedanOla = porSalir + v + (jefePendiente ? 1 : 0); }
  // los zombis siguen moviéndose también en el menú y en la pantalla de fin
  simZombis(dt);
  if (colaExpl.length && (explT -= dt) <= 0) { explosionMod(colaExpl[0], colaExpl[1], colaExpl[2], colaExpl[3]); colaExpl.splice(0, 4); explT = 0.08; }
  if (estado !== 'jugando') return;
  if (regenInf && J.vida > 0 && J.vida < J.vidaMax) J.vida = Math.min(J.vidaMax, J.vida + regenInf * dt);
  moverJugador(dt);
  // oleadas
  if (modoContra) { // v9: contrarreloj: horda sin pausa, más fuerte cada 25 s; cada baja suma tiempo
    contraT -= dt; const ola = 1 + Math.floor(tiempo / 25); if (ola !== oleada) { oleada = ola; if (ola > 1) { mensaje('¡Más rápido!', 'Nivel ' + ola, true); sonido.oleada(); } }
    if ((spawnT -= dt) <= 0) { let vivos = 0; for (const z of zombis) vivos += z.vivo; if (vivos < CAL[AJ.calidad].maxZ) spawn(); spawnT = Math.max(0.3, 1.1 - tiempo / 150) * (0.6 + Math.random() * 0.8); }
    if (contraT <= 0) finContra();
  }
  else if (modoMVD) simMVD(dt);
  else if (modoHist) { // v9: la historia maneja los objetivos; acá solo la cola de una oleada suelta
    hist.sim(dt);
    if (porSalir > 0 && (spawnT -= dt) <= 0) { let vivos = 0; for (const z of zombis) vivos += z.vivo; if (vivos < CAL[AJ.calidad].maxZ && spawn()) porSalir--; spawnT = 0.5 + Math.random() * 0.7; }
  }
  else if (tiendaT > 0) { tiendaT -= dt; if (tiendaT <= 0) abrirTienda(); }
  else if (descanso > 0) { descanso -= dt; if (descanso <= 0) empezarOleada(); }
  else if (porSalir > 0) {
    spawnT -= dt;
    let vivos = 0; for (const z of zombis) vivos += z.vivo;
    if (spawnT <= 0 && vivos < CAL[AJ.calidad].maxZ) { if (spawn()) porSalir--; spawnT = modoPlay ? cfgPlay.dur / cfgPlay.cantidad * (0.6 + Math.random() * 0.8) : Math.max(0.4, 1.9 - oleada * 0.14) * (0.6 + Math.random() * 0.8); }
  } else if (oleada > 0 && !jefePendiente && !zombis.some(z => z.vivo)) oleadaTerminada();
  if (!modoHist && !eventoPuerto && porSalir > 2 && oleada >= 2) eventoContenedor();
  if (jefePendiente && (jefeT -= dt) <= 0) { spawnJefe(jefePendiente); jefePendiente = null; }
  simLanz(dt); if (perro.activo) simPerro(dt); simChorros(dt); simSangreArma(dt);
  // armas
  cdArma -= dt; cambioT = Math.max(0, cambioT - dt);
  const a = A(armaSel);
  if (recargaT > 0) {
    recargaT -= dt;
    if (recargaT <= 0) { const n = Math.min(cargMax(a) - cargador[a.id], reserva[a.id]); cargador[a.id] += n; if (reserva[a.id] !== Infinity) reserva[a.id] -= n; hud(); }
  }
  if (culataT > 0) { culataT -= dt; if (!culataHecho && culataT < 0.3) { culataHecho = true; impactoMelee(CULATA); } }
  if (swingT > 0) {
    swingT -= dt;
    if (!swingHecho && swingT < swingTot * (golpeAct.pesado ? 0.68 : 0.6)) { swingHecho = true; impactoMelee(); }
  }
  // celular: ayuda de puntería (la mira se "pega" un poco al zombi) y tiro automático
  if ((movil || mandoActivo) && (AJ.asistencia || AJ.autoFuego)) asistir(dt, a);
  const quiere = disparando || autoDisparo;
  if (a.tipo === 'cuerpo') {
    // v9: golpe pesado: mantener APUNTAR carga; al soltar (o al tirar con la carga lista) sale
    if (apuntando && cambioT <= 0 && swingT <= 0) { cargaT += dt; if (!cargaLista && cargaT >= tCarga(a)) { cargaLista = true; sonido.cargaLista(); vibrar(25); } }
    else if (cargaT > 0 && !apuntando) { if (cargaT >= 0.18 && swingT <= 0 && cambioT <= 0) golpear(true, Math.min(1, cargaT / tCarga(a))); cargaT = 0; cargaLista = false; }
    if (cargaT > 0 && quiere && cargaLista) { golpear(true, 1); cargaT = 0; cargaLista = false; }
    else if (quiere && cargaT <= 0 && cdArma <= 0 && cambioT <= 0) { if (a.continuo) sierra(a); else golpear(); hud(); }
    if (a.continuo && (motoT -= dt) <= 0) { motoT = 0.32; if (!quiere) sonido.motoIdle(); }
  } else if (quiere && cdArma <= 0 && cambioT <= 0 && recargaT <= 0 && culataT <= 0) { disparar(); hud(); }
  if (vineta > 0) vineta = Math.max(0, vineta - dt * 1.2);
  if (dios) J.vida = J.vidaMax;
  if (J.vida <= 0 && estado === 'jugando') finDelJuego();
}
const _ad = new THREE.Vector3();
function imanAds() { // v9: al empezar a apuntar (celu o mando, con la ayuda prendida) la mira se va sola al zombi más cercano al centro
  if (!(movil || mandoActivo) || !AJ.asistencia) return;
  ojoJugador(_o, _f, _r, _u); let mejor = null, mejorAng = 0.2;
  const a = A(armaSel);
  for (const z of zombis) { if (!z.vivo || z.sube) continue; const h = z.T.hit[1]; _ad.set(z.g.position.x - _o.x, z.g.position.y + h[0] * z.esc - _o.y, z.g.position.z - _o.z);
    const d = _ad.length(); if (d > a.alcance || d < 0.5) continue; const ang = Math.acos(Math.min(1, _ad.dot(_f) / d)); if (ang < mejorAng) { mejorAng = ang; mejor = z; } }
  if (!mejor) return; const h = mejor.T.hit[1], dx = mejor.g.position.x - _o.x, dz = mejor.g.position.z - _o.z, dy = mejor.g.position.y + h[0] * mejor.esc - _o.y;
  imanYaw = Math.atan2(-dx, -dz); imanPitch = Math.atan2(dy, Math.hypot(dx, dz)); imanT = 0.14;
}
function asistir(dt, a) {
  // busca el zombi más cercano a la mira dentro de un cono chico
  ojoJugador(_o, _f, _r, _u);
  let mejor = null, mejorAng = AJ.asistencia ? 0.12 : 0.05, mejorDist = 0;
  const alcance = a.tipo === 'fuego' ? a.alcance : a.alcance + 0.6;
  for (const z of zombis) {
    if (!z.vivo || z.sube) continue;
    const h = z.T.hit[1];
    _ad.set(z.g.position.x - _o.x, z.g.position.y + h[0] * z.esc - _o.y, z.g.position.z - _o.z);
    const d = _ad.length(); if (d > alcance) continue;
    const ang = Math.acos(Math.min(1, _ad.dot(_f) / d)) - Math.atan(h[1] * z.esc / d);
    if (ang < mejorAng) { mejorAng = ang; mejor = z; mejorDist = d; }
  }
  asistAng = mejor ? mejorAng : 9;
  if (mejor && AJ.asistencia && (disparando || mirarId !== null || mandoMira > 0.15 || adsK > 0.5)) {
    const h = mejor.T.hit[1];
    const dx = mejor.g.position.x - _o.x, dz = mejor.g.position.z - _o.z, dy = mejor.g.position.y + h[0] * mejor.esc - _o.y;
    const yaw = Math.atan2(-dx, -dz), pitch = Math.atan2(dy, Math.hypot(dx, dz));
    let dyaw = yaw - J.yaw; dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
    const k = Math.min(1, dt * 2.2); J.yaw += dyaw * k; J.pitch += (pitch - J.pitch) * k * 0.6;
  }
  // tiro automático: si la mira está sobre un zombi y no hay un auto en el medio
  autoChequeo -= dt;
  if (AJ.autoFuego && autoChequeo <= 0) {
    autoChequeo = 0.06;
    rayo(_o, _f, alcance, golpes, 1.1);
    autoDisparo = golpes.length > 0 && rayoObstaculos(_o, _f, alcance).t > golpes[0].t;
  } else if (!AJ.autoFuego) autoDisparo = false;
}
// v8: ondas del tambor, fuego en el piso y proyectiles nuevos
function golpeOnda(o, nx, nz) {
  if (estado !== 'jugando') return;
  if (o.murga) { recibirDano(o.dano * MODO().dano, o.x, o.z); empujarJugador(nx, nz, 0.8); J.lento = Math.max(J.lento, 1.3); mareoT = 1.8; shake = Math.max(shake, 0.4); vibrar([30, 40, 30]); aviso('¡El bombo te aturdió! Saltá al hueco'); return; }
  recibirDano(o.dano * MODO().dano, o.x, o.z); empujarJugador(nx, nz, 1.6); J.lento = Math.max(J.lento, 0.6); shake = Math.max(shake, 0.6); aviso('¡Metete en el hueco de la onda!');
}
const llamaFx = (x, y, z) => ef.llama(x, y, z);
function enFuego(f) { // cada 0,25 s por foco: quema al jugador y a los zombis que lo pisen
  const r2 = f.r * f.r;
  if (estado === 'jugando' && !f.deJugador && (J.pos.x - f.x) ** 2 + (J.pos.z - f.z) ** 2 < r2) { recibirDano(f.dano * 0.25 * MODO().dano, f.x, f.z); if (Math.random() < 0.3) aviso('¡Te estás quemando! Salí del fuego'); }
  for (const o of zombis) { if (!o.vivo || o.T.jefe) continue; if ((o.g.position.x - f.x) ** 2 + (o.g.position.z - f.z) ** 2 < r2) { o.quemaT = 3; o.quemaD = Math.max(o.quemaD || 0, f.deJugador ? 28 : 12); o.quemaArma = f.deJugador ? f.arma || 'bengalera' : null; } }
}
// proyectiles del jugador: revientan al tocar un zombi (no solo el piso)
function choqueProyectil(pr) {
  if (!pr.jugador) return false;
  for (const z of zombis) { if (!z.vivo) continue; const dx = z.g.position.x - pr.p.x, dz = z.g.position.z - pr.p.z, r = 0.45 * z.esc; if (dx * dx + dz * dz < r * r && pr.p.y > z.g.position.y && pr.p.y < z.g.position.y + 1.9 * z.esc) { pr.blanco = z; return true; } }
  const nc = fis.grilla.buscar(pr.p.x, pr.p.z, 0.3, _candZ); for (let q = 0; q < nc; q++) { const c = _candZ[q]; if ((c.x - pr.p.x) ** 2 + (c.z - pr.p.z) ** 2 < (c.r + 0.2) ** 2 && pr.p.y < fis.techoEn(c, pr.p.x, pr.p.z, 0.2) + 0.1) return true; }
  return false;
}
// explosión de garrafa (del jefe o del lanzagarrafas): lastima al jugador si es del jefe, a los zombis siempre
function explosionGarrafa(x, y, zz, R, danoJ, danoZ, porJugador, excluir) {
  _p.set(x, y, zz); ef.explosion(_p, R * 1.35); sonido.explosion(); salpicar(x, y + 0.6, zz, 10, 5);
  fis.sangre.charco(x, zz, R * 0.4, _cHollin, 6);
  const dj = Math.hypot(J.pos.x - x, J.pos.z - zz); shake = Math.max(shake, Math.max(0.25, 1.1 - dj / 14)); vibrar(dj < 7 ? 110 : 30);
  if (!porJugador && dj < R && estado === 'jugando') { recibirDano(danoJ * (1 - dj / R * 0.6) * MODO().dano, x, zz); empujarJugador((J.pos.x - x) / (dj || 1), (J.pos.z - zz) / (dj || 1), 1.4); }
  let muertos = 0;
  for (const o of zombis) {
    if (!o.vivo || o === excluir) continue;
    const d = Math.hypot(o.g.position.x - x, o.g.position.z - zz); if (d > R) continue;
    _d.set((o.g.position.x - x) / (d || 1), 0, (o.g.position.z - zz) / (d || 1));
    const dn = danoZ * (1 - d / R * 0.5) * (o.T.jefe ? (porJugador ? 0.6 : 0.25) : 1);
    o.vida -= dn; o.flash = 0.15; if (!o.T.jefe) { o.kb.x += _d.x * 12; o.kb.z += _d.z * 12; }
    if (o.T.jefe) hudJefe();
    if (o.vida <= 0) { matar(o, false, _d, false, porJugador ? 'explosion' : null, true); muertos++; }
  }
  fis.explosion(x, y + 0.35, zz, R * 1.3, 7.5); ef.empujar(x, y + 0.35, zz, R * 1.3, 9);
  if (porJugador) { S.explosionMax = Math.max(S.explosionMax, muertos); if (muertos >= 3) logro('explosion'); }
  oir(x, zz, 30);
}
function alCaerProyectil(pr) {
  const dx = J.pos.x - pr.p.x, dz = J.pos.z - pr.p.z, d = Math.hypot(dx, dz);
  if (pr.tipo === 'garrafa') { explosionGarrafa(pr.p.x, pisoEn(pr.p.x, pr.p.z), pr.p.z, pr.radio, pr.dano, pr.jugador ? 150 : 90, pr.jugador, null); return; }
  if (pr.tipo === 'molotov') { // v9.1: se rompe la botella: charco de fuego de grappa
    const y = pisoEn(pr.p.x, pr.p.z); sonido.vidrio(); sonido.fuego(); vibrar(30);
    const f = jfx.fuego(pr.p.x, y, pr.p.z, 3.4, 7, 30, true); if (f) f.arma = 'molotov';
    for (let k = 0; k < 16; k++) ef.llama(pr.p.x + (Math.random() - .5) * 3, y + 0.15, pr.p.z + (Math.random() - .5) * 3);
    ef.impacto(_p.set(pr.p.x, y + 0.2, pr.p.z), 0, 0, 'metal', 0.5, y);
    for (const z of zombis) if (z.vivo && (z.g.position.x - pr.p.x) ** 2 + (z.g.position.z - pr.p.z) ** 2 < 3.4 ** 2) { z.quemaT = 4; z.quemaD = Math.max(z.quemaD || 0, z.T.jefe ? 14 : 30); z.quemaArma = 'molotov'; }
    oir(pr.p.x, pr.p.z, 22); pr.blanco = null; return;
  }
  if (pr.tipo === 'cono') { ef.impacto(pr.p, 0, 0, 'madera'); sonido.golpe(); const dx = J.pos.x - pr.p.x, dz = J.pos.z - pr.p.z, d = Math.hypot(dx, dz); if (d < pr.radio && estado === 'jugando') { recibirDano(pr.dano * MODO().dano, pr.p.x, pr.p.z); empujarJugador(dx / (d || 1), dz / (d || 1), 1.0); } return; }
  if (pr.tipo === 'petardo') { const y = pisoEn(pr.p.x, pr.p.z); ristras.push({ x: pr.p.x, y, z: pr.p.z, n: 8, t: 0.45, aturdidos: new Set() }); sonido.mecha(); oir(pr.p.x, pr.p.z, 45); pr.blanco = null; return; }
  if (pr.tipo === 'bengala') {
    const y = pisoEn(pr.p.x, pr.p.z); sonido.fuego();
    jfx.fuego(pr.p.x, y, pr.p.z, pr.radio, pr.jugador ? 4.5 : 5, pr.dano, pr.jugador);
    for (let k = 0; k < 6; k++) ef.llama(pr.p.x + (Math.random() - .5), y + 0.2, pr.p.z + (Math.random() - .5));
    if (pr.jugador && pr.blanco && pr.blanco.vivo) { const z = pr.blanco; _d.set(pr.v.x, 0, pr.v.z).normalize(); z.quemaT = 4; z.quemaD = Math.max(z.quemaD || 0, 34); z.quemaArma = 'bengalera'; herir(z, 40, false, _d, 1.5, false, 'bengalera', 1); }
    pr.blanco = null; return;
  }
  if (pr.piedra) {
    ef.golpeSuelo(pr.p, pr.radio * 1.5); ef.impacto(pr.p, 0, 0, false); sonido.pisoton();
    shake = Math.max(shake, Math.max(0.2, 0.9 - d / 30));
  } else { ef.baba(pr.p, 14); sonido.salpica(); }
  if (d < pr.radio && estado === 'jugando') {
    recibirDano(pr.dano * MODO().dano, pr.p.x - pr.v.x, pr.p.z - pr.v.z);
    if (!pr.piedra) { J.lento = 1.6; aviso('¡Baba! Te frena'); }
    else empujarJugador(dx / (d || 1), dz / (d || 1), 1.2);
  }
}

// ---------- Zombis: IA ----------
// Todos telegrafían el ataque (prep): se frenan, levantan los brazos y recién después pegan.
// Si te alejás a tiempo, el golpe sale al aire. Se abren en abanico para rodearte.
const _sep = new THREE.Vector3(), _dest = new THREE.Vector3();
let menuZ = false;
// ---------- IA (Actualización 2): ruido, decisiones repartidas en el tiempo, rodeo de obstáculos, cerco ----------
// Los disparos y golpes hacen ruido: los zombis lejos que lo oyen se alertan y vienen; los que no, deambulan acercándose despacio.
const RUIDO = new Float64Array(4); // x, z, radio, tiempo
function oir(x, z, r) { if (eventoOla === 'temporal') r *= 0.6; if ((x - J.pos.x) ** 2 + (z - J.pos.z) ** 2 < 9) ruidoJ = Math.max(ruidoJ, r); /* v13: el medidor de ruido */ /* v9.1: el viento tapa los tiros */ if (r >= RUIDO[2] || tiempo - RUIDO[3] > 0.3) { RUIDO[0] = x; RUIDO[1] = z; RUIDO[2] = r; } RUIDO[3] = tiempo; }
const GRITO = new Float64Array([0, 0, -1]); let eventoPuerto = false; /* U4: grito del Gritón (x, z, hasta) y el contenedor del puerto */
const IA_ALERTA = 32; // m: más cerca de esto, cualquiera persigue
// al entrar a 10 m, cada zombi elige el sector libre del cerco (8 sectores) más cercano al lado por donde viene:
// los que llegan del mismo lado se abren hacia los flancos y la espalda en vez de hacer fila adelante
const _occ = new Float32Array(8);
function elegirLugar(z, p) {
  _occ.fill(0);
  for (let i = 0; i < zombis.length; i++) {
    const o = zombis[i]; if (o === z || !o.vivo || o.rag) continue;
    const ox = o.g.position.x - J.pos.x, oz = o.g.position.z - J.pos.z; if (ox * ox + oz * oz > 144) continue;
    const a = o.slotOk ? o.slot : Math.atan2(oz, ox); _occ[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8] += 1;
  }
  const a0 = Math.atan2(p.z - J.pos.z, p.x - J.pos.x); let mejor = 0, costo = 1e9;
  for (let k = 0; k < 8; k++) {
    let da = k * Math.PI / 4 - a0; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
    const c = _occ[k] * 2.4 + da * 0.6 + (posValida(J.pos.x + Math.cos(k * Math.PI / 4) * 1.2, J.pos.z + Math.sin(k * Math.PI / 4) * 1.2) ? 0 : 6); // pared o banco: ese lugar no sirve
    if (c < costo) { costo = c; mejor = k; }
  }
  z.slot = mejor * Math.PI / 4 + (Math.random() - 0.5) * 0.4; z.slotOk = true;
}
function decidir(z, p, dist, dx, dz) {
  const T = z.T;
  // ¿oyó algo? (el ruido dura 0,4 s)
  if (tiempo - RUIDO[3] < 0.4 && z.tipo !== 'tanque') { const rx = RUIDO[0] - p.x, rz = RUIDO[1] - p.z; if (rx * rx + rz * rz < RUIDO[2] * RUIDO[2]) { if (z.alerta <= 0) z.velMult = Math.min(z.velMult, 0.6); z.alerta = 9; } }
  z.deambula = false; let tx, tz, mod = 1; if (dist > 13) z.slotOk = false;
  let haciaObj = false; z.atacaObj = false;
  if (z.alObj && OBJ.activo && dist > 4) { // v9 historia: va por el objetivo (parrilla, ómnibus, antena) salvo que tenga al jugador encima
    const od = distObj(p.x, p.z);
    if (od < 0.75) { z.atacaObj = true; z.dirX = _od.x; z.dirZ = _od.z; z.modV = 0; z.decT = 0.1; return; }
    tx = _od.x; tz = _od.z; mod = od > 20 ? 1.35 : 1; haciaObj = true;
  }
  const pocos = quedanOla <= 4 || modoPlay; // últimos de la oleada (o Playground): nadie deambula
  if (haciaObj) { } else if (dist > IA_ALERTA && dist < 60 && z.alerta <= 0 && !T.jefe && !pocos && tiempo - (z.deambDesde || 0) < 8) { /* deambula como mucho 8 s */ /* más de 60 m (mapa largo con el puerto): vuelven derecho */ // deambula: hacia un punto corrido del jugador, lento
    const a = z.slot + tiempo * 0.05, ox = J.pos.x + Math.cos(a) * 14 - p.x, oz = J.pos.z + Math.sin(a) * 14 - p.z, ol = Math.hypot(ox, oz) || 1;
    tx = ox / ol; tz = oz / ol; mod = 0.55; z.deambula = true;
  } else if (dist > 10 || T.jefe) { // persigue: abanico (flanco) para no venir todos en fila
    tx = dx / dist; tz = dz / dist;
    if (dist > 3.5 && !T.jefe) {
      const lado = z.flanco * Math.min(9, dist * 0.45);
      const ex = J.pos.x - tz * lado - p.x, ez = J.pos.z + tx * lado - p.z, el = Math.hypot(ex, ez) || 1; tx = ex / el; tz = ez / el;
    }
  } else { // cerca: cada uno va a su lugar del cerco alrededor del jugador (rodean en vez de amontonarse adelante)
    if (!z.slotOk && !T.jefe) elegirLugar(z, p);
    // si su lugar queda del otro lado, lo rodea a ~3 m (de a 55° por vez) en vez de cruzar por adelante del jugador
    let ang = z.slot, r = Math.min(dist, Math.max(0.6, T.alcance * 0.7)); z.orbita = false;
    if (!T.jefe && dist < 7) { const ac = Math.atan2(p.z - J.pos.z, p.x - J.pos.x); let da = z.slot - ac; da = Math.atan2(Math.sin(da), Math.cos(da));
      if (Math.abs(da) > 0.7 && z.orbT > 2.5) { z.slot = ac; da = 0; } // lleva 2,5 s rodeando (algo lo tapa: poste, banco, otro zombi): se queda con el lado donde está y ataca
      if (Math.abs(da) > 0.7) { ang = ac + Math.sign(da) * Math.min(Math.abs(da), 0.95); r = Math.max(2.9, Math.min(dist, 4)); z.orbita = true; mod = 1.3; } } // rodeando se apura un poco: el cerco se cierra antes
    z.orbT = z.orbita ? z.orbT + 0.05 : 0; // decidir corre cada 0,05 s a menos de 12 m
    const sx = J.pos.x + Math.cos(ang) * r - p.x, sz = J.pos.z + Math.sin(ang) * r - p.z, sl = Math.hypot(sx, sz) || 1;
    /* desde 10 m ya se abren hacia su lugar del cerco (antes 7 m: llegaban todos del mismo lado) */ const k = Math.min(1, (10 - dist) / 5); tx = dx / dist * (1 - k) + sx / sl * k; tz = dz / dist * (1 - k) + sz / sl * k;
    const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
  }
  // por tipo
  if (z.tipo === 'corredor' && dist < 22 && dist > 3) { // si lo apuntás, zigzaguea
    const fx = -Math.sin(J.yaw), fz = -Math.cos(J.yaw), ap = -(fx * dx + fz * dz) / dist;
    if (ap > 0.94) { const s = Math.sin(tiempo * 5 + z.slot * 3) * 0.9; const nx = tx - tz * s, nz = tz + tx * s, l = Math.hypot(nx, nz); tx = nx / l; tz = nz / l; }
  } else if (z.tipo === 'escupidor' && dist < 12 && dist > 4.5) { // a distancia: se mueve de costado para no ser blanco fijo
    const s = Math.sin(tiempo * 0.7 + z.slot) > 0 ? 1 : -1; tx = -dz / dist * s; tz = dx / dist * s; mod = 0.5;
  } else if (z.tipo === 'gateador' && dist > 6) mod = 1.1;
  if (!T.jefe && !z.deambula && estado === 'jugando' && (dist > 30 || (pocos && dist > 14))) mod = Math.max(mod, 1.45); // lejos: se apura para llegar (no hay que ir a buscarlo)
  // obstáculos adelante (grilla estática): si el camino corta un auto/contenedor/banco, sale por la tangente del lado que ya eligió
  const rz = (T.jefe ? 0.3 * z.esc : 0.3) + 0.2, L = 2.2 + rz;
  const nc = fis.grilla.buscar(p.x + tx * L * 0.5, p.z + tz * L * 0.5, L * 0.5 + 1.2, _candZ);
  let mejor = 1e9, cx = 0, cz = 0, cr = 0;
  for (let q = 0; q < nc; q++) {
    const c = _candZ[q], ox = c.x - p.x, oz = c.z - p.z, t = ox * tx + oz * tz; if (t < 0 || t > L + c.r) continue;
    const px = ox - tx * t, pz = oz - tz * t, rr = c.r + rz; if (px * px + pz * pz >= rr * rr || t >= mejor) continue;
    mejor = t; cx = ox; cz = oz; cr = rr;
  }
  if (mejor < 1e9) {
    const cl = Math.hypot(cx, cz) || 1, ux = cx / cl, uz = cz / cl;
    if (z.rodeoT <= 0) { z.rodeo = (ux * tz - uz * tx) >= 0 ? 1 : -1; z.rodeoT = 1.5; } // del lado en que ya venía corrido
    const sg = z.rodeo, ax = -uz * sg, az = ux * sg, w = Math.min(1, cr / cl); // tangente
    const nx = tx * (1 - w) + ax * w * 1.2 - ux * Math.max(0, cr - cl) * 2, nz = tz * (1 - w) + az * w * 1.2 - uz * Math.max(0, cr - cl) * 2, l = Math.hypot(nx, nz) || 1;
    tx = nx / l; tz = nz / l;
  }
  z.dirX = tx; z.dirZ = tz; z.modV = mod;
  // las decisiones se reparten: los cercanos piensan más seguido
  z.decT = dist < 12 ? 0.05 : dist < IA_ALERTA ? 0.12 : 0.3;
}
function distObj(x, z) { // distancia al borde del objetivo de la historia; deja en _od la dirección hacia él
  let dx = OBJ.x - x, dz = OBJ.z - z;
  if (OBJ.caja) { const c = Math.cos(OBJ.rot), s = Math.sin(OBJ.rot), lx = -dx * c + dz * s, lz = -dx * s - dz * c, qx = Math.max(-OBJ.caja[0], Math.min(OBJ.caja[0], lx)), qz = Math.max(-OBJ.caja[1], Math.min(OBJ.caja[1], lz));
    const px = OBJ.x + qx * c + qz * s, pz = OBJ.z - qx * s + qz * c; dx = px - x; dz = pz - z; const d = Math.hypot(dx, dz) || 1e-3; _od.x = dx / d; _od.z = dz / d; return d; }
  const d = Math.hypot(dx, dz) || 1e-3; _od.x = dx / d; _od.z = dz / d; return d - OBJ.r;
}
function pegarObj(cant, p) {
  if (!OBJ.activo) return; OBJ.vida -= cant * (OBJ.k || 1); sonido.golpe && sonido.golpe(0.5);
  ef.impacto(_p.set(p.x + _od.x * 0.6, p.y + 1.2, p.z + _od.z * 0.6), -_od.x, -_od.z, true);
  if (tiempo - OBJ.golpeT > 3) { OBJ.golpeT = tiempo; aviso(modoMVD ? '¡Le están dando a la barricada del garaje!' : hist && hist.paso && hist.paso.t === 'escoltar' ? '¡Le están pegando al ómnibus!' : '¡Están rompiendo el objetivo!'); }
}
function golpeZombi(z, dist, dx, dz) {
  // resolvió la preparación: ¿todavía estás al alcance?
  z.ataque = 0.4;
  if (z.atacaObj && OBJ.activo && !(dist < z.T.alcance + 0.55)) { pegarObj(z.T.dano * MODO().dano * 0.8, z.g.position); return; }
  if (dist < z.T.alcance + 0.55 && estado === 'jugando') {
    recibirDano(z.T.dano * MODO().dano, z.g.position.x, z.g.position.z);
    if (z.T.jefe) empujarJugador(dx / dist, dz / dist, 1.4);
    else { const seguido = tiempo - (J.ultEmp || -9) < 0.8; J.ultEmp = tiempo; empujarJugador(dx / dist, dz / dist, seguido ? 0.12 : 0.45); } // golpes en cadena de la horda: empujan menos (si no, una fila de un lado te arrastra y el cerco no se cierra)
  }
}
function simZombis(dt) {
  const enJuego = estado === 'jugando';
  const ola = 1 + Math.min(0.5, (oleada - 1) * 0.055);
  for (let i = zombis.length - 1; i >= 0; i--) {
    const z = zombis[i], p = z.g.position, T = z.T;
    if (!z.vivo) {
      if (!z.yaRag) { // sin ragdoll (no debería pasar): la caída de siempre
        animarZombi(z, dt, 0);
        p.x += z.kb.x * dt; p.z += z.kb.z * dt; z.kb.multiplyScalar(Math.exp(-5 * dt));
        if (z.muerteT > 5) quitarZombi(i);
        continue;
      }
      if (z.flash > 0) z.flash -= dt;
      z.muerteT += dt;
      if (z.hundir) { p.y -= dt * (z.hundirRapido ? 1.1 : 0.32) * Math.min(2.5, z.esc); z.mOk = false; if ((z.hundirT -= dt) <= 0) quitarZombi(i); }
      else if (!z.rag && z.muerteT > CAL[AJ.calidad].vidaCad * (T.jefe ? 1.5 : 1)) empezarHundir(z, false);
      continue;
    }
    const px0 = p.x, pz0 = p.z;
    const dx = J.pos.x - p.x, dz = J.pos.z - p.z, dist = Math.hypot(dx, dz) || 0.001;
    z.velMult = Math.min(1, z.velMult + dt * 1.6);
    if (z.quemaT > 0) { // Infinito: prendido fuego
      z.quemaT -= dt; z.vida -= z.quemaD * dt; z.flash = Math.max(z.flash, 0.03);
      if ((z.quemaE = (z.quemaE || 0) - dt) <= 0) { z.quemaE = 0.1; ef.llama(p.x + (Math.random() - .5) * 0.4, p.y + (0.5 + Math.random()) * z.esc, p.z + (Math.random() - .5) * 0.4); if (z.T.jefe) hudJefe(); }
      if (z.vida <= 0) { _d.set(-dx / dist, 0, -dz / dist); matar(z, false, _d, false, z.quemaArma, false); continue; }
    }
    let v = T.vel * (T.jefe ? 1 : ola) * z.velMult * (z.rengo ? 0.62 : 1) * (modoPlay ? MODO().vel : 1) * (z.velOficio || 1);
    if (!enJuego) v *= 0.4;
    if (z.sube) { p.y += dt * 1.3; v *= 0.35; if (p.y >= -0.5) z.sube = false; }
    if (z.prep > 0 || z.ataque > 0 || z.aturdido > 0) v = 0;
    // a dónde va: decisión cacheada (decidir) que se recalcula cada 0,05-0,3 s según la distancia
    if (z.alerta > 0) z.alerta -= dt;
    if ((z.decT -= dt) <= 0 || z.dirX === undefined) decidir(z, p, dist, dx, dz);
    let tx = z.dirX, tz = z.dirZ; v *= z.modV;
    if (dist < 2.5 && !z.orbita) { tx = dx / dist; tz = dz / dist; } // pegado: directo (salvo que esté rodeando hacia su lugar)
    let mira = Math.atan2(dx, dz); if (z.atacaObj) mira = Math.atan2(z.dirX, z.dirZ);
    z.golpeT -= dt; if (z.ataque > 0) z.ataque -= dt; if (z.aturdido > 0) z.aturdido -= dt;
    const alcance = T.alcance;
    // --- comportamiento por tipo
    const quieto13 = modoMVD && !z.despierto; // v13: en el barrio, los especiales dormidos no actúan
    if (z.tipo === 'escupidor' && enJuego && !z.sube && !quieto13) {
      z.timerIA -= dt;
      if (dist < 14 && dist > 4.5 && local(p.x, p.z, _l).d > -10.4) { // en la arena no se planta: primero sube a la rambla
        v *= dist < (quedanOla <= 2 ? 6 : 10) ? 0 : 0.6; // se planta a distancia (si es de los últimos, se arrima: que no quede escondido escupiendo detrás de un auto)
        if (z.timerIA <= 0 && z.prep <= 0) { z.prep = z.prepTotal = T.prep; z.accion = 'escupir'; z.timerIA = 3 + Math.random() * 1.5; }
      }
    }
    if (z.tipo === 'griton' && enJuego && !z.sube && !quieto13) { /* U4: se planta y grita: alerta y apura a la horda cercana */
      z.timerIA -= dt;
      if (dist < 24 && dist > 3 && z.timerIA <= 0 && z.prep <= 0) { z.prep = z.prepTotal = T.prep; z.accion = 'gritar'; z.timerIA = 7 + Math.random() * 3; v = 0; }
    }
    if (tiempo < GRITO[2] && !T.jefe && z.tipo !== 'griton') { const gx = p.x - GRITO[0], gz = p.z - GRITO[1]; if (gx * gx + gz * gz < 900) v *= 1.3; }
    if (z.tipo === 'murguista' && enJuego && !z.sube) { /* v9.1: se planta y le da al bombo: onda que aturde y la horda acelera al ritmo */
      z.timerIA -= dt;
      if (dist < 15 && dist > 3.5 && z.timerIA <= 0 && z.prep <= 0 && z.aturdido <= 0) { z.prep = z.prepTotal = 0.95; z.accion = 'tambor'; z.timerIA = 5.5 + Math.random() * 2.5; sonido.repique(); }
      if (z.prep > 0 && z.accion === 'tambor') v = 0;
    }
    if (z.tipo === 'surfista' && enJuego && !z.sube) { /* v9.1: viene en zigzag y se tira encima como en una ola */
      z.timerIA -= dt;
      if (z.cargaT > 0) {
        z.cargaT -= dt; v = 0; const cv = 10.5 * dt; p.x += z.cdx * cv; p.z += z.cdz * cv; mira = Math.atan2(z.cdx, z.cdz);
        if (Math.random() < 0.35) ef.impacto(_p.set(p.x, p.y + 0.15, p.z), -z.cdx, -z.cdz, false);
        if (dist < 1.5 && !z.pego) { z.pego = true; z.cargaT = 0; z.golpeT = 1.1; recibirDano(T.dano * 1.6 * MODO().dano, p.x, p.z); empujarJugador(z.cdx, z.cdz, 1.7); shake = Math.max(shake, 0.55); aviso('¡Te revolcó un surfista!'); }
      } else if (dist > 3.2 && dist < 7.5 && z.timerIA <= 0 && z.prep <= 0 && z.aturdido <= 0) { z.prep = z.prepTotal = 0.38; z.accion = 'tabla'; z.timerIA = 3 + Math.random() * 1.5; }
      else if (dist > 4.2 && z.prep <= 0) { const w = Math.sin(tiempo * 3.4 + z.flanco * 6) * 0.9, ox = -tz, oz = tx; tx += ox * w; tz += oz * w; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; }
    }
    if (z.grupo) v *= z.grupo.furiaT > tiempo ? 1.5 : z.grupo.vivos >= 3 ? 1.12 : 1; /* v9.1: la hinchada en bloque; si les bajás uno, se calientan */
    if (z.ritmoT > tiempo) v *= 1.25;
    if (z.tipo === 'explosivo' && enJuego && !quieto13) {
      if (z.mecha > 0) {
        z.mecha -= dt; v = T.vel * 0.5;
        if (Math.floor(z.mecha * 8) !== Math.floor((z.mecha + dt) * 8)) sonido.mecha();
        if (z.mecha <= 0) { explotar(z, false); continue; }
      } else if (dist < 2.6) { z.mecha = 0.9; aviso('¡Se va a reventar!'); }
    }
    if (z.tipo === 'patovica' && enJuego) {
      z.timerIA -= dt;
      if (z.cargaT > 0) { // embestida en línea recta
        z.cargaT -= dt; v = 0;
        const cv = 12 * dt; p.x += z.cdx * cv; p.z += z.cdz * cv; mira = Math.atan2(z.cdx, z.cdz);
        if (Math.random() < 0.3) ef.impacto(_p.set(p.x, p.y + 0.2, p.z), -z.cdx, -z.cdz, false);
        if (Math.hypot(J.pos.x - p.x, J.pos.z - p.z) < 2.2) {
          recibirDano(32 * MODO().dano, p.x, p.z); empujarJugador(z.cdx, z.cdz, 2.5); z.cargaT = 0; shake = 1; z.golpeT = 1.2;
        }
        const nc = fis.grilla.buscar(p.x, p.z, 1.3, _candZ);
        for (let q = 0; q < nc; q++) { const c = _candZ[q]; if ((c.x - p.x) ** 2 + (c.z - p.z) ** 2 < (c.r + 1.3) ** 2 && (c.x - p.x) * z.cdx + (c.z - p.z) * z.cdz > 0) { // se la dio contra un auto
          z.cargaT = 0; z.aturdido = 2.6; sonido.chapa(); sonido.golpe(); shake = Math.max(shake, 0.7); ef.impacto(_p.set(p.x, p.y + 2, p.z), -z.cdx, -z.cdz, true);
          aviso('¡Se la dio! Ahora pegale'); break;
        } }
        if (local(p.x, p.z, _l).d < -10 || _l.d > 20) z.cargaT = 0;
      } else if (z.timerIA <= 0 && dist > 6 && dist < 22 && z.prep <= 0 && z.aturdido <= 0) {
        z.prep = z.prepTotal = 0.9; z.accion = 'cargar'; z.timerIA = 5 + Math.random() * 2; sonido.rugido(0.8); sonido.carga();
      }
    }
    if (z.tipo === 'cerro' && enJuego) {
      z.piedraT -= dt;
      if (z.piedraT <= 0 && dist > 7 && z.prep <= 0) { z.prep = z.prepTotal = 1.0; z.accion = 'piedra'; z.piedraT = (z.fase2 ? 3.2 : 4.5) + Math.random(); }
      // al perder vida llama refuerzos
      const k = z.vida / z.vidaMax;
      if (!z.fase2 && k < 0.66) { z.fase2 = true; refuerzos(5); }
      if (!z.fase3 && k < 0.33) { z.fase3 = true; refuerzos(6); }
    }
    if (T.jefe && enJuego && z.t1 !== undefined) { const r = iaJefe(z, p, dt, dist, dx, dz); if (r === 'quieto') v = 0; else if (r) v *= r; if (z.cargaT > 0 && (z.tipo === 'garrafero' || z.tipo === 'cuidacoches')) { mira = Math.atan2(z.cdx, z.cdz); } }
    if (z.rugidoT !== undefined && T.jefe) { z.rugidoT -= dt; if (z.rugidoT <= 0) { z.rugidoT = 7 + Math.random() * 5; if (enJuego) sonido.rugido(z.tipo === 'cerro' ? 0.55 : 0.8); } }
    // --- preparación y ataque cuerpo a cuerpo
    const cerca = dist < alcance + 0.2 || (z.atacaObj && OBJ.activo);
    if (cerca && enJuego && z.golpeT <= 0 && z.prep <= 0 && !z.sube && z.ataque <= 0 && z.aturdido <= 0 && z.tipo !== 'explosivo' && !(z.cargaT > 0)) {
      z.prep = z.prepTotal = T.prep * (MODO().dano > 1 ? 0.85 : 1); z.accion = z.tipo === 'cerro' ? 'pisoton' : 'golpe'; z.golpeT = 1.2 + Math.random() * 0.3;
      if (z.tipo === 'cerro') pisoAviso(p, 5.5, T.prep);
    }
    if (z.prep > 0) {
      z.prep -= dt;
      if (z.prep <= 0) {
        z.prep = 0;
        if (z.accion === 'golpe') golpeZombi(z, dist, dx, dz);
        else if (z.accion === 'pisoton') {
          z.ataque = 0.4; sonido.pisoton(); ef.golpeSuelo(p, 8); shake = Math.max(shake, 1); vibrar(120);
          if (dist < 5.5 && enJuego) { recibirDano(T.dano * MODO().dano, p.x, p.z); empujarJugador(dx / dist, dz / dist, 2.2); }
        } else if (z.accion === 'gritar' && enJuego) {
          oir(p.x, p.z, 40); GRITO[0] = p.x; GRITO[1] = p.z; GRITO[2] = tiempo + 4; sonido.grito(); z.ataque = 0.5;
          if (modoMVD) { for (const o of zombis) if (o.vivo && !o.encerrado && (o.g.position.x - p.x) ** 2 + (o.g.position.z - p.z) ** 2 < 32 * 32) { o.despierto = true; o.tirado = false; o.alerta = 9; o.velMult = Math.max(o.velMult, 0.6); } if (tiempo > (z.avisoGrito || 0)) { z.avisoGrito = tiempo + 8; aviso('¡Un chillón! Despertó a los de la cuadra'); } } // v13
          if (dist < 15) { shake = Math.max(shake, 0.35); aviso('¡Un Gritón llamó a la horda!'); }
        } else if (z.accion === 'escupir' && enJuego) {
          _p.set(p.x, p.y + 1.6 * z.esc, p.z); _fin.set(J.pos.x, J.pos.y + 0.2, J.pos.z);
          ef.lanzar('baba', _p, _fin, Math.max(0.6, dist / 14), T.dano, 1.4, J.pos.y); sonido.escupe(); z.ataque = 0.4;
        } else if (z.accion === 'piedra' && enJuego) {
          _p.set(p.x, p.y + 5.5, p.z);
          _fin.set(J.pos.x + (Math.random() - .5) * 2, J.pos.y, J.pos.z + (Math.random() - .5) * 2);
          ef.lanzar('piedra', _p, _fin, 1.5, 28, 2.6, J.pos.y); sonido.tiraPiedra(); z.ataque = 0.4;
        } else if (z.accion === 'tambor' && !z.T.jefe && enJuego) bomboMurga(z, p);
        else if (z.accion === 'tabla' && enJuego) { z.cargaT = 0.5; z.cdx = dx / dist; z.cdz = dz / dist; z.pego = false; sonido.salpica(); }
        else if (z.accion === 'cargar' && enJuego) {
          z.cargaT = 1.6; z.cdx = dx / dist; z.cdz = dz / dist;
        } else if (enJuego && z.T.jefe) ataqueJefe(z, p, dist, dx, dz);
      }
    }
    // separación entre zombis
    _sep.set(0, 0, 0);
    const nv = grillaZ.buscar(p.x, p.z, 0.375 * (z.esc + escMax) + 0.1, _vec);
    for (let q = 0; q < nv; q++) {
      const o = _vec[q]; if (o === z || !o.vivo) continue;
      const ex = p.x - o.g.position.x, ez = p.z - o.g.position.z, e2 = ex * ex + ez * ez;
      const md = 0.75 * (z.esc + o.esc) * 0.5;
      if (e2 < md * md && e2 > 1e-6) { const e = Math.sqrt(e2), w = o.T.jefe ? 3 : o.tipo === 'tanque' ? 2 : 1; _sep.x += ex / e * (md - e) * w; _sep.z += ez / e * (md - e) * w;
        // no se atraviesan: si se meten más de un 35 %, se corrige la posición ya (mitad cada uno, el grande empuja más)
        const pen = md * 0.65 - e; if (pen > 0) { const k = pen * (w / (w + (z.T.jefe ? 3 : z.tipo === 'tanque' ? 2 : 1))); p.x += ex / e * k; p.z += ez / e * k; }
      }
    }
    const mv = cerca ? 0 : v;
    z.g.rotation.y += Math.atan2(Math.sin(mira - z.g.rotation.y), Math.cos(mira - z.g.rotation.y)) * Math.min(1, dt * (T.jefe ? 4 : 10));
    p.x += (tx * mv + z.kb.x + _sep.x * 4) * dt;
    p.z += (tz * mv + z.kb.z + _sep.z * 4) * dt;
    z.kb.multiplyScalar(Math.exp(-4 * dt));
    const rz = T.jefe ? 0.3 * z.esc : 0.3;
    const nc = fis.grilla.buscar(p.x, p.z, rz, _candZ);
    for (let q = 0; q < nc; q++) {
      const c = _candZ[q], cx = p.x - c.x, cz = p.z - c.z, c2 = cx * cx + cz * cz, rr = c.r + rz;
      if (c2 < rr * rr) { // empuja afuera y lo hace rodear el obstáculo hacia el jugador
        const c1 = Math.sqrt(c2) || 1, ux = cx / c1, uz = cz / c1;
        p.x = c.x + ux * rr; p.z = c.z + uz * rr;
        // rodea siempre para el mismo lado un rato (si no, entre dos obstáculos se queda temblando)
        if (z.rodeoT <= 0) { z.rodeo = (-uz * dx + ux * dz) >= 0 ? 1 : -1; z.rodeoT = 1.2; }
        const sg = z.rodeo;
        p.x += -uz * sg * Math.max(mv, 1.2) * dt; p.z += ux * sg * Math.max(mv, 1.2) * dt;
      }
    }
    z.rodeoT -= dt;
    if (vallasVivas) chocarValla(z, p, T, dt);
    // ¿está trancado? cada 2 s mira si se acercó; si no, cambia de lado y de abanico; si sigue, reaparece
    if ((z.chequeoT = (z.chequeoT || 2) - dt) <= 0) {
      z.chequeoT = 2;
      if (!cerca && enJuego && !z.sube && z.prep <= 0 && z.aturdido <= 0 && dist > (z.distPrev || 1e9) - 0.6) {
        z.trancado = (z.trancado || 0) + 1; z.rodeo = -z.rodeo || 1; z.rodeoT = 2; z.flanco = (Math.random() * 2 - 1) * 0.3;
        if (((z.trancado >= (quedanOla <= 4 ? 2 : 3) && dist > 15) || z.trancado >= 6) && !T.jefe && !modoMVD) { ubicar(z, false); z.trancado = 0; } // v9.1: red de seguridad también a menos de 15 m (uno quedó clavado contra el muro de la arena)
      } else z.trancado = 0;
      // muy lejos (se fue por la punta del mapa o quedó atrás): reaparece en el anillo, fuera de la vista
      if (enJuego && !modoMVD && !T.jefe && !z.sube && dist > 48) ubicar(z, false); // v11: en el barrio nadie reaparece
      z.distPrev = dist;
    }
    // límites del mapa (los del río pueden estar en la arena)
    if (modoMVD) { p.y += (mvd.pisoEn(p.x, p.z) - p.y) * Math.min(1, dt * 5); } else {
    const lz = local(p.x, p.z, _l);
    if (lz.i < LIM_I0 - 6 || lz.i > LIM_I1 + 6) { aMundo(Math.max(LIM_I0 - 6, Math.min(LIM_I1 + 6, lz.i)), lz.d, _o); p.x = _o.x; p.z = _o.z; }
    if (!z.sube) p.y += (piso(lz.d) - p.y) * Math.min(1, dt * 5); }
    // los que vienen del río saltan el muro
    if (!modoMVD) { const lz = local(p.x, p.z, _l); if (lz.d > -12.4 && lz.d < -10.6 && !z.sube) p.y = Math.max(p.y, 2.6); }
    // menú: si llegan a la cámara, vuelven a salir lejos
    if (estado === 'inicio' && dist < 5) ubicar(z, false);
    z.gemido -= dt;
    if (z.gemido <= 0) { z.gemido = 4 + Math.random() * 8; if (dist < 40 && estado !== 'inicio') sonido.gemido(z.tipo === 'tanque' ? 0.6 : z.tipo === 'corredor' ? 1.4 : z.T.jefe ? 0.45 : 1); }
    if (dist < 30 || (z.animPar = !z.animPar)) animarZombi(z, dist < 30 ? dt : dt * 2, cerca ? 0.3 : mv / 1.5); // lejos: se anima un paso sí, otro no
    // rastro de sangre: los que se arrastran, los rengos y los muy lastimados
    if (enJuego && !z.sube && !T.jefe && (z.tipo === 'gateador' || z.rengo || z.sinBrazo[0] || z.sinBrazo[1] || z.vida < z.vidaMax * 0.45)) {
      const mx = p.x - px0, mz = p.z - pz0; z.rastro += Math.sqrt(mx * mx + mz * mz);
      const arr = z.tipo === 'gateador';
      if (z.rastro > (arr ? 0.5 : 0.85 + Math.random() * 0.5)) {
        z.rastro = 0; const fx = Math.sin(z.g.rotation.y), fz = Math.cos(z.g.rotation.y);
        if (arr) fis.sangre.gota(p.x - fx * 0.25, p.z - fz * 0.25, 0.3, z.cSangre, z.g.rotation.y, true);
        else fis.sangre.gota(p.x + (Math.random() - .5) * 0.3, p.z + (Math.random() - .5) * 0.3, 0.07 + Math.random() * 0.09, z.cSangre);
      }
    }
  }
}
function refuerzos(n) {
  sonido.rugido(0.5); mensaje('¡Llamó a los suyos!', '', true);
  for (let k = 0; k < n; k++) { const z = spawn(k % 2 ? 'gateador' : 'corredor', true); if (z) z.sube = false; }
}
// ---------- v8: IA de los jefes nuevos ----------
// Todos telegrafían: línea en el piso (lance), círculo rojo (garrafa, bengala), onda con huecos (tambor), cono (murga).
const _mano = new THREE.Vector3();
function manoJefe(z, j = 1) { z.manos[j].updateWorldMatrix(true, false); return z.manos[j].getWorldPosition(_mano); }
function refuerzosDe(n, tipo, vestir) { for (let k = 0; k < n; k++) { const o = spawn(tipo, true); if (o) { o.sube = false; o.alerta = 9; if (vestir) vestir(o, k); } } }
const _ang = a => Math.atan2(Math.sin(a), Math.cos(a));
const AP_SALUDO = 1.1, R_SALUDO = 12;
function iaJefe(z, p, dt, dist, dx, dz) {
  const k = z.vida / z.vidaMax, ocupado = z.prep > 0 || z.ataque > 0 || z.aturdido > 0;
  z.t1 -= dt;
  switch (z.tipo) {
    case 'asador': return iaAsador(z, p, dt, dist, dx, dz, k, ocupado); // v14
    case 'anzuelo': {
      if (!z.fase2 && k < 0.5) { z.fase2 = true; mensaje('¡Salieron de la escollera!', 'Don Anzuelo llamó a los suyos', true); refuerzosDe(4, 'gateador'); sonido.rugido(0.7); }
      if (z.ganchoD >= 0) { // el anzuelo vuela por la línea marcada
        z.ganchoD += 30 * dt;
        _p.set(p.x + z.gx * z.ganchoD, J.pos.y + 1.2, p.z + z.gz * z.ganchoD); jfx.tanza(manoJefe(z), _p);
        if (Math.hypot(J.pos.x - _p.x, J.pos.z - _p.z) < 1.05) { z.ganchoD = -1; z.enganche = 1.5; z.engDano = 0; sonido.engancha(); aviso('¡Te enganchó! Tirale para soltarte'); vibrar([40, 30, 40]); }
        else if (z.ganchoD > 19) { z.ganchoD = -1; jfx.tanza(null); if (--z.lances > 0) z.t1 = 0.35; }
        return 'quieto';
      }
      if (z.enganche > 0) { // te arrastra hacia él
        z.enganche -= dt;
        if (dist > 2.6) empujarJugador(-dx / dist, -dz / dist, 7 * dt);
        _p.set(J.pos.x, J.pos.y + 1.1, J.pos.z); jfx.tanza(manoJefe(z), _p);
        if (dist <= 2.6 || z.enganche <= 0 || z.engDano > z.vidaMax * 0.05) {
          if (dist <= 2.9) { recibirDano(z.T.dano * 1.2 * MODO().dano, p.x, p.z); empujarJugador(dx / dist, dz / dist, 1.6); shake = Math.max(shake, 0.8); sonido.golpe(); z.ataque = 0.4; }
          else aviso('¡Te soltaste!');
          z.enganche = 0; jfx.tanza(null); z.golpeT = 1.2;
        }
        return 'quieto';
      }
      if (!ocupado && z.t1 <= 0 && dist > 4.5 && dist < 18) {
        z.t1 = (z.fase2 ? 3.6 : 4.8) + Math.random(); if (z.lances <= 0) z.lances = z.fase2 ? 2 : 1;
        z.prep = z.prepTotal = 0.85; z.accion = 'lance'; z.gx = dx / dist; z.gz = dz / dist;
        jfx.linea(p.x, p.y, p.z, Math.atan2(-z.gx, -z.gz), 19, 1.2, 0.85);
      }
      return dist < 7 ? 0.5 : 1; // se queda a distancia de lance
    }
    case 'garrafero': {
      if (z.t2 > 0 && (z.t2 -= dt) <= 0) z.f.garrafaMano = true;
      if (!z.fase2 && k < 0.6) { z.fase2 = true; mensaje('¡Reparto doble!', 'Ahora tira de a tres', true); }
      if (!z.fase3 && k < 0.3 && !z.sinRack && !ocupado) { z.fase3 = true; z.prep = z.prepTotal = 1.1; z.accion = 'carga'; aviso('¡Prendió las garrafas! Tirale a la espalda'); sonido.mecha(); }
      if (z.cargaT > 0) { // embestida con la carga de la espalda prendida
        z.cargaT -= dt; z.cargaG = z.cargaT;
        z.cdx += (dx / dist - z.cdx) * Math.min(1, dt * 1.4); z.cdz += (dz / dist - z.cdz) * Math.min(1, dt * 1.4); const l = Math.hypot(z.cdx, z.cdz) || 1; z.cdx /= l; z.cdz /= l;
        p.x += z.cdx * 5.4 * dt; p.z += z.cdz * 5.4 * dt;
        if ((z.llamaT -= dt) <= 0) { z.llamaT = 0.04; ef.llama(p.x - z.cdx * 0.6 * z.esc, p.y + 1.5 * z.esc, p.z - z.cdz * 0.6 * z.esc); if (Math.random() < 0.15) sonido.mecha(); }
        if (z.rackDano > z.vidaMax * 0.07) reventarRack(z, true);
        else if (dist < 2.7 || z.cargaT <= 0) reventarRack(z, false);
        return 'quieto';
      }
      if (!ocupado && z.t1 <= 0 && dist > 5 && dist < 26) { z.t1 = (z.fase2 ? 2.7 : 3.4) + Math.random() * 0.8; z.prep = z.prepTotal = 0.8; z.accion = z.fase2 ? 'tirar3' : 'tirar'; }
      return dist < 8 ? 0.5 : 1;
    }
    case 'bengala': {
      if ((z.llamaT -= dt) <= 0) { z.llamaT = 0.07; const m = manoJefe(z, 1); ef.llama(m.x, m.y + 0.25 * z.esc, m.z); if (z.f.bengala2) { const m0 = manoJefe(z, 0); ef.llama(m0.x, m0.y + 0.25 * z.esc, m0.z); } }
      if (!z.fase2 && k < 0.6 && !ocupado) { z.fase2 = true; z.f.bengala2 = true; z.prep = z.prepTotal = 1.0; z.accion = 'llamar'; z.llamarTipo = 'barra'; }
      if (z.mandaT > 0) { z.mandaT -= dt; return 2.7; } // se manda de frente
      z.mandaCD -= dt;
      if (!ocupado && z.mandaCD <= 0 && dist > 7 && dist < 20) { z.mandaCD = 7 + Math.random() * 3; z.mandaT = 1.4; sonido.rugido(0.9); aviso('¡Se manda el Bengala!'); return 2.7; }
      if (!ocupado && z.t1 <= 0 && dist > 4 && dist < 22) { z.t1 = (z.fase2 ? 2.3 : 3.0) + Math.random() * 0.8; z.prep = z.prepTotal = 0.6; z.accion = 'tirar'; }
      return 1;
    }
    case 'lubolo': {
      if (!z.fase2 && k < 0.5 && !ocupado && z.beatN <= 0) { z.fase2 = true; z.prep = z.prepTotal = 1.0; z.accion = 'llamar'; z.llamarTipo = 'cuerda'; }
      if (z.beatN > 0) { // la llamada: golpes de tambor en ritmo, cada uno larga una onda
        z.beatT -= dt;
        if (z.beatT <= 0) { z.beatN--; z.beatT = z.fase2 ? 0.5 : 0.65; golpeTambor(z, p); }
        return 'quieto';
      }
      if (!ocupado && z.t1 <= 0 && dist < 20) { z.t1 = (z.fase2 ? 4.4 : 5.8) + Math.random(); z.prep = z.prepTotal = 0.75; z.accion = 'tambor'; sonido.repique(); }
      return 1;
    }
    case 'cuidacoches': { /* v9.1: el naranjita: tira conos, pita y llama a los suyos, y se manda con la franela */
      if (!z.fase2 && k < 0.5 && !ocupado && !(z.cargaT > 0)) { z.fase2 = true; z.prep = z.prepTotal = 1.0; z.accion = 'silbato'; z.silba = 'hinchada'; }
      if (z.cargaT > 0) {
        z.cargaT -= dt; const cv = 9.5 * dt; p.x += z.cdx * cv; p.z += z.cdz * cv;
        if ((z.llamaT -= dt) <= 0) { z.llamaT = 0.06; ef.impacto(_p.set(p.x, p.y + 0.2, p.z), -z.cdx, -z.cdz, false); }
        if (dist < 2.6) { recibirDano(28 * MODO().dano, p.x, p.z); empujarJugador(z.cdx, z.cdz, 2.3); shake = Math.max(shake, 0.9); sonido.golpe(); z.cargaT = 0; z.golpeT = 1.2; aviso('¡Te cobró el estacionamiento!'); }
        const nc = fis.grilla.buscar(p.x, p.z, 1.3, _candZ);
        for (let q = 0; q < nc; q++) { const c = _candZ[q]; if ((c.x - p.x) ** 2 + (c.z - p.z) ** 2 < (c.r + 1.3) ** 2 && (c.x - p.x) * z.cdx + (c.z - p.z) * z.cdz > 0) {
          z.cargaT = 0; z.aturdido = 2.4; sonido.chapa(); sonido.golpe(); shake = Math.max(shake, 0.6); ef.impacto(_p.set(p.x, p.y + 2, p.z), -z.cdx, -z.cdz, true); aviso('¡Se la dio contra un auto que cuidaba!'); break; } }
        if (local(p.x, p.z, _l).d < -10 || _l.d > 20) z.cargaT = 0;
        return 'quieto';
      }
      z.t2 -= dt;
      if (!ocupado && z.t2 <= 0 && dist < 30) { z.t2 = 13 + Math.random() * 3; z.prep = z.prepTotal = 0.9; z.accion = 'silbato'; z.silba = 'naranjitas'; }
      else if (!ocupado && z.t1 <= 0 && dist > 5 && dist < 24) {
        z.t1 = (z.fase2 ? 2.6 : 3.4) + Math.random() * 0.8;
        if (z.fase2 && Math.random() < 0.45) { z.prep = z.prepTotal = 0.85; z.accion = 'cargaC'; z.cdx = dx / dist; z.cdz = dz / dist; jfx.linea(p.x, p.y, p.z, Math.atan2(-z.cdx, -z.cdz), 16, 2.2, 0.85); sonido.rugido(0.8); }
        else { z.prep = z.prepTotal = 0.75; z.accion = 'conos'; }
      }
      return dist < 7 ? 0.6 : 1;
    }
    case 'tablado': {
      if (!z.fase2 && k < 0.66 && !ocupado && z.saludoN <= 0) { z.fase2 = true; z.prep = z.prepTotal = 1.1; z.accion = 'llamar'; z.llamarTipo = 'coro'; }
      if (!z.fase3 && k < 0.33) { z.fase3 = true; mensaje('¡La retirada!', 'Don Tablado barre con todo', true); sonido.murga(); }
      if (z.saludoN > 0) { // retirada: barre a los costados
        z.saludoT -= dt;
        if (z.saludoT <= 0) {
          conoGolpe(z, z.saludoSig); z.saludoN--;
          if (z.saludoN > 0) { z.saludoSig = z.saludoBase - 0.95; jfx.cono(p.x, p.y, p.z, z.saludoSig + Math.PI, AP_SALUDO, R_SALUDO, 0.5); z.saludoT = 0.5; z.ataque = 0.35; }
        }
        return 'quieto';
      }
      if (!ocupado && z.t1 <= 0 && dist < 12) {
        z.t1 = (z.fase3 ? 4.2 : 4.8) + Math.random(); z.prep = z.prepTotal = 0.9; z.accion = 'saludo'; z.saludoAng = Math.atan2(dx, dz);
        jfx.cono(p.x, p.y, p.z, z.saludoAng + Math.PI, AP_SALUDO, R_SALUDO, 0.9); sonido.pito();
      }
      return dist > 12 ? 1.35 : 1;
    }
  }
  return 1;
}
function ataqueJefe(z, p, dist, dx, dz) {
  if (z.tipo === 'asador') return ataqueAsador(z, p, dist, dx, dz); // v14
  const a = z.accion;
  if (a === 'lance') { z.ganchoD = 0.6; sonido.latigo(); z.ataque = 0.4; }
  else if (a === 'tirar' || a === 'tirar3') {
    z.ataque = 0.4; const m = manoJefe(z); const ox = m.x, oy = m.y, oz = m.z, px = -dz / dist, pz = dx / dist;
    if (z.tipo === 'garrafero') {
      const n = a === 'tirar3' ? 3 : 1;
      for (let i = 0; i < n; i++) { const off = n > 1 ? (i - 1) * 3.4 : 0; _p.set(ox, oy, oz); _fin.set(J.pos.x + px * off + (Math.random() - .5) * 1.2, J.pos.y, J.pos.z + pz * off + (Math.random() - .5) * 1.2); ef.lanzar('garrafa', _p, _fin, 1.05 + dist / 35 + i * 0.12, 30, 3.4, J.pos.y); }
      sonido.tiraPiedra(); z.f.garrafaMano = false; z.t2 = 0.9;
    } else {
      const n = z.fase2 ? 2 : 1;
      for (let i = 0; i < n; i++) { const off = n > 1 ? (i ? 2.2 : -2.2) : 0; _p.set(ox, oy, oz); _fin.set(J.pos.x + px * off + (Math.random() - .5), J.pos.y, J.pos.z + pz * off + (Math.random() - .5)); ef.lanzar('bengala', _p, _fin, 0.9 + dist / 45, 14, 2.2, J.pos.y); }
      sonido.bengala();
    }
  }
  else if (a === 'tambor') { z.beatN = z.fase2 ? 4 : 3; z.beatT = 0; }
  else if (a === 'conos') {
    z.ataque = 0.4; const m = manoJefe(z), px = -dz / dist, pz = dx / dist, n = z.fase2 ? 4 : 3;
    for (let i = 0; i < n; i++) { const off = (i - (n - 1) / 2) * 2.6; _p.set(m.x, m.y, m.z); _fin.set(J.pos.x + px * off + (Math.random() - .5), J.pos.y, J.pos.z + pz * off + (Math.random() - .5)); ef.lanzar('cono', _p, _fin, 0.9 + dist / 38 + i * 0.07, 16, 1.8, J.pos.y); }
    sonido.tiraPiedra();
  }
  else if (a === 'silbato') {
    z.ataque = 0.5; sonido.pito(); setTimeout(() => sonido.pito(), 260);
    if (z.silba === 'hinchada') { mensaje('¡Dale que entra!', 'El Cuidacoches llamó a la hinchada', true); const o = spawn('hincha', true); if (o) { o.sube = false; o.alerta = 9; } }
    else { aviso('¡Pitó! Vienen los naranjitas'); refuerzosDe(3, 'corredor', o => { o.f.chaleco = true; o.cAcc2.setHex(0xff7a10); }); }
  }
  else if (a === 'cargaC') { z.cargaT = 1.5; z.llamaT = 0; sonido.carga(); }
  else if (a === 'saludo') { conoGolpe(z, z.saludoAng); if (z.fase3) { z.saludoBase = z.saludoAng; z.saludoN = 2; z.saludoSig = z.saludoAng + 0.95; jfx.cono(p.x, p.y, p.z, z.saludoSig + Math.PI, AP_SALUDO, R_SALUDO, 0.5); z.saludoT = 0.5; } }
  else if (a === 'llamar') llamarJefe(z);
  else if (a === 'carga') { z.cargaT = 4.5; z.cdx = dx / dist; z.cdz = dz / dist; z.rackDano = 0; sonido.rugido(0.7); }
}
function reventarRack(z, porJugador) {
  const p = z.g.position, bx = p.x - Math.sin(z.g.rotation.y) * 0.5 * z.esc, bz = p.z - Math.cos(z.g.rotation.y) * 0.5 * z.esc;
  z.f.garrafas = false; z.sinRack = true; z.cargaT = 0; z.cargaG = 0;
  explosionGarrafa(bx, p.y + 0.4, bz, 5.5, porJugador ? 26 : 44, 130, false, z);
  z.vida -= z.vidaMax * (porJugador ? 0.16 : 0.08); z.aturdido = porJugador ? 3.2 : 1.2; z.flash = 0.3; hudJefe();
  mensaje(porJugador ? '¡Le reventaste las garrafas!' : '¡Reventó todo!', porJugador ? 'Está mareado: dale con todo' : 'La próxima tirale a la espalda', !porJugador);
  if (z.vida <= 0) { _d.set(Math.sin(z.g.rotation.y), 0, Math.cos(z.g.rotation.y)); matar(z, false, _d, false, porJugador ? 'explosion' : null, true); }
}
function golpeTambor(z, p) {
  sonido.tambor(); z.ataque = 0.3; shake = Math.max(shake, 0.25); ef.golpeSuelo(p, 3);
  let aj = Math.atan2(J.pos.z - p.z, J.pos.x - p.x); if (aj < 0) aj += Math.PI * 2;
  const g1 = (aj + (Math.random() - .5) * 2.0 + Math.PI * 2) % (Math.PI * 2);
  const dos = !z.fase2 || Math.random() < 0.4, g2 = dos ? (g1 + Math.PI * (0.7 + Math.random() * 0.6)) % (Math.PI * 2) : 9;
  jfx.onda(p.x, p.y, p.z, [g1, g2, 9], 8.5, 24, 20, z.fase2 ? 0.34 : 0.42, z.beatN % 2 ? 0x5ab4ff : 0xff6a20);
}
function conoGolpe(z, ang) {
  const p = z.g.position; z.ataque = 0.45; sonido.bombo();
  ef.confeti(p.x + Math.sin(ang) * 1.2, p.y + 1.6 * z.esc, p.z + Math.cos(ang) * 1.2, Math.sin(ang), Math.cos(ang), 36);
  const dx = J.pos.x - p.x, dz = J.pos.z - p.z, d = Math.hypot(dx, dz);
  if (estado === 'jugando' && d < R_SALUDO && Math.abs(_ang(Math.atan2(dx, dz) - ang)) < AP_SALUDO / 2) {
    recibirDano(26 * MODO().dano, p.x, p.z); J.lento = Math.max(J.lento, 1.5); empujarJugador(dx / (d || 1), dz / (d || 1), 1.2); aviso('¡Papelitos en los ojos! Salí del cono');
  }
}
function llamarJefe(z) {
  const p = z.g.position; z.ataque = 0.5;
  if (z.tipo === 'asador') { llamarAsador(z); return; } // v14
  if (z.llamarTipo === 'barra') {
    mensaje('¡Avalancha!', 'El Bengala llamó a la barra', true); sonido.pito(); ef.humoColor(p.x, p.y + 1, p.z, 14, 0.9, 0.75, 0.12); ef.humoColor(p.x, p.y + 1, p.z, 10, 0.08, 0.08, 0.08);
    refuerzosDe(6, 'corredor', (o, k) => { if (k % 2) { o.f.pena = true; o.cRemera.setHex(0xe0b818); o.cAcc1.setHex(0x121212); } else { o.f.nac = true; o.cRemera.setHex(0xe6e6ea); o.cAcc1.setHex(0x1a3a9a); } o.cRasgon.copy(o.cRemera).multiplyScalar(0.45); });
  } else if (z.llamarTipo === 'cuerda') {
    mensaje('¡Llegó la cuerda!', 'El Lubolo Mayor llamó a los tambores', true); sonido.repique();
    refuerzosDe(4, 'normal', (o, k) => { o.f.tambor = true; o.f.pena = o.f.nac = false; o.cAcc1.setHex([0x2a6ad0, 0xd02a2a, 0x2aa04a, 0xe8c020][k % 4]); o.cAcc2.setHex(0xe8e8e8); o.cRemera.copy(o.cPiel); });
  } else if (z.llamarTipo === 'coro') {
    mensaje('¡Sube el coro!', 'Don Tablado trajo a la murga', true); sonido.murga();
    refuerzosDe(5, 'normal', (o, k) => { o.f.murga = true; o.f.gorra = o.f.pena = o.f.nac = false; o.cPiel.setHex(0xe0dcd0); o.pelo.scale.setScalar(0.001); o.cAcc1.setHex([0xf0c020, 0xd02a6a, 0x2ab0d0, 0x8ad02a, 0xff7a20][k % 5]); o.cAcc2.setHex([0x6a1a8a, 0x1a8a9a, 0xb01a1a][k % 3]); o.cRemera.setHex(0x3a1a5a); });
  }
}
// aviso en el piso antes del pisotón del Cerro
const avisoPiso = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff3010, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
avisoPiso.visible = false; scene.add(avisoPiso);
let avisoPisoT = 0, avisoPisoTot = 1;
function pisoAviso(p, r, t) { avisoPiso.position.set(p.x, p.y + 0.08, p.z); avisoPiso.scale.setScalar(r); avisoPiso.visible = true; avisoPisoT = avisoPisoTot = t; }

function agarrar(p) {
  sonido.agarrar(); vibrar(20);
  if (p.tipo === 'chivito') { J.vida = Math.min(J.vidaMax, J.vida + 35); aviso('¡Un chivito! +35 de vida'); }
  else if (p.tipo === 'lanzable') { const t = lanzN.molotov / LANZ.molotov.max <= lanzN.petardo / LANZ.petardo.max ? 'molotov' : 'petardo'; if (lanzN[t] < LANZ[t].max) lanzN[t]++; aviso(t === 'molotov' ? '¡Una molotov de grappa!' : '¡Una ristra de petardos!'); hudLanz(); }
  else {
    for (const a of ARMAS) if (a.tipo === 'fuego' && tiene.has(a.id) && a.reserva !== Infinity) reserva[a.id] = Math.min(resMax(a) * 2, reserva[a.id] + cargMax(a) * 2);
    aviso('Balas para todas las armas');
  }
  hud();
}

// ---------- Almacén entre oleadas ----------
let tab = 'armas';
function abrirTienda() {
  if (modoHist) { estado = 'tienda'; disparando = false; autoDisparo = false; recargaT = 0; if (document.pointerLockElement) document.exitPointerLock(); const sig = CAPITULOS[histCap.id] || histCap;
    $('tienda-sub').textContent = `Modo Historia · Antes del capítulo ${sig.id}: ${sig.titulo}`; $('b-seguir-ola').textContent = `Capítulo ${sig.id} »`; pintarTienda(); mostrar('tienda'); capaJuego(false); musica.set(0.1, false, true); return; }
  $('b-seguir-ola').textContent = 'Siguiente oleada »';
  if (modoInf && !modsHecho) { abrirMods(); return; }
  estado = 'tienda'; disparando = false; autoDisparo = false; recargaT = 0;
  if (document.pointerLockElement) document.exitPointerLock();
  // recarga gratis al entrar
  for (const a0 of ARMAS) if (a0.tipo === 'fuego' && tiene.has(a0.id)) { const a = A(a0.id), n = Math.min(cargMax(a) - cargador[a.id], reserva[a.id]); cargador[a.id] += n; if (reserva[a.id] !== Infinity) reserva[a.id] -= n; }
  $('tienda-sub').textContent = `Oleada ${oleada} superada · La próxima: ${oleada + 1}${jefeDe(oleada + 1) ? ' — ¡viene un jefe!' : ''}`;
  pintarTienda();
  mostrar('tienda'); capaJuego(false);
  musica.set(0.1, false, true);
}
function cerrarTienda() {
  if (modoHist) { guardarHist(); const sig = CAPITULOS[histCap.id] || histCap; empezarCapitulo(sig); return; }
  ocultar('tienda'); estado = 'jugando'; descanso = 3; modsHecho = false; capaJuego(true); hud();
  if (!movil) pedirLock();
  mensaje('Oleada ' + (oleada + 1), 'Preparate…');
}
function cobrar(precio) {
  if (pesos < precio) { sonido.noPlata(); $('tienda-plata').classList.remove('pulso'); void $('tienda-plata').offsetWidth; $('tienda-plata').classList.add('pulso'); return false; }
  pesos -= precio; S.gastado += precio; sonido.comprar(); vibrar(15);
  if (S.gastado >= 3000) logro('vip');
  return true;
}
function item(html, precio, accion, deshab, tieneCls) {
  const d = document.createElement('div'); d.className = 'item' + (tieneCls ? ' tiene' : '');
  d.innerHTML = html;
  if (accion) {
    const b = document.createElement('button');
    b.innerHTML = precio === null ? 'Listo' : `Comprar · $${precio}`;
    b.disabled = !!deshab || pesos < precio;
    b.addEventListener('click', () => { if (cobrar(precio)) { accion(); pintarTienda(); hud(); } });
    d.appendChild(b);
  }
  return d;
}
function barrasNivel(n, max) { let s = '<div class="nivel">'; for (let i = 0; i < max; i++) s += `<i class="${i < n ? 'on' : ''}"></i>`; return s + '</div>'; }
function pintarTienda() {
  $('tienda-plata').querySelector('span').textContent = pesos;
  document.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('sel', b.dataset.tab === tab));
  const L = $('tienda-lista'); L.innerHTML = '';
  if (tab === 'armas') {
    for (const a0 of ARMAS) {
      if (modoInf && !armasInf.includes(a0.id)) continue; if (modoHist && !tiene.has(a0.id)) continue; const a = A(a0.id);
      const t = tiene.has(a.id);
      const st = a.tipo === 'fuego' ? `<div class="stats-arma"><span>Daño ${a.dano}${a.perdigones > 1 ? '×' + a.perdigones : ''}</span><span>Cargador ${a.cargador}</span><span>${a.auto ? 'Automática' : 'Semi'}</span></div>`
        : `<div class="stats-arma"><span>Daño ${a.dano}</span><span>Empuje ${a.empuje}</span><span>Cuerpo a cuerpo</span></div>`;
      if (t && a.tipo === 'fuego' && a.reserva !== Infinity) {
        const falta = resMax(a) - reserva[a.id], precio = Math.max(20, Math.round(falta / a.cargador * 15 / 5) * 5);
        L.appendChild(item(`<div class="cab"><b>${a.nombre}</b><small>en la mochila</small></div><small>${a.desc}</small>${st}<small>Reserva ${reserva[a.id]} / ${resMax(a)}</small>`,
          precio, () => { reserva[a.id] = resMax(a); }, falta <= 0, true));
        L.lastChild.querySelector('button').innerHTML = falta <= 0 ? 'Reserva llena' : `Llenar reserva · $${precio}`;
      } else if (t) L.appendChild(item(`<div class="cab"><b>${a.nombre}</b><small>en la mochila</small></div><small>${a.desc}</small>${st}`, null, null, true, true));
      else L.appendChild(item(`<div class="cab"><b>${a.nombre}</b></div><small>${a.desc}</small>${st}`, a.precio, () => {
        tiene.add(a.id); if (a.tipo === 'fuego') { cargador[a.id] = cargMax(a); reserva[a.id] = resMax(a); }
        if (!modoInf && !perfil.armasCamp.includes(a.id)) { perfil.armasCamp.push(a.id); guardarPerfil(perfil); } /* queda desbloqueada para el Infinito */
        elegirArma(a.id, true); armarBarra(); if (tiene.size === ARMAS.length) logro('arsenal');
      }));
    }
  } else if (tab === 'mejoras') {
    for (const a of ARMAS) {
      if (!tiene.has(a.id)) continue;
      const d = document.createElement('div'); d.className = 'item';
      d.innerHTML = `<div class="cab"><b>${a.nombre}</b></div>`;
      for (const k in MEJORAS) {
        const M = MEJORAS[k]; if (a.tipo === 'cuerpo' && !M.cuerpo) continue; if (a.tipo !== 'cuerpo' && M.soloCuerpo) continue;
        if (a.reserva === Infinity && k === 'cargador' && false) continue;
        const n = nv(a.id, k), precio = precioMejora(a.id, k, n), max = n >= M.max;
        const f = document.createElement('div'); f.className = 'cab'; f.style.alignItems = 'center';
        f.innerHTML = `<small><b style="font-size:15px">${M.nombre}</b> · ${M.desc}</small>${barrasNivel(n, M.max)}`;
        const b = document.createElement('button'); b.style.cssText = 'margin:2px 0 4px!important;padding:5px 8px!important;font-size:14px!important;flex:none';
        b.textContent = max ? 'Al máximo' : `$${precio}`; b.disabled = max || pesos < precio;
        b.addEventListener('click', () => { if (cobrar(precio)) { (niveles[a.id] || (niveles[a.id] = {}))[k] = n + 1; if (k === 'cargador' && a.tipo === 'fuego') cargador[a.id] = cargMax(a); pintarTienda(); hud(); } });
        d.appendChild(f); d.appendChild(b);
      }
      L.appendChild(d);
    }
  } else if (tab === 'equipo') {
    for (const e of EQUIPO) {
      let deshab = false, extra = '';
      if (e.id === 'chaleco') { deshab = J.blindaje >= 100; extra = `<small>Tenés ${Math.round(J.blindaje)} / 100</small>`; }
      if (e.id === 'molotov' || e.id === 'petardo') { deshab = lanzN[e.id] >= LANZ[e.id].max; extra = `<small>Tenés ${lanzN[e.id]} / ${LANZ[e.id].max}</small>`; }
      if (e.id === 'valla') { deshab = vallasN >= 5; extra = `<small>Tenés ${vallasN} / 5 · paradas ${vallasVivas}</small>`; }
      if (e.id === 'perro') { deshab = perro.activo; extra = perro.activo ? '<small>Ya te acompaña</small>' : ''; }
      if (e.id === 'chivito') { deshab = J.vida >= J.vidaMax; extra = `<small>Vida ${Math.ceil(J.vida)} / ${J.vidaMax}</small>`; }
      L.appendChild(item(`<div class="cab"><b>${e.nombre}</b></div><small>${e.desc}</small>${extra}`, e.precio, () => {
        if (e.id === 'chaleco') J.blindaje = Math.min(100, J.blindaje + 50);
        if (e.id === 'chivito') J.vida = J.vidaMax;
        if (e.id === 'perro') soltarPerro();
        if (e.id === 'valla') { vallasN = Math.min(5, vallasN + 1); hudLanz(); }
        if (e.id === 'molotov' || e.id === 'petardo') { lanzN[e.id] = Math.min(LANZ[e.id].max, lanzN[e.id] + 1); hudLanz(); }
        if (e.id === 'balas') for (const a of ARMAS) if (a.tipo === 'fuego' && tiene.has(a.id)) reserva[a.id] = resMax(a);
      }, deshab));
    }
  } else {
    for (const v of VENTAJAS) {
      const t = ventajas.has(v.id);
      L.appendChild(item(`<div class="cab"><b>${v.nombre}</b>${t ? '<small>activa</small>' : ''}</div><small>${v.desc}</small>`, t ? null : v.precio, t ? null : () => {
        ventajas.add(v.id); if (v.id === 'corazon') { J.vidaMax += 25; J.vida += 25; }
      }, false, t));
    }
  }
  const nArmas = ARMAS.filter(a => tiene.has(a.id)).length;
  $('tienda-estado').innerHTML = `Vida ${Math.ceil(J.vida)}/${J.vidaMax} · Chaleco ${Math.round(J.blindaje)} · ${nArmas} armas · ${ventajas.size} ventajas`;
}
document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; sonido.clic(); pintarTienda(); }));
$('b-seguir-ola').addEventListener('click', () => { sonido.clic(); cerrarTienda(); });

// ---------- Logros ----------
const logroCola = [];
let logroMostrando = false;
function logro(id) {
  if (perfil.logros[id] || modoPlay) return; /* el Playground no da logros */
  perfil.logros[id] = Date.now(); guardarPerfil(perfil);
  S.logrosNuevos && S.logrosNuevos.push(id);
  logroCola.push(id); if (!logroMostrando) siguienteLogro();
}
function siguienteLogro() {
  const id = logroCola.shift(); if (!id) { logroMostrando = false; return; }
  logroMostrando = true; const L = LOGROS.find(l => l.id === id);
  $('logro-nombre').textContent = L ? L.nombre : id; $('logro-toast').classList.add('on'); sonido.logro();
  setTimeout(() => { $('logro-toast').classList.remove('on'); setTimeout(siguienteLogro, 500); }, 2600);
}
function pintarLogros() {
  const n = LOGROS.filter(l => perfil.logros[l.id]).length;
  $('logros-stats').innerHTML = `<div><b>${perfil.record}</b>récord</div><div><b>${perfil.mejorOleada}</b>mejor oleada</div><div><b>${perfil.bajas}</b>zombis en total</div><div><b>${perfil.victorias}</b>amaneceres</div><div><b>${n}/${LOGROS.length}</b>logros</div>`;
  $('logros-lista').innerHTML = LOGROS.map(l => `<div class="logro ${perfil.logros[l.id] ? 'si' : ''}"><svg><use href="#i-trofeo"/></svg><div><b>${l.nombre}</b><small>${l.desc}</small></div></div>`).join('');
}

// ---------- Fin de partida ----------
function cerrarPartida(gano) {
  let nuevo = false;
  if (modoPlay) { /* sandbox: no toca récords ni progreso */ }
  else { perfil.partidas++; perfil.bajas += bajas; }
  if (modoPlay) { }
  else if (modoInf) { const I = perfil.inf; I.partidas++; I.bajas += bajas; I.mejorOleada = Math.max(I.mejorOleada, oleada - 1); nuevo = puntos > I.record; if (nuevo) I.record = puntos; }
  else { perfil.mejorOleada = Math.max(perfil.mejorOleada, gano ? OLEADAS_TOTAL : oleada - 1); nuevo = puntos > perfil.record; if (nuevo) perfil.record = puntos; }
  if (gano && !modoPlay) { perfil.victorias++; perfil.pesadilla = true; }
  guardarPerfil(perfil); try { localStorage.setItem('rz-record', perfil.record); } catch (e) { }
  const seg = Math.round((performance.now() - S.inicio) / 1000), pre = S.disparos ? Math.round(S.aciertos / S.disparos * 100) : 0;
  const fav = Object.entries(S.porArma).sort((a, b) => b[1].bajas - a[1].bajas)[0];
  $('fin-stats').innerHTML = [
    [puntos, 'puntos'], [bajas, 'zombis'], [S.cabezas, 'a la cabeza'], [pre + '%', 'puntería'],
    [`${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}`, 'tiempo'], ['$' + S.gastado, 'gastado'],
    [fav && A(fav[0]) ? A(fav[0]).nombre : '—', 'arma favorita'], [Math.round(S.recibido), 'daño recibido']
  ].map(([b, s]) => `<div><b>${b}</b><small>${s}</small></div>`).join('');
  $('fin-logros').innerHTML = (nuevo ? '<div class="nuevo">¡Récord nuevo!</div>' : `Récord${modoInf ? ' del Infinito' : ''}: ${modoInf ? perfil.inf.record : perfil.record}`) +
    (S.logrosNuevos.length ? '<br>Logros: ' + S.logrosNuevos.map(id => LOGROS.find(l => l.id === id)?.nombre).join(' · ') : '');
}
function finDelJuego() {
  if (enMoto) bajarMoto(true); // v14
  if (modoContra) { sonido.muerte(); finContra(); return; }
  if (modoHist) { sonido.muerte(); vibrar([100, 50, 200]); falloHist('Te comieron, bo'); return; }
  if (modoMVD) { estado = 'fin'; disparando = false; sonido.muerte(); vibrar([100, 50, 200]); if (document.pointerLockElement) document.exitPointerLock(); $('hist-usar').classList.add('oculto'); interactuarFn = null; $('fin').classList.remove('victoria'); $('fin-titulo').textContent = 'Te comieron, bo'; $('fin-sub').innerHTML = 'Solo en MVD: volvés al último guardado (cada 15 s y al revisar algo).'; $('fin-stats').innerHTML = ''; $('fin-logros').innerHTML = `${mvdRun.piezas.length}/3 piezas · ${mvdRun.notas.length}/${NOTAS.length} notas`; $('b-otra').textContent = 'Volver al último guardado'; setTimeout(() => { mostrar('fin'); capaJuego(false); }, 1400); return; }
  estado = 'fin'; disparando = false; autoDisparo = false; sonido.muerte(); vibrar([100, 50, 200]);
  if (document.pointerLockElement) document.exitPointerLock();
  cerrarPartida(false);
  $('fin').classList.remove('victoria');
  $('fin-titulo').textContent = ['Te comieron, bo', 'Fuiste almuerzo', 'Se terminó la noche'][Math.floor(Math.random() * 3)];
  $('fin-sub').innerHTML = modoPlay ? `Playground en ${MAPA.nombre}: llegaste a la oleada <b>${oleada}</b>.` : modoInf ? `Modo Infinito: caíste en la oleada <b>${oleada}</b>. Tu mejor marca: oleada ${perfil.inf.mejorOleada}.` : `Aguantaste hasta la oleada <b>${oleada}</b> de ${OLEADAS_TOTAL}.`;
  $('jefe').classList.add('oculto'); musica.set(0, false, true);
  setTimeout(() => { mostrar('fin'); capaJuego(false); }, 1400);
}
function victoria() {
  estado = 'fin'; disparando = false; autoDisparo = false;
  if (document.pointerLockElement) document.exitPointerLock();
  logro('amanecer'); if (AJ.modo === 'pesadilla') logro('pesadilla');
  mundo.setAlba(1); sonido.victoria(); camVictoria = true; vibrar([60, 40, 60, 40, 200]);
  mensaje('Sobreviviste hasta el amanecer', 'El sol sale por el río. Ya está, bo.');
  cerrarPartida(true);
  $('fin').classList.add('victoria');
  $('fin-titulo').textContent = 'Sobreviviste hasta el amanecer';
  $('fin-sub').innerHTML = `Diez oleadas, el Patovica y el Cerro. La rambla es tuya${AJ.modo === 'pesadilla' ? ', y en Pesadilla' : ''}.${perfil.victorias === 1 ? '<br>Desbloqueaste el modo <b>Pesadilla</b>.' : ''}`;
  musica.set(0, false, true);
  setTimeout(() => { mostrar('fin'); capaJuego(false); }, 4500);
}

// ---------- HUD (solo toca el DOM cuando algo cambia) ----------
const prevHud = {};
function poner(id, prop, val) { const k = id + prop; if (prevHud[k] === val) return; prevHud[k] = val; const el = $(id); if (prop === 'text') el.textContent = val; else if (prop === 'w') el.style.width = val; else el[prop] = val; }
function hud() {
  poner('oleada', 'text', modoMVD && mvdRun ? `${mvdZona || 'El barrio'} · ${mvdNoche ? 'Noche' : 'Día'} ${diasDe(mvdRun.t)} · ${mvdRun.piezas.length}/3` : modoContra ? `⏱ ${Math.max(0, contraT).toFixed(1)} s · Nivel ${oleada}` : modoHist && histCap ? `Cap. ${histCap.id} · ${histCap.titulo}` : oleada ? modoPlay ? (cfgPlay.olas > 0 ? `Oleada ${oleada}/${cfgPlay.olas} · Playground` : `Oleada ${oleada} · Playground`) : modoInf ? `Oleada ${oleada} ♾` : (oleada === OLEADAS_TOTAL ? 'Última oleada' : `Oleada ${oleada}/${OLEADAS_TOTAL}`) : 'Preparate');
  poner('puntos', 'text', String(puntos));
  $('pesos').querySelector('span').textContent = pesos;
  let vivos = 0; for (const z of zombis) vivos += z.vivo;
  $('quedan').querySelector('span').textContent = porSalir + vivos;
  const vr = Math.max(0, J.vida) / J.vidaMax * 100 + '%';
  poner('vida-rel', 'w', vr); poner('vida-dano', 'w', vr); poner('vida-txt', 'text', String(Math.max(0, Math.ceil(J.vida))));
  $('vida').classList.toggle('baja', J.vida < 30);
  poner('blindaje-rel', 'w', J.blindaje + '%'); $('blindaje').classList.toggle('vacio', J.blindaje <= 0);
  const a = A(armaSel); poner('arma-nombre', 'text', a.nombre);
  poner('cargador', 'text', a.tipo === 'fuego' ? String(cargador[a.id]) : '—');
  poner('reserva', 'text', a.tipo === 'fuego' ? '/ ' + (reserva[a.id] === Infinity ? '∞' : reserva[a.id]) : '');
  $('balas').classList.toggle('poca', a.tipo === 'fuego' && cargador[a.id] <= Math.ceil(cargMax(a) / 4));
  if (prevHud.ic !== armaSel) { const ic = window.__iconosRz && window.__iconosRz.get(armaSel); if (ic) { prevHud.ic = armaSel; $('arma-icono').src = ic.blanco; } else $('arma-icono').removeAttribute('src'); }
  if (prevHud.sel !== armaSel) { prevHud.sel = armaSel; document.querySelectorAll('#barra-armas div').forEach(d => d.classList.toggle('sel', d.dataset.id === armaSel)); }
}
function armarBarra() {
  const b = $('barra-armas'); b.innerHTML = ''; prevHud.sel = null;
  let i = 0;
  ARMAS.forEach(a => {
    if (!tiene.has(a.id)) return;
    const d = document.createElement('div'); d.dataset.id = a.id; i++;
    const sk = skinDe(a.id); d.innerHTML = `<b>${i <= 10 ? i % 10 : ''}</b>${a.nombre.split(' ')[0]}${sk !== 'base' ? `<i class="sk" style="background:${SKINS.find(x => x.id === sk).color}"></i>` : ''}`;
    d.addEventListener('pointerdown', e => { e.stopPropagation(); elegirArma(a.id); });
    b.appendChild(d);
  });
  hud();
}
let mensajeT = 0, avisoT = 0;
function mensaje(t, sub = '', rojo = false, dur = 3.2) { const m = $('mensaje'); m.innerHTML = t + (sub ? `<small>${sub}</small>` : ''); m.classList.add('on'); m.classList.toggle('jefe', rojo); mensajeT = dur; }
function aviso(t) { $('aviso').textContent = t; $('aviso').style.opacity = 1; avisoT = 1.6; }
const flotantes = [];
for (let i = 0; i < 6; i++) { const d = document.createElement('div'); d.className = 'flota'; $('hud').appendChild(d); flotantes.push({ d, t: 0 }); }
let fIdx = 0;
function flotante(t) { const f = flotantes[fIdx = (fIdx + 1) % 6]; f.d.textContent = t; f.t = 0.9; f.d.style.left = (50 + (Math.random() - .5) * 8) + '%'; }
function feed(txt, plata) {
  const f = $('feed'); const d = document.createElement('div'); d.innerHTML = `${txt} <span class="p">${plata}</span>`; f.prepend(d);
  while (f.children.length > 4) f.lastChild.remove();
  setTimeout(() => d.remove(), 2700);
}

// ---------- v12: rueda de armas, íconos sacados de los modelos y arsenal ----------
const iconos = crearIconos({ renderer, escena: vmScene, fuente: id => {
  const v = modeloV12(id, false); if (v) { v.userData.desechable = true; return v; }
  let p = null; try { p = modeloPickup(id); } catch (e) { p = null; }
  if (p) { p.userData.desechable = true; return p; }
  const m = modelos[id]; if (!m) return null; // armas viejas (armas.js): se clona sin la mano
  const c = m.clone(true); c.visible = true; c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.scale.setScalar(1);
  c.traverse(o => { if (o.isMesh && MATS_MANO.includes(o.userData.mat0 || o.material)) o.visible = false; });
  return c;
} });
window.__iconosRz = iconos; const ICON_LANZ = {}; const iconoL = t => ICON_LANZ[t] || (ICON_LANZ[t] = iconoLanzable(t));
let ruedaK = 1, ruedaKObj = 1, ruedaToque = null, iconoEspera = 2;
const lim = v => Math.max(0, Math.min(1, v));
function statsDe(a) {
  if (a.tipo === 'cuerpo') return [['Daño', a.dano / 110], ['Velocidad', lim(0.28 / a.cadencia)], ['Alcance', a.alcance / 4.4], ['Empuje', a.empuje / 18]];
  return [['Daño', lim(Math.sqrt(a.dano * (a.perdigones || 1) / 220))], ['Cadencia', lim(Math.sqrt(0.085 / a.cadencia))], ['Alcance', lim(a.alcance / 200)], ['Precisión', lim(1 - Math.sqrt(a.disp / 0.15))], ['Cargador', lim(cargMax(a) / 30)], ['Recarga', lim(1.0 / tRecarga(a))]];
}
function munDe(a) { if (a.tipo !== 'fuego') return ''; const r = reserva[a.id]; return `${cargador[a.id]} / ${r === Infinity ? '∞' : r}`; }
function itemsRueda() {
  const L = [];
  for (const a0 of ARMAS) {
    if (!tiene.has(a0.id)) continue; const a = A(a0.id), ic = iconos.get(a0.id);
    const sinBalas = a.tipo === 'fuego' && cargador[a.id] <= 0 && reserva[a.id] <= 0;
    L.push({ cat: categoriaDe(a), id: a.id, nombre: a.nombre, icono: ic ? ic.blanco : null, mun: munDe(a) + (sinBalas ? ' · vacía' : ''), stats: statsDe(a), actual: a.id === armaSel });
  }
  for (const t of ['molotov', 'petardo']) if (lanzN[t] > 0) L.push({ cat: 'lanzables', id: t, lanzable: true, nombre: LANZ[t].nombre, icono: iconoL(t), mun: '× ' + lanzN[t], munLarga: `${lanzN[t]} de ${LANZ[t].max} · se tira con ${movil ? 'el botón de lanzar' : 'G'}`, actual: t === lanzSel });
  return L;
}
const rueda = window.__rueda = crearRueda({
  items: () => { iconos.trabajar(99); return itemsRueda(); }, // si quedó algún ícono sin hacer, se hace ahora
  puede: () => estado === 'jugando' && !mvdIntro && !camEscV,
  pausa(on) {
    ruedaKObj = on ? 0.12 : 1; if (on) { disparando = false; autoDisparo = false; apuntando = false; $('b-fuego').classList.remove('on'); $('b-apuntar').classList.remove('on'); }
    document.body.classList.toggle('con-rueda', on); sonido.amortiguar && sonido.amortiguar(on);
  },
  equipar(it) { if (it.lanzable) { lanzSel = it.id; hudLanz(); aviso(it.id === 'molotov' ? 'Molotov de grappa listo' : 'Petardos listos'); } else elegirArma(it.id); },
  sonido: ev => sonido.rueda && sonido.rueda(ev),
});
function cuadroRueda(dt, t) {
  ruedaK += (ruedaKObj - ruedaK) * Math.min(1, dt * 14); if (Math.abs(ruedaK - ruedaKObj) < 0.01) ruedaK = ruedaKObj;
  rueda.cuadro(dt);
  if (estado !== 'jugando' && rueda.abierta()) rueda.cerrar(false);
  // en los menús se van haciendo de a uno, con un ciclo de trabajo de ~20% (cada ícono es un render + lectura de la GPU)
  if (iconos.pendientes() && estado !== 'jugando' && (iconoEspera -= dt) <= 0) { const t0 = performance.now(); iconos.trabajar(1); iconoEspera = Math.max(0.15, (performance.now() - t0) * 0.004); }
  if (arsenalVer) previewArsenal(dt, t);
}
// los íconos se piden al arrancar; se hacen en los menús (o todos juntos la primera vez que se abre la rueda)
setTimeout(() => iconos.pedir(ARMAS.map(a => a.id)), 1200);

// ---- Arsenal (inventario): tecla I, botón en la pausa o en la rueda. El juego queda en pausa; el arma gira a la derecha.
let arsGuard = 0; const arsOk = () => performance.now() > arsGuard; // el clic fantasma del toque que abrió el arsenal no aprieta nada adentro
let arsenalVer = null, arsenalDesde = 'juego', arsYaw = 0, arsVel = 0, arsArr = null, arsAnim = 0;
const arsPiv = new THREE.Group(); arsPiv.visible = false; vmScene.add(arsPiv); window.__ars = { arsPiv, get ver() { return arsenalVer; } };
const arsMods = {};
function modeloArsenal(id) {
  if (arsMods[id]) return arsMods[id];
  let m = modeloV12(id, false); if (!m) { try { m = modeloPickup(id); } catch (e) { m = null; } }
  if (!m) { m = modelos[id].clone(true); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.traverse(o => { if (o.isMesh && MATS_MANO.includes(o.userData.mat0 || o.material)) o.visible = false; }); }
  m.visible = true; m.updateMatrixWorld(true);
  const b = new THREE.Box3(), tb = new THREE.Box3(); m.traverseVisible(o => { if (o.isMesh) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); tb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); b.union(tb); } });
  const tam = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
  const h = new THREE.Group(); h.add(m); m.position.sub(c);
  if (tam.y > tam.z * 1.15) { h.rotation.x = -Math.PI / 2; } // las de cuerpo a cuerpo paradas se acuestan
  const g = new THREE.Group(); g.add(h); g.userData.L = Math.max(tam.x, tam.y, tam.z);
  arsMods[id] = g; return g;
}
function abrirArsenal(desdePausa) {
  if (!desdePausa && estado !== 'jugando') return;
  if (!desdePausa) { pausar(); arsenalDesde = 'juego'; } else arsenalDesde = 'pausa';
  iconos.trabajar(99);
  document.body.classList.add('con-arsenal'); arsenalVer = armaSel; arsGuard = performance.now() + 450; pintarArsenal(); mostrar('arsenal'); sonido.rueda && sonido.rueda('abrir');
}
function cerrarArsenal() {
  arsenalVer = null; arsPiv.visible = false; soporte.visible = true; arsPiv.clear(); document.body.classList.remove('con-arsenal');
  sonido.rueda && sonido.rueda('cerrar');
  if (arsenalDesde === 'juego') seguir(); else mostrar('pausa');
}
function pintarArsenal() {
  const L = $('ars-lista'); L.innerHTML = '';
  let n = 0;
  for (const c of CATS) {
    if (c.id === 'lanzables') continue;
    const armas = ARMAS.filter(a => categoriaDe(a) === c.id); if (!armas.length) continue;
    const h = document.createElement('h4'); h.textContent = c.nombre; L.appendChild(h);
    const fila = document.createElement('div'); fila.className = 'ars-fila'; L.appendChild(fila);
    for (const a0 of armas) {
      const a = A(a0.id), mia = tiene.has(a.id); if (mia) n++;
      const ic = iconos.get(a.id), b = document.createElement('button');
      b.className = 'ars-arma' + (a.id === arsenalVer ? ' sel' : '') + (a.id === armaSel ? ' eq' : '') + (mia ? '' : ' bloq');
      b.innerHTML = `${ic ? `<img src="${mia ? ic.color : ic.blanco}" alt="">` : '<span class="sin"></span>'}<b>${mia ? a.nombre : '🔒 ' + a.nombre}</b><small>${mia ? (munDe(a) || 'cuerpo a cuerpo') : 'no la tenés'}</small>`;
      b.addEventListener('click', () => { if (!arsOk() || arsenalVer === a.id) return; sonido.rueda && sonido.rueda('nav'); arsenalVer = a.id; arsAnim = 1; pintarArsenal(); });
      fila.appendChild(b);
    }
  }
  const lz = ['molotov', 'petardo'].filter(t => lanzN[t] > 0);
  if (lz.length) { const h = document.createElement('h4'); h.textContent = 'Lanzables'; L.appendChild(h); const f = document.createElement('div'); f.className = 'ars-fila'; for (const t of lz) { const d = document.createElement('div'); d.className = 'ars-arma lz' + (t === lanzSel ? ' eq' : ''); d.innerHTML = `<img src="${iconoL(t)}" alt=""><b>${LANZ[t].nombre}</b><small>× ${lanzN[t]}</small>`; f.appendChild(d); } L.appendChild(f); }
  $('ars-cuenta').textContent = `${n} de ${ARMAS.length} armas`;
  const a = A(arsenalVer), mia = tiene.has(a.id);
  $('ars-cat').textContent = (CATS.find(c => c.id === categoriaDe(a)) || {}).nombre || '';
  $('ars-nom').textContent = a.nombre; $('ars-desc').textContent = a.desc || '';
  $('ars-mun').innerHTML = a.tipo === 'fuego' ? `<b>${cargador[a.id]}</b> en el cargador · <b>${reserva[a.id] === Infinity ? '∞' : reserva[a.id]}</b> de reserva · cargador de ${cargMax(a)}` : 'Cuerpo a cuerpo · no gasta balas';
  $('ars-stats').innerHTML = statsDe(a).map(([k, v]) => `<i><em>${k}</em><span><u style="width:${Math.round(Math.max(0.04, v) * 100)}%"></u></span></i>`).join('');
  $('b-ars-equipar').disabled = !mia || a.id === armaSel; $('b-ars-equipar').textContent = a.id === armaSel ? 'Equipada' : 'Equipar';
  $('b-ars-insp').disabled = !mia || a.tipo !== 'fuego';
}
function previewArsenal(dt, t) {
  if (estado !== 'pausa' || $('arsenal').classList.contains('oculto')) { document.body.classList.remove('con-arsenal'); arsenalVer = null; arsPiv.visible = false; soporte.visible = true; return; }
  const g = modeloArsenal(arsenalVer);
  if (g.parent !== arsPiv) { arsPiv.clear(); arsPiv.add(g); }
  soporte.visible = false; arsPiv.visible = true;
  if (!arsArr) { arsVel *= Math.pow(0.04, dt); arsYaw += arsVel * dt; arsYaw += (0 - arsYaw) * Math.min(1, dt * 0.25); } // vuelve despacio a la vista de costado después de arrastrar
  arsAnim = Math.max(0, arsAnim - dt * 2.6); const e = arsAnim * arsAnim;
  const ancho = aspecto > 1.05, tam = Math.min(0.52, (aspecto > 1.05 ? 0.78 : 0.52) * aspecto), esc = tam / Math.max(0.2, g.userData.L) * (1 - 0.18 * e);
  arsPiv.position.set(ancho ? 0.22 : 0, ancho ? 0.06 : 0.33, -0.85); arsPiv.scale.setScalar(esc);
  arsPiv.rotation.set(0.12 + Math.sin(t * 0.6) * 0.03, -Math.PI / 2 + 0.35 * Math.sin(t * 0.45) + arsYaw + e * 2.4, 0); // de costado, balanceándose
}
{ // arrastrar para girar el arma del arsenal (mouse o dedo)
  const z = $('ars-giro'); let x0 = 0, tp = 0;
  z.addEventListener('pointerdown', e => { arsArr = e.pointerId; x0 = e.clientX; tp = performance.now(); z.setPointerCapture(e.pointerId); });
  z.addEventListener('pointermove', e => { if (arsArr !== e.pointerId) return; const dx = e.clientX - x0; x0 = e.clientX; arsYaw += dx * 0.012; const ahora = performance.now(); arsVel = dx * 0.012 / Math.max(0.008, (ahora - tp) / 1000); tp = ahora; });
  const fin = e => { if (arsArr === e.pointerId) arsArr = null; arsVel = Math.max(-6, Math.min(6, arsVel)); };
  z.addEventListener('pointerup', fin); z.addEventListener('pointercancel', fin);
}

// ---------- Entrada: PC ----------
const canvas = renderer.domElement;
addEventListener('keydown', e => {
  if (e.code === 'Tab') { e.preventDefault(); if (estado === 'jugando' && !e.repeat) rueda.abrir('pc'); return; } // v12: rueda de armas
  if (rueda.abierta()) { if (e.code === 'Escape') rueda.cerrar(false); else if (e.code === 'KeyQ' || e.code === 'KeyE') rueda.ciclar(e.code === 'KeyQ' ? -1 : 1); else teclas[e.code] = true; return; }
  if (estado === 'pausa' && !$('arsenal').classList.contains('oculto') && (e.code === 'Escape' || e.code === 'KeyI')) { cerrarArsenal(); return; }
  if (estado === 'jugando' && e.code === 'KeyI') { abrirArsenal(false); return; }
  teclas[e.code] = true;
  if (estado === 'jugando' && e.code === 'KeyG') lanzar();
  if (estado === 'jugando' && e.code === 'KeyB') ponerValla();
  if (estado === 'jugando' && e.code === 'KeyT') cambiarLanz();
  if (estado === 'escena') { if (e.code === 'Escape') hist.saltarEscena(); else if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') hist.seguirDialogo(); return; }
  if (e.code === 'Escape' && estado === 'pausa' && !document.pointerLockElement) { /* el Esc que sale del lock no reanuda */ }
  if (estado !== 'jugando') return;
  if (e.code === 'KeyR') recargar();
  if (e.code === 'KeyF') inspeccionar();
  if (e.code === 'KeyQ') ciclarArma(1);
  if (e.code === 'KeyV') golpeRapido();
  if (e.code === 'KeyE') interactuar();
  if (e.code === 'KeyN' && modoMVD && estado === 'jugando') abrirNotas(-1, true);
  if ((e.code === 'KeyC' || e.code === 'ControlLeft') && modoMVD && estado === 'jugando' && !e.repeat) agachar(); // v13
  if (e.code === 'Escape' || e.code === 'KeyP') pausar();
  const n = e.key === '0' ? 10 : +e.key; if (n >= 1) { const L = ARMAS.filter(x => tiene.has(x.id)); if (n <= L.length) elegirArma(L[n - 1].id); } // la n-ésima de las que tenés
});
addEventListener('keyup', e => { teclas[e.code] = false; if (e.code === 'Tab' && rueda.abierta() && rueda.modo() === 'pc') rueda.cerrar(true); });
addEventListener('blur', () => { for (const k in teclas) teclas[k] = false; disparando = false; if (rueda.abierta()) rueda.cerrar(false); if (estado === 'jugando') pausar(); });
canvas.addEventListener('mousedown', e => {
  if (estado === 'escena' && e.button === 0) { hist.seguirDialogo(); return; }
  if (estado !== 'jugando' || movil) return;
  if (rueda.abierta()) { if (e.button === 0) rueda.cerrar(true); else if (e.button === 2) rueda.cerrar(false); return; }
  if (!document.pointerLockElement) pedirLock();
  if (e.button === 0) disparando = true;
  if (e.button === 2) apuntando = AJ.apuntarAlt ? !apuntando : true; // v9: clic derecho apunta (o carga el golpe pesado)
  if (e.button === 1) { e.preventDefault(); golpeRapido(); }
});
canvas.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mouseup', e => { if (e.button === 0) disparando = false; if (e.button === 2 && (!AJ.apuntarAlt || A(armaSel).tipo === 'cuerpo')) apuntando = false; });
addEventListener('mousemove', e => {
  if (rueda.abierta() && rueda.modo() === 'pc') { if (document.pointerLockElement) rueda.mouse(e.movementX, e.movementY); else rueda.puntero(e.clientX, e.clientY); return; }
  if (!document.pointerLockElement || estado !== 'jugando') return;
  mirar(e.movementX * 0.0022, e.movementY * 0.0022);
});
addEventListener('wheel', e => { if (rueda.abierta()) rueda.ciclar(e.deltaY > 0 ? 1 : -1); else if (estado === 'jugando') ciclarArma(e.deltaY > 0 ? 1 : -1); }, { passive: true });
function mirar(dx, dy) {
  const zk = camera.fov / fovBase; dx *= AJ.sens * zk; dy *= AJ.sens * zk * (AJ.invertir ? -1 : 1); /* v9: con zoom, la sensibilidad baja en proporción */
  J.yaw -= dx; J.pitch = Math.max(-1.35, Math.min(1.35, J.pitch - dy)); lookDX += dx; lookDY += dy;
}
let teniaLock = false, resumeLock = false;
function pedirLock() { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (e) { } }
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement) teniaLock = true;
  else if (teniaLock && estado === 'jugando') { if (rueda.abierta()) { rueda.cerrar(false); resumeLock = true; return; } pausar(); } // v12: el Esc que cancela la rueda no pausa
});
document.addEventListener('visibilitychange', () => { if (document.hidden && estado === 'jugando') pausar(); });

// ---------- Entrada: mando (v9) ----------
const $ayM = { on: false };
let ganchoDialogo = null; // lo pone historia.js mientras hay una escena con diálogo
function alternarMelee() { // B: saca el arma cuerpo a cuerpo y vuelve a la de fuego
  const a = A(armaSel), orden = [...tiene];
  if (a.tipo === 'cuerpo') { const f = tiene.has(ultFuego) ? ultFuego : orden.find(i => A(i).tipo === 'fuego'); if (f) elegirArma(f); }
  else { const c = tiene.has(ultCuerpo) ? ultCuerpo : orden.find(i => A(i).tipo === 'cuerpo'); if (c) elegirArma(c); else aviso('No tenés arma cuerpo a cuerpo'); }
}
let ultFuego = 'pistola', ultCuerpo = '';
function pintarAyudaMando() {
  const g = glifo, t = `${g(BT.RT)} Tirar ${g(BT.LT)} Apuntar ${g(BT.RB)} Golpe ${g(BT.X)} Recargar ${g(BT.Y)} Arma ${g(BT.B)} Cuerpo a cuerpo ${g(BT.LB)} Lanzar ${g(BT.LS)} Correr`;
  $('ayuda-mando').innerHTML = t; $('pausa-mando').innerHTML = t; pintarControles();
}
const mando = window.__mando = crearMando({
  enJuego: () => estado === 'jugando',
  enMenu: () => !!document.querySelector('.pantalla:not(.oculto)'),
  enDialogo: () => !!(ganchoDialogo && ganchoDialogo.en()),
  dialogoSeguir: () => ganchoDialogo.seguir(), dialogoSaltar: () => ganchoDialogo.saltar(),
  mover(x, y, l3) {
    if (joyId !== null) return; joy.x = x; joy.y = y;
    if (l3 && !this._l3) mandoCorre = !mandoCorre; this._l3 = l3; if (Math.hypot(x, y) < 0.25) mandoCorre = false;
  },
  mirar(dx, dy, m) {
    mandoMira = m; if (!m) return;
    if (AJ.asistencia && asistAng < 0.07) { dx *= 0.55; dy *= 0.55; } // fricción de la ayuda: el stick frena sobre un zombi
    mirar(dx, dy);
  },
  fuego(v) { if (mirarId === null) disparando = v; },
  apuntar(v) { if (v !== apuntando) apuntando = v; },
  rueda: { abrir: () => rueda.abrir('mando'), cerrar: ok => rueda.cerrar(ok), stick: (x, y) => rueda.stick(x, y), ciclar: d => rueda.ciclar(d), abierta: () => rueda.abierta() },
  recargar() { recargar(); }, cambiar(d) { ciclarArma(d); }, lanzar() { lanzar(); }, cambiarLanz() { cambiarLanz(); }, valla() { ponerValla(); }, golpe() { golpeRapido(); }, alternarMelee, interactuar() { interactuar(); }, pausa() { pausar(); },
  atras(id) { if (id === 'pausa') seguir(); },
  start() { const p = document.querySelector('.pantalla:not(.oculto)'); if (!p) return; if (p.id === 'pausa') seguir(); else if (p.id === 'tienda') $('b-seguir-ola').click(); },
  pestana(d) { const p = document.querySelector('.pantalla:not(.oculto)'); const L = p ? [...p.querySelectorAll('.pestanas [data-tab], .pestanas [data-ctl]')] : []; if (!L.length) return; const i = L.findIndex(b => b.classList.contains('sel')); L[(i + d + L.length) % L.length].click(); },
  activo(v) { mandoActivo = v; if (!v) { mandoMira = 0; mandoCorre = false; joy.x = joy.y = 0; } else ayudaMandoT = 14; },
  conectado(si, tipo) {
    if (si) { aviso(tipo === 'ps' ? 'Mando PlayStation conectado' : 'Mando conectado'); pintarAyudaMando(); }
    else { aviso('Se desconectó el mando'); if (estado === 'jugando') pausar(); }
  },
  cambioTipo: () => pintarAyudaMando(),
  sonidoFoco: () => sonido.foco && sonido.foco()
});

// ---------- Entrada: celular ----------
let joyId = null, joyX0 = 0, joyY0 = 0, mirarId = null, mx0 = 0, my0 = 0;
const base = $('joy-base'), palo = $('joy-palo');
const sonda = document.createElement('div');
sonda.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
document.body.appendChild(sonda);
function safeArea() { const s = getComputedStyle(sonda); return { t: parseFloat(s.paddingTop) || 0, r: parseFloat(s.paddingRight) || 0, b: parseFloat(s.paddingBottom) || 0, l: parseFloat(s.paddingLeft) || 0 }; }
let resumeIgnore = 0;
function enUI(el) { return el && el.closest && el.closest('#b-pausa, #b-fuego, #b-recarga, #b-cambiar, #b-apuntar, #b-golpe, #b-lanzar, #lanz, #barra-armas, #girar, .pantalla, button'); }
function tocar(e) {
  if (estado !== 'jugando') return;
  if (enUI(e.target) && e.target.closest && e.target.closest('#b-pausa, .pantalla, #girar')) return;
  if (performance.now() < resumeIgnore) { e.preventDefault(); return; }
  for (const t of e.changedTouches) {
    const el = t.target;
    if (el.closest && el.closest('#b-fuego')) { disparando = true; $('b-fuego').classList.add('on'); vibrar(8); if (mirarId === null) { mirarId = t.identifier; mx0 = t.clientX; my0 = t.clientY; } continue; }
    if (el.closest && el.closest('button, #barra-armas, #b-pausa')) continue;
    if (t.clientX < innerWidth * 0.45 && joyId === null) {
      joyId = t.identifier;
      const r = 60 * AJ.botones, sa = safeArea();
      // que la base nunca quede cortada por el borde (ni por la muesca), y en vertical por arriba de la barra de vida
      const cx = Math.max(sa.l + r + 6, Math.min(innerWidth * 0.45 - r, t.clientX));
      const cy = Math.max(sa.t + 110, Math.min(innerHeight - sa.b - (innerWidth > innerHeight ? r + 6 : r + 68), t.clientY));
      joyX0 = cx; joyY0 = cy;
      base.style.left = (cx - r) + 'px'; base.style.top = (cy - r) + 'px'; base.style.bottom = 'auto';
    } else if (mirarId === null) { mirarId = t.identifier; mx0 = t.clientX; my0 = t.clientY; }
  }
  e.preventDefault();
}
function arrastrar(e) {
  for (const t of e.changedTouches) {
    if (t.identifier === joyId) {
      let dx = t.clientX - joyX0, dy = t.clientY - joyY0; const l = Math.hypot(dx, dy), m = 50 * AJ.botones;
      if (l > m) { dx *= m / l; dy *= m / l; }
      joy.x = dx / m; joy.y = dy / m; palo.style.transform = `translate(${dx}px,${dy}px)`;
    } else if (t.identifier === mirarId) {
      mirar((t.clientX - mx0) * 0.0055, (t.clientY - my0) * 0.0055); mx0 = t.clientX; my0 = t.clientY;
    }
  }
  if (estado === 'jugando') e.preventDefault();
}
function soltar(e) {
  for (const t of e.changedTouches) {
    if (t.identifier === joyId) { joyId = null; joy.x = joy.y = 0; palo.style.transform = ''; base.style.left = base.style.top = base.style.bottom = ''; }
    if (t.identifier === mirarId) mirarId = null;
    if (t.target.closest && t.target.closest('#b-fuego')) { disparando = false; $('b-fuego').classList.remove('on'); }
  }
}
addEventListener('touchstart', tocar, { passive: false });
addEventListener('touchmove', arrastrar, { passive: false });
addEventListener('touchend', soltar); addEventListener('touchcancel', soltar);
const tap = (id, fn) => $(id).addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); fn(); vibrar(8); tocar(e); }, { passive: false });
tap('b-recarga', () => recargar());
tap('b-golpe', () => golpeRapido());
tap('b-agachar', () => agachar()); // v13: sigilo
{ // v9.1: botón LANZAR: tocar tira, mantener cambia entre molotov y petardos
  const b = $('b-lanzar'); let t0 = 0, tm = null;
  b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); t0 = performance.now(); tm = setTimeout(() => { tm = null; cambiarLanz(); vibrar(15); }, 420); }, { passive: false });
  b.addEventListener('touchend', e => { e.preventDefault(); e.stopPropagation(); if (tm) { clearTimeout(tm); tm = null; lanzar(); } }, { passive: false });
}
{ // v9: botón APUNTAR: tocar alterna la mira (o mantener); con arma cuerpo a cuerpo, mantener carga el golpe pesado
  const b = $('b-apuntar'); let t0 = 0;
  b.addEventListener('touchstart', e => {
    e.preventDefault(); e.stopPropagation(); if (estado !== 'jugando') return; const t = e.changedTouches[0]; t0 = performance.now();
    const melee = A(armaSel).tipo === 'cuerpo';
    apuntando = !melee && AJ.apuntarAlt && apuntando ? false : true; b.classList.toggle('on', apuntando); vibrar(8);
    if (mirarId === null) { mirarId = t.identifier; mx0 = t.clientX; my0 = t.clientY; }
  }, { passive: false });
  const fin = e => { e.preventDefault(); const melee = A(armaSel).tipo === 'cuerpo'; if (melee || !AJ.apuntarAlt || performance.now() - t0 > 300) apuntando = false; b.classList.toggle('on', apuntando); };
  b.addEventListener('touchend', fin, { passive: false }); b.addEventListener('touchcancel', fin, { passive: false });
}
{ // v12: botón ARMA: tocar pasa a la siguiente; mantener abre la rueda, deslizar elige, soltar equipa
  const b = $('b-cambiar'); let tm = null, x0 = 0, y0 = 0;
  b.addEventListener('touchstart', e => {
    e.preventDefault(); e.stopPropagation(); if (estado !== 'jugando') return; const t = e.changedTouches[0];
    ruedaToque = t.identifier; x0 = t.clientX; y0 = t.clientY; clearTimeout(tm);
    tm = setTimeout(() => { tm = null; if (ruedaToque !== null && rueda.abrir('tactil', x0, y0)) vibrar(12); }, 230);
  }, { passive: false });
  const fin = e => {
    for (const t of e.changedTouches) if (t.identifier === ruedaToque) {
      e.preventDefault(); ruedaToque = null;
      if (tm) { clearTimeout(tm); tm = null; ciclarArma(1); vibrar(8); } else if (rueda.abierta()) { rueda.cerrar(e.type === 'touchend'); vibrar(10); }
    }
  };
  b.addEventListener('touchend', fin, { passive: false }); b.addEventListener('touchcancel', fin, { passive: false });
  addEventListener('touchmove', e => { // el dedo puede salir del botón: se sigue por su identificador
    for (const t of e.changedTouches) if (t.identifier === ruedaToque) {
      if (tm && Math.hypot(t.clientX - x0, t.clientY - y0) > 16) { clearTimeout(tm); tm = null; rueda.abrir('tactil', x0, y0); }
      rueda.toque(t.clientX, t.clientY);
    }
  }, { passive: true });
  addEventListener('touchend', fin, { passive: false }); addEventListener('touchcancel', fin, { passive: false });
}
(function () {
  const bp = $('b-pausa');
  const ir = e => { e.preventDefault(); e.stopPropagation(); pausar(); };
  bp.addEventListener('pointerdown', ir);
  bp.addEventListener('touchend', ir, { passive: false });
  bp.addEventListener('click', ir);
})();
// deslizar sobre la barra de armas cambia de arma
{
  let x0 = null;
  $('barra-armas').addEventListener('touchstart', e => { x0 = e.changedTouches[0].clientX; }, { passive: true });
  $('barra-armas').addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) ciclarArma(dx < 0 ? 1 : -1); x0 = null; });
}
// aviso de celular parado (no bloquea: se puede jugar igual)
let giroOk = false;
function revisarGiro() { $('girar').classList.toggle('oculto', !(movil && estado === 'jugando' && vistaH > vistaW && !giroOk)); }
$('b-girar-ok').addEventListener('click', () => { giroOk = true; revisarGiro(); });
$('b-girar-ok').addEventListener('touchstart', e => { e.stopPropagation(); giroOk = true; revisarGiro(); }, { passive: true });

// ---------- Pantallas ----------
function capaJuego(si) {
  $('hud').classList.toggle('oculto', !si);
  $('tactil').classList.toggle('oculto', !(si && movil));
  $('b-pausa').classList.toggle('oculto', !(si && movil));
}
const PANTALLAS = ['arsenal', 'charla', 'trueque', 'inicio', 'armeria', 'historia', 'capitulo', 'controles', 'como', 'logros', 'pausa', 'tienda', 'fin', 'ajustes', 'infinito', 'mods', 'playground', 'mvd', 'notas'];
function mostrar(id) { PANTALLAS.forEach(p => $(p).classList.toggle('oculto', p !== id)); }
function ocultar(id) { $(id).classList.add('oculto'); }
function telon(fn) { $('telon').classList.add('on'); setTimeout(() => { fn(); $('telon').classList.remove('on'); }, 340); }
let primeraVez = true;
function jugar(contra = false) {
  modoContra = contra; if (contra) { modoInf = false; modoPlay = false; contraT = 75; } contraOla = 0;
  $('b-otra').textContent = 'Jugar otra vez';
  if (modoHist) { modoHist = false; mapaHist = null; histCap = null; hist.limpiar(); }
  iniciarAudio(); setVolumen(); musica.iniciar();
  telon(() => {
    reiniciar(); estado = 'jugando';
    PANTALLAS.forEach(ocultar);
    capaJuego(true);
    $('jefe').classList.add('oculto');
    if (!movil) pedirLock();
    if (modoContra) mensaje('Contrarreloj', 'Cada zombi te suma segundos. ¡Dale que se acaba!', false); else if (modoPlay) mensaje('Playground', MAPA.nombre + ' · ' + cfgPlay.cantidad + ' zombis por oleada', false); else if (modoInf) mensaje('Modo Infinito', 'Hasta donde aguantes. Después de cada oleada, el taller', false); else mensaje(MAPA.id === 'rambla' ? 'Rambla: Zona Cero' : MAPA.nombre, AJ.modo === 'pesadilla' ? 'Modo Pesadilla. Que Dios te ayude' : 'Aguantá hasta que amanezca', false);
    revisarGiro();
  });
  if (movil && primeraVez && document.documentElement.requestFullscreen && !document.fullscreenElement && !matchMedia('(display-mode: standalone)').matches)
    document.documentElement.requestFullscreen().catch(() => { });
  primeraVez = false;
}
function soltarControles() {
  disparando = false; autoDisparo = false; apuntando = false; joyId = null; mirarId = null; joy.x = joy.y = 0; $('b-apuntar').classList.remove('on');
  palo.style.transform = ''; base.style.left = base.style.top = base.style.bottom = '';
  $('b-fuego').classList.remove('on');
}
function pausar() {
  if (estado !== 'jugando') return;
  estado = 'pausa'; soltarControles(); musica.pausa(true); guardarMVD();
  $('pausa-info').textContent = `Oleada ${oleada} · ${puntos} puntos · $${pesos}`;
  mostrar('pausa');
  if (document.pointerLockElement) document.exitPointerLock();
}
function seguir() {
  estado = 'jugando'; soltarControles(); musica.pausa(false); PANTALLAS.forEach(ocultar);
  resumeIgnore = performance.now() + 280; acum = 0; ultimo = performance.now(); rafPrev = 0;
  if (!movil) pedirLock();
}
function aMenu() {
  $('b-agachar').classList.add('oculto');
  if (modoMVD) { mvdHorda = null; mvdHeli = null; heli13.g.visible = false; bengala13.g.visible = false; OBJ.activo = false; agachar(false); agachado = false; finNoche(); for (const n of gente.lista) n.visible = false; if (dlgN) cerrarDialogo(true); sonido.viento(false); if (mvdIntro) terminarIntro(true); mvdEsc = null; camEscV = null; $('franjas').classList.remove('on'); scene.fog.density = MAPA.atmo.densidad; guardarMVD(); modoMVD = false; mvd.setActivo(false); mundo.setMVD(false); setPisoDe(null); $('mvd-hud').classList.add('oculto'); $('hist-usar').classList.add('oculto'); interactuarFn = null; mundo.setAlba(0); }
  if (modoInf && oleada > 1 && estado !== 'fin' && estado !== 'inicio') cerrarPartida(false); /* Infinito: salir también cuenta la marca */
  telon(() => {
    estado = 'inicio'; modoPlay = false; modoContra = false; revisarSkins(); if (modoHist) { modoHist = false; mapaHist = null; histCap = null; hist.limpiar(); camEscV = null; } PANTALLAS.forEach(ocultar); mostrar('inicio'); pintarMapas();
    capaJuego(false); $('girar').classList.add('oculto');
    reiniciar(); poblarMenu(); mostrarRecord(); musica.pausa(false); musica.set(0, false, true);
  });
}
const clic = (id, fn) => {
  let t0 = 0;
  const ir = e => {
    e.preventDefault(); e.stopPropagation();
    const n = performance.now(); if (n - t0 < 400) return; t0 = n;
    iniciarAudio(); sonido.clic(); fn();
  };
  const el = $(id);
  el.addEventListener('pointerup', ir);
  el.addEventListener('click', ir);
};
clic('b-jugar', () => { modoPlay = false; if (modoInf) { modoInf = false; recalcInf(); } jugar(); });
clic('b-infinito', () => { volverA = 'inicio'; pintarInfinito(); mostrar('infinito'); });
clic('b-inf-jugar', () => { if (!armasInf.length) return; modoPlay = false; modoInf = true; perfil.infArmas = armasInf.slice(); guardarPerfil(perfil); jugar(); });
$('b-mods-tirar').addEventListener('click', () => { const pr = precioTirada(); if (pesos < pr) return; pesos -= pr; S.gastado += pr; tiradasInf++; sonido.comprar(); opcionesInf = ofrecer(armasInf, modsInf, oleada); pintarMods(); hud(); });

// ---------- Mapas (menú principal) ----------
function pintarMapas() {
  const L = $('mapas-sel'); if (!L) return; L.innerHTML = '';
  const sel = MAPAS[perfil.mapa] && mapaLibre(MAPAS[perfil.mapa]) ? perfil.mapa : 'rambla';
  for (const id of ORDEN_MAPAS) {
    const M = MAPAS[id], ok = mapaLibre(M), b = document.createElement('button');
    b.className = id === sel ? 'sel' : ''; b.disabled = !ok;
    b.innerHTML = `${ok ? '' : '🔒 '}${M.nombre}<small>${ok ? M.sub.split(',')[0] : 'Llegá a la oleada ' + M.desbloq}</small>`;
    b.addEventListener('click', () => { if (!ok || perfil.mapa === id) return; perfil.mapa = id; guardarPerfil(perfil); sonido.clic(); reiniciar(); poblarMenu(); pintarMapas(); });
    L.appendChild(b);
  }
}
// ---------- Playground: partida a medida (no toca récords ni progreso) ----------
const TIPOS_PLAY = [['normal', 'Comunes'], ['corredor', 'Corredores'], ['gateador', 'Gateadores'], ['escupidor', 'Escupidores'], ['explosivo', 'Explosivos'], ['griton', 'Gritones'], ['tanque', 'Tanques'], ['surfista', 'Surfistas'], ['murguista', 'Murguistas'], ['hincha', 'Hinchadas']];
const DIF_NOM = { facil: 'Fácil', normal: 'Normal', dificil: 'Difícil', infierno: 'Infierno' };
function cargarPlay() {
  let c = {}; try { c = JSON.parse(localStorage.getItem('rz-play') || '{}') || {}; } catch (e) { }
  const base = { mapa: 'rambla', cantidad: 25, dur: 60, dif: 'normal', tipos: ['normal', 'corredor', 'gateador'], armas: ['pistola', 'escopeta', 'termo'], municion: true, invencible: false, jefes: false, jefeCada: 3, olas: 0, pausa: 5 };
  c = Object.assign(base, c);
  if (!MAPAS[c.mapa]) c.mapa = 'rambla';
  c.tipos = (c.tipos || []).filter(t => TIPOS[t]); if (!c.tipos.length) c.tipos = ['normal'];
  c.armas = (c.armas || []).filter(a => ARMAS.some(x => x.id === a)); if (!c.armas.length) c.armas = ['pistola'];
  c.jefeCada = Math.max(2, Math.min(10, +c.jefeCada || 3));
  c.jefesTipos = (c.jefesTipos || ORDEN_JEFES.slice()).filter(t => ORDEN_JEFES.includes(t)); if (!c.jefesTipos.length) c.jefesTipos = ORDEN_JEFES.slice();
  c.olas = Math.max(0, Math.min(30, +c.olas || 0));
  return c;
}
function guardarPlay() { try { localStorage.setItem('rz-play', JSON.stringify(cfgPlay)); } catch (e) { } }
function pintarPlay() {
  const c = cfgPlay;
  const opc = (id, lista, actual, fn) => { const L = $(id); L.innerHTML = ''; for (const [k, t] of lista) { const b = document.createElement('button'); b.textContent = t; b.className = k === actual ? 'sel' : ''; b.onclick = () => { sonido.clic(); fn(k); guardarPlay(); pintarPlay(); }; L.appendChild(b); } };
  const chips = (id, lista, tiene, fn) => { const L = $(id); L.innerHTML = ''; for (const [k, t] of lista) { const b = document.createElement('button'); b.textContent = t; b.className = tiene(k) ? 'sel' : ''; b.onclick = () => { sonido.clic(); fn(k); guardarPlay(); pintarPlay(); }; L.appendChild(b); } };
  const alternar = (arr, k) => { const i = arr.indexOf(k); if (i >= 0) { if (arr.length > 1) arr.splice(i, 1); } else arr.push(k); };
  opc('pg-mapa', ORDEN_MAPAS.map(id => [id, MAPAS[id].nombre]), c.mapa, k => c.mapa = k);
  opc('pg-dif', Object.entries(DIF_NOM), c.dif, k => c.dif = k);
  chips('pg-tipos', TIPOS_PLAY, k => c.tipos.includes(k), k => alternar(c.tipos, k));
  chips('pg-armas', ARMAS.map(a => [a.id, a.nombre]), k => c.armas.includes(k), k => alternar(c.armas, k));
  chips('pg-extras', [['municion', 'Munición infinita'], ['invencible', 'Invencible'], ['jefes', 'Jefes']], k => c[k], k => c[k] = !c[k]);
  $('pg-cant').value = c.cantidad; $('pg-cant-v').textContent = c.cantidad;
  $('pg-dur').value = c.dur; $('pg-dur-v').textContent = c.dur + ' s';
  $('pg-olas').value = c.olas; $('pg-olas-v').textContent = c.olas > 0 ? c.olas : 'sin límite';
  $('pg-jefe').value = c.jefeCada; $('pg-jefe-v').textContent = c.jefeCada + ' oleadas';
  $('pg-jefe-fila').classList.toggle('oculto', !c.jefes);
  $('pg-jefes-fila').classList.toggle('oculto', !c.jefes);
  chips('pg-jefes', ORDEN_JEFES.map(t => [t, JEFES_INFO[t].nombre]), k => c.jefesTipos.includes(k), k => alternar(c.jefesTipos, k));
  $('b-pg-jugar').textContent = `¡A jugar! · ${MAPAS[c.mapa].nombre}`;
}
cfgPlay = cargarPlay();
$('pg-cant').oninput = e => { cfgPlay.cantidad = +e.target.value; $('pg-cant-v').textContent = cfgPlay.cantidad; guardarPlay(); };
$('pg-dur').oninput = e => { cfgPlay.dur = +e.target.value; $('pg-dur-v').textContent = cfgPlay.dur + ' s'; guardarPlay(); };
$('pg-olas').oninput = e => { cfgPlay.olas = +e.target.value; $('pg-olas-v').textContent = cfgPlay.olas > 0 ? cfgPlay.olas : 'sin límite'; guardarPlay(); };
$('pg-jefe').oninput = e => { cfgPlay.jefeCada = +e.target.value; $('pg-jefe-v').textContent = cfgPlay.jefeCada + ' oleadas'; guardarPlay(); };
clic('b-play', () => { volverA = 'inicio'; pintarPlay(); mostrar('playground'); });
clic('b-pg-jugar', () => { modoPlay = true; if (modoInf) { modoInf = false; recalcInf(); } guardarPlay(); jugar(); });
pintarMapas();
function pintarInfinito() {
  const L = $('inf-armas'); L.innerHTML = '';
  armasInf = (perfil.infArmas || []).filter(id => perfil.armasCamp.includes(id)); if (!armasInf.length) armasInf = ['pistola', 'termo'];
  for (const a of ARMAS) {
    const ok = perfil.armasCamp.includes(a.id), b = document.createElement('button');
    b.className = 'arma-sel' + (ok ? '' : ' bloq') + (armasInf.includes(a.id) ? ' sel' : ''); b.dataset.id = a.id;
    b.innerHTML = `<b>${a.nombre}</b><small>${ok ? (a.tipo === 'fuego' ? 'De fuego' : 'Cuerpo a cuerpo') + (armasInf.includes(a.id) ? ' · la llevás' : '') : '🔒 Comprala en el almacén de la campaña ($' + a.precio + ')'}</small>`;
    b.addEventListener('click', () => {
      if (!ok) { sonido.noPlata(); aviso('Primero comprala en la campaña'); return; }
      const i = armasInf.indexOf(a.id); if (i >= 0) { if (armasInf.length > 1) armasInf.splice(i, 1); } else armasInf.push(a.id);
      sonido.clic(); pintarInfinito2();
    });
    L.appendChild(b);
  }
  const I = perfil.inf;
  $('inf-record').textContent = I.partidas ? `Tu mejor: oleada ${I.mejorOleada} · ${I.record} puntos · ${I.partidas} partidas` : 'Todavía no jugaste el Infinito';
  $('b-inf-jugar').textContent = `¡A la rambla! (${armasInf.length} arma${armasInf.length > 1 ? 's' : ''})`;
}
function pintarInfinito2() { const keep = armasInf.slice(); perfil.infArmas = keep; pintarInfinito(); } clic('b-otra', () => modoMVD ? jugarMVD(!!perfilMVD().run) : modoHist && histCap ? empezarCapitulo(histCap, estadoFinHist === 'fallo' ? histCheck : 0) : jugar(modoContra)); clic('b-seguir', seguir); clic('b-salir', aMenu); clic('b-menu', aMenu);

// ---------- Pantalla de controles (v9) ----------
let ctlTab = 'mando', controlesDesde = 'inicio';
function svgMando(t) {
  const N = t === 'ps' ? ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2'] : ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT'];
  const C = t === 'ps' ? ['#7fb2ff', '#ff6b6b', '#ff8fd0', '#5fe0a8'] : ['#5fd35f', '#ff5a4f', '#4fa3ff', '#ffd23f'];
  const cara = [[392, 168], [424, 136], [360, 136], [392, 104]];
  const et = (x, y, x2, y2, txt, an = 'start') => `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" class="ctl-l"/><text x="${x2 + (an === 'start' ? 6 : -6)}" y="${y2 + 5}" text-anchor="${an}" class="ctl-t">${txt}</text>`;
  return `<svg class="ctl-svg" viewBox="-180 -20 880 330" role="img" aria-label="Mando">
  <path class="ctl-cuerpo" d="M150 60 Q260 40 370 60 Q450 64 480 120 Q520 210 500 250 Q480 290 440 272 Q400 250 370 210 L150 210 Q120 250 80 272 Q40 290 20 250 Q0 210 40 120 Q70 64 150 60 Z"/>
  <rect x="120" y="44" width="70" height="18" rx="8" class="ctl-gat"/><rect x="330" y="44" width="70" height="18" rx="8" class="ctl-gat"/>
  <text x="155" y="58" class="ctl-g" text-anchor="middle">${N[4]}</text><text x="365" y="58" class="ctl-g" text-anchor="middle">${N[5]}</text>
  <circle cx="128" cy="136" r="26" class="ctl-stick"/><circle cx="318" cy="196" r="24" class="ctl-stick"/>
  <path d="M188 176 h18 v-18 h16 v18 h18 v16 h-18 v18 h-16 v-18 h-18 z" class="ctl-cruz"/>
  ${cara.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="15" fill="${C[i]}" class="ctl-bt"/><text x="${x}" y="${y + 6}" text-anchor="middle" class="ctl-bl">${N[i]}</text>`).join('')}
  <rect x="236" y="104" width="18" height="10" rx="5" class="ctl-gat"/><rect x="268" y="104" width="18" height="10" rx="5" class="ctl-gat"/>
  ${et(150, 44, 60, 0, `${N[6]} Apuntar / cargar golpe`, 'end')}${et(370, 44, 460, 0, `${N[7]} Tirar / pegar`)}
  ${et(120, 52, 20, 30, `${N[4]} Lanzar molotov / petardos`, 'end')}${et(400, 52, 500, 30, `${N[5]} Golpe rápido`)}
  ${et(104, 136, 0, 120, 'Moverse · clic: correr', 'end')}${et(214, 210, 150, 300, 'Cruceta ←→: arma · ↑ lanzable · ↓ valla', 'end')}
  ${et(342, 196, 420, 300, 'Mirar')}${et(407, 168, 540, 190, `${N[0]} Usar / diálogo`)}
  ${et(439, 136, 540, 150, `${N[1]} Cuerpo a cuerpo / fuego`)}${et(392, 89, 540, 70, `${N[3]} Arma siguiente`)}${et(345, 136, 300, 20, `${N[2]} Recargar`)}
  ${et(277, 104, 280, 250, '')}<text x="280" y="268" class="ctl-t" text-anchor="middle">${t === 'ps' ? 'Options' : 'Menu'}: pausa</text>
  </svg>`;
}
function pintarControles() {
  const c = $('ctl-cuerpo'); if (!c) return; const t = tipoMando();
  document.querySelectorAll('[data-ctl]').forEach(b => b.classList.toggle('sel', b.dataset.ctl === ctlTab));
  if (ctlTab === 'mando') c.innerHTML = svgMando(t) + `<p class="nota">${mandoActivo ? 'Mando detectado: ' + (t === 'ps' ? 'PlayStation' : 'Xbox / MFi') + '.' : 'Conectá un mando (USB o Bluetooth) y apretá cualquier botón. En iPhone andan los de Xbox, PlayStation y MFi.'} En los menús: cruceta para moverte, ${glifo(BT.A)} elegir, ${glifo(BT.B)} volver, ${glifo(BT.LB)} ${glifo(BT.RB)} pestañas. La ayuda de puntería (Ajustes) también frena la mira sobre los zombis.</p>`;
  else if (ctlTab === 'pc') c.innerHTML = `<div class="ctl-lista">${[['W A S D', 'Moverse'], ['Shift', 'Correr'], ['Mouse', 'Mirar'], ['Clic', 'Tirar / pegar'], ['Clic derecho', 'Apuntar con la mira · cargar golpe pesado'], ['V · clic ruedita', 'Golpe rápido / culatazo'], ['G · T', 'Lanzar molotov o petardos · cambiar cuál'], ['B', 'Poner valla de obra (se compran en el almacén)'], ['R', 'Recargar'], ['1–8 · Q · ruedita', 'Cambiar arma'], ['E', 'Usar (modo historia)'], ['Esc · P', 'Pausa']].map(([k, v]) => `<div><kbd>${k}</kbd><span>${v}</span></div>`).join('')}</div><p class="nota">En Ajustes podés elegir si la mira se mantiene apretando o se alterna con un clic.</p>`;
  else c.innerHTML = `<div class="ctl-lista">${[['Mitad izquierda', 'Joystick: moverse (al fondo, corrés)'], ['Mitad derecha', 'Arrastrá para mirar'], ['Botón grande', 'Tirar / pegar (arrastralo para mirar)'], ['Mira', 'Apuntar · con cuerpo a cuerpo, mantené para cargar'], ['Puño', 'Golpe rápido / culatazo'], ['Botella', 'Lanzar (mantené para cambiar molotov ⇄ petardos)'], ['Flechas', 'Cambiar arma'], ['Círculo', 'Recargar']].map(([k, v]) => `<div><kbd>${k}</kbd><span>${v}</span></div>`).join('')}</div>`;
}
document.querySelectorAll('[data-ctl]').forEach(b => b.addEventListener('click', () => { sonido.clic(); ctlTab = b.dataset.ctl; pintarControles(); }));
pintarAyudaMando();
let volverA = 'inicio';
clic('b-controles', () => { volverA = 'inicio'; ctlTab = mandoActivo || !movil ? (mandoActivo ? 'mando' : 'pc') : 'tactil'; pintarControles(); mostrar('controles'); });
clic('b-controles2', () => { volverA = 'pausa'; ctlTab = mandoActivo ? 'mando' : movil ? 'tactil' : 'pc'; pintarControles(); mostrar('controles'); });
clic('b-como', () => { volverA = 'inicio'; mostrar('como'); }); clic('b-como2', () => { volverA = 'pausa'; mostrar('como'); });
clic('b-logros', () => { volverA = 'inicio'; pintarLogros(); mostrar('logros'); });
clic('b-arsenal', () => abrirArsenal(true));
clic('b-ars-volver', () => { if (arsOk()) cerrarArsenal(); });
clic('b-ars-equipar', () => { if (!arsOk() || !tiene.has(arsenalVer)) return; elegirArma(arsenalVer); sonido.rueda && sonido.rueda('ok'); pintarArsenal(); });
clic('b-ars-insp', () => { if (!arsOk() || !tiene.has(arsenalVer)) return; if (arsenalVer !== armaSel) elegirArma(arsenalVer, true); arsenalDesde = 'juego'; cerrarArsenal(); inspeccionar(); });
document.querySelectorAll('.volver').forEach(b => b.addEventListener('click', () => { sonido.clic(); mostrar(volverA); }));
function mostrarRecord() {
  pintarDiario();
  $('record').textContent = (perfil.record ? `Tu récord: ${perfil.record} puntos · mejor oleada ${perfil.mejorOleada}` : '') + (perfil.inf.partidas ? ` · Infinito: oleada ${perfil.inf.mejorOleada}` : '');
  document.querySelectorAll('[data-modo]').forEach(b => {
    b.classList.toggle('sel', b.dataset.modo === AJ.modo);
    if (b.dataset.modo === 'pesadilla') { b.disabled = !perfil.pesadilla; b.title = perfil.pesadilla ? '' : 'Ganá una vez para desbloquearlo'; b.textContent = perfil.pesadilla ? 'Pesadilla' : 'Pesadilla 🔒'; }
  });
  if (!perfil.pesadilla && AJ.modo === 'pesadilla') AJ.modo = 'normal';
}
document.querySelectorAll('[data-modo]').forEach(b => b.addEventListener('click', () => { if (b.disabled) return; AJ.modo = b.dataset.modo; guardarAjustes(); sonido.clic(); mostrarRecord(); }));

// ajustes
let ajustesDesde = 'inicio';
function abrirAjustes(desde) { ajustesDesde = desde; mostrar('ajustes'); }
clic('b-ajustes', () => abrirAjustes('inicio')); clic('b-ajustes2', () => abrirAjustes('pausa'));
clic('b-cerrar-aj', () => mostrar(ajustesDesde));
function setVolumen() { volumen(AJ.volumen, AJ.musica); }
function pintarAjustes() {
  document.querySelectorAll('[data-fps]').forEach(b => b.classList.toggle('sel', +b.dataset.fps === AJ.fps));
  document.querySelectorAll('[data-cal]').forEach(b => b.classList.toggle('sel', b.dataset.cal === AJ.calidad));
  document.querySelectorAll('[data-gore]').forEach(b => b.classList.toggle('sel', b.dataset.gore === AJ.gore));
  $('aj-sens').value = AJ.sens; $('aj-sens-v').textContent = (+AJ.sens).toFixed(2);
  $('aj-vol').value = AJ.volumen; $('aj-mus').value = AJ.musica; $('aj-bt').value = AJ.botones; $('aj-bt-v').textContent = Math.round(AJ.botones * 100) + '%';
  $('aj-fps').checked = AJ.contador; $('aj-inv').checked = AJ.invertir; $('aj-asist').checked = AJ.asistencia; $('aj-auto').checked = AJ.autoFuego; $('aj-vib').checked = AJ.vibrar;
  $('contador').classList.toggle('oculto', !AJ.contador);
  document.querySelectorAll('[data-ads]').forEach(b => b.classList.toggle('sel', +b.dataset.ads === (AJ.apuntarAlt ? 1 : 0)));
  document.documentElement.style.setProperty('--bt', AJ.botones);
}
document.querySelectorAll('[data-fps]').forEach(b => b.onclick = () => { AJ.fps = +b.dataset.fps; guardarAjustes(); pintarAjustes(); sonido.clic(); });
document.querySelectorAll('[data-ads]').forEach(b => b.onclick = () => { AJ.apuntarAlt = b.dataset.ads === '1'; guardarAjustes(); pintarAjustes(); sonido.clic(); });
document.querySelectorAll('[data-gore]').forEach(b => b.onclick = () => { AJ.gore = b.dataset.gore; guardarAjustes(); pintarAjustes(); sonido.clic(); });
document.querySelectorAll('[data-cal]').forEach(b => b.onclick = () => { AJ.calidad = b.dataset.cal; guardarAjustes(); aplicarCalidad(); pintarAjustes(); sonido.clic(); });
$('aj-sens').oninput = e => { AJ.sens = +e.target.value; guardarAjustes(); pintarAjustes(); };
$('aj-vol').oninput = e => { AJ.volumen = +e.target.value; guardarAjustes(); setVolumen(); };
$('aj-mus').oninput = e => { AJ.musica = +e.target.value; guardarAjustes(); setVolumen(); };
$('aj-bt').oninput = e => { AJ.botones = +e.target.value; guardarAjustes(); pintarAjustes(); };
const chk = (id, k) => $(id).onchange = e => { AJ[k] = e.target.checked; guardarAjustes(); pintarAjustes(); };
chk('aj-fps', 'contador'); chk('aj-inv', 'invertir'); chk('aj-asist', 'asistencia'); chk('aj-auto', 'autoFuego'); chk('aj-vib', 'vibrar');

// menú con fondo vivo: zombis que caminan por la rambla mientras la cámara pasea
function poblarMenu() {
  for (let k = 0; k < 7; k++) { const z = spawn(['normal', 'normal', 'corredor', 'gateador', 'tanque', 'escupidor', 'normal'][k]); if (z) { z.sube = false; z.g.position.y = piso(local(z.g.position.x, z.g.position.z, _l).d); } }
}

// ---------- Arma en primera persona: bob, sway, retroceso, swing ----------
// v9: poses de los golpes cuerpo a cuerpo (p: 0..1, el impacto cae al 40 %). MP: desplazamiento y giro (rx/rz null = no tocar)
const MP = { px: 0, py: 0, pz: 0, rx: null, ry: 0, rz: null };
let brilloArma = 0;
const matArmas = materialArmas();
function poseMelee(anim, p, amp) {
  MP.px = MP.py = MP.pz = MP.ry = 0; MP.rx = MP.rz = null; let s, e;
  if (anim === 'estoc') { s = p < 0.25 ? -p / 0.25 * 0.4 : p < 0.45 ? -0.4 + (p - 0.25) / 0.2 * 1.4 : 1 - (p - 0.45) / 0.55; MP.pz = -s * 0.32 * amp; MP.py = s * 0.03; MP.px = -s * 0.06; MP.rx = -1.1 - Math.max(0, s) * 0.15; MP.rz = 0.25; return; }
  if (anim === 'sierra') return;
  if (anim === 'vert') { // de arriba para abajo
    if (p < 0.3) { s = p / 0.3; MP.rx = -0.45 + s * 0.95 * amp; MP.rz = 0.35 - s * 0.25; MP.py = s * 0.13; MP.pz = s * 0.05; MP.px = -s * 0.08; }
    else if (p < 0.5) { s = (p - 0.3) / 0.2; MP.rx = 0.5 * amp - s * (2.1 * amp); MP.rz = 0.1; MP.py = 0.13 - s * 0.3; MP.pz = 0.05 - s * 0.16; MP.px = -0.08; }
    else { s = (p - 0.5) / 0.5; e = 1 - (1 - s) * (1 - s); MP.rx = (0.5 - 2.1) * amp + e * ((2.1 - 0.5) * amp - 0.45); MP.rz = 0.1 + e * 0.25; MP.py = -0.17 * (1 - e); MP.pz = -0.11 * (1 - e); MP.px = -0.08 * (1 - e); }
    return;
  }
  if (anim === 'rev') { // revés: de izquierda a derecha
    if (p < 0.3) { s = p / 0.3; MP.rz = 0.35 + s * 1.0; MP.rx = -0.45 + s * 0.2; MP.px = -s * 0.3; MP.py = s * 0.05; MP.ry = s * 0.3; }
    else if (p < 0.5) { s = (p - 0.3) / 0.2; MP.rz = 1.35 - s * 2.3 * amp; MP.rx = -0.25 - s * 1.0; MP.px = -0.3 + s * 0.46; MP.py = 0.05 - s * 0.14; MP.ry = 0.3 - s * 0.6; }
    else { s = (p - 0.5) / 0.5; e = 1 - (1 - s) * (1 - s); MP.rz = 1.35 - 2.3 * amp + e * (2.3 * amp - 1.0); MP.rx = -1.25 + e * 0.8; MP.px = 0.16 * (1 - e); MP.py = -0.09 * (1 - e); MP.ry = -0.3 * (1 - e); }
    return;
  }
  const g = anim === 'giro' ? 1.45 : 1; // horizontal (el de siempre); el giro barre más ancho
  if (p < 0.3) { s = p / 0.3; MP.rz = 0.35 - s * 0.95 * g; MP.rx = -0.45 + s * 0.25; MP.px = s * 0.08 * g; MP.py = s * 0.06; MP.ry = -s * 0.25 * (g - 1) * 2; }
  else if (p < 0.5) { s = (p - 0.3) / 0.2; MP.rz = 0.35 - 0.95 * g + s * (2.1 * g * amp); MP.rx = -0.2 - s * 1.2; MP.px = 0.08 * g - s * 0.42 * g; MP.py = 0.06 - s * 0.16; MP.ry = (-0.25 + s * 0.8) * (g - 1) * 2; }
  else { s = (p - 0.5) / 0.5; e = 1 - (1 - s) * (1 - s); const r0 = 0.35 - 0.95 * g + 2.1 * g * amp; MP.rz = r0 - e * (r0 - 0.35); MP.rx = -1.4 + e * 0.95; MP.px = -0.34 * g * (1 - e); MP.py = -0.1 * (1 - e); MP.ry = 0.55 * (g - 1) * 2 * (1 - e); }
}
const BASE_F = new THREE.Vector3(0.19, -0.17, -0.52), BASE_M = new THREE.Vector3(0.3, -0.42, -0.62);

// v9: estela del golpe: una cinta aditiva que sigue la punta del arma cuerpo a cuerpo (1 draw call, solo mientras se pega)
const ESTELA_N = 14, estela = (() => {
  const pos = new Float32Array(ESTELA_N * 2 * 3), alfa = new Float32Array(ESTELA_N * 2), idx = [];
  for (let i = 0; i < ESTELA_N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('alfa', new THREE.BufferAttribute(alfa, 1)); geo.setIndex(idx);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { col: { value: new THREE.Color(1, 0.92, 0.75) } },
    vertexShader: 'attribute float alfa; varying float vA; void main(){ vA = alfa; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 col; varying float vA; void main(){ gl_FragColor = vec4(col * vA, vA); }' });
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 5; m.visible = false; vmScene.add(m);
  return { m, pos, alfa, n: 0, puntas: new Map() };
})();
const _ep = new THREE.Vector3(), _eb = new THREE.Vector3();
function puntaDe(id) { // punta y medio del arma en coordenadas del modelo (se calcula una vez)
  let r = estela.puntas.get(id); if (r) return r;
  const m = modelos[id], bx = new THREE.Box3(), v = new THREE.Vector3(), inv = new THREE.Matrix4(); m.updateMatrixWorld(true); inv.copy(m.matrixWorld).invert();
  m.traverse(o => { if (!o.isMesh || !o.userData.mat0 || MATS_MANO.includes(o.userData.mat0)) return; const P = o.geometry.attributes.position, M4 = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    for (let q = 0; q < P.count; q++) bx.expandByPoint(v.fromBufferAttribute(P, q).applyMatrix4(M4)); });
  const c = bx.getCenter(new THREE.Vector3()); r = { t: new THREE.Vector3(c.x, bx.max.y, c.z), b: new THREE.Vector3(c.x, bx.max.y * 0.45 + bx.min.y * 0.55, c.z) };
  estela.puntas.set(id, r); return r;
}
function cuadroEstela(dt) {
  const a = A(armaSel), activa = a.tipo === 'cuerpo' && swingT > 0 && !a.continuo && estado === 'jugando' && AJ.calidad !== 'baja';
  const E = estela, P = E.pos, L = E.alfa;
  if (activa) {
    const pt = puntaDe(a.id), m = modelos[a.id]; soporte.updateMatrixWorld(true);
    _ep.copy(pt.t).applyMatrix4(m.matrixWorld); _eb.copy(pt.b).applyMatrix4(m.matrixWorld);
    P.copyWithin(6, 0, (ESTELA_N - 1) * 6); L.copyWithin(2, 0, (ESTELA_N - 1) * 2);
    P[0] = _ep.x; P[1] = _ep.y; P[2] = _ep.z; P[3] = _eb.x; P[4] = _eb.y; P[5] = _eb.z;
    if (E.n === 0) for (let i = 1; i < ESTELA_N; i++) { P.copyWithin(i * 6, 0, 6); }
    E.n++; const p = 1 - swingT / swingTot, f = Math.sin(Math.min(1, p * 1.25) * Math.PI) * (golpeAct.pesado ? 0.75 : 0.5);
    L[0] = f; L[1] = 0; E.m.material.uniforms.col.value.setRGB(golpeAct.pesado ? 1 : 0.95, golpeAct.pesado ? 0.62 : 0.9, golpeAct.pesado ? 0.3 : 0.8);
  } else { E.n = 0; L[0] = 0; L.copyWithin(2, 0, (ESTELA_N - 1) * 2); }
  let hay = false; for (let i = 0; i < ESTELA_N; i++) { L[i * 2] *= 1 - i / ESTELA_N * 0.12; if (L[i * 2] > 0.01) hay = true; }
  E.m.visible = hay; if (hay) { E.m.geometry.attributes.position.needsUpdate = true; E.m.geometry.attributes.alfa.needsUpdate = true; }
}
function animarArma(dt) {
  const a = A(armaSel), m = modelos[a.id];
  const k = Math.min(1, aspecto / 1.3) * 0.55 + 0.45; // en vertical, el arma más al centro
  const b = a.tipo === 'fuego' ? BASE_F : BASE_M;
  swayX += (-lookDX * 0.9 - swayX) * Math.min(1, dt * 10); swayY += (lookDY * 0.9 - swayY) * Math.min(1, dt * 10);
  swayX = Math.max(-0.08, Math.min(0.08, swayX)); swayY = Math.max(-0.06, Math.min(0.06, swayY));
  lookDX = 0; lookDY = 0;
  const bk = 1 - 0.8 * adsK, bobX = Math.cos(J.bob) * 0.012 * J.mov * bk, bobY = (-Math.abs(Math.sin(J.bob)) * 0.016 * J.mov + Math.sin(tiempo * 1.6) * 0.003) * bk;
  kick *= Math.exp(-dt * 14);
  let px = b.x * k + bobX + swayX * (1 - 0.6 * adsK), py = b.y + bobY + swayY * (1 - 0.6 * adsK), pz = b.z, rx = 0, ry = a.id === 'pistola' || a.id === 'revolver' ? 0.16 : 0, rz = 0; // las cortas, giradas hacia el centro: se ve el costado y no solo la cola
  const u12 = m.userData.v12 ? m.userData : null;
  if (u12) { // v12: pose y mecanismos de vista12.js (el balanceo lo hace ella)
    const V = u12.vista; px = b.x * k + V.x + swayX * (1 - 0.6 * adsK); py = b.y + V.y + swayY * (1 - 0.6 * adsK); pz = b.z + V.z; rx = V.rx || 0; ry = V.ry; rz = V.rz;
    if (inspT > 0) inspT = Math.max(0, inspT - dt);
    correS += ((J.mov > 0.99 && (teclas.ShiftLeft || teclas.ShiftRight || mandoCorre || movil && J.mov > 0.99) && recargaT <= 0 && !disparando ? 1 : 0) - correS) * Math.min(1, dt * 8);
    const o = animar12(m, a.id, { t: tiempo, kick, tiros: tirosN, cdP: 1 - Math.max(0, cdArma) / cadenciaDe(a), recP: recargaT > 0 ? 1 - recargaT / recargaTotal : -1, recN, recVacio, cargados: cargador[a.id],
      insp: inspT > 0 ? 1 - inspT / INSP_T : -1, mov: J.mov, bob: J.bob, corre: correS, ads: adsK, cambio: cambioT > 0 ? cambioT / CAMBIO_T : 0 });
    px += o.px; py += o.py; pz += o.pz; rx += o.rx; ry += o.ry; rz += o.rz; for (const e of o.ev) eventoArma(a.id, e);
    if (vainaPend > 0 && (vainaPend -= dt) <= 0) vainaArma(false, 0.4);
    m.userData.flash.visible = flashT > 0; m.userData.flash.material.rotation = Math.random() * 6; animarFogonazo(m, a);
  } else if (a.tipo === 'fuego') {
    pz += kick * 0.07; rx += kick * (a.retroceso * 1.6 + 0.08); py += kick * 0.015;
    const car = m.userData.car || (m.userData.car = m.getObjectByName('cargador') || null), tam = m.userData.tam || (m.userData.tam = m.getObjectByName('tambor') || null);
    if (car && car.userData.y0 === undefined) car.userData.y0 = car.position.y;
    if (recargaT > 0) {
      const p = 1 - recargaT / recargaTotal, s = Math.sin(p * Math.PI); rx -= s * 0.7; ry += s * 0.3; py -= s * 0.12;
      // cargador: sale (15-40 %), entra (55-80 %) con un golpe al final; tambor: se abre de costado, gira y se cierra
      if (car) { const sale = p < 0.15 ? 0 : p < 0.4 ? (p - 0.15) / 0.25 : p < 0.55 ? 1 : p < 0.8 ? 1 - (p - 0.55) / 0.25 : 0; car.position.y = car.userData.y0 - sale * 0.22; car.visible = sale < 0.95; if (p > 0.8 && p < 0.86) py += 0.01; }
      if (tam) { const ab = Math.min(1, Math.min(p, 1 - p) * 6); tam.position.x = ab * 0.05; tam.rotation.z = p * 12; rz += ab * 0.35; }
    } else { if (car) { car.position.y = car.userData.y0; car.visible = true; } if (tam) { tam.position.x = 0; tam.rotation.z += Math.max(0, cdArma) * dt * 30; } }
    const gr = m.userData.gr !== undefined ? m.userData.gr : (m.userData.gr = m.getObjectByName('garrafa') || null);
    if (gr) gr.visible = cargador[a.id] > 0 && !(recargaT > 0 && recargaT / recargaTotal > 0.45);
    const canos = m.userData.canos !== undefined ? m.userData.canos : (m.userData.canos = m.getObjectByName('canos') || null);
    if (canos) { const p = recargaT > 0 ? 1 - recargaT / recargaTotal : 0; canos.rotation.x = -0.62 * Math.min(1, Math.min(p, 1 - p) * 5); } // la recortada se quiebra para recargar
    const bomba = m.getObjectByName('bomba');
    if (bomba) { const p = 1 - Math.max(0, cdArma) / cadenciaDe(a); bomba.position.z = -0.36 + (p > 0.35 && p < 0.75 ? Math.sin((p - 0.35) / 0.4 * Math.PI) * 0.1 : 0); }
    m.userData.flash.visible = flashT > 0; m.userData.flash.material.rotation = Math.random() * 6;
  } else {
    rx = -0.45; rz = 0.35;
    if (a.estocada) { rx = -1.1; rz = 0.25; py += 0.1; px -= 0.04; } // el espeto se lleva apuntando para adelante
    if (a.continuo) { rx = -1.12; rz = 0.42; ry += 0.38; py += 0.08; px -= 0.1; pz += 0.1; } // la motosierra, de frente y cruzada para que se vea la espada
    if (a.vista) { px += a.vista[0]; py += a.vista[1]; pz += a.vista[2]; }
    const PA = a.pesado || PESADO_DEF;
    if (swingT > 0) {
      let p = 1 - swingT / swingTot; // 0..1
      if (golpeAct.pesado) p = 0.3 + p * 0.7; // el cargado arranca ya armado: directo al golpe
      poseMelee(golpeAct.anim, p, golpeAct.pesado ? 1.25 : golpeAct.fin ? 1.12 : 1);
      px += MP.px; py += MP.py; pz += MP.pz; rx = MP.rx === null ? rx : MP.rx; ry += MP.ry; rz = MP.rz === null ? rz : MP.rz;
    } else if (cargaT > 0) { // armando el golpe pesado: se lleva el arma atrás y tiembla cuando está lista
      const k = Math.min(1, cargaT / tCarga(a)), e = 1 - (1 - k) * (1 - k), tr = cargaLista ? Math.sin(tiempo * 70) * 0.006 : 0;
      if (PA.anim === 'vert') { rx += 0.95 * e; py += 0.12 * e; pz += 0.05 * e; }
      else if (PA.anim === 'estoc') { pz += 0.14 * e; py -= 0.02 * e; }
      else { rz -= 0.7 * e; px += 0.18 * e; ry -= 0.55 * e; py += 0.02 * e; pz += 0.06 * e; }
      px += tr; py += tr;
    }
    if (a.continuo && (disparando || autoDisparo) && estado === 'jugando') { px += (Math.random() - .5) * 0.008; py += (Math.random() - .5) * 0.008; pz -= 0.04; }
    const tz = m.userData.tz !== undefined ? m.userData.tz : (m.userData.tz = m.getObjectByName('tanza') || null);
    if (tz) { const p = swingT > 0 ? 1 - swingT / swingTot : 1; tz.scale.y = 1 + Math.sin(Math.min(1, p / 0.6) * Math.PI) * 2.5; } // la tanza de la caña se estira con el latigazo
    const cp = m.userData.cp !== undefined ? m.userData.cp : (m.userData.cp = m.getObjectByName('cadenaP') || null);
    if (cp) { const p = swingT > 0 ? 1 - swingT / swingTot : 1, w = Math.sin(Math.min(1, p / 0.7) * Math.PI); cp.rotation.x = -w * 0.5 + Math.sin(tiempo * 2.3) * 0.04; cp.rotation.z = (golpeAct.anim === 'rev' ? -1 : 1) * w * 0.7 + swayX * 2; }
    const cs = m.userData.cs !== undefined ? m.userData.cs : (m.userData.cs = m.getObjectByName('cadenaS') || null);
    if (cs) cs.position.y = (disparando || autoDisparo) && estado === 'jugando' ? (tiempo * 1.6) % 0.027 : 0; // la cadena corre
    const brillo = cargaT > 0 ? Math.min(1, cargaT / tCarga(a)) * (cargaLista ? 0.85 + Math.sin(tiempo * 20) * 0.15 : 0.6) : 0;
    if (brillo !== brilloArma) { brilloArma = brillo; brilloSkins(brillo * 0.2, brillo * 0.07, 0); }
    pz -= kick * 0.05;
  }
  if (culataT > 0) { const p = 1 - culataT / 0.5, s = Math.sin(Math.min(1, p / 0.6) * Math.PI); pz -= s * 0.16; px -= s * 0.1; rx += s * 0.5; rz -= s * 0.55; ry += s * 0.4; py += s * 0.04; }
  if (adsK > 0.001 && a.tipo === 'fuego') { // v9: apuntar con la mira: el arma sube al ojo y la mira queda en el centro
    const u = m.userData; if (u.adsY === undefined) { // altura de la línea de mira: lo más alto del arma por arriba del caño (sin la mano ni la culata)
      let my = -1; const v = new THREE.Vector3(), inv = new THREE.Matrix4(); m.updateMatrixWorld(true); inv.copy(m.matrixWorld).invert();
      m.traverse(o => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; const P = o.geometry.attributes.position, M4 = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
        for (let q = 0; q < P.count; q++) { v.fromBufferAttribute(P, q).applyMatrix4(M4); if (v.z < 0.06 && v.z > -0.9 && Math.abs(v.x) < 0.03 && v.y > my && v.y < 0.2) my = v.y; } });
      u.adsY = my > -1 ? my : 0.06; }
    const e = adsK * adsK * (3 - 2 * adsK), sc = (aspecto < 0.8 ? 0.62 : 0.8) * (u.vista ? u.vista.esc : 1);
    px += (0 - px) * e; py += (-(u.adsY * sc) - 0.024 - py) * e; pz += (-0.37 - pz) * e; ry *= 1 - e; rz *= 1 - e; rx *= 1 - 0.55 * e;
  }
  if (lanzT > 0) { const q = 1 - lanzT / LANZ_T, s = Math.sin(Math.min(1, q / 0.85) * Math.PI); py -= s * 0.22; rx -= s * 0.45; px += s * 0.06; }
  animarLanz();
  if (cambioT > 0 && !u12) { const q = cambioT / CAMBIO_T, s = Math.sin(q * Math.PI); py -= s * 0.35; rx -= s * 0.6; rz += (q > 0.5 ? 1 : -1) * s * 0.25; } // baja una, sube la otra con un giro
  const vert = aspecto < 0.8; soporte.scale.setScalar((vert ? 0.62 : 0.8) * (u12 ? u12.vista.esc : 1));
  soporte.position.set(px, py - (vert ? 0.03 : 0), pz); soporte.rotation.set(rx, ry, rz);
  vmFlashLuz.intensity = flashT > 0 ? 6 : 0;
  cuadroEstela(dt);
}

// ---------- Bucle principal con limitador de FPS ----------
let acum = 0, ultimo = performance.now();
const medidas = { cuadros: 0, msCPU: 0, t0: performance.now(), fps: 0, ms: 0 };
const cont = $('contador');
// Limitador: mide el ritmo real del rAF (lo que da la pantalla/navegador). Si el límite elegido es >= a ese ritmo,
// dibuja en TODOS los rAF; si es menor, usa un acumulador con tolerancia de medio cuadro para no perder cuadros por jitter.
let rafPrev = 0, rafDt = 16.7, limAcum = 0;
const raf = { n: 0, t0: performance.now(), max: 0, ventanas: 0, actual: 0 };
let limitado60 = false, cuadroN = 0, miraBlanco = false, camVictoria = false;
const hm = $('hitmark'), vin = $('vineta'), fd = $('flash-dano'), mira = $('mira'), rb = $('recarga-barra'), rbi = rb.firstChild;
// ---- rendimiento: anillo de tiempos por cuadro (sin crear nada) y carga adaptativa
const NPERF = 1024, perfSim = new Float32Array(NPERF), perfCPU = new Float32Array(NPERF), perfPasos = new Uint8Array(NPERF);
let perfI = 0, perfN = 0, adaptT = 0, adaptSum = 0, adaptCuadros = 0, adaptAlto = 0, adaptBajo = 0, alfaUlt = 0, rafManual = false;
// tope de pasos por cuadro (8 = 66 ms; si no da, cámara lenta). ?maxpasos=N solo para pruebas en máquinas lentas
const MAX_PASOS = Math.max(1, Math.min(30, +(/[?&]maxpasos=(\d+)/.exec(location.search) || [0, 8])[1]));
const PRESUPUESTO_ALTO = 4.0, PRESUPUESTO_BAJO = 1.5; // ms de simulación por cuadro (promedio de 1 s)
function adaptar(msSim, dtCuadro) {
  adaptSum += msSim; adaptCuadros++; adaptT += dtCuadro;
  if (adaptT < 1) return;
  const prom = adaptSum / adaptCuadros; adaptT = 0; adaptSum = 0; adaptCuadros = 0;
  if (prom > PRESUPUESTO_ALTO) { adaptBajo = 0; if (++adaptAlto >= 2 && fis.nivel < 2) { fis.nivel = fis.nivel + 1; adaptAlto = 0; } }
  else if (prom < PRESUPUESTO_BAJO) { adaptAlto = 0; if (++adaptBajo >= 4 && fis.nivel > 0) { fis.nivel = fis.nivel - 1; adaptBajo = 0; } }
  else { adaptAlto = 0; adaptBajo = 0; }
}
// dibuja los zombis vivos (y los que se hunden) en la posición interpolada; después se restaura la de la simulación
function interpolarZombis(alfa, aplicar) {
  for (let i = 0; i < zombis.length; i++) {
    const z = zombis[i]; if (!z.iOk || (z.rag && !aplicar)) continue;
    if (z.rag || (!z.vivo && !z.hundir)) continue;
    const p = z.g.position;
    if (aplicar) {
      z.spx = p.x; z.spy = p.y; z.spz = p.z; z.sry = z.g.rotation.y;
      const dx = p.x - z.ipx, dy = p.y - z.ipy, dz = p.z - z.ipz;
      if (dx * dx + dy * dy + dz * dz > 4) { z.iTmp = false; continue; } // teletransporte: no se interpola
      z.iTmp = true;
      p.set(z.ipx + dx * alfa, z.ipy + dy * alfa, z.ipz + dz * alfa);
      if (z.vivo) { let dr = z.sry - z.iry; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); z.g.rotation.y = z.iry + dr * alfa; }
      z.mOk = false;
    } else if (z.iTmp) { p.set(z.spx, z.spy, z.spz); if (z.vivo) z.g.rotation.y = z.sry; z.iTmp = false; z.mOk = false; }
  }
}
let miraS = -1, vinS = -1, fdS = -1;
function bucle(ahora) {
  requestAnimationFrame(bucle);
  if (!rafManual) cuadro(ahora, false);
}
function cuadro(ahora, sinRender) {
  const crudo = rafPrev ? ahora - rafPrev : rafDt; rafPrev = ahora;
  if (crudo > 0 && crudo < 100) rafDt += (crudo - rafDt) * 0.08;
  raf.n++;
  if (ahora - raf.t0 >= 1000) {
    raf.actual = raf.n * 1000 / (ahora - raf.t0); raf.n = 0; raf.t0 = ahora;
    if (!document.hidden) { raf.ventanas++; raf.max = Math.max(raf.max, raf.actual); }
    const quiereMas = AJ.fps === 0 || AJ.fps > 65;
    const lim = quiereMas && raf.ventanas >= 3 && raf.max <= 62 && raf.max >= 45; // ~60 fijo = tope del navegador, no falta de potencia
    if (lim !== limitado60) { limitado60 = lim; $('aviso-60').classList.toggle('oculto', !lim); }
  }
  if (AJ.fps > 0) {
    const intervalo = 1000 / AJ.fps;
    if (intervalo > rafDt * 1.08) {          // el límite es más bajo que la pantalla: saltear algunos rAF
      limAcum += crudo;
      if (limAcum < intervalo - rafDt * 0.5) return;
      limAcum -= intervalo;
      if (limAcum < -rafDt || limAcum > intervalo) limAcum = 0;
    } else limAcum = 0;                       // límite >= pantalla: se dibuja cada rAF
  }
  if (lienzo.clientWidth !== vistaW || lienzo.clientHeight !== vistaH) redimensionar();
  const c0 = performance.now();
  let dt = Math.max(0, Math.min(0.25, (ahora - ultimo) / 1000)); ultimo = ahora; // v12: nunca negativo (un rAF con sello viejo después de una tarea larga dejaba el acumulador en −4 s)
  mando.poll(dt);
  if (modoHist) hist.cuadro(dt);
  if (modoContra && estado === 'jugando') { poner('oleada', 'text', `⏱ ${Math.max(0, contraT).toFixed(1)} s · Nivel ${oleada}`); $('oleada').classList.toggle('apuro', contraT < 10); }
  if (armeriaVer) previewArmeria(ahora / 1000);
  cuadroRueda(dt, ahora / 1000);
  let pasos = 0, alfa = 1;
  if (parada > 0) { parada -= dt; acum = PASO * 0.999; } // hit-stop: el mundo se frena unos milisegundos (se ve el último paso)
  else if (estado === 'jugando' || estado === 'fin' || estado === 'inicio' || estado === 'escena') {
    const esc = ruedaK; // v12: con la rueda abierta el mundo va en cámara lenta
    if (lenta > 0) { lenta -= dt; acum += dt * esc * (lenta > 0.25 ? 0.3 : 0.3 + (0.25 - lenta) / 0.25 * 0.7); } else
    acum += dt * esc;
    while (acum >= PASO && pasos < MAX_PASOS) { simular(PASO); acum -= PASO; pasos++; }
    if (pasos === MAX_PASOS && acum >= PASO) acum = PASO * 0.999; // el aparato no da: cámara lenta en vez de congelarse
  }
  alfa = Math.min(0.999, Math.max(0, acum / PASO)); alfaUlt = alfa;
  const cSim = performance.now() - c0;
  if (estado === 'inicio') { // cámara paseando en el menú
    const t = ahora / 1000;
    aMundo(MAPA.ini + Math.sin(t * 0.05) * 30, 1 + Math.sin(t * 0.08) * 5, J.pos); J.pos.y = piso(1);
    J.yaw = Math.sin(t * 0.11) * 0.9 + 0.2; J.pitch = 0.04 + Math.sin(t * 0.07) * 0.04;
  }
  if (camVictoria && estado === 'fin') { // gira despacio hacia el sol
    const yaw = Math.atan2(-0.13, 1); let d = yaw - J.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    J.yaw += d * Math.min(1, dt * 0.8); J.pitch += (0.12 - J.pitch) * Math.min(1, dt * 0.8);
  }
  cuadroN++;
  // timers visuales
  if (ayudaMandoT > 0 || $ayM.on) { ayudaMandoT -= estado === 'jugando' ? dt : 0; const on = mandoActivo && estado === 'jugando' && ayudaMandoT > 0; if (on !== $ayM.on) { $ayM.on = on; $('ayuda-mando').classList.toggle('on', on); } }
  flashT -= dt; hitT -= dt; shake *= Math.exp(-dt * 7); if (mareoT > 0) mareoT -= dt; camGolpeP *= Math.exp(-dt * 13); camGolpeR *= Math.exp(-dt * 13); retroceso *= Math.exp(-dt * 9); flashDano = Math.max(0, flashDano - dt);
  { // v9: apuntar con la mira (zoom, mira telescópica del rifle, imán de la ayuda de puntería)
    const a = A(armaSel), quiereAds = apuntando && a.tipo === 'fuego' && recargaT <= 0 && cambioT <= 0 && culataT <= 0 && estado === 'jugando';
    adsK += ((quiereAds ? 1 : 0) - adsK) * Math.min(1, dt * (quiereAds ? 13 : 16)); if (adsK < 0.002) adsK = 0;
    if (quiereAds && !adsAntes) { sonido.apuntar(); imanAds(); } adsAntes = quiereAds;
    if (imanT > 0) { imanT -= dt; const k = Math.min(1, dt * 16); let d = imanYaw - J.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); J.yaw += d * k; J.pitch += (imanPitch - J.pitch) * k; }
    const fz = fovBase / (1 + (zoomDe(a) - 1) * adsK); if (Math.abs(fz - fovAct) > 0.005) { fovAct = fz; camera.fov = fz; camera.updateProjectionMatrix(); }
    const tele = !!TELE[a.id] && adsK > 0.82; if (tele !== teleS) { teleS = tele; $('tele').classList.toggle('on', tele); soporte.visible = !tele; }
    const ma = adsK > 0.5; if (ma !== miraAds) { miraAds = ma; mira.classList.toggle('ads', ma); }
  }
  if (mensajeT > 0) { mensajeT -= dt; if (mensajeT <= 0) $('mensaje').classList.remove('on'); }
  if (avisoT > 0) { avisoT -= dt; if (avisoT <= 0) $('aviso').style.opacity = 0; }
  if (estado === 'jugando' || estado === 'pausa' || estado === 'fin') {
    for (const f of flotantes) { if (f.t > 0) { f.t -= dt; f.d.style.opacity = Math.min(1, f.t * 2); f.d.style.transform = `translate(-50%, ${-60 - (0.9 - f.t) * 70}px)`; } else if (f.d.style.opacity !== '0') f.d.style.opacity = 0; }
    const hv = hitT > 0 ? 1 : 0; if (hm._v !== hv + hitTipo) { hm._v = hv + hitTipo; hm.style.opacity = hv; hm.className = hitTipo; }
    if (hitT > 0) hm.style.transform = `scale(${1 + Math.max(0, hitT) * (hitTipo === 'mata' ? 3 : 1.5)})`;
    const vv = Math.round(Math.max(vineta, J.vida < 30 && estado === 'jugando' ? 0.35 + Math.sin(tiempo * 5) * 0.15 : 0) * 200);
    if (vv !== vinS) { vinS = vv; vin.style.opacity = vv / 200; }
    const fv = Math.round(Math.min(1, flashDano * 2) * 100); if (fv !== fdS) { fdS = fv; fd.style.opacity = fv / 100; }
    const a = A(armaSel);
    rb.classList.toggle('on', recargaT > 0); if (recargaT > 0) rbi.style.width = ((1 - recargaT / recargaTotal) * 100).toFixed(1) + '%';
    const ms = Math.round((1 + retroceso * 4 + J.mov * 0.3 + (a.tipo === 'fuego' ? a.disp * 8 : 0)) * 200);
    if (ms !== miraS) { miraS = ms; mira.style.transform = `scale(${ms / 200})`; }
    if (cuadroN % 3 === 0 && estado === 'jugando') { // la mira se pone roja sobre un zombi
      ojoJugador(_o, _f, _r, _u); rayo(_o, _f, a.tipo === 'fuego' ? a.alcance : a.alcance + 0.5, golpes);
      const b = golpes.length > 0 && rayoObstaculos(_o, _f, golpes[0].t + 0.1).t > golpes[0].t;
      if (b !== miraBlanco) { miraBlanco = b; mira.classList.toggle('blanco', b); }
    }
    for (const ind of indicadores) { // flecha roja hacia el que te pegó
      if (ind.t <= 0) { if (ind.d.style.opacity !== '0') ind.d.style.opacity = 0; continue; }
      ind.t -= dt; const ang = Math.atan2(ind.x - J.pos.x, ind.z - J.pos.z) - Math.atan2(-Math.sin(J.yaw), -Math.cos(J.yaw));
      ind.d.style.transform = `rotate(${(-ang * 180 / Math.PI).toFixed(1)}deg)`; ind.d.style.opacity = Math.min(1, ind.t).toFixed(2);
    }
    if (avisoPisoT > 0) { avisoPisoT -= dt; avisoPiso.material.opacity = 0.3 + 0.5 * (1 - avisoPisoT / avisoPisoTot); if (avisoPisoT <= 0) avisoPiso.visible = false; }
  }
  // música: la tensión sube con la oleada y con los zombis cerca
  if (cuadroN % 20 === 0) {
    let cerca = 0; for (const z of zombis) if (z.vivo && Math.abs(z.g.position.x - J.pos.x) + Math.abs(z.g.position.z - J.pos.z) < 14) cerca++;
    musica.set(estado === 'jugando' ? Math.min(1, oleada / OLEADAS_TOTAL * 0.7 + cerca * 0.05) : 0.05, !!jefe && estado === 'jugando', estado !== 'jugando');
  }
  // cámara (interpolada entre los dos últimos pasos de física)
  let cx = J.pos.x, cy = J.pos.y, cz = J.pos.z;
  if (J.px !== undefined && (cx - J.px) ** 2 + (cz - J.pz) ** 2 < 4) { cx = J.px + (cx - J.px) * alfa; cy = J.py + (cy - J.py) * alfa; cz = J.pz + (cz - J.pz) * alfa; }
  camera.position.set(cx, cy + 1.65 - agachK * 0.6 + Math.sin(J.bob * 2) * 0.03 * J.mov, cz);
  const mar = mareoT > 0 ? Math.min(1, mareoT) * 0.06 : 0; /* v9.1: aturdido por el bombo */
  if (mvdEsc) animEscape(dt);
  if (mvdIntro) animIntro(dt);
  if (enMoto && motoM) { const my = motoM.yaw, vb = Math.min(1, Math.abs(motoM.v) / 15) * 0.006; const li = -Math.sin(motoM.inc) * 1.46; camera.position.set(cx + Math.sin(my) * 0.3 + Math.cos(my) * li, cy + 1.46 * Math.cos(motoM.inc) + Math.sin(tiempo * 37) * vb, cz + Math.cos(my) * 0.3 - Math.sin(my) * li); dibujarMoto(cx, cy, cz); } soporte.visible = !enMoto; // v14: en moto, sin arma en la mano
  if (camEscV) { camera.position.copy(camEscV.pos); camera.rotation.set(camEscV.pitch, camEscV.yaw, 0); } else
  camera.rotation.set(J.pitch + retroceso * 0.5 + camGolpeP + (Math.random() - .5) * shake * 0.05 + Math.sin(tiempo * 5.3) * mar * 0.5, J.yaw + camGolpeR * 0.4 + (Math.random() - .5) * shake * 0.05 + Math.sin(tiempo * 3.1) * mar, camGolpeR + motoRoll + (Math.random() - .5) * shake * 0.03 + Math.sin(tiempo * 4.2) * mar);
  luzJugador.intensity = flashT > 0 ? 40 : 3.5 + CLIMA.oscuro * 9; luzJugador.distance = 16 + CLIMA.oscuro * 6; // v9.1: en el apagón, linterna del celu
  if (clima.tipo || CLIMA.oscuro > 0) climaFrame(dt);
  if (OBJ.activo || marcasObjN) marcarAtacantes();
  fis.posarTodos(alfa);
  interpolarZombis(alfa, true);
  gGente.visible = modoMVD;
  if (modoMVD) { gente.update(dt * ruedaK, ahora / 1000, J.pos.x, J.pos.z, dlgN); camDialogo(dt); }
  horda.dibujar(enCamara(modoMVD ? listaDibujo() : zombis));
  interpolarZombis(alfa, false);
  gSangre.attributes.position.needsUpdate = true;
  animarArma(dt); efectosArma(dt);
  mundo.update(ahora / 1000, dt, renderer, J.pos);
  if (modoMVD) { const k = 1 - mundo.alba; scene.fog.color.lerp(_sodio, 0.42 * k); scene.background.lerp(_cieloMVD, 0.3 * k); }
  const cCPU = performance.now() - c0;
  perfSim[perfI] = cSim; perfCPU[perfI] = cCPU; perfPasos[perfI] = pasos; perfI = (perfI + 1) % NPERF; if (perfN < NPERF) perfN++;
  if (estado === 'jugando') adaptar(cSim, dt);
  fis.sangre.hornear(renderer, camera.position.x, camera.position.z); // también sin render: la cola nunca se llena
  if (sinRender) return;
  renderer.clear();
  renderer.render(scene, camera);
  const info = renderer.info.render, calls = info.calls, tris = info.triangles;
  renderer.clearDepth();
  if (((estado === 'jugando' || estado === 'pausa' || estado === 'tienda') && !camEscV) || armeriaVer) renderer.render(vmScene, vmCam);
  medidas.ultCalls = calls + (estado === 'inicio' || estado === 'fin' ? 0 : renderer.info.render.calls); medidas.ultTris = tris + renderer.info.render.triangles;
  medidas.cuadros++; medidas.msCPU += performance.now() - c0;
  if (ahora - medidas.t0 > 500) {
    medidas.fps = medidas.cuadros * 1000 / (ahora - medidas.t0); medidas.ms = medidas.msCPU / medidas.cuadros;
    if (AJ.contador) cont.textContent = `${medidas.fps.toFixed(0)} fps · ${medidas.ms.toFixed(1)} ms CPU · ${medidas.ultCalls} draws · ${(medidas.ultTris / 1000).toFixed(0)}k tris` + (limitado60 ? ' · el navegador limita a 60 (ver Ajustes)' : '');
    medidas.cuadros = 0; medidas.msCPU = 0; medidas.t0 = ahora;
  }
}

// ---------- v9: Modo Historia (integración) ----------
const MAPA_NOM = { rambla: 'Rambla Sur', puerto: 'Puerto del Buceo', pocitos: 'Pocitos', faro: 'Punta Carretas' };
function guardarHist() {
  const h = perfil.historia; h.armas = [...tiene]; h.niveles = JSON.parse(JSON.stringify(niveles)); h.pesos = pesos; h.ventajas = [...ventajas]; guardarPerfil(perfil);
}
function empezarCapitulo(c, desde = 0) {
  iniciarAudio(); setVolumen(); musica.iniciar();
  telon(() => {
    modoHist = true; modoInf = false; modoPlay = false; mapaHist = c.mapa; histCap = c; camEscV = null; hist.limpiar();
    reiniciar();
    const h = perfil.historia; niveles = JSON.parse(JSON.stringify(h.niveles || {})); pesos = h.pesos || 0; ventajas = new Set(h.ventajas || []);
    if (ventajas.has('aguante')) { J.vidaMax = 125; J.vida = 125; }
    for (const a0 of ARMAS) if (a0.tipo === 'fuego') { const a = A(a0.id); cargador[a.id] = cargMax(a); reserva[a.id] = resMax(a) === Infinity ? Infinity : Math.round(resMax(a) * 0.6); }
    armaSel = ''; elegirArma([...tiene].find(i => A(i).tipo === 'fuego') || 'pistola', true); armarBarra();
    aMundo(c.ini[0], c.ini[1], J.pos); J.pos.y = piso(c.ini[1]); J.px = J.pos.x; J.pz = J.pos.z;
    estado = 'jugando'; PANTALLAS.forEach(ocultar); capaJuego(true); $('jefe').classList.add('oculto'); $('fin').classList.remove('victoria');
    musica.pausa(false); musica.set(0.4, false, true);
    if (!movil) pedirLock();
    hist.empezar(c, desde); hud();
  });
}
let histCheck = 0, estadoFinHist = '';
function falloHist(motivo, pasoF) {
  histCheck = pasoF ?? Math.max(0, hist.pasoN); const retoma = histCheck > 0 && histCap.pasos[histCheck] && histCap.pasos[histCheck].t !== 'escena';
  estado = 'fin'; disparando = false; autoDisparo = false; hist.limpiar(); camEscV = null;
  if (document.pointerLockElement) document.exitPointerLock();
  estadoFinHist = 'fallo'; $('fin').classList.remove('victoria'); $('fin-titulo').textContent = 'Capítulo perdido';
  $('fin-sub').innerHTML = `${motivo}. <b>Capítulo ${histCap.id}: ${histCap.titulo}</b>. Lo que compraste en el almacén se guarda.${retoma ? ' <br>Retomás desde el último objetivo.' : ''}`;
  $('fin-stats').innerHTML = [[bajas, 'zombis'], [S.cabezas, 'a la cabeza'], [Math.round(S.recibido), 'daño recibido']].map(([b, t]) => `<div><b>${b}</b><small>${t}</small></div>`).join('');
  $('fin-logros').innerHTML = ''; $('b-otra').textContent = 'Reintentar capítulo';
  $('jefe').classList.add('oculto'); musica.set(0, false, true);
  setTimeout(() => { mostrar('fin'); capaJuego(false); }, 1400);
}
function capituloListo(c) {
  estadoFinHist = 'ok';
  const h = perfil.historia;
  for (const id of c.premio) tiene.add(id);
  pesos += c.pesos; if (!h.completados.includes(c.id)) h.completados.push(c.id);
  h.cap = Math.max(h.cap, Math.min(CAPITULOS.length, c.id + 1)); if (c.final) h.terminada = true;
  for (const id of c.premio) if (!perfil.armasCamp.includes(id)) perfil.armasCamp.push(id); // quedan para el Infinito también
  guardarHist();
  estado = 'fin'; disparando = false; autoDisparo = false; if (document.pointerLockElement) document.exitPointerLock();
  capaJuego(false); $('jefe').classList.add('oculto');
  const seg = Math.round((performance.now() - S.inicio) / 1000);
  $('cap-titulo').textContent = c.final ? 'FIN · Se terminó la noche' : `Capítulo ${c.id} superado`;
  $('cap-sub').innerHTML = c.final ? 'Montevideo sobrevivió. El Tano, La Negra, Don Washington y la doctora también. Y vos, bo.<br><small>Rambla: Zona Cero v9 · hecho a mano en Montevideo</small>' : `<b>${c.titulo}</b> · ${MAPA_NOM[c.mapa]}`;
  $('cap-premios').innerHTML = c.premio.map(id => { const a = BASE(id); return `<div class="premio"><small>Nueva arma</small><b>${a.nombre}</b><span>${a.desc || ''}</span></div>`; }).join('') + (c.pesos ? `<div class="premio plata"><small>Premio</small><b>+$${c.pesos}</b><span>para el almacén</span></div>` : '');
  $('cap-stats').innerHTML = [[bajas, 'zombis'], [S.cabezas, 'a la cabeza'], [`${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}`, 'tiempo']].map(([b, t]) => `<div><b>${b}</b><small>${t}</small></div>`).join('');
  $('b-cap-seguir').textContent = c.final ? 'Volver al menú' : 'Almacén y seguir »'; $('b-cap-menu').classList.toggle('oculto', !!c.final);
  sonido.victoria(); mundo.fuegos(c.final ? 8 : 3);
  setTimeout(() => mostrar('capitulo'), 600);
}
clic('b-cap-seguir', () => { if (histCap && histCap.final) { aMenu(); return; } abrirTienda(); });
clic('b-cap-menu', aMenu);
function pintarHistoria() {
  const h = perfil.historia, L = $('hist-caps'); L.innerHTML = '';
  for (const c of CAPITULOS) {
    const hecho = h.completados.includes(c.id), libre = c.id <= h.cap, b = document.createElement('button');
    b.className = 'cap' + (hecho ? ' hecho' : '') + (c.id === h.cap && !h.terminada ? ' sig' : ''); b.disabled = !libre;
    b.innerHTML = `<i>${c.id}</i><b>${libre ? c.titulo : '???'}</b><small>${libre ? MAPA_NOM[c.mapa] : 'Bloqueado'}${hecho ? ' · ✓' : ''}</small>`;
    b.addEventListener('click', () => { sonido.clic(); empezarCapitulo(c); });
    L.appendChild(b);
  }
  const sig = CAPITULOS[Math.min(CAPITULOS.length, h.cap) - 1];
  $('b-hist-seguir').textContent = h.terminada ? 'Jugar el final otra vez' : h.completados.length ? `Continuar · Cap. ${sig.id}` : 'Empezar la historia';
  $('hist-armas').textContent = `Mochila: ${h.armas.map(id => BASE(id) ? BASE(id).nombre : id).join(', ')} · $${h.pesos || 0}`;
}
clic('b-historia', () => { volverA = 'inicio'; pintarHistoria(); mostrar('historia'); });
clic('b-hist-seguir', () => { const h = perfil.historia; empezarCapitulo(CAPITULOS[Math.min(CAPITULOS.length, h.cap) - 1]); });
$('hist-usar').addEventListener('click', e => { e.stopPropagation(); interactuar(); });
$('hist-usar').addEventListener('touchstart', e => { e.stopPropagation(); e.preventDefault(); interactuar(); }, { passive: false });
$('dialogo').addEventListener('click', e => { e.stopPropagation(); hist.seguirDialogo(); });
$('dialogo').addEventListener('touchstart', e => { e.stopPropagation(); e.preventDefault(); hist.seguirDialogo(); }, { passive: false });
$('dlg-saltar').addEventListener('click', e => { e.stopPropagation(); hist.saltarEscena(); });
$('dlg-saltar').addEventListener('touchstart', e => { e.stopPropagation(); e.preventDefault(); hist.saltarEscena(); }, { passive: false });
hist = crearHistoria({
  scene, OBJ, aMundo, piso, libre, muestra: i => muestras[Math.max(0, Math.min(NM, Math.round(i)))], J,
  zombis: () => zombis, vivos: () => { let v = 0; for (const z of zombis) v += z.vivo; return v; }, quedan: () => { let v = porSalir; for (const z of zombis) v += z.vivo; return v; }, maxZ: () => CAL[AJ.calidad].maxZ,
  oleada: n => { oleada = n; }, cola: n => { porSalir = n; spawnT = 0.4; },
  spawnHist(alObj) { const z = spawn(); if (z) { z.alObj = !!alObj; z.alerta = 9; } return z; },
  jefe: tipo => spawnJefe(tipo), jefeZ: () => jefe,

  avisoHist: t => aviso(t), distJ: z => Math.hypot(z.g.position.x - J.pos.x, z.g.position.z - J.pos.z),
  acercarTodos() { for (const z of zombis) if (z.vivo && !z.T.jefe) { z.alerta = 9; z.alObj = false; if (Math.hypot(z.g.position.x - J.pos.x, z.g.position.z - J.pos.z) > 14) ubicar(z, true); } },
  acercarJefe(z) { ubicar(z, true); z.sube = false; },
  limpiarHorda(todos) { for (const z of zombis) if (z.vivo && !z.T.jefe && (todos || z.alObj)) { z.vida = 0; _d.set(Math.random() - .5, 0, Math.random() - .5).normalize(); matar(z, false, _d, false, 'bate', false, 1); } porSalir = 0; },
  mensaje, aviso, sonido: n => sonido[n] && sonido[n](), llama: (x, y, z) => ef.llama(x, y, z),
  estado: e => { estado = e; if (e !== 'jugando') { disparando = false; apuntando = false; } }, capa: si => capaJuego(si), reanudar: () => { acum = 0; resumeIgnore = performance.now() + 200; },
  camEsc: c => { camEscV = c ? { pos: (camEscV && camEscV.pos || new THREE.Vector3()).copy(c.pos), yaw: c.yaw, pitch: c.pitch } : null; },
  interactuar: fn => { interactuarFn = fn; }, tecla: () => mandoActivo ? glifo(BT.A) : movil ? '👆' : '<kbd>E</kbd>',
  autoDialogo: () => true, amanecer: () => { mundo.setAlba(1); camVictoria = false; },
  fallo: falloHist, capituloListo
});
ganchoDialogo = { en: () => !!hist.escena, seguir: () => hist.seguirDialogo(), saltar: () => hist.saltarEscena() };

// ---------- v9.1: desafíos del día (3 por día, iguales para todos: salen de la fecha) ----------
const DESAFIOS = [
  { id: 'molotov', txt: 'Quemá 8 zombis con molotov', n: 8 }, { id: 'petardo', txt: 'Aturdí 15 zombis con petardos', n: 15 },
  { id: 'cabeza', txt: 'Bajá 40 de un tiro en la cabeza', n: 40 }, { id: 'melee', txt: 'Bajá 30 cuerpo a cuerpo', n: 30 },
  { id: 'murga', txt: 'Callá a 6 murguistas', n: 6 }, { id: 'surf', txt: 'Bajá a 6 surfistas de la Brava', n: 6 },
  { id: 'hinchada', txt: 'Vaciá 3 hinchadas enteras', n: 3 }, { id: 'jefe', txt: 'Derrotá a 2 jefes', n: 2 },
  { id: 'perro', txt: 'Que Cimarrón baje a 8', n: 8 }, { id: 'oleadas', txt: 'Superá 6 oleadas', n: 6 },
  { id: 'evento', txt: 'Sobreviví a un evento de oleada', n: 1 }, { id: 'vallas', txt: 'Poné 4 vallas de obra', n: 4 }
];
let _hoyF = '', _hoyT = -1e9; const hoy = () => { const n = performance.now(); if (n - _hoyT > 30000) { _hoyT = n; _hoyF = new Date().toLocaleDateString('sv'); } return _hoyF; }; // cacheado: se llama en cada baja
// los tests automáticos viejos (webdriver) no reciben eventos al azar, salvo ?eventos; los nuevos los fuerzan con __rz.forzarEvento
const EV_AUTO = !navigator.webdriver || /[?&]eventos/.test(location.search);
let cacheDes = null, cacheF = '';
function desafiosHoy() {
  const f = hoy(); if (f === cacheF) return cacheDes; let h = 2166136261; for (const c of f) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const L = DESAFIOS.slice(), out = []; for (let k = 0; k < 3; k++) { h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; out.push(L.splice(h % L.length, 1)[0]); }
  cacheF = f; return (cacheDes = out);
}
function estadoDiario() {
  const D = perfil.diario || (perfil.diario = { fecha: '', prog: {}, hechos: [], dias: 0 });
  if (D.fecha !== hoy()) { D.fecha = hoy(); D.prog = {}; D.hechos = []; }
  return D;
}
function diario(id, n = 1) {
  if (modoPlay || modoHist) return;
  const L = desafiosHoy(); let d = null; for (let i = 0; i < 3; i++) if (L[i].id === id) d = L[i]; if (!d) return;
  const D = estadoDiario(); if (D.hechos.includes(id)) return;
  D.prog[id] = (D.prog[id] || 0) + n;
  if (D.prog[id] >= d.n) {
    D.hechos.push(id); pesos += 100; hud(); sonido.oleada(); aviso('✔ Desafío del día: ' + d.txt + ' · +$100');
    if (L.every(x => D.hechos.includes(x.id))) { D.dias = (D.dias || 0) + 1; logro('diario'); if (D.dias >= 3) logro('diario3'); }
    guardarPerfil(perfil);
  }
}
function pintarDiario() {
  const el = $('diario'); if (!el) return; const D = estadoDiario();
  el.innerHTML = `<b>Desafíos del día</b>${desafiosHoy().map(d => { const h = D.hechos.includes(d.id), p = Math.min(d.n, D.prog[d.id] || 0); return `<span class="${h ? 'hecho' : ''}">${h ? '✔' : '◻'} ${d.txt} <i>${p}/${d.n}</i></span>`; }).join('')}${D.dias ? `<small>Días cumplidos: ${D.dias}</small>` : ''}`;
}

// ---------- v9.1: tu pinta (lo que se ve de vos: manga y mano) ----------
const PINTAS = [
  { id: 'rambla', nombre: 'Campera de la rambla', c: 0x3a4a6a },
  { id: 'celeste', nombre: 'La Celeste', c: 0x5aa8e0 },
  { id: 'manya', nombre: 'Aurinegra', c: 0xe0b818, req: 'anzuelo', reqTxt: 'Derrotá a El Anzuelo' },
  { id: 'bolso', nombre: 'Tricolor', c: 0xeeeeee, req: 'patovica', reqTxt: 'Derrotá a El Patovica' },
  { id: 'murguero', nombre: 'Murguero', c: 0x6a1a8a, piel: 0xe6e2d8, req: 'cuidacoches', reqTxt: 'Derrotá al Cuidacoches' },
  { id: 'surfer', nombre: 'Neoprene de la Brava', c: 0x14181c, req: 'climas', reqTxt: 'Sobreviví a los 3 eventos de oleada' },
  { id: 'guardavidas', nombre: 'Guardavidas', c: 0xd02a20, req: 'muralla', reqTxt: 'Tené 5 vallas paradas' },
  { id: 'ute', nombre: 'Operario de UTE', c: 0xff7a10, req: 'apagon', reqTxt: 'Sobreviví a un apagón' },
  { id: 'artigas', nombre: 'Blandengue de Artigas', c: 0x1a3a8a, req: 'diario3', reqTxt: 'Cumplí los desafíos del día 3 días' }
];
const PIELES = [0xe8b896, 0xc89270, 0x9a6448, 0x6a4030];
const pintaLibre = p => !p.req || !!(perfil.logros && perfil.logros[p.req]);
function aplicarPinta() {
  const P = perfil.pinta || (perfil.pinta = { ropa: 'rambla', piel: 1 }), p = PINTAS.find(x => x.id === P.ropa && pintaLibre(x)) || PINTAS[0];
  MATS_MANO[1].color.setHex(p.c); MATS_MANO[0].color.setHex(p.piel || PIELES[P.piel] || PIELES[1]);
}
function pintarPinta() {
  let G = $('arm-pinta'); if (!G) { G = document.createElement('div'); G.id = 'arm-pinta'; $('arm-skins').after(G); }
  const P = perfil.pinta || (perfil.pinta = { ropa: 'rambla', piel: 1 });
  G.innerHTML = `<h3>Tu pinta</h3><div class="pinta-fila">${PINTAS.map(p => { const l = pintaLibre(p); return `<button class="arm-skin pinta${p.id === P.ropa ? ' sel' : ''}${l ? '' : ' bloq'}" data-p="${p.id}" ${l ? '' : 'disabled'}><span class="muestra" style="background:#${p.c.toString(16).padStart(6, '0')}"></span><b>${p.nombre}</b><small>${l ? 'Manga y mano' : '🔒 ' + p.reqTxt}</small></button>`; }).join('')}</div>
    <div class="pinta-piel">Piel: ${PIELES.map((c, i) => `<button class="piel${i === P.piel ? ' sel' : ''}" data-piel="${i}" style="background:#${c.toString(16).padStart(6, '0')}" aria-label="Tono ${i + 1}"></button>`).join('')}</div>`;
  G.querySelectorAll('[data-p]').forEach(b => b.addEventListener('click', () => { sonido.clic(); P.ropa = b.dataset.p; guardarPerfil(perfil); aplicarPinta(); pintarPinta(); }));
  G.querySelectorAll('[data-piel]').forEach(b => b.addEventListener('click', () => { sonido.clic(); P.piel = +b.dataset.piel; guardarPerfil(perfil); aplicarPinta(); pintarPinta(); }));
}

// ---------- v9.1: vallas de obra (se compran entre oleadas y se ponen donde quieras) ----------
let vallasN = 0, vallasVivas = 0;
const vallas = (() => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 16; const x = c.getContext('2d');
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f4f1ea' : '#ff6a10'; x.beginPath(); x.moveTo(i * 8 - 4, 16); x.lineTo(i * 8 + 4, 0); x.lineTo(i * 8 + 12, 0); x.lineTo(i * 8 + 4, 16); x.fill(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const mT = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }), mP = new THREE.MeshStandardMaterial({ color: 0x8a8f96, roughness: 0.6, metalness: 0.4 });
  const gT = new THREE.BoxGeometry(2.4, 0.24, 0.05), gP = new THREE.BoxGeometry(0.06, 1.05, 0.06);
  return Array.from({ length: 5 }, () => {
    const g = new THREE.Group();
    for (const y of [0.85, 0.45]) { const t = new THREE.Mesh(gT, mT); t.position.y = y; g.add(t); }
    for (const sx of [-1.1, 1.1]) for (const sz of [-1, 1]) { const p = new THREE.Mesh(gP, mP); p.position.set(sx, 0.5, sz * 0.14); p.rotation.x = sz * 0.28; g.add(p); }
    g.visible = false; scene.add(g);
    return { g, x: 0, z: 0, r: 0.95, vida: 0, max: 1, golpeT: 0 };
  });
})();
function ponerValla() {
  if (estado !== 'jugando') return;
  if (!vallasN) { aviso('No tenés vallas: comprá en el almacén'); return; }
  const b = vallas.find(v => v.vida <= 0); if (!b) { aviso('Ya tenés 5 vallas paradas'); return; }
  const fx = -Math.sin(J.yaw), fz = -Math.cos(J.yaw), x = J.pos.x + fx * 2.2, z = J.pos.z + fz * 2.2;
  if (!libre(x, z, 0.6) || vallas.some(v => v.vida > 0 && (v.x - x) ** 2 + (v.z - z) ** 2 < 1.2)) { aviso('Ahí no entra la valla'); return; }
  diario('vallas'); vallasN--; b.x = x; b.z = z; b.ux = Math.cos(J.yaw); b.uz = -Math.sin(J.yaw); b.max = b.vida = 260 + oleada * 18; b.g.position.set(x, piso(local(x, z, _l).d), z); b.g.rotation.set(0, J.yaw, 0); b.g.visible = true;
  vallasVivas = vallas.filter(v => v.vida > 0).length; sonido.chapa(); hudLanz();
  if (vallasVivas >= 5) logro('muralla');
}
function chocarValla(z, p, T, dt) {
  const rz = T.jefe ? 0.3 * z.esc : 0.3;
  for (const b of vallas) {
    if (b.vida <= 0) continue;
    const t = Math.max(-1.1, Math.min(1.1, (p.x - b.x) * b.ux + (p.z - b.z) * b.uz)), cx = b.x + b.ux * t, cz = b.z + b.uz * t; // cápsula a lo largo de la valla
    const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz, rr = 0.32 + rz;
    if (d2 >= rr * rr) continue;
    const d = Math.sqrt(d2) || 1; p.x = cx + dx / d * rr; p.z = cz + dz / d * rr;
    if (estado !== 'jugando') continue;
    b.vida -= (T.jefe ? 400 : T.dano * 1.1) * dt; if (z.ataque <= 0 && Math.random() < dt * 2) z.ataque = 0.4;
    if ((b.golpeT -= dt) <= 0) { b.golpeT = 0.5; sonido.golpe(); b.g.rotation.z = (1 - b.vida / b.max) * 0.25 * (Math.random() < 0.5 ? -1 : 1); }
    if (b.vida <= 0) { b.g.visible = false; vallasVivas--; sonido.chapa(); ef.impacto(_p.set(b.x, b.g.position.y + 0.6, b.z), dx / d, dz / d, true); if ((b.x - J.pos.x) ** 2 + (b.z - J.pos.z) ** 2 < 400) aviso('¡Rompieron una valla!'); }
  }
}

// ---------- v9.1: Cimarrón, el perro compañero ----------
const perro = (() => {
  const g = new THREE.Group(), mP = new THREE.MeshStandardMaterial({ color: 0x8a5a30, roughness: 0.9 }), mO = new THREE.MeshStandardMaterial({ color: 0x241a12, roughness: 0.9 }), mC = new THREE.MeshStandardMaterial({ color: 0x6ab4e8, roughness: 0.6 });
  const caja = (w, h, d, m, x, y, z, padre = g) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); padre.add(o); return o; };
  const cuerpo = new THREE.Group(); cuerpo.position.y = 0.52; g.add(cuerpo);
  caja(0.34, 0.3, 0.78, mP, 0, 0, 0, cuerpo); caja(0.3, 0.12, 0.5, mO, 0, 0.13, -0.05, cuerpo); // lomo atigrado
  const cab = new THREE.Group(); cab.position.set(0, 0.2, 0.46); cuerpo.add(cab);
  caja(0.28, 0.26, 0.28, mP, 0, 0, 0, cab); caja(0.18, 0.14, 0.2, mO, 0, -0.04, 0.2, cab); caja(0.07, 0.12, 0.05, mO, -0.1, 0.17, -0.04, cab); caja(0.07, 0.12, 0.05, mO, 0.1, 0.17, -0.04, cab);
  caja(0.3, 0.06, 0.1, mC, 0, -0.12, -0.12, cab); // collar celeste
  const cola = caja(0.06, 0.06, 0.32, mO, 0, 0.12, -0.5, cuerpo); cola.rotation.x = 0.7;
  const patas = [[-0.12, 0.28], [0.12, 0.28], [-0.12, -0.28], [0.12, -0.28]].map(([x, z]) => { const p = new THREE.Group(); p.position.set(x, 0.42, z); g.add(p); caja(0.09, 0.4, 0.09, mP, 0, -0.2, 0, p); return p; });
  g.visible = false; g.scale.setScalar(1.1); scene.add(g);
  return { g, cuerpo, cab, cola, patas, activo: false, obj: null, buscaT: 0, mordT: 0, ladraT: 0, fase: 0, vel: 0, bajas: 0, x: 0, z: 0, y: 0, yaw: 0 };
})();
const marcas = Array.from({ length: 6 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilloTex('rgba(110,190,255,1)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.set(0.5, 0.5, 1); s.visible = false; scene.add(s); return s; });
function soltarPerro() {
  perro.activo = true; perro.g.visible = true; perro.obj = null; perro.x = J.pos.x - Math.sin(J.yaw) * 1.5; perro.z = J.pos.z - Math.cos(J.yaw) * 1.5; perro.y = J.pos.y;
  sonido.ladrido(); aviso('¡Cimarrón se suma! Te cuida la espalda');
}
function simPerro(dt) {
  const P = perro, o = P.obj;
  if (o && (!o.vivo || (o.g.position.x - J.pos.x) ** 2 + (o.g.position.z - J.pos.z) ** 2 > 400)) P.obj = null;
  if ((P.buscaT -= dt) <= 0 && estado === 'jugando') { // el más cercano a vos (te protege), hasta 14 m
    P.buscaT = 0.3; let mejor = null, md = 196;
    for (const z of zombis) { if (!z.vivo || z.sube) continue; const d = (z.g.position.x - J.pos.x) ** 2 + (z.g.position.z - J.pos.z) ** 2 + (z.T.jefe ? 30 : 0); if (d < md) { md = d; mejor = z; } }
    if (mejor && mejor !== P.obj) { if (!P.obj && P.ladraT <= 0) { sonido.ladrido(); P.ladraT = 4; } P.obj = mejor; }
  }
  P.ladraT -= dt; P.mordT -= dt;
  let tx, tz, ty, vmax;
  if (P.obj) { const p = P.obj.g.position; tx = p.x; tz = p.z; ty = p.y; vmax = 8.5; }
  else { const a = J.yaw + 2.4; tx = J.pos.x + Math.sin(a) * 1.8; tz = J.pos.z + Math.cos(a) * 1.8; ty = J.pos.y; vmax = 3 + (J.mov || 0) * 6.5; }
  const dx = tx - P.x, dz = tz - P.z, d = Math.hypot(dx, dz), alcance = P.obj ? 0.9 + 0.35 * (P.obj.esc || 1) : 0.35;
  if (d > 30) { P.x = J.pos.x; P.z = J.pos.z; } // se quedó lejos (teleport de mapa, caída): vuelve al lado
  const quiere = d > alcance ? Math.min(vmax, d * 4) : 0;
  P.vel += (quiere - P.vel) * Math.min(1, dt * 8);
  if (d > 0.01) {
    const nx = P.x + dx / d * P.vel * dt, nz = P.z + dz / d * P.vel * dt;
    if (libre(nx, nz, 0.3)) { P.x = nx; P.z = nz; } else if (libre(nx, P.z, 0.3)) P.x = nx; else if (libre(P.x, nz, 0.3)) P.z = nz;
    let dy = Math.atan2(dx, dz) - P.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); P.yaw += dy * Math.min(1, dt * 10);
  }
  P.y += (ty - P.y) * Math.min(1, dt * 10);
  if (P.obj && d <= alcance + 0.25 && P.mordT <= 0 && estado === 'jugando') { // mordida: frena, marca y lastima
    const z = P.obj; P.mordT = 0.75; sonido.mordida();
    _d.set(dx / (d || 1), 0, dz / (d || 1));
    if (!z.T.jefe) z.aturdido = Math.max(z.aturdido, 0.45);
    z.marcaT = tiempo + 5;
    herir(z, (14 + oleada * 1.2) * (z.T.jefe ? 0.6 : 1), false, _d, 0.4, true, 'perro', 2);
    ef.impacto(_p.set(z.g.position.x, z.g.position.y + 0.5, z.g.position.z), -_d.x, -_d.z, false);
    if (!z.vivo) P.obj = null;
  }
  // pose: trote, mordisco y cola
  P.fase += dt * (4 + P.vel * 2.2); const s = Math.sin(P.fase), mov = Math.min(1, P.vel / 3);
  P.g.position.set(P.x, P.y, P.z); P.g.rotation.y = P.yaw;
  P.patas[0].rotation.x = P.patas[3].rotation.x = s * 0.8 * mov; P.patas[1].rotation.x = P.patas[2].rotation.x = -s * 0.8 * mov;
  P.cuerpo.position.y = 0.52 + Math.abs(Math.cos(P.fase)) * 0.06 * mov; P.cuerpo.rotation.x = P.mordT > 0.5 ? 0.25 : 0;
  P.cab.rotation.x = P.mordT > 0.55 ? -0.5 : Math.sin(tiempo * 2) * 0.05; P.cola.rotation.y = Math.sin(tiempo * (P.obj ? 9 : 14)) * 0.6;
  // marcas sobre los marcados
  let k = 0; for (const z of zombis) { if (k >= marcas.length) break; if (z.vivo && z.marcaT > tiempo) { const m = marcas[k++]; m.visible = true; m.position.set(z.g.position.x, z.g.position.y + 2.15 * (z.esc || 1), z.g.position.z); m.material.opacity = Math.min(1, (z.marcaT - tiempo) * 0.8) * (0.7 + 0.3 * Math.sin(tiempo * 8)); } }
  for (; k < marcas.length; k++) marcas[k].visible = false;
}

// v9.1: los que le están pegando al objetivo (ómnibus, parrilla, camioneta…) llevan una flecha roja arriba para sacárselos de encima
let marcasObjN = 0;
const marcasObj = Array.from({ length: 8 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilloTex('rgba(255,50,30,1)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, depthTest: false })); s.scale.set(0.9, 0.9, 1); s.renderOrder = 20; s.visible = false; scene.add(s); return s; });
function marcarAtacantes() {
  let k = 0;
  if (OBJ.activo) for (const z of zombis) { if (k >= marcasObj.length) break; if (z.vivo && z.atacaObj) { const m = marcasObj[k++]; m.visible = true; m.position.set(z.g.position.x, z.g.position.y + 2.3 * (z.esc || 1), z.g.position.z); m.material.opacity = 0.75 + 0.25 * Math.sin(tiempo * 10); } }
  for (marcasObjN = k; k < marcasObj.length; k++) marcasObj[k].visible = false;
}

// ---------- v9.1: eventos de oleada (apagón, temporal, carnaval zombi) ----------
function iniciarEventoOla(conJefe) {
  if (modoHist || modoPlay || oleada < 2 || (!modoInf && oleada >= OLEADAS_TOTAL)) return false;
  let t = forzarEvento; forzarEvento = null;
  if (!t) { if (EV_AUTO === false || Math.random() > (modoInf ? 0.3 : 0.33)) return false; const L = Object.keys(EVENTOS_OLA).filter(k => k !== ultEvento); t = L[Math.random() * L.length | 0]; }
  eventoOla = ultEvento = t; clima.set(t, J.pos); climaT = 0;
  const e = EVENTOS_OLA[t];
  if (t === 'temporal') scene.fog.density = Math.max(MAPA.atmo.densidad, 0.0105);
  if (conJefe) { aviso(e.nombre + ' · ' + e.sub); return true; } // con jefe: la presentación del jefe manda
  mensaje(e.nombre, 'Oleada ' + oleada + ' · ' + e.sub, true);
  if (t === 'apagon') sonido.apagon(); else if (t === 'temporal') sonido.trueno(); else sonido.murga();
  sonido.oleada();
  return true;
}
function terminarEventoOla(sobrevivio) {
  const t = eventoOla; eventoOla = null; clima.set(null, J.pos);
  scene.fog.density = modoInf && eventoInfAct === 'niebla' ? 0.012 : MAPA.atmo.densidad;
  if (!sobrevivio || !t) return;
  if (t === 'apagon') logro('apagon'); diario('evento');
  const v = perfil.climas || (perfil.climas = []); if (!v.includes(t)) { v.push(t); guardarPerfil(perfil); }
  if (Object.keys(EVENTOS_OLA).every(k => v.includes(k))) logro('climas');
}
function climaFrame(dt) {
  if (clima.update(dt, tiempo, camera.position) === 'trueno') sonido.trueno();
  if (!eventoOla || estado !== 'jugando') return;
  if ((climaT -= dt) <= 0) {
    if (eventoOla === 'temporal') { sonido.lluvia(); climaT = 1.1; }
    else if (eventoOla === 'carnaval') { sonido.murga(); if (Math.random() < 0.5) setTimeout(() => sonido.bombo(), 400); climaT = 6 + Math.random() * 3; }
    else climaT = 99;
  }
}

// ---------- v9.1: zombis nuevos (murguista, surfista, hinchada) ----------
function vestirNuevo(z) { // el arte sortea la ropa; acá se fuerza lo que identifica a cada tipo nuevo
  const F = z.f, r = Math.random;
  if (!z.T.jefe) { // v9.1: algunos ya vienen rotos de la calle (costillas, tripa, ojo colgando, tajos) y con la ropa en jirones
    const g = GM(); F.faldon = !!z.faldonOk;
    if (r() < 0.2 * g) F.hT1 = true; if (r() < 0.14 * g) F.hT2 = true; if (r() < 0.14 * g) F.hT3 = true; if (r() < 0.12 * g) F.ojoCol = true;
    if (r() < 0.1 * g) F['hP' + (r() < 0.5 ? 0 : 1)] = true; if (r() < 0.1 * g) F['hB' + (r() < 0.5 ? 0 : 1)] = true;
  }
  if (z.tipo === 'murguista') { F.murga = true; F.tambor = true; F.gorra = F.pena = F.nac = F.bufanda = F.mochila = F.termo = F.chaleco = F.corbata = false; z.cPiel.setHex(0xe0dcd0); z.pelo.scale.setScalar(0.001); z.cAcc1.setHex([0xf0c020, 0x30c0a0, 0xe04080, 0xff7a20][r() * 4 | 0]); z.cAcc2.setHex([0x6a1a8a, 0x1a8a9a, 0xb01a1a][r() * 3 | 0]); z.cRemera.setHex(0x2a1a4a); z.cRasgon.copy(z.cRemera).multiplyScalar(0.45); }
  else if (z.tipo === 'surfista') { F.gorra = F.pena = F.nac = F.bufanda = F.mochila = F.termo = F.chaleco = F.corbata = false; F.lentes = r() < 0.35; z.cRemera.setHex(0x14181c); z.cPant.setHex(0x14181c); z.cRasgon.copy(z.cRemera).multiplyScalar(0.6); z.cAcc1.setHex(0x20b0c0); }
  else if (z.tipo === 'hincha') {
    const pe = z.hinchaDe !== 'nac'; F.pena = pe; F.nac = !pe; F.bufanda = true; F.corbata = F.chaleco = F.mochila = false; F.barra = pe && z.lider; F.gorra = !F.barra && r() < 0.3; if (F.gorra || F.barra) z.pelo.scale.setScalar(0.001);
    z.cRemera.setHex(pe ? 0xe0b818 : 0xe6e6ea); z.cAcc1.setHex(pe ? 0x121212 : 0x1a3a9a); z.cRasgon.copy(z.cRemera).multiplyScalar(0.45);
  }
}
function hinchada(lider) { // la hinchada sale en bloque: el que trae la bandera y tres más, todos del mismo cuadro
  const g = { vivos: 1, furiaT: 0, t0: 0 }, eq = Math.random() < 0.55 ? 'pena' : 'nac';
  lider.grupo = g; lider.lider = true; lider.hinchaDe = eq; vestirNuevo(lider);
  let vivos = 0; for (const o of zombis) vivos += o.vivo; const n = Math.max(0, Math.min(3, CAL[AJ.calidad].maxZ + 4 - vivos));
  armandoHinchada = true;
  for (let k = 0; k < n; k++) {
    const o = spawn('hincha', false); if (!o) break;
    const a = k / 3 * 6.28, x = lider.g.position.x + Math.cos(a) * 1.4, q = lider.g.position.z + Math.sin(a) * 1.4;
    if (libre(x, q, 0.5)) { o.g.position.set(x, lider.g.position.y, q); o.sube = lider.sube; }
    o.grupo = g; o.hinchaDe = eq; vestirNuevo(o); g.vivos++;
  }
  armandoHinchada = false;
}
function bomboMurga(z, p) {
  sonido.bombo(); z.ataque = 0.35; ef.golpeSuelo(p, 2.2);
  let aj = Math.atan2(J.pos.z - p.z, J.pos.x - p.x); if (aj < 0) aj += Math.PI * 2;
  const o = jfx.onda(p.x, p.y, p.z, [(aj + 1.2 + Math.random() * 2) % (Math.PI * 2), 9, 9], 9, 10, 6, 0.6, 0xc050ff); o.murga = true;
  for (const w of zombis) if (w.vivo && !w.T.jefe && w !== z && (w.g.position.x - p.x) ** 2 + (w.g.position.z - p.z) ** 2 < 100) w.ritmoT = tiempo + 3;
  oir(p.x, p.z, 25);
}

// ---------- v9.1: lanzables (molotov de grappa y petardos de fin de año) ----------
const lanzMano = new THREE.Group(); // la mano izquierda con la botella o la ristra, que entra, se arma y sale tirada
{
  const piel = MATS_MANO[0], puno = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.085, 0.09), piel); lanzMano.add(puno);
  const bot = new THREE.Group(); bot.name = 'molotov';
  bot.add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.043, 0.15, 10), new THREE.MeshStandardMaterial({ color: 0x6a9a44, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.85 })));
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.03, 0.08, 8), new THREE.MeshStandardMaterial({ color: 0x6a9a44, roughness: 0.12 })); c.position.y = 0.11; bot.add(c); }
  { const t = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.012), new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 1 })); t.position.set(0, 0.17, 0); t.rotation.z = 0.3; bot.add(t); }
  { const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilloTex('rgba(255,150,40,1)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); fl.scale.setScalar(0.09); fl.position.y = 0.21; fl.name = 'llama'; bot.add(fl); }
  bot.position.set(0, 0.07, 0); lanzMano.add(bot);
  const ris = new THREE.Group(); ris.name = 'petardo'; const roj = new THREE.MeshStandardMaterial({ color: 0xd8202a, roughness: 0.6 });
  for (let k = 0; k < 5; k++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.07, 6), roj); p.position.set((k - 2) * 0.022, 0.06 + Math.abs(k - 2) * -0.008, 0); p.rotation.z = (k - 2) * 0.12; ris.add(p); }
  { const ch = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilloTex('rgba(255,230,140,1)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); ch.scale.setScalar(0.06); ch.position.set(0.05, 0.11, 0); ch.name = 'chispa'; ris.add(ch); }
  lanzMano.add(ris); lanzMano.visible = false; vmScene.add(lanzMano);
}
function lanzar() {
  if (enMoto) return;
  if (estado !== 'jugando' || lanzT > 0 || cambioT > 0) return;
  let t = lanzSel; if (lanzN[t] <= 0) { const o = t === 'molotov' ? 'petardo' : 'molotov'; if (lanzN[o] > 0) t = o; else { aviso('No te quedan lanzables'); sonido.vacio(); return; } }
  if (!(modoPlay && cfgPlay.municion)) lanzN[t]--;
  lanzTipo = t; lanzT = LANZ_T; lanzSalio = false; cdArma = Math.max(cdArma, LANZ_T * 0.8); cargaT = 0; cargaLista = false;
  if (t === 'petardo') sonido.mecha(); else sonido.fuego(); hudLanz();
}
function cambiarLanz() { lanzSel = lanzSel === 'molotov' ? 'petardo' : 'molotov'; sonido.clic(); aviso(lanzSel === 'molotov' ? 'Molotov de grappa' : 'Petardos de fin de año'); hudLanz(); }
const _lf = new THREE.Vector3();
function soltarLanzable(t) {
  ojoJugador(_o, _f, _r, _u); rayo(_o, _f, 24, golpes, 1); const ob = rayoObstaculos(_o, _f, 24);
  let d = Math.min(22, ob.t); if (golpes.length && golpes[0].t < d) d = golpes[0].t; d = Math.max(3, d);
  _lf.copy(_o).addScaledVector(_f, d); const yp = pisoEn(_lf.x, _lf.z); if (_lf.y < yp || J.pitch < 0.05) _lf.y = yp;
  _u2.copy(_o).addScaledVector(_r, -0.18).addScaledVector(_u, -0.05).addScaledVector(_f, 0.5);
  ef.lanzar(t, _u2, _lf, Math.max(0.4, Math.hypot(_lf.x - _u2.x, _lf.z - _u2.z) / 17), 0, t === 'molotov' ? 3.4 : 4.5, yp, true, 14);
  sumaArma(t, 'tiros'); sonido.swing(); vibrar(15);
}
function simLanz(dt) {
  if (lanzT > 0) { lanzT -= dt; if (!lanzSalio && lanzT < LANZ_T * 0.45) { lanzSalio = true; soltarLanzable(lanzTipo); } }
  for (let i = ristras.length - 1; i >= 0; i--) {
    const r = ristras[i]; if ((r.t -= dt) > 0) continue;
    r.n--; r.t = 0.09 + Math.random() * 0.13;
    const x = r.x + (Math.random() - .5) * 1.4, zz = r.z + (Math.random() - .5) * 1.4; ef.estallido(x, r.y + 0.15, zz); sonido.petardo();
    const R = r.n === 0 ? 5.5 : 4.2; // el último es el más grande
    for (const z of zombis) {
      if (!z.vivo) continue; const dx = z.g.position.x - x, dz = z.g.position.z - zz, d = Math.hypot(dx, dz); if (d > R) continue;
      _d.set(dx / (d || 1), 0, dz / (d || 1));
      if (!z.T.jefe) { z.aturdido = Math.max(z.aturdido, 1.8); z.prep = 0; z.kb.x += _d.x * (r.n === 0 ? 9 : 4); z.kb.z += _d.z * (r.n === 0 ? 9 : 4); if (!r.aturdidos.has(z)) diario('petardo'); r.aturdidos.add(z); }
      herir(z, r.n === 0 ? 14 : 3, false, _d, 0.4, false, 'petardo', 1);
    }
    const dj = Math.hypot(J.pos.x - x, J.pos.z - zz); if (dj < 9) shake = Math.max(shake, 0.25 * (1 - dj / 9));
    if (r.n <= 0) { if (r.aturdidos.size >= 6) logro('findeano'); ristras.splice(i, 1); }
  }
}
function animarLanz() {
  if (lanzT <= 0) { lanzMano.visible = false; return; }
  const q = 1 - lanzT / LANZ_T; lanzMano.visible = q < 0.62;
  lanzMano.getObjectByName('molotov').visible = lanzTipo === 'molotov'; lanzMano.getObjectByName('petardo').visible = lanzTipo === 'petardo';
  // sube desde abajo a la izquierda (0-0,3), se arma atrás (0,3-0,5) y sale para adelante (0,5-0,62)
  const e = q < 0.3 ? q / 0.3 : 1, at = q < 0.3 ? 0 : q < 0.5 ? (q - 0.3) / 0.2 : 1 - (q - 0.5) / 0.12 * 1.6, ad = q < 0.5 ? 0 : (q - 0.5) / 0.12;
  const k = Math.min(1, aspecto / 1.3) * 0.55 + 0.45;
  lanzMano.position.set(-0.24 * k + ad * 0.12, -0.42 + e * 0.3 + at * 0.06 + ad * 0.08, -0.5 + at * 0.1 - ad * 0.35);
  lanzMano.rotation.set(-0.3 - at * 0.6 + ad * 1.2, 0.2, 0.25 - at * 0.2);
  const fl = lanzMano.getObjectByName('llama'); fl.scale.setScalar(0.08 + Math.random() * 0.03);
}
const ICO_L = { valla: '<svg viewBox="0 0 24 24"><rect x="1" y="6" width="22" height="5" fill="#ff6a10"/><rect x="1" y="13" width="22" height="5" fill="#f4f1ea"/><path d="M4 4v18M20 4v18" stroke="#8a8f96" stroke-width="2"/></svg>', molotov: '<svg viewBox="0 0 16 24"><path d="M6 2h4v6l3 3v11H3V11l3-3z" fill="#6a9a44" stroke="#1c2a10"/><path d="M7 0q2 1 1 3" stroke="#ffb040" fill="none" stroke-width="2"/></svg>', petardo: '<svg viewBox="0 0 24 24"><g fill="#d8202a" stroke="#400"><rect x="2" y="8" width="4" height="14"/><rect x="8" y="6" width="4" height="16"/><rect x="14" y="8" width="4" height="14"/></g><path d="M10 6q4-5 8-2" stroke="#e8d8a0" fill="none"/><circle cx="19" cy="3" r="2" fill="#ffe080"/></svg>' };
function hudLanz() {
  const el = $('lanz'); if (!el) return;
  el.innerHTML = ['molotov', 'petardo'].map(t => `<span class="${t === lanzSel ? 'sel' : ''}${lanzN[t] ? '' : ' cero'}" data-l="${t}">${ICO_L[t]}<b>${lanzN[t]}</b></span>`).join('') + (vallasN ? `<span class="valla" data-v="1" title="Poner valla (B)">${ICO_L.valla}<b>${vallasN}</b></span>` : '');
}
$('lanz').addEventListener('click', e => { if (e.target.closest('[data-v]')) { ponerValla(); return; } const s = e.target.closest('[data-l]'); if (s && s.dataset.l !== lanzSel) cambiarLanz(); });

// ---------- v9: skins de armas ----------
const SKIN_REQ = {
  base: () => true, celeste: () => perfil.historia.completados.includes(1), aurinegro: () => (perfil.bajas || 0) >= 500, tricolor: () => (perfil.inf.mejorOleada || 0) >= 10,
  candombe: () => perfil.historia.completados.includes(4), carnaval: () => Object.keys(perfil.logros || {}).length >= 8, monte: () => (perfil.contra.mejor || 0) >= 60,
  oxidada: () => (perfil.victorias || 0) >= 1, oro: () => !!perfil.historia.terminada, plata: () => !!(perfil.mvd && perfil.mvd.secretos.includes('plata')), chapa: () => !!(perfil.mvd && perfil.mvd.skins && perfil.mvd.skins.includes('chapa'))
};
const skinLibre = id => !!(SKIN_REQ[id] && SKIN_REQ[id]());
const skinDe = id => { const s = perfil.skins.equip[id]; return s && skinLibre(s) ? s : 'base'; };
const _matLeg = new Map();
function matLegacy(m0, sk) { // armas con modelo de armas.js: se tiñe y se le pone el dibujo de la skin (cacheado por material y skin)
  const k = m0.uuid + sk; let m = _matLeg.get(k); if (m) return m;
  m = m0.clone(); m.map = texturaPatron(sk); m.color.set(0xffffff); if (sk === 'oro') { m.metalness = 0.85; m.roughness = 0.3; }
  _matLeg.set(k, m); return m;
}
for (const a of ARMAS) modelos[a.id].traverse(o => { if (o.isMesh) o.userData.mat0 = o.material; }); // material original de cada pieza (los anillos de mods no)
function aplicarSkin(id) {
  const sk = skinDe(id), art = materialArmas();
  modelos[id].traverse(o => {
    const m0 = o.userData && o.userData.mat0; if (!o.isMesh || !m0) return;
    if (m0 === art) o.material = materialSkin(sk);
    else if (!MATS_MANO.includes(m0) && m0.isMeshStandardMaterial && !m0.transparent) o.material = sk === 'base' ? m0 : matLegacy(m0, sk);
  });
}
for (const a of ARMAS) if (skinDe(a.id) !== 'base') aplicarSkin(a.id);
function revisarSkins() { // aviso de skins nuevas
  const v = perfil.skins.vistas; let nueva = null;
  for (const s of SKINS) if (skinLibre(s.id) && !v.includes(s.id)) { v.push(s.id); if (s.id !== 'base') nueva = s; }
  if (nueva) { guardarPerfil(perfil); setTimeout(() => aviso('Skin nueva en la Armería: ' + nueva.nombre), 900); }
}
function pintarArmeria() {
  const L = $('arm-armas'); L.innerHTML = '';
  const mias = new Set([...perfil.armasCamp, ...perfil.historia.armas]);
  if (!armeriaVer || !mias.has(armeriaVer)) armeriaVer = [...mias][0] || 'pistola';
  for (const a of ARMAS) {
    const b = document.createElement('button'), sk = SKINS.find(s => s.id === skinDe(a.id)); b.disabled = !mias.has(a.id);
    b.className = 'arm-arma' + (a.id === armeriaVer ? ' sel' : ''); b.innerHTML = `<i style="background:${sk.color}"></i>${mias.has(a.id) ? a.nombre : '🔒 ' + a.nombre}`;
    b.addEventListener('click', () => { sonido.clic(); armeriaVer = a.id; pintarArmeria(); }); L.appendChild(b);
  }
  const G = $('arm-skins'); G.innerHTML = ''; const actual = skinDe(armeriaVer);
  for (const s of SKINS) {
    const libre = skinLibre(s.id), b = document.createElement('button'); b.disabled = !libre;
    b.className = 'arm-skin' + (s.id === actual ? ' sel' : '') + (libre ? '' : ' bloq');
    b.innerHTML = `<span class="muestra" style="background-image:url(${texturaPatron(s.id === 'base' ? 'base' : s.id).userData.lienzo.toDataURL('image/jpeg', 0.7)})"></span><b>${s.nombre}</b><small>${libre ? s.desc : '🔒 ' + s.req}</small>`;
    b.addEventListener('click', () => { sonido.clic(); perfil.skins.equip[armeriaVer] = s.id; guardarPerfil(perfil); aplicarSkin(armeriaVer); pintarArmeria(); armarBarra(); });
    G.appendChild(b);
  }
  $('arm-titulo').textContent = BASE(armeriaVer).nombre; pintarPinta();
  $('arm-cuenta').textContent = `${SKINS.filter(s => skinLibre(s.id)).length} de ${SKINS.length} skins desbloqueadas`;
}
function previewArmeria(t) { // el arma de verdad, en 3D, girando a la derecha del menú (misma escena del arma en primera persona)
  if (estado !== 'inicio' || $('armeria').classList.contains('oculto')) { cerrarPreview(); return; }
  for (const a of ARMAS) modelos[a.id].visible = a.id === armeriaVer;
  const m = modelos[armeriaVer], cuerpo = BASE(armeriaVer).tipo === 'cuerpo', ancho = aspecto > 1;
  if (!m.userData.p0) { m.userData.p0 = m.position.clone(); m.userData.r0 = m.rotation.clone(); }
  soporte.position.set(0, 0, 0); soporte.rotation.set(0, 0, 0);
  m.position.set(ancho ? 0.36 : 0, ancho ? (cuerpo ? -0.3 : -0.02) : -0.3, cuerpo ? -1.05 : -0.8);
  m.rotation.set(0.25 + Math.sin(t * 0.7) * 0.08, t * 0.8 + (cuerpo ? 0 : 1.57), cuerpo ? 0.1 : 0);
}
function cerrarPreview() { if (!armeriaVer) return; armeriaVer = null; for (const a of ARMAS) { const m = modelos[a.id]; m.visible = a.id === armaSel; if (m.userData.p0) { m.position.copy(m.userData.p0); m.rotation.copy(m.userData.r0); m.userData.p0 = null; } } }
clic('b-armeria', () => { volverA = 'inicio'; armeriaVer = null; pintarArmeria(); mostrar('armeria'); });
// ---------- v9: Contrarreloj ----------
function T_BONO(z, cab, melee) { return (z.T.jefe ? 10 : z.tipo === 'tanque' ? 4 : 1.2) + (cab ? 1 : 0) + (melee ? 0.8 : 0); }
function finContra() {
  estado = 'fin'; disparando = false; autoDisparo = false; if (document.pointerLockElement) document.exitPointerLock();
  const C = perfil.contra, nuevo = bajas > (C.mejor || 0); C.partidas = (C.partidas || 0) + 1; if (nuevo) C.mejor = bajas; perfil.bajas += bajas; guardarPerfil(perfil);
  sonido.victoria(); mundo.fuegos(4); mensaje('¡TIEMPO!', `${bajas} zombis en ${Math.round(tiempo)} segundos`, true);
  $('fin').classList.add('victoria'); $('fin-titulo').textContent = '¡Tiempo!';
  $('fin-sub').innerHTML = `Contrarreloj en ${MAPA.nombre}: <b>${bajas}</b> zombis en ${Math.round(tiempo)} s, nivel ${oleada}.`;
  const pre = S.disparos ? Math.round(S.aciertos / S.disparos * 100) : 0;
  $('fin-stats').innerHTML = [[bajas, 'zombis'], [S.cabezas, 'a la cabeza'], [pre + '%', 'puntería'], [Math.round(tiempo) + ' s', 'aguantaste']].map(([b, t]) => `<div><b>${b}</b><small>${t}</small></div>`).join('');
  $('fin-logros').innerHTML = nuevo ? '<div class="nuevo">¡Récord nuevo!</div>' : `Récord: ${C.mejor} zombis`;
  $('b-otra').textContent = 'Otra vez'; musica.set(0, false, true);
  setTimeout(() => { mostrar('fin'); capaJuego(false); }, 1600);
}
clic('b-contra', () => { modoPlay = false; if (modoInf) { modoInf = false; recalcInf(); } jugar(true); });
renderer.info.autoReset = true;
aplicarCalidad(); pintarAjustes(); setVolumen();
aplicarPinta(); reiniciar(); estado = 'inicio'; poblarMenu(); mostrarRecord();
requestAnimationFrame(bucle);
// v8: precalentar shaders en el menú (efectos, jefes, proyectiles y armas están ocultos y si no se compilarían en el primer disparo o la primera explosión: tirón)
function precalentar() {
  const ocultos = [], ver = o => { if (!o.visible) { ocultos.push(o); o.visible = true; } };
  scene.traverse(ver); vmScene.traverse(ver);
  try { const par = renderer.compileAsync && renderer.extensions.has('KHR_parallel_shader_compile'); for (const [sc, cam] of [[scene, camera], [vmScene, vmCam]]) { if (par) renderer.compileAsync(sc, cam).catch(() => { }); else renderer.compile(sc, cam); } }
  catch (e) { /* sin compilación previa: se compila al usarse */ }
  for (const o of ocultos) o.visible = false;
}
setTimeout(() => { if (estado === 'inicio') precalentar(); }, 900);
requestAnimationFrame(() => requestAnimationFrame(() => { $('cargando').classList.add('fuera'); setTimeout(() => $('cargando').classList.add('oculto'), 700); }));
// la primera interacción arranca el audio (los navegadores lo exigen)
addEventListener('pointerdown', function arrancar() { iniciarAudio(); setVolumen(); musica.iniciar(); musica.set(0, false, true); removeEventListener('pointerdown', arrancar); });
// modo sin conexión / "Agregar a inicio"
if ('serviceWorker' in navigator && location.protocol === 'https:') { /* actualización: busca versión nueva al abrir y al volver a la app */
  const hadCtl = !!navigator.serviceWorker.controller; let recargado = false;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    reg.update().catch(() => { });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => { }); });
  }).catch(() => { });
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadCtl || recargado) return; /* primera instalación: no hace falta recargar */
    const recargar = () => { if (recargado) return; recargado = true; location.reload(); };
    if (estado === 'inicio' || estado === 'fin') { recargar(); return; }
    const b = document.createElement('button'); b.textContent = 'Nueva versión · tocá para actualizar';
    b.style.cssText = 'position:fixed;top:calc(8px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:9999;padding:8px 14px;border-radius:10px;background:#a0280c;color:#fff;border:1px solid #ffb020;font-size:15px';
    b.addEventListener('click', e => { e.stopPropagation(); recargar(); }); b.addEventListener('pointerdown', e => e.stopPropagation()); document.body.appendChild(b);
    const vigia = setInterval(() => { if (estado === 'inicio' || estado === 'fin') { clearInterval(vigia); recargar(); } }, 1000); // si no tocó el botón, se actualiza solo al volver al menú (nunca a mitad de una partida)
  });
}

// ganchos para las pruebas automáticas

// ================= v10: SOLO EN MVD (mundo abierto) =================
function perfilMVD() { return perfil.mvd || (perfil.mvd = { run: null, notas: [], secretos: [], ganado: 0, mejor: 0 }); }
function runNuevo() { return { pesos: 0, misiones: {}, eventos: {}, pistas: [], llaves: [], refNoche: 0, x: null, z: null, yaw: 0, vida: 100, vidaMax: 100, blindaje: 0, tiene: ['pistola', 'termo'], res: {}, lanz: { molotov: 1, petardo: 1 }, vallas: 0, mates: 1, abiertos: [], notas: [], secretos: [], piezas: [], t: 0, bajas: 0, radio: false, ref: refNuevo() }; }
function guardarMVD() {
  if (!modoMVD || !mvdRun || estado === 'fin') return;
  const R = mvdRun; R.x = J.pos.x; R.z = J.pos.z; R.yaw = J.yaw; R.vida = Math.max(1, Math.round(J.vida)); R.vidaMax = J.vidaMax; R.blindaje = Math.round(J.blindaje); R.tiene = [...tiene];
  R.res = {}; for (const id of tiene) if (reserva[id] !== undefined && reserva[id] !== Infinity) R.res[id] = reserva[id];
  R.lanz = { molotov: lanzN.molotov, petardo: lanzN.petardo }; R.vallas = vallasN; R.pesos = pesos;
  if (enMoto && motoM) { const M = motoR(); M.x = motoM.x; M.z = motoM.z; M.yaw = motoM.yaw; M.nafta = motoM.nafta; M.dano = motoM.dano; M.barrio = barrioAct; } // v14
  perfilMVD().run = R; guardarPerfil(perfil);
}
// v14 · dos barrios: el activo está en 'mvd'. El que no se usa suelta la GPU (el barrio) o se va entero de memoria (el Puerto)
function restaurarCosas(lista, R) { for (const c of lista) { c.abierto = R.abiertos.includes(c.id); if (c.tipo === 'mision') c.visible = R.misiones[c.m.id] === 'buscando'; if (c.id === 'alijo1') c.visible = R.eventos.plaza === 'hecho'; if (c.tipo === 'secreto') c.abierto = R.secretos.includes(c.s); if (c.tipo === 'nota') c.abierto = R.notas.includes(c.n); } }
function construirB() {
  if (mvdB) return mvdB;
  const t0 = performance.now(); mvdB = crearPuerto(scene, mvdA, unirMVD, { n0: N0B }); for (const c of genteCosasB) mvdB.cosas.push(c); mvdB.tCrear = performance.now() - t0;
  if (mvdRun) restaurarCosas(mvdB.cosas, mvdRun); if (alArmarB) alArmarB(mvdB);
  return mvdB;
}
let alArmarB = null;
function activarBarrio(dest) {
  if (dest === barrioAct && (dest === 'A' || mvdB)) { mvd = dest === 'B' ? mvdB : mvdA; mvd.setActivo(modoMVD); return; }
  const col = mundo.colisiones; let w = 0; for (const c of col) if (!c.mvd) col[w++] = c; col.length = w; // fuera las del barrio que dejás
  if (dest === 'B') { construirB(); for (const c of mvdB.colisiones) col.push(c); mvdA.setActivo(false); mvdA.liberarGPU(); mvd = mvdB; }
  else { for (const c of mvdA.colisiones) col.push(c); if (mvdB) { mvdB.setActivo(false); mvdB.liberar(); mvdB = null; } mvd = mvdA; }
  mvd.setActivo(modoMVD); fis.rehacer(col); barrioAct = dest; mvdLocal = null; mvdCerca = null; mvdZona = '';
  if (modoMVD && mvdRun) motoCosa(); // v14
}
// cruzar de barrio: fundido a negro, se van los finados de acá, se arma el otro lado y aparecés en la otra punta del pasaje
let mvdCruce = null;
function cruzarBarrio(dest, conMoto) {
  if (mvdCruce || !mvdRun || estado !== 'jugando' || mvdEsc || mvdIntro) return false;
  const R = mvdRun;
  if (mvdHeli) { aviso('¡El helicóptero está por bajar! Si te vas ahora, lo perdés'); return false; }
  if (cruceBloqueado && cruceBloqueado()) return false;
  if (mvdHorda && mvdHorda.salieron > 0) hordaAusente(R, mvdHorda); // la horda que ya estaba en la calle sigue sin vos
  mvdCruce = { dest };
  $('telon-txt').textContent = dest === 'B' ? 'Por los pasajes de la Ciudad Vieja, rumbo al Puerto…' : 'De vuelta por la Ciudadela, rumbo al barrio…';
  $('telon').classList.add('on', 'cruce'); sonido.viento && sonido.viento(true);
  setTimeout(() => {
    try {
      if (dlgN) cerrarDialogo(true);
      for (let i = zombis.length - 1; i >= 0; i--) quitarZombi(i);
      activarBarrio(dest);
      const s = dest === 'B' ? mvdB.spawn : { x: mvdA.barrio.pasaje.x - 1.4, z: mvdA.barrio.pasaje.z, yaw: Math.PI / 2 };
      J.pos.x = s.x; J.pos.z = s.z; J.pos.y = mvd.pisoEn(s.x, s.z); J.yaw = s.yaw; J.pitch = 0;
      if (conMoto && enMoto) { const m = motoM; m.x = s.x; m.z = s.z; m.y = J.pos.y; m.yaw = s.yaw; m.v = m.vx = m.vz = 0; motoYaw0 = s.yaw; motoLook = 0; motoR().barrio = dest; motoV.g.visible = true; }
      else if (enMoto) bajarMoto(true);
      if (alCruzar) alCruzar(dest, s, conMoto);
      R.barrio = dest; colocarZombisMVD(R); simGente(0, nocheDe(R.t)); guardarMVD();
    } catch (e) { console.error(e); }
    setTimeout(() => { $('telon').classList.remove('on', 'cruce'); mvdCruce = null; mensaje(dest === 'B' ? 'El Puerto' : 'El barrio', dest === 'B' ? 'Rambla 25 de Agosto · Mercado del Puerto' : 'Volviste por el pasaje de la calle del medio', false, 2.2); }, 300);
  }, 420);
  return true;
}
let alCruzar = null, cruceBloqueado = null;
function jugarMVD(continuar) {
  const P = perfilMVD(); mvdRun = continuar && P.run ? P.run : runNuevo(); if (!continuar) { P.run = mvdRun; guardarPerfil(perfil); }
  modoMVD = true; modoInf = false; modoPlay = false; modoContra = false; if (modoHist) { modoHist = false; mapaHist = null; histCap = null; hist.limpiar(); }
  $('b-otra').textContent = 'Volver al último guardado';
  iniciarAudio(); setVolumen(); musica.iniciar();
  telon(() => {
    reiniciar(); estado = 'jugando'; PANTALLAS.forEach(ocultar); capaJuego(true); $('jefe').classList.add('oculto'); if (!movil) pedirLock();
    const R = mvdRun;
    if (R.x !== null) { J.pos.x = R.x; J.pos.z = R.z; J.yaw = R.yaw; }
    J.pos.y = pisoEn(J.pos.x, J.pos.z); J.vidaMax = R.vidaMax; J.vida = R.vida; J.blindaje = R.blindaje;
    tiene = new Set(R.tiene); for (const id in R.res) reserva[id] = R.res[id]; lanzN.molotov = R.lanz.molotov; lanzN.petardo = R.lanz.petardo; vallasN = R.vallas; hudLanz();
    armaSel = ''; elegirArma(tiene.has('pistola') ? 'pistola' : [...tiene][0], true); armarBarra();
    if (R.pesos === undefined) Object.assign(R, { pesos: 0, eventos: {}, pistas: [] }); if (!R.misiones) R.misiones = {}; if (!R.llaves) R.llaves = []; if (R.refNoche === undefined) R.refNoche = 0; if (R.mision) { R.misiones.brian = R.mision === 'nada' ? undefined : R.mision; delete R.mision; } if (!R.ref) R.ref = refNuevo(); pesos = R.pesos; mvdEsc = null; mvdHorda = null; mvdHeli = null; heli13.g.visible = false; bengala13.g.visible = false; OBJ.activo = false; agachar(false); finNoche(); camEscV = null; mvdPlaza = null; mvdRefT = R.x === null ? 50 : 18; $('franjas').classList.remove('on');
    if (enMoto) bajarMoto(true); for (let i = zombis.length - 1; i >= 0; i--) quitarZombi(i); activarBarrio(R.barrio || 'A'); motoCosa(); J.pos.y = pisoEn(J.pos.x, J.pos.z); // v14: arranca en el barrio donde guardaste
    restaurarCosas(mvdA.cosas, R); if (mvdB) restaurarCosas(mvdB.cosas, R);
    mvdNoche = null; mvdZona = ''; mvdLocal = null; mvdCerca = null; mvdGuardT = 0; mvdSpawnT = 0; bajas = R.bajas || 0;
    colocarZombisMVD(R); mundo.setAlba(nocheDe(R.t) ? 0 : 0.9);
    gente.reset(); for (const n of gente.lista) { n.enRefugio = false; if (n.donde0) n.def.donde = n.donde0; } refrescarRefugio(); genteCargada14(R); asadorReset(); for (const c of [...mvdA.cosas, ...genteCosasB]) if (c.tipo === 'npc' && c.id[0] === 'g') { const n = gente.get(c.npc.id); c.p.set(n.p.x + Math.sin(n.yaw) * 1.05, 0, n.p.z + Math.cos(n.yaw) * 1.05); c.L = n.def.donde.local ? (n.def.donde.barrio === 'B' ? LOCALES_B : mvdA.locales).find(l => l.id === n.def.donde.local) : null; } genteT = 0; simGente(0, nocheDe(R.t));
    if (R.guia === undefined) R.guia = R.x === null ? 0 : 3;
    sonido.viento(true); mvdAmbT = 4; mvdObjTxt = ''; $('b-agachar').classList.remove('oculto');
    if (R.x === null && !R.introVista) empezarIntro();
    else mensaje('Solo en MVD', 'Seguís donde lo dejaste. Día ' + diasDe(R.t) + ' · ' + R.piezas.length + '/3 piezas', false, 2.6);
    hud(); revisarGiro();
  });
}
function enVistaMVD(x, z) {
  const dx = x - J.pos.x, dz = z - J.pos.z, d2 = dx * dx + dz * dz; if (d2 < 64) return true;
  const d = Math.sqrt(d2), fx = -Math.sin(J.yaw), fz = -Math.cos(J.yaw);
  return (dx * fx + dz * fz) / d > 0.22 && d < 48;
}
function spawnEn(tipo, x, z, opt = {}) {
  const zom = spawn(tipo || 'normal', true); if (!zom) return null;
  zom.sube = false; zom.g.position.set(x, pisoEn(x, z), z);
  zom.tirado = opt.modo === 'tirado'; zom.encerrado = opt.local || null; zom.caliente = opt.caliente || null; zom.fijoMVD = true;
  zom.alerta = zom.tirado || zom.encerrado ? 0 : (opt.alerta || 0); zom.velMult = zom.tirado || zom.encerrado ? 0 : 0.55;
  // v12: la ropa según el lugar (oficios del barrio) y una diferencia chica de juego por oficio
  zom.velOficio = 1; zom.lugar = opt.lugar || null; zom.deLocal = opt.local || null; zom.srcZ = opt._id || null;
  const at = opt.atuendo ? { atuendo: opt.atuendo, cuerpo: opt.cuerpo || 'comun' } : opt.lugar && atuendoLugar(opt.lugar, zom.tipo);
  if (at) { vestirZombi(zom, zom.tipo, at); const O = OFICIO[at.atuendo]; if (O) { zom.vida *= O.vida || 1; zom.vidaMax = zom.vida; zom.velOficio = O.vel || 1; } }
  return zom;
}
// v12: acontecimientos del barrio (cada 1.5–2.5 min): una caja de la Cruz Roja que tira un helicóptero (con dos
// finados que la rondan), una alarma que salta sola y arrastra a los de la zona, o una manada errante que cruza el barrio de noche.
let mvdEvT = 75, mvdCaja = null, mvdEvN = 0;
const cajaCR = (() => {
  const g = new THREE.Group(), mB = new THREE.MeshStandardMaterial({ color: 0xe8e4dc, roughness: 0.8 }), mR = new THREE.MeshStandardMaterial({ color: 0xc8202a, roughness: 0.7 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.75, 0.8), mB); b.position.y = 0.375; g.add(b);
  for (const [x, z, w, d] of [[0, 0.401, 0.42, 0.01], [0, -0.401, 0.42, 0.01], [0.551, 0, 0.01, 0.42], [-0.551, 0, 0.01, 0.42]]) { g.add(new THREE.Mesh(new THREE.BoxGeometry(w || 0.14, 0.14, d || 0.14), mR).translateX(x).translateZ(z).translateY(0.42)); g.add(new THREE.Mesh(new THREE.BoxGeometry(w ? 0.14 : 0.012, 0.42, d ? 0.14 : 0.012), mR).translateX(x).translateZ(z).translateY(0.42)); }
  const p = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshStandardMaterial({ color: 0xd84a20, roughness: 1, side: THREE.DoubleSide })); p.rotation.set(-Math.PI / 2 + 0.05, 0, 0.6); p.position.set(0.9, 0.03, 0.7); g.add(p); // el paracaídas tirado
  g.visible = false; scene.add(g); return g;
})();
function acontecimientosMVD(R, dt, noche) {
  if (mvdCaja && mvdCaja.c.abierto) { cajaCR.visible = false; mvdCaja = null; }
  if ((mvdEvT -= dt) > 0 || R.t < 60) return;
  mvdEvT = 90 + Math.random() * 60;
  const pts = (mvd.barrio.eventos || []).filter(p => { const d2 = (p.x - J.pos.x) ** 2 + (p.z - J.pos.z) ** 2; return d2 > 22 * 22 && d2 < 75 * 75 && !enVistaMVD(p.x, p.z) && posValida(p.x, p.z); });
  if (!pts.length) return;
  const P = pts[Math.random() * pts.length | 0], zona = mvd.zona(P.x, P.z).nombre, r = Math.random();
  let vivosE = 0; for (const z of zombis) if (z.vivo) vivosE++;
  if (!noche && !mvdCaja && r < 0.5) {
    const id = 'ev' + (++mvdEvN), c = { id, tipo: 'cont', mueble: 'la caja de la Cruz Roja', botin: ['botiquin', 'balas', 'molotov'][Math.random() * 3 | 0], p: new THREE.Vector3(P.x, 0, P.z + 0.65), y: mvd.sueloEn(P.x, P.z) + 0.6, abierto: false };
    mvd.cosas.push(c); mvdCaja = { c }; cajaCR.position.set(P.x, mvd.sueloEn(P.x, P.z), P.z); cajaCR.rotation.y = Math.random() * 6; cajaCR.visible = true;
    for (let k = 0; k < 2; k++) { const a = Math.random() * 6.28, q = puntoLibre(P.x + Math.cos(a) * 3.5, P.z + Math.sin(a) * 3.5); if (q && vivosE + k < 49) spawnEn('normal', q[0], q[1], { lugar: barrioAct === 'B' ? lugarDeB(q[0], q[1]) : 'barrio' }); }
    sonido.helicoptero ? sonido.helicoptero() : sonido.sirena(0.05); aviso('🚁 Un helicóptero tiró una caja de la Cruz Roja por ' + zona); mvd.refrescar(tiempo); return;
  }
  if (!noche || r < 0.75) {
    const a = mvd.barrio.autosAlarma[Math.random() * mvd.barrio.autosAlarma.length | 0];
    if (a && (a.x - J.pos.x) ** 2 + (a.z - J.pos.z) ** 2 > 20 * 20) { oir(a.x, a.z, 40); sonido.pito ? sonido.pito(0.4) : sonido.sirena(0.03); aviso('🚨 Saltó una alarma por ' + mvd.zona(a.x, a.z).nombre + ': los finados van para allá'); }
    return;
  }
  // de noche: una manada errante de 3–4 que cruza de un punto a otro
  let vivos = 0; for (const z of zombis) if (z.vivo) vivos++;
  if (vivos > 46) return;
  const D = pts[Math.random() * pts.length | 0], n = 3 + (Math.random() * 2 | 0);
  for (let k = 0; k < n; k++) { const q = puntoLibre(P.x + (Math.random() - 0.5) * 3, P.z + (Math.random() - 0.5) * 3); if (!q) continue; const z = spawnEn(Math.random() < 0.3 ? 'corredor' : 'normal', q[0], q[1], { lugar: barrioAct === 'B' ? lugarDeB(q[0], q[1]) : 'barrio' }); if (z) { z.casaX = D.x + (Math.random() - 0.5) * 4; z.casaZ = D.z + (Math.random() - 0.5) * 4; z.wT = 0; } }
  aviso('Se oyen pasos arrastrados por ' + zona + '…');
}
// v12: un punto libre cerca (si cae arriba de un auto o un banco, se corre en espiral)
function puntoLibre(x, z) {
  if (libre(x, z, 0.45)) return [x, z];
  for (let r = 0.8; r < 4.5; r += 0.7) for (let a = 0; a < 6.28; a += 0.7) { const nx = x + Math.cos(a) * r, nz = z + Math.sin(a) * r; if (libre(nx, nz, 0.45) && posValida(nx, nz)) return [nx, nz]; }
  return null;
}
function ponerZombiMVD(s) { const p = s.local ? [s.x, s.z] : puntoLibre(s.x, s.z); return p ? spawnEn(s.tipo, p[0], p[1], s) : null; }
function colocarZombisMVD(R) {
  const dia = diasDe(R.t); mvdPend = [];
  if (!R.muertosZ || R.muertosZ.dia !== dia) R.muertosZ = { dia, ids: [] };
  mvd.zombis.forEach((s, i) => { s._id = barrioAct + i; });
  for (const s of mvd.zombis) {
    if (R.muertosZ.ids.includes(s._id)) continue;
    if (s.caliente === 'plaza' && R.eventos && R.eventos.plaza === 'hecho') continue;
    if ((s.dia || 1) > dia) continue;
    ponerZombiMVD(s);
  }
  R.diaPob = dia; zombisB14(R); // v14: los de la pescadería, si llegó la noche
}
// v12: cada día nuevo llegan más (los que traen ese día), siempre fuera de la vista y sin pasar el tope
let mvdPend = [], mvdPendT = 0;
function poblarDiaMVD(R, dt) {
  const dia = diasDe(R.t);
  if (dia > (R.diaPob || 1)) {
    for (const s of mvd.zombis) if ((s.dia || 1) > (R.diaPob || 1) && (s.dia || 1) <= dia && !(s.caliente === 'plaza' && R.eventos.plaza === 'hecho')) mvdPend.push(s);
    R.diaPob = dia; if (mvdPend.length) aviso('Se ven más finados por el barrio');
  }
  if (!mvdPend.length || (mvdPendT -= dt) > 0) return;
  mvdPendT = 1.5;
  let vivos = 0; for (const z of zombis) if (z.vivo) vivos++;
  const esp = vivos < 50 && mvdPend.some(s => s.especial); // v13: los especiales del día pasan primero (hasta 50)
  if (vivos >= Math.min(48, 44 + dia * 2) && !esp) return; // tope: nunca satura (las alcantarillas de noche llegan hasta 50)
  for (let i = 0; i < mvdPend.length; i++) { const s = mvdPend[i]; if (enVistaMVD(s.x, s.z) || (esp && !s.especial)) continue; mvdPend.splice(i, 1); ponerZombiMVD(s); return; }
}
let mvdRefT = 18;
function simMVD(dt) {
  const R = mvdRun;
  if (mvdIntro) { simGente(dt, true); const s = mvd.spawn; J.pos.x = s.x; J.pos.z = s.z; J.pos.y = mvd.pisoEn(s.x, s.z); J.yaw = s.yaw; J.vida = J.vidaMax; disparando = false; mvd.update(tiempo, dt, camera.position.x, camera.position.z, true); return; }
  R.t += dt;
  const zn = mvd.zona(J.pos.x, J.pos.z), noche = nocheDe(R.t);
  if (barrioAct === 'B') simAsador14(R, dt); // v14: el jefe del Mercado
  if (noche !== mvdNoche) {
    if (mvdNoche !== null) {
      if (noche) { R.refNoche = 0; mvdRefT = 16 + Math.random() * 10; sonido.noche ? sonido.noche() : sonido.oleada(); alAnochecer(R); } // v13: cada noche tiene su carácter
      else { mensaje('Amanece', 'Día ' + diasDe(R.t) + '. Se calman un poco. Aprovechá.', false, 2.0); sonido.amanecer ? sonido.amanecer() : sonido.oleada(); alAmanecer(R); }
    }
    else if (noche) alAnochecer(R, true); // v13: al cargar de noche, la noche sigue siendo la que era
    if (mvdNoche !== null) { const f = $('fundido'); f.className = ''; void f.offsetWidth; f.className = noche ? 'noche' : 'dia'; }
    mvdNoche = noche; mundo.setAlba(noche ? 0 : 0.9); hud();
  }
  if (zn.nombre !== mvdZona) { if (mvdZona) aviso(zn.nombre); mvdZona = zn.nombre; hud(); }
  const L = mvd.adentroDe(J.pos.x, J.pos.z); if (L !== mvdLocal) { if (L) { aviso(L.nombre); if (mvdLocal === null || mvdLocal !== undefined) sonido.campanita(); } mvdLocal = L; }
  // v11.1: ambiente del barrio (perros lejos, gemidos si hay finados cerca, sirena muy de vez en cuando)
  if ((mvdAmbT -= dt) <= 0) { mvdAmbT = 5 + Math.random() * 9; const r = Math.random();
    let cerca = 0; for (const z of zombis) if (z.vivo && (z.g.position.x - J.pos.x) ** 2 + (z.g.position.z - J.pos.z) ** 2 < 625) cerca++;
    if (cerca && r < 0.5) sonido.gemido(0.04 + Math.min(4, cerca) * 0.012); else if (r < (noche ? 0.85 : 0.7)) sonido.perro(noche ? 0.05 : 0.03); else if (r > 0.94) sonido.sirena(0.03); }
  guiaMVD(R, L);
  simGente(dt, noche);
  poblarDiaMVD(R, dt);
  acontecimientosMVD(R, dt, noche);
  simSigilo(dt); simHorda(R, dt); simHeli(R, dt); // v13
  { const b = mvdA.cosas.find(q => q.id === 'bengala13'); if (b) b.visible = capMVD(R) === 3 && diasDe(R.t) >= 5 && !noche && !mvdHeli && !R.heliPerdido; }
  for (const z of zombis) {
    if (!z.vivo) continue;
    const d2 = (z.g.position.x - J.pos.x) ** 2 + (z.g.position.z - J.pos.z) ** 2;
    if (z.encerrado) {
      const tranca = mvd.puertas.find(q => q.id === z.encerrado && !q.abierto);
      // sin puerta con tranca (el boliche): queda quieto adentro hasta que entrás, te le acercás o lo lastimás (antes salía corriendo apenas arrancaba la partida)
      const suelta = tranca ? (L && L.id === z.encerrado) : ((L && L.id === z.encerrado) || d2 < 4.5 * 4.5 || z.vida < z.vidaMax);
      if (suelta) { z.encerrado = null; z.alerta = 9; z.velMult = 1; z.despierto = true; }
      else { z.velMult = 0; z.alerta = 0; }
      continue;
    }
    // v11: nadie persigue por persiguir. Se despiertan si te ven (más lejos de noche), si hacés ruido o si te acercás a uno tirado
    const vista = ((z.tirado ? 7 : (noche ? 15 : 11)) + (z.caliente ? (noche ? 4 : 2) : 0)) * sigiloK(z, noche); // v13: agachado, a oscuras o por la espalda te ven menos
    if (!z.despierto && (d2 < vista * vista || z.alerta > 0)) {
      z.despierto = true; z.tirado = false; z.alerta = Math.max(z.alerta, 6);
      // zonas calientes: si uno se despierta, se despiertan los de al lado (manada)
      if (z.caliente) for (const o of zombis) {
        if (!o.vivo || o === z || o.despierto || o.encerrado || o.caliente !== z.caliente) continue;
        const od = (o.g.position.x - z.g.position.x) ** 2 + (o.g.position.z - z.g.position.z) ** 2;
        if (od < 20 * 20) { o.despierto = true; o.tirado = false; o.alerta = Math.max(o.alerta, 5); }
      }
    }
    else if (z.despierto && !z.horda && d2 > (z.caliente && noche ? 54 : 46) * (z.caliente && noche ? 54 : 46) && z.alerta <= 0) z.despierto = false; // te perdieron
    if (!z.despierto) {
      z.velMult = 0;
      if (!z.tirado) { // deambula cerca de donde estaba
        const p = z.g.position; if (z.casaX === undefined) { z.casaX = p.x; z.casaZ = p.z; }
        if (!z.wT || (z.wT -= dt) <= 0) { z.wT = 3 + Math.random() * 5; const a = Math.random() * 6.28, r = Math.random() * (z.caliente ? 7 : 4); z.wX = z.casaX + Math.cos(a) * r; z.wZ = z.casaZ + Math.sin(a) * r; }
        const dx = z.wX - p.x, dz = z.wZ - p.z, dd = Math.hypot(dx, dz);
        if (dd > 0.3) { const s = Math.min(dd, 0.45 * dt), nx = p.x + dx / dd * s, nz = p.z + dz / dd * s; if (libre(nx, nz, 0.35)) { p.x = nx; p.z = nz; z.g.rotation.y = Math.atan2(dx, dz); } else z.wT = 0; }
      }
    }
  }
  if (noche) {
    if ((mvdRefT -= dt) <= 0) {
      mvdRefT = 22 + Math.random() * 14;
      let vivos = 0; for (const z of zombis) if (z.vivo) vivos++;
      if ((R.refNoche || 0) < 4 && vivos < 50) {
        const pts = mvd.refuerzos.filter(q => !enVistaMVD(q.x, q.z) && posValida(q.x, q.z));
        if (pts.length) { const q = pts[Math.random() * pts.length | 0]; const dd = diasDe(R.t), rt = Math.random(), z = spawnEn(dd >= 3 && rt < 0.12 ? 'explosivo' : dd >= 2 && rt < 0.24 ? 'griton' : dd >= 3 && rt < 0.34 ? 'escupidor' : rt < 0.6 ? 'corredor' : 'normal', q.x, q.z, { alerta: 4 }); /* v13: de noche salen los especiales */ if (z) { R.refNoche = (R.refNoche || 0) + 1; if ((q.x - J.pos.x) ** 2 + (q.z - J.pos.z) ** 2 < 70 * 70) aviso(q.tipo === 'alcantarilla' ? 'Se oye una tapa de alcantarilla' : 'Se oye un portón al fondo'); } }
      }
    }
  }
  const c = enMoto ? cercaEnMoto() : mvd.cercana(J.pos.x, J.pos.z, 1.7, J.pos.y);
  if (c !== mvdCerca) {
    mvdCerca = c; const b = $('hist-usar');
    const txtP = c ? (c.tipo === 'bajar' ? '🏍 Bajarte de la Yumbo' : c.tipo === 'moto' ? textoMoto() : c.tipo === 'lancha' ? '🚤 La OLIVIA del Tano' : c.tipo === 'pasaje' && enMoto ? (c.dest === 'B' ? '🏍 Ir al Puerto en moto' : '🏍 Volver al barrio en moto') : c.tipo === 'pasaje' ? (c.dest === 'B' ? '🚶 Ir al Puerto (Mercado y rambla)' : '🚶 Volver al barrio') : c.tipo === 'npc' ? 'Hablar con ' + c.npc.nombre : c.tipo === 'mision' ? 'Agarrar ' + c.m.cosa : c.tipo === 'cont' ? 'Revisar ' + c.mueble : c.tipo === 'nota' ? 'Leer nota' : c.tipo === 'secreto' ? 'Revisar' : c.tipo === 'puerta' ? (c.puerta.tipo === 'rompible' ? 'Echar la puerta' : 'Abrir la puerta') : c.tipo === 'alarma' ? 'Revisar el auto' : c.tipo === 'refugio' ? (c.r === 'catre' ? 'Catre: dormir, guardar, vecinos' : c.r === 'banco' ? 'Banco de trabajo' : c.r === 'radio' ? (R.ref.radio ? 'Escuchar la radio' : 'Arreglar la radio') : c.r === 'huerta' ? (R.ref.cosecha ? 'Cosechar la huerta' : 'La huerta') : 'La barricada') : c.tipo === 'bengala' ? '🔥 Prender la bengala' : R.piezas.length >= 3 ? 'Subir al furgón' : 'Furgón del Flaco (te faltan piezas)') : '';
    if (c) { b.innerHTML = `${movil ? '👆' : mandoActivo ? glifo(BT.A) : '<kbd>E</kbd>'} ${txtP}`; b.classList.remove('oculto'); interactuarFn = () => usarMVD(c); }
    else { b.classList.add('oculto'); interactuarFn = null; }
  }
  if (J.vida < 35 && R.mates > 0 && J.vida > 0) { R.mates--; J.vida = Math.min(J.vidaMax, J.vida + 40); aviso('Te tomaste un mate: +40'); sonido.plata(); hud(); }
  // v10.1: niebla (de noche y en Punta Carretas), zona segura de los comerciantes, la horda de la plaza
  const nieb = MAPA.atmo.densidad * (noche ? 2.2 : 1) * (zn.caliente ? 1.25 : 1); scene.fog.density += (nieb - scene.fog.density) * Math.min(1, dt * 0.6);
  if ((mvdTiroT -= dt) <= 0) for (const C of mvd.comerciantes) { if (C.id === 'chela' || C.id === 'facu') continue; for (const z of zombis) { if (!z.vivo || z.T.jefe) continue; const dx = z.g.position.x - C.centro.x, dz = z.g.position.z - C.centro.z, d2 = dx * dx + dz * dz; if (d2 < 8.5 * 8.5) {
      const p0 = pesos, dl = Math.sqrt(d2) || 1; herir(z, 9999, true, { x: dx / dl, y: 0, z: dz / dl }, 2); pesos = p0; sonido.revolver(); mvdTiroT = 0.55; gente.disparo(C.id, z.g.position.x, z.g.position.z);
      if (tiempo > mvdNpcAviso && (C.centro.x - J.pos.x) ** 2 + (C.centro.z - J.pos.z) ** 2 < 900) { mvdNpcAviso = tiempo + 6; aviso(C.nombre + ': ' + ['¡Fuera de acá, finado!', '¡Andá a morder a la DGI!', '¡Acá no se fía ni se muerde!', '¡Tomá, bicho!'][Math.random() * 4 | 0]); } break; } } if (mvdTiroT > 0) break; }
  if ((radioT -= dt) <= 0) { radioT = 70 + Math.random() * 50; aviso(RADIO[Math.random() * RADIO.length | 0]); }
  const pz = mvd.cosas.find(q => q.id === 'alijo1');
  if (pz && !R.eventos.plaza && (pz.p.x - J.pos.x) ** 2 + (pz.p.z - J.pos.z) ** 2 < 26 * 26) {
    R.eventos.plaza = 'activa';
    mvdPlaza = zombis.filter(z => z.vivo && z.caliente === 'plaza');
    for (const z of mvdPlaza) { z.despierto = true; z.tirado = false; z.alerta = Math.max(z.alerta, 8); z.velMult = 1; }
    aviso('¡La plaza está llena! Limpiala.'); sonido.oleada();
  }
  if (R.eventos.plaza === 'activa' && !mvdPlaza) mvdPlaza = zombis.filter(z => z.vivo && z.caliente === 'plaza');
  if (pz && R.eventos.plaza === 'activa' && mvdPlaza && mvdPlaza.every(z => !z.vivo)) { R.eventos.plaza = 'hecho'; pz.visible = true; mvd.refrescar(tiempo); mensaje('Plaza limpia', 'Quedó un alijo en el medio de la plazoleta', false, 2.2); sonido.objetivo(); guardarMVD(); }
  mvd.update(tiempo, dt, J.pos.x, J.pos.z, noche);
  if ((mvdGuardT += dt) > 15) { mvdGuardT = 0; guardarMVD(); }
  if ((mvdHudT -= dt) <= 0) { mvdHudT = 0.12; hudMVD(null, zn, noche); }
}
const BOTIN_TXT = { comida: 'Comida y yerba: +1 mate', botiquin: 'Botiquín: +50 de vida y un mate', balas: 'Balas para tus armas', petardos: '3 petardos de fin de año', molotov: '2 botellas de grappa (molotov)', materiales: 'Tablas y clavos: +2 vallas', nada: 'Nada. Ni una moneda.', plata: 'Unas monedas y una caja de balas' };
function usarMVD(c) {
  const R = mvdRun; if (!c || estado !== 'jugando') return;
  if (c.tipo === 'pasaje') { cruzarBarrio(c.dest, enMoto); return; }
  if (c.tipo === 'moto') { subirMoto(); return; } if (c.tipo === 'bajar') { bajarMoto(); return; } // v14
  if (c.tipo === 'lancha') { usarLancha(); return; } // v14
  if (c.tipo === 'bote') {
    const falta = Object.keys(PIEZAS).filter(k => !R.piezas.includes(k));
    if (falta.length) { aviso('Te falta ' + falta.map(k => PIEZAS[k]).join(', ')); sonido.clic(); return; }
    ganarMVD(); return;
  }
  if (c.tipo === 'refugio') { abrirRefugio(c.r); mvdCerca = null; return; } // v13
  if (c.tipo === 'bengala') { prenderBengala(c); mvdCerca = null; $('hist-usar').classList.add('oculto'); interactuarFn = null; return; }
  if (c.tipo === 'npc') { const n = gente.get(c.npc.id); if (n && n.visible) abrirDialogo(n); else abrirTrueque(c.npc); return; }
  if (c.tipo === 'puerta') {
    const P = c.puerta;
    if (P.tipo === 'rompible') { mvd.abrirPuerta(P.id); oir(c.p.x, c.p.z, 40); sonido.portazo ? sonido.portazo() : sonido.golpe(); aviso('¡Echaste la puerta! Hiciste un ruido de mil demonios'); }
    else if ((R.llaves || []).includes(P.tipo)) { mvd.abrirPuerta(P.id); aviso('Abriste con la llave'); sonido.clic(); }
    else { aviso('Está con llave'); sonido.clic(); }
    mvdCerca = null; $('hist-usar').classList.add('oculto'); interactuarFn = null; guardarMVD(); hud(); return;
  }
  if (c.tipo === 'alarma') { c.abierto = true; oir(c.p.x, c.p.z, 55); sonido.pito ? sonido.pito() : sonido.oleada(); aviso('¡Alarma de auto! Los de la zona se vienen encima'); mvdCerca = null; $('hist-usar').classList.add('oculto'); interactuarFn = null; R.abiertos.push(c.id); guardarMVD(); return; }
  c.abierto = true; mvdCerca = null; $('hist-usar').classList.add('oculto'); interactuarFn = null;
  if (c.tipo === 'mision') { R.abiertos.push(c.id); R.misiones[c.m.id] = 'encontrado'; c.visible = false; const N = mvd.comerciantes.find(q => q.id === c.m.npc); mensaje('¡' + c.m.cosa[0].toUpperCase() + c.m.cosa.slice(1) + '!', 'Llevásela a ' + N.nombre + ' (marcado en la brújula)', false); sonido.objetivo(); }
  else if (c.tipo === 'cont') { R.abiertos.push(c.id); botinMVD(c.botin); }
  else if (c.tipo === 'nota') { R.notas.push(c.n); const P = perfilMVD(); if (!P.notas.includes(c.n)) P.notas.push(c.n); sonido.clic(); abrirNotas(c.n, true); }
  else if (c.tipo === 'secreto') { R.secretos.push(c.s); const P = perfilMVD(); if (!P.secretos.includes(c.s)) P.secretos.push(c.s); secretoMVD(c.s); }
  mvd.refrescar(tiempo); guardarMVD(); hud();
}
function botinMVD(b) {
  const R = mvdRun;
  if (b.startsWith('pieza:')) { const k = b.slice(6); if (!R.piezas.includes(k)) R.piezas.push(k); mensaje('¡' + PIEZAS[k][0].toUpperCase() + PIEZAS[k].slice(1) + '!', R.piezas.length + '/3 piezas' + (R.piezas.length >= 3 ? ' · ¡al furgón del Flaco, portón norte!' : ''), false); sonido.objetivo ? sonido.objetivo() : sonido.plata(); return; }
  if (b.startsWith('llave:')) { const k = b.slice(6); R.llaves = R.llaves || []; if (!R.llaves.includes(k)) R.llaves.push(k); aviso('Encontraste una llave'); sonido.objetivo ? sonido.objetivo() : sonido.plata(); return; }
  if (b.startsWith('arma:')) { const id = b.slice(5); const nueva = !tiene.has(id); tiene.add(id); const a = A(id); if (a.tipo === 'fuego') { cargador[id] = cargMax(a); reserva[id] = (reserva[id] || 0) + a.cargador * 2; } armarBarra(); elegirArma(id); aviso((nueva ? '¡Nueva arma! ' : 'Más balas: ') + a.nombre); sonido.plata(); return; }
  if (b === 'alijo') { R.pesos = pesos += 90; lanzN.molotov += 2; J.blindaje = Math.min(100, J.blindaje + 50); for (const id of tiene) { const a = A(id); if (a.tipo === 'fuego' && reserva[id] !== Infinity) reserva[id] = (reserva[id] || 0) + a.cargador * 3; } hudLanz(); mensaje('★★ ¡Alijo!', '90 pesos, balas de sobra, 2 molotov y un chaleco', false); sonido.victoria(); return; }
  if (b === 'bengala') { R.bengala = true; mensaje('¡Bengalas de la Aduana!', 'Con esto el helicóptero te ve. Falta la antena en la radio del garaje', false, 2.6); sonido.objetivo(); return; } // v13
  if (botinB14(b)) return; // v14: nafta, el bidón de la lancha, la llave
  if (b === 'nota') b = 'balas';
  rarezaMVD();
  if (b === 'comida') { R.mates++; J.vida = Math.min(J.vidaMax, J.vida + 10); }
  if (b === 'botiquin') { R.mates++; J.vida = Math.min(J.vidaMax, J.vida + 50); }
  if (b === 'balas' || b === 'plata') for (const id of tiene) { const a = A(id); if (a.tipo === 'fuego' && reserva[id] !== Infinity) reserva[id] = Math.min(resMax(a) * 2, (reserva[id] || 0) + a.cargador * (b === 'plata' ? 1 : 2)); }
  if (b === 'petardos') lanzN.petardo = Math.min(LANZ.petardo.max + 2, lanzN.petardo + 3);
  if (b === 'molotov') lanzN.molotov = Math.min(LANZ.molotov.max + 2, lanzN.molotov + 2);
  if (b === 'materiales') vallasN += 2;
  hudLanz(); aviso(BOTIN_TXT[b] || b); b === 'nada' ? sonido.clic() : sonido.plata();
}
// v10.1: cada mueble puede traer algo más (raro 18 %, épico 5 %)
function rarezaMVD() {
  const r = Math.random();
  if (r < 0.05) { const k = Math.random() * 3 | 0; if (k === 0) { pesos += 120; } else if (k === 1) { J.vidaMax += 10; J.vida = J.vidaMax; } else { lanzN.molotov += 2; lanzN.petardo += 2; hudLanz(); }
    setTimeout(() => aviso('★★ ÉPICO: ' + ['120 pesos en un sobre', 'un alfajor Punta Ballena: +10 de vida máxima', '2 molotov y 2 petardos'][k]), 900); sonido.victoria(); }
  else if (r < 0.23) { const k = Math.random() * 3 | 0; if (k === 0) pesos += 40; else if (k === 1) J.blindaje = Math.min(100, J.blindaje + 35); else { J.vida = Math.min(J.vidaMax, J.vida + 30); mvdRun.mates++; }
    setTimeout(() => aviso('★ RARO: ' + ['40 pesos', 'una campera de cuero: +35 de blindaje', 'un termo lleno: +30 de vida y un mate'][k]), 900); }
}
function secretoMVD(id) {
  const S_ = SECRETOS.find(s => s[0] === id); mensaje('Secreto: ' + S_[4], S_[5], false); sonido.victoria ? sonido.victoria() : sonido.plata();
  if (id === 'tano') { tiene.add('escopeta'); const a = A('escopeta'); cargador.escopeta = cargMax(a); reserva.escopeta = (reserva.escopeta || 0) + a.cargador * 3; lanzN.molotov += 2; armarBarra(); hudLanz(); }
  if (id === 'obdulio') { J.vidaMax += 25; J.vida = J.vidaMax; }
  if (id === 'radio') mvdRun.radio = true;
  if (id === 'cuidacoches') J.blindaje = 100;
  if (id === 'plata') revisarSkins();
}
function ganarMVD(final = 'furgon') {
  if (enMoto) bajarMoto(true); // v14
  const R = mvdRun, P = perfilMVD(); ocultar('trueque'); refAbierto = null; OBJ.activo = false; agachar(false); estado = 'fin';
  if (!(P.finales = P.finales || []).includes(final)) P.finales.push(final); // v13: tres finales disparando = false; autoDisparo = false; if (document.pointerLockElement) document.exitPointerLock();
  P.ganado = (P.ganado || 0) + 1; const min = Math.round(R.t / 60); if (!P.mejor || min < P.mejor) P.mejor = min; P.run = null; perfil.bajas += bajas; guardarPerfil(perfil);
  $('hist-usar').classList.add('oculto'); interactuarFn = null;
  sonido.victoria(); mundo.fuegos(4); mundo.setAlba(1); capaJuego(false); $('mvd-hud').classList.add('oculto'); $('franjas').classList.add('on');
  mvdEsc = { t: 0, msg: 0, final }; scene.fog.density = MAPA.atmo.densidad; finNoche();
  $('fin').classList.add('victoria'); $('fin-titulo').textContent = final === 'lancha' ? '¡Zarpaste en la OLIVIA!' : final === 'heli' ? '¡Te sacó el Ejército!' : final === 'resistir' ? '¡El barrio resiste!' : '¡Te fuiste de Montevideo!';
  const GG = R.gente || {}, salvados = [GG.silvia && GG.silvia.estado === 'furgon' ? 'la maestra Silvia y dos gurises de 4º' : '', GG.marta && GG.marta.estado === 'curada' ? 'Marta, la farmacéutica' : ''].filter(Boolean);
  const V13 = vecinosEnRefugio(R).map(id => gente.get(id).def.nombre);
  if (final === 'lancha') $('fin-sub').innerHTML = textoLancha(R, min);
  else if (final === 'heli') $('fin-sub').innerHTML = `Solo en MVD: la bengala, la escalera y arriba, en <b>${min} min</b> (día ${diasDe(R.t)}).` + (V13.length ? `<br>En el helicóptero suben también: <b>${V13.join(', ')}</b>.` : '<br>Desde arriba, el barrio parece un mapa viejo.');
  else if (final === 'resistir') $('fin-sub').innerHTML = `Solo en MVD: el garaje del Pocho es ahora <b>el refugio de Ciudadela</b>. Día ${diasDe(R.t)}, ${R.ref.hordas} horda${R.ref.hordas === 1 ? '' : 's'} aguantada${R.ref.hordas === 1 ? '' : 's'}.<br>Se quedan con vos: <b>${V13.join(', ')}</b>. Montevideo resiste.`;
  else $('fin-sub').innerHTML = `Solo en MVD: saliste del barrio en <b>${min} min</b>.` + (salvados.length ? `<br>En la caja del furgón van con vos: <b>${salvados.join(' y ')}</b>.` : '');
  $('fin-stats').innerHTML = [[bajas, 'zombis'], [R.notas.length + '/' + NOTAS.length, 'notas'], [R.secretos.length + '/' + SECRETOS.length, 'secretos'], [R.abiertos.length, 'cosas revisadas'], [Object.values(R.gente || {}).filter(e => e.rep > 0).length, 'vecinos que te deben una']].map(([b, t]) => `<div><b>${b}</b><small>${t}</small></div>`).join('');
  $('fin-logros').innerHTML = `Escapes: ${P.ganado} · mejor tiempo ${P.mejor} min · finales: ${P.finales.length}/4 (${P.finales.map(f => ({ furgon: 'furgón', heli: 'helicóptero', resistir: 'resistir', lancha: 'lancha' })[f]).join(', ')})`; $('b-otra').textContent = 'Nueva partida';
  setTimeout(() => { mostrar('fin'); capaJuego(false); $('franjas').classList.remove('on'); }, 8200);
}
// ---- v10.1: comerciantes (trueque) y Doña Chela ----
const darBalas = (n = 2) => { for (const id of tiene) { const a = A(id); if (a.tipo === 'fuego' && reserva[id] !== Infinity) reserva[id] = (reserva[id] || 0) + a.cargador * n; } };
const pista = s => { if (!mvdRun.pistas.includes(s)) mvdRun.pistas.push(s); const S_ = SECRETOS.find(q => q[0] === s); aviso('Pista: ' + S_[4] + ' (marcado en el mapa)'); };
function ofertasDe(id) {
  const R = mvdRun, noHay = s => R.secretos.includes(s) || R.pistas.includes(s);
  if (id === 'ruben') return [
    { t: 'Balas para todos tus fierros', p: 40, f: () => darBalas(2) },
    { t: 'Yerba Canarias y un termo: +2 mates', p: 35, f: () => { R.mates += 2; } },
    { t: 'Petardos del 31 ×3', p: 30, f: () => { lanzN.petardo += 3; } },
    { t: 'Vendas: +40 de vida ya', p: 25, f: () => { J.vida = Math.min(J.vidaMax, J.vida + 40); } },
    { t: 'Pista: «lo que escondió el Tano»', p: 25, f: () => pista('tano'), no: noHay('tano') }];
  if (id === 'negra') return [
    { t: 'Cartuchos y balas (doble ración)', p: 70, f: () => darBalas(4) },
    { t: 'Chaleco de pescador: +60 de blindaje', p: 90, f: () => { J.blindaje = Math.min(100, J.blindaje + 60); } },
    { t: 'Bengalas que prenden: 2 molotov', p: 60, f: () => { lanzN.molotov += 2; } },
    { t: 'Pista: el mate de oro del faro', p: 40, f: () => pista('obdulio'), no: noHay('obdulio') },
    { t: 'Pista: lo que dejó el cuidacoches', p: 40, f: () => pista('cuidacoches'), no: noHay('cuidacoches') }];
  if (id === 'pocho') return [
    { t: 'Armar una molotov', p: 0, m: 2, f: () => { lanzN.molotov += 1; } },
    { t: 'Armar vendas: +1 mate', p: 10, m: 1, f: () => { R.mates += 1; } },
    { t: 'Chapa abulonada: +40 de blindaje', p: 40, m: 1, f: () => { J.blindaje = Math.min(100, J.blindaje + 40); } },
    { t: 'Tablas para tapiar: +2 vallas', p: 30, f: () => { vallasN += 2; } },
    { t: 'Pista: la radio de la 1B', p: 30, f: () => pista('radio'), no: noHay('radio') },
    { t: 'Pista: la celda del fondo', p: 50, f: () => pista('plata'), no: noHay('plata') },
    { t: 'Lata de nafta para la Yumbo (+50)', p: 30, f: () => { const M = motoR(); M.nafta = Math.min(100, M.nafta + 50); if (motoM) motoM.nafta = M.nafta; } }, // v14
    { t: 'Arreglar la Yumbo', p: 0, m: 2, f: () => { const M = motoR(); M.dano = 0; if (motoM) motoM.dano = 0; }, no: !(R.moto && R.moto.dano > 0) }];
  return [];
}
let tqC = null;
// ---- v12: diálogos con la gente del barrio ----
let dlgN = null, dlgResp = '', dlgCam = null;
const G_DLG = {
  get R() { return mvdRun; }, get dia() { return diasDe(mvdRun.t); }, get noche() { return nocheDe(mvdRun.t); },
  pesos: () => pesos, gastar(n) { pesos = Math.max(0, pesos - n); }, darPlata(n) { pesos += n; },
  chatarra: () => vallasN, gastarChatarra(n) { vallasN = Math.max(0, vallasN - n); }, darChatarra(n) { vallasN += n; },
  curar(n) { J.vida = Math.min(J.vidaMax, J.vida + n); }, blindaje(n) { J.blindaje = Math.min(100, J.blindaje + n); },
  darBalas(n) { darBalas(n); }, darBalasArma(id, n) { if (tiene.has(id) && reserva[id] !== Infinity) reserva[id] = (reserva[id] || 0) + n; else if (!tiene.has(id)) { mvdRun.balasGuardadas = mvdRun.balasGuardadas || {}; mvdRun.balasGuardadas[id] = (mvdRun.balasGuardadas[id] || 0) + n; } },
  darLanz(t, n) { lanzN[t] = (lanzN[t] || 0) + n; hudLanz(); },
  pista(id) { pista(id); }, llave(k) { const R = mvdRun; R.llaves = R.llaves || []; if (!R.llaves.includes(k)) R.llaves.push(k); },
  revelar(q) { const R = mvdRun; R.revelado = R.revelado || []; if (!R.revelado.includes(q)) R.revelado.push(q); },
  aviso(t) { aviso(t); }, mensaje(t, st) { mensaje(t, st, false, 2.4); }, sonido(k) { if (sonido[k]) sonido[k](); },
  lanz: t => lanzN[t] || 0, vidaMax(n) { J.vidaMax += n; J.vida = J.vidaMax; }, deLocalVivos: id => zombis.filter(z => z.vivo && z.deLocal === id).length,
  armaActual: () => armaSel, piezas: () => mvdRun.piezas.length, bajas: () => bajas,
  // un vivo te tira: daño, ruido que atrae finados y la gente se cubre
  disparoNpc(n, dano) { n.apunta = 1; gente.disparo(n.id, J.pos.x, J.pos.z); sonido.revolver(); dlgTiro = { n, dano, t: 0.35 }; oir(n.p.x, n.p.z, 45); gente.ruido(n.p.x, n.p.z, 25); },
  mudarAlFurgon(ids) { const R = mvdRun; R.alFurgon = (R.alFurgon || []).concat(ids); }
};
let dlgTiro = null;
function abrirDialogo(n) {
  if (!n || estado !== 'jugando') return;
  const E = estadoDe(G_DLG, n.id); E.dVisto = E.dVisto || diasDe(mvdRun.t);
  dlgN = n; dlgResp = '';
  estado = 'pausa'; soltarControles(); disparando = false; if (document.pointerLockElement) document.exitPointerLock();
  // la cámara se da vuelta suave hacia la cara del que habla
  const hx = n.p.x - J.pos.x, hz = n.p.z - J.pos.z, hy = n.y + 1.45 * n.esc + n.A.gy * n.esc - (J.pos.y + 1.6);
  dlgCam = { yaw: Math.atan2(-hx, -hz), pitch: Math.max(-0.5, Math.min(0.3, Math.atan2(hy, Math.hypot(hx, hz)))) };
  sonido.clic(); pintarDialogo(); mostrar('charla'); document.body.classList.add('con-dialogo');
}
function camDialogo(dt) {
  if (!dlgCam || !dlgN) return;
  let d = dlgCam.yaw - J.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); const k = Math.min(1, dt * 5);
  J.yaw += d * k; J.pitch += (dlgCam.pitch - J.pitch) * k;
}
function pintarDialogo() {
  const n = dlgN; if (!n) return;
  const D = dialogo(n, G_DLG), E = estadoDe(G_DLG, n.id);
  { const o = opcionRefugio(n, E); if (o) D.opciones.splice(Math.max(0, D.opciones.length - 1), 0, o); } // v13: invitarlo al refugio
  $('dlg-nom').textContent = n.def.nombre; $('dlg-tit').textContent = n.def.titulo;
  $('dlg-linea').textContent = '«' + (dlgResp || D.linea) + '»';
  $('dlg-plata').textContent = `$ ${pesos} · 🧉 ${mvdRun.mates} · chatarra ${vallasN} · ❤ ${Math.ceil(J.vida)}`;
  const box = $('dlg-ops'); box.innerHTML = '';
  D.opciones.forEach((o, i) => {
    const b = document.createElement('button'); b.className = 'sec dlg-op'; b.disabled = !!o.no;
    b.innerHTML = `<kbd>${i + 1}</kbd> ${o.t}${o.nota ? ` <small>· ${o.nota}</small>` : ''}`;
    b.onclick = e => { e.preventDefault(); elegirDialogo(o); };
    box.appendChild(b);
  });
}
function elegirDialogo(o) {
  const n = dlgN; if (!n || o.no) return;
  const E = estadoDe(G_DLG, n.id), r = o.f();
  E.charlas = (E.charlas || 0) + 1;
  hudLanz(); hud(); guardarMVD();
  if (r === 'fin') { cerrarDialogo(); return; }
  if (r === 'trueque') { const C = mvd.comerciantes.find(q => q.id === n.id); cerrarDialogo(true); if (C) abrirTrueque(C); return; }
  dlgResp = r || ''; sonido.clic(); pintarDialogo();
  if (dlgTiro) { cerrarDialogo(); }
}
function cerrarDialogo(sinSeguir) {
  if (!dlgN) return;
  dlgN.habla = 0.6; dlgN = null; dlgCam = null; document.body.classList.remove('con-dialogo'); ocultar('charla');
  if (!sinSeguir) seguir();
}
clic('b-dlg-chau', () => cerrarDialogo());
addEventListener('keydown', e => {
  if (!dlgN) return;
  if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); cerrarDialogo(); return; }
  const k = e.code.match(/^(?:Digit|Numpad)([1-9])$/); if (!k) return;
  const b = $('dlg-ops').children[+k[1] - 1]; e.preventDefault(); e.stopImmediatePropagation(); if (b && !b.disabled) b.click();
}, true);
// la vida de la gente: quién está, quién se fue, quién no aguantó (se llama desde simMVD)
let genteT = 0;
function simGente(dt, noche) {
  if (dlgTiro && (dlgTiro.t -= dt) <= 0) { const d = dlgTiro.dano, nn = dlgTiro.n; nn.apunta = 0.6; dlgTiro = null; recibirDano(d, nn.p.x, nn.p.z); aviso('¡Te dieron un tiro!'); }
  if ((genteT -= dt) > 0) return; genteT = 0.5;
  const R = mvdRun, dia = diasDe(R.t);
  // v12: lo que tiene dueño vivo (la caja del mostrador de Don Tito) no se saquea delante de él; si lo asaltaste con un fierro, te la deja
  for (const c of mvd.cosas) if (c.dueno) { const n = gente.get(c.dueno), E = (R.gente || {})[c.dueno] || {}; c.visible = !(n && n.visible) || !!E.caja; }
  for (const n of gente.lista) {
    const E = (R.gente || {})[n.id] || {}; let vis = true;
    if (n.def.soloDia && noche) vis = false;
    if (n.id === 'chueco' && E.estado === 'huyo' && E.dHuyo === dia) vis = false;
    if (n.id === 'marta') {
      if (E.estado === 'curada') { n.pose = 'parado'; n.def.rol = 'comerciante'; n.z.manchas[0].scale.setScalar(0.001); }
      else if (E.estado === 'convertida') vis = false;
      else { n.z.manchas[0].scale.setScalar(0.09); n.z.manchas[0].position.set(0.05, 0.25, 0.152); n.z.cSangre.setHex(0x7a1010);
        // si la viste y la dejaste, aguanta hasta la noche siguiente; después no
        if (E.dVisto && dia >= E.dVisto + 1 && noche && !E.estado) { E.estado = 'convertida'; vis = false; const z = spawnEn('normal', n.p.x, n.p.z, { alerta: 0, local: 'farmacia' }); if (z) { vestirZombi(z, 'normal', { atuendo: 'oficinista' }); z.cRemera.setHex(0xf2f2f2); z.encerrado = null; } if ((n.p.x - J.pos.x) ** 2 + (n.p.z - J.pos.z) ** 2 < 900) aviso('Se oye un grito en la farmacia…'); guardarMVD(); }
      }
    }
    if ((n.id === 'silvia' || n.id === 'lucia' || n.id === 'mateo')) {
      const S = (R.gente || {}).silvia || {};
      if (!S.comida && dia >= 4) { vis = false; if (!S.idos) { S.idos = true; R.gente = R.gente || {}; R.gente.silvia = S; } }
      if (S.estado === 'furgon' && !n.enFurgon) { // se mudan al portón norte, junto al furgón
        const k = ['silvia', 'lucia', 'mateo'].indexOf(n.id), e = mvdA.barrio.escape; n.p.set(e.x - 2.2 + k * 1.1, 0, e.z - 4.6 + (k === 1 ? 0.4 : 0)); n.y = mvd.sueloEn(n.p.x, n.p.z); n.yaw = Math.PI; n.pose = k ? 'nene' : 'parado'; n.enFurgon = true;
        const c = mvdA.cosas.find(q => q.id === 'g' + n.id); if (c) { c.p.set(n.p.x + Math.sin(n.yaw), 0, n.p.z + Math.cos(n.yaw)); c.L = null; }
      }
    }
    if (n.id === 'nati') n.pose = E.estado === 'grave' ? 'herida' : E.estado === 'ayudada' ? 'parado' : 'asustado';
    if (n.id === 'iglesias') n.pose = E.estado === 'rescatado' ? 'parado' : 'asustado';
    if (n.id === 'tito') n.pose = E.estado === 'echado' ? 'parado' : 'mostrador';
    if (n.id === 'walter') n.apunta = !E.estado || (E.estado === 'echado') ? Math.min(1, n.apunta + 0.2) : Math.max(0, n.apunta - 0.1);
    if (n.id === 'chueco') n.apunta = E.estado === 'amigo' ? 0 : (E.pago === dia ? 0.1 : 0.55);
    vis = genteB14(n, E, vis, dia, noche); // v14: cada uno en su barrio, y lo que pasó en el Puerto
    n.visible = vis;
    const c = mvd.cosas.find(q => q.tipo === 'npc' && q.npc.id === n.id); if (c) c.visible = vis;
  }
  refugioGente(R); // v13
}
function abrirTrueque(C) {
  if (mvdRun && mvdRun.guia === 2 && C.id === 'ruben') { mvdRun.guia = 3; sonido.objetivo(); }
  tqC = C; refAbierto = null; $('b-tq-volver').textContent = 'Seguir caminando'; const R = mvdRun;
  if (estado === 'jugando') { estado = 'pausa'; soltarControles(); if (document.pointerLockElement) document.exitPointerLock(); }
  $('tq-titulo').textContent = C.titulo; let linea = C.linea, of = ofertasDe(C.id);
  const Q = MISIONES.find(q => q.npc === C.id), est = Q && R.misiones[Q.id], misOf = [];
  if (Q) {
    if (!est) { linea = (C.id === 'chela' ? '' : C.linea + ' ') + Q.pide; misOf.push({ t: '📜 Misión: traer ' + Q.cosa + ' (' + Q.lugar + ')', p: 0, f: () => { R.misiones[Q.id] = 'buscando'; const c = mvdA.cosas.find(q => q.id === Q.id); c.visible = true; c.abierto = false; mvd.refrescar(tiempo); aviso('Misión: ' + Q.cosa + ' · ' + Q.lugar); } }); }
    else if (est === 'buscando') linea = Q.espera;
    else if (est === 'encontrado') { linea = Q.trae; misOf.push({ t: '🎁 Entregar ' + Q.cosa + ' · ' + Q.premio, p: 0, f: () => { R.misiones[Q.id] = 'hecha'; premioMision(Q.id); mensaje('Misión cumplida', C.nombre + ': ' + Q.premio, false); sonido.victoria(); } }); }
    else if (C.id === 'chela' || C.id === 'facu') linea = Q.gracias;
  }
  of = misOf.concat(of);
  $('tq-linea').textContent = '«' + linea + '»';
  $('tq-plata').textContent = `Tenés $ ${pesos} · chatarra ${vallasN} · 🧉 ${R.mates}`;
  const box = $('tq-ofertas'); box.innerHTML = '';
  for (const o of of) {
    const b = document.createElement('button'); b.className = 'sec'; const ok = !o.no && pesos >= o.p && vallasN >= (o.m || 0);
    b.textContent = o.t + (o.no ? ' · (ya la tenés)' : (o.p ? ` · $${o.p}` : '') + (o.m ? ` · ${o.m} chatarra` : '')); b.disabled = !ok;
    b.onclick = e => { e.preventDefault(); if (!ok) return; pesos -= o.p; vallasN -= (o.m || 0); o.f(); hudLanz(); sonido.plata(); guardarMVD(); hud(); abrirTrueque(C); };
    box.appendChild(b);
  }
  mostrar('trueque');
}
clic('b-tq-volver', () => { tqC = null; refAbierto = null; seguir(); });
function premioMision(id) {
  const R = mvdRun;
  if (id === 'brian') { R.mates += 2; pesos += 80; J.blindaje = Math.min(100, J.blindaje + 30); pista('cuidacoches'); pista('plata'); }
  if (id === 'termo') { tiene.add('revolver'); const a = A('revolver'); cargador.revolver = cargMax(a); reserva.revolver = (reserva.revolver || 0) + a.cargador * 4; darBalas(2); armarBarra(); }
  if (id === 'red') { J.vidaMax += 20; J.vida = J.vidaMax; }
  if (id === 'bateria') { lanzN.molotov += 3; const P = perfilMVD(); P.skins = P.skins || []; if (!P.skins.includes('chapa')) P.skins.push('chapa'); guardarPerfil(perfil); revisarSkins(); }
  if (id === 'pelota') { pista('radio'); pesos += 60; lanzN.petardo += 3; }
  hudLanz(); armarBarra();
}
// la radio de los sobrevivientes: cada tanto se escucha algo
const RADIO = ['📻 «…el furgón del Flaco sigue en el portón norte, repito, el portón norte…»', '📻 «…en el Cerro aguantamos, si alguien escucha, traigan pilas y yerba…»', '📻 «…no vayan a la plaza de Yi de noche, está llena, llena, LLENA…»', '📻 «…se pide a la población no salir de noche. Ni de día, bo.»', '📻 «…Peñarol y Nacional suspendidos hasta nuevo aviso. Y el aviso no va a venir…»', '📻 «…en el depósito de la aduana hay de todo, y de los malos también…»', '📻 «…el Pocho, el de la F-100, cambia cualquier cosa por chatarra…»', '📻 «…Marisa, si me escuchás, te espero en el portón. Firma: el Flaco.»'];
let radioT = 45;
// ---- v11.1: apertura (Día 0) y objetivo guiado ----
let mvdIntro = null, mvdAmbT = 4, mvdObjTxt = '';
const _iv = (x, y, z) => { const p = mvdA.aMundo(x, z); return new THREE.Vector3(p.x, y, p.z); }; // v12: barrio estirado
const INTRO_POS = new THREE.CatmullRomCurve3([_iv(-30, 28, -6), _iv(-16, 22, 9), _iv(-4, 15, 3), _iv(-4, 10.5, -12), _iv(-4, 6.2, -27), _iv(-12, 3.4, -34.2)]);
const INTRO_MIRA = new THREE.CatmullRomCurve3([_iv(-12, 2, 14), _iv(-10, 2, 14), _iv(-4, 2, -10), _iv(-4, 2, -30), _iv(-10, 2, -37), _iv(-12, 1.8, -40)]);
const INTRO_TXT = [[3, 'RADIO CARVE · 03:12', '«Última transmisión. Se pide a los vecinos del Cordón y la Ciudad Vieja que no salgan de sus casas.»'],
  [8, 'RADIO CARVE', '«…el Ejército se replegó al Cerro. Los hospitales no reciben más gente. Repito: no reciben más.»'],
  [13, 'FRECUENCIA PIRATA', '«…si alguien escucha: hay un furgón en el portón norte de Yi. Con nafta sale. Firma: el Flaco.»'],
  [17, '', '— la radio se corta —']];
function empezarIntro() {
  mvdIntro = { t: 0, k: 0 }; capaJuego(false); $('mvd-hud').classList.add('oculto'); $('franjas').classList.add('on'); $('intro-mvd').classList.remove('oculto');
  $('intro-txt').classList.remove('on'); $('intro-txt').innerHTML = ''; interactuarFn = () => terminarIntro(); $('hist-usar').classList.add('oculto');
  mensaje('Montevideo · Día 0', 'Barrio Cordón. La noche que se apagó todo.', true, 3.2); sonido.sirena(0.07);
}
function terminarIntro(silencio) {
  if (!mvdIntro) return; mvdIntro = null; camEscV = null; if (mvdRun) mvdRun.introVista = true;
  $('franjas').classList.remove('on'); $('intro-mvd').classList.add('oculto'); $('intro-txt').classList.remove('on');
  if (silencio) return;
  const f = $('fundido'); f.className = 'on'; setTimeout(() => { f.className = ''; }, 380);
  capaJuego(true); $('mvd-hud').classList.remove('oculto'); interactuarFn = null; mvdCerca = null;
  const s = mvdA.spawn; J.pos.x = s.x; J.pos.z = s.z; J.pos.y = mvdA.pisoEn(s.x, s.z); J.yaw = s.yaw; J.pitch = -0.05;
  sonido.despertar(); mensaje('Te despertás en el garaje del Pocho', 'Anoche te escondiste acá. Afuera, silencio. Demasiado.', false, 3.4); guardarMVD(); hud();
}
function animIntro(dt) {
  const I = mvdIntro; I.t += Math.min(dt, 0.05); const D = 18.5, k = Math.min(1, I.t / D), s = k * k * (3 - 2 * k);
  const pos = INTRO_POS.getPoint(s), m = INTRO_MIRA.getPoint(Math.min(1, s * 1.04)), dx = m.x - pos.x, dy = m.y - pos.y, dz = m.z - pos.z;
  camEscV = { pos, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) };
  while (I.k < INTRO_TXT.length && I.t >= INTRO_TXT[I.k][0]) { const [, a, b] = INTRO_TXT[I.k]; $('intro-txt').innerHTML = (a ? `<b>📻 ${a}</b>` : '') + b; $('intro-txt').classList.add('on'); if (I.k < 3) sonido.radio(); else sonido.estatica(); if (I.k === 0) sonido.perro(0.05); if (I.k === 1) sonido.gemido(0.06); if (I.k === 2) sonido.sirena(0.04); I.k++; }
  if (I.t > 16.4 && I.t - Math.min(dt, 0.05) <= 16.4) $('intro-txt').classList.remove('on');
  if (I.t > 18.6 && !I.negro) { I.negro = true; $('fundido').className = 'on'; }
  if (I.t > 20) terminarIntro();
}
clic('b-intro-saltar', () => terminarIntro());
addEventListener('keydown', e => { if (mvdIntro && ['Space', 'Enter', 'Escape', 'KeyE'].includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); terminarIntro(); } }, true);
addEventListener('pointerdown', () => { if (mvdIntro && mvdIntro.t > 0.6) terminarIntro(); }, true);
function guiaMVD(R, L) {
  let txt = '', p = null, fin = false;
  if (R.guia === 0) { const G = mvdA.locales.find(q => q.id === 'garaje'); if (L !== G && (J.pos.x - mvdA.spawn.x) ** 2 + (J.pos.z - mvdA.spawn.z) ** 2 > 16) { R.guia = 1; sonido.objetivo(); aviso('✔ Saliste del garaje'); } else { txt = 'Salí del garaje a la calle Ciudadela'; p = G.ent; } }
  if (R.guia === 1) { const C = mvdA.cosas.find(q => q.botin === 'arma:machete'); if (tiene.has('machete') || (C && C.abierto)) { R.guia = 2; sonido.objetivo(); aviso('✔ Ya tenés con qué defenderte'); } else { txt = 'Agarrá el machete en la Ferretería El Tornillo, al lado'; p = C.p; } }
  if (R.guia === 2) { const N = mvdA.cosas.find(q => q.tipo === 'npc' && q.npc.id === 'ruben'); txt = 'Hablá con Rubén, el kiosquero de la calle Yi'; p = N.p; }
  if (R.guia >= 3) { const O = objetivoHistoria(R); txt = O.txt; p = O.p || null; if (!p && R.piezas.length >= 3) { txt += ' · o el furgón del Flaco, portón norte'; p = mvdA.bote.p; } fin = true; } // v13: la historia por días
  if (guiaExtra) { const g = guiaExtra(R, txt, p, fin); if (g) { txt = g.txt; p = g.p; fin = true; } } // v14: la lancha y el Puerto
  if (p && barrioDe(p.x, p.z) !== barrioAct) { const ps = mvd.cosas.find(q => q.tipo === 'pasaje'); txt += barrioAct === 'B' ? ' · volvé al barrio por la Ciudadela' : ' · queda en el Puerto: andá por el pasaje de la calle del medio'; p = ps ? ps.p : p; } // v14: lo que queda en el otro barrio se marca en el pasaje
  mvdGuiaP = p;
  const d = p ? Math.round(Math.hypot(p.x - J.pos.x, p.z - J.pos.z)) : 0;
  const html = `<small>${fin ? 'Objetivo' : 'Primeros pasos · ' + (R.guia + 1) + '/3'}</small>${txt}${p ? ` · ${d} m` : ''}`;
  if (html !== mvdObjTxt) { mvdObjTxt = html; $('mvd-obj').innerHTML = html; }
}
let mvdGuiaP = null, guiaExtra = null;
// v13: los otros dos finales. El helicóptero sube con vos colgado de la escalera; el refugio: la cámara se aleja de la cortina al amanecer
function animFinal13(E, dt) {
  E.t += dt; const k = Math.min(1, E.t / 8), s = k * k * (3 - 2 * k);
  if (E.final === 'heli') {
    const H = heli13.g, h0 = H.position.clone(); H.position.y += dt * (2 + s * 6); H.position.z += dt * s * 14; H.rotation.x = -0.15 * s; heli13.animar(dt, tiempo); void h0;
    const pos = new THREE.Vector3(H.position.x + 9 - s * 3, H.position.y - 4 + s * 3, H.position.z - 14 - s * 6), mira = H.position;
    const dx = mira.x - pos.x, dy = mira.y - pos.y, dz = mira.z - pos.z; camEscV = { pos, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) };
    const L = [[0, '¡Arriba!', 'Te agarrás de la escalera y el piso se va'], [2.8, 'La Plazoleta Yi, chiquita', 'La bengala sigue prendida entre los finados'], [5.4, 'Rumbo al Cerro', 'Montevideo amanece desde el aire']];
    while (E.msg < L.length && E.t >= L[E.msg][0]) { mensaje(L[E.msg][1], L[E.msg][2], false); if (E.msg === 2) mundo.fuegos(2); E.msg++; }
  } else {
    const G = LG13(), c = puertaRefugio, out = new THREE.Vector3(3.5 - s * 2.5, 0, -G.p / 2 - 5.5 - s * 1.5).applyMatrix4(G.M);
    /* grúa: arranca a la altura de los ojos en la vereda de enfrente y sube por encima de la cortina (no se aleja: la calle es angosta) */ const pos = new THREE.Vector3(out.x, mvdA.sueloEn(out.x, out.z) + 1.7 + s * 11, out.z), mira = new THREE.Vector3(c.x, mvdA.sueloEn(c.x, c.z) + 1.6, c.z);
    const dx = mira.x - pos.x, dy = mira.y - pos.y, dz = mira.z - pos.z; camEscV = { pos, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) };
    const L = [[0, 'El refugio de Ciudadela', 'La cortina tapiada, la huerta, la radio prendida'], [2.8, 'Se quedan', 'Los vecinos, el Pocho y vos. Mañana se siembra de nuevo'], [5.4, 'Montevideo resiste', 'Radio Sarandí los anota: barrio que resiste']];
    while (E.msg < L.length && E.t >= L[E.msg][0]) { mensaje(L[E.msg][1], L[E.msg][2], false); if (E.msg >= 1) mundo.fuegos(3); E.msg++; }
  }
  if (E.t > 8.2) mvdEsc = null;
}
// la escapada: letterbox, la cámara deja el muelle, sube y mira cómo el pesquero se va al río mientras amanece
function animEscape(dt) {
  const E = mvdEsc; if (E.final === 'lancha') return animLancha14(E, dt); if (E.final === 'heli' || E.final === 'resistir') return animFinal13(E, dt); E.t += dt; const b = mvdA.bote.p, k = Math.min(1, E.t / 7.5), s = k * k * (3 - 2 * k);
  const pos = new THREE.Vector3(b.x + 7, 3.2 + s * 14, b.z - 10 - s * 4), mira = new THREE.Vector3(b.x, 1.6 + s * 2, b.z + s * 20);
  const dx = mira.x - pos.x, dy = mira.y - pos.y, dz = mira.z - pos.z;
  camEscV = { pos, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) };
  const L = [[0, '¡Arrancaste!', 'El furgón del Flaco tose, escupe humo… y sale por el portón'], [2.6, 'El barrio se queda atrás', 'La plazoleta, el conventillo, la seccional entre la niebla'], [5.2, 'Amanece sobre Montevideo', 'Marisa no llegó. Vos sí. Dale.']];
  while (E.msg < L.length && E.t >= L[E.msg][0]) { mensaje(L[E.msg][1], L[E.msg][2], false); if (E.msg === 1) mundo.fuegos(3); E.msg++; }
  if (E.t > 8.2) { mvdEsc = null; }
}
// ================= v13: EL REFUGIO, LAS NOCHES, LA HISTORIA POR DÍAS Y EL SIGILO =================
// Todo lo nuevo del modo vive acá; el resto del juego solo llama a estos ganchos (simRefugio, alAnochecer, alAmanecer, usarRefugio…).
const refNuevo = () => ({ catre: 0, banco: 0, radio: 0, huerta: 0, barricada: 0, barrHP: 0, cosecha: 0, hordas: 0, diaBono: 1, partes: [] });
let mvdHorda = null, mvdHeli = null, mvdNocheT = null, agachado = false, agachK = 0, ruidoJ = 0, pasosT = 0, mvdWalterT = 0;
const heli13 = crearHelicoptero(scene), bengala13 = crearBengala(scene);
const LG13 = () => mvdA.locales.find(l => l.id === 'garaje');
const puertaRefugio = new THREE.Vector3(); // afuera de la cortina, donde pega la horda
{ const G = LG13(); puertaRefugio.set(0, 0, -G.p / 2 - 0.9).applyMatrix4(G.M); const p = mvdA.aMundo(-7.6, 14); mvdA.cosas.push({ id: 'bengala13', tipo: 'bengala', p, y: mvdA.sueloEn(p.x, p.z) + 0.9, abierto: false, visible: false }); }
function nivelesVis(R) { const f = R.ref; return { catre: f.catre, banco: f.banco, radio: f.radio - 1, huerta: f.huerta, barricada: f.barricada }; }
function refrescarRefugio() { if (mvdRun && mvdRun.ref) mvdA.refugio.poner(nivelesVis(mvdRun)); }
const enRefugio = () => mvdA.adentroDe(J.pos.x, J.pos.z) === LG13();
const vecinosEnRefugio = R => Object.keys(VECINOS).filter(id => ((R.gente || {})[id] || {}).refugio);
function capMVD(R) { const f = R.ref; if (!f.radio) return 0; if (!R.bengala) return 1; if (f.radio < 2) return 2; return 3; }

// ---- la historia por días: el objetivo de la brújula ----
function objetivoHistoria(R) {
  const dia = diasDe(R.t), noche = nocheDe(R.t), cap = capMVD(R), G = LG13();
  if (mvdHeli) return { txt: mvdHeli.fase === 'llega' ? '¡Subí a la escalera del helicóptero!' : `Aguantá en la plazoleta: el helicóptero llega en ${Math.max(0, Math.ceil(60 - mvdHeli.t))} s`, p: mvdA.cosas.find(q => q.id === 'bengala13').p };
  if (mvdHorda && mvdHorda.vivos > 0) return { txt: R.ref.barricada ? `Defendé la cortina del garaje · barricada ${Math.max(0, Math.round(R.ref.barrHP / BARR_HP[R.ref.barricada] * 100))}% · quedan ${mvdHorda.vivos}` : `¡La horda viene por vos! Quedan ${mvdHorda.vivos}`, p: puertaRefugio };
  if (cap === 0) return { txt: 'Arreglá la radio del garaje (2 🪵 de chatarra)', p: G.centro };
  if (cap === 1) { const c = mvdA.cosas.find(q => q.botin === 'bengala'); return { txt: 'Conseguí una bengala roja en el depósito aduanero', p: c && c.p }; }
  if (cap === 2) return { txt: 'Poné la antena en la radio del garaje para hablar con el Comando', p: G.centro };
  if (dia < 5 || (dia === 5 && noche)) { const falta = Math.max(0, (4 * MVD_CICLO + MVD_NOCHE) - R.t); return { txt: `Sobreviví hasta el amanecer del día 5 · faltan ${Math.floor(falta / 60)}:${String(Math.floor(falta % 60)).padStart(2, '0')}`, p: null }; }
  if (!R.heliPerdido) return { txt: '¡Prendé la bengala en la fuente de la Plazoleta Yi!', p: mvdA.cosas.find(q => q.id === 'bengala13').p };
  return { txt: R.piezas.length >= 3 ? '¡Al furgón del Flaco, portón norte!' : `El helicóptero se fue. Juntá las piezas del furgón (${R.piezas.length}/3) o hacé fuerte el refugio`, p: R.piezas.length >= 3 ? mvdA.bote.p : null };
}

// ---- las noches ----
function alAnochecer(R, silencio) {
  const dia = diasDe(R.t), tipo = tipoNoche(dia), N = NOCHES[tipo];
  mvdNocheT = tipo;
  if (N.clima) { eventoOla = N.clima; clima.set(N.clima, J.pos); climaT = 0; if (N.clima === 'apagon') { mvdA.apagon(true); if (mvdB) mvdB.apagon(true); if (!silencio) sonido.apagon(); } else if (!silencio) sonido.trueno(); }
  if (N.horda && !(R.hordaHecha || []).includes(dia)) mvdHorda = { dia, t: silencio ? 6 : 14, n: N.horda + Math.max(0, dia - 5) * 3, salieron: 0, vivos: 0, lista: [] };
  if (!silencio) mensaje(N.nombre, `Noche ${dia}. ${N.sub}`, true, 2.6);
}
function finNoche() {
  if (eventoOla) { eventoOla = null; clima.set(null, J.pos); } mvdA.apagon(false); if (mvdB) mvdB.apagon(false); mvdNocheT = null;
}
function alAmanecer(R) {
  finNoche();
  const dia = diasDe(R.t), f = R.ref; if (f.diaBono >= dia) return; f.diaBono = dia;
  // lo que dejan la huerta y los vecinos cada mañana
  const V = vecinosEnRefugio(R), dejo = [];
  if (f.huerta) { const n = f.huerta * (V.includes('silvia') ? 2 : 1); f.cosecha = Math.min(8, f.cosecha + n); dejo.push(`la huerta dio ${n} 🥬`); }
  if (V.includes('marta')) { R.mates++; dejo.push('Marta: +1 🧉'); }
  if (V.includes('nati')) { lanzN.petardo = Math.min(LANZ.petardo.max + 2, lanzN.petardo + 2); dejo.push('Nati: +2 petardos'); }
  if (V.includes('hacha')) { lanzN.molotov = Math.min(LANZ.molotov.max + 2, lanzN.molotov + 1); dejo.push('El Hacha: +1 molotov'); }
  if (V.includes('walter')) { vallasN += 2; dejo.push('Walter: +2 🪵'); }
  if (f.barricada && f.barrHP < BARR_HP[f.barricada] && V.length) { f.barrHP = Math.min(BARR_HP[f.barricada], f.barrHP + 120 * V.length); dejo.push('arreglaron la barricada'); }
  hudLanz();
  if (dejo.length) setTimeout(() => { if (modoMVD && estado === 'jugando') aviso('🏚 En el refugio: ' + dejo.join(' · ')); }, 2600);
  if (f.radio && !f.partes.includes(dia)) setTimeout(() => { if (modoMVD && estado === 'jugando') { aviso('📻 Hay parte nuevo en la radio del garaje'); sonido.radio(); } }, 5200);
  if (dia === 5 && capMVD(R) === 3) setTimeout(() => { if (modoMVD && estado === 'jugando') mensaje('Día 5', '¡Hoy baja el helicóptero! Bengala en la fuente de la Plazoleta Yi', false, 3); }, 2400);
}

// ---- la horda: sale por las dos puntas de Ciudadela y va derecho a la cortina del garaje ----
const TIPOS_HORDA = dia => { const r = Math.random(); return r < 0.12 ? 'explosivo' : r < 0.22 ? 'griton' : r < 0.32 && dia >= 4 ? 'escupidor' : r < 0.55 ? 'corredor' : 'normal'; };
// v14: si la horda sale mientras estás en el Puerto, golpea la cortina sin vos (los vecinos aguantan como pueden)
function hordaAusente(R, H) {
  let muertos = 0; for (const z of H.lista) if (!z.vivo) muertos++;
  const quedan = Math.max(0, H.n - muertos), V = vecinosEnRefugio(R), f = R.ref, max = BARR_HP[f.barricada] || 0;
  let txt;
  if (f.barricada > 0 && f.barrHP > 0) {
    const dmg = Math.round(quedan * 38 * (V.includes('walter') ? 0.55 : 1) * Math.max(0.4, 1 - V.length * 0.08));
    f.barrHP = Math.max(0, f.barrHP - dmg);
    txt = f.barrHP > 0 ? `Mientras estabas en el Puerto, la horda le pegó a la cortina del garaje: barricada al ${Math.round(f.barrHP / max * 100)}%` : 'Mientras estabas en el Puerto, la horda rompió la barricada. Los vecinos se encerraron en el fondo y aguantaron';
  } else { const robo = Math.min(pesos, 40 + quedan * 4); pesos -= robo; R.pesos = pesos; f.cosecha = Math.floor((f.cosecha || 0) / 2); txt = `La horda pasó por el garaje sin barricada: revolvieron todo (−$${robo}${f.huerta ? ', media cosecha' : ''})`; }
  (R.hordaHecha = R.hordaHecha || []).push(H.dia); f.hordas++; OBJ.activo = false; H.objOn = false; mvdHorda = null;
  mensaje('La horda, sin vos', txt, true, 3.2); guardarMVD();
}
function simHorda(R, dt) {
  const H = mvdHorda; if (!H) return;
  if (barrioAct !== 'A') { if (H.salieron > 0 || (H.t -= dt) <= 0) hordaAusente(R, H); return; }
  if (H.salieron < H.n && (H.t -= dt) <= 0) {
    H.t = 1.1 + Math.random() * 0.8;
    if (H.salieron === 0) { mensaje('¡La horda!', R.ref.barricada ? 'Van para la cortina del garaje. Defendela desde adentro' : 'No tenés barricada: vienen por vos', true, 2.4); sonido.oleada(); sonido.rugido && sonido.rugido(0.6); }
    let vivos = 0; for (const z of zombis) if (z.vivo) vivos++;
    // tope de 50 en pantalla (iPhone): si está lleno, la horda reemplaza a un dormido lejano que no se ve
    if (vivos >= 50) { let mejor = -1, md = 40 * 40; for (let i = 0; i < zombis.length; i++) { const z = zombis[i]; if (!z.vivo || z.horda || z.T.jefe || z.alerta > 0) continue; const d = (z.g.position.x - J.pos.x) ** 2 + (z.g.position.z - J.pos.z) ** 2; if (d > md && !enVistaMVD(z.g.position.x, z.g.position.z)) { md = d; mejor = i; } } if (mejor >= 0) { quitarZombi(mejor); vivos--; } }
    if (vivos < 50) {
      const G = LG13(), lado = H.salieron % 2 ? 1 : -1, base = puertaRefugio, cand = [];
      for (let k = 0; k < 6; k++) { const x = base.x + lado * (34 + Math.random() * 14), z = base.z + (Math.random() - 0.5) * 4; if (!enVistaMVD(x, z) || (x - J.pos.x) ** 2 + (z - J.pos.z) ** 2 > 40 * 40) cand.push([x, z]); }
      for (const [x, zz] of cand) { const q = puntoLibre(x, zz); if (!q || !posValida(q[0], q[1])) continue;
        const z = spawnEn(TIPOS_HORDA(H.dia), q[0], q[1], { lugar: 'barrio', alerta: 9 }); if (!z) break;
        z.despierto = true; z.horda = true; z.velMult = 1; z.alObj = R.ref.barricada > 0 && R.ref.barrHP > 0; H.lista.push(z); H.salieron++; break; }
      void G;
    }
  }
  let vivos = 0; for (const z of H.lista) if (z.vivo) { vivos++; z.alerta = Math.max(z.alerta, 4); z.despierto = true; }
  H.vivos = vivos + (H.n - H.salieron);
  // la barricada: OBJ es la cortina; los de la horda le pegan hasta romperla
  const conBarr = R.ref.barricada > 0 && R.ref.barrHP > 0;
  /* la vida del OBJ se toma de la barricada al activarlo (no se hereda de otro uso del OBJ) */ OBJ.activo = conBarr && vivos > 0; if (!OBJ.activo) H.objOn = false; else if (!H.objOn) { H.objOn = true; OBJ.vida = R.ref.barrHP; OBJ.golpeT = -9; } if (OBJ.activo) { OBJ.x = puertaRefugio.x; OBJ.z = puertaRefugio.z; OBJ.r = 0.9; OBJ.caja = null; OBJ.k = 1; OBJ.vidaMax = BARR_HP[R.ref.barricada]; if (OBJ.vida !== R.ref.barrHP && OBJ.vida < R.ref.barrHP) R.ref.barrHP = Math.max(0, OBJ.vida); OBJ.vida = R.ref.barrHP; }
  if (R.ref.barricada > 0 && R.ref.barrHP <= 0 && !H.rota) { H.rota = true; OBJ.activo = false; H.objOn = false; for (const z of H.lista) z.alObj = false; mensaje('¡Rompieron la barricada!', 'Están entrando al garaje', true, 2.2); sonido.portazo(); shake = Math.max(shake, 0.5); }
  // Walter defiende la cortina con la escopeta
  if (vecinosEnRefugio(R).includes('walter') && (mvdWalterT -= dt) <= 0) {
    for (const z of H.lista) { if (!z.vivo) continue; const dx = z.g.position.x - puertaRefugio.x, dz = z.g.position.z - puertaRefugio.z, d2 = dx * dx + dz * dz;
      if (d2 < 9 * 9) { const dl = Math.sqrt(d2) || 1, p0 = pesos; herir(z, 70, Math.random() < 0.3, { x: dx / dl, y: 0, z: dz / dl }, 2); pesos = p0; sonido.escopeta(); gente.disparo('walter', z.g.position.x, z.g.position.z); mvdWalterT = 1.4; break; } }
  }
  if (H.salieron >= H.n && vivos === 0) {
    (R.hordaHecha = R.hordaHecha || []).push(H.dia); R.ref.hordas++; OBJ.activo = false; mvdHorda = null;
    pesos += 60; vallasN += 2; R.pesos = pesos; hudLanz(); mensaje('¡Aguantaste la horda!', '+$60 y 2 🪵 de chatarra que dejaron tirada' + (R.ref.barricada ? ` · barricada al ${Math.round(R.ref.barrHP / BARR_HP[R.ref.barricada] * 100)}%` : ''), false, 2.6); sonido.victoria(); guardarMVD();
  }
}

// ---- el refugio: cada puesto abre su panel (reusa la pantalla del trueque) ----
let refAbierto = null, refLinea = '';
function cobrarRef(o) { if (pesos < (o.p || 0) || vallasN < (o.m || 0)) return false; pesos -= o.p || 0; vallasN -= o.m || 0; mvdRun.pesos = pesos; return true; }
function dormir() {
  const R = mvdRun, noche = nocheDe(R.t);
  for (const z of zombis) if (z.vivo && z.despierto && (z.g.position.x - J.pos.x) ** 2 + (z.g.position.z - J.pos.z) ** 2 < 22 * 22) { refLinea = 'No podés dormir con finados despiertos tan cerca. Primero limpiá la zona.'; return false; }
  if (mvdHorda) { refLinea = 'Con la horda en la calle no se duerme. Aguantá la noche.'; return false; }
  const antes = R.t, base = Math.floor(R.t / MVD_CICLO) * MVD_CICLO;
  R.t = noche ? base + MVD_NOCHE + 1 : base + MVD_CICLO + 1; // de noche, hasta que amanece; de día, hasta que cae la noche
  const V = vecinosEnRefugio(R), lleno = R.ref.catre >= 1 || V.includes('iglesias');
  J.vida = lleno ? J.vidaMax : Math.min(J.vidaMax, J.vida + J.vidaMax * 0.6); if (V.includes('iglesias')) J.blindaje = Math.min(100, J.blindaje + 25);
  // sin barricada, de noche, alguno se puede meter mientras dormís
  if (noche && !R.ref.barricada && Math.random() < 0.5) setTimeout(() => { if (!modoMVD || estado !== 'jugando') return; const G = LG13(); for (let k = 0; k < 2; k++) { const q = puntoLibre(puertaRefugio.x + (Math.random() - 0.5) * 2, puertaRefugio.z); if (q) { const z = spawnEn('normal', q[0], q[1], { alerta: 9 }); if (z) { z.despierto = true; z.velMult = 1; } } } void G; mensaje('¡Te despertaron!', 'Se metió uno por la cortina. Sin barricada no se duerme tranquilo', true, 2.2); }, 1800);
  const f = $('fundido'); f.className = ''; void f.offsetWidth; f.className = noche ? 'dia' : 'noche';
  mensaje(noche ? 'Dormiste hasta que amaneció' : 'Dormiste una siesta larga', `${Math.round((R.t - antes) / 10) } horas de sueño · ${lleno ? 'vida llena' : '+60% de vida'} · partida guardada`, false, 2.4);
  sonido.despertar(); return true;
}
function abrirRefugio(k) {
  const R = mvdRun, f = R.ref; refAbierto = k;
  if (estado === 'jugando') { estado = 'pausa'; soltarControles(); if (document.pointerLockElement) document.exitPointerLock(); }
  const of = [], V = vecinosEnRefugio(R), dia = diasDe(R.t), noche = nocheDe(R.t);
  const mejora = (lista, nivel, al) => { const o = lista[nivel]; if (o) of.push({ t: o.t, p: o.p, m: o.m, f: () => { al(); sonido.madera ? sonido.madera() : sonido.clic(); refrescarRefugio(); } }); };
  let titulo = 'El refugio', linea = '';
  if (k === 'catre') {
    titulo = '🛏 El catre'; linea = V.length ? `En el garaje viven: ${V.map(id => gente.get(id).def.nombre).join(', ')}. ${V.map(id => VECINOS[id].aporta).join(' · ')}.` : 'Tu rincón en el garaje del Pocho. Si traés vecinos, cada mañana aportan algo.';
    of.push({ t: noche ? '😴 Dormir hasta que amanezca (guarda la partida)' : '😴 Dormir hasta la noche (guarda la partida)', p: 0, f: () => { if (dormir()) { guardarMVD(); refAbierto = null; seguir(); return 'cerrar'; } } });
    mejora(MEJORAS_REF.catre, f.catre, () => { f.catre++; });
  } else if (k === 'banco') {
    titulo = '🔧 El banco de trabajo'; linea = 'Chatarra, grappa y paciencia. Lo que armes acá es tuyo' + (f.banco ? ' (la prensa abarata las balas).' : '.');
    for (const r of RECETAS) {
      if (r.n1 && !f.banco) continue; if (r.unico && R.silenciador) { of.push({ t: r.t, no: true }); continue; }
      const m = r.mPrensa && f.banco ? r.mPrensa : r.m;
      of.push({ t: r.t, p: r.p, m, f: () => {
        if (r.id === 'molotov') lanzN.molotov = Math.min(LANZ.molotov.max + 2, lanzN.molotov + 2);
        if (r.id === 'petardos') lanzN.petardo = Math.min(LANZ.petardo.max + 2, lanzN.petardo + 3);
        if (r.id === 'balas') darBalas(2);
        if (r.id === 'botiquin') R.mates++;
        if (r.id === 'silenciador') { R.silenciador = true; aviso('🔇 La pistola ahora casi no hace ruido'); }
        if (r.id === 'trampa') { lanzN.petardo = Math.min(LANZ.petardo.max + 2, lanzN.petardo + 2); R.trampas = (R.trampas || 0) + 1; }
        sonido.recarga(); } });
    }
    mejora(MEJORAS_REF.banco, f.banco, () => { f.banco++; });
  } else if (k === 'radio') {
    titulo = '📻 La radio';
    if (!f.radio) linea = 'La radio a válvulas del Pocho. No prende: le faltan cables y una pila de auto. Con un poco de chatarra la revivís.';
    else { const i = Math.min(dia, 6) - 1; linea = RADIO_DIAS[i]; if (!f.partes.includes(dia)) { f.partes.push(dia); sonido.estatica(); }
      if (dia >= 3 && dia <= 5 && !(R.puerto && R.puerto.zarpo)) { linea += '  …y en otra frecuencia, una voz ronca: «Acá el Tano Ferreyra, de la lancha OLIVIA. Salgo de la escollera del Puerto para Colonia apenas consiga nafta. Hay lugar para tres. Cambio.»'; const P = P14(); if (!P.radio) { P.radio = true; aviso('📻 Nueva salida: la OLIVIA, en el Puerto'); } }
      const tn = tipoNoche(dia + (noche ? 0 : 1)); if (f.radio >= 2) linea += `  — Pronóstico del Comando para la próxima noche: ${NOCHES[tn].nombre.toLowerCase()}.`; }
    mejora(MEJORAS_REF.radio, f.radio, () => { f.radio++; if (f.radio === 1) { mensaje('¡La radio anda!', 'Escuchala: hay una salida que no es el furgón', false, 2.4); sonido.radio(); } else { mensaje('Antena arriba', 'El Comando te tiene anotado: día 5 al amanecer, Plazoleta Yi', false, 2.6); sonido.objetivo(); } });
    if (f.radio >= 2 && dia >= 6 && !noche) {
      const ok = f.barricada >= 3 && f.huerta >= 1 && V.length >= 2;
      of.push({ t: '🏚 Decirle al Comando que el barrio se queda y resiste', nota: ok ? '' : 'necesitás barricada de rejas, huerta y 2 vecinos', no: !ok, p: 0, f: () => { refAbierto = null; ganarMVD('resistir'); return 'cerrar'; } });
    }
  } else if (k === 'huerta') {
    titulo = '🥬 La huerta'; linea = !f.huerta ? 'Dos cajones de palet con tierra negra y una lámpara de cultivo. Falta sembrar.' : `Lechuga, acelga y tomate. Cada mañana da ${f.huerta * (V.includes('silvia') ? 2 : 1)} 🥬. Para cosechar: ${f.cosecha}.`;
    if (f.cosecha > 0) of.push({ t: `🥬 Cosechar ${f.cosecha} (cada una: +1 🧉 y +15 de vida)`, p: 0, f: () => { R.mates += f.cosecha; J.vida = Math.min(J.vidaMax, J.vida + 15 * f.cosecha); f.cosecha = 0; sonido.plata(); } });
    mejora(MEJORAS_REF.huerta, f.huerta, () => { f.huerta++; if (f.huerta === 1) f.cosecha++; });
  } else if (k === 'barricada') {
    const max = BARR_HP[f.barricada]; titulo = '🧱 La barricada de la cortina';
    linea = !f.barricada ? 'La cortina del garaje sola no para a nadie. Tapiala antes de la noche 3: viene una horda.' : `Aguante ${Math.round(f.barrHP)} / ${max}. ${mvdHorda ? '¡La están golpeando!' : 'Las hordas le pegan acá; vos defendela desde adentro.'}`;
    if (f.barricada && f.barrHP < max) of.push({ t: '🔨 Reforzar lo roto (vuelve al 100%)', m: 1, p: 0, f: () => { f.barrHP = max; if (OBJ.activo) OBJ.vida = max; if (mvdHorda) { mvdHorda.rota = false; for (const z of mvdHorda.lista) if (z.vivo) z.alObj = true; } } });
    mejora(MEJORAS_REF.barricada, f.barricada, () => { f.barricada++; f.barrHP = BARR_HP[f.barricada]; });
  }
  $('tq-titulo').textContent = titulo; $('tq-linea').textContent = refLinea || linea; refLinea = '';
  $('tq-plata').textContent = `Tenés $ ${pesos} · 🪵 chatarra ${vallasN} · 🧉 ${R.mates} · día ${dia}${noche ? ' (noche)' : ''}`;
  const box = $('tq-ofertas'); box.innerHTML = '';
  for (const o of of) {
    const b = document.createElement('button'); b.className = 'sec'; const ok = !o.no && pesos >= (o.p || 0) && vallasN >= (o.m || 0);
    b.textContent = o.t + (o.no && !o.nota ? ' · (ya lo tenés)' : '') + (o.nota ? ` · ${o.nota}` : '') + (!o.no && o.p ? ` · $${o.p}` : '') + (!o.no && o.m ? ` · ${o.m} 🪵` : ''); b.disabled = !ok;
    b.onclick = e => { e.preventDefault(); if (!ok) return; if (!cobrarRef(o)) return; const r = o.f(); hudLanz(); guardarMVD(); hud(); if (r === 'cerrar') return; if (refAbierto) abrirRefugio(refAbierto); };
    box.appendChild(b);
  }
  $('b-tq-volver').textContent = 'Listo';
  mostrar('trueque');
}

// ---- los vecinos: invitarlos al refugio (opción extra en la charla) y ubicarlos adentro ----
function opcionRefugio(n, E) {
  const V = VECINOS[n.id]; if (!V || E.refugio || !V.cuando(E) || !mvdRun.ref) return null;
  return { t: '🏚 ' + V.invita, nota: V.aporta, f: () => { E.refugio = true; E.rep += 1; aviso('🏚 ' + n.def.nombre + ' se muda al garaje del Pocho'); sonido.objetivo(); for (const id of [n.id, ...(V.con || [])]) { const q = gente.get(id); if (q) q.enRefugio = false; } genteT = 0; return V.si; } };
}
function ubicarEnRefugio(n, k) {
  const G = LG13(), [x, z, ry] = LUGARES_VECINOS[k % LUGARES_VECINOS.length];
  const p = new THREE.Vector3(x, 0, z).applyMatrix4(G.M), q = new THREE.Vector3(x - Math.sin(ry), 0, z - Math.cos(ry)).applyMatrix4(G.M);
  n.p.set(p.x, 0, p.z); n.y = mvdA.sueloEn(p.x, p.z); n.yaw = Math.atan2(q.x - p.x, q.z - p.z); n.yaw0 = n.yaw; n.enRefugio = true;
  if (!n.donde0) n.donde0 = n.def.donde; n.def.donde = { local: 'garaje', x, z, ry };
  if (n.pose === 'herida' || n.pose === 'mostrador' || n.pose === 'botella' || n.pose === 'asustado' || n.pose === 'apoyado') n.pose = 'parado';
  n.apunta = 0;
  const c = mvdA.cosas.find(cc => cc.tipo === 'npc' && cc.npc.id === n.id); if (c) { c.p.set(n.p.x + Math.sin(n.yaw) * 1.05, 0, n.p.z + Math.cos(n.yaw) * 1.05); c.L = G; }
}
function refugioGente(R) { // corre adentro de simGente: muda a los que dijeron que sí
  let k = 0;
  for (const id of Object.keys(VECINOS)) { const E = (R.gente || {})[id]; if (!E || !E.refugio) continue;
    for (const nid of [id, ...(VECINOS[id].con || [])]) { const n = gente.get(nid); if (!n) continue; if (!n.enRefugio) ubicarEnRefugio(n, k); n.visible = true; k++; const c = mvdA.cosas.find(cc => cc.tipo === 'npc' && cc.npc.id === nid); if (c) c.visible = true; } }
}

// ---- el helicóptero: bengala en la fuente, 60 s de aguante y la escalera ----
function prenderBengala(c) {
  const R = mvdRun; if (mvdHeli) return;
  mvdHeli = { t: 0, fase: 'aguante', olaT: 2, sale: 0, x: c.p.x, z: c.p.z };
  bengala13.g.position.set(c.p.x, mvdA.sueloEn(c.p.x, c.p.z), c.p.z); bengala13.g.visible = true;
  c.abierto = true; mvdA.refrescar(tiempo); sonido.bengala(); oir(c.p.x, c.p.z, 70);
  mensaje('¡Bengala prendida!', 'Toda la plazoleta la vio. Los vivos… y los otros. Aguantá 60 segundos', true, 2.8);
  for (const z of zombis) if (z.vivo && (z.g.position.x - c.p.x) ** 2 + (z.g.position.z - c.p.z) ** 2 < 45 * 45) { z.despierto = true; z.tirado = false; z.alerta = 9; z.velMult = 1; }
  void R;
}
function simHeli(R, dt) {
  const H = mvdHeli; if (!H) return;
  H.t += dt;
  if (bengala13.g.visible) { const b = bengala13.g.position; if (Math.random() < 0.6) ef.llama(b.x, b.y + 0.45, b.z); if (Math.random() < 0.25) ef.humoColor(b.x, b.y + 0.6, b.z, 1, 1.0, 0.25, 0.2, 1.2); bengala13.brillo.material.opacity = 0.28 + Math.random() * 0.18; }
  if (H.fase === 'aguante') {
    if ((H.olaT -= dt) <= 0 && H.t < 52) { H.olaT = 5.5; let vivos = 0; for (const z of zombis) if (z.vivo) vivos++;
      for (let k = 0; k < 3 && vivos + k < 50; k++) { const a = Math.random() * 6.28, q = puntoLibre(H.x + Math.cos(a) * 26, H.z + Math.sin(a) * 18); if (q && posValida(q[0], q[1])) { const z = spawnEn(TIPOS_HORDA(6), q[0], q[1], { lugar: 'barrio', alerta: 9 }); if (z) { z.despierto = true; z.velMult = 1; } } } }
    if (H.t > 48 && !heli13.g.visible) { heli13.g.visible = true; sonido.helicoptero(); aviso('🚁 ¡Se oye el helicóptero!'); }
    if (H.t >= 60) { H.fase = 'llega'; mensaje('¡Bajó la escalera!', 'Corré a la fuente y subí', false, 2.2); }
  }
  if (heli13.g.visible) {
    const k = Math.min(1, Math.max(0, (H.t - 48) / 12)), s = k * k * (3 - 2 * k), y0 = mvdA.sueloEn(H.x, H.z);
    heli13.g.position.set(H.x + 2, y0 + 60 - s * 52, H.z + 70 - s * 70); heli13.g.rotation.set(0.12 * (1 - s), Math.PI, 0.05 * Math.sin(tiempo * 0.7));
    heli13.animar(dt, tiempo); if ((H.sonT = (H.sonT || 0) - dt) <= 0) { H.sonT = 3; sonido.helicoptero(); }
  }
  if (H.fase === 'llega' && (J.pos.x - H.x - 2) ** 2 + (J.pos.z - H.z) ** 2 < 4.5 * 4.5) { H.fase = 'sube'; ganarMVD('heli'); }
  // si te alejás demasiado, el helicóptero se va sin vos
  if (H.fase !== 'sube' && H.t > 20 && (J.pos.x - H.x) ** 2 + (J.pos.z - H.z) ** 2 > 60 * 60) { mvdHeli = null; heli13.g.visible = false; bengala13.g.visible = false; R.heliPerdido = true; mensaje('El helicóptero se fue', 'No te vio en la plazoleta. Queda el furgón… o quedarse', true, 3); guardarMVD(); }
}

// ---- sigilo: agacharse, el ruido que hacés y el remate por la espalda ----
function sigiloK(z, noche) { // multiplica la distancia a la que te ven
  let k = 1; if (agachK > 0.5) k *= 0.5; if (eventoOla === 'apagon') k *= 0.7; else if (eventoOla === 'temporal') k *= 0.8;
  const fx = Math.sin(z.g.rotation.y), fz = Math.cos(z.g.rotation.y), dx = J.pos.x - z.g.position.x, dz = J.pos.z - z.g.position.z, d = Math.hypot(dx, dz) || 1;
  if ((fx * dx + fz * dz) / d < -0.2) k *= 0.55; // a la espalda ve poco
  void noche; return k;
}
function agachar(v) { if (!modoMVD || estado !== 'jugando' || enMoto) v = false; agachado = v === undefined ? !agachado : v; $('b-agachar') && $('b-agachar').classList.toggle('on', agachado); }
function simSigilo(dt) {
  agachK += ((agachado ? 1 : 0) - agachK) * Math.min(1, dt * 9);
  ruidoJ = Math.max(0, ruidoJ - dt * 18);
  // correr hace ruido (pasos); caminar casi nada; agachado, nada
  if (J.mov > 0.9 && !agachado && (pasosT -= dt) <= 0) { pasosT = 0.45; oir(J.pos.x, J.pos.z, 10); }
}
function rematarSigilo(z) { // golpe cuerpo a cuerpo a uno que no te vio, agachado: muere sin ruido
  return modoMVD && agachK > 0.5 && !z.despierto && !z.T.jefe;
}

// ---- HUD: brújula, mapita, inventario ----
const PUNTOS_C = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
$('mvd-hud').classList.toggle('tactil', movil);
const mapaCv = $('mvd-mapa'), mapaG = mapaCv ? mapaCv.getContext('2d') : null;
function hudMVD(l, zn, noche) {
  const R = mvdRun, yaw = J.yaw;
  // brújula: la cinta corre con el yaw (norte = río); marcas para el bote y piezas conocidas
  let html = ''; const deg = yaw * 180 / Math.PI;
  for (let k = -2; k <= 10; k++) { const a = k * 45, rel = ((a + deg + 540) % 360) - 180; if (Math.abs(rel) < 80) html += `<b style="left:${50 + rel / 1.6}%">${PUNTOS_C[((k % 8) + 8) % 8]}</b>`; }
  const marca = (p, cls) => { const ang = Math.atan2(-(p.x - J.pos.x), -(p.z - J.pos.z)), rel = ((((ang - yaw) * 180 / Math.PI) + 540) % 360) - 180; if (Math.abs(rel) < 80) html += `<i class="${cls}" style="left:${50 - rel / 1.6}%"></i>`; };
  marca(mvd.bote.p, 'bote'); if (mvdGuiaP) marca(mvdGuiaP, 'obj');
  if (barrioAct === 'A') { // v15 · 18 de Julio: la primera vez que llegás a la avenida te enterás del puesto del Ejército; queda marcado hasta que lo abrís
    if (!R.v15) { const zq = mvd.zona(J.pos.x, J.pos.z).id; if (zq === 'av18' || zq === 'cagancha') { R.v15 = true; aviso('18 de Julio · El Ejército dejó un puesto sanitario en la Plaza Cagancha (marcado en la brújula)'); sonido.objetivo(); } }
    if (R.v15) { const c = mvd.cosas.find(q => q.id === 'ejercito15'); if (c && !c.abierto) marca(c.p, 'pieza'); } }
  for (const c of mvd.cosas) if ((c.tipo === 'secreto' && R.pistas.includes(c.s) && !c.abierto) || (c.tipo === 'mision' && c.visible && !c.abierto) || (c.tipo === 'npc' && MISIONES.some(q => q.npc === c.npc.id && R.misiones[q.id] === 'encontrado'))) marca(c.p, 'pieza');
  if (R.radio) for (const c of mvd.cosas) if (c.tipo === 'cont' && c.botin.startsWith('pieza:') && !c.abierto) marca(c.p, 'pieza');
  $('mvd-cinta').innerHTML = html;
  $('mvd-inv').innerHTML = `<span>🧉 ${R.mates}</span><span>🪵 ${vallasN}</span><span>🗝 ${R.piezas.length}/3</span><span>📜 ${R.notas.length}/${NOTAS.length}</span><span>✦ ${R.secretos.length}/${SECRETOS.length}</span><span class="${noche ? 'noche' : ''}">${noche ? '🌙 Noche' : '☀️ Día'} ${diasDe(R.t)}</span>${R.bengala ? '<span>🧨 bengala</span>' : ''}<span class="ruido r${ruidoJ > 30 ? 3 : ruidoJ > 11 ? 2 : ruidoJ > 2 ? 1 : 0}">${agachado ? '🥷' : '🔊'} ${'▮'.repeat(ruidoJ > 30 ? 3 : ruidoJ > 11 ? 2 : ruidoJ > 2 ? 1 : 0)}${'▯'.repeat(3 - (ruidoJ > 30 ? 3 : ruidoJ > 11 ? 2 : ruidoJ > 2 ? 1 : 0))}</span>`; // v13: medidor de ruido
  if (!mapaG) return;
  const g = mapaG, W = mapaCv.width, E = W / 110, cs = Math.cos(yaw), sn = Math.sin(yaw);
  const pt = (x, z) => { const dx = x - J.pos.x, dz = z - J.pos.z; return [W / 2 + (dx * cs - dz * sn) * E, W / 2 + (dx * sn + dz * cs) * E]; };
  g.clearRect(0, 0, W, W); g.fillStyle = 'rgba(10,14,22,0.72)'; g.beginPath(); g.arc(W / 2, W / 2, W / 2 - 1, 0, 7); g.fill();
  g.save(); g.beginPath(); g.arc(W / 2, W / 2, W / 2 - 2, 0, 7); g.clip();
  g.fillStyle = 'rgba(70,70,78,0.7)'; for (const Mz of mvd.barrio.cuadras) { const [x0, y0] = pt(Mz.x0, Mz.z0), [x1, y1] = pt(Mz.x1, Mz.z1); g.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)); }
  // v12: lo que te contó la gente queda marcado: zonas calientes (rojo), alcantarillas y portones (anillos), la valija
  if (R.revelado && R.revelado.length) { const rv = R.revelado, todo = rv.includes('todo'), ZQ = { plaza: 'plaza', poli: 'e', dep: 'dep', asador: 'mercado', garita: 'terminal', lancha: 'escollera' };
    g.fillStyle = 'rgba(255,40,30,0.22)'; g.strokeStyle = 'rgba(255,80,60,0.6)'; g.lineWidth = 1;
    for (const q of mvd.barrio.zonas) { const k = Object.keys(ZQ).find(kk => ZQ[kk] === q.id); if (!k || !(todo || rv.includes(k))) continue; const P = [pt(q.x0, q.z0), pt(q.x1, q.z0), pt(q.x1, q.z1), pt(q.x0, q.z1)]; g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (const p of P) g.lineTo(p[0], p[1]); g.closePath(); g.fill(); g.stroke(); }
    if (todo || rv.includes('refuerzos') || rv.includes('alcan')) { g.strokeStyle = 'rgba(255,140,60,0.9)'; g.lineWidth = 1.5; for (const q of mvd.refuerzos) { const [x, y] = pt(q.x, q.z); g.beginPath(); g.arc(x, y, q.tipo === 'alcantarilla' ? 3.5 : 5, 0, 6.3); g.stroke(); } }
    if (rv.includes('valija')) { const c = mvd.cosas.find(q => q.id === 'alijo2'); if (c && !c.abierto) { const [x, y] = pt(c.p.x, c.p.z); g.strokeStyle = '#ffd040'; g.lineWidth = 2; g.strokeRect(x - 4, y - 4, 8, 8); } } }
  g.fillStyle = 'rgba(200,190,170,0.7)'; for (const L of mvd.locales) { const [x, y] = pt(L.centro.x, L.centro.z); g.fillRect(x - 4, y - 4, 8, 8); }
  { const G = LG13(), [x, y] = pt(G.centro.x, G.centro.z); g.fillStyle = '#5aff7a'; g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x - 6, y); g.lineTo(x - 4, y); g.lineTo(x - 4, y + 5); g.lineTo(x + 4, y + 5); g.lineTo(x + 4, y); g.lineTo(x + 6, y); g.fill(); } // v13: el refugio
  for (const c of mvd.cosas) { if (c.tipo === 'refugio') continue; if (c.abierto && c.tipo !== 'bote' && c.tipo !== 'npc') continue; if (c.visible === false) continue; if (c.tipo === 'secreto' && !R.pistas.includes(c.s)) continue; const [x, y] = pt(c.p.x, c.p.z), k = c.tipo === 'npc' ? 5 : 3; g.fillStyle = c.tipo === 'bote' ? '#ff4a3a' : c.tipo === 'npc' ? '#40e0ff' : c.tipo === 'secreto' ? '#50ff80' : c.tipo === 'nota' || c.tipo === 'mision' ? '#e8eef8' : (R.radio && (c.botin || '').startsWith('pieza:')) ? '#ffd040' : 'rgba(255,200,80,0.55)'; g.fillRect(x - k / 2, y - k / 2, k, k); }
  g.fillStyle = '#ff3030'; for (const z of zombis) if (z.vivo) { const [x, y] = pt(z.g.position.x, z.g.position.z); g.fillRect(x - 1.5, y - 1.5, 3, 3); }
  g.restore(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(W / 2, W / 2 - 6); g.lineTo(W / 2 - 4, W / 2 + 4); g.lineTo(W / 2 + 4, W / 2 + 4); g.fill();
}
// ---- notas ----
function abrirNotas(n, desdeJuego) {
  const P = perfilMVD(), vistas = modoMVD && mvdRun ? mvdRun.notas : P.notas;
  $('notas-lista').innerHTML = NOTAS.map((N, k) => vistas.includes(k) || P.notas.includes(k) ? `<button data-n="${k}" class="${k === n ? 'sel' : ''}">${N[3]}</button>` : `<button disabled>— sin encontrar —</button>`).join('');
  { const RR = modoMVD && mvdRun ? mvdRun : (P.run || null), mis = RR && RR.misiones ? RR.misiones : {}; $('misiones-lista').innerHTML = '<b>Misiones</b> ' + MISIONES.map(Q => { const e = mis[Q.id]; return `<span class="mis ${e || 'nada'}">${e === 'hecha' ? '✔' : e === 'encontrado' ? '🎁' : e === 'buscando' ? '🔎' : '·'} ${e ? Q.cosa : '???'}${e === 'buscando' ? ' — ' + Q.lugar : e === 'encontrado' ? ' — volvé con quien te la pidió' : ''}</span>`; }).join(''); }
  const N = NOTAS[n]; $('notas-texto').innerHTML = N ? `<h3>${N[3]}</h3><p>${N[4]}</p>` : `<p>${P.notas.length}/${NOTAS.length} notas encontradas. Están en los locales y sobre la rambla.</p>`;
  document.querySelectorAll('#notas-lista [data-n]').forEach(b => b.onclick = () => abrirNotas(+b.dataset.n, desdeJuego));
  mvdDesdeNota = desdeJuego;
  if (desdeJuego && estado === 'jugando') { estado = 'pausa'; soltarControles(); if (document.pointerLockElement) document.exitPointerLock(); }
  mostrar('notas');
}
clic('b-notas-volver', () => { if (mvdDesdeNota && modoMVD) { mvdDesdeNota = false; seguir(); } else if (modoMVD && estado === 'pausa') mostrar('pausa'); else mostrar(modoMVD ? 'pausa' : 'mvd'); });
clic('b-notas2', () => abrirNotas(-1, false));
clic('b-mvd', () => { pintarMVD(); mostrar('mvd'); });
function pintarMVD() { const P = perfilMVD(); $('b-mvd-seguir').classList.toggle('oculto', !P.run); $('mvd-info').innerHTML = `Notas: ${P.notas.length}/${NOTAS.length} · Secretos: ${P.secretos.length}/${SECRETOS.length} · Escapes: ${P.ganado || 0}${P.run ? ` · Partida guardada: ${P.run.piezas.length}/3 piezas` : ''}`; }
clic('b-mvd-seguir', () => jugarMVD(true));
clic('b-mvd-nueva', () => { const P = perfilMVD(); if (P.run && !confirm('¿Empezar de cero? Se pierde la partida guardada.')) return; jugarMVD(false); });
clic('b-mvd-notas', () => abrirNotas(-1, false));
clic('b-mvd-volver', () => mostrar('inicio'));

// ================= v14: EL PUERTO · la gente, la nafta, el bidón y la lancha (cuarto final) =================
// El estado del Puerto vive en R.puerto; la moto en R.moto. Todo se engancha al resto con ganchos chicos (simGente, colocar, botín, usar, ganar).
function P14() { const R = mvdRun; return R.puerto || (R.puerto = { asador: 'vivo', llave: false, bidon: false, pasajeros: [], dispuestos: [], conoce: false }); }
function motoR() { const R = mvdRun; return R.moto || (R.moto = { tiene: false, nafta: 45, dano: 0, x: null, z: null, yaw: 0, barrio: 'A' }); }
const SITIO_FACU = { barrio: 'B', local: 'pescaderia', x: 1.75, z: 1.2, ry: -0.7 };
function ponerGenteB(n, D) { // mueve a alguien de la gente del Puerto a otro lugar (y su cosa para hablarle)
  if (!n.donde0) n.donde0 = n.def.donde; n.def.donde = D;
  const r = aLocalB(D.local, D.x, D.z), f = new THREE.Vector3(0, 0, -1).transformDirection(r.L.M), yaw = Math.atan2(f.x, f.z) + (D.ry || 0);
  n.p.set(r.p.x, 0, r.p.z); n.y = PISO_B + 0.044; n.yaw = yaw; n.yaw0 = yaw;
  const c = genteCosasB.find(q => q.id === 'g' + n.id); if (c) { c.p.set(n.p.x + Math.sin(yaw) * 1.05, 0, n.p.z + Math.cos(yaw) * 1.05); c.L = LOCALES_B.find(l => l.id === D.local); }
}
Object.defineProperty(G_DLG, 'P', { get: P14 });
Object.assign(G_DLG, {
  tieneMoto: () => !!(mvdRun && mvdRun.moto && mvdRun.moto.tiene),
  darNafta(n) { const M = motoR(); M.nafta = Math.min(100, M.nafta + n); aviso('⛽ +' + n + ' de nafta para la moto'); },
  armaGrande: () => ['escopeta', 'recortada', 'fal', 'metralleta', 'rifle'].includes(armaSel),
  moverGente(id) { const n = gente.get(id); if (n && id === 'facundo') { ponerGenteB(n, SITIO_FACU); genteT = 0; } },
  ocultarGente(id) { const n = gente.get(id); if (n) n.visible = false; genteT = 0; },
  anotar(id) { const P = P14(); if (!P.dispuestos.includes(id)) P.dispuestos.push(id); },
  candidatos() { // quiénes pueden subir a la OLIVIA: los del Puerto que aceptaron y los vecinos de tu refugio
    const R = mvdRun, P = P14(), GG = R.gente || {}, out = [];
    for (const id of P.dispuestos) {
      if (id === 'facundo' && P.facu !== 'conRosa') continue;
      if (id === 'rosa' && !['verdad', 'conFacu'].includes((GG.rosa || {}).estado)) continue;
      if (id === 'gallego' && (GG.gallego || {}).estado === 'robado') continue;
      out.push({ id, nombre: gente.get(id).def.nombre });
    }
    for (const id of vecinosEnRefugio(R)) out.push({ id, nombre: gente.get(id).def.nombre + ' (del refugio)' });
    for (const id of P.pasajeros.slice()) if (!out.some(c => c.id === id)) P.pasajeros.splice(P.pasajeros.indexOf(id), 1);
    return out;
  },
  zarpar() { setTimeout(zarparLancha, 60); }
});
// la gente del Puerto en simGente: cada uno se ve solo en su barrio; Facundo y Rosa según lo que hiciste
function genteB14(n, E, vis, dia, noche) {
  const enB = (n.def.donde.barrio || (n.donde0 && n.donde0.barrio)) === 'B';
  if (enB !== (barrioAct === 'B')) vis = false;
  if (!enB || !mvdRun) return vis;
  const P = P14(), GG = mvdRun.gente || {};
  if (P.facu === 'conRosa' && noche && dia > (P.facuDia || 0)) { // la noche siguiente, Facundo se da vuelta en la trastienda
    P.facu = 'convertido'; const Ro = GG.rosa || (GG.rosa = { rep: 0, charlas: 0 }); Ro.estado = 'convertida';
    P.pasajeros = P.pasajeros.filter(q => q !== 'rosa' && q !== 'facundo'); P.dispuestos = P.dispuestos.filter(q => q !== 'rosa' && q !== 'facundo');
    if (barrioAct === 'B') { zombisB14(mvdRun); aviso('Un grito desde la pescadería… y después nada'); }
  }
  if (n.id === 'facundo') { if (P.facu === 'muerto' || P.facu === 'convertido') vis = false; n.pose = 'herida'; }
  if (n.id === 'rosa' && E.estado === 'convertida') vis = false;
  if (n.id === 'gallego') n.pose = E.estado === 'robado' ? 'asustado' : 'parado';
  if (n.id === 'tano') n.pose = noche ? 'radio' : 'apoyado';
  return vis;
}
// al cargar: Facundo vuelve a donde lo dejaste
function genteCargada14(R) { const P = R.puerto; if (P && P.facu === 'conRosa') { const n = gente.get('facundo'); if (n) ponerGenteB(n, SITIO_FACU); } }
// los dos convertidos de la pescadería (una sola vez cada uno: si los mataste, no vuelven)
function zombisB14(R) {
  const P = R.puerto; if (barrioAct !== 'B' || !P || P.facu !== 'convertido') return; P.zm = P.zm || [];
  for (const [id, nid, at] of [['Prosa', 'rosa', 'abuela'], ['Pfacu', 'facundo', 'portuario']]) {
    if (P.zm.includes(id) || zombis.some(z => z.vivo && z.srcZ === id)) continue;
    const n = gente.get(nid); const z = spawnEn('normal', n.p.x, n.p.z, { local: 'pescaderia', atuendo: at, _id: id }); if (z) { z.encerrado = 'pescaderia'; if (nid === 'rosa') z.cRemera && z.cRemera.setHex(0x2a6aa8); }
  }
}
function botinB14(b) {
  if (b === 'nafta') { G_DLG.darNafta(40); if (!G_DLG.tieneMoto()) aviso('⛽ Una lata de nafta (si conseguís la moto del Pocho, le sirve)'); sonido.plata(); return true; }
  if (b === 'bidon14') { P14().bidon = true; mensaje('¡El bidón de 20 litros!', 'Nafta para la OLIVIA: llevalo a la escollera', false, 2.6); sonido.objetivo(); return true; }
  return false;
}
function usarLancha() {
  const P = P14(); P.conoce = true;
  if (!P.llave || !P.bidon) { aviso('La OLIVIA: falta ' + [!P.llave && 'la llave (la tiene el Asador, en el Mercado)', !P.bidon && 'el bidón de nafta (contenedor azul de la terminal)'].filter(Boolean).join(' y ')); sonido.clic(); return; }
  const t = gente.get('tano'); if (!P.solo && t && t.visible) { abrirDialogo(t); return; }
  zarparLancha();
}
function zarparLancha() { if (estado !== 'jugando' && estado !== 'pausa') return; if (dlgN) cerrarDialogo(true); const P = P14(); if (P.solo) P.pasajeros = []; P.zarpo = true; ganarMVD('lancha'); }
function textoLancha(R, min) {
  const P = P14(), GG = R.gente || {}, nom = id => (gente.get(id) || { def: { nombre: id } }).def.nombre;
  let s = `Solo en MVD: la OLIVIA sale de la escollera rumbo a Colonia, en <b>${min} min</b> (día ${diasDe(R.t)}).`;
  if (P.solo) s += '<br>Sin el Tano y sin nadie: vos solo con el timón y el río marrón.';
  else s += '<br>Al timón, el Tano Ferreyra.' + (P.pasajeros.length ? ` Van con vos: <b>${P.pasajeros.map(nom).join(', ')}</b>.` : ' Nadie más quiso venir.');
  if (P.pasajeros.includes('facundo')) s += '<br>A mitad del río, Facundo tose. Doña Rosa le agarra la mano y no lo suelta.';
  if ((GG.rosa || {}).estado === 'mentira') s += '<br>En la pescadería, Doña Rosa espera un barco que no va a volver.';
  if (P.asador === 'muerto') s += '<br>Atrás queda el Mercado del Puerto, en silencio por primera vez.';
  return s;
}
// objetivos de la OLIVIA: una vez que sabés de la lancha (la radio, la libreta o el Tano), el objetivo te lleva paso a paso:
// el bidón de la terminal → la llave del Asador → el Tano en la escollera. En el Puerto manda siempre; en el barrio, cuando no hay nada más urgente
guiaExtra = (R, txt, p) => {
  const P = R.puerto; if (!P || P.zarpo || mvdHeli || (mvdHorda && mvdHorda.vivos > 0)) return null;
  if (asadorZ && asadorZ.vivo) return { txt: '¡El Asador! Esquivá la cuchilla de costado y hacelo chocar contra una columna', p: null };
  if (!P.conoce && !P.radio && barrioAct !== 'B') return null;
  if (barrioAct !== 'B' && p) return null;
  const B = (x, z) => aMundoB(x, z);
  if (!P.conoce) return { txt: (barrioAct === 'B' ? 'Buscá la escollera' : 'Andá al Puerto') + ': el Tano Ferreyra sale para Colonia en la OLIVIA', p: B(-43.6, 58) };
  if (!P.bidon) { const c = mvdB && mvdB.cosas.find(q => q.botin === 'bidon14'); return { txt: 'OLIVIA · Conseguí nafta: el bidón grande está en el contenedor azul de la terminal', p: c ? c.p : B(33, 6.5) }; }
  if (!P.llave) return { txt: 'OLIVIA · La llave la tiene El Asador, adentro del Mercado del Puerto', p: B(0, 0) };
  return { txt: P.solo ? 'OLIVIA · Ya tenés nafta y llave: soltá amarras en la escollera' : 'OLIVIA · Ya tenés nafta y llave: hablá con el Tano y zarpá', p: B(-43.6, 58.5) };
};
// la escapada por el río: la cámara se queda en la punta de la escollera y la lancha se aleja hacia el amanecer
function animLancha14(E, dt) {
  E.t += dt; const L = mvdB && mvdB.lancha; if (!L) { if (E.t > 8.2) mvdEsc = null; return; }
  if (!E.l0) { E.l0 = L.position.clone(); E.r0 = L.rotation.y; E.abordo = abordoOlivia(); E.humo = 0; if (mvdB.cabos) mvdB.cabos.visible = false; sonido.motor(true, 0.35, 0.6); }
  const k = Math.min(1, E.t / 8), s = k * k * (3 - 2 * k), a = k * k;
  L.position.x = E.l0.x + a * 22; L.position.z = E.l0.z + a * 70; L.rotation.y = E.r0 + s * 0.32; L.rotation.z = -s * (1 - s) * 0.25; L.position.y = E.l0.y + Math.sin(E.t * 1.4) * 0.06; L.rotation.x = -0.05 * Math.min(1, E.t);
  const S = mvdB.LANCHA.sube, pos = new THREE.Vector3(S.x + 0.6 + s * 0.4, PISO_B + 2.3 + s * 4, S.z - 6.5 - s * 3), mira = new THREE.Vector3(L.position.x, L.position.y + 1.2, L.position.z);
  const dx = mira.x - pos.x, dy = mira.y - pos.y, dz = mira.z - pos.z; camEscV = { pos, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) };
  const LL = [[0, '¡Zarpamos!', 'La OLIVIA tose, escupe humo… y se suelta de la escollera'], [2.8, 'El Puerto se queda atrás', 'El faro, la grúa, la torre del Mercado entre la niebla'], [5.4, 'Rumbo a Colonia', 'El río está limpio. Los finados no nadan']];
  while (E.msg < LL.length && E.t >= LL[E.msg][0]) { mensaje(LL[E.msg][1], LL[E.msg][2], false); if (E.msg === 1) mundo.fuegos(2); E.msg++; }
  // el Tano al timón y los que suben, en sus puestos (siguen a la lancha); estela y humo del fuera de borda
  L.updateMatrixWorld(true);
  for (const [n, q] of E.abordo) { _v14.set(q.x, q.y, q.z).applyMatrix4(L.matrixWorld); n.p.set(_v14.x, 0, _v14.z); n.y = _v14.y; n.yaw = q.yaw + L.rotation.y; }
  sonido.motor(true, 0.35 + s * 0.5, 0.6 + s * 0.3);
  E.humo -= dt; if (E.humo <= 0) { E.humo = 0.05; _v14.set((Math.random() - 0.5) * 1.6, 0, -4.3).applyMatrix4(L.matrixWorld); ef.humoBoca(_v14.x, PISO_B - 1.5, _v14.z, Math.sin(L.rotation.y) * -2, 0.4, Math.cos(L.rotation.y) * -2, 1, 0.6 + s * 0.6); }
  if (E.t > 8.2) { mvdEsc = null; sonido.motor(false); for (const [n] of E.abordo) n.siempre = false; }
}
const _v14 = new THREE.Vector3();
// quiénes suben a la OLIVIA: el Tano (si no lo encañonaste) y hasta tres pasajeros
function abordoOlivia() {
  const P = P14(), out = [], add = (id, q, pose) => { const n = gente.get(id); if (!n) return; n.visible = true; n.siempre = true; n.pose = pose; n.apunta = 0; n.saluda = 0; out.push([n, q]); };
  if (!P.solo) add('tano', PUESTOS_OLIVIA.timon, 'apoyado');
  (P.pasajeros || []).slice(0, 3).forEach((id, i) => add(id, PUESTOS_OLIVIA.bancos[i], 'sentada'));
  return out;
}
// ================= v14: LA YUMBO DEL POCHO (moto) =================
// Física en moto.js; acá: subir/bajar, controles (stick = acelerar/frenar y doblar), cámara con el manubrio, ruido que atrae,
// nafta y daño, atropellos (con la física de golpes de siempre) y cruzar de barrio con la moto.
const motoC = { id: 'moto14', tipo: 'moto', p: new THREE.Vector3(), y: 0, abierto: false, visible: true };
function motoSitioInicial() { const G = LG13(), p = new THREE.Vector3(2.4, 0, -G.p / 2 - 1.6).applyMatrix4(G.M); const q = puntoLibre(p.x, p.z) || [p.x, p.z]; let mej = 0, yaw = 0; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; let d = 0; while (d < 12 && posValida(q[0] - Math.sin(a) * (d + 0.5), q[1] - Math.cos(a) * (d + 0.5))) d += 0.5; if (d > mej) { mej = d; yaw = a; } } return { x: q[0], z: q[1], yaw }; } // mirando a la calle más larga
// la cosa para subirse vive en el barrio donde está estacionada
function motoCosa() {
  for (const L of [mvdA.cosas, mvdB && mvdB.cosas]) if (L) { const i = L.indexOf(motoC); if (i >= 0) L.splice(i, 1); }
  const M = mvdRun && motoR(); motoV.g.visible = false; if (!M || !modoMVD) return;
  if (M.x === null) { const s = motoSitioInicial(); M.x = s.x; M.z = s.z; M.yaw = s.yaw; M.barrio = 'A'; }
  if (M.barrio !== barrioAct) return;
  motoV.g.visible = true; const y = mvd.pisoEn(M.x, M.z);
  if (!enMoto) { motoC.p.set(M.x, 0, M.z); motoC.y = y + 1.0; mvd.cosas.push(motoC); motoV.pose(M.x, y, M.z, M.yaw, 0, 0.35, 0, 0, true); }
}
function textoMoto() { const M = motoR(); return M.dano >= 100 ? '🏍 La Yumbo está rota (el Pocho la arregla)' : M.nafta <= 0 ? '🏍 La Yumbo: sin nafta' : '🏍 Subirte a la Yumbo · ⛽ ' + Math.round(M.nafta) + '%'; }
function subirMoto() {
  const M = motoR();
  if (M.dano >= 100) { aviso('La Yumbo no da más. Hablá con el Pocho: con 2 de chatarra te la arregla'); sonido.clic(); return; }
  if (!M.tiene) { M.tiene = true; mensaje('La Yumbo del Pocho', 'Stick: acelerar, frenar y doblar · hace ruido: los finados la oyen', false, 3); }
  enMoto = true; agachar(false); disparando = false; cargaT = 0;
  motoM = { x: M.x, z: M.z, y: mvd.pisoEn(M.x, M.z), yaw: M.yaw, v: 0, vx: 0, vz: 0, giro: 0, inc: 0, rodar: 0, nafta: M.nafta, dano: M.dano, derrape: 0 };
  J.pos.set(motoM.x, motoM.y, motoM.z); J.px = J.pos.x; J.pz = J.pos.z; J.py = J.pos.y; J.yaw = M.yaw; motoYaw0 = M.yaw; motoLook = 0; J.pitch = -0.2;
  const i = mvd.cosas.indexOf(motoC); if (i >= 0) mvd.cosas.splice(i, 1);
  document.body.classList.add('en-moto'); mvdCerca = null; interactuarFn = null;
  if (M.nafta > 0) { sonido.arranque(); setTimeout(() => enMoto && sonido.motor(true, 0, 0), 380); }
  hudMoto(); guardarMVD();
}
function bajarMoto(silencio) {
  if (!enMoto) return; const M = motoR(), m = motoM; enMoto = false; document.body.classList.remove('en-moto'); sonido.motor(false);
  M.x = m.x; M.z = m.z; M.yaw = m.yaw; M.nafta = m.nafta; M.dano = m.dano; M.barrio = barrioAct;
  if (!silencio) { // te bajás para el costado izquierdo (si hay lugar)
    for (const s of [1, -1, 0]) { const lx = Math.cos(m.yaw) * -0.95 * s, lz = -Math.sin(m.yaw) * -0.95 * s; if (s === 0 || posValida(m.x + lx, m.z + lz, m.y)) { J.pos.x = m.x + lx; J.pos.z = m.z + lz; break; } }
    J.pos.y = mvd.pisoEn(J.pos.x, J.pos.z); J.px = J.pos.x; J.pz = J.pos.z;
  }
  motoM = null; motoRoll = 0; mvdCerca = null; interactuarFn = null; $('hist-usar').classList.add('oculto'); motoCosa(); hudMoto(); if (!silencio) guardarMVD();
}
// un paso de física en moto (reemplaza a moverJugador)
function moverMoto(dt) {
  const m = motoM; let ac = -joy.y, gi = joy.x;
  if (teclas.KeyW || teclas.ArrowUp) ac += 1; if (teclas.KeyS || teclas.ArrowDown) ac -= 1; if (teclas.KeyD || teclas.ArrowRight) gi += 1; if (teclas.KeyA || teclas.ArrowLeft) gi -= 1;
  if (mandoActivo) { /* el mando ya escribe en joy */ }
  ac = Math.max(-1, Math.min(1, ac)); gi = Math.max(-1, Math.min(1, gi));
  if (Math.abs(ac) < 0.12) ac = 0; if (Math.abs(gi) < 0.08) gi = 0;
  const v0 = m.v, choque = pasoMoto(m, { acel: ac, giro: gi }, dt, (x, z, y) => posValida(x, z, y), (x, z, y) => mvd.pisoEn(x, z, y));
  // la cámara sigue el rumbo; si mirás para el costado, vuelve sola cuando andás
  motoLook += ((J.yaw - motoYaw0 + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  motoLook *= Math.max(0, 1 - dt * (Math.abs(m.v) > 2 ? 1.6 : 0.2)); J.yaw = m.yaw + motoLook; motoYaw0 = J.yaw;
  J.pos.x = m.x; J.pos.z = m.z; J.pos.y = m.y; J.mov = 0; motoRoll = m.inc * 0.6;
  // nafta: gasta más acelerando; sin nafta, rueda hasta frenar
  if (m.nafta > 0) { m.nafta = Math.max(0, m.nafta - dt * (0.12 + Math.max(0, ac) * 0.42)); if (m.nafta <= 0) { aviso('⛽ ¡Se quedó sin nafta! Conseguí una lata (Aduana, el Gallego, el Pocho)'); sonido.motor(false); } }
  // choques: rebote, daño a la moto y, si es fuerte, a vos
  if (choque > 3.2) {
    const k = Math.min(1, choque / 14); m.dano = Math.min(100, m.dano + (choque - 2.5) * 3.2); shake = Math.max(shake, 0.25 + k * 0.6); vibrar(40 + k * 80); sonido.choqueMoto(0.5 + k);
    oir(m.x, m.z, 30); if (choque > 8.5) recibirDano((choque - 7.5) * 3, m.x - Math.sin(m.yaw), m.z - Math.cos(m.yaw));
    if (m.dano >= 100) { aviso('💥 La Yumbo quedó hecha pelota. Bajate y que el Pocho la arregle'); sonido.motor(false); }
  }
  // atropellos: lo que entra por delante a más de 3 m/s vuela; la moto pierde velocidad y se golpea un poco
  const sp = Math.abs(m.v);
  if (sp > 2.5) {
    const fx = -Math.sin(m.yaw), fz = -Math.cos(m.yaw), sg = Math.sign(m.v);
    for (const z of zombis) {
      if (!z.vivo || z.motoT > tiempo) continue; const dx = z.g.position.x - m.x, dz = z.g.position.z - m.z; if (dx * dx + dz * dz > 4) continue;
      const del = (dx * fx + dz * fz) * sg, lat = Math.abs(dx * fz - dz * fx), r = 0.45 * (z.esc || 1);
      if (del < -0.3 || del > 1.15 + r || lat > 0.42 + r) continue;
      z.motoT = tiempo + 0.6;
      if (z.T.jefe || (z.esc || 1) > 1.6) { // contra un grandote, la que pierde es la moto
        m.v = -m.v * 0.3; m.vx *= -0.3; m.vz *= -0.3; m.dano = Math.min(100, m.dano + 14); recibirDano(10, z.g.position.x, z.g.position.z); herir(z, sp * 3, false, { x: fx * sg, y: 0, z: fz * sg }, 1, true); sonido.choqueMoto(1.2); shake = Math.max(shake, 0.8); vibrar(120); break;
      }
      const dano = sp * sp * 0.75 + 12; herir(z, dano, false, { x: fx * sg + (Math.random() - 0.5) * 0.4, y: 0.35, z: fz * sg + (Math.random() - 0.5) * 0.4 }, 4 + sp * 0.9, true);
      m.v *= 0.78; m.vx *= 0.8; m.vz *= 0.8; m.dano = Math.min(100, m.dano + 2.2); shake = Math.max(shake, 0.3); vibrar(35); sonido.golpe ? sonido.golpe() : sonido.choqueMoto(0.5);
    }
  }
  // ruido del motor: lo oyen de lejos (más fuerte acelerando)
  if ((motoRuidoT -= dt) <= 0 && m.nafta > 0 && m.dano < 100) { motoRuidoT = 0.45; oir(m.x, m.z, 15 + sp * 1.7 + Math.max(0, ac) * 6); }
  if ((motoSonT -= dt) <= 0) { motoSonT = 0.05; if (m.nafta > 0 && m.dano < 100) sonido.motor(true, Math.min(1, sp / 15.5 + Math.max(0, ac) * 0.15), Math.max(0, ac)); }
  if ((motoHumoT -= dt) <= 0) { motoHumoT = m.dano > 60 ? 0.08 : 0.25; const bx = m.x + Math.sin(m.yaw) * 0.95 + Math.cos(m.yaw) * 0.15, bz = m.z + Math.cos(m.yaw) * 0.95 - Math.sin(m.yaw) * 0.15; if (m.nafta > 0) ef.humoBoca(bx, m.y + 0.3, bz, Math.sin(m.yaw) * 0.3, 0.2, Math.cos(m.yaw) * 0.3, m.dano > 60 ? 3 : 1, m.dano > 60 ? 1.6 : 0.5); }
  if (m.derrape > 3 && sp > 7 && (motoAvisoT -= dt) <= 0) { motoAvisoT = 0.25; sonido.derrape ? sonido.derrape() : 0; }
  hudMotoT -= dt; if (hudMotoT <= 0) { hudMotoT = 0.2; hudMoto(); }
  void v0;
}
const motoBajarC = { id: 'bajar14', tipo: 'bajar', p: new THREE.Vector3() };
function cercaEnMoto() { if (Math.abs(motoM.v) < 4) for (const c of mvd.cosas) if (c.tipo === 'pasaje' && (c.p.x - J.pos.x) ** 2 + (c.p.z - J.pos.z) ** 2 < 9) return c; return motoBajarC; }
function hudMoto() {
  const el = $('moto-hud'); if (!el) return;
  if (!enMoto) { el.classList.add('oculto'); return; }
  const m = motoM; el.classList.remove('oculto');
  el.innerHTML = `<b>${Math.round(Math.abs(m.v) * 3.6)}</b><small>km/h</small><i style="--n:${m.nafta.toFixed(0)}%" class="${m.nafta < 15 ? 'poca' : ''}">⛽</i><i style="--n:${(100 - m.dano).toFixed(0)}%" class="dano ${m.dano > 70 ? 'poca' : ''}">🔧</i>`;
}
// dibujado: la moto va donde está la cámara (interpolada), inclinada en la curva, con el manubrio girado
function dibujarMoto(cx, cy, cz) {
  if (!enMoto || !motoM) return; const m = motoM;
  motoV.pose(cx, cy, cz, m.yaw, m.inc, m.giro, m.rodar, Math.abs(m.v), false);
}
// ================= v14: EL ASADOR DEL MERCADO (jefe) =================
// Arena: el ruedo del Mercado con los portones bajos. Fases: 1 cuchillazo (cono en el piso, salís de costado) y embestida (línea; si
// la errás contra una columna queda mareado); 2 (66 %) brasas en arco con círculo de caída y llama a tres parrilleros; 3 (33 %)
// prende las parrillas por tandas (humo de aviso 0,9 s) y encadena cuchillazos. Todos los avisos duran 0,8 s o más (justo en táctil).
function iaAsador(z, p, dt, dist, dx, dz, k, ocupado) {
  z.golpeT = 9; // sin el golpe genérico: pelea con sus patrones
  if (cine14) return 'quieto';
  const f3 = z.fase3, cd = f3 ? 0.78 : 1;
  if (z.fuegoPend && (z.fuegoPend.t -= dt) <= 0) { for (const q of z.fuegoPend.l) { jfx.fuego(q.x, PISO_B, q.z, 2.1, 4.4, 11); for (let i = 0; i < 6; i++) ef.llama(q.x + (Math.random() - .5) * 2, PISO_B + 0.3, q.z + (Math.random() - .5) * 2); } sonido.fuego(); z.fuegoPend = null; }
  if (!z.fase2 && k < 0.66 && !ocupado && !(z.cargaT > 0)) { z.fase2 = true; z.prep = z.prepTotal = 1.0; z.accion = 'llamar'; z.llamarTipo = 'parrilleros'; sonido.rugido(0.75); return 'quieto'; }
  if (!z.fase3 && k < 0.33 && !ocupado && !(z.cargaT > 0)) { z.fase3 = true; z.prep = z.prepTotal = 1.1; z.accion = 'llamar'; z.llamarTipo = 'parrillas'; sonido.rugido(0.6); return 'quieto'; }
  if (z.fase3 && !z.fuegoPend && (z.fuegoT -= dt) <= 0) { z.fuegoT = 5.6; parrillasFuego(z); }
  if (z.cargaT > 0) { // embestida por la línea marcada
    z.cargaT -= dt; const sp = 10 * dt, nx = p.x + z.cdx * sp, nz = p.z + z.cdz * sp;
    if ((z.llamaT -= dt) <= 0) { z.llamaT = 0.05; ef.impacto(_p.set(p.x, p.y + 0.2, p.z), -z.cdx, -z.cdz, false); }
    if (dist < 2.5 && !z.pegoC) { z.pegoC = true; z.cargaT = 0; recibirDano(24 * MODO().dano, p.x, p.z); empujarJugador(z.cdx, z.cdz, 2.4); shake = Math.max(shake, 0.9); sonido.golpe(); vibrar(90); aviso('¡Te llevó puesto! Salí de la línea'); return 'quieto'; }
    if (!libre(nx + z.cdx * 0.8, nz + z.cdz * 0.8, 0.7) || !mvdB.enMercado(nx + z.cdx * 1.2, nz + z.cdz * 1.2)) {
      z.cargaT = 0; z.aturdido = 2.6; sonido.chapa(); sonido.golpe(); shake = Math.max(shake, 0.6); vibrar(60); ef.impacto(_p.set(p.x + z.cdx, p.y + 2, p.z + z.cdz), -z.cdx, -z.cdz, true); aviso('¡Se la dio contra la columna! Pegale ahora'); return 'quieto';
    }
    p.x = nx; p.z = nz; if (z.cargaT <= 0) z.t1 = Math.min(z.t1, 0.8); return 'quieto';
  }
  if (!ocupado && z.t1 <= 0) {
    if (dist < 3.8) { z.asAtk = 'cuchilla'; z.prep = z.prepTotal = f3 ? 0.8 : 0.95; z.accion = 'tirar'; z.cAng = Math.atan2(dx, dz); jfx.cono(p.x, p.y, p.z, z.cAng + Math.PI, 1.9, 4.3, z.prepTotal); z.t1 = 2.0 * cd; if (f3 && !z.combo) z.combo = 1; sonido.swing(); }
    else if (z.fase2 && dist > 5 && dist < 22 && (z.ultimo !== 'brasas' || Math.random() < 0.3)) { z.asAtk = 'brasas'; z.prep = z.prepTotal = 0.85; z.accion = 'tirar'; z.t1 = 3.4 * cd; z.ultimo = 'brasas'; }
    else if (dist > 5.5 && dist < 18) { z.asAtk = 'embestida'; z.prep = z.prepTotal = 1.0; z.accion = 'cargaC'; z.cdx = dx / dist; z.cdz = dz / dist; jfx.linea(p.x, p.y, p.z, Math.atan2(-z.cdx, -z.cdz), 15, 2.4, 1.0); sonido.rugido(0.85); z.t1 = 3.8 * cd; z.ultimo = 'embestida'; }
  }
  return dist < 3 ? 0.35 : dist > 10 ? 1.3 : 1;
}
function ataqueAsador(z, p, dist, dx, dz) {
  if (z.accion === 'llamar') { llamarAsador(z); return; }
  const a = z.asAtk; z.asAtk = null;
  if (a === 'cuchilla') {
    z.ataque = 0.45; sonido.swing(); const d = Math.hypot(dx, dz) || 1;
    if (estado === 'jugando' && d < 4.4 && Math.abs(_ang(Math.atan2(dx, dz) - z.cAng)) < 1.0) { recibirDano(26 * MODO().dano, p.x, p.z); empujarJugador(dx / d, dz / d, 1.8); shake = Math.max(shake, 0.7); sonido.golpe(); vibrar(80); aviso('¡Cuchillazo! Salí de costado'); }
    else { const m = manoJefe(z, 1); ef.impacto(_p.set(m.x, PISO_B + 0.1, m.z), 0, 0, 'metal', 0.5, PISO_B); sonido.chapa(); }
    if (z.combo === 1) { z.combo = 2; z.t1 = 0.35; } else z.combo = 0;
  } else if (a === 'brasas') {
    z.ataque = 0.4; const m = manoJefe(z, 1), n = z.fase3 ? 4 : 3, d = dist || 1, px = -dz / d, pz = dx / d;
    for (let i = 0; i < n; i++) { const off = i === 0 ? 0 : (i % 2 ? 1 : -1) * (i > 2 ? 5.4 : 2.9); _p.set(m.x, m.y + 0.4, m.z); _fin.set(J.pos.x + px * off + (Math.random() - .5) * 0.8, J.pos.y, J.pos.z + pz * off + (Math.random() - .5) * 0.8); ef.lanzar('bengala', _p, _fin, 1.15 + d / 40 + i * 0.08, 14, 2.0, J.pos.y); }
    sonido.fuego(); sonido.tiraPiedra();
  } else if (a === 'embestida') { z.cargaT = 1.6; z.pegoC = false; z.llamaT = 0; }
}
function llamarAsador(z) {
  z.ataque = 0.5; const P = mvdB.parrillas;
  if (z.llamarTipo === 'parrilleros') {
    mensaje('¡Vengan, muchachos!', 'El Asador llamó a los parrilleros', true); sonido.rugido(0.9);
    const ord = P.slice().sort(() => Math.random() - 0.5).slice(0, 3);
    for (const q of ord) { const pt = puntoLibre(q.p.x, q.p.z); if (!pt) continue; const o = spawnEn('normal', pt[0], pt[1], { atuendo: 'cocinero', alerta: 9 }); if (o) { o.despierto = true; o.tirado = false; o.alerta = 9; o.velMult = 1; } }
  } else if (z.llamarTipo === 'parrillas') { mensaje('¡Prendió las parrillas!', 'No te quedes contra los puestos', true); z.fuegoT = 0; }
  else sonido.rugido(0.8);
}
function parrillasFuego(z) { // humo de aviso en una tanda de parrillas; a los 0,9 s, fuego en el piso frente a cada una
  z.tanda = (z.tanda || 0) + 1; const l = mvdB.parrillas.filter((q, i) => i % 2 === z.tanda % 2).slice(0, 4).map(q => ({ x: q.p.x, z: q.p.z }));
  for (const q of l) ef.humoColor(q.x, PISO_B + 0.6, q.z, 8, 0.35, 0.3, 0.28, 1.4);
  z.fuegoPend = { t: 0.9, l }; sonido.mecha ? sonido.mecha() : sonido.fuego();
}
// la entrada: se bajan los portones, la cámara lo encuentra en el Palenquito, prende todo y ruge
function empezarAsador() {
  if (enMoto) bajarMoto();
  const M = mvdB.mercado, P0 = mvdB.parrillas[0].p;
  for (let i = zombis.length - 1; i >= 0; i--) { const o = zombis[i]; if (o.vivo && mvdB.enMercado(o.g.position.x, o.g.position.z)) quitarZombi(i); }
  const q0 = puntoLibre(P0.x + (M.cx - P0.x) * 0.42, P0.z + (M.cz - P0.z) * 0.42) || [M.cx - 5, M.cz - 2]; // sale del Palenquito al ruedo
  const z = spawnEn('asador', q0[0], q0[1], { alerta: 9 }); if (!z) return;
  z.vida = z.vidaMax = TIPOS.asador.vida * MODO().vida; z.sube = false; z.encerrado = null; z.tirado = false; z.despierto = true; z.alerta = 99; z.velMult = 1; z.fijoMVD = false;
  initJefe(z); z.fuegoT = 2.5; z.combo = 0; z.fuegoPend = null; z.g.rotation.y = Math.atan2(J.pos.x - q0[0], J.pos.z - q0[1]);
  asadorZ = z; jefe = z; $('jefe').classList.remove('oculto'); $('jefe-nombre').textContent = TIPOS.asador.nombre; hudJefe(true);
  mvdB.rejasCerrar(true); sonido.portazo(); vibrar([60, 40, 60]); disparando = false; soltarControles();
  const dx = J.pos.x - q0[0], dz = J.pos.z - q0[1], d = Math.hypot(dx, dz) || 1;
  cine14 = { t: 0, ev: 0, dx: dx / d, dz: dz / d }; $('franjas').classList.add('on'); void M;
}
function simAsador14(R, dt) {
  const P = P14(); if (!mvdB) return;
  if (cine14) {
    const c = cine14, z = asadorZ; c.t += dt; if (!z) { cine14 = null; camEscV = null; return; }
    const k = Math.min(1, c.t / 3.6), s = k * k * (3 - 2 * k), zp = z.g.position, h = 1.7 * z.esc;
    const pos = new THREE.Vector3(zp.x + c.dx * (7.5 - s * 2.6) - c.dz * (1.6 - s * 1.2), zp.y + 1.3 + s * 0.9, zp.z + c.dz * (7.5 - s * 2.6) + c.dx * (1.6 - s * 1.2));
    const mx = zp.x - pos.x, my = zp.y + h * (0.75 + s * 0.15) - pos.y, mz = zp.z - pos.z; camEscV = { pos, yaw: Math.atan2(-mx, -mz), pitch: Math.atan2(my, Math.hypot(mx, mz)) };
    if (c.ev === 0 && c.t > 0.9) { c.ev = 1; for (const q of mvdB.parrillas) for (let i = 0; i < 5; i++) ef.llama(q.p.x + (Math.random() - .5) * 2, PISO_B + 0.9, q.p.z + (Math.random() - .5)); sonido.fuego(); z.prep = z.prepTotal = 1.0; z.accion = 'llamar'; z.llamarTipo = 'entrada'; shake = 0.5; }
    if (c.ev === 1 && c.t > 1.5) { c.ev = 2; presentarJefe('asador'); }
    if (c.t >= 3.6) { cine14 = null; camEscV = null; $('franjas').classList.remove('on'); J.yaw = Math.atan2(-(zp.x - J.pos.x), -(zp.z - J.pos.z)); J.pitch = 0.05; z.t1 = 1.2; }
    return;
  }
  if (P.asador !== 'vivo' || asadorZ) return;
  const M = mvdB.mercado;
  if (mvdB.enMercado(J.pos.x, J.pos.z) && (J.pos.x - M.cx) ** 2 + (J.pos.z - M.cz) ** 2 < 12.5 * 12.5) empezarAsador();
}
function asadorMuerto(z) {
  const P = P14(); P.asador = 'muerto'; P.llave = true; P.conoce = true; asadorZ = null; cine14 = null;
  if (mvdB) mvdB.rejasCerrar(false);
  setTimeout(() => {
    pesos += 250; J.vidaMax += 20; J.vida = J.vidaMax; const nueva = !tiene.has('hacha'); tiene.add('hacha'); armarBarra();
    mensaje('¡La llave de la OLIVIA!', '+$250 · ' + (nueva ? 'Hacha de leña · ' : '') + '+20 de vida máxima · se abren los portones', false, 3.4); sonido.objetivo(); guardarMVD(); hud();
  }, 1700);
}
function asadorReset() { if (asadorZ && jefe === asadorZ) { jefe = null; $('jefe').classList.add('oculto'); } asadorZ = null; if (cine14) { cine14 = null; camEscV = null; $('franjas').classList.remove('on'); } if (mvdB) mvdB.rejasCerrar(false); }
cruceBloqueado = () => { if (asadorZ && asadorZ.vivo) { aviso('Los portones están cerrados: primero el Asador'); return true; } return false; };
window.__rz = { mvdX: { gente, abrirDialogo: id => abrirDialogo(gente.get(id)), get dlg() { return dlgN ? dlgN.id : null; }, elegirDlg: i => { const b = $('dlg-ops').children[i]; if (b && !b.disabled) b.click(); return b ? b.textContent : null; }, posValida: (x, z) => posValida(x, z), darPesos(n) { pesos += n; }, get pesos() { return pesos; }, matarPlaza() { if (mvdPlaza) for (const z of mvdPlaza) if (z.vivo) herir(z, 9999, true, { x: 1, y: 0, z: 0 }, 1); }, matarLocal(id) { for (const z of zombis.slice()) if (z.vivo && z.deLocal === id) herir(z, 9999, true, { x: 1, y: 0, z: 0 }, 1); }, get esc() { return !!mvdEsc; }, teclas, get estado() { return estado; }, get run() { return mvdRun; }, get modo() { return modoMVD; }, jugar: jugarMVD, usar: usarMVD, guardar: guardarMVD, mvd, get cerca() { return mvdCerca ? mvdCerca.id : null; }, setT(t) { mvdRun.t = t; }, saltarIntro() { terminarIntro(); }, get intro() { return !!mvdIntro; }, get guia() { return mvdRun && mvdRun.guia; }, perfil: () => perfilMVD(),
    v14: { get P() { return P14(); }, get moto() { return motoR(); }, get mm() { return motoM; }, get asador() { return asadorZ; }, get cine() { return !!cine14; }, vidaAsador(k) { if (asadorZ) { asadorZ.vida = asadorZ.vidaMax * k; hudJefe(); } }, matarAsador() { if (asadorZ) herir(asadorZ, 1e6, true, { x: 1, y: 0, z: 0 }, 1); }, joy, spawnZ(t, x, z) { return !!spawnEn(t || 'normal', x, z, { alerta: 0 }); }, get bajas() { return bajas; }, cam(x, y, z, yaw, pitch) { camEscV = x === undefined ? null : { pos: new THREE.Vector3(x, y, z), yaw, pitch }; }, get enMoto() { return enMoto; }, subir: () => subirMoto(), bajar: () => bajarMoto(), cruzar: d => cruzarBarrio(d), get barrio() { return barrioAct; }, get cruce() { return !!mvdCruce; }, get B() { return mvdB; }, get A() { return mvdA; }, get mvd() { return mvd; },
      ir(x, z, yaw) { const p = mvd.aMundo(x, z); J.pos.x = p.x; J.pos.z = p.z; J.pos.y = mvd.pisoEn(p.x, p.z); if (yaw !== undefined) J.yaw = yaw; J.pitch = 0; return [p.x, p.z]; },
      vivos: () => zombis.filter(z => z.vivo).length, cols: () => mundo.colisiones.length, ropa: () => zombis.filter(z => z.vivo).map(z => z.atuendo || (z.at && z.at.atuendo) || '?'), run: () => mvdRun },
    v13: { abrir: k => abrirRefugio(k), dormir, zRaw: () => zombis, get horda() { return mvdHorda && { n: mvdHorda.n, salieron: mvdHorda.salieron, vivos: mvdHorda.vivos, rota: !!mvdHorda.rota, obj: OBJ.activo, hp: mvdRun.ref.barrHP }; }, get heli() { return mvdHeli && { fase: mvdHeli.fase, t: mvdHeli.t }; },
      agachar, get agachK() { return agachK; }, get ruido() { return ruidoJ; }, get noche() { return mvdNocheT; }, get oscuro() { return CLIMA.oscuro; }, get obj() { return $('mvd-obj').textContent; }, objetivo: () => objetivoHistoria(mvdRun).txt,
      ofertas: () => [...$('tq-ofertas').children].map(b => ({ t: b.textContent, ok: !b.disabled })), elegir: i => { const b = $('tq-ofertas').children[i]; if (b && !b.disabled) b.click(); return b ? b.textContent : null; }, cerrar: () => { tqC = null; refAbierto = null; seguir(); }, get linea() { return $('tq-linea').textContent; },
      vecinos: () => vecinosEnRefugio(mvdRun), apurarHorda() { if (mvdHorda) mvdHorda.t = 0; }, matarHorda() { if (mvdHorda) { for (const z of mvdHorda.lista) if (z.vivo) herir(z, 9999, true, { x: 1, y: 0, z: 0 }, 1); mvdHorda.salieron = mvdHorda.n; } },
      heliT(t) { if (mvdHeli) mvdHeli.t = t; }, get tipos() { const c = {}; for (const z of zombis) if (z.vivo) c[z.tipo] = (c[z.tipo] || 0) + 1; return c; }, puerta: () => ({ x: puertaRefugio.x, z: puertaRefugio.z }), get final() { return mvdEsc && mvdEsc.final; }, get chatarra() { return vallasN; }, set chatarra(v) { vallasN = v; }, get silenciador() { return !!mvdRun.silenciador; }, tiro(id) { tiene.add(id); if (armaSel !== id) elegirArma(id, true); cargador[id] = 9; cdArma = 0; disparar(); }, machetazo() { tiene.add('machete'); impactoMelee(A('machete')); } } }, soltarPickup, gx: { herir(i, dano, cab, melee, arma, parte) { const z = zombis.filter(q => q.vivo)[i]; if (!z) return false; _d.set(-Math.sin(J.yaw), 0, -Math.cos(J.yaw)); herir(z, dano, cab, _d, 4, melee, arma, parte); window.__gz = z; return true; }, info() { return { z: [window.__gz].filter(Boolean).map(q => ({ v: q.vivo, sc: q.sinCabeza, sb: q.sinBrazo.slice(), sp: q.sinPierna.slice(), f: Object.keys(q.f).filter(k => q.f[k] && /^(mun|h[TPB]|ojoCol|faldon)/.test(k)) })), chorros: chorros.filter(c => c.t > 0).length, gibs: ef.gibsActivos, marcas: fis.marcas.activas, arma: +sangreArma.toFixed(2), gore: AJ.gore }; }, setGore(g) { AJ.gore = g; }, ensuciar: ensuciarArma, pantalla: sangrePantalla, manchasVis: () => manchasArma.filter(m => m.visible).length },  recibirDanoTest(n) { recibirDano(n, J.pos.x + 1, J.pos.z); }, get diario() { return { hoy: desafiosHoy().map(d => d.id), ...estadoDiario() }; }, diarioSumar: diario, pintarDiario, aplicarPinta, get pinta() { return { ...perfil.pinta, manga: MATS_MANO[1].color.getHex(), piel: MATS_MANO[0].color.getHex() }; }, ponerValla, setVallas(n) { vallasN = n; hudLanz(); }, get vallas() { return { n: vallasN, vivas: vallasVivas, vida: vallas.filter(v => v.vida > 0).map(v => Math.round(v.vida)) }; }, soltarPerro, get perro() { return { activo: perro.activo, obj: perro.obj ? perro.obj.tipo : null, bajas: perro.bajas, d: +Math.hypot(perro.x - J.pos.x, perro.z - J.pos.z).toFixed(2), marcados: zombis.filter(z => z.vivo && z.marcaT > tiempo).length }; }, forzarEvento(t) { forzarEvento = t; }, get evento() { return { ev: eventoOla, osc: +CLIMA.oscuro.toFixed(2), flash: CLIMA.flash, luz: luzJugador.intensity, fog: scene.fog.density, climas: perfil.climas }; }, terminarEvento: terminarEventoOla, z91: () => zombis.filter(z => z.vivo).map(z => ({ t: z.tipo, acc: z.accion, prep: +z.prep.toFixed(2), carga: +z.cargaT.toFixed(2), g: z.grupo ? z.grupo.vivos : 0, furia: !!(z.grupo && z.grupo.furiaT > tiempo), lider: z.lider, eq: z.hinchaDe, pena: !!z.f.pena, barra: !!z.f.barra, murga: !!z.f.murga, ritmo: z.ritmoT > tiempo, d: +Math.hypot(z.g.position.x - J.pos.x, z.g.position.z - J.pos.z).toFixed(1) })), get mareo() { return mareoT; }, get aturdidos() { return zombis.filter(z => z.vivo && z.aturdido > 0).length; }, get quemando() { return zombis.filter(z => z.vivo && z.quemaT > 0).length; }, get lanz() { return { ...lanzN, sel: lanzSel, t: lanzT, ristras: ristras.length, fuegos: jfx.fuegos.filter(f => f.t > 0).length }; }, lanzar, cambiarLanz, setLanz(m, p) { lanzN.molotov = m; lanzN.petardo = p; hudLanz(); }, get modelos() { return modelos; }, modelo: id => modelos[id], get flashT() { return flashT; }, get tirosN() { return tirosN; }, insp: () => inspeccionar(), get inspT() { return inspT; }, recargar: () => recargar(), get rec() { return { t: recargaT, tot: recargaTotal }; }, get estela() { return { v: estela.m.visible, n: estela.n, a0: estela.alfa[0], a6: estela.alfa[6], p: [...estela.pos.slice(0, 6)], cal: AJ.calidad, sw: swingT }; }, get contra() { return { modoContra, contraT, oleada, bajas, estado }; }, set contraT(v) { contraT = v; }, skinDe, skinLibre, aplicarSkin, revisarSkins, get armeriaVer() { return armeriaVer; }, get dbgT() { return { parada, acum, lenta, ultimo, estado, modoHist }; }, get escena() { return scene; }, get perfil() { return perfil; }, get hist() { return hist; }, get OBJ() { return OBJ; }, empezarCap(n) { empezarCapitulo(CAPITULOS[n - 1]); }, get perfilH() { return perfil.historia; }, get camEsc() { return camEscV; },
  /* v9 */ get culata() { return culataT; }, set mira(v) { apuntando = !!v; }, get mira() { return apuntando; }, get ads() { return adsK; }, get carga() { return { t: cargaT, lista: cargaLista }; }, get golpe() { return { ...golpeAct, paso: comboPaso, swingT, swingTot }; },
  ponerNivel(id, k, n) { (niveles[id] || (niveles[id] = {}))[k] = n; }, get fov() { return camera.fov; },
  get estado() { return estado; }, get oleada() { return oleada; }, set oleada(v) { oleada = v; }, get puntos() { return puntos; }, get bajas() { return bajas; },
  get pesos() { return pesos; }, set pesos(v) { pesos = v; hud(); }, get jefe() { return jefe && { tipo: jefe.tipo, vida: jefe.vida, max: jefe.vidaMax }; },
  get vida() { return J.vida; }, set vida(v) { J.vida = v; }, get dios() { return dios; }, set dios(v) { dios = v; }, get arma() { return armaSel; }, get desbloq() { return [...tiene]; },
  get play() { return { modo: modoPlay, cfg: cfgPlay && { ...cfgPlay, tipos: cfgPlay.tipos.slice(), armas: cfgPlay.armas.slice(), jefesTipos: (cfgPlay.jefesTipos || []).slice() } }; }, get reserva() { return { ...reserva }; }, set adsTest(v) { apuntando = !!v; }, get cargador() { return { ...cargador }; },
  get blindaje() { return J.blindaje; }, get ventajas() { return [...ventajas]; }, get niveles() { return JSON.parse(JSON.stringify(niveles)); },
  get vivos() { return zombis.filter(z => z.vivo).length; }, get porSalir() { return porSalir; }, get descanso() { return descanso; }, get S() { return S; }, perfil,
  get vista() { const v = new THREE.Vector2(); renderer.getSize(v); return { rw: v.x, rh: v.y, cw: lienzo.clientWidth, ch: lienzo.clientHeight, iw: innerWidth, ih: innerHeight, bw: renderer.domElement.width, bh: renderer.domElement.height }; },
  get medidas() { return { ...medidas, rafFps: raf.actual, rafMax: raf.max, limitado60 }; }, get pickups() { return poolPick.filter(p => p.t > 0).map(p => p.tipo); }, J, AJ,
  zombis: () => zombis.filter(z => z.vivo).map(z => ({ at: z.arte && z.arte.atuendo, lugar: z.lugar || null, cal: z.caliente || null, enc: !!z.encerrado, sube: z.sube, tipo: z.tipo, vida: z.vida, prep: z.prep, x: z.g.position.x, y: z.g.position.y, z: z.g.position.z, d: Math.hypot(z.g.position.x - J.pos.x, z.g.position.z - J.pos.z) })),
  apuntar(i = 0, cabeza = false) { // mira al zombi vivo más cercano (o al traído con traerZombi si i === 'traido')
    const v = i === 'traido' ? window.__rzZ : zombis.filter(z => z.vivo && !z.sube).sort((a, b) => a.g.position.distanceTo(J.pos) - b.g.position.distanceTo(J.pos))[i];
    if (!v) return false;
    const h = v.T.hit[cabeza ? 0 : 1], fx = Math.sin(v.g.rotation.y) * h[2] * v.esc, fz = Math.cos(v.g.rotation.y) * h[2] * v.esc;
    const dx = v.g.position.x + fx - J.pos.x, dz = v.g.position.z + fz - J.pos.z, dy = v.g.position.y + h[0] * v.esc - (J.pos.y + 1.65);
    J.yaw = Math.atan2(-dx, -dz); J.pitch = Math.atan2(dy, Math.hypot(dx, dz)); return true;
  },
  apuntarLibre(cabeza = false) { // el más cercano que no esté tapado por un auto
    const vs = zombis.filter(z => z.vivo && !z.sube).sort((a, b) => a.g.position.distanceTo(J.pos) - b.g.position.distanceTo(J.pos));
    for (let i = 0; i < vs.length; i++) { this.apuntar(i, cabeza); ojoJugador(_o, _f, _r, _u); const h = rayo(_o, _f, 200, []); if (h.length && rayoObstaculos(_o, _f, 200).t > h[0].t) return true; }
    return vs.length ? this.apuntar(0, cabeza) && false : false;
  },
  traerZombi(dist = 2, tipo) { const v = zombis.find(z => z.vivo && (!tipo || z.tipo === tipo)); if (!v) return false; _f.set(-Math.sin(J.yaw), 0, -Math.cos(J.yaw)); v.g.position.set(J.pos.x + _f.x * dist, J.pos.y, J.pos.z + _f.z * dist); v.sube = false; window.__rzZ = v; return { x: v.g.position.x, z: v.g.position.z, vida: v.vida, tipo: v.tipo }; },
  zombiPos() { const v = window.__rzZ; return v && { x: v.g.position.x, z: v.g.position.z, vida: v.vida, vivo: v.vivo, sinBrazo: [...v.sinBrazo], sinCabeza: v.sinCabeza }; },
  elegir: id => elegirArma(id), desbloquear: id => { tiene.add(id); const a = A(id); if (a.tipo === 'fuego') { cargador[id] = cargMax(a); reserva[id] = resMax(a); } armarBarra(); },
  iaEstado() { return zombis.filter(z => z.vivo).map(z => ({ x: z.g.position.x, z: z.g.position.z, tipo: z.tipo, alerta: z.alerta, esc: z.esc, d: Math.hypot(z.g.position.x - J.pos.x, z.g.position.z - J.pos.z), tr: z.trancado, slot: z.slotOk ? +z.slot.toFixed(2) : null, orb: !!z.orbita, orbT: +(z.orbT || 0).toFixed(1) })); },
  ponerZombiXZ(x, w) { const v = window.__rzZ; v.g.position.set(x, piso(local(x, w, {}).d), w); v.sube = false; v.dirX = undefined; },
  ponerZombiAt(i, d) { const v = window.__rzZ; aMundo(i, d, _o); v.g.position.set(_o.x, piso(d), _o.z); v.sube = false; v.dirX = undefined; },
  localDe(x, z) { return local(x, z, {}); },
  buscarCol(x, z, r) { const c = []; const k = fis.grilla.buscar(x, z, r, c); return c.slice(0, k); },
  inf: { /* pruebas del Modo Infinito */
    get modo() { return modoInf; }, get armas() { return armasInf.slice(); }, set armasCamp(l) { perfil.armasCamp = l.slice(); },
    empezar(armas) { armasInf = armas.slice(); modoInf = true; reiniciar(); estado = 'jugando'; PANTALLAS.forEach(ocultar); capaJuego(true); },
    stats: id => ({ ...A(id), reserva: A(id).reserva === Infinity ? -1 : A(id).reserva, cargMax: A(id).tipo === 'fuego' ? cargMax(A(id)) : 0 }),
    mods: () => JSON.parse(JSON.stringify(modsInf)), opciones: () => opcionesInf.map(o => ({ ...o })),
    abrirMods() { modsHecho = false; abrirMods(); }, elegir(k) { elegirMod(opcionesInf[k]); },
    vis: id => { const u = modelos[id].userData; const car = modelos[id].getObjectByName('cargador'), tam = modelos[id].getObjectByName('tambor'); return { piezas: u.mods ? u.mods.children.length : 0, escala: modelos[id].scale.x, car: car ? car.scale.y : 0, tam: tam ? tam.material.uuid : '', laser: u.laser, llamas: u.llamas, electro: u.electro }; },
    darMod(arma, mod) { const t = modsInf[arma] || (modsInf[arma] = {}); t[mod] = (t[mod] || 0) + 1; recalcInf(); const a = A(arma); if (a.tipo === 'fuego') cargador[a.id] = cargMax(a); },
    cola: () => colaExpl.length / 4, laser: () => laserRayo.visible, pintar() { pintarInfinito(); },
    calmar() { colaExpl.length = 0; for (const z of zombis) z.quemaT = 0; },
    quemarTodos() { for (const z of zombis) if (z.vivo) { z.quemaT = 60; z.quemaD = 0.01; } },
    quemando: () => zombis.filter(z => z.vivo && z.quemaT > 0).length, get vidaMax() { return J.vidaMax; }
  },
  puerto() { return { evento: eventoPuerto, abierta: mundo.puerto.abierta, puerta: mundo.puerto.puerta, i0: PUERTO_I0, lim: LIM_I1, grito: tiempo < GRITO[2] }; },
  efectos() { return { vainas: ef.vainas, gibs: ef.gibsActivos }; },
  ruido(r) { oir(J.pos.x, J.pos.z, r); },
  sangreVivas() { return fis.sangre.vivasXYZ(); },
  sangrePrueba(x, z) { return fis.sangre.manchaPrueba(x ?? J.pos.x, z ?? J.pos.z); },
  sueloEn(x, z) { return modoMVD ? mvd.sueloEn(x, z, J.pos.y) : null; },
  medirIA(n = 600) { let t = 0; for (let i = 0; i < n; i++) { const a = performance.now(); simZombis(PASO); t += performance.now() - a; tiempo += PASO; } return { msIA: t / n, vivos: zombis.filter(z => z.vivo).length }; },
  set fuego(v) { disparando = v; }, get armaLista() { return cambioT <= 0 && cdArma <= 0 && recargaT <= 0; }, /* pruebas: el arma terminó de cambiar/recargar */ recargar, ciclarArma, pausar, seguir, jugar, aMenu, cerrarTienda, abrirTienda,
  tab(t) { tab = t; pintarTienda(); },
  saltarA(n) { // salta a la oleada n (para probar jefes); limpia lo que haya
    for (const z of zombis) if (z.vivo) { z.vivo = false; z.muerteT = 4.9; } porSalir = 0; jefe = null; jefePendiente = null; $('jefe').classList.add('oculto'); jfx.limpiar(); if (eventoOla) terminarEventoOla(false);
    oleada = n - 1; descanso = 0.05; tiendaT = 0; if (estado === 'tienda') { ocultar('tienda'); estado = 'jugando'; }
  },
  jefeYa(tipo) { const z = spawn(tipo, true); if (!z) return null; jefe = z; z.sube = false; initJefe(z); $('jefe').classList.remove('oculto'); $('jefe-nombre').textContent = TIPOS[tipo].nombre; hudJefe(true); presentarJefe(tipo); window.__rzZ = z; return true; },
  jefeEstado() { const z = jefe; if (!z) return null; return { tipo: z.tipo, vida: z.vida, max: z.vidaMax, accion: z.accion, prep: z.prep, fase2: z.fase2, fase3: z.fase3, beatN: z.beatN, gancho: z.ganchoD, enganche: z.enganche, carga: z.cargaT, sinRack: z.sinRack, saludoN: z.saludoN, d: Math.hypot(z.g.position.x - J.pos.x, z.g.position.z - J.pos.z), fx: jfx.activos, proy: ef.proyectiles.filter(p => p.vivo).map(p => p.tipo) }; },
  danoJefe(f) { if (!jefe) return; _d.set(0, 0, 1); herir(jefe, jefe.vidaMax * f, false, _d, 1, false, 'pistola'); },
  spawnLejos(tipo) { const z = spawn(tipo, false); if (!z) return null; const p = z.g.position; return { d: Math.hypot(p.x - J.pos.x, p.z - J.pos.z), libre: libre(p.x, p.z, 0.55), sube: z.sube }; },
  limpiar() { for (const z of zombis) if (z.vivo) { z.vivo = false; z.muerteT = 4.9; } },
  porSalirSet(n) { porSalir = n; }, zRaw(i) { return zombis[i]; }, ponerVivosAnillo(r) { let k = 0; for (const z of zombis) { if (!z.vivo) continue; const a = k++ * 0.8; z.g.position.set(J.pos.x + Math.cos(a) * r, J.pos.y, J.pos.z + Math.sin(a) * r); z.sube = false; } }, get NM() { return NM; }, get quedanOla() { return quedanOla; },
  spawn(tipo, cerca = true) { const z = spawn(tipo, cerca); if (z) { z.sube = false; window.__rzZ = z; } return !!z; },
  rayoPrueba() { ojoJugador(_o, _f, _r, _u); return rayo(_o, _f, 200, []).map(h => ({ t: h.t, cab: h.cab, yo: h.z === window.__rzZ })); },
  obstaculo() { ojoJugador(_o, _f, _r, _u); const c = rayoObstaculos(_o, _f, 200); return { t: c.t, metal: c.c && c.c.metal }; },
  get retroceso() { return retroceso; }, get colisiones() { return colisiones.length; },
  bench(n = 600) { // costo de CPU: simulación (paso fijo) + preparar el cuadro, sin el render de la GPU
    const t0 = performance.now(); for (let i = 0; i < n; i++) simular(PASO); const t1 = performance.now();
    for (let i = 0; i < 100; i++) { fis.posarTodos(); horda.dibujar(zombis); animarArma(1 / 120); mundo.update(i / 120, 1 / 120, renderer, J.pos); } const t2 = performance.now();
    return { msPorPaso: (t1 - t0) / n, msPrepCuadro: (t2 - t1) / 100, zombis: zombis.length };
  },
  bench2() { const r = {}; let t = performance.now();
    for (let i = 0; i < 100; i++) { fis.posarTodos(); horda.dibujar(zombis); } r.horda = (performance.now() - t) / 100; t = performance.now();
    for (let i = 0; i < 100; i++) animarArma(1 / 120); r.arma = (performance.now() - t) / 100; t = performance.now();
    for (let i = 0; i < 100; i++) mundo.update(i / 120, 1 / 120, renderer, J.pos); r.mundo = (performance.now() - t) / 100; return r; },
  dbgZ() { return zombis.filter(z => z.vivo).map(z => { const l = local(z.g.position.x, z.g.position.z, {}); return { tipo: z.tipo, i: l.i, d: +l.d.toFixed(2), y: +z.g.position.y.toFixed(2), prep: z.prep, at: z.ataque, atur: z.aturdido, vm: z.velMult, sube: z.sube, kb: z.kb.length(), cerca: colisiones.filter(c => Math.hypot(c.x - z.g.position.x, c.z - z.g.position.z) < c.r + 1.5).map(c => [c.r, +Math.hypot(c.x - z.g.position.x, c.z - z.g.position.z).toFixed(2)]), jl: local(J.pos.x, J.pos.z, {}) }; }); },
  herirTodos(n = 99999) { _d.set(0, 0, 1); for (const z of zombis.slice()) if (z.vivo) herir(z, n, false, _d, 1, false, 'pistola'); },
  mirarPunto(i, d, h = 40) { aMundo(i, d, _o); const dx = _o.x - J.pos.x, dz = _o.z - J.pos.z; J.yaw = Math.atan2(-dx, -dz); J.pitch = Math.atan2(h, Math.hypot(dx, dz)); },
  mirarA(yaw, pitch) { J.yaw = yaw; J.pitch = pitch; },
  fila(n = 3, dist = 6, sep = 1.1, tipo = 'normal') { window.__rzF = []; _f.set(-Math.sin(J.yaw), 0, -Math.cos(J.yaw)); for (let i = 0; i < n; i++) { const z = spawn(tipo, true); if (!z) continue; z.sube = false; z.g.position.set(J.pos.x + _f.x * (dist + i * sep), J.pos.y, J.pos.z + _f.z * (dist + i * sep)); window.__rzF.push(z); } window.__rzZ = window.__rzF[0]; return window.__rzF.length; },
  filaEstado() { return (window.__rzF || []).map(z => ({ vida: Math.round(z.vida), vivo: z.vivo, at: +z.aturdido.toFixed(2), d: +Math.hypot(z.g.position.x - J.pos.x, z.g.position.z - J.pos.z).toFixed(2), quema: +(z.quemaT || 0).toFixed(2) })); },
  get municion() { return [cargador[armaSel], reserva[armaSel]]; }, get proyActivos() { return ef.proyActivos ? ef.proyActivos() : -1; },
  despejar() { for (const z of zombis) if (z !== window.__rzZ && z.vivo) { z.g.position.x += 60; } },
  irAPickup() { const p = poolPick.find(p => p.t > 0); if (!p) return false; J.pos.x = p.g.position.x; J.pos.z = p.g.position.z; return true; },
  // --- física (pruebas) ---
  fis: () => ({ activos: fis.activos, baratos: fis.baratos, cap: fis.capRag, nivel: fis.nivel, sangre: fis.sangre.activas, frescas: fis.sangre.frescas, horneadas: fis.sangre.horneadas, tramos: fis.sangre.tramos, tramosVis: fis.sangre.tramosVisibles, tramosRecicl: fis.sangre.reciclados,
    marcas: fis.marcas.activas, gibs: ef.gibsActivos, est: { ...fis.est },
    cadaveres: zombis.filter(z => !z.vivo).length, hundiendo: zombis.filter(z => !z.vivo && z.hundir).length, dormidos: zombis.filter(z => !z.vivo && z.dormido && !z.hundir).length, parada, lenta }),
  // --- Actualización 1: rendimiento, frecuencia de cuadros y sangre
  perf(n = 240) { // percentiles de los últimos n cuadros (ms de simulación y de CPU total sin GPU)
    const k = Math.min(n, perfN), S = [], C = [], P = [];
    for (let i = 0; i < k; i++) { const j = (perfI - 1 - i + NPERF) % NPERF; S.push(perfSim[j]); C.push(perfCPU[j]); P.push(perfPasos[j]); }
    const pc = (a, q) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(q * b.length))] : 0; };
    return { cuadros: k, sim: { p50: pc(S, .5), p95: pc(S, .95), p99: pc(S, .99) }, cpu: { p50: pc(C, .5), p95: pc(C, .95), p99: pc(C, .99) },
      pasos: { min: Math.min(...P), max: Math.max(...P), prom: P.reduce((a, b) => a + b, 0) / (k || 1) }, nivel: fis.nivel };
  },
  set rafManual(v) { rafManual = v; }, cuadro: (t, sinRender = true) => cuadro(t, sinRender), get tiempo() { return tiempo; }, get alfa() { return alfaUlt; },
  get acum() { return acum; }, reloj(t) { ultimo = t; rafPrev = 0; acum = 0; },
  // posición dibujada (interpolada) de un zombi vivo y de la cámara en el último cuadro
  dibujado() { const v = window.__rzZ; return { cam: [camera.position.x, camera.position.z], z: v ? [v.g.position.x, v.g.position.z] : null }; },
  interpZ(alfa) { interpolarZombis(alfa, true); const v = window.__rzZ, r = v ? [v.g.position.x, v.g.position.z] : null; interpolarZombis(alfa, false); return r; },
  _sangre: fis.sangre, _col: new THREE.Color(0x6a0808),
  sangreConteo() { return fis.sangre.conteo(renderer); },
  sangreRGBA(x, z) { return fis.sangre.muestraRGBA(x, z, renderer, _px4); },
  sangreMuestra(x, z) { return fis.sangre.muestra(x, z, renderer, _px4); },
  hornear() { return fis.sangre.hornear(renderer, J.pos.x, J.pos.z); },
  set nivel(n) { fis.nivel = n; }, get nivel() { return fis.nivel; },
  // avanza 'seg' segundos de simulación a paso fijo (sin rAF) y deja posados los cuerpos
  avanzar(seg, hornearCada = 60) { const n = Math.round(seg / PASO); for (let i = 0; i < n; i++) { simular(PASO); if (hornearCada && i % hornearCada === 0) fis.sangre.hornear(renderer, J.pos.x, J.pos.z); } fis.posarTodos(1); fis.sangre.hornear(renderer, J.pos.x, J.pos.z); return tiempo; },
  escopetazo() { tiene.add('escopeta'); if (armaSel !== 'escopeta') elegirArma('escopeta', true); cargador.escopeta = 99; cdArma = 0; disparar(); },
  alturaTorso() { const z = window.__rzZ, P = z && fis.puntos(z); if (!P) return null; let m = 0; for (const i of [0, 1, 2, 3]) { const x = P[i * 3], y = P[i * 3 + 1], w = P[i * 3 + 2], r = fis.RAD[i] * z.esc, d = local(x, w, {}).d; let sop = Math.max(piso(d - r), piso(d), piso(d + r)); for (const c of colisiones) if (Math.hypot(c.x - x, c.z - w) < (c.rb || c.r) + r + 1) { const t = fis.techoEn(c, x, w, r); if (t > sop && t <= y - r + 0.15) sop = t; } m = Math.max(m, y - sop); } return m; }, // piso o techo de obstáculo bajo el torso (cordón, banco, auto)
  hundirViejos(n = 1) { for (let k = 0; k < n; k++) { let v = null; for (const z of zombis) if (!z.vivo && !z.hundir && z.yaRag && (!v || z.muerteT > v.muerteT)) v = z; if (v) empezarHundir(v, true); } },
  soporte() { // ¿algún cadáver dormido quedó en el aire? (sin piso, techo de obstáculo ni otro cuerpo debajo)
    const malos = []; const R = fis.RAD;
    for (const z of zombis) {
      if (z.vivo || z.hundir || !z.yaRag || z.rag || !z.tienePts) continue;
      const P = z.ultPts; let gap = 9;
      for (let i = 0; i < 9; i++) {
        const x = P[i * 3], y = P[i * 3 + 1], w = P[i * 3 + 2], rr = R[i] * z.esc;
        let sop = piso(local(x, w, {}).d);
        for (const c of colisiones) if (Math.hypot(c.x - x, c.z - w) < c.rb + 1) { const t = fis.techoEn(c, x, w, rr); if (t > sop && t <= y + 0.05) sop = t; }
        let g = y - rr - sop;
        for (const o of zombis) { if (o === z || o.vivo || o.hundir || !o.tienePts || o.rag) continue; const Q = o.ultPts; for (let j = 0; j < 9; j++) { const d = Math.hypot(Q[j * 3] - x, Q[j * 3 + 1] - y, Q[j * 3 + 2] - w); if (d < rr + R[j] * o.esc + 0.06) g = Math.min(g, 0); } }
        gap = Math.min(gap, g);
      }
      if (gap > 0.08) malos.push({ tipo: z.tipo, gap: +gap.toFixed(3) });
    }
    return malos;
  },
  cadaveres() {
    return zombis.filter(z => !z.vivo && z.yaRag).map(z => {
      const P = fis.puntos(z), pts = P ? Array.from(P) : null; let minLibre = 9, dentro = false, finito = true, peorI = -1, peorD = 0;
      if (P) for (let i = 0; i < 9; i++) {
        const x = P[i * 3], y = P[i * 3 + 1], w = P[i * 3 + 2]; if (!isFinite(x + y + w)) finito = false;
        const dl = local(x, w, {}).d, ml = y - piso(dl) - fis.RAD[i] * z.esc * 0.6;
        if (ml < minLibre) { minLibre = ml; peorI = i; peorD = dl; }
        if (adentro(x, y, w, fis.RAD[i] * z.esc * 0.5, colisiones)) dentro = true;
      }
      let huesoDentro = false;
      if (P) for (let h = 0; h < 6; h++) for (const t of fis.TS) {
        const a = fis.HUESOS[h * 2] * 3, b = fis.HUESOS[h * 2 + 1] * 3, u = 1 - t;
        const x = P[a] * u + P[b] * t, y = P[a + 1] * u + P[b + 1] * t, w = P[a + 2] * u + P[b + 2] * t;
        if (adentro(x, y, w, 0.04, colisiones)) huesoDentro = true;
        minLibre = Math.min(minLibre, y - piso(local(x, w, {}).d) - 0.04);
      }
      const g = z.g.position;
      return { huesoDentro, barato: !!(z.rag && z.rag.rig), tipo: z.tipo, arma: z.arma, rag: !!z.rag, dormido: !!z.dormido, hundir: !!z.hundir, t: z.muerteT, nan: z.nan, sinCabeza: z.sinCabeza, sinBrazo: [...z.sinBrazo],
        pts, minLibre, peorI, peorD, esc: z.esc, dentro, finito: finito && isFinite(g.x + g.y + g.z), g: [g.x, g.y, g.z] };
    });
  },
  matarVivos(conJefe) { let n = 0; for (const z of zombis.slice()) if (z.vivo && (conJefe || !z.T.jefe)) { _f.set(z.g.position.x - J.pos.x, 0, z.g.position.z - J.pos.z).normalize(); herir(z, 1e7, false, _f, 2, false, 'pistola', 1); n++; } return n; },
  get zAlObj() { return zombis.filter(z => z.vivo && z.alObj).length; }, get zAtacan() { return zombis.filter(z => z.vivo && z.atacaObj).length; },
  // trae un zombi de 'tipo' a 'dist' adelante y lo mata con 'arma' pegándole en 'parte' (0 cabeza, 1 torso, 2 piernas)
  matarCon(arma, parte = 1, tipo = 'normal', dist = 4) {
    const z = spawn(tipo, true); if (!z) return null; z.sube = false;
    _f.set(-Math.sin(J.yaw), 0, -Math.cos(J.yaw)); z.g.position.set(J.pos.x + _f.x * dist, piso(local(J.pos.x + _f.x * dist, J.pos.z + _f.z * dist, {}).d), J.pos.z + _f.z * dist);
    z.g.rotation.y = Math.atan2(-_f.x, -_f.z); animarZombi(z, 0.016, 1); const p0 = { x: z.g.position.x, z: z.g.position.z };
    const a = A(arma) || { tipo: 'fuego', empuje: 0 };
    if (arma === 'explosion') { z.vida = 1; matar(z, false, _f, false, 'explosion', true, 1); fis.explosion(z.g.position.x - _f.x * 1.5, z.g.position.y + 0.3, z.g.position.z - _f.z * 1.5, 5.5, 7.5); }
    else herir(z, 1e6, parte === 0, _f, a.empuje || 1, a.tipo === 'cuerpo', arma, parte);
    window.__rzZ = z; return { p0, dir: { x: _f.x, z: _f.z } };
  },
  cadaverDe() { const z = window.__rzZ; if (!z) return null; const P = fis.puntos(z); return { vivo: z.vivo, rag: !!z.rag, dormido: !!z.dormido, pts: P ? Array.from(P) : null, g: [z.g.position.x, z.g.position.y, z.g.position.z] }; },
  explosionPrueba(n = 5, dist = 9, junto = null) { // un explosivo con n zombis alrededor; lo revienta y devuelve el centro
    _f.set(-Math.sin(J.yaw), 0, -Math.cos(J.yaw));
    const cx = junto ? junto.x : J.pos.x + _f.x * dist, cz = junto ? junto.z : J.pos.z + _f.z * dist, cy = piso(local(cx, cz, {}).d);
    const ex = spawn('explosivo', true); if (!ex) return; ex.sube = false; ex.g.position.set(cx, cy, cz); animarZombi(ex, 0.016, 1);
    const anillo = [];
    for (let k = 0; k < n; k++) {
      const z = spawn('normal', true); if (!z) break; z.sube = false; const an = k / n * 6.283, r = 1.5 + (k % 3) * 0.8;
      const x = cx + Math.cos(an) * r, w = cz + Math.sin(an) * r; z.g.position.set(x, piso(local(x, w, {}).d), w); z.g.rotation.y = Math.random() * 6; animarZombi(z, 0.016, 1);
      anillo.push(z);
    }
    window.__rzAnillo = anillo; _d.copy(_f); herir(ex, 1e6, false, _d, 1, false, 'pistola', 1);
    return { cx, cz, n: anillo.length };
  },
  anillo() { return (window.__rzAnillo || []).map(z => { const P = fis.puntos(z); return { vivo: z.vivo, rag: !!z.rag, pts: P ? Array.from(P) : null }; }); },
  llenarSangre() { // llena el pool de sangre hasta el tope de la calidad actual
    const c = CAL[AJ.calidad], col = new THREE.Color(0x6a0808);
    for (let k = 0; k < c.charcos + 4; k++) fis.sangre.charco(J.pos.x + (Math.random() - .5) * 16, J.pos.z + (Math.random() - .5) * 16, 0.5 + Math.random() * 0.5, col, 1);
    for (let k = 0; k < c.gotas + 4; k++) fis.sangre.gota(J.pos.x + (Math.random() - .5) * 16, J.pos.z + (Math.random() - .5) * 16, 0.2 + Math.random() * 0.2, col);
    return fis.sangre.activas;
  },
  marcasPrueba(n = 48) { for (let k = 0; k < n; k++) { _p.set(J.pos.x + (Math.random() - .5) * 8, J.pos.y + 0.02, J.pos.z + (Math.random() - .5) * 8); fis.marcas.marca(_p, 0, 1, 0, k % 3); } return fis.marcas.activas; },
  obstaculosCerca() { return colisiones.filter(c => c.cajas && Math.hypot(c.x - J.pos.x, c.z - J.pos.z) < 60).map(c => ({ x: c.x, z: c.z, metal: !!c.metal, madera: !!c.madera, k: c.cajas[0] })); },
  ponerJugadorXZ(x, z, yaw) { J.pos.x = x; J.pos.z = z; J.pos.y = piso(local(x, z, {}).d); J.yaw = yaw; J.pitch = -0.1; },
  ponerJugador(i, d, yaw = 0) { aMundo(i, d, J.pos); J.pos.y = piso(d); J.yaw = yaw; J.pitch = -0.1; },
  calidad(c) { AJ.calidad = c; aplicarCalidad(); },
  get capCal() { return CAL[AJ.calidad]; },
  dibujables() { // pruebas: qué objetos visibles entran al frustum, agrupados
    const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), r = {};
    const ver = (o, tag) => { if (!o.visible) return; const t = o.name || tag; if (o.isMesh || o.isPoints || o.isSprite || o.isLine) { if (o.isInstancedMesh && o.count === 0) return; if (o.frustumCulled && o.geometry && !(o.geometry.boundingSphere || o.geometry.computeBoundingSphere(), fr.intersectsObject(o))) return; const k = (t || '?') + '|' + (o.material.customProgramCacheKey && o.material.customProgramCacheKey() === 'sangreTramo' ? 'TRAMO' : '') + o.type + (o.isInstancedMesh ? 'I' + o.count : '') + '|' + (o.material.type || 'multi') + '|' + o.geometry.type + '|' + (o.parent && o.parent.type) + '|' + (o.parent && o.parent.parent && o.parent.parent.type); r[k] = (r[k] || 0) + (Array.isArray(o.material) ? o.material.length : 1); } for (const c of o.children) ver(c, t); };
    ver(scene, ''); return Object.entries(r).sort((a, b) => b[1] - a[1]); },
  dibujablesDet() { // pruebas: cada objeto visible en el frustum (tipo, vértices, posición, mapa, color)
    const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), out = [];
    scene.traverseVisible(o => { if (!(o.isMesh || o.isPoints || o.isSprite || o.isLine)) return; if (o.isInstancedMesh && o.count === 0) return; if (o.frustumCulled && o.geometry && !(o.geometry.boundingSphere || o.geometry.computeBoundingSphere(), fr.intersectsObject(o))) return;
      const m = o.material, p = new THREE.Vector3(); o.getWorldPosition(p); out.push([o.type + (o.isInstancedMesh ? o.count : ''), m.type, o.geometry.attributes.position.count, [Math.round(p.x), Math.round(p.y), Math.round(p.z)], m.color ? m.color.getHexString() : '', m.size || 0, m.blending, !!m.map, o.name || (o.parent && o.parent.name) || '']); });
    return out; },
  escena: () => scene, info: () => ({ calls: medidas.ultCalls, tris: medidas.ultTris, geos: renderer.info.memory.geometries, texs: renderer.info.memory.textures, progs: renderer.info.programs.length })
};
