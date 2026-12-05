// v13 · Solo en MVD, la expansión: los datos de la historia por días (la radio), las noches distintas, los vecinos que
// se vienen al refugio, las recetas del banco y el helicóptero del Ejército (modelo propio, con rotores que giran).
import * as THREE from 'https://esm.sh/three@0.160.0';
import { pint, caja } from './mvd2.js';

// ---------------- las noches ----------------
// tipo por día (la noche N es la que abre el día N): calma, llovizna, horda, apagón, horda grande con temporal…
export const NOCHES = {
  calma:    { nombre: 'Noche tranquila', sub: 'Se oyen pasos en las alcantarillas.' },
  llovizna: { nombre: 'Llovizna y viento', sub: 'El agua tapa tus pasos… y los de ellos. Ves menos.', clima: 'temporal' },
  horda:    { nombre: '¡Viene una horda!', sub: 'Se oyen cientos de pasos por Ciudadela. Van para el garaje.', horda: 12 },
  apagon:   { nombre: 'Apagón en el barrio', sub: 'Se cortó la luz. Prendé la linterna y movete agachado.', clima: 'apagon' },
  final:    { nombre: 'Temporal y horda', sub: 'La peor noche. Si aguantás, amanece el día del helicóptero.', clima: 'temporal', horda: 18 }
};
export function tipoNoche(dia) {
  if (dia <= 1) return 'calma';
  const L = { 2: 'llovizna', 3: 'horda', 4: 'apagon', 5: 'final' };
  return L[dia] || ['horda', 'apagon', 'llovizna'][(dia - 6) % 3];
}

// ---------------- la radio: un parte por día (se escucha en el refugio cuando la arreglás) ----------------
export const RADIO_DIAS = [
  /* día 1 */ 'Ksshh… «…acá Radio Sarandí, desde un generador en el Cerro. A los que estén escuchando en Ciudad Vieja y Cordón: el Comando General del Ejército va a evacuar por helicóptero. Punto de encuentro: Plazoleta Yi, al amanecer del quinto día. Prendan una bengala roja para que los vean. Repito: quinto día, al amanecer…»',
  /* día 2 */ '«…Radio Sarandí. Esta noche llovizna y viento del sur: no se escuchan los pasos, ni los de ustedes ni los de ellos. Las bengalas de la Aduana están en el depósito del puerto, los cajones rojos. Sin bengala el helicóptero no baja…»',
  /* día 3 */ '«…atención Cordón: los finados se juntan en manada y bajan por Ciudadela. Esta noche viene una horda grande. Tapien lo que puedan. Los que tengan a alguien, júntense en un solo lugar: solos no se aguanta…»',
  /* día 4 */ '«…UTE confirma que esta noche se corta la luz en todo el Centro. Muévanse agachados, sin linterna si pueden. Mañana al amanecer, Plazoleta Yi. El helicóptero espera cinco minutos y se va…»',
  /* día 5 */ '«…¡Hoy es el día! Plazoleta Yi, bengala roja en la fuente. Aguanten hasta que baje la escalera. A los que se quedan: el Comando manda víveres al que tenga refugio armado. Montevideo resiste…»',
  /* día 6+ */ '«…acá Radio Sarandí. El helicóptero ya pasó. A los que se quedaron en los barrios: cuiden la huerta, tapien de noche y no anden solos. Si tienen un refugio firme y gente, avisen: los anotamos como barrio que resiste…»'
];

