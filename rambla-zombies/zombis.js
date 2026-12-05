// Zombis low-poly con volumen: cápsulas y esferas, sombreado con oclusión falsa (colores de vértice)
// y un borde de luz (rim) para que se lean de noche. Cada zombi es un esqueleto de Object3D vacíos
// y toda la horda se dibuja con InstancedMesh: ~15 draw calls sin importar cuántos haya.
import * as THREE from 'https://esm.sh/three@0.160.0';
import { ARTE_DET, ARTE_FLAGS, instalarArte, vestirZombi } from './zombis-arte.js'; // arte v8: ropa uruguaya, caras y cuerpos

const PIEL = [0x7f9a68, 0x8ea37a, 0x9aa486, 0x6f8a70, 0xa9ab90, 0x8a9a5a, 0xb0a890, 0x7a8e90];
const REMERA = [0x8a2e2e, 0x2e4a80, 0x6a6a4a, 0x9a7a50, 0x3a6a4a, 0x7a3a7a, 0xa8a8a8, 0x7ab8e8, 0xd8b040, 0xd0d0c8, 0x4a4a4a, 0xc85a28];
const PANT = [0x26304a, 0x4a3a24, 0x2e2e2e, 0x34507a, 0x5a5040];
const OJO = { murguista: 0xd060ff, surfista: 0x40f0ff, hincha: 0xffe14a, cuidacoches: 0xff7a10, normal: 0xffe14a, corredor: 0xff3020, gateador: 0xfff0a0, escupidor: 0x80ff40, explosivo: 0xff7a10, tanque: 0xff8a00, griton: 0xd8f4ff, patovica: 0xff1010, cerro: 0xff2a00, anzuelo: 0x60e0ff, garrafero: 0xff8a10, bengala: 0xff2020, lubolo: 0xffd040, tablado: 0xff40c0 };

// hit: esferas de impacto [altura, radio, adelanto] en unidades del modelo (se multiplican por la escala)
const HIT_PARADO = [[1.74, 0.24, 0.04], [1.2, 0.38, 0], [0.5, 0.3, 0]];
const HIT_GATEA = [[0.5, 0.24, 0.95], [0.32, 0.4, 0.45], [0.25, 0.3, -0.05]];
let slotZ = 0; // ángulo áureo: cada zombi tiene su lugar en el cerco
export const TIPOS = {
  normal: { nombre: 'Zombi', vida: 70, vel: 1.75, escala: 1, dano: 9, puntos: 100, alcance: 1.25, prep: 0.45, hit: HIT_PARADO },
  corredor: { nombre: 'Corredor', vida: 45, vel: 4.0, escala: 0.92, dano: 6, puntos: 150, alcance: 1.2, prep: 0.3, hit: HIT_PARADO },
  gateador: { nombre: 'Gateador', vida: 50, vel: 1.9, escala: 1, dano: 8, puntos: 120, alcance: 1.3, prep: 0.4, hit: HIT_GATEA },
  escupidor: { nombre: 'Escupidor', vida: 60, vel: 1.5, escala: 1.02, dano: 12, puntos: 180, alcance: 1.25, prep: 0.7, hit: HIT_PARADO, rango: true },
  explosivo: { nombre: 'Explosivo', vida: 55, vel: 2.3, escala: 1.05, dano: 35, puntos: 160, alcance: 2.0, prep: 0.7, hit: HIT_PARADO },
  tanque: { nombre: 'Tanque', vida: 420, vel: 1.0, escala: 1.55, dano: 22, puntos: 400, alcance: 1.85, prep: 0.65, hit: HIT_PARADO },
  griton: { nombre: 'Gritón', vida: 55, vel: 1.6, escala: 0.97, dano: 7, puntos: 170, alcance: 1.2, prep: 1.1, hit: HIT_PARADO },
  patovica: { nombre: 'El Patovica del Cordón', vida: 2400, vel: 1.35, escala: 2.15, dano: 26, puntos: 3000, alcance: 2.4, prep: 0.7, hit: HIT_PARADO, jefe: true },
  cerro: { nombre: 'El Zombi del Cerro', vida: 9000, vel: 1.25, escala: 3.4, dano: 30, puntos: 10000, alcance: 3.4, prep: 1.0, hit: HIT_PARADO, jefe: true },
  // v8: jefes nuevos (IA y ataques en game.js, efectos en jefes.js)
  anzuelo: { nombre: 'Don Anzuelo', vida: 2000, vel: 1.25, escala: 2.0, dano: 22, puntos: 2500, alcance: 2.3, prep: 0.7, hit: HIT_PARADO, jefe: true },
  garrafero: { nombre: 'El Garrafero', vida: 2900, vel: 1.15, escala: 2.1, dano: 24, puntos: 3500, alcance: 2.4, prep: 0.75, hit: HIT_PARADO, jefe: true },
  bengala: { nombre: 'El Bengala', vida: 3400, vel: 1.55, escala: 2.05, dano: 24, puntos: 4000, alcance: 2.3, prep: 0.6, hit: HIT_PARADO, jefe: true },
  lubolo: { nombre: 'El Lubolo Mayor', vida: 4400, vel: 1.1, escala: 2.35, dano: 26, puntos: 5000, alcance: 2.6, prep: 0.7, hit: HIT_PARADO, jefe: true },
  // v9.1: tipos nuevos
  murguista: { nombre: 'Murguista', vida: 85, vel: 1.45, escala: 1, dano: 8, puntos: 190, alcance: 1.25, prep: 0.5, hit: HIT_PARADO },
  surfista: { nombre: 'Surfista de la Brava', vida: 42, vel: 4.5, escala: 0.96, dano: 8, puntos: 170, alcance: 1.2, prep: 0.28, hit: HIT_PARADO },
  hincha: { nombre: 'Hincha', vida: 62, vel: 1.95, escala: 1, dano: 8, puntos: 120, alcance: 1.25, prep: 0.42, hit: HIT_PARADO },
  cuidacoches: { nombre: 'El Cuidacoches', vida: 2600, vel: 1.3, escala: 2.05, dano: 22, puntos: 3200, alcance: 2.3, prep: 0.7, hit: HIT_PARADO, jefe: true },
  asador: { nombre: 'El Asador del Mercado', vida: 2900, vel: 1.3, escala: 2.45, dano: 26, puntos: 5000, alcance: 2.6, prep: 0.8, hit: HIT_PARADO, jefe: true }, // v14
  tablado: { nombre: 'Don Tablado', vida: 5600, vel: 1.2, escala: 2.5, dano: 28, puntos: 6500, alcance: 2.8, prep: 0.75, hit: HIT_PARADO, jefe: true }
};


// oclusión falsa: más oscuro abajo, un poco de mugre al azar
function ao(geo, oscuro = 0.55, ruido = 0.12) {
  geo.computeBoundingBox();
  const b = geo.boundingBox, p = geo.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const k = (p.getY(i) - b.min.y) / ((b.max.y - b.min.y) || 1);
    const v = (oscuro + (1 - oscuro) * Math.pow(k, 0.7)) * (1 - Math.random() * ruido);
    c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = v;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return geo;
}
const cap = (r, l, cs = 4, rs = 8) => new THREE.CapsuleGeometry(r, l, cs, rs);


