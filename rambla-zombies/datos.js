// Datos del juego: oleadas, tienda, ventajas, logros y perfil guardado
export const OLEADAS_TOTAL = 10;

// mezcla de zombis por oleada (pesos relativos)
export function mezcla(n) {
  return {
    normal: 10,
    corredor: n >= 2 ? 2 + n * 0.8 : 0,
    gateador: n >= 3 ? 2 + n * 0.3 : 0,
    escupidor: n >= 3 ? 1 + n * 0.35 : 0,
    explosivo: n >= 4 ? 1 + n * 0.35 : 0,
    tanque: n >= 4 ? 0.5 + n * 0.25 : 0,
    griton: n >= 3 ? 0.6 + n * 0.2 : 0,
    surfista: n >= 3 ? 0.6 + n * 0.25 : 0,     // v9.1
    murguista: n >= 4 ? 0.4 + n * 0.15 : 0,
    hincha: n >= 5 ? 0.3 + n * 0.1 : 0         // sale de a cuatro
  };
}
export function cantidad(n) {
  if (n === 10) return 22;         // la del Zombi del Cerro
  if (JEFES[n]) return 8 + n * 2;  // con jefe: menos horda, más jefe
  return 6 + n * 3;
}
// v8: siete jefes en la campaña (los textos de presentación están en jefes.js)
export const JEFES = { 3: 'anzuelo', 4: 'cuidacoches', 5: 'patovica', 6: 'garrafero', 7: 'bengala', 8: 'lubolo', 9: 'tablado', 10: 'cerro' };

// mejoras de armas: 3 niveles cada una
export const MEJORAS = {
  dano: { nombre: 'Daño', desc: '+20% de daño', base: 120, max: 3, cuerpo: true },
  cargador: { nombre: 'Cargador', desc: '+30% de balas por cargador', base: 100, max: 3, cuerpo: false },
  recarga: { nombre: 'Recarga', desc: '20% más rápida', base: 90, max: 3, cuerpo: false },
  cadencia: { nombre: 'Cadencia', desc: '+15% más rápido', base: 130, max: 3, cuerpo: true },
  peso: { nombre: 'Golpe pesado', desc: 'Carga 18% más rápido y +30% de daño cargado', base: 110, max: 3, cuerpo: true, soloCuerpo: true },
  alcance: { nombre: 'Alcance', desc: '+12% de alcance', base: 100, max: 3, cuerpo: true, soloCuerpo: true }
};
export const PRECIO_TIER = { pistola: 1, escopeta: 1.4, metralleta: 1.7, rifle: 2, termo: 0.8, bate: 1, machete: 1.2, sarten: 1.1, revolver: 1.6, gomera: 0.6, espeto: 1.1, cana: 1.2, recortada: 1.6, bengalera: 1.8, fal: 2.2, lanzagarrafas: 2.4, facon: 0.7, llave: 0.9, hockey: 1.1, cadena: 1.2, pala: 1.3, hacha: 1.5, remo: 1.4, motosierra: 2.4 };
export const precioMejora = (arma, clave, nivel) => Math.round(MEJORAS[clave].base * (PRECIO_TIER[arma] || 1) * (nivel + 1) / 10) * 10;

export const EQUIPO = [
  { id: 'chaleco', nombre: 'Chaleco', desc: '+50 de blindaje (máx. 100). Frena el 60% del daño.', precio: 150 },
  { id: 'chivito', nombre: 'Chivito al pan', desc: 'Vida completa. Con huevo y todo.', precio: 90 },
  { id: 'balas', nombre: 'Cajón de balas', desc: 'Llena la reserva de todas tus armas.', precio: 60 },
  { id: 'molotov', nombre: 'Molotov de grappa', desc: 'Botella con trapo prendido: deja un charco de fuego 7 s. Máx. 3.', precio: 70 },
  { id: 'valla', nombre: 'Valla de obra', desc: 'De la Intendencia: la ponés con B (mando: cruceta ↓, táctil: tocá el ícono) y los frena hasta que la rompen. Máx. 5.', precio: 35 },
  { id: 'perro', nombre: 'Cimarrón', desc: 'Perro cimarrón compañero: corre al zombi más cercano, lo muerde, lo frena y lo marca (+25% de daño). Toda la partida.', precio: 220 },
  { id: 'petardo', nombre: 'Ristra de petardos', desc: 'De fin de año: aturde y desparrama a los que estén cerca, y llama a la horda. Máx. 4.', precio: 45 }
];