// ---------------- los vecinos que se pueden venir al garaje ----------------
// cuando: estado del vecino que lo habilita · aporta: qué deja cada mañana (o qué hace) · con: los que se vienen juntos
export const VECINOS = {
  marta:    { cuando: E => E.estado === 'curada', aporta: 'cada mañana deja vendas y un té: +1 🧉', invita: 'Marta, en el garaje del Pocho tenemos catre y barricada. Venite.', si: 'Al fin una buena noticia. Llevo el botiquín, que allá les va a hacer falta.' },
  iglesias: { cuando: E => E.estado === 'rescatado', aporta: 'cuando dormís te cura entero (y +25 de blindaje)', invita: 'Doctor, en el garaje hay lugar. Usted cura y nosotros lo cuidamos.', si: 'Un médico en un taller mecánico. Bueno, los huesos y los motores no son tan distintos.' },
  nati:     { cuando: E => E.estado === 'ayudada', aporta: 'arma petardos con la pólvora del kiosco: +2 cada mañana', invita: 'Nati, venite al garaje, que ahí no entra nadie.', si: 'Le aviso a papá que voy. Llevo los petardos del kiosco, que en el garaje nadie los va a vender.' },
  silvia:   { cuando: E => !!E.comida && E.estado !== 'furgon', con: ['lucia', 'mateo'], aporta: 'con los gurises riegan y cuidan: la huerta rinde el doble', invita: 'Maestra, véngase con los gurises al garaje. Hay huerta y techo.', si: 'Vamos, chiquilines, en fila y de la mano. ¿Hay lugar para dibujar? Los gurises necesitan dibujar.' },
  hacha:    { cuando: E => E.estado === 'amigo', aporta: 'destila grappa en el fondo: +1 molotov cada mañana', invita: 'Hacha, el boliche ya fue. Venite al garaje.', si: 'Llevo el alambique. Donde hay grappa hay boliche, botija.' },
  walter:   { cuando: E => E.estado === 'tranqui', aporta: 'trae chatarra (+2 cada mañana) y defiende la cortina con la escopeta', invita: 'Walter, en el garaje nos vendría bien alguien con escopeta.', si: 'Ta. Pero la escopeta la tengo yo y la puerta la cuido yo. Llevo tablas y clavos.' }
};

// ---------------- recetas del banco de trabajo ----------------
// m = chatarra, p = pesos, n1 = solo con la prensa (banco nivel 1)
export const RECETAS = [
  { id: 'molotov', t: '🍾 2 molotov (grappa, trapo y una botella)', m: 1, p: 0 },
  { id: 'petardos', t: '🧨 3 petardos caseros', m: 1, p: 10 },
  { id: 'balas', t: '🔩 Cargadores para todas tus armas', m: 2, p: 0, mPrensa: 1 },
  { id: 'botiquin', t: '🩹 Botiquín casero (+1 🧉)', m: 1, p: 15 },
  { id: 'silenciador', t: '🔇 Silenciador de botella para la pistola (tiros casi mudos)', m: 3, p: 40, unico: true },
  { id: 'trampa', t: '🔔 Trampa de latas: 2 petardos que suenan solos (para despistar)', m: 1, p: 0, n1: true }
];
export const MEJORAS_REF = {
  catre:     [{ t: '🛏 Colchón y frazadas: dormís con la vida llena', m: 2, p: 60 }],
  banco:     [{ t: '⚙ Prensa de recarga: balas a mitad de precio y trampas de latas', m: 3, p: 80 }],
  huerta:    [{ t: '🌱 Armar la huerta (lechuga, acelga y tomate)', m: 2, p: 30 }, { t: '💧 Riego por goteo: rinde el doble', m: 2, p: 50 }],
  barricada: [{ t: '🪵 Tablones y bolsas de arena', m: 3, p: 0 }, { t: '🛡 Chapas atornilladas y neumáticos', m: 4, p: 60 }, { t: '⛓ Rejas soldadas y alambre de púas', m: 5, p: 120 }],
  radio:     [{ t: '🔧 Arreglar la radio (cables y una pila de auto)', m: 2, p: 0 }, { t: '📡 Antena en el techo: hablar con el Comando', m: 3, p: 60 }]
};
export const BARR_HP = [0, 320, 700, 1200];