// ---------- detalles de ropa y heridas ----------
// Cada fila es una pieza pegada a un hueso del zombi: [pieza, hueso, posición, escala, rotación, color, bandera, límite]
// Las piezas se agrupan en pocas mallas instanciadas (caja, cilindro, esfera, toro...) y solo se dibujan si la bandera del zombi está prendida.
const zF = x => 0.148 * Math.sqrt(Math.max(0.05, 1 - (x / 0.2375) ** 2)) + 0.004; // frente del torso a un costado
const DET = [
  ['cilindro', 'cuerpo', [0, 0.735, 0], [0.15, 0.13, 0.15], [0, 0, 0], 'piel', null, null],
  // cinturón
  ['cilindro', 'cadera', [0, 0.045, 0], [0.335, 0.045, 0.295], [0, 0, 0], 'cuero', 'cinto', null],
  ['caja', 'cadera', [0, 0.045, 0.149], [0.05, 0.04, 0.014], [0, 0, 0], 'metal', 'cinto', null],
  // camisetas de fútbol: Peñarol (rayas), Nacional (banda)
  ...[-0.15, 0, 0.15].map(x => ['caja', 'torso', [x, 0.08, zF(x)], [0.05, 0.5, 0.014], [0, x * 2.2, 0], 'acc1', 'pena', null]),
  ['caja', 'torso', [0, 0.12, 0.151], [0.52, 0.085, 0.016], [0, 0, 0], 'acc1', 'nac', null],
  // gorra, barba, anteojos oscuros, bufanda, cadena
  ['gorra', 'cabeza', [0, 0.098, -0.004], [1, 1, 1], [0, 0, 0], 'acc1', 'gorra', 'c'],
  ['caja', 'cabeza', [0, 0.105, 0.245], [0.2, 0.014, 0.15], [0.12, 0, 0], 'acc1', 'gorra', 'c'],
  ['caja', 'cabeza', [0, -0.05, 0.115], [0.13, 0.07, 0.09], [0, 0, 0], 'pelo', 'barba', 'c'],
  ['caja', 'cabeza', [0, 0.125, 0.148], [0.3, 0.05, 0.04], [0, 0, 0], 'negro', 'lentes', 'c'],
  ['toro', 'cuerpo', [0, 0.735, 0], [0.23, 0.23, 0.23], [0, 0, 0], 'acc1', 'bufanda', null],
  ['toro', 'cuerpo', [0, 0.69, 0.0], [0.27, 0.27, 0.27], [0, 0, 0], 'oro', 'cadena', null],
  // mochila, termo (con la mano)
  ['caja', 'torso', [0, 0.02, -0.2], [0.3, 0.38, 0.14], [0, 0, 0], 'acc2', 'mochila', null],
  ['cilindro', 'hombro1', [0.05, -0.44, 0.07], [0.085, 0.3, 0.085], [0, 0, 0], 'acc2', 'termo', 'b1'],
  // costillas al aire, tajos, vendas
  ...[0, 1, 2].map(i => ['cilindro', 'torso', [-0.085, 0.16 - i * 0.075, 0.147], [0.014, 0.15, 0.014], [0, 0.25, 1.4 + i * 0.12], 'hueso', 'costillas', null]),
  ['caja', 'cab', [0.07, 0, 0.146], [0.075, 0.016, 0.014], [0, 0, 0.5], 'tajo', 'tajo', 'c'],
  ['caja', 'brazo0', [0, -0.3, 0.063], [0.012, 0.11, 0.014], [0, 0, 0], 'tajo', 'tajo', 'b0'],
  ['cilindro', 'brazo1', [0, -0.34, 0], [0.138, 0.12, 0.138], [0, 0, 0], 'venda', 'venda', 'b1'],
  // chaleco refractivo
  ['chaleco', 'torso', [0, 0, 0], [1.03, 1, 1.05], [0, 0, 0], 'acc2', 'chaleco', null],
  ['caja', 'torso', [-0.105, 0.04, 0.158], [0.045, 0.52, 0.014], [0, -0.32, 0], 'plata', 'chaleco', null],
  ['caja', 'torso', [0.105, 0.04, 0.158], [0.045, 0.52, 0.014], [0, 0.32, 0], 'plata', 'chaleco', null],
  ['caja', 'torso', [0, -0.12, 0.162], [0.4, 0.04, 0.014], [0, 0, 0], 'plata', 'chaleco', null],
  // traje: solapas, camisa y corbata
  ['caja', 'torso', [0, 0.14, 0.152], [0.17, 0.33, 0.012], [0, 0, 0], 'blanco', 'traje', null],
  ['caja', 'torso', [-0.09, 0.13, 0.156], [0.058, 0.35, 0.03], [0, 0, 0.26], 'traje', 'traje', null],
  ['caja', 'torso', [0.09, 0.13, 0.156], [0.058, 0.35, 0.03], [0, 0, -0.26], 'traje', 'traje', null],
  ['caja', 'torso', [0, 0.08, 0.16], [0.06, 0.3, 0.016], [0, 0, 0], 'acc1', 'corbata', null],
  // el Zombi del Cerro: la piedra le crece de la espalda
  ['roca', 'cuerpo', [-0.3, 0.62, -0.02], [1.2, 1, 1.1], [0.4, 0.2, 0.3], 'piedra', 'rocas', null],
  ['roca', 'cuerpo', [0.3, 0.66, -0.04], [1.5, 1.2, 1.3], [0.2, 1.1, 0.5], 'piedra', 'rocas', null],
  ['roca', 'cuerpo', [0.02, 0.42, -0.22], [1.6, 1.4, 1.2], [1, 0.4, 0.1], 'piedra', 'rocas', null],
  ['roca', 'cuerpo', [-0.14, 0.1, -0.2], [1.1, 0.9, 1], [0.6, 0.9, 0.2], 'piedra', 'rocas', null],
  ...[[-0.13, 0.22], [0.1, 0.3], [-0.02, 0.05], [0.14, 0.0], [-0.12, -0.12]].map(([x, y], i) => ['pua', 'torso', [x, y, -0.16], [1 + (i % 2) * 0.4, 1 + (i % 3) * 0.3, 1], [-1.25 + i * 0.1, x * 2, 0], 'piedra', 'rocas', null]),
  // el Explosivo lleva una garrafa de supergás atada al pecho
  ['cilindro', 'torso', [0, 0, 0.2], [0.24, 0.42, 0.24], [0, 0, 0], 'naranja', 'garrafa', null],
  ['cilindro', 'torso', [0, 0.25, 0.2], [0.07, 0.08, 0.07], [0, 0, 0], 'metal', 'garrafa', null],
  ['caja', 'torso', [0, 0.1, 0.2], [0.5, 0.03, 0.3], [0, 0, 0], 'negro', 'garrafa', null],
  // el Escupidor: bultos hinchados
  ['esfera', 'torso', [-0.13, 0.2, 0.13], [0.17, 0.17, 0.17], [0, 0, 0], 'sangre', 'bultos', null],
  ['esfera', 'cab', [0.07, 0.07, 0.1], [0.1, 0.1, 0.1], [0, 0, 0], 'sangre', 'bultos', 'c'],
  // ===== v8: jefes nuevos =====
  // Don Anzuelo: sombrero de pescador y piloto amarillos, caña con reel, balde
  ['cilindro', 'cab', [0, 0.17, -0.005], [0.3, 0.1, 0.3], [0, 0, 0], 'amarillo', 'pesca', 'c'],
  ['cilindro', 'cab', [0, 0.125, -0.005], [0.48, 0.018, 0.48], [-0.08, 0, 0], 'amarillo', 'pesca', 'c'],
  ['chaleco', 'torso', [0, -0.02, 0], [1.06, 1.12, 1.08], [0, 0, 0], 'amarillo', 'pesca', null],
  ['caja', 'torso', [0, -0.02, 0.172], [0.02, 0.5, 0.012], [0, 0, 0], 'negro', 'pesca', null],
  ['cilindro', 'mano1', [0, -0.02, 0.78], [0.028, 1.65, 0.028], [1.42, 0, 0], 'cana', 'pesca', 'b1'],
  ['cilindro', 'mano1', [0.07, -0.04, 0.14], [0.09, 0.05, 0.09], [0, 0, 1.57], 'metal', 'pesca', 'b1'],
  ['cilindro', 'mano0', [0, -0.16, 0], [0.24, 0.26, 0.24], [0, 0, 0], 'acc2', 'pesca', 'b0'],
  ['toro', 'mano0', [0, -0.02, 0], [0.22, 0.22, 0.22], [1.57, 0, 0], 'metal', 'pesca', 'b0'],
  // El Garrafero: tres garrafas en la espalda y una en la mano, mameluco y gorra
  ['cilindro', 'torso', [-0.15, -0.02, -0.27], [0.25, 0.46, 0.25], [0, 0, 0], 'naranja', 'garrafas', null],
  ['cilindro', 'torso', [0.15, -0.02, -0.27], [0.25, 0.46, 0.25], [0, 0, 0], 'naranja', 'garrafas', null],
  ['cilindro', 'torso', [0, 0.06, -0.42], [0.25, 0.46, 0.25], [0, 0, 0], 'naranja', 'garrafas', null],
  ['cilindro', 'torso', [-0.15, 0.25, -0.27], [0.08, 0.07, 0.08], [0, 0, 0], 'metal', 'garrafas', null],
  ['cilindro', 'torso', [0.15, 0.25, -0.27], [0.08, 0.07, 0.08], [0, 0, 0], 'metal', 'garrafas', null],
  ['cilindro', 'torso', [0, 0.33, -0.42], [0.08, 0.07, 0.08], [0, 0, 0], 'metal', 'garrafas', null],
  ['caja', 'torso', [0, 0.0, -0.2], [0.5, 0.05, 0.08], [0, 0, 0], 'cuero', 'garrafas', null],
  ['caja', 'torso', [-0.12, 0.05, 0.16], [0.05, 0.55, 0.02], [0, 0, 0], 'cuero', 'garrafas', null],
  ['caja', 'torso', [0.12, 0.05, 0.16], [0.05, 0.55, 0.02], [0, 0, 0], 'cuero', 'garrafas', null],
  ['cilindro', 'mano1', [0, -0.04, -0.2], [0.2, 0.32, 0.2], [1.57, 0, 0], 'naranja', 'garrafaMano', 'b1'],
  ['cilindro', 'mano1', [0, -0.04, -0.02], [0.07, 0.05, 0.07], [1.57, 0, 0], 'metal', 'garrafaMano', 'b1'],
  // El Bengala: piluso, pañuelo en la cara, bandera de capa y bengalas en las manos
  ['cilindro', 'cab', [0, 0.17, 0], [0.31, 0.12, 0.31], [0, 0, 0], 'amarillo', 'barra', 'c'],
  ['cilindro', 'cab', [0, 0.11, 0], [0.44, 0.06, 0.44], [0, 0, 0], 'amarillo', 'barra', 'c'],
  ['caja', 'cab', [0, -0.045, 0.115], [0.27, 0.1, 0.12], [0, 0, 0], 'acc2', 'barra', 'c'],
  ['caja', 'torso', [0, -0.08, -0.2], [0.52, 0.78, 0.02], [0.08, 0, 0], 'amarillo', 'barra', null],
  ['caja', 'torso', [-0.13, -0.08, -0.212], [0.09, 0.78, 0.02], [0.08, 0, 0], 'negro', 'barra', null],
  ['caja', 'torso', [0.13, -0.08, -0.212], [0.09, 0.78, 0.02], [0.08, 0, 0], 'negro', 'barra', null],
  ['cilindro', 'mano1', [0, -0.08, 0.05], [0.05, 0.3, 0.05], [0, 0, 0], 'rojo', 'barra', 'b1'],
  ['cilindro', 'mano0', [0, -0.08, 0.05], [0.05, 0.3, 0.05], [0, 0, 0], 'rojo', 'bengala2', 'b0'],
  // El Lubolo Mayor: tambor piano colgado, palo, vincha y pintura blanca
  ['cilindro', 'cuerpo', [-0.07, -0.02, 0.27], [0.38, 0.46, 0.38], [0.65, 0, 0.12], 'acc1', 'tambor', null],
  ['cilindro', 'cuerpo', [-0.070, 0.167, 0.412], [0.39, 0.02, 0.39], [0.65, 0, 0.12], 'lonja', 'tambor', null],
  ['toro', 'cuerpo', [-0.070, 0.107, 0.367], [0.4, 0.3, 0.4], [0.65, 0, 0.12], 'acc2', 'tambor', null],
  ['toro', 'cuerpo', [-0.070, -0.147, 0.173], [0.4, 0.3, 0.4], [0.65, 0, 0.12], 'acc2', 'tambor', null],
  ['caja', 'torso', [0, 0.05, 0.16], [0.06, 0.62, 0.02], [0, 0, 0.75], 'cuero', 'tambor', null],
  ['cilindro', 'mano1', [0, -0.12, 0.06], [0.035, 0.38, 0.035], [0.4, 0, 0], 'madera', 'tambor', 'b1'],
  ['toro', 'cab', [0, 0.07, 0], [0.335, 0.4, 0.335], [0, 0, 0], 'acc2', 'tambor', 'c'],
  ...[-0.1, 0.1].map(x => ['caja', 'torso', [x, 0.1, zF(x) + 0.004], [0.03, 0.3, 0.01], [0, x * 2.2, 0.3 * Math.sign(x)], 'blanco', 'tambor', null]),
  ['caja', 'cab', [0, 0.04, 0.152], [0.2, 0.02, 0.01], [0, 0, 0], 'blanco', 'tambor', 'c'],
  // Don Tablado: galera, frac con colas, rombos de colores, cara pintada y guantes blancos
  ['cilindro', 'cab', [0, 0.27, -0.01], [0.27, 0.34, 0.27], [-0.06, 0, 0], 'negro', 'murga', 'c'],
  ['cilindro', 'cab', [0, 0.14, 0], [0.44, 0.02, 0.44], [-0.06, 0, 0], 'negro', 'murga', 'c'],
  ['cilindro', 'cab', [0, 0.17, -0.002], [0.275, 0.05, 0.275], [-0.06, 0, 0], 'acc1', 'murga', 'c'],
  ['caja', 'cuerpo', [0, 0.02, -0.19], [0.36, 0.62, 0.03], [0.18, 0, 0], 'acc2', 'murga', null],
  ...[[-0.09, 0.2, 'acc1'], [0.09, 0.2, 'acc2'], [-0.09, 0.0, 'acc2'], [0.09, 0.0, 'acc1'], [0, 0.1, 'oro']].map(([x, y, c]) => ['caja', 'torso', [x, y, zF(x) + 0.006], [0.1, 0.1, 0.012], [0, x * 2.2, 0.785], c, 'murga', null]),
  ['caja', 'cuerpo', [0, 0.72, 0.13], [0.16, 0.06, 0.04], [0, 0, 0], 'acc1', 'murga', null],
  ...[-1, 1].map(sx => ['caja', 'cab', [sx * 0.058, 0.04, 0.143], [0.05, 0.05, 0.01], [0, sx * 0.35, 0.785], 'negro', 'murga', 'c']),
  ['esfera', 'mano0', [0, 0, 0], [0.17, 0.2, 0.15], [0, 0, 0], 'blanco', 'murga', 'b0'],
  ['esfera', 'mano1', [0, 0, 0], [0.17, 0.2, 0.15], [0, 0, 0], 'blanco', 'murga', 'b1'],
  // v14 · El Asador: boina, delantal de cuero quemado, cuchilla de carnicero, parrilla de escudo, brasas en la espalda y la llave de la lancha en el cinto
  ['cilindro', 'cab', [0, 0.155, -0.01], [0.3, 0.045, 0.3], [0.12, 0, 0.08], 'negro', 'asador', 'c'],
  ['esfera', 'cab', [0.01, 0.185, -0.02], [0.05, 0.035, 0.05], [0, 0, 0], 'negro', 'asador', 'c'],
  ['caja', 'torso', [0, 0.0, 0.165], [0.5, 0.62, 0.025], [0, 0, 0], 'cuero', 'asador', null],
  ['caja', 'cadera', [0, -0.22, 0.16], [0.46, 0.46, 0.025], [0, 0, 0], 'cuero', 'asador', null],
  ['caja', 'torso', [-0.11, 0.1, 0.18], [0.12, 0.09, 0.01], [0, 0, 0.5], 'negro', 'asador', null],
  ['caja', 'torso', [0.13, -0.15, 0.18], [0.09, 0.13, 0.01], [0, 0, -0.3], 'negro', 'asador', null],
  ['caja', 'cadera', [-0.1, -0.3, 0.175], [0.1, 0.08, 0.01], [0, 0, 0.7], 'negro', 'asador', null],
  ...[-0.13, 0.13].map(x => ['caja', 'torso', [x, 0.18, 0.0], [0.035, 0.03, 0.36], [0, 0, 0], 'cuero', 'asador', null]),
  ['caja', 'mano1', [0, -0.07, 0.02], [0.05, 0.16, 0.05], [0, 0, 0], 'madera', 'asador', 'b1'],
  ['caja', 'mano1', [0, -0.36, 0.07], [0.02, 0.42, 0.2], [0, 0, 0], 'metal', 'asador', 'b1'],
  ['caja', 'mano1', [0, -0.36, 0.175], [0.025, 0.42, 0.02], [0, 0, 0], 'plata', 'asador', 'b1'],
  ['caja', 'mano1', [0, -0.18, 0.13], [0.024, 0.04, 0.04], [0, 0, 0], 'sangre', 'asador', 'b1'],
  ...[-0.15, -0.05, 0.05, 0.15, 0.25, 0.35].map(z => ['caja', 'mano0', [0.02, -0.2, z], [0.018, 0.55, 0.018], [0, 0, 0], 'negro', 'asador', 'b0']),
  ...[-0.47, -0.2, 0.07].map(y => ['caja', 'mano0', [0.02, y, 0.1], [0.024, 0.024, 0.53], [0, 0, 0], 'negro', 'asador', 'b0']),
  ['caja', 'mano0', [0.02, 0.0, -0.03], [0.03, 0.05, 0.12], [0, 0, 0], 'madera', 'asador', 'b0'],
  ...[[-0.12, 0.12, 'rojo'], [0.1, 0.2, 'naranja'], [0.02, -0.05, 'rojo'], [0.14, -0.1, 'naranja'], [-0.08, -0.16, 'rojo'], [-0.15, 0.0, 'naranja']].map(([x, y, c], i) => ['caja', 'torso', [x, y, -0.205], [0.075, 0.06, 0.03], [0, 0, i * 0.7], c, 'asador', null]),
  ['caja', 'cadera', [0.21, -0.06, 0.1], [0.02, 0.09, 0.035], [0, 0, 0.2], 'oro', 'asador', null],
  ['toro', 'cadera', [0.2, 0.0, 0.1], [0.035, 0.035, 0.035], [1.57, 0, 0], 'oro', 'asador', null],
  // el Gritón: ondas de sonido al gritar (se dibujan aparte, aditivas)
  ['onda', 'cabeza', [0, 0.05, 0.22], [1, 1, 1], [0, 0, 0], 'onda', null, 'c'],
  ['onda', 'cabeza', [0, 0.05, 0.22], [1, 1, 1], [0, 0, 0], 'onda', null, 'c'],
  // ===== v9.1: gore que queda en el cuerpo: muñones, heridas abiertas, ojo colgando, ropa en jirones (todo se dibuja solo si la bandera está prendida) =====
  ...[0, 1].flatMap(j => [
    ['esfera', 'hombro' + j, [0, -0.02, 0], [0.15, 0.11, 0.15], [0, 0, 0], 'sangre', 'munB' + j, null],
    ['cilindro', 'hombro' + j, [0, -0.06, 0], [0.05, 0.07, 0.05], [0, 0, 0], 'hueso', 'munB' + j, null],
    ['esfera', 'cadera' + j, [0, -0.07, 0], [0.2, 0.13, 0.2], [0, 0, 0], 'sangre', 'munP' + j, null],
    ['cilindro', 'cadera' + j, [0, -0.1, 0], [0.065, 0.08, 0.065], [0, 0, 0], 'hueso', 'munP' + j, null],
    ['esfera', 'cadera' + j, [(j ? -1 : 1) * 0.01, -0.34, 0.075], [0.13, 0.16, 0.05], [0.1, 0, 0.2], 'sangre', 'hP' + j, 'p' + j],
    ['cilindro', 'cadera' + j, [(j ? -1 : 1) * 0.01, -0.34, 0.1], [0.025, 0.1, 0.025], [0, 0, 1.0], 'hueso', 'hP' + j, 'p' + j],
    ['esfera', 'brazo' + j, [0, -0.26, 0.04], [0.1, 0.13, 0.06], [0, 0, 0.1], 'sangre', 'hB' + j, 'b' + j]
  ]),
  ['esfera', 'cuerpo', [0, 0.745, 0], [0.22, 0.1, 0.22], [0, 0, 0], 'sangre', 'munC', null],
  ['cilindro', 'cuerpo', [0, 0.8, 0], [0.055, 0.08, 0.055], [0, 0, 0], 'hueso', 'munC', null],
  ['esfera', 'torso', [0.06, 0.1, 0.145], [0.17, 0.13, 0.05], [0, 0, 0.3], 'sangre', 'hT1', null],
  ...[0, 1, 2].map(i => ['cilindro', 'torso', [0.02 + i * 0.045, 0.14 - i * 0.045, 0.158], [0.014, 0.1, 0.014], [0, 0, 1.15 + i * 0.1], 'hueso', 'hT1', null]),
  ['esfera', 'torso', [-0.09, -0.05, 0.146], [0.14, 0.11, 0.045], [0, 0, -0.5], 'sangre', 'hT2', null],
  ['esfera', 'torso', [-0.04, -0.09, 0.168], [0.1, 0.07, 0.06], [0, 0, 0.4], 'tripa', 'hT2', null],
  ['esfera', 'torso', [0.05, 0.0, -0.148], [0.18, 0.14, 0.05], [0, 0, 0.2], 'sangre', 'hT3', null],
  ['esfera', 'cab', [0.075, -0.045, 0.125], [0.055, 0.055, 0.055], [0, 0, 0], 'blanco', 'ojoCol', 'c'],
  ['cilindro', 'cab', [0.075, -0.075, 0.12], [0.012, 0.07, 0.012], [0, 0, 0], 'sangre', 'ojoCol', 'c'],
  ...[-0.14, -0.045, 0.05, 0.14].map((x, i) => ['caja', 'cadera', [x, -0.17 - (i % 2) * 0.03, 0.14], [0.07, 0.15 + (i % 2) * 0.05, 0.012], [0.12, 0, (i - 1.5) * 0.14], 'jiron2', 'faldon', null]),
  ['cilindro', 'cuerpo', [0, 0.75, 0.005], [0.1, 0.13, 0.095], [0.12, 0, 0], 'piel', null, 'c'],
  ...ARTE_DET
];
const GORE_FLAGS = ['munB0', 'munB1', 'munP0', 'munP1', 'munC', 'hT1', 'hT2', 'hT3', 'hP0', 'hP1', 'hB0', 'hB1', 'ojoCol', 'faldon'];
const DET_N = {}; for (const r of DET) DET_N[r[0]] = (DET_N[r[0]] || 0) + 1;
const FLAGS = ['pena', 'nac', 'cinto', 'gorra', 'barba', 'lentes', 'bufanda', 'cadena', 'mochila', 'termo', 'costillas', 'tajo', 'venda', 'chaleco', 'traje', 'corbata', 'rocas', 'garrafa', 'bultos', 'pesca', 'garrafas', 'garrafaMano', 'barra', 'bengala2', 'tambor', 'murga', 'asador', ...ARTE_FLAGS, 'munB0', 'munB1', 'munP0', 'munP1', 'munC', 'hT1', 'hT2', 'hT3', 'hP0', 'hP1', 'hB0', 'hB1', 'ojoCol', 'faldon'];


