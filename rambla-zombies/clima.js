// v9.1: eventos de oleada al azar: apagón (linterna), temporal (lluvia, viento y relámpagos) y carnaval zombi (papelitos y murga).
// Todo con un par de buffers fijos que se reciclan alrededor de la cámara: nada se crea por cuadro.
import * as THREE from 'https://esm.sh/three@0.160.0';
import { CLIMA } from './world.js';

export const EVENTOS_OLA = {
  apagon: { nombre: '¡Apagón!', sub: 'Se cortó la luz en toda la rambla. Prendé la linterna del celu', plata: 1.25 },
  temporal: { nombre: 'Temporal del sur', sub: 'Lluvia y viento: no te oyen, pero tampoco ves', plata: 1.25 },
  carnaval: { nombre: 'Carnaval zombi', sub: 'Salió la murga a la rambla. Plata doble', plata: 2 }
};

export function crearClima(scene, movil) {
  const NL = movil ? 360 : 760, lp = new Float32Array(NL * 6), lv = new Float32Array(NL);
  const gL = new THREE.BufferGeometry(); gL.setAttribute('position', new THREE.BufferAttribute(lp, 3).setUsage(THREE.DynamicDrawUsage));
  const lluvia = new THREE.LineSegments(gL, new THREE.LineBasicMaterial({ color: 0xa8bcd8, transparent: true, opacity: 0.38, depthWrite: false }));
  lluvia.frustumCulled = false; lluvia.visible = false; scene.add(lluvia);
  const NC = movil ? 200 : 420, cp = new Float32Array(NC * 3), cc = new Float32Array(NC * 3), cf = new Float32Array(NC);
  const PAL = [0xff3a6a, 0xffd23a, 0x3ad0ff, 0x7aff5a, 0xc05aff, 0xff8a2a].map(h => new THREE.Color(h));
  for (let i = 0; i < NC; i++) { const c = PAL[i % PAL.length]; cc.set([c.r, c.g, c.b], i * 3); cf[i] = Math.random() * 6.28; }
  const gC = new THREE.BufferGeometry(); gC.setAttribute('position', new THREE.BufferAttribute(cp, 3).setUsage(THREE.DynamicDrawUsage)); gC.setAttribute('color', new THREE.BufferAttribute(cc, 3));
  const confeti = new THREE.Points(gC, new THREE.PointsMaterial({ size: 0.13, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false }));
  confeti.frustumCulled = false; confeti.visible = false; scene.add(confeti);
  let tipo = null, rayoT = 4, rayo2 = 0, truenoT = -1;
  const VX = 4.5; // viento del sur: la lluvia viene cruzada
  const gota = (i, p, alto) => { const x = p.x + (Math.random() - .5) * 44, z = p.z + (Math.random() - .5) * 44, y = alto ? p.y + Math.random() * 18 - 3 : p.y + 15; lp.set([x, y, z, x - VX * 0.035, y - 0.75, z], i * 6); lv[i] = 22 + Math.random() * 6; };
  const papel = (i, p, alto) => { cp[i * 3] = p.x + (Math.random() - .5) * 30; cp[i * 3 + 2] = p.z + (Math.random() - .5) * 30; cp[i * 3 + 1] = alto ? p.y + Math.random() * 10 - 1 : p.y + 9; };
  return {
    get tipo() { return tipo; },
    set(t, p) {
      tipo = t || null; lluvia.visible = tipo === 'temporal'; confeti.visible = tipo === 'carnaval'; rayoT = 3 + Math.random() * 3;
      if (lluvia.visible) { for (let i = 0; i < NL; i++) gota(i, p, true); gL.attributes.position.needsUpdate = true; }
      if (confeti.visible) { for (let i = 0; i < NC; i++) papel(i, p, true); gC.attributes.position.needsUpdate = true; }
      if (!tipo) CLIMA.flash = 0;
    },
    // devuelve 'trueno' en el cuadro en que tiene que sonar (con demora tras el relámpago)
    update(dt, t, p) {
      const obj = tipo === 'apagon' ? 1 : tipo === 'temporal' ? 0.4 : 0;
      CLIMA.oscuro += (obj - CLIMA.oscuro) * Math.min(1, dt * 2.2); if (Math.abs(CLIMA.oscuro - obj) < 0.002) CLIMA.oscuro = obj;
      CLIMA.flash *= Math.exp(-dt * 10); if (CLIMA.flash < 0.01) CLIMA.flash = 0;
      let ev = null;
      if (tipo === 'temporal') {
        if ((rayoT -= dt) <= 0) { rayoT = 6 + Math.random() * 7; CLIMA.flash = 1; rayo2 = 0.14; truenoT = 0.5 + Math.random() * 1.2; }
        if (rayo2 > 0 && (rayo2 -= dt) <= 0) CLIMA.flash = 0.8; // doble destello
        if (truenoT > 0 && (truenoT -= dt) <= 0) ev = 'trueno';
        for (let i = 0; i < NL; i++) {
          const o = i * 6, dy = lv[i] * dt, dx = VX * dt;
          lp[o + 1] -= dy; lp[o + 4] -= dy; lp[o] += dx; lp[o + 3] += dx;
          if (lp[o + 4] < p.y - 3 || Math.abs(lp[o] - p.x) > 24 || Math.abs(lp[o + 2] - p.z) > 24) gota(i, p, false);
        }
        gL.attributes.position.needsUpdate = true;
      } else if (tipo === 'carnaval') {
        for (let i = 0; i < NC; i++) {
          const o = i * 3; cp[o + 1] -= (0.9 + (i % 5) * 0.12) * dt; cp[o] += Math.sin(t * 2.3 + cf[i]) * 0.9 * dt; cp[o + 2] += Math.cos(t * 1.7 + cf[i]) * 0.7 * dt;
          if (cp[o + 1] < p.y - 1.5 || Math.abs(cp[o] - p.x) > 16 || Math.abs(cp[o + 2] - p.z) > 16) papel(i, p, false);
        }
        gC.attributes.position.needsUpdate = true;
      }
      return ev;
    }
  };
}
