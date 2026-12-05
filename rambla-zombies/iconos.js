// v12: íconos de armas sacados de los modelos 3D reales (no dibujos aparte). Se renderizan de a uno en ratos libres,
// en la misma escena del arma en primera persona (mismas luces = mismos shaders, no compila nada nuevo).
// Cada arma da dos imágenes: 'blanco' (silueta clara con volumen, estilo rueda de GTA) y 'color' (para el arsenal).
import * as THREE from 'https://esm.sh/three@0.160.0';
const W = 512, H = 256;
function cajaVis(o) { // solo lo que se ve (las manos ocultas no cuentan)
  const b = new THREE.Box3(), t = new THREE.Box3(); o.updateMatrixWorld(true);
  o.traverseVisible(m => { if (m.isMesh) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); t.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld); b.union(t); } });
  return b;
}
export function crearIconos({ renderer, escena, fuente }) {
  const cache = new Map(), cola = [];
  let rt = null, cam = null, buf = null, lienzo = null, g = null, chico = null, gc = null;
  function preparar() {
    rt = new THREE.WebGLRenderTarget(W, H); rt.texture.colorSpace = THREE.SRGBColorSpace;
    cam = new THREE.OrthographicCamera(-1, 1, 0.5, -0.5, 0.01, 20);
    buf = new Uint8Array(W * H * 4);
    lienzo = document.createElement('canvas'); lienzo.width = W; lienzo.height = H; g = lienzo.getContext('2d');
    chico = document.createElement('canvas'); chico.width = W / 2; chico.height = H / 2; gc = chico.getContext('2d', { willReadFrequently: true });
  }
  function hacer(id) {
    const obj = fuente(id); if (!obj) { cache.set(id, null); return; }
    if (!rt) preparar();
    // apaisado: el eje más largo queda horizontal, la boca a la derecha
    const piv = new THREE.Group(); piv.add(obj); obj.updateMatrixWorld(true);
    let caja = cajaVis(piv), t = caja.getSize(new THREE.Vector3());
    if (t.y > t.z * 1.15 && t.y > t.x) { obj.rotation.x += -Math.PI / 2; obj.updateMatrixWorld(true); caja = cajaVis(piv); t = caja.getSize(new THREE.Vector3()); }
    const c = caja.getCenter(new THREE.Vector3()); obj.position.sub(c);
    piv.rotation.set(0.0, 0, 0); piv.updateMatrixWorld(true);
    const ocultos = []; for (const o of escena.children) if (o.visible && !o.isLight) { o.visible = false; ocultos.push(o); }
    escena.add(piv);
    const ancho = Math.max(t.z, t.y * 2) * 1.08; // encuadre 2:1 con margen
    cam.left = -ancho / 2; cam.right = ancho / 2; cam.top = ancho / 4; cam.bottom = -ancho / 4; cam.updateProjectionMatrix();
    cam.position.set(4, 0.35, 0); cam.lookAt(0, 0, 0); // de costado, apenas desde arriba
    const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(), prev = renderer.getRenderTarget(), auto = renderer.autoClear;
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.autoClear = true; renderer.clear(); renderer.render(escena, cam);
    renderer.readRenderTargetPixels(rt, 0, 0, W, H, buf);
    renderer.setRenderTarget(prev); renderer.setClearColor(cc, ca); renderer.autoClear = auto;
    escena.remove(piv); for (const o of ocultos) o.visible = true;
    const img = g.createImageData(W, H), d = img.data;
    for (let y = 0; y < H; y++) d.set(buf.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); // WebGL lee de abajo para arriba
    g.putImageData(img, 0, 0); gc.clearRect(0, 0, W / 2, H / 2); gc.drawImage(lienzo, 0, 0, W / 2, H / 2);
    const color = chico.toDataURL('image/png');
    // versión clara: luminancia levantada, sin color, con un borde oscuro fino para que se lea sobre cualquier fondo
    const im2 = gc.getImageData(0, 0, W / 2, H / 2), e = im2.data;
    for (let i = 0; i < e.length; i += 4) {
      if (e[i + 3] < 8) continue;
      const l = (e[i] * 0.3 + e[i + 1] * 0.59 + e[i + 2] * 0.11) / 255, v = 150 + 105 * Math.min(1, Math.pow(l, 0.6) * 1.5);
      e[i] = e[i + 1] = e[i + 2] = v;
    }
    gc.putImageData(im2, 0, 0);
    const blanco = chico.toDataURL('image/png');
    cache.set(id, { blanco, color });
    if (obj.userData.desechable) obj.traverse(o => { if (o.isMesh && o.geometry) o.geometry.dispose(); });
  }
  function pedir(ids) { for (const id of ids) if (!cache.has(id) && !cola.includes(id)) cola.push(id); }
  function trabajar(n = 2) { while (n-- > 0 && cola.length) { const id = cola.shift(); try { hacer(id); } catch (err) { console.warn('icono', id, err); cache.set(id, null); } } return cola.length; }
  function ya(id) { if (!cache.has(id)) { const k = cola.indexOf(id); if (k >= 0) cola.splice(k, 1); try { hacer(id); } catch (err) { cache.set(id, null); } } return cache.get(id); }
  return { pedir, trabajar, ya, get: id => cache.get(id), pendientes: () => cola.length };
}
// lanzables: dibujados a mano en canvas (son objetos simples)
export function iconoLanzable(tipo) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.lineJoin = 'round'; g.lineCap = 'round';
  if (tipo === 'molotov') { // botella de grappa con trapo
    g.save(); g.translate(128, 64); g.rotate(-0.35);
    const gr = g.createLinearGradient(0, -26, 0, 26); gr.addColorStop(0, '#f4f4f4'); gr.addColorStop(0.5, '#c9c9c9'); gr.addColorStop(1, '#9a9a9a');
    g.fillStyle = gr; g.strokeStyle = '#222'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(-70, -24); g.lineTo(10, -24); g.quadraticCurveTo(30, -24, 38, -10); g.lineTo(62, -9); g.lineTo(62, 9); g.lineTo(38, 10); g.quadraticCurveTo(30, 24, 10, 24); g.lineTo(-70, 24); g.quadraticCurveTo(-78, 24, -78, 16); g.lineTo(-78, -16); g.quadraticCurveTo(-78, -24, -70, -24); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#e6e6e6'; g.fillRect(-55, -16, 44, 32); g.strokeRect(-55, -16, 44, 32); // etiqueta
    g.fillStyle = '#bbb'; g.beginPath(); g.moveTo(60, -10); g.quadraticCurveTo(80, -24, 96, -12); g.quadraticCurveTo(84, 0, 98, 10); g.quadraticCurveTo(80, 18, 60, 10); g.closePath(); g.fill(); g.stroke(); // trapo
    g.restore();
  } else { // ristra de petardos
    for (let i = 0; i < 5; i++) {
      const x = 52 + i * 34, y = 64 + (i % 2) * 8;
      const gr = g.createLinearGradient(x - 12, 0, x + 12, 0); gr.addColorStop(0, '#9a9a9a'); gr.addColorStop(0.45, '#f2f2f2'); gr.addColorStop(1, '#a8a8a8');
      g.fillStyle = gr; g.strokeStyle = '#222'; g.lineWidth = 3; g.beginPath(); g.roundRect(x - 12, y - 30, 24, 60, 5); g.fill(); g.stroke();
      g.strokeStyle = '#ddd'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y - 30); g.quadraticCurveTo(x + 6, y - 44, x + 14, y - 48); g.stroke();
    }
    g.strokeStyle = '#ccc'; g.lineWidth = 3; g.beginPath(); g.moveTo(52, 30); for (let i = 1; i < 5; i++) g.lineTo(52 + i * 34 + 6, 26 - (i % 2) * 4); g.stroke();
  }
  return c.toDataURL('image/png');
}