// ===== v9.2: cuerpos esculpidos. Tornos (LatheGeometry, misma uv que las cápsulas → el atlas de ropa sigue andando) con perfil anatómico
// y deformaciones por ángulo (pecho, panza, omóplatos, bíceps, gemelos), pliegues de tela y AO horneado por cavidad. Misma cantidad de mallas.
const bump = (y, c, w) => { const t = (y - c) / w; return Math.exp(-t * t); };
function torno(perfil, rs, def, cav, oscuro = 0.55) {
  // perfil: [[r, y], ...] de abajo hacia arriba; def(x, y, z, fr, ang) → factor radial; cav(x, y, z, fr) → factor de luz (AO)
  const g = new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(Math.max(0.0005, r), y)), rs);
  const p = g.attributes.position; let y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i < p.count; i++) { y0 = Math.min(y0, p.getY(i)); y1 = Math.max(y1, p.getY(i)); }
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ang = Math.atan2(x, z), fr = Math.cos(ang);
    const k = def ? def(x, y, z, fr, ang) : 1; p.setXYZ(i, x * k, y, z * k);
    const h = (y - y0) / ((y1 - y0) || 1), v = (oscuro + (1 - oscuro) * Math.pow(h, 0.7)) * (cav ? cav(x, y, z, fr, ang) : 1) * (1 - Math.random() * 0.05);
    c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = Math.max(0.15, Math.min(1.1, v));
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
  return g;
}
const PERFIL_TORSO = [[0, -0.34], [0.09, -0.335], [0.145, -0.315], [0.172, -0.28], [0.176, -0.24], [0.172, -0.17], [0.168, -0.1], [0.17, -0.04], [0.176, 0.02], [0.188, 0.08], [0.197, 0.13], [0.2, 0.18], [0.195, 0.225], [0.178, 0.265], [0.145, 0.3], [0.1, 0.33], [0.055, 0.352], [0, 0.36]];
function defTorso(x, y, z, fr, ang, grosor = 1) {
  let k = 1;
  k += 0.11 * Math.pow(Math.max(0, fr), 2) * bump(y, 0.12, 0.085) * (1 + 0.25 * Math.abs(Math.sin(ang)));   // pecho
  k += 0.09 * Math.pow(Math.max(0, fr), 1.5) * bump(y, -0.12, 0.09);   // panza
  k += 0.05 * Math.max(0, -fr) * bump(y, 0.17, 0.08);                    // omóplatos
  k -= 0.05 * Math.exp(-Math.pow(Math.PI - Math.abs(ang), 2) / 0.04) * (y > -0.22 && y < 0.26 ? 1 : 0); // canal de la columna
  k += 0.08 * Math.pow(Math.abs(Math.sin(ang)), 3) * bump(y, 0.21, 0.07); // hombros anchos
  k += 0.014 * Math.sin(ang * 7 + y * 22) * (y < 0.04 ? 1 : 0.3);       // pliegues de la remera
  k += 0.045 * bump(y, -0.285, 0.025);                                   // ruedo con espesor
  return k * grosor;
}
const cavTorso = (x, y, z, fr, ang) => 1 - 0.32 * Math.max(0, fr) * bump(y, 0.035, 0.035) - 0.22 * bump(y, -0.27, 0.03) - 0.3 * Math.pow(Math.abs(Math.sin(ang)), 4) * bump(y, 0.1, 0.06) - 0.18 * Math.exp(-Math.pow(Math.PI - Math.abs(ang), 2) / 0.05) + 0.12 * Math.max(0, fr) * bump(y, 0.15, 0.05);
const geoTorso = (grosor = 1) => torno(PERFIL_TORSO, 13, (x, y, z, fr, a) => defTorso(x, y, z, fr, a, grosor), cavTorso, 0.5).scale(1.22, 1, 0.8);
// brazo: hombro, bíceps, codo, antebrazo, muñeca (hueso en y=0, mano en -0.62)
const geoBrazo = () => torno([[0, -0.58], [0.03, -0.575], [0.038, -0.55], [0.04, -0.5], [0.052, -0.42], [0.056, -0.37], [0.047, -0.3], [0.05, -0.26], [0.061, -0.19], [0.064, -0.13], [0.062, -0.07], [0.05, -0.02], [0.025, 0.005], [0, 0.01]], 7,
  (x, y, z, fr) => 1 + 0.12 * Math.max(0, fr) * bump(y, -0.15, 0.06) + 0.08 * Math.max(0, -fr) * bump(y, -0.36, 0.06), (x, y, z, fr) => 1 - 0.25 * bump(y, -0.3, 0.025), 0.62);