export const VENTAJAS = [
  { id: 'mate', nombre: 'Mate amargo', desc: 'Te movés 15% más rápido.', precio: 300 },
  { id: 'garra', nombre: 'Garra charrúa', desc: '+35% de daño y empuje cuerpo a cuerpo.', precio: 300 },
  { id: 'manos', nombre: 'Manos rápidas', desc: 'Recargás 30% más rápido.', precio: 350 },
  { id: 'ojo', nombre: 'Ojo de halcón', desc: '+50% de daño a la cabeza.', precio: 400 },
  { id: 'corazon', nombre: 'Corazón de tablado', desc: '+25 de vida máxima.', precio: 400 }
];

export const PESOS = { normal: 10, corredor: 14, gateador: 12, escupidor: 20, explosivo: 18, tanque: 40, griton: 16, surfista: 18, murguista: 22, hincha: 12, cuidacoches: 380, patovica: 300, cerro: 1000, anzuelo: 220, garrafero: 360, bengala: 420, lubolo: 520, tablado: 650 };

export const LOGROS = [
  { id: 'primera', nombre: 'Primera sangre', desc: 'Matá tu primer zombi.' },
  { id: 'cien', nombre: 'Cien de cien', desc: '100 bajas sumando todas tus partidas.' },
  { id: 'cabezas', nombre: 'Cabecita', desc: '25 tiros a la cabeza en una partida.' },
  { id: 'ola5', nombre: 'Mitad de camino', desc: 'Sobreviví a la oleada 5.' },
  { id: 'patovica', nombre: 'Patovica afuera', desc: 'Derrotá al Patovica del Cordón.' },
  { id: 'cerro', nombre: 'El Cerro tiembla', desc: 'Derrotá al Zombi del Cerro.' },
  { id: 'anzuelo', nombre: 'Pesca sin devolución', desc: 'Derrotá a Don Anzuelo.' },
  { id: 'garrafero', nombre: 'Sin gas', desc: 'Derrotá al Garrafero.' },
  { id: 'bengala', nombre: 'Se apagó la tribuna', desc: 'Derrotá al Bengala.' },
  { id: 'lubolo', nombre: 'Fin de la llamada', desc: 'Derrotá al Lubolo Mayor.' },
  { id: 'tablado', nombre: 'Bajó el telón', desc: 'Derrotá a Don Tablado.' },
  { id: 'cuidacoches', nombre: 'Estacionamiento libre', desc: 'Derrotá al Cuidacoches.' },
  { id: 'muralla', nombre: 'Muralla de la Ciudad Vieja', desc: 'Tené 5 vallas de obra paradas a la vez.' },
  { id: 'diario', nombre: 'Laburante', desc: 'Cumplí los tres desafíos del día.' },
  { id: 'diario3', nombre: 'Como reloj', desc: 'Cumplí los desafíos del día en tres días distintos.' },
  { id: 'perro', nombre: 'El mejor amigo', desc: 'Cimarrón liquidó a 25 zombis en una partida.' },
  { id: 'apagon', nombre: 'Ni UTE te salva', desc: 'Sobreviví a una oleada con apagón.' },
  { id: 'climas', nombre: 'Cuatro estaciones en un día', desc: 'Sobreviví a un apagón, un temporal y un carnaval zombi.' },
  { id: 'hinchada', nombre: 'Se vació la tribuna', desc: 'Liquidá a una hinchada entera en menos de 6 segundos.' },
  { id: 'barrio', nombre: 'Barrio limpio', desc: 'Derrotá a los siete jefes (en cualquier partida).' },
  { id: 'amanecer', nombre: 'Amaneció', desc: 'Sobreviví hasta el amanecer.' },
  { id: 'sarten', nombre: 'Cocinero', desc: '15 bajas con la sartén en una partida.' },
  { id: 'termo', nombre: 'Cebador', desc: '10 bajas con el termo en una partida.' },
  { id: 'explosion', nombre: 'Fuegos artificiales', desc: '3 zombis con una sola explosión.' },
  { id: 'perfecta', nombre: 'Ni un rasguño', desc: 'Una oleada entera sin recibir daño.' },
  { id: 'arsenal', nombre: 'Arsenal completo', desc: 'Tené todas las armas en una partida.' },
  { id: 'vip', nombre: 'Cliente VIP', desc: 'Gastá 3000 pesos en una partida.' },
  { id: 'pesadilla', nombre: 'Noche de terror', desc: 'Ganá en modo Pesadilla.' },
  { id: 'asado', nombre: 'Asado de zombis', desc: 'Matá 5 zombis con fuego de molotov en una partida.' },
  { id: 'findeano', nombre: 'Fin de año en la rambla', desc: 'Aturdí a 6 zombis con una sola ristra de petardos.' }
];