// ---------------- el helicóptero del Ejército (un Huey verde oliva, como los de la Fuerza Aérea) ----------------
// el borroso del rotor: estelas de las palas más marcadas en la punta, nada en el centro (no un disco plano)
let _texDisco = null;
function texDisco() {
  if (_texDisco) return _texDisco;
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), m = N / 2;
  for (let k = 0; k < 2; k++) { // dos palas: una estela que se desvanece detrás de cada una
    for (let a = 0; a < 70; a++) { const an = k * Math.PI + a * 0.035, al = (1 - a / 70) ** 2;
      const g = x.createLinearGradient(m, m, m + Math.cos(an) * m, m + Math.sin(an) * m); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.25, `rgba(255,255,255,${0.10 * al})`); g.addColorStop(0.95, `rgba(255,255,255,${0.55 * al})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.strokeStyle = g; x.lineWidth = 3; x.beginPath(); x.moveTo(m, m); x.lineTo(m + Math.cos(an) * m, m + Math.sin(an) * m); x.stroke(); } }
  const r = x.createRadialGradient(m, m, m * 0.9, m, m, m); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.6, 'rgba(255,255,255,0.35)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = r; x.beginPath(); x.arc(m, m, m, 0, 6.3); x.fill(); // el arco de la punta de las palas
  _texDisco = new THREE.CanvasTexture(c); _texDisco.colorSpace = THREE.SRGBColorSpace; return _texDisco;
}
export function crearHelicoptero(scene) {
  const g = new THREE.Group(); g.name = 'helicoptero';
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 });
  const VERDE = 0x4a5a34, OSC = 0x2c3420, VID = 0x1c2a34;
  const P = [];
  const esf = (sx, sy, sz, x, y, z, hex, ws = 16) => P.push(pint(new THREE.SphereGeometry(1, ws, 12).scale(sx, sy, sz).translate(x, y, z), hex));
  const cilZ = (r1, r2, L, x, y, z, hex, n = 14) => { P.push(pint(new THREE.CylinderGeometry(r1, r2, L, n).rotateX(Math.PI / 2).translate(x, y, z), hex)); };
  // cabina: trompa redondeada + cuerpo de carga con puertas corredizas abiertas
  esf(1.05, 1.05, 1.35, 0, 1.55, 1.7, VERDE); esf(0.98, 0.72, 1.0, 0, 1.9, 2.2, VID); // parabrisas
  P.push(caja(2.0, 1.9, 3.0, 0, 0.6, -0.2, VERDE), caja(1.9, 0.08, 2.8, 0, 2.5, -0.2, OSC));
  P.push(caja(0.02, 1.3, 1.3, 1.01, 0.9, -0.1, 0x15180f), caja(0.02, 1.3, 1.3, -1.01, 0.9, -0.1, 0x15180f)); // el hueco de las puertas
  P.push(caja(0.05, 1.4, 1.2, 1.06, 0.85, -1.15, OSC), caja(0.05, 1.4, 1.2, -1.06, 0.85, -1.15, OSC)); // puertas corridas
  P.push(caja(1.2, 0.5, 1.6, 0, 2.5, -0.4, VERDE)); cilZ(0.32, 0.32, 1.0, 0, 2.95, -0.9, OSC); // capó de la turbina y escape
  // botalón de cola, deriva y estabilizadores
  cilZ(0.55, 0.22, 5.4, 0, 1.75, -4.3, VERDE); P.push(caja(0.12, 1.5, 0.9, 0, 1.7, -6.9, VERDE), caja(1.8, 0.06, 0.45, 0, 1.6, -5.6, VERDE));
  // marcas: escarapela azul y blanca a los lados, franja blanca y número
  for (const s of [-1, 1]) { P.push(pint(new THREE.CylinderGeometry(0.42, 0.42, 0.02, 20).rotateZ(Math.PI / 2).translate(s * 1.02, 1.5, 0.9), 0x2a4ab8), pint(new THREE.CylinderGeometry(0.28, 0.28, 0.025, 20).rotateZ(Math.PI / 2).translate(s * 1.025, 1.5, 0.9), 0xf2f2f2), pint(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 16).rotateZ(Math.PI / 2).translate(s * 1.03, 1.5, 0.9), 0xf2c200)); }
  P.push(caja(0.04, 0.3, 1.4, 1.06, 1.85, -3.6, 0xe8e8e0), caja(0.04, 0.3, 1.4, -1.06, 1.85, -3.6, 0xe8e8e0));
  // patines (esquíes) y sus patas
  for (const s of [-1, 1]) { cilZ(0.06, 0.06, 4.0, s * 1.05, 0.0, 0.1, 0x1c1c1c, 8); P.push(pint(new THREE.CylinderGeometry(0.06, 0.06, 0.4, 6).rotateX(Math.PI / 2).translate(s * 1.05, 0.06, 2.2), 0x1c1c1c)); for (const zz of [-0.9, 1.0]) P.push(caja(0.06, 0.65, 0.08, s * 1.0, 0.0, zz, 0x1c1c1c)); }
  // la escalera de soga que cuelga de la puerta
  for (let k = 0; k < 9; k++) P.push(caja(0.42, 0.04, 0.05, 1.25, -0.25 - k * 0.38, -0.4, 0x8a6a40)); for (const xx of [1.05, 1.45]) P.push(caja(0.025, 3.5, 0.025, xx, -3.3, -0.4, 0xc8b890));
  const geo = new THREE.BufferGeometry(); { let n = 0; for (const q of P) n += q.attributes.position.count; const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
    for (const q of P) { pos.set(q.attributes.position.array, o * 3); nor.set(q.attributes.normal.array, o * 3); col.set(q.attributes.color.array, o * 3); o += q.attributes.position.count; }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeBoundingSphere(); }
  const cuerpo = new THREE.Mesh(geo, mat); g.add(cuerpo);
  // rotor principal (dos palas largas con el mástil) y rotor de cola
  const matR = new THREE.MeshStandardMaterial({ color: 0x1a1a18, roughness: 0.6, metalness: 0.3 });
  const rotor = new THREE.Group(); rotor.position.set(0, 3.2, -0.3);
  rotor.add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.45, 10), matR));
  for (const s of [0, Math.PI]) { const pala = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.05, 0.36).translate(3.6, 0.22, 0), matR); pala.rotation.y = s; rotor.add(pala); }
  rotor.add(new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 0.12).translate(0, 0.3, 0), matR));
  g.add(rotor);
  const cola = new THREE.Group(); cola.position.set(0.12, 2.0, -7.1);
  for (const s of [0, Math.PI]) { const pala = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.7, 0.12).translate(0, 0.35, 0), matR); pala.rotation.x = s; cola.add(pala); }
  g.add(cola);
  // disco borroso del rotor (se ve cuando gira rápido) y el reflector
  const disco = new THREE.Mesh(new THREE.CircleGeometry(7.2, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x1c1c16, map: texDisco(), transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }));
  disco.position.set(0, 3.45, -0.3); g.add(disco);
  const cono = new THREE.Mesh(new THREE.ConeGeometry(3.2, 14, 24, 1, true).translate(0, -7, 0), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.08, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  cono.position.set(0, 0.4, 1.8); cono.rotation.x = 0.25; g.add(cono);
  g.visible = false; scene.add(g);
  return { g, rotor, cola, disco, cono,
    animar(dt, t) { rotor.rotation.y += dt * 26; cola.rotation.x += dt * 40; disco.material.opacity = 0.42 + 0.12 * Math.sin(t * 50); disco.rotation.y = t * 9; cono.material.opacity = 0.06 + 0.02 * Math.sin(t * 3); } };
}

// la bengala roja clavada en la fuente (un palo con la punta encendida; el fuego y el humo los pone efectos)
export function crearBengala(scene) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 8).translate(0, 0.2, 0), new THREE.MeshStandardMaterial({ color: 0xc82a1a, roughness: 0.6 })));
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8).translate(0, 0.42, 0), new THREE.MeshBasicMaterial({ color: 0xffd0b0 })));
  const brillo = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10).translate(0, 0.42, 0), new THREE.MeshBasicMaterial({ color: 0xff3010, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
  g.add(brillo); g.visible = false; scene.add(g);
  return { g, brillo };
}