// pierna: muslo, rodilla, gemelo (atrás), tobillo; pliegues del pantalón abajo
const geoPierna = () => torno([[0, -0.76], [0.04, -0.755], [0.052, -0.73], [0.055, -0.68], [0.068, -0.58], [0.075, -0.5], [0.068, -0.43], [0.072, -0.38], [0.085, -0.3], [0.093, -0.2], [0.098, -0.1], [0.095, -0.04], [0.06, -0.005], [0, 0.005]], 8,
  (x, y, z, fr, a) => 1 + 0.12 * Math.max(0, -fr) * bump(y, -0.5, 0.07) + 0.05 * Math.max(0, fr) * bump(y, -0.2, 0.1) + 0.04 * Math.sin(a * 5 + y * 30) * bump(y, -0.66, 0.06), (x, y, z, fr) => 1 - 0.18 * bump(y, -0.4, 0.03) - 0.15 * bump(y, -0.68, 0.04), 0.45);
// manga con espesor: tubo que se abre abajo y vuelve para adentro (se ve el borde)
const geoManga = () => torno([[0.05, -0.16], [0.066, -0.2], [0.078, -0.197], [0.08, -0.15], [0.079, -0.08], [0.078, -0.02], [0.066, 0.03], [0.036, 0.055], [0, 0.06]], 8,
  (x, y, z, fr, a) => 1 + 0.035 * Math.sin(a * 5 + y * 25) * (y < -0.05 ? 1 : 0.3), (x, y) => 1 - 0.4 * bump(y, -0.18, 0.02), 0.6);