const CLAVE = 'rz-perfil';
export function cargarPerfil() {
  let p = {};
  try { p = JSON.parse(localStorage.getItem(CLAVE) || '{}'); } catch (e) { p = {}; }
  const r = Object.assign({ record: +localStorage.getItem('rz-record') || 0, mejorOleada: 0, bajas: 0, partidas: 0, victorias: 0, logros: {}, pesadilla: false, tipGiro: false, armasCamp: ['pistola', 'termo'], infArmas: ['pistola', 'termo'], historia: null, inf: { mejorOleada: 0, record: 0, partidas: 0, bajas: 0 } }, p);
  // perfiles de antes del Modo Infinito: las armas que ya se habían comprado no quedaron anotadas.
  // Se desbloquean según la mejor oleada alcanzada (lo que se podía pagar hasta ahí), una sola vez.
  if (!r.migrArmas) {
    r.migrArmas = 1;
    if (r.partidas > 0) { const PRECIO = { bate: 100, sarten: 140, machete: 180, escopeta: 250, revolver: 380, metralleta: 450, rifle: 700 }; // (solo armas de antes de v8)
      for (const id in PRECIO) if (PRECIO[id] <= r.mejorOleada * 90 && !r.armasCamp.includes(id)) r.armasCamp.push(id); }
  }
  // v9: modo historia (los perfiles de v8.3 no lo tienen: arranca de cero sin tocar nada más)
  const H = { cap: 1, completados: [], armas: ['pistola', 'termo'], niveles: {}, pesos: 0, ventajas: [], terminada: false };
  r.historia = Object.assign(H, r.historia && typeof r.historia === 'object' ? r.historia : {});
  if (!Array.isArray(r.historia.armas) || !r.historia.armas.length) r.historia.armas = ['pistola', 'termo'];
  if (!Array.isArray(r.historia.completados)) r.historia.completados = [];
  r.historia.cap = Math.max(1, Math.min(8, +r.historia.cap || 1));
  // v9: skins (equipada por arma) y contrarreloj; perfiles viejos arrancan con todo de fábrica
  r.skins = Object.assign({ equip: {}, vistas: ['base'] }, r.skins && typeof r.skins === 'object' ? r.skins : {});
  if (!r.skins.equip || typeof r.skins.equip !== 'object') r.skins.equip = {}; if (!Array.isArray(r.skins.vistas)) r.skins.vistas = ['base'];
  r.contra = Object.assign({ mejor: 0, partidas: 0 }, r.contra && typeof r.contra === 'object' ? r.contra : {});
  return r;
}
export function guardarPerfil(p) { try { localStorage.setItem(CLAVE, JSON.stringify(p)); } catch (e) { } }