// cabeza: cejas, cuencas, pómulos, mejillas chupadas, mandíbula angosta, nuca, nariz
function geoCabeza() {
  const g = new THREE.SphereGeometry(0.155, 14, 10), p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const nx = x / 0.155, ny = y / 0.155, nz = z / 0.155; let k = 1, l = 1;
    const ojo = Math.exp(-(Math.pow(Math.abs(nx) - 0.37, 2) + Math.pow(ny - 0.14, 2)) / 0.025) * Math.max(0, nz);
    k += 0.07 * Math.exp(-Math.pow(ny - 0.32, 2) / 0.01) * Math.max(0, nz - 0.4) * 1.6;               // cejas
    k -= 0.07 * ojo; l -= 0.45 * ojo;                                                                    // cuencas hundidas
    k += 0.06 * Math.exp(-(Math.pow(Math.abs(nx) - 0.55, 2) + Math.pow(ny + 0.02, 2)) / 0.03) * Math.max(0, nz);   // pómulos
    const mej = Math.exp(-(Math.pow(Math.abs(nx) - 0.5, 2) + Math.pow(ny + 0.38, 2)) / 0.03) * Math.max(0, nz); k -= 0.07 * mej; l -= 0.25 * mej; // mejillas chupadas
    k += 0.12 * Math.exp(-(nx * nx * 12 + Math.pow(ny + 0.02, 2) * 8)) * Math.max(0, nz - 0.7) * 3;     // nariz
    if (ny < -0.3) x *= 1 - 0.18 * Math.min(1, (-0.3 - ny) / 0.6);                                       // mandíbula más angosta
    if (nz < 0 && ny > -0.2) k += 0.05 * -nz;                                                             // nuca
    l -= 0.25 * Math.max(0, -ny - 0.6);
    p.setXYZ(i, x * k, y * k * 1.12, z * k * 1.05); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = Math.max(0.3, l * (0.75 + 0.25 * (ny + 1) / 2));
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
// redondea una caja hacia un elipsoide (bordes biselados) y deforma con f(x,y,z) → [x,y,z]
function cajaRedonda(w, h, d, sx, sy, sz, k, f, oscuro = 0.6) {
  const g = new THREE.BoxGeometry(w, h, d, sx, sy, sz), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.set(p.getX(i) / (w / 2), p.getY(i) / (h / 2), p.getZ(i) / (d / 2)); const L = v.length() || 1;
    const e = v.clone().multiplyScalar(1 / L * 1.15), m = v.lerp(e, k); let x = m.x * w / 2, y = m.y * h / 2, z = m.z * d / 2;
    if (f) [x, y, z] = f(x, y, z); p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals(); return ao(g, oscuro, 0.06);
}

const PARTES = {
  torso: { geo: geoTorso(), n: 1 },
  cadera: { geo: ao(cap(0.13, 0.16, 2, 8).rotateZ(Math.PI / 2).scale(1, 1, 0.9), 0.6), n: 1 },
  jiron: { geo: ao(new THREE.BoxGeometry(0.11, 0.16, 0.025).translate(0, -0.08, 0), 0.5), n: 3 },
  mancha: { geo: new THREE.CircleGeometry(0.5, 7), n: 2, basic: false },
  cabeza: { geo: geoCabeza(), n: 1 },
  mandibula: { geo: cajaRedonda(0.2, 0.075, 0.17, 4, 2, 4, 0.55, (x, y, z) => [x * (1 - 0.25 * Math.max(0, z / 0.085)), y - 0.035 - 0.012 * Math.max(0, z / 0.085), z + 0.06 + 0.012 * Math.max(0, 1 - Math.abs(x) / 0.05)], 0.65), n: 1 },
  boca: { geo: new THREE.BoxGeometry(0.13, 0.06, 0.05), n: 1 },
  pelo: { geo: ao(new THREE.SphereGeometry(0.165, 10, 5, 0, Math.PI * 2, 0, Math.PI * 0.42).scale(1, 1.1, 1.08), 0.7), n: 1 },
  ojo: { geo: new THREE.SphereGeometry(0.03, 6, 4), n: 2, basic: true },
  manga: { geo: geoManga(), n: 2 },
  brazo: { geo: geoBrazo(), n: 2 },
  mano: { geo: cajaRedonda(0.1, 0.15, 0.05, 4, 4, 2, 0.6, (x, y, z) => [x * (1 + 0.15 * Math.max(0, -y / 0.075)) + (y < -0.02 ? 0.006 * Math.sin(x * 90) : 0), y - 0.01, z + (y > -0.01 && x > 0.02 ? 0.02 : 0) - 0.012 * Math.max(0, -y / 0.075)], 0.55), n: 2 },
  pierna: { geo: geoPierna(), n: 2 },
  zapato: { geo: cajaRedonda(0.13, 0.095, 0.26, 3, 2, 5, 0.45, (x, y, z) => [x * (z > 0.06 ? 1 - (z - 0.06) * 1.6 : 1) * (y < -0.03 ? 1.06 : 1), y * (z > 0.08 ? 1 - (z - 0.08) * 2.2 : 1) + (z > 0.08 ? -0.01 : 0), z + 0.04], 0.5), n: 2 },
  // piezas de detalle (ver DET): geometrías unitarias que se escalan con el hueso al que están pegadas
  caja: { geo: ao(new THREE.BoxGeometry(1, 1, 1), 0.82, 0.05), n: DET_N.caja },
  cilindro: { geo: ao(new THREE.CylinderGeometry(0.5, 0.5, 1, 9), 0.75, 0.05), n: DET_N.cilindro },
  esfera: { geo: ao(new THREE.SphereGeometry(0.5, 7, 5), 0.8, 0.05), n: DET_N.esfera },
  toro: { geo: ao(new THREE.TorusGeometry(0.5, 0.08, 5, 14).rotateX(Math.PI / 2), 0.85, 0.05), n: DET_N.toro },
  gorra: { geo: ao(new THREE.SphereGeometry(0.172, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(1, 1, 1.06), 0.75, 0.05), n: DET_N.gorra },
  chaleco: { geo: geoTorso(1.075), n: DET_N.chaleco },
  roca: { geo: ao(new THREE.DodecahedronGeometry(0.13, 0), 0.6, 0.15), n: DET_N.roca },
  pua: { geo: ao(new THREE.ConeGeometry(0.07, 0.3, 5).translate(0, 0.15, 0), 0.6, 0.15), n: DET_N.pua },
  onda: { geo: new THREE.TorusGeometry(0.2, 0.012, 4, 20), n: DET_N.onda, basic: true }
};

// v13: solo las piezas de pocos vértices van juntas (cada instancia del grupo procesa los vértices de TODAS sus piezas: con zapato, esfera y cilindro adentro eran ~765 vértices por instancia y ~570 k por cuadro en el barrio)
const GRUPO = ['caja', 'pua', 'jiron'];
// MeshStandard + borde de luz de luna, para que la silueta se separe del fondo
function materialZombi(seleccion = false) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, vertexColors: true });
  m.customProgramCacheKey = () => seleccion ? 'zombi-sel' : 'zombi'; // mismo onBeforeCompile en texto: sin esto three reusa el programa sin selección
  m.onBeforeCompile = sh => {
    if (seleccion) sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute float pieza;\nattribute float sel;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n if (abs(pieza - sel) > 0.5) transformed = vec3(0.0);'); // las otras piezas del grupo quedan en un punto (no se dibujan)
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       float rim = 1.0 - abs(dot(normal, normalize(vViewPosition)));
       totalEmissiveRadiance += vec3(0.30, 0.42, 0.48) * pow(rim, 3.0) * 0.5;`);
  };
  return m;
}

export class Horda {
  constructor(scene, max) {
    this.max = max; this.meshes = {}; this.alias = {}; this.selDe = {};
    const lit = materialZombi();
    // piezas chicas que comparten material: una sola InstancedMesh con las geometrías juntas; cada instancia elige la suya (5 draw calls menos)
    { const geos = GRUPO.map(k => PARTES[k].geo.index ? PARTES[k].geo.toNonIndexed() : PARTES[k].geo); let n = 0, tot = 0; for (const g of geos) n += g.attributes.position.count;
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), pie = new Float32Array(n); let o = 0;
      geos.forEach((g, gi) => { const c = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); col.set(g.attributes.color.array, o * 3); pie.fill(gi, o, o + c); o += c; });
      const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); bg.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); bg.setAttribute('color', new THREE.BufferAttribute(col, 3)); bg.setAttribute('pieza', new THREE.BufferAttribute(pie, 1));
      GRUPO.forEach((k, gi) => { this.alias[k] = 'grupo'; this.selDe[k] = gi; tot += PARTES[k].n; });
      const im = new THREE.InstancedMesh(bg, materialZombi(true), max * tot); this.sel = new Float32Array(max * tot); bg.setAttribute('sel', new THREE.InstancedBufferAttribute(this.sel, 1).setUsage(THREE.DynamicDrawUsage));
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.setColorAt(0, new THREE.Color()); im.instanceColor.setUsage(THREE.DynamicDrawUsage);
      im.frustumCulled = false; im.count = 0; scene.add(im); this.meshes.grupo = im; }
    for (const k in PARTES) {
      if (this.alias[k]) continue;
      const P = PARTES[k];
      const mat = k === 'onda' ? new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }) : P.basic ? new THREE.MeshBasicMaterial() :
        k === 'mancha' ? new THREE.MeshStandardMaterial({ roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -3, side: THREE.DoubleSide }) :
        k === 'boca' ? new THREE.MeshBasicMaterial() : lit;
      const im = new THREE.InstancedMesh(P.geo, mat, max * P.n);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.setColorAt(0, new THREE.Color()); im.instanceColor.setUsage(THREE.DynamicDrawUsage);
      im.frustumCulled = false; im.count = 0; scene.add(im); this.meshes[k] = im;
    }
    // brillo de los ojos: un solo Points para toda la horda
    this.pOjos = new Float32Array(max * 2 * 3).fill(-999);
    this.cOjos = new Float32Array(max * 2 * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pOjos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.cOjos, 3).setUsage(THREE.DynamicDrawUsage));
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
    this.brillo = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.13, map: new THREE.CanvasTexture(c), vertexColors: true, transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false }));
    this.brillo.frustumCulled = false; scene.add(this.brillo);
    this.rojo = new THREE.Color(1.2, 0.25, 0.2); this.naranja = new THREE.Color(1.6, 0.5, 0.1); this.cero = new THREE.Matrix4().makeScale(0, 0, 0);
    const H = x => new THREE.Color(x);
    this.K = { tripa: H(0x9a4a58), jiron2: H(0x3c3630), hueso: H(0xcfc8b0), tajo: H(0x4a0a0a), venda: H(0xc8c0a4), negro: H(0x101012), blanco: H(0xd8d8d0), oro: H(0xc8a030), metal: H(0x9aa0a8), cuero: H(0x2a1c12), piedra: H(0x5a6458), traje: H(0x0e0e14), plata: H(0xcfd4da), naranja: H(0xd2621a), amarillo: H(0xe8c020), cana: H(0x3a3020), madera: H(0x6a4020), lonja: H(0xe6d6a8), rojo: H(0xff3018).multiplyScalar(1.6) };
    this.cOnda = H(0x9fe6ff); this._tmp = new THREE.Color();
    this.v = new THREE.Vector3(); this.cnt = {}; for (const k in this.meshes) this.cnt[k] = 0;
    instalarArte(this);
  }
  dibujar(lista) {
    const cnt = this.cnt; for (const k in cnt) cnt[k] = 0;
    const M = this.meshes;
    const put = this._put || (this._put = (k, obj, color) => { const a = this.alias[k], mk = a || k, i = this.cnt[mk]++; if (a) this.sel[i] = this.selDe[k]; this.meshes[mk].setMatrixAt(i, obj.matrixWorld); this.meshes[mk].setColorAt(i, color); });
    const nada = this._nada || (this._nada = k => { const mk = this.alias[k] || k; this.meshes[mk].setMatrixAt(this.cnt[mk]++, this.cero); });
    let ne = 0;
    for (const z of lista) {
      this._za = z;
      if (!z.mOk) { z.g.updateMatrixWorld(true); if (z.dormido) z.mOk = true; } // los cadáveres quietos no recalculan matrices
      const fl = z.flash > 0, piel = fl ? this.rojo : z.cPiel;
      let rem = fl ? this.rojo : z.cRemera;
      if (z.tipo === 'explosivo' && z.vivo) { z.cTmp.copy(z.cRemera).lerp(this.naranja, z.pulso); rem = fl ? this.rojo : z.cTmp; }
      put('torso', z.torso, rem); put('cadera', z.cadera, z.cPant);
      for (let j = 0; j < 3; j++) put('jiron', z.jirones[j], rem);
      put('mancha', z.manchas[0], z.cSangre); put('mancha', z.manchas[1], z.cRasgon);
      for (let j = 0; j < 2; j++) {
        if (z.sinBrazo[j]) { nada('manga'); nada('brazo'); nada('mano'); }
        else { put('manga', z.mangas[j], rem); put('brazo', z.brazos[j], piel); put('mano', z.manos[j], piel); }
        if (z.tipo === 'gateador' || z.sinPierna[j]) { nada('pierna'); nada('zapato'); }
        else { put('pierna', z.piernas[j], z.cPant); put('zapato', z.zapatos[j], z.cZapato); }
      }
      if (z.sinCabeza) { nada('cabeza'); nada('mandibula'); nada('boca'); nada('pelo'); nada('ojo'); nada('ojo'); }
      else {
        put('cabeza', z.cab, piel); put('mandibula', z.mandibula, piel); put('boca', z.boca, z.cBoca); put('pelo', z.pelo, z.cPelo);
        const ojo = z.vivo ? z.cOjo : z.cMuerto;
        for (let j = 0; j < 2; j++) {
          put('ojo', z.ojos[j], ojo);
          if (z.vivo) {
            z.ojos[j].getWorldPosition(this.v);
            this.pOjos[ne * 3] = this.v.x; this.pOjos[ne * 3 + 1] = this.v.y; this.pOjos[ne * 3 + 2] = this.v.z;
            this.cOjos[ne * 3] = z.cOjoBrillo.r; this.cOjos[ne * 3 + 1] = z.cOjoBrillo.g; this.cOjos[ne * 3 + 2] = z.cOjoBrillo.b; ne++;
          }
        }
      }
      // detalles: ropa, accesorios y heridas pegados a los huesos
      const D = z.det, F = z.f, K = this.K;
      for (let j = 0; j < D.length; j++) {
        const d = D[j];
        if (d.f && !F[d.f]) continue;
        const l = d.l; if (l !== null && ((l === 'c' && z.sinCabeza) || (l === 'b0' && z.sinBrazo[0]) || (l === 'b1' && z.sinBrazo[1]) || (l === 'p0' && z.sinPierna[0]) || (l === 'p1' && z.sinPierna[1]))) continue;
        if (d.k === 'onda') { const e = d.n.scale.x; if ((z.tipo === 'griton' || z.tipo === 'murguista') && z.vivo && e > 0.05) { put('onda', d.n, this._tmp.copy(this.cOnda).multiplyScalar(Math.max(0, 1.3 - e * 0.45))); } continue; }
        const c = d.c;
        put(d.k, d.n, c === 'acc1' ? z.cAcc1 : c === 'acc2' ? z.cAcc2 : c === 'piel' ? piel : c === 'pelo' ? z.cPelo : c === 'sangre' ? z.cSangre : K[c]);
      }
    }
    for (let i = ne; i < this.max * 2; i++) this.pOjos[i * 3 + 1] = -999;
    this.brillo.geometry.attributes.position.needsUpdate = true; this.brillo.geometry.attributes.color.needsUpdate = true;
    for (const k in M) { const im = M[k]; im.count = cnt[k]; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }
    this.meshes.grupo.geometry.attributes.sel.needsUpdate = true;
  }
}

export function crearZombi() {
  const o = (padre, x = 0, y = 0, z = 0) => { const n = new THREE.Object3D(); n.position.set(x, y, z); padre.add(n); return n; };
  const g = new THREE.Object3D();
  const cuerpo = o(g, 0, 0.86);
  const torso = o(cuerpo, 0, 0.36), cadera = o(g, 0, 0.9);
  const jirones = [o(cuerpo, -0.12, 0.13, 0.13), o(cuerpo, 0.08, 0.12, 0.14), o(cuerpo, 0.02, 0.13, -0.14)];
  const manchas = [o(cuerpo, 0, 0.4, 0.152), o(cuerpo, 0, 0.3, 0.152)];
  const cabeza = o(cuerpo, 0, 0.8);
  const cab = o(cabeza, 0, 0.1), pelo = o(cabeza, 0, 0.115, -0.005);
  const ojos = [-1, 1].map(s => o(cabeza, s * 0.058, 0.125, 0.14));
  const boca = o(cabeza, 0, 0.02, 0.115);
  const mandibula = o(cabeza, 0, 0.04, 0.0);
  const hombros = [-1, 1].map(s => o(cuerpo, s * 0.27, 0.58));
  const mangas = hombros.map(h => o(h)), brazos = hombros.map(h => o(h)), manos = hombros.map(h => o(h, 0, -0.62));
  const caderas = [-1, 1].map(s => o(g, s * 0.11, 0.86));
  const piernas = caderas.map(c => o(c)), zapatos = caderas.map(c => o(c, 0, -0.81, 0.0));
  const padres = { cuerpo, torso, cadera, cabeza, cab, hombro0: hombros[0], hombro1: hombros[1], brazo0: brazos[0], brazo1: brazos[1], mano0: manos[0], mano1: manos[1], cadera0: caderas[0], cadera1: caderas[1] };
  const det = DET.map(([k, p, pos, esc, rot, c, f, l]) => { const n = o(padres[p], pos[0], pos[1], pos[2]); n.scale.set(esc[0], esc[1], esc[2]); n.rotation.set(rot[0], rot[1], rot[2]); return { k, n, c, f, l }; });
  const ondas = det.filter(d => d.k === 'onda').map(d => d.n);
  const f = {}; for (const k of FLAGS) f[k] = false;
  return { det, ondas, f, cAcc1: new THREE.Color(), cAcc2: new THREE.Color(), g, cuerpo, torso, cadera, jirones, manchas, cabeza, cab, pelo, ojos, boca, mandibula, hombros, mangas, brazos, manos, caderas, piernas, zapatos,
    kb: new THREE.Vector3(), ultPts: new Float32Array(27), rag: null, snapDir: new THREE.Vector2(),
    cPiel: new THREE.Color(), cRemera: new THREE.Color(), cPant: new THREE.Color(), cOjo: new THREE.Color(), cOjoBrillo: new THREE.Color(), cPelo: new THREE.Color(),
    cZapato: new THREE.Color(0x1a1714), cTmp: new THREE.Color(), sinBrazo: [false, false], sinPierna: [false, false], cSangre: new THREE.Color(0x6a0808), cRasgon: new THREE.Color(), cBoca: new THREE.Color(0x200404), cMuerto: new THREE.Color(0x111111) };
}

const elegir = a => a[Math.floor(Math.random() * a.length)];
export function prepararZombi(z, tipo) {
  const T = TIPOS[tipo];
  z.tipo = tipo; z.T = T; z.vida = T.vida; z.vidaMax = T.vida; z.vivo = true; z.fase = Math.random() * 6; z.golpeT = 0.6; z.flash = 0; z.ataque = 0;
  z.prep = 0; z.estadoIA = 'ir'; z.timerIA = 0; z.cargaT = 0; z.aturdido = 0; z.pulso = 0; z.mecha = 0; z.flinch = 0;
  z.muerteT = 0; z.kb.set(0, 0, 0); z.velMult = 1; z.sube = false; z.gemido = 2 + Math.random() * 6; z.caida = 1; z.sinCabeza = false;
  z.rag = null; z.dormido = false; z.mOk = false; z.yaRag = false; z.tienePts = false; z.nan = 0; z.hundir = false; z.cadT = 0; z.arma = null;
  z.snap = 0; z.tamb = 0; z.tambLado = 0; z.tropiezo = 0; z.tropLado = 0; z.rengo = 0; z.danoPiernas = 0; z.rastro = 0; z.parte = 1;
  z.hombros[0].rotation.set(0, 0, 0); z.hombros[1].rotation.set(0, 0, 0); z.caderas[0].rotation.set(0, 0, 0); z.caderas[1].rotation.set(0, 0, 0);
  z.mandibula.rotation.set(0, 0, 0);
  z.sinBrazo[0] = z.sinBrazo[1] = false; z.sinPierna[0] = z.sinPierna[1] = false; for (const k of GORE_FLAGS) z.f[k] = false; z.cortaCD = 0; z.encorva = Math.random() * 0.3; z.ladeo = (Math.random() - 0.5) * 0.5; z.postura = Math.random() < 0.18 ? 1 : Math.random() < 0.3 ? 2 : 0; z.faldonOk = Math.random() < 0.55; z.flanco = (Math.random() * 2 - 1); z.slot = (slotZ = (slotZ + 2.39996) % 6.2832); z.slotOk = false; z.orbita = false; z.orbT = 0; z.alerta = 0; z.quemaT = 0; z.quemaD = 0; z.decT = Math.random() * 0.1; z.dirX = undefined; z.modV = 1; z.rugidoT = 8; z.piedraT = 5; z.explotado = false; z.rodeo = 1; z.rodeoT = 0; z.chequeoT = 2; z.distPrev = 1e9; z.trancado = 0; z.accion = ''; z.cargaT = 0;
  z.g.rotation.set(0, 0, 0); z.cuerpo.rotation.set(0, 0, 0); z.cabeza.rotation.set(0, 0, 0); z.cuerpo.position.set(0, 0.86, 0);
  z.torso.scale.set(1, 1, 1); z.cab.scale.set(0.93 + Math.random() * 0.13, 0.92 + Math.random() * 0.16, 0.94 + Math.random() * 0.12); z.mandibula.scale.set(0.9 + Math.random() * 0.22, 0.85 + Math.random() * 0.35, 0.9 + Math.random() * 0.2); z.cadera.position.set(0, 0.9, 0); z.cadera.rotation.set(0, 0, 0);
  z.cPiel.setHex(elegir(PIEL)).offsetHSL(0, 0, (Math.random() - 0.5) * 0.08);
  z.cRemera.setHex(elegir(REMERA)).offsetHSL(0, -0.1 * Math.random(), -0.08 * Math.random());
  z.cPant.setHex(elegir(PANT)); z.cSangre.setHex(0x6a0808);
  z.cOjo.setHex(OJO[tipo] || 0xffe14a).multiplyScalar(1.2); z.cOjoBrillo.setHex(OJO[tipo] || 0xffe14a).multiplyScalar(0.6);
  z.cPelo.setHex(Math.random() < 0.25 ? 0x8a8a80 : elegir([0x1a1410, 0x2a1a10, 0x3a2a18]));
  z.pelo.scale.setScalar(Math.random() < 0.8 ? 1 : 0.001);
  if (tipo === 'tanque') z.cRemera.setHex(elegir([0x5a1a1a, 0x2a3a2a, 0x3a3a50]));
  if (tipo === 'escupidor') { z.cPiel.setHex(0x8aa050); z.cSangre.setHex(0x6aff30).multiplyScalar(0.6); z.cab.scale.set(1.1, 1.15, 1.1); }
  if (tipo === 'griton') { z.cPiel.setHex(0xc8c4b0); z.cRemera.setHex(0x30303a); z.cab.scale.set(0.95, 1.22, 0.95); z.pelo.scale.setScalar(0.001); }
  if (tipo === 'explosivo') { z.cPiel.setHex(0xa8a060); z.cRemera.setHex(0x8a7a30); z.torso.scale.set(1.45, 1.15, 1.6); z.cSangre.setHex(0xd06010); }
  if (tipo === 'patovica') { z.cPiel.setHex(0xb8c890); z.cRemera.setHex(0x16161e); z.cPant.setHex(0x1a1a24); z.cPelo.setHex(0x050505); z.pelo.scale.setScalar(0.8); z.torso.scale.set(1.25, 1.05, 1.1); }
  if (tipo === 'anzuelo') { z.cPiel.setHex(0x9ab0a0); z.cRemera.setHex(0x3a4a5a); z.cPant.setHex(0x2a3a2a); z.cZapato.setHex(0x2a5a2a); z.cPelo.setHex(0x9a9a90); z.torso.scale.set(1.1, 1.0, 1.15); }
  if (tipo === 'garrafero') { z.cPiel.setHex(0xa8a878); z.cRemera.setHex(0x2a4a7a); z.cPant.setHex(0x2a4a7a); z.cPelo.setHex(0x1a1410); z.torso.scale.set(1.3, 1.05, 1.2); }
  if (tipo === 'bengala') { z.cPiel.setHex(0xb0b48a); z.cRemera.setHex(0xe0b818); z.cPant.setHex(0x161618); z.cZapato.setHex(0xd8d8d8); z.torso.scale.set(1.12, 1.05, 1.0); }
  if (tipo === 'lubolo') { z.cPiel.setHex(0x6a5038); z.cRemera.setHex(0x6a5038); z.cPant.setHex(0xe8e8e0); z.cPelo.setHex(0x0a0806); z.torso.scale.set(1.3, 1.08, 1.12); }
  if (tipo === 'tablado') { z.cPiel.setHex(0xe8e4dc); z.cRemera.setHex(0x8a1a8a); z.cPant.setHex(0x2a1a6a); z.cPelo.setHex(0x0a0a0a); z.torso.scale.set(1.0, 1.12, 0.95); z.cOjo.setHex(0xff40c0).multiplyScalar(1.3); }
  if (tipo === 'asador') { z.cPiel.setHex(0x9a7058); z.cRemera.setHex(0xb8ac94); z.cPant.setHex(0x26262a); z.cPelo.setHex(0x161210); z.cZapato.setHex(0x1a1410); z.torso.scale.set(1.38, 1.08, 1.3); z.encorva = 0.62; z.cOjo.setHex(0xff8a20).multiplyScalar(1.4); }
  if (tipo === 'surfista') { z.cPiel.setHex(0xa89a70); z.cRemera.setHex(0x14181c); z.cPant.setHex(0x14181c); z.cPelo.setHex(0xd8b860); z.pelo.scale.setScalar(1); }
  if (tipo === 'murguista') { z.cPiel.setHex(0xd8d4c8); z.cRemera.setHex(elegir([0x6a1a8a, 0x1a6a8a, 0x8a1a3a])); z.cPant.setHex(0x1a1a3a); }
  if (tipo === 'cuidacoches') { z.cPiel.setHex(0xa8a87a); z.cRemera.setHex(0x5a5a60); z.cPant.setHex(0x2a3040); z.torso.scale.set(1.15, 1.05, 1.1); }
  if (tipo === 'cerro') { z.cPiel.setHex(0x9ab878); z.cRemera.setHex(0x7a5a3a); z.cPant.setHex(0x4a4030); z.cPelo.setHex(0x203018); z.torso.scale.set(1.2, 1.1, 1.15); }
  // ropa rota: jirones de largo distinto, algunos arrancados
  z.jirones.forEach(j => { j.scale.set(0.7 + Math.random() * 0.8, Math.random() < 0.2 ? 0.001 : 0.6 + Math.random() * 1.2, 1); j.rotation.z = (Math.random() - .5) * 0.5; });
  z.manchas[0].scale.setScalar(0.12 + Math.random() * 0.14); z.manchas[0].position.set((Math.random() - .5) * 0.2, 0.3 + Math.random() * 0.2, 0.152);
  z.manchas[1].scale.setScalar(Math.random() < 0.6 ? 0.07 + Math.random() * 0.07 : 0.001); z.manchas[1].position.set((Math.random() - .5) * 0.25, 0.42 + Math.random() * 0.12, 0.153);
  if (tipo === 'explosivo') { z.manchas[0].position.z = 0.25; z.manchas[1].position.z = 0.25; }
  z.cRasgon.copy(z.cRemera).multiplyScalar(0.45);
  // ---- detalles: cada zombi se arma con un conjunto distinto de ropa y heridas ----
  { const F = z.f, r = Math.random, norm = tipo === 'normal' || tipo === 'corredor' || tipo === 'gateador' || tipo === 'escupidor' || tipo === 'explosivo' || tipo === 'griton';
    for (const k of FLAGS) F[k] = false;
    for (const n of z.ondas) n.scale.setScalar(0.0001);
    z.cAcc1.setHex(elegir([0xb02020, 0x1a3a9a, 0x161616, 0x8a8a8a, 0xd8b020, 0x5ab4e8, 0xe8e8e8]));
    z.cAcc2.setHex(elegir([0x2a3a5a, 0x4a2a2a, 0x2a4a2a, 0x5a5a5a, 0x7a3a8a]));
    if (norm) {
      F.cinto = r() < 0.55; F.costillas = r() < 0.2; F.tajo = r() < 0.55; F.venda = r() < 0.16;
      const cam = r();
      if (cam < 0.1) { F.pena = true; z.cRemera.setHex(0xe0b818); z.cRasgon.copy(z.cRemera).multiplyScalar(0.45); z.cAcc1.setHex(0x121212); }      // Peñarol
      else if (cam < 0.18) { F.nac = true; z.cRemera.setHex(0xe6e6ea); z.cRasgon.copy(z.cRemera).multiplyScalar(0.45); z.cAcc1.setHex(0x1a3a9a); } // Nacional
      else if (cam < 0.26) { z.cRemera.setHex(0x62b8ea); z.cRasgon.copy(z.cRemera).multiplyScalar(0.45); }                                           // la Celeste
      if (tipo !== 'gateador') { F.gorra = r() < 0.18; F.mochila = r() < 0.15; F.termo = r() < 0.14; F.bufanda = !F.gorra && r() < 0.2; }
      F.barba = r() < 0.2; F.lentes = r() < 0.07; F.corbata = tipo === 'normal' && r() < 0.1; F.chaleco = tipo === 'normal' && !F.pena && !F.nac && r() < 0.1;
      if (F.gorra) z.pelo.scale.setScalar(0.001);
      if (F.corbata) { z.cRemera.setHex(elegir([0xd8d8d0, 0x9ab8d8, 0xb8b8a8])); z.cRasgon.copy(z.cRemera).multiplyScalar(0.45); z.cAcc1.setHex(elegir([0x8a1c1c, 0x1c2a6a, 0x222222])); }
      if (F.chaleco) z.cAcc2.setHex(0xe86a10);
      if (tipo === 'explosivo') { F.garrafa = true; F.cinto = false; F.pena = F.nac = false; }
      if (tipo === 'escupidor') { F.bultos = true; F.gorra = false; F.lentes = false; }
      if (tipo === 'griton') { F.gorra = false; F.barba = false; F.lentes = false; F.bufanda = r() < 0.5; F.chaleco = false; F.corbata = false; z.cAcc1.setHex(0x8a8a90); }
    }
    z.tajo2 = F.tajo && r() < 0.5;
    if (tipo === 'tanque') { F.cinto = true; F.costillas = r() < 0.3; F.tajo = true; F.venda = r() < 0.4; F.chaleco = r() < 0.6; z.cAcc2.setHex(0xe86a10); F.cadena = r() < 0.3; }
    if (tipo === 'patovica') { F.traje = true; F.corbata = true; F.lentes = true; F.cadena = true; F.cinto = true; F.tajo = true; z.cAcc1.setHex(0x8a1c1c); }
    if (tipo === 'cerro') { F.rocas = true; F.costillas = true; F.tajo = true; F.cinto = true; F.barba = true; }
    if (tipo === 'anzuelo') { F.pesca = true; F.barba = true; F.tajo = true; z.cAcc2.setHex(0x3a6aa0); z.pelo.scale.setScalar(0.001); }
    if (tipo === 'garrafero') { F.garrafas = true; F.garrafaMano = true; F.gorra = true; F.cinto = true; F.tajo = true; z.cAcc1.setHex(0x1a3a6a); z.pelo.scale.setScalar(0.001); }
    if (tipo === 'bengala') { F.barra = true; F.pena = true; F.tajo = true; F.costillas = r() < 0.5; z.cAcc1.setHex(0x121212); z.cAcc2.setHex(0x1a1a1a); z.pelo.scale.setScalar(0.001); }
    if (tipo === 'lubolo') { F.tambor = true; F.tajo = true; F.costillas = true; z.cAcc1.setHex(0x2a6ad0); z.cAcc2.setHex(0xe8e8e8); }
    if (tipo === 'murguista') { F.murga = true; F.tambor = true; F.tajo = r() < 0.6; z.cAcc1.setHex(elegir([0xf0c020, 0x30c0a0, 0xe04080])); z.cAcc2.setHex(elegir([0x1a8a9a, 0x8a1a8a, 0x2a2a8a])); z.pelo.scale.setScalar(0.001); }
    if (tipo === 'surfista') { F.lentes = r() < 0.4; F.tajo = r() < 0.5; F.costillas = r() < 0.3; z.cAcc1.setHex(0x20b0c0); z.cAcc2.setHex(0x14181c); }
    if (tipo === 'hincha') { const pe = z.hinchaDe !== 'nac'; F.pena = pe; F.nac = !pe; z.cRemera.setHex(pe ? 0xe0b818 : 0xe6e6ea); z.cRasgon.copy(z.cRemera).multiplyScalar(0.45); z.cAcc1.setHex(pe ? 0x121212 : 0x1a3a9a); F.bufanda = true; F.tajo = r() < 0.6; F.cinto = r() < 0.4; F.barra = pe && !!z.lider; F.gorra = !F.barra && r() < 0.3; if (F.gorra || F.barra) z.pelo.scale.setScalar(0.001); }
    if (tipo === 'cuidacoches') { F.chaleco = true; F.gorra = true; F.cinto = true; F.tajo = true; F.barba = true; z.cAcc1.setHex(0x2a2a2a); z.cAcc2.setHex(0xff7a10); z.pelo.scale.setScalar(0.001); }
    if (tipo === 'asador') { F.asador = true; F.tajo = true; F.barba = true; F.costillas = true; F.cinto = true; z.pelo.scale.setScalar(0.001); }
    if (tipo === 'tablado') { F.murga = true; F.tajo = true; z.cAcc1.setHex(0xf0c020); z.cAcc2.setHex(0x1a8a9a); z.pelo.scale.setScalar(0.001); }
  }
  const mangaLarga = Math.random() < 0.4;
  z.mangas.forEach(m => m.scale.set(1, mangaLarga ? 2.4 : 1, 1));
  z.esc = T.escala * (T.jefe ? 1 : 0.92 + Math.random() * 0.16);
  if (tipo === 'corredor') z.g.scale.set(z.esc * 0.85, z.esc, z.esc * 0.85);
  else if (tipo === 'surfista') z.g.scale.set(z.esc * 0.9, z.esc * 1.02, z.esc * 0.9);
  else if (tipo === 'tanque' || tipo === 'patovica' || tipo === 'garrafero' || tipo === 'cuidacoches') z.g.scale.set(z.esc * 1.12, z.esc, z.esc * 1.05);
  else if (tipo === 'lubolo') z.g.scale.set(z.esc * 1.1, z.esc, z.esc * 1.08);
  else if (tipo === 'tablado') z.g.scale.set(z.esc * 0.9, z.esc * 1.04, z.esc * 0.9);
  else if (tipo === 'asador') z.g.scale.set(z.esc * 1.16, z.esc, z.esc * 1.12);
  else z.g.scale.setScalar(z.esc);
  z.fatiga = Math.random() < 0.5 ? 1 : -1;
  vestirZombi(z, tipo);
  return z;
}

export function animarZombi(z, dt, mov, t) {
  const B = z.hombros, P = z.caderas;
  if (!z.vivo) {
    z.muerteT += dt;
    const k = Math.min(1, z.muerteT / 0.6);
    if (z.tipo !== 'gateador') z.g.rotation.x = -z.caida * (Math.PI / 2) * (k * k);
    B[0].rotation.x = B[1].rotation.x = -2.6 * k;
    P[0].rotation.x *= 0.9; P[1].rotation.x *= 0.9;
    z.mandibula.rotation.x = 0.5 * k;
    if (z.muerteT > 3) z.g.position.y -= dt * 0.6;
    if (z.flash > 0) z.flash -= dt;
    return;
  }
  const tipo = z.tipo, corre = tipo === 'corredor';
  // mezcla: la velocidad de la animación sigue a la real suavizada (sin saltos parado/caminar/correr)
  z.movS = (z.movS || 0) + (mov - (z.movS || 0)) * Math.min(1, dt * 6); mov = z.movS;
  z.fase += dt * (corre ? 9 : tipo === 'gateador' ? 5 : 4.2) * Math.max(0.3, mov);
  const s = Math.sin(z.fase), c = Math.cos(z.fase * 0.5);
  if (tipo === 'gateador') { // se arrastra con los brazos
    z.cuerpo.position.y = 0.3; z.cuerpo.rotation.x = 1.38; z.cabeza.rotation.x = -1.15;
    B[0].rotation.x = -2.6 + s * 0.6; B[1].rotation.x = -2.6 - s * 0.6; B[0].rotation.z = -0.25; B[1].rotation.z = 0.25;
    z.cuerpo.rotation.z = s * 0.08; z.cadera.position.set(0, 0.26, -0.15); z.cadera.rotation.x = 1.3;
  } else {
    const amp = (corre ? 0.9 : 0.5) * Math.min(1.25, 0.35 + mov * 0.75);
    P[0].rotation.x = s * amp; P[1].rotation.x = -s * amp * (corre ? 1 : 0.7);
    if (corre) {
      B[0].rotation.x = -s * 1.1 - 0.5; B[1].rotation.x = s * 1.1 - 0.5; B[0].rotation.z = -0.15; B[1].rotation.z = 0.15;
      z.cuerpo.rotation.x = 0.4; z.cabeza.rotation.x = -0.3;
    } else {
      B[0].rotation.x = -1.4 + c * 0.15; B[1].rotation.x = -1.3 - c * 0.15; B[0].rotation.z = -0.08; B[1].rotation.z = 0.08;
      z.cuerpo.rotation.z = c * 0.13 + z.fatiga * 0.06; z.cuerpo.rotation.x = 0.14 + Math.abs(s) * 0.05;
      z.cabeza.rotation.z = Math.sin(z.fase * 0.3) * 0.35 + z.ladeo; z.cabeza.rotation.x = 0.1;
      z.cuerpo.rotation.x += z.encorva; // postura: cada uno camina distinto
      if (z.postura === 1) { B[0].rotation.x = -0.35 + c * 0.2; B[1].rotation.x = -0.25 - c * 0.2; z.cabeza.rotation.x = 0.35; } // brazos colgando, cabeza caída
      else if (z.postura === 2) { B[1].rotation.x = -2.2 + c * 0.2; B[0].rotation.x = -0.6; z.cuerpo.rotation.z += 0.08; } // un brazo estirado, el otro suelto
    }
    z.cuerpo.position.y = 0.86 + Math.abs(s) * 0.04;
  }
  z.mandibula.rotation.x = 0.15 + Math.abs(Math.sin(z.fase * 0.7)) * 0.25;
  // preparación del ataque: se lee de lejos (brazos arriba, boca abierta, se echa para atrás)
  if (z.prep > 0) {
    const k = 1 - z.prep / (z.prepTotal || 0.5);
    if (tipo === 'escupidor') { z.cuerpo.rotation.x = -0.35 * k; z.cabeza.rotation.x = -0.5 * k; z.mandibula.rotation.x = 0.7; }
    else if (tipo === 'gateador') { B[0].rotation.x = B[1].rotation.x = -3.0; }
    else if (tipo === 'griton') { z.cuerpo.rotation.x = -0.3 * k; z.cabeza.rotation.x = -0.7 * k; z.mandibula.rotation.x = 1.0; B[0].rotation.x = B[1].rotation.x = -0.9 * k; B[0].rotation.z = 0.8 * k; B[1].rotation.z = -0.8 * k; }
    else if (tipo === 'explosivo') { z.torso.scale.set(1.45 + k * 0.35, 1.15 + k * 0.15, 1.6 + k * 0.35); }
    else if (z.accion === 'lance') { B[1].rotation.x = -2.9 * Math.min(1, k * 1.6); B[1].rotation.z = 0.2; z.cuerpo.rotation.x = -0.25 * k; z.cuerpo.rotation.y = -0.4 * k; }
    else if (z.accion === 'tirar' || z.accion === 'tirar3' || z.accion === 'conos') { B[1].rotation.x = -3.0 * Math.min(1, k * 1.5); B[1].rotation.z = 0.35; z.cuerpo.rotation.x = -0.3 * k; z.cuerpo.rotation.y = -0.5 * k; B[0].rotation.x = -1.2; }
    else if (z.accion === 'tambor') { B[1].rotation.x = -2.8 * k; B[0].rotation.x = -1.0 - 1.4 * k; z.cuerpo.rotation.x = -0.2 * k; z.cabeza.rotation.x = -0.4 * k; z.mandibula.rotation.x = 0.6; }
    else if (z.accion === 'tabla') { z.cuerpo.rotation.x = 0.75 * k; z.cabeza.rotation.x = -0.5 * k; B[0].rotation.x = 0.4; B[1].rotation.x = 0.4; B[0].rotation.z = -0.9 * k; B[1].rotation.z = 0.9 * k; }
    else if (z.accion === 'silbato') { B[1].rotation.x = -2.6 * k; B[1].rotation.z = 0.5; z.cabeza.rotation.x = -0.3 * k; z.mandibula.rotation.x = 0.2; B[0].rotation.x = -1.6; B[0].rotation.z = -1.1 * k; }
    else if (z.accion === 'saludo') { B[0].rotation.x = B[1].rotation.x = -1.5; B[0].rotation.z = -1.3 * k; B[1].rotation.z = 1.3 * k; z.cuerpo.rotation.x = -0.25 * k; z.cabeza.rotation.x = -0.5 * k; z.mandibula.rotation.x = 0.9; }
    else if (z.accion === 'llamar' || z.accion === 'carga' || z.accion === 'cargaC') { B[0].rotation.x = B[1].rotation.x = -3.0 * k; B[0].rotation.z = -0.4; B[1].rotation.z = 0.4; z.cabeza.rotation.x = -0.6 * k; z.mandibula.rotation.x = 1.0; }
    else { const w = Math.min(1, k * 3); B[0].rotation.x += (-2.4 - k * 0.6 - B[0].rotation.x) * w; B[1].rotation.x += (-2.4 - k * 0.6 - B[1].rotation.x) * w; z.cuerpo.rotation.x += (-0.2 * k - z.cuerpo.rotation.x) * w; z.mandibula.rotation.x = 0.65; }
  }
  if (tipo === 'griton' || (tipo === 'murguista' && z.accion === 'tambor')) { // ondas de sonido: dos anillos que se agrandan mientras toma aire para gritar
    const k = z.prep > 0 ? 1 - z.prep / (z.prepTotal || 1.1) : -1;
    for (let j = 0; j < 2; j++) z.ondas[j].scale.setScalar(k < 0 ? 0.0001 : 0.5 + ((k * 2.2 + j * 0.5) % 1) * 3.4);
  }
  if (z.ataque > 0) {
    const a = Math.sin((1 - z.ataque / 0.4) * Math.PI);
    if (tipo !== 'gateador') { B[0].rotation.x = B[1].rotation.x = -1.6 + a * 0.7; z.cuerpo.rotation.x = 0.1 + a * 0.45; }
    z.mandibula.rotation.x = 0.55;
  }
  if (z.cargaT > 0) { z.cuerpo.rotation.x = 0.6; B[0].rotation.x = B[1].rotation.x = 0.5; }
  if (z.aturdido > 0) { z.cuerpo.rotation.z = Math.sin(z.fase * 3) * 0.3; z.cabeza.rotation.x = 0.6; }
  if (z.flinch > 0) { z.cuerpo.rotation.x -= z.flinch * 2.2; z.flinch = Math.max(0, z.flinch - dt); }
  // reacciones según dónde pegó: cabeza que se va para atrás, torso que se tuerce, piernas que se doblan
  if (z.snap > 0) { const k = z.snap * z.snap; z.cabeza.rotation.x -= k * 1.1; z.cabeza.rotation.z += k * 0.5 * z.snapDir.x; z.cuerpo.rotation.x -= k * 0.25; z.snap = Math.max(0, z.snap - dt * 4.5); }
  if (z.tamb > 0) { const k = Math.sin(Math.min(1, z.tamb / 0.35) * Math.PI * 0.5); z.cuerpo.rotation.y = z.tambLado * k * 0.55; z.cuerpo.rotation.x -= k * 0.3; z.tamb = Math.max(0, z.tamb - dt); }
  else z.cuerpo.rotation.y *= 0.85;
  if (z.tropiezo > 0 && tipo !== 'gateador') { // se le dobla una rodilla y casi se cae
    const k = Math.sin(Math.min(1, z.tropiezo / 0.6) * Math.PI);
    z.cuerpo.position.y -= k * 0.14; z.cuerpo.rotation.x += k * 0.45; P[z.tropLado].rotation.x = 0.7 * k; P[1 - z.tropLado].rotation.x = -0.35 * k;
    B[0].rotation.x += k * 0.9; B[1].rotation.x += k * 0.7; z.tropiezo = Math.max(0, z.tropiezo - dt);
  }
  if (z.rengo > 0 && tipo !== 'gateador' && !(z.cargaT > 0)) { // rengo: una pierna dura que arrastra
    const ld = z.rengo > 1.5 ? 1 : 0; P[ld].rotation.x *= 0.25; P[ld].rotation.z = (ld ? -1 : 1) * 0.08;
    z.cuerpo.position.y -= Math.max(0, Math.sin(z.fase)) * 0.07; z.cuerpo.rotation.z += (ld ? -1 : 1) * (0.1 + Math.max(0, Math.sin(z.fase)) * 0.12);
  }
  if (tipo === 'explosivo') z.pulso = z.mecha > 0 ? (Math.sin(z.mecha * 40) > 0 ? 1 : 0.2) : 0.15 + 0.15 * Math.sin(z.fase * 2);
  if (z.flash > 0) z.flash -= dt;
}
